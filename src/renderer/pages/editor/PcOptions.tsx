import { useMemo } from 'react';
import { PSU_TIERS, STORAGE, STORAGE_SIZES, componentRef, memById, storageById, storageMaxGB, syncPcParts, systemDraw, type Capabilities, type GameState, type PartCategory, type PcSpec, type Product } from '@engine/index';
import { Field, Segmented, Select, Slider, Toggle } from '@/components/ui';
import { useT } from '@/i18n';
import { memSize, money, storageSize } from '@/lib/format';
import { storageTech } from './locks';
import { useTechName } from '@/components/NewsLine';

export const PC_STEPS = ['identity', 'processor', 'graphics', 'memory', 'power', 'review'] as const;

export function PcOptions({ step, spec, caps, state, year, onChange }: { step: string; spec: PcSpec; caps: Capabilities; state: GameState; year: number; onChange: (s: PcSpec) => void }) {
  const t = useT();
  const techName = useTechName();
  const set = (p: Partial<PcSpec>) => onChange({ ...spec, ...p });
  const company = (id: string) => state.companies.find((c) => c.id === id)?.shortName ?? '';

  const { cpus, gpus, usable } = useMemo(() => {
    const usable = state.products.filter((p) => (p.companyId === state.playerId ? p.status === 'ready' || p.status === 'onSale' : p.status === 'onSale'));
    return {
      usable,
      cpus: usable.filter((p) => p.spec.kind === 'cpu' && p.spec.target === 'desktop'),
      gpus: usable.filter((p) => p.spec.kind === 'gpu'),
    };
  }, [state.products, state.playerId]);

  const label = (id: string) => {
    const p = state.products.find((x) => x.id === id);
    if (!p) return id;
    const own = p.companyId === state.playerId;
    const ref = componentRef(p, own);
    return `${own ? '★ ' : ''}${p.name} (${company(p.companyId)}) · ${money(ref.unitCost)}`;
  };

  /** Pick a real part product for a slot, or fall back to a generic part. */
  const partSlot = (cat: PartCategory, filter: (p: Product) => boolean = () => true) => {
    const list = usable.filter((p) => p.category === cat && filter(p));
    const fitted = spec.parts?.[cat];
    return (
      <Field label={t(`cat.${cat}`)} hint={fitted ? t('pc.partFitted') : t('pc.partGeneric')}>
        <Select<string>
          value={fitted?.productId ?? ''}
          onChange={(id) => {
            const parts = { ...(spec.parts ?? {}) };
            const p = list.find((x) => x.id === id);
            if (p) parts[cat] = componentRef(p, p.companyId === state.playerId, year);
            else delete parts[cat];
            onChange(syncPcParts({ ...spec, parts }));
          }}
          options={[{ value: '', label: t('pc.genericPart') }, ...list.map((p) => ({ value: p.id, label: label(p.id) }))]}
        />
      </Field>
    );
  };
  const P = spec.parts ?? {};

  switch (step) {
    case 'processor':
      return (
        <div className="space-y-4">
          <Field label={t('pc.cpu')}>
            <Select<string>
              value={spec.cpu?.productId ?? ''}
              onChange={(id) => {
                const p = cpus.find((x) => x.id === id);
                if (!p || p.spec.kind !== 'cpu') return;
                const ref = componentRef(p, p.companyId === state.playerId);
                const mem = memById(p.spec.memType);
                const ramGB = mem.sizes.includes(spec.ramGB) ? spec.ramGB : (mem.sizes[Math.floor(mem.sizes.length / 2)] as number);
                onChange({ ...spec, cpu: ref, ramType: mem.id, ramGB });
              }}
              options={[{ value: '', label: t('pc.choose'), disabled: true }, ...cpus.map((p) => ({ value: p.id, label: label(p.id) }))]}
            />
          </Field>
          <p className="text-xs text-muted">{t('pc.cpuHelp')}</p>
          {partSlot('motherboard', (p) => p.spec.kind === 'motherboard' && (!spec.cpu?.memType || p.spec.memType === spec.cpu.memType))}
          {partSlot('cooler')}
          {!P.cooler && <Field label={t('pc.cooler')}>
            <Segmented<PcSpec['cooler']>
              value={spec.cooler}
              onChange={(cooler) => set({ cooler })}
              options={[
                { value: 'stock', label: t('pc.cooler.stock') },
                { value: 'tower', label: t('pc.cooler.tower'), disabled: !caps.features.has('cooler-tower') },
                { value: 'aio', label: t('pc.cooler.aio'), disabled: !caps.features.has('cooler-aio') },
              ]}
            />
          </Field>}
        </div>
      );
    case 'graphics':
      return (
        <div className="space-y-4">
          <Field label={t('pc.gpu')}>
            <Select<string>
              value={spec.gpu?.productId ?? ''}
              onChange={(id) => {
                const p = gpus.find((x) => x.id === id);
                set({ gpu: p ? componentRef(p, p.companyId === state.playerId) : null });
              }}
              options={[{ value: '', label: spec.cpu?.igpu ? t('pc.useIgpu') : t('pc.basicGraphics') }, ...gpus.map((p) => ({ value: p.id, label: label(p.id) }))]}
            />
          </Field>
          {partSlot('case')}
          {!P.case && <Field label={t('pc.case')}>
            <Segmented<PcSpec['formFactor']> value={spec.formFactor} onChange={(formFactor) => set({ formFactor })} options={(['mini', 'mid', 'full'] as const).map((f) => ({ value: f, label: t(`pc.case.${f}`) }))} />
          </Field>}
        </div>
      );
    case 'memory': {
      const mem = memById(spec.ramType);
      const st = storageById(spec.storageType);
      const maxGB = storageMaxGB(st, year);
      return (
        <div className="space-y-4">
          {partSlot('ram', (p) => p.spec.kind === 'ram' && p.spec.memType === spec.ramType)}
          {!P.ram && <Field label={t('pc.ram', { type: spec.ramType })}>
            <Select<number> value={spec.ramGB} onChange={(ramGB) => set({ ramGB })} options={mem.sizes.map((s) => ({ value: s, label: memSize(s) }))} />
          </Field>}
          {partSlot('storage')}
          {!P.storage && <><Field label={t('pc.storageType')}>
            <Select
              value={spec.storageType}
              onChange={(storageType) => set({ storageType, storageGB: Math.min(spec.storageGB, storageMaxGB(storageById(storageType), year)) })}
              options={STORAGE.map((s) => ({ value: s.id, label: caps.storage.includes(s.id) ? t(`storage.${s.id}`) : `🔒 ${t(`storage.${s.id}`)} — ${techName(storageTech(s.id) ?? '')}`, disabled: !caps.storage.includes(s.id) }))}
            />
          </Field>
          <Field label={t('pc.storageSize')}>
            <Select<number> value={spec.storageGB} onChange={(storageGB) => set({ storageGB })} options={STORAGE_SIZES.filter((s) => s <= maxGB).map((s) => ({ value: s, label: storageSize(s) }))} />
          </Field></>}
        </div>
      );
    }
    case 'power': {
      const draw = systemDraw(spec);
      return (
        <div className="space-y-4">
          {partSlot('psu')}
          {!P.psu && <Field label={t('pc.psu')} hint={`${spec.psuW} W`}>
            <Slider value={spec.psuW} min={100} max={2000} step={25} onChange={(psuW) => set({ psuW })} />
          </Field>}
          <div className="text-xs text-muted">{t('pc.draw', { w: Math.ceil(draw), rec: Math.ceil(draw * 1.3) })}</div>
          {!P.psu && <Field label={t('pc.psuTier')}>
            <Segmented<PcSpec['psuTier']>
              value={spec.psuTier}
              onChange={(psuTier) => set({ psuTier })}
              options={PSU_TIERS.map((tier) => ({ value: tier, label: t(`pc.psu.${tier}`), disabled: tier !== 'basic' && !caps.features.has(`psu-${tier}`) }))}
            />
          </Field>}
          <Toggle label={t('pc.os')} checked={spec.os} onChange={(os) => set({ os })} />
        </div>
      );
    }
    default:
      return null;
  }
}
