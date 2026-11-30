import { GPU_MEMORY, GPU_UARCHS, NODES, VRAM_SIZES, gpuClockCeilingMHz, gpuMemById, COOLER_CAPACITY, type Capabilities, type GpuSpec } from '@engine/index';
import { Field, Segmented, Select, Slider, Toggle } from '@/components/ui';
import { useTechName } from '@/components/NewsLine';
import { useT } from '@/i18n';
import { memSize } from '@/lib/format';
import { featureTech, gpuMemTech, nodeTech } from './locks';

export const GPU_STEPS = ['identity', 'architecture', 'memory', 'cooling', 'features', 'review'] as const;

export function GpuOptions({ step, spec, caps, onChange }: { step: string; spec: GpuSpec; caps: Capabilities; onChange: (s: GpuSpec) => void }) {
  const t = useT();
  const techName = useTechName();
  const set = (p: Partial<GpuSpec>) => onChange({ ...spec, ...p });
  const lockMsg = (tech: string | null) => (tech ? t('editor.requires', { tech: techName(tech) }) : t('editor.unavailable'));
  const ceil = caps.nodes.includes(spec.nodeNm) ? gpuClockCeilingMHz(spec.nodeNm) : 1000;
  const mem = gpuMemById(spec.memType);
  const shaderStep = Math.max(1, Math.round(caps.maxShaders / 128));

  switch (step) {
    case 'architecture':
      return (
        <div className="space-y-4">
          <Field label={t('gpu.target')}>
            <Segmented<GpuSpec['target']> value={spec.target} onChange={(target) => set({ target })} options={[{ value: 'consumer', label: t('gpu.target.consumer') }, { value: 'professional', label: t('gpu.target.professional') }]} />
          </Field>
          <Field label={t('gpu.uarch')}>
            <Select<number>
              value={spec.uarchGen}
              onChange={(uarchGen) => set({ uarchGen })}
              options={GPU_UARCHS.map((u) => ({ value: u.gen, label: u.gen <= caps.gpuUarch ? t('gpu.gen', { gen: u.gen }) : `🔒 ${t('gpu.gen', { gen: u.gen })}`, disabled: u.gen > caps.gpuUarch }))}
            />
          </Field>
          <Field label={t('cpu.node')}>
            <Select<number>
              value={spec.nodeNm}
              onChange={(nodeNm) => set({ nodeNm })}
              options={NODES.map((n) => ({ value: n.nm, label: caps.nodes.includes(n.nm) ? `${n.nm} nm` : `🔒 ${n.nm} nm — ${lockMsg(nodeTech(n.nm))}`, disabled: !caps.nodes.includes(n.nm) }))}
            />
          </Field>
          <Field label={t('gpu.shaders')} hint={`${spec.shaders} / ${caps.maxShaders}`}>
            <Slider value={spec.shaders} min={1} max={Math.max(1, caps.maxShaders)} step={shaderStep} onChange={(shaders) => set({ shaders: Math.max(1, shaders) })} />
          </Field>
          <Field label={t('gpu.boost')} hint={`${spec.boostMHz} MHz`}>
            <Slider value={spec.boostMHz} min={10} max={Math.round(ceil * 1.1)} step={5} onChange={(boostMHz) => set({ boostMHz, baseMHz: Math.min(spec.baseMHz, boostMHz) })} />
          </Field>
          <Field label={t('gpu.base')} hint={`${spec.baseMHz} MHz`}>
            <Slider value={spec.baseMHz} min={10} max={spec.boostMHz} step={5} onChange={(baseMHz) => set({ baseMHz })} />
          </Field>
        </div>
      );
    case 'memory':
      return (
        <div className="space-y-4">
          <Field label={t('gpu.memType')}>
            <Select
              value={spec.memType}
              onChange={(memType) => set({ memType, vramGB: Math.min(spec.vramGB, gpuMemById(memType).maxGB) })}
              options={GPU_MEMORY.map((m) => ({ value: m.id, label: caps.gpuMemTypes.includes(m.id) ? m.id : `🔒 ${m.id} — ${lockMsg(gpuMemTech(m.id))}`, disabled: !caps.gpuMemTypes.includes(m.id) }))}
            />
          </Field>
          <Field label={t('gpu.vram')}>
            <Select<number> value={spec.vramGB} onChange={(vramGB) => set({ vramGB })} options={VRAM_SIZES.filter((v) => v <= mem.maxGB).map((v) => ({ value: v, label: memSize(v) }))} />
          </Field>
          <Field label={t('gpu.bus')} hint={mem.hbm ? t('gpu.hbmBus') : undefined}>
            <Select<number> value={spec.busWidth} disabled={!!mem.hbm} onChange={(busWidth) => set({ busWidth })} options={[64, 128, 192, 256, 320, 384, 512].map((b) => ({ value: b, label: `${b}-bit`, disabled: !caps.busWidths.includes(b) }))} />
          </Field>
        </div>
      );
    case 'cooling':
      return (
        <div className="space-y-4">
          <Field label={t('gpu.cooler')}>
            <Segmented<GpuSpec['cooler']>
              value={spec.cooler}
              onChange={(cooler) => set({ cooler })}
              options={(['passive', 'blower', 'axial', 'vapor'] as const).map((c) => ({ value: c, label: t(`gpu.cooler.${c}`), disabled: c === 'vapor' && !caps.features.has('vapor') }))}
            />
          </Field>
          {(spec.cooler === 'axial' || spec.cooler === 'vapor') && (
            <Field label={t('gpu.fans')} hint={String(spec.fans)}>
              <Slider value={spec.fans} min={1} max={4} onChange={(fans) => set({ fans })} />
            </Field>
          )}
          <div className="text-xs text-muted">{t('gpu.coolerCap', { w: Math.round(COOLER_CAPACITY[spec.cooler](spec.fans)) })}</div>
          <Field label={t('gpu.tbp')} hint={`${spec.tbpW} W`}>
            <Slider value={spec.tbpW} min={5} max={700} step={5} onChange={(tbpW) => set({ tbpW })} />
          </Field>
        </div>
      );
    case 'features':
      return (
        <div className="space-y-1">
          <Toggle label={t('gpu.rt')} checked={spec.rtCores} disabled={!caps.features.has('rt') && !spec.rtCores} lockedReason={caps.features.has('rt') ? undefined : lockMsg(featureTech('rt'))} onChange={(rtCores) => set({ rtCores })} />
          <Toggle label={t('gpu.ai')} checked={spec.aiCores} disabled={!caps.features.has('aicores') && !spec.aiCores} lockedReason={caps.features.has('aicores') ? undefined : lockMsg(featureTech('aicores'))} onChange={(aiCores) => set({ aiCores })} />
        </div>
      );
    default:
      return null;
  }
}
