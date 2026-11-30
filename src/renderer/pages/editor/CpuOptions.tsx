import { CPU_UARCHS, ISAS, L2_OPTIONS, MEMORY, NODES, cpuCoreLimit, eraTdp, nodeByNm, type Capabilities, type CpuSpec } from '@engine/index';
import { Field, Segmented, Select, Slider, Toggle } from '@/components/ui';
import { useTechName } from '@/components/NewsLine';
import { useT } from '@/i18n';
import { clock } from '@/lib/format';
import { featureTech, isaTech, memTech, nodeTech } from './locks';

export const CPU_STEPS = ['identity', 'architecture', 'cores', 'memory', 'power', 'features', 'review'] as const;

export function CpuOptions({ step, spec, caps, year, onChange }: { step: string; spec: CpuSpec; caps: Capabilities; year: number; onChange: (s: CpuSpec) => void }) {
  const t = useT();
  const techName = useTechName();
  const set = (p: Partial<CpuSpec>) => onChange({ ...spec, ...p });
  const lockMsg = (tech: string | null) => (tech ? t('editor.requires', { tech: techName(tech) }) : t('editor.unavailable'));
  const node = caps.nodes.includes(spec.nodeNm) ? nodeByNm(spec.nodeNm) : null;
  const fmax = node?.fmaxGHz ?? 1;
  const clockStep = fmax >= 1 ? 0.05 : fmax / 100;
  const coreLimit = cpuCoreLimit(caps, spec.target, spec.chiplet);
  const l3Max = caps.maxL3PerCore * spec.cores * (spec.cache3d ? 3 : 1);
  const featureToggle = (key: keyof CpuSpec & ('smt' | 'igpu' | 'chiplet' | 'cache3d' | 'npu'), feature: string, label: string) => {
    const ok = caps.features.has(feature) && (key !== 'cache3d' || spec.chiplet);
    return (
      <Toggle
        label={label}
        checked={spec[key]}
        disabled={!ok && !spec[key]}
        lockedReason={ok ? undefined : lockMsg(featureTech(feature))}
        onChange={(v) => set({ [key]: v, ...(key === 'chiplet' && !v ? { cache3d: false } : {}) } as Partial<CpuSpec>)}
      />
    );
  };

  switch (step) {
    case 'architecture':
      return (
        <div className="space-y-4">
          <Field label={t('cpu.target')}>
            <Segmented<CpuSpec['target']> value={spec.target} onChange={(target) => set({ target })} options={[{ value: 'desktop', label: t('cpu.target.desktop') }, { value: 'laptop', label: t('cpu.target.laptop') }, { value: 'server', label: t('cpu.target.server') }]} />
            {spec.target === 'laptop' && <p className="mt-1 text-xs text-muted">{t('cpu.target.laptopHelp')}</p>}
          </Field>
          <Field label={t('cpu.isa')} hint={t('cpu.isaHint')}>
            <Select
              value={spec.arch}
              onChange={(arch) => set({ arch })}
              options={ISAS.map((i) => ({ value: i.id, label: caps.isas.includes(i.id) ? i.id : `🔒 ${i.id} — ${lockMsg(isaTech(i.id))}`, disabled: !caps.isas.includes(i.id) }))}
            />
          </Field>
          <Field label={t('cpu.uarch')} hint={`IPC ×${CPU_UARCHS.find((u) => u.gen === spec.uarchGen)?.ipc ?? 0}`}>
            <Select<number>
              value={spec.uarchGen}
              onChange={(uarchGen) => set({ uarchGen })}
              options={CPU_UARCHS.map((u) => ({ value: u.gen, label: u.gen <= caps.cpuUarch ? t('cpu.gen', { gen: u.gen }) : `🔒 ${t('cpu.gen', { gen: u.gen })}`, disabled: u.gen > caps.cpuUarch }))}
            />
          </Field>
          <Field label={t('cpu.node')} hint={node ? t('cpu.nodeHint', { ghz: clock(node.fmaxGHz), d: node.density }) : undefined}>
            <Select<number>
              value={spec.nodeNm}
              onChange={(nodeNm) => set({ nodeNm })}
              options={NODES.map((n) => ({ value: n.nm, label: caps.nodes.includes(n.nm) ? `${n.nm} nm` : `🔒 ${n.nm} nm — ${lockMsg(nodeTech(n.nm))}`, disabled: !caps.nodes.includes(n.nm) }))}
            />
          </Field>
          <p className="text-xs text-muted">{t('cpu.archHelp')}</p>
        </div>
      );
    case 'cores':
      return (
        <div className="space-y-4">
          <Field label={t('cpu.cores')} hint={`${spec.cores} / ${coreLimit}`}>
            <Slider value={spec.cores} min={1} max={Math.max(1, coreLimit)} onChange={(cores) => set({ cores, l3MB: Math.min(spec.l3MB, caps.maxL3PerCore * cores * (spec.cache3d ? 3 : 1)) })} />
          </Field>
          {featureToggle('smt', 'smt', t('cpu.smt'))}
          {featureToggle('chiplet', 'chiplet', t('cpu.chiplet'))}
          <Field label={t('cpu.boost')} hint={clock(spec.boostGHz)}>
            <Slider value={spec.boostGHz} min={clockStep} max={+(fmax * 1.1).toFixed(3)} step={clockStep} onChange={(boostGHz) => set({ boostGHz, baseGHz: Math.min(spec.baseGHz, boostGHz) })} />
          </Field>
          <Field label={t('cpu.base')} hint={clock(spec.baseGHz)}>
            <Slider value={spec.baseGHz} min={clockStep} max={spec.boostGHz} step={clockStep} onChange={(baseGHz) => set({ baseGHz })} />
          </Field>
          {spec.boostGHz > fmax && <p className="text-xs text-warn">{t('cpu.overclockWarn')}</p>}
        </div>
      );
    case 'memory':
      return (
        <div className="space-y-4">
          <Field label={t('cpu.l2')} locked={caps.maxL2KB === 0 ? lockMsg('cache-l2') : undefined}>
            <Select<number>
              value={spec.l2KBPerCore}
              onChange={(l2KBPerCore) => set({ l2KBPerCore })}
              options={L2_OPTIONS.map((kb) => ({ value: kb, label: kb === 0 ? t('cpu.none') : `${kb} KB`, disabled: kb > caps.maxL2KB }))}
            />
          </Field>
          <Field label={t('cpu.l3')} hint={`${spec.l3MB} MB`} locked={caps.maxL3PerCore === 0 ? lockMsg('cache-l3') : undefined}>
            <Slider value={spec.l3MB} min={0} max={Math.max(0, l3Max)} step={1} disabled={l3Max === 0} onChange={(l3MB) => set({ l3MB })} />
          </Field>
          {featureToggle('cache3d', 'cache3d', t('cpu.cache3d'))}
          <Field label={t('cpu.memType')}>
            <Select
              value={spec.memType}
              onChange={(memType) => set({ memType })}
              options={MEMORY.map((m) => ({ value: m.id, label: caps.memTypes.includes(m.id) ? m.id : `🔒 ${m.id} — ${lockMsg(memTech(m.id))}`, disabled: !caps.memTypes.includes(m.id) }))}
            />
          </Field>
          <Field label={t('cpu.channels')}>
            <Select<number>
              value={spec.memChannels}
              onChange={(memChannels) => set({ memChannels })}
              options={[1, 2, 4, 8, 12].map((c) => ({ value: c, label: String(c), disabled: c > caps.memChannels * (spec.target === 'server' ? 2 : 1) }))}
            />
          </Field>
        </div>
      );
    case 'power': {
      const maxTdp = Math.max(5, Math.round(eraTdp(year) * (spec.target === 'server' ? 3 : 2)));
      return (
        <div className="space-y-4">
          <Field label={t('cpu.tdp')} hint={`${spec.tdpW} W`}>
            <Slider value={spec.tdpW} min={1} max={maxTdp} step={maxTdp > 40 ? 5 : 0.5} onChange={(tdpW) => set({ tdpW })} />
          </Field>
          <p className="text-xs text-muted">{t('cpu.tdpHelp', { era: Math.round(eraTdp(year)) })}</p>
        </div>
      );
    }
    case 'features':
      return (
        <div className="space-y-1">
          {featureToggle('igpu', 'igpu', t('cpu.igpu'))}
          {featureToggle('npu', 'npu', t('cpu.npu'))}
          <p className="pt-3 text-xs text-muted">{t('cpu.featuresHelp')}</p>
        </div>
      );
    default:
      return null;
  }
}
