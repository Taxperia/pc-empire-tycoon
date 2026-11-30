/**
 * Editor panel for PC parts. Rendered entirely from the engine's field schema (PART_FIELDS), so the
 * UI, validation and AI designer can never disagree about what an option is or what unlocks it.
 */
import {
  PART_FIELDS, hasRequirement, isFieldVisible, normalizePart, type Capabilities, type FieldDef, type PartCategory, type PartSpec, type Requirement,
} from '@engine/index';
import { Field, Segmented, Select, Toggle } from '@/components/ui';
import { useTechName } from '@/components/NewsLine';
import { useT } from '@/i18n';
import { memSize, storageSize } from '@/lib/format';
import { featureTech, memTech, storageTech } from './locks';

type T = (key: string, params?: Record<string, string | number | undefined>) => string;

export function reqTech(r: Requirement | undefined): string | null {
  if (!r) return null;
  if (r.kind === 'feature') return featureTech(r.id);
  if (r.kind === 'memType') return memTech(r.id);
  return storageTech(r.id);
}

export function formatPartValue(t: T, f: FieldDef, v: unknown): string {
  if (typeof v === 'boolean') return v ? '✓' : '—';
  const n = Number(v);
  switch (f.format) {
    case 'key':
      return t(`opt.${f.key}.${String(v)}`);
    case 'gb':
      return memSize(n);
    case 'storage':
      return storageSize(n);
    case 'w':
      return `${n} W`;
    case 'mm':
      return n === 0 ? t('opt.none') : `${n} mm`;
    case 'rpm':
      return `${n} RPM`;
    case 'mb':
      return n < 1 ? `${Math.round(n * 1024)} KB` : `${n} MB`;
    case 'pcie':
      return n === 0 ? t('opt.pcie.legacy') : `PCIe ${n}.0`;
    case 'x':
      return `${n}×`;
    case 'bin':
      return t(`opt.speedBin.${n}`);
    default:
      return String(v);
  }
}

export const partFieldLabel = (t: T, cat: PartCategory, key: string): string => t(`part.${cat}.${key}`);

export function PartOptions({ step, spec, caps, year, onChange }: { step: string; spec: PartSpec; caps: Capabilities; year: number; onChange: (s: PartSpec) => void }) {
  const t = useT();
  const techName = useTechName();
  const cat = spec.kind;
  const fields = PART_FIELDS[cat].filter((f) => f.step === step && isFieldVisible(spec, f));
  const set = (key: string, value: unknown) => onChange(normalizePart({ ...spec, [key]: value } as PartSpec, caps, year));
  const lockText = (r: Requirement | undefined) => {
    const tech = reqTech(r);
    return tech ? t('editor.requires', { tech: techName(tech) }) : t('editor.unavailable');
  };

  return (
    <div className="space-y-4">
      {fields.map((f) => {
        const opts = f.options(spec, year);
        const value = (spec as unknown as Record<string, unknown>)[f.key];
        const label = partFieldLabel(t, cat, f.key);
        if (f.control === 'toggle') {
          const on = opts.find((o) => o.value === true);
          const ok = hasRequirement(caps, on?.requires);
          return <Toggle key={f.key} label={label} checked={value === true} disabled={!ok && value !== true} lockedReason={ok ? undefined : lockText(on?.requires)} onChange={(v) => set(f.key, v)} />;
        }
        const items = opts.map((o) => {
          const ok = hasRequirement(caps, o.requires);
          const text = formatPartValue(t, f, o.value);
          return { value: o.value as string | number, label: ok ? text : `🔒 ${text}${f.control === 'select' ? ` — ${lockText(o.requires)}` : ''}`, disabled: !ok };
        });
        const lockedHint = opts.find((o) => !hasRequirement(caps, o.requires));
        return (
          <Field key={f.key} label={label}>
            {f.control === 'segmented' ? (
              <Segmented<string> value={String(value)} onChange={(v) => set(f.key, typeof value === 'number' ? Number(v) : v)} options={items.map((i) => ({ ...i, value: String(i.value) }))} />
            ) : (
              <Select<string | number> value={value as string | number} onChange={(v) => set(f.key, v)} options={items} />
            )}
            {f.control === 'segmented' && lockedHint && (
              <div className="mt-1 text-[11px] text-muted">🔒 {formatPartValue(t, f, lockedHint.value)}: {lockText(lockedHint.requires)}</div>
            )}
          </Field>
        );
      })}
      {step === 'design' && <p className="text-xs text-muted">{t(`part.${cat}.help`)}</p>}
    </div>
  );
}
