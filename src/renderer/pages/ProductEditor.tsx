/**
 * Three-panel product editor (spec §57): steps on the left, live parametric preview in the
 * middle, options on the right, live statistics along the bottom. Drafts autosave locally.
 */
import { AlertTriangle, Check, ChevronLeft, ChevronRight, Copy, Hammer, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  LAPTOP_STEPS, SERVER_STEPS, PERIPHERAL_STEPS, defaultPeripheralSpec, designPeripheral, isPeripheralCategory, defaultLaptopSpec, defaultServerSpec, designLaptop, designServer,
  assessDesign, capsOf, currentYear, defaultPartSpec, designContext, designCpu, designGpu, designPart, isPartCategory, makeProduct, player, previewMarket, BENCHMARKS, PART_STEPS,
  type CategoryId, type DesignIssue, type GameState, type PcSpec, type ProductSpec, type Tier,
} from '@engine/index';
import { ProductArt, type ArtView } from '@/components/ProductArt';
import { Button, Field, Segmented, Select, TextInput, cx } from '@/components/ui';
import { useT } from '@/i18n';
import { compact, int, money, pct } from '@/lib/format';
import { useGame } from '@/store/game';
import { CPU_STEPS, CpuOptions } from './editor/CpuOptions';
import { GPU_STEPS, GpuOptions } from './editor/GpuOptions';
import { PC_STEPS, PcOptions } from './editor/PcOptions';
import { PartOptions, PeripheralOptions } from './editor/PartOptions';
import { LaptopOptions, ServerOptions } from './editor/SystemOptions';

const STEPS: Record<CategoryId, readonly string[]> = {
  cpu: CPU_STEPS, gpu: GPU_STEPS, desktop: PC_STEPS, laptop: LAPTOP_STEPS, server: SERVER_STEPS,
  motherboard: PART_STEPS, ram: PART_STEPS, storage: PART_STEPS, psu: PART_STEPS, case: PART_STEPS, cooler: PART_STEPS,
  monitor: PERIPHERAL_STEPS, keyboard: PERIPHERAL_STEPS, mouse: PERIPHERAL_STEPS, headset: PERIPHERAL_STEPS, microphone: PERIPHERAL_STEPS, webcam: PERIPHERAL_STEPS, speakers: PERIPHERAL_STEPS, gamepad: PERIPHERAL_STEPS,
};

/** Default model name word per category. */
const NAME_WORD: Record<CategoryId, string> = {
  cpu: 'Core', gpu: 'Vision', desktop: 'Station', laptop: 'Book', server: 'Rack', motherboard: 'Board', ram: 'Memory', storage: 'Drive', psu: 'Power', case: 'Tower', cooler: 'Cooler',
  monitor: 'View', keyboard: 'Keys', mouse: 'Aim', headset: 'Sound', microphone: 'Voice', webcam: 'Cam', speakers: 'Audio', gamepad: 'Pad',
};

export function templateSpec(state: GameState, category: CategoryId, tier: Tier): ProductSpec | null {
  const caps = capsOf(state, state.playerId);
  const ctx = designContext(state, state.playerId);
  if (category === 'cpu') return designCpu(caps, tier, 'premium', ctx);
  if (category === 'gpu') return designGpu(caps, tier, 'premium', ctx);
  if (isPartCategory(category)) return designPart(category, caps, tier, ctx) ?? defaultPartSpec(category, caps);
  if (isPeripheralCategory(category)) return designPeripheral(category, caps, tier, ctx) ?? defaultPeripheralSpec(category);
  if (category === 'laptop') return designLaptop(state, state.playerId, tier) ?? defaultLaptopSpec(caps);
  if (category === 'server') return designServer(state, state.playerId, tier) ?? defaultServerSpec(caps);
  const pc: PcSpec = {
    kind: 'desktop',
    formFactor: 'mid',
    cpu: null,
    gpu: null,
    ramGB: 0,
    ramType: caps.memTypes[caps.memTypes.length - 1] ?? 'FPM',
    storageType: 'hdd',
    storageGB: 0.01,
    psuW: 300,
    psuTier: 'basic',
    cooler: 'stock',
    os: true,
  };
  return pc;
}

const draftKey = (c: CategoryId) => `pcet.draft.${c}`;

export function ProductEditor({ state, category, onExit }: { state: GameState; category: CategoryId; onExit: () => void }) {
  const t = useT();
  const send = useGame((s) => s.send);
  const go = useGame((s) => s.go);
  const year = currentYear(state);
  const caps = capsOf(state, state.playerId);
  const steps = STEPS[category];
  const [stepIdx, setStepIdx] = useState(0);
  const [view, setView] = useState<ArtView>('front');
  const [spec, setSpec] = useState<ProductSpec | null>(() => {
    try {
      const raw = localStorage.getItem(draftKey(category));
      if (raw) {
        const d = JSON.parse(raw) as { spec: ProductSpec };
        if (d.spec.kind === category) return d.spec;
      }
    } catch {
      /* ignore broken drafts */
    }
    return templateSpec(state, category, 'mainstream');
  });
  const [name, setName] = useState(() => `${player(state).shortName} ${NAME_WORD[category]} 100`);
  const [series, setSeries] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (spec) localStorage.setItem(draftKey(category), JSON.stringify({ spec, name, series }));
  }, [spec, name, series, category]);

  const assessment = useMemo(() => (spec ? assessDesign(state, state.playerId, spec) : null), [spec, state]);
  const preview = useMemo(() => {
    if (!spec || !assessment?.valid) return null;
    const p = makeProduct(state, state.playerId, spec, name, series, '__preview__');
    if (typeof p === 'string') return null;
    const price = Math.max(p.stats.unitCost * 1.5, 1);
    p.price = price;
    p.reviewScore = null;
    const m = previewMarket(state, p);
    return { price, ...m };
  }, [spec, assessment, state, name, series]);

  if (!spec) return null;
  const stats = assessment?.stats;
  // Part issues name a field; show the field's label instead of its id.
  const named = (i: DesignIssue): DesignIssue => (i.params?.field ? { ...i, params: { ...i.params, field: t(`part.${category}.${i.params.field}`) } } : i);
  const errors = (assessment?.issues.filter((i) => i.level === 'error') ?? []).map(named);
  const warnings = (assessment?.issues.filter((i) => i.level === 'warning') ?? []).map(named);
  const step = steps[stepIdx] as string;
  const p = player(state);
  const benches = BENCHMARKS.filter((b) => b.category === category);
  const headline = stats ? (stats.bench[benches[0]?.id ?? ''] ?? 0) : 0;
  const own = state.products.filter((x) => x.companyId === state.playerId && x.category === category);

  const start = async () => {
    setBusy(true);
    const r = await send({ type: 'product.create', spec, name, series });
    setBusy(false);
    if (r.ok) {
      localStorage.removeItem(draftKey(category));
      go('portfolio', r.id ?? null);
    }
  };

  const stepStatus = (s: string): 'ok' | 'warn' | 'none' => {
    if (s === 'identity') return name.trim() ? 'ok' : 'warn';
    if (s === 'review') return errors.length ? 'warn' : 'ok';
    const keys = errors.map((e) => e.key).join(' ');
    const map: Record<string, string[]> = {
      architecture: ['Node', 'Isa', 'Uarch', 'Shaders', 'Category'],
      cores: ['Cores', 'clock', 'base'],
      memory: ['Mem', 'l2', 'l3', 'vram', 'bus', 'Ram', 'storage', 'Storage'],
      power: ['tdp', 'Psu'],
      processor: ['NoCpu', 'Ram', 'Dgpu', 'srvSocket', 'srvNoGpu'],
      display: ['Option'],
      internals: ['lapThrottle', 'lapBattery'],
      chassis: ['srvHot'],
      memstore: ['Option', 'Ram'],
      features: ['Feature'],
      cooling: ['cooler'],
      design: ['Option', 'psu', 'oc', 'sfx', 'oled'],
    };
    return (map[s] ?? []).some((k) => keys.toLowerCase().includes(k.toLowerCase())) ? 'warn' : 'ok';
  };

  const statCell = (label: string, value: string, tone?: 'ok' | 'bad' | 'warn') => (
    <div className="min-w-0 px-3">
      <div className="truncate text-[11px] text-muted">{label}</div>
      <div className={cx('num truncate text-[15px] font-semibold', tone === 'ok' && 'text-ok', tone === 'bad' && 'text-bad', tone === 'warn' && 'text-warn')}>{value}</div>
    </div>
  );

  return (
    <div className="flex h-full flex-col">
      <div className="flex min-h-0 flex-1">
        {/* Left: steps */}
        <aside className="flex w-[260px] shrink-0 flex-col border-r border-line bg-sidebar">
          <div className="border-b border-line p-4">
            <button type="button" className="mb-2 flex items-center gap-1 text-xs text-muted hover:text-text" onClick={onExit}>
              <ChevronLeft size={14} /> {t('editor.categories')}
            </button>
            <div className="text-lg font-semibold">{t(`cat.${category}`)}</div>
            <div className="text-xs text-muted">{t('editor.subtitle', { year })}</div>
          </div>
          <nav className="flex-1 overflow-auto p-2">
            {steps.map((s, i) => {
              const st = stepStatus(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStepIdx(i)}
                  className={cx('mb-0.5 flex h-10 w-full items-center gap-3 rounded-btn px-3 text-sm', i === stepIdx ? 'bg-accent/15 text-accent' : 'text-muted hover:bg-hover hover:text-text')}
                >
                  <span className={cx('flex h-5 w-5 items-center justify-center rounded-full text-[10px]', st === 'ok' ? 'bg-ok/20 text-ok' : 'bg-warn/20 text-warn')}>
                    {st === 'ok' ? <Check size={12} /> : <AlertTriangle size={11} />}
                  </span>
                  {t(`step.${s}`)}
                </button>
              );
            })}
          </nav>
          <div className="space-y-2 border-t border-line p-3">
            <div className="text-[11px] uppercase tracking-wide text-muted">{t('editor.templates')}</div>
            <div className="grid grid-cols-2 gap-1">
              {(['budget', 'mainstream', 'enthusiast', 'pro'] as Tier[]).map((tier) => (
                <Button key={tier} size="sm" onClick={() => setSpec(templateSpec(state, category, tier) ?? spec)}>
                  {t(`tier.${tier}`)}
                </Button>
              ))}
            </div>
            {own.length > 0 && (
              <Select<string>
                value=""
                onChange={(id) => {
                  const src = own.find((x) => x.id === id);
                  if (src) {
                    setSpec(structuredClone(src.spec));
                    setName(`${src.name} II`);
                    setSeries(src.series);
                  }
                }}
                options={[{ value: '', label: `⧉ ${t('editor.copyFrom')}`, disabled: true }, ...own.map((x) => ({ value: x.id, label: x.name }))]}
              />
            )}
          </div>
        </aside>

        {/* Center: preview */}
        <section className="relative flex min-w-0 flex-1 flex-col bg-bg">
          <div className="flex items-center justify-between border-b border-line px-4 py-2">
            <div className="min-w-0">
              <div className="truncate font-semibold">{name || '—'}</div>
              <div className="truncate text-xs text-muted">{series || t('editor.noSeries')}</div>
            </div>
            <Segmented<ArtView> value={view} onChange={setView} options={[{ value: 'front', label: t('view.front') }, { value: 'back', label: t(category === 'desktop' ? 'view.side' : 'view.back') }]} />
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center p-8">
            <ProductArt
              spec={spec}
              color={p.color}
              brand={p.shortName}
              model={name.replace(p.shortName, '').trim()}
              view={category === 'desktop' ? (view === 'front' ? 'back' : 'front') : view}
              animate
              className="max-h-[420px] w-full max-w-[560px] drop-shadow-2xl"
            />
          </div>
          {stats && (
            <div className="grid grid-cols-4 gap-px border-t border-line bg-line text-xs">
              {stats.dieMm2 !== undefined && <div className="bg-surface px-4 py-2"><span className="text-muted">{t('stat.die')}</span> <span className="num">{stats.dieMm2} mm²</span></div>}
              {stats.transistorsM !== undefined && <div className="bg-surface px-4 py-2"><span className="text-muted">{t('stat.transistors')}</span> <span className="num">{compact(stats.transistorsM * 1e6)}</span></div>}
              {stats.yield !== undefined && <div className="bg-surface px-4 py-2"><span className="text-muted">{t('stat.yield')}</span> <span className="num">{pct(stats.yield)}</span></div>}
              <div className="bg-surface px-4 py-2"><span className="text-muted">{t('stat.difficulty')}</span> <span className="num">{stats.difficulty.toFixed(0)}</span></div>
            </div>
          )}
        </section>

        {/* Right: options */}
        <aside className="flex w-[360px] shrink-0 flex-col border-l border-line bg-surface">
          <div className="border-b border-line px-4 py-3 text-sm font-semibold">{t(`step.${step}`)}</div>
          <div className="flex-1 overflow-auto p-4">
            {step === 'identity' && (
              <div className="space-y-4">
                <Field label={t('editor.name')}>
                  <TextInput value={name} maxLength={48} onChange={(e) => setName(e.target.value)} />
                </Field>
                <Field label={t('editor.series')}>
                  <TextInput value={series} maxLength={32} placeholder="Nova" onChange={(e) => setSeries(e.target.value)} />
                </Field>
                <p className="text-xs text-muted">{t('editor.identityHelp')}</p>
              </div>
            )}
            {step === 'review' && (
              <div className="space-y-3 text-sm">
                {errors.length === 0 && warnings.length === 0 && <div className="text-ok">{t('editor.allGood')}</div>}
                {errors.map((e, i) => (
                  <div key={`e${i}`} className="flex gap-2 text-bad"><AlertTriangle size={15} className="mt-0.5 shrink-0" />{t(e.key, e.params)}</div>
                ))}
                {warnings.map((e, i) => (
                  <div key={`w${i}`} className="flex gap-2 text-warn"><AlertTriangle size={15} className="mt-0.5 shrink-0" />{t(e.key, e.params)}</div>
                ))}
                {stats && (
                  <div className="space-y-1.5 border-t border-line pt-3">
                    {benches.map((b) => (
                      <div key={b.id} className="flex justify-between">
                        <span className="text-muted">{t(`bench.${b.id}`)}</span>
                        <span className="num">{compact(stats.bench[b.id] ?? 0)}</span>
                      </div>
                    ))}
                  </div>
                )}
                {preview && (
                  <div className="space-y-1.5 border-t border-line pt-3">
                    <div className="flex justify-between"><span className="text-muted">{t('editor.bestSegment')}</span><span>{preview.segmentId ? t(`seg.${preview.segmentId}`) : '—'}</span></div>
                    <div className="flex justify-between"><span className="text-muted">{t('editor.estReview')}</span><span className="num">{preview.review.toFixed(1)} / 10</span></div>
                    <div className="flex justify-between"><span className="text-muted">{t('editor.estUnits')}</span><span className="num">{int(preview.units)} / {t('unit.month')}</span></div>
                    <p className="text-xs text-muted">{t('editor.estHelp', { price: money(preview.price) })}</p>
                  </div>
                )}
              </div>
            )}
            {category === 'cpu' && spec.kind === 'cpu' && <CpuOptions step={step} spec={spec} caps={caps} year={year} onChange={setSpec} />}
            {category === 'gpu' && spec.kind === 'gpu' && <GpuOptions step={step} spec={spec} caps={caps} onChange={setSpec} />}
            {category === 'desktop' && spec.kind === 'desktop' && <PcOptions step={step} spec={spec} caps={caps} state={state} year={year} onChange={setSpec} />}
            {category === 'laptop' && spec.kind === 'laptop' && step !== 'identity' && step !== 'review' && <LaptopOptions step={step} spec={spec} caps={caps} state={state} year={year} onChange={setSpec} />}
            {category === 'server' && spec.kind === 'server' && step !== 'identity' && step !== 'review' && <ServerOptions step={step} spec={spec} caps={caps} state={state} year={year} onChange={setSpec} />}
            {spec.kind === category && isPartCategory(spec.kind) && step !== 'identity' && step !== 'review' && <PartOptions step={step} spec={spec as Parameters<typeof PartOptions>[0]['spec']} caps={caps} year={year} onChange={setSpec} />}
            {spec.kind === category && isPeripheralCategory(spec.kind) && step !== 'identity' && step !== 'review' && <PeripheralOptions step={step} spec={spec as Parameters<typeof PeripheralOptions>[0]['spec']} caps={caps} year={year} onChange={setSpec} />}
          </div>
          <div className="flex items-center gap-2 border-t border-line p-3">
            <Button variant="ghost" size="sm" title={t('editor.reset')} onClick={() => setSpec(templateSpec(state, category, 'mainstream') ?? spec)}>
              <RotateCcw size={15} />
            </Button>
            <Button size="sm" disabled={stepIdx === 0} onClick={() => setStepIdx(stepIdx - 1)}>
              <ChevronLeft size={15} />
            </Button>
            <Button size="sm" disabled={stepIdx === steps.length - 1} onClick={() => setStepIdx(stepIdx + 1)}>
              <ChevronRight size={15} />
            </Button>
            <Button variant="primary" className="ml-auto" disabled={!assessment?.valid || busy || !name.trim() || (stats ? p.cash < stats.devCost && state.settings.mode !== 'sandbox' : true)} onClick={() => void start()}>
              <Hammer size={15} /> {t('editor.start')}
            </Button>
          </div>
        </aside>
      </div>

      {/* Bottom: live stats */}
      <div className="flex h-[64px] shrink-0 items-center divide-x divide-line border-t border-line bg-surface">
        {stats ? (
          <>
            {statCell(t('stat.unitCost'), money(stats.unitCost))}
            {statCell(t('stat.devCost'), money(stats.devCost), p.cash < stats.devCost ? 'bad' : undefined)}
            {statCell(t('stat.devTime'), t('unit.days', { n: stats.devDays }))}
            {statCell(t(`bench.${benches[0]?.id ?? ''}`), compact(headline))}
            {statCell(t('stat.power'), `${stats.powerW.toFixed(stats.powerW < 10 ? 1 : 0)} W`)}
            {statCell(t('stat.thermal'), stats.thermal.toFixed(0), stats.thermal < 35 ? 'bad' : stats.thermal < 55 ? 'warn' : 'ok')}
            {statCell(t('stat.durability'), stats.durability.toFixed(0))}
            {statCell(t('stat.quality'), stats.quality.toFixed(0))}
            {statCell(t('stat.estPrice'), preview ? money(preview.price) : '—')}
            {statCell(t('stat.estProfit'), preview ? money((preview.price - stats.unitCost) * preview.units, { signed: true }) + '/' + t('unit.mo') : '—', 'ok')}
            {statCell(t('stat.issues'), String(errors.length + warnings.length), errors.length ? 'bad' : warnings.length ? 'warn' : 'ok')}
          </>
        ) : (
          <div className="px-4 text-sm text-bad">{errors[0] ? t(errors[0].key, errors[0].params) : t('editor.invalid')}</div>
        )}
        <div className="ml-auto flex items-center gap-1 px-3 text-xs text-muted">
          <Copy size={12} /> {t('editor.draftSaved')}
        </div>
      </div>
    </div>
  );
}
