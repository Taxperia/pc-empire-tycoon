/**
 * Laptop and server editors. The processor step picks real CPU/GPU products (own or bought at OEM
 * price); every other step is rendered from the engine's field schema.
 */
import { useMemo } from 'react';
import {
  LAPTOP_FIELDS, SERVER_FIELDS, componentRef, laptopBatteryHours, laptopCooling, laptopGpuW, laptopThicknessMm, laptopWeightKg, memById,
  normalizeLaptop, normalizeServer, serverCooling, serverDraw, serverRamGB, sourceableProducts,
  type Capabilities, type CpuSpec, type GameState, type LaptopSpec, type Product, type ServerSpec,
} from '@engine/index';
import { Field, Select } from '@/components/ui';
import { useT } from '@/i18n';
import { memSize, money } from '@/lib/format';
import { SchemaFields } from './PartOptions';

function useSourcing(state: GameState) {
  const t = useT();
  const pool = useMemo(() => sourceableProducts(state, state.playerId), [state]);
  const company = (id: string) => state.companies.find((c) => c.id === id)?.shortName ?? '';
  const label = (p: Product) => {
    const own = p.companyId === state.playerId;
    return `${own ? '★ ' : ''}${p.name} (${company(p.companyId)}) · ${money(componentRef(p, own).unitCost)} · ${Math.round(p.stats.powerW)} W`;
  };
  const ref = (p: Product, year: number) => componentRef(p, p.companyId === state.playerId, year);
  return { t, pool, label, ref };
}

/** Keeps memory sizes legal when the processor (and so the memory type) changes. */
const fitRam = (sizes: readonly number[], gb: number): number => (sizes.includes(gb) ? gb : (sizes[Math.floor(sizes.length / 2)] as number));

export function LaptopOptions({ step, spec, caps, state, year, onChange }: { step: string; spec: LaptopSpec; caps: Capabilities; state: GameState; year: number; onChange: (s: LaptopSpec) => void }) {
  const { t, pool, label, ref } = useSourcing(state);
  const normalize = (s: LaptopSpec) => normalizeLaptop(s, caps, year);
  if (step === 'processor') {
    // Mobile processors first: they are built for the power a laptop can cool.
    const cpus = pool
      .filter((p) => p.spec.kind === 'cpu' && p.spec.target !== 'server')
      .sort((a, b) => Number((b.spec as CpuSpec).target === 'laptop') - Number((a.spec as CpuSpec).target === 'laptop') || a.stats.powerW - b.stats.powerW);
    const gpus = pool.filter((p) => p.spec.kind === 'gpu');
    const dgpu = caps.features.has('laptop-dgpu');
    return (
      <div className="space-y-4">
        <Field label={t('pc.cpu')}>
          <Select<string>
            value={spec.cpu?.productId ?? ''}
            onChange={(id) => {
              const p = cpus.find((x) => x.id === id);
              if (!p || p.spec.kind !== 'cpu') return;
              const mem = memById(p.spec.memType);
              onChange(normalize({ ...spec, cpu: ref(p, year), ramType: mem.id, ramGB: fitRam(mem.sizes, spec.ramGB) }));
            }}
            options={[{ value: '', label: t('pc.choose'), disabled: true }, ...cpus.map((p) => ({ value: p.id, label: `${(p.spec as CpuSpec).target === 'laptop' ? '◆ ' : ''}${label(p)}` }))]}
          />
        </Field>
        <p className="text-xs text-muted">{t('sys.laptop.cpuHelp')}</p>
        <Field label={t('pc.gpu')} hint={dgpu ? undefined : `🔒 ${t('sys.laptop.dgpuLocked')}`}>
          <Select<string>
            value={spec.gpu?.productId ?? ''}
            onChange={(id) => {
              const p = gpus.find((x) => x.id === id);
              const gpu = p ? ref(p, year) : null;
              onChange(normalize({ ...spec, gpu, tgpW: gpu ? Math.min(spec.tgpW || 60, Math.round(gpu.powerW)) : spec.tgpW }));
            }}
            options={[{ value: '', label: spec.cpu?.igpu ? t('pc.useIgpu') : t('pc.basicGraphics') }, ...gpus.map((p) => ({ value: p.id, label: label(p), disabled: !dgpu }))]}
          />
        </Field>
        <LaptopSummary spec={spec} />
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <SchemaFields<LaptopSpec> fields={LAPTOP_FIELDS} labelPrefix="sys.laptop" step={step} spec={spec} caps={caps} year={year} normalize={normalize} onChange={onChange} />
      {step === 'internals' && <LaptopSummary spec={spec} />}
    </div>
  );
}

function LaptopSummary({ spec }: { spec: LaptopSpec }) {
  const t = useT();
  const heat = (spec.cpu?.powerW ?? 0) + laptopGpuW(spec) + 6;
  const cool = laptopCooling(spec);
  return (
    <div className="grid grid-cols-2 gap-2 rounded-md border border-line p-3 text-xs">
      <span className="text-muted">{t('sys.laptop.heat')}</span>
      <span className={heat > cool ? 'num text-right text-warn' : 'num text-right'}>{Math.round(heat)} / {Math.round(cool)} W</span>
      <span className="text-muted">{t('sys.laptop.battery')}</span>
      <span className="num text-right">{laptopBatteryHours(spec).toFixed(1)} {t('unit.hours')}</span>
      <span className="text-muted">{t('sys.laptop.weight')}</span>
      <span className="num text-right">{laptopWeightKg(spec).toFixed(2)} kg · {laptopThicknessMm(spec).toFixed(0)} mm</span>
    </div>
  );
}

export function ServerOptions({ step, spec, caps, state, year, onChange }: { step: string; spec: ServerSpec; caps: Capabilities; state: GameState; year: number; onChange: (s: ServerSpec) => void }) {
  const { t, pool, label, ref } = useSourcing(state);
  const normalize = (s: ServerSpec) => normalizeServer(s, caps, year);
  if (step === 'processor') {
    const cpus = pool
      .filter((p) => p.spec.kind === 'cpu' && p.spec.target !== 'laptop')
      .sort((a, b) => Number((b.spec as CpuSpec).target === 'server') - Number((a.spec as CpuSpec).target === 'server'));
    const gpus = pool.filter((p) => p.spec.kind === 'gpu');
    return (
      <div className="space-y-4">
        <Field label={t('pc.cpu')}>
          <Select<string>
            value={spec.cpu?.productId ?? ''}
            onChange={(id) => {
              const p = cpus.find((x) => x.id === id);
              if (!p || p.spec.kind !== 'cpu') return;
              const mem = memById(p.spec.memType);
              onChange(normalize({ ...spec, cpu: ref(p, year), ramType: mem.id, moduleGB: fitRam(mem.sizes, spec.moduleGB), sockets: p.spec.target === 'server' ? spec.sockets : 1 }));
            }}
            options={[{ value: '', label: t('pc.choose'), disabled: true }, ...cpus.map((p) => ({ value: p.id, label: `${(p.spec as CpuSpec).target === 'server' ? '◆ ' : ''}${label(p)}` }))]}
          />
        </Field>
        <p className="text-xs text-muted">{t('sys.server.cpuHelp')}</p>
        <Field label={t('sys.server.accelerator')}>
          <Select<string>
            value={spec.gpu?.productId ?? ''}
            onChange={(id) => {
              const p = gpus.find((x) => x.id === id);
              onChange(normalize({ ...spec, gpu: p ? ref(p, year) : null, gpus: p ? Math.max(1, spec.gpus) : 0 }));
            }}
            options={[{ value: '', label: t('sys.server.noAccelerator') }, ...gpus.map((p) => ({ value: p.id, label: label(p), disabled: !caps.features.has('server-gpu') }))]}
          />
        </Field>
        <ServerSummary spec={spec} />
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <SchemaFields<ServerSpec> fields={SERVER_FIELDS} labelPrefix="sys.server" step={step} spec={spec} caps={caps} year={year} normalize={normalize} onChange={onChange} />
      <ServerSummary spec={spec} />
    </div>
  );
}

function ServerSummary({ spec }: { spec: ServerSpec }) {
  const t = useT();
  const draw = serverDraw(spec);
  const cool = serverCooling(spec);
  return (
    <div className="grid grid-cols-2 gap-2 rounded-md border border-line p-3 text-xs">
      <span className="text-muted">{t('sys.server.draw')}</span>
      <span className={draw > cool ? 'num text-right text-warn' : 'num text-right'}>{Math.round(draw)} / {cool} W</span>
      <span className="text-muted">{t('sys.server.totalRam')}</span>
      <span className="num text-right">{memSize(serverRamGB(spec))}</span>
    </div>
  );
}
