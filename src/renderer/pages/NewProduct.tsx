/** Product category picker (spec §56) leading into the editor. */
import { Lock } from 'lucide-react';
import { useState } from 'react';
import { CATEGORY_IDS, capsOf, type CategoryId, type GameState, type ProductSpec } from '@engine/index';
import { ProductArt } from '@/components/ProductArt';
import { Badge, Segmented, cx } from '@/components/ui';
import { useTechName } from '@/components/NewsLine';
import { useT } from '@/i18n';
import { ProductEditor } from './ProductEditor';
import { categoryTech } from './editor/locks';

const SAMPLE: Record<CategoryId, ProductSpec> = {
  cpu: { kind: 'cpu', target: 'desktop', arch: 'x86-64', uarchGen: 10, nodeNm: 7, cores: 8, smt: true, baseGHz: 3, boostGHz: 4.5, l2KBPerCore: 512, l3MB: 32, memType: 'DDR4', memChannels: 2, tdpW: 105, igpu: false, chiplet: true, cache3d: false, npu: false },
  gpu: { kind: 'gpu', target: 'consumer', uarchGen: 7, nodeNm: 7, shaders: 4096, baseMHz: 1500, boostMHz: 1900, memType: 'GDDR6', vramGB: 8, busWidth: 256, rtCores: true, aiCores: false, cooler: 'axial', fans: 3, tbpW: 250 },
  desktop: { kind: 'desktop', formFactor: 'mid', cpu: null, gpu: { productId: '', companyId: '', name: '', unitCost: 0, powerW: 200, bench: {} }, ramGB: 16, ramType: 'DDR4', storageType: 'nvme', storageGB: 1000, psuW: 650, psuTier: 'gold', cooler: 'tower', os: true },
  laptop: { kind: 'laptop', cpu: null, gpu: null, screenIn: 14, panel: 'ips', resolution: 'qhd', refreshHz: 120, material: 'aluminum', fans: 2, heatpipes: 4, batteryWh: 70, tgpW: 80, ramType: 'DDR5', ramGB: 16, solderedRam: false, storageType: 'nvme', storageGB: 1000, ssdSlots: 2, keyboard: 'backlit', webcam: 'fhd', fingerprint: true, wifi: true, thunderbolt: true, usbcCharge: true, mux: false, os: true },
  server: { kind: 'server', cpu: null, gpu: null, formFactor: '2u', sockets: 2, ramType: 'DDR5', dimmsPerSocket: 8, moduleGB: 32, ecc: true, drives: 12, driveType: 'nvme', driveGB: 4000, raid: true, gpus: 0, nic: '25g', redundantPsu: true, bmc: true, hotSwap: true },
  motherboard: { kind: 'motherboard', memType: 'DDR4', formFactor: 'atx', chipset: 'performance', vrmPhases: 12, memSlots: 4, pcieGen: 4, m2Slots: 2, usbPorts: 8, wifi: true, lan: '2.5g', overclock: true, rgb: false },
  ram: { kind: 'ram', memType: 'DDR4', moduleGB: 16, modules: 2, speedBin: 2, timing: 'standard', heatsink: true, ecc: false, rgb: false },
  storage: { kind: 'storage', type: 'nvme', capacityGB: 1000, rpm: 7200, cacheMB: 64, nand: 'tlc', dram: true, channels: 8, pcieGen: 4 },
  psu: { kind: 'psu', watts: 750, tier: 'gold', modular: 'full', fanMm: 140, formFactor: 'atx', protections: true },
  case: { kind: 'case', size: 'mid', material: 'glass', airflow: 'mesh', fans: 3, radiatorMm: 240, dustFilters: true, toolless: true, rgb: false },
  cooler: { kind: 'cooler', type: 'tower', heatpipes: 6, radiatorMm: 240, fanMm: 120, fans: 2, copperBase: true, rgb: false },
  monitor: { kind: 'monitor', sizeIn: 27, aspect: '16:9', panel: 'ips', resolution: 'qhd', refreshHz: 144, hdr: true, adaptiveSync: true, curved: false, usbC: false, speakers: false, stand: 'height', vesa: true, kvm: false },
  keyboard: { kind: 'keyboard', switchType: 'mechanical', switchFeel: 'tactile', layout: 'tkl', keycaps: 'pbt', caseMat: 'aluminum', connection: 'wired', pollingHz: 1000, hotSwap: true, rapidTrigger: false, gasket: true, macroKeys: false, mediaKeys: true, wristRest: false, rgb: true },
  mouse: { kind: 'mouse', sensor: 'optical', dpi: 16000, pollingHz: 1000, buttons: 5, weightG: 60, shape: 'ergo', connection: 'wireless24', opticalSwitches: true, ptfeSkates: true, adjustableWeight: false, rgb: false },
  headset: { kind: 'headset', driverMm: 50, connection: 'wireless24', mic: 'boom', material: 'aluminum', earpads: 'velour', batteryH: 30, anc: false, surround: true, rgb: false },
  microphone: { kind: 'microphone', capsule: 'condenser', pattern: 'cardioid', sampleKHz: 48, bitDepth: 24, connection: 'usb', stand: 'boom', popFilter: true, shockMount: true, monitorJack: true },
  webcam: { kind: 'webcam', resolution: 'fhd', fps: 60, sensor: 'medium', fovDeg: 78, mic: 'stereo', autofocus: true, hdr: false, privacyShutter: true, lowLight: true },
  speakers: { kind: 'speakers', channels: '2.1', watts: 40, driverMm: 100, connection: 'bluetooth', material: 'wood', rgb: false },
  gamepad: { kind: 'gamepad', layout: 'offset', sticks: 'hall', rumble: 'hd', connection: 'wireless24', pollingHz: 1000, batteryH: 25, triggerStops: true, backButtons: true, textured: true },
};

/** Categories in the design spec that later phases add (shown honestly as planned, not playable). */
const PLANNED: Array<{ group: string; items: string[] }> = [
  { group: 'filter.systems', items: ['allInOne', 'handheld', 'nas'] },
  { group: 'filter.peripherals', items: ['wheel', 'ups', 'printer'] },
  { group: 'filter.software', items: ['os', 'software'] },
];

const GROUP: Record<CategoryId, string> = {
  cpu: 'filter.components', gpu: 'filter.components', desktop: 'filter.systems', laptop: 'filter.systems', server: 'filter.systems',
  motherboard: 'filter.components', ram: 'filter.components', storage: 'filter.components', psu: 'filter.components', case: 'filter.components', cooler: 'filter.components',
  monitor: 'filter.peripherals', keyboard: 'filter.peripherals', mouse: 'filter.peripherals', headset: 'filter.peripherals', microphone: 'filter.peripherals', webcam: 'filter.peripherals', speakers: 'filter.peripherals', gamepad: 'filter.peripherals',
};

export function NewProduct({ state }: { state: GameState }) {
  const t = useT();
  const techName = useTechName();
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [filter, setFilter] = useState('all');
  const caps = capsOf(state, state.playerId);
  if (category) return <ProductEditor key={category} state={state} category={category} onExit={() => setCategory(null)} />;

  const filters = ['all', 'filter.systems', 'filter.components', 'filter.peripherals', 'filter.software'];
  return (
    <div className="animate-in space-y-5 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">{t('nav.newProduct')}</h2>
        <div className="w-[560px]">
          <Segmented<string> value={filter} onChange={setFilter} options={filters.map((f) => ({ value: f, label: f === 'all' ? t('filter.all') : t(f) }))} />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-4">
        {CATEGORY_IDS.filter((c) => filter === 'all' || GROUP[c] === filter).map((c) => {
          const unlocked = caps.categories.has(c);
          const req = categoryTech(c);
          return (
            <button
              key={c}
              type="button"
              disabled={!unlocked}
              onClick={() => setCategory(c)}
              className={cx('group overflow-hidden rounded-card border text-left transition-colors', unlocked ? 'border-line bg-surface hover:border-accent' : 'cursor-not-allowed border-line bg-surface/60')}
            >
              <div className={cx('flex h-48 items-center justify-center bg-surface2 p-4', !unlocked && 'opacity-30 grayscale')}>
                <ProductArt spec={SAMPLE[c]} brand="PCET" model="" className="h-full w-full" />
              </div>
              <div className="flex items-center justify-between p-4">
                <div>
                  <div className="font-semibold">{t(`cat.${c}`)}</div>
                  <div className="text-xs text-muted">{t(`cat.${c}.desc`)}</div>
                </div>
                {unlocked ? <Badge tone="ok">{t('cat.available')}</Badge> : (
                  <div className="flex items-center gap-1 text-xs text-warn">
                    <Lock size={13} /> {req ? techName(req) : ''}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
      <div className="rounded-card border border-dashed border-line p-4">
        <div className="mb-3 text-sm font-semibold text-muted">{t('cat.plannedTitle')}</div>
        <div className="grid grid-cols-3 gap-3">
          {PLANNED.filter((g) => filter === 'all' || g.group === filter).map((g) => (
            <div key={g.group}>
              <div className="mb-1 text-xs uppercase tracking-wide text-muted/70">{t(g.group)}</div>
              <div className="flex flex-wrap gap-1">
                {g.items.map((i) => (
                  <Badge key={i}>{t(`planned.${i}`)}</Badge>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 text-xs text-muted">{t('cat.plannedText')}</div>
      </div>
    </div>
  );
}
