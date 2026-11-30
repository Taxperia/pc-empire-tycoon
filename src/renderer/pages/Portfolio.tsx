/** Product portfolio and product detail (spec §58–59). */
import { AlertTriangle, Package, Rocket, Square } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { QC_LEVELS, WARRANTY_MONTHS, canProduceAt, firmwareCost, pipelineUnits, qcAllowed, recallCost, type QcLevel, BENCHMARKS, isPeripheralCategory, peripheralFields, LAPTOP_FIELDS, PART_FIELDS, SERVER_FIELDS, isFieldVisible, type FieldDef, orderQuote, pcComponents, suggestedPrice, type GameState, type PartSpec, type PeripheralSpec, type Product } from '@engine/index';
import { formatPartValue, partFieldLabel } from './editor/PartOptions';
import { ProductArt } from '@/components/ProductArt';
import { Badge, Bar, Button, Card, Empty, Field, NumberInput, Progress, Select, Stat, Tabs, cx } from '@/components/ui';
import { useT } from '@/i18n';
import { clock, compact, gameDate, int, memSize, money, pct, storageSize } from '@/lib/format';
import { useGame } from '@/store/game';

const STATUS_TONE = { development: 'info', ready: 'accent', onSale: 'ok', discontinued: 'neutral' } as const;

function SpecTable({ p }: { p: Product }) {
  const t = useT();
  const s = p.spec;
  const rows: Array<[string, string]> = [];
  if (s.kind === 'cpu') {
    rows.push(
      [t('cpu.isa'), s.arch], [t('cpu.uarch'), t('cpu.gen', { gen: s.uarchGen })], [t('cpu.node'), `${s.nodeNm} nm`], [t('cpu.cores'), `${s.cores}C / ${s.smt ? s.cores * 2 : s.cores}T`],
      [t('cpu.base'), clock(s.baseGHz)], [t('cpu.boost'), clock(s.boostGHz)], [t('cpu.l2'), `${s.l2KBPerCore} KB`], [t('cpu.l3'), `${s.l3MB} MB`],
      [t('cpu.memType'), `${s.memType} × ${s.memChannels}`], [t('cpu.tdp'), `${s.tdpW} W`], [t('cpu.igpu'), s.igpu ? '✓' : '—'], [t('cpu.chiplet'), s.chiplet ? '✓' : '—'],
    );
  } else if (s.kind === 'gpu') {
    rows.push(
      [t('gpu.uarch'), t('gpu.gen', { gen: s.uarchGen })], [t('cpu.node'), `${s.nodeNm} nm`], [t('gpu.shaders'), int(s.shaders)], [t('gpu.boost'), `${s.boostMHz} MHz`],
      [t('gpu.memType'), s.memType], [t('gpu.vram'), memSize(s.vramGB)], [t('gpu.bus'), `${s.busWidth}-bit`], [t('gpu.cooler'), t(`gpu.cooler.${s.cooler}`)], [t('gpu.tbp'), `${s.tbpW} W`],
      [t('gpu.rt'), s.rtCores ? '✓' : '—'], [t('gpu.ai'), s.aiCores ? '✓' : '—'],
    );
  } else if (s.kind === 'laptop' || s.kind === 'server') {
    rows.push([t('pc.cpu'), s.kind === 'server' && s.sockets > 1 ? `${s.sockets} × ${s.cpu?.name ?? '—'}` : (s.cpu?.name ?? '—')]);
    if (s.gpu && (s.kind === 'laptop' || s.gpus > 0)) rows.push([t('pc.gpu'), s.kind === 'server' ? `${s.gpus} × ${s.gpu.name}` : s.gpu.name]);
    const fields = (s.kind === 'laptop' ? LAPTOP_FIELDS : SERVER_FIELDS) as readonly FieldDef<typeof s>[];
    for (const f of fields) {
      if (isFieldVisible(s, f)) rows.push([t(`sys.${s.kind}.${f.key}`), formatPartValue(t, f as unknown as FieldDef, (s as unknown as Record<string, unknown>)[f.key])]);
    }
  } else if (s.kind !== 'desktop' && isPeripheralCategory(s.kind)) {
    const ps = s as PeripheralSpec;
    for (const f of peripheralFields(ps.kind)) {
      if (isFieldVisible(ps, f)) rows.push([t(`per.${s.kind}.${f.key}`), formatPartValue(t, f as unknown as FieldDef, (s as unknown as Record<string, unknown>)[f.key])]);
    }
  } else if (s.kind !== 'desktop') {
    const ps = s as PartSpec;
    for (const f of PART_FIELDS[ps.kind]) {
      if (isFieldVisible(ps, f)) rows.push([partFieldLabel(t, ps.kind, f.key), formatPartValue(t, f, (s as unknown as Record<string, unknown>)[f.key])]);
    }
  } else {
    for (const [cat, ref] of Object.entries(s.parts ?? {})) if (ref) rows.push([t(`cat.${cat}`), ref.name]);
    rows.push(
      [t('pc.cpu'), s.cpu?.name ?? '—'], [t('pc.gpu'), s.gpu?.name ?? (s.cpu?.igpu ? t('pc.useIgpu') : t('pc.basicGraphics'))], [t('pc.ram', { type: s.ramType }), memSize(s.ramGB)],
      [t('pc.storageType'), `${t(`storage.${s.storageType}`)} · ${storageSize(s.storageGB)}`], [t('pc.psu'), `${s.psuW} W ${t(`pc.psu.${s.psuTier}`)}`], [t('pc.case'), t(`pc.case.${s.formFactor}`)], [t('pc.os'), s.os ? '✓' : '—'],
    );
  }
  rows.push([t('stat.power'), `${p.stats.powerW} W`], [t('stat.thermal'), p.stats.thermal.toFixed(0)], [t('stat.quality'), p.stats.quality.toFixed(0)], [t('stat.durability'), p.stats.durability.toFixed(0)]);
  return (
    <div className="grid grid-cols-2 gap-x-6">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between border-b border-line/60 py-1.5 text-sm">
          <span className="text-muted">{k}</span>
          <span className="num">{v}</span>
        </div>
      ))}
    </div>
  );
}

function Benchmarks({ p, state }: { p: Product; state: GameState }) {
  const t = useT();
  const benches = BENCHMARKS.filter((b) => b.category === p.category);
  const [bench, setBench] = useState(benches[0]?.id ?? '');
  const peers = state.products.filter((x) => x.category === p.category && x.status === 'onSale' && x.id !== p.id);
  const rows = [p, ...peers].sort((a, b) => (b.stats.bench[bench] ?? 0) - (a.stats.bench[bench] ?? 0)).slice(0, 10);
  if (!rows.includes(p)) rows.push(p);
  const max = Math.max(...rows.map((r) => r.stats.bench[bench] ?? 0));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1">
        {benches.map((b) => (
          <Button key={b.id} size="sm" variant={bench === b.id ? 'primary' : 'secondary'} onClick={() => setBench(b.id)}>
            {t(`bench.${b.id}`)}
          </Button>
        ))}
      </div>
      <div className="space-y-2">
        {rows.map((r) => (
          <Bar key={r.id} label={r.name} value={r.stats.bench[bench] ?? 0} max={max} display={compact(r.stats.bench[bench] ?? 0)} highlight={r.id === p.id} />
        ))}
      </div>
      <p className="text-xs text-muted">{t('bench.help')}</p>
    </div>
  );
}

function Actions({ p, state }: { p: Product; state: GameState }) {
  const t = useT();
  const send = useGame((s) => s.send);
  const [price, setPrice] = useState(p.price);
  const [units, setUnits] = useState(Math.max(1000, p.lastMonthUnits * 2 || 2000));
  const [restock, setRestock] = useState(p.autoRestock);
  const [marketing, setMarketing] = useState(p.marketingPerMonth);
  useEffect(() => {
    setPrice(p.price);
    setRestock(p.autoRestock);
    setMarketing(p.marketingPerMonth);
  }, [p.id, p.price, p.autoRestock, p.marketingPerMonth]);
  const factories = state.operations.factories.filter((f) => canProduceAt(state, p, f));
  const [source, setSource] = useState(p.restockFactoryId ?? '');
  const src = factories.some((f) => f.id === source) ? source : '';
  const quote = orderQuote(state, p, Math.max(1, units), src || undefined);
  const margin = price > 0 ? (price - p.avgUnitCost) / price : 0;
  const pipeline = pipelineUnits(p);
  const qcOk = (q: QcLevel) => qcAllowed(state, q);
  const b = quote.breakdown;

  if (p.status === 'development') {
    return (
      <div className="space-y-3">
        <div className="flex justify-between text-sm">
          <span>{t('product.developing')}</span>
          <span className="num">{Math.floor(p.devDaysDone)} / {p.stats.devDays} {t('unit.daysShort')}</span>
        </div>
        <Progress value={p.devDaysDone / p.stats.devDays} />
        <Button variant="danger" size="sm" onClick={() => void send({ type: 'product.discontinue', productId: p.id })}>
          {t('product.cancelDev')}
        </Button>
      </div>
    );
  }
  if (p.status === 'discontinued') return <div className="text-sm text-muted">{t('product.discontinuedText')}</div>;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[1fr_auto] items-end gap-2">
        <Field label={t('product.price')} hint={t('product.margin', { m: (margin * 100).toFixed(0) })}>
          <NumberInput value={price} min={0.01} step={1} onChange={setPrice} />
        </Field>
        <Button onClick={() => void send({ type: 'product.price', productId: p.id, price })}>{t('action.apply')}</Button>
      </div>
      <button type="button" className="text-xs text-accent" onClick={() => setPrice(suggestedPrice(state, p))}>
        {t('product.suggest', { p: money(suggestedPrice(state, p)) })}
      </button>
      {p.issue && !p.issue.resolved && (
        <div className="space-y-2 rounded-card border border-bad/50 bg-bad/10 p-3 text-sm">
          <div className="flex items-center gap-2 font-semibold text-bad"><AlertTriangle size={15} /> {t(`issue.kind.${p.issue.kind}`)}</div>
          <p className="text-xs">{t(`issue.text.${p.issue.kind}`)}</p>
          <div className="flex gap-2">
            {p.issue.kind === 'firmware' && (
              <Button size="sm" disabled={p.issue.fixDay !== undefined} onClick={() => void send({ type: 'product.firmware', productId: p.id })}>
                {p.issue.fixDay !== undefined ? t('issue.fixing', { n: Math.max(0, p.issue.fixDay - state.day) }) : t('issue.firmware', { c: money(firmwareCost(p)) })}
              </Button>
            )}
            <Button size="sm" variant="danger" onClick={() => void send({ type: 'product.recall', productId: p.id })}>{t('issue.recall', { c: money(recallCost(state, p)) })}</Button>
          </div>
        </div>
      )}
      <Field label={t('product.source')}>
        <Select<string> value={src} onChange={setSource} options={[{ value: '', label: t('product.contract') }, ...factories.map((f) => ({ value: f.id, label: `${t(`factory.type.${f.type}`)} · ${f.city}` }))]} />
      </Field>
      <div className="grid grid-cols-[1fr_auto] items-end gap-2">
        <Field label={t('product.order')} hint={`${money(quote.total)} · ${t('unit.days', { n: quote.days })}`}>
          <NumberInput value={units} min={1} step={500} onChange={(v) => setUnits(Math.max(1, Math.floor(v)))} />
        </Field>
        <Button disabled={!!quote.error} title={quote.error ? t(quote.error) : undefined} onClick={() => void send({ type: 'product.order', productId: p.id, units, factoryId: src || undefined })}>{t('action.order')}</Button>
      </div>
      <div className="text-xs text-muted">
        {t('product.unitCostQuote', { c: money(quote.unitCost) })} · {t('product.quoteParts', { base: money(b.base), mat: money(b.materials, { signed: true }), ship: money(b.shipping), duty: money(b.duty) })} · {t('product.defects', { d: pct(quote.defectRate, 2) })}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('ops.qc')}>
          <Select<QcLevel> value={p.qc ?? 'standard'} onChange={(v) => void send({ type: 'product.qc', productId: p.id, level: v })} options={QC_LEVELS.map((q) => ({ value: q, label: qcOk(q) ? t(`qc.${q}`) : `🔒 ${t(`qc.${q}`)}`, disabled: !qcOk(q) }))} />
        </Field>
        <Field label={t('ops.warranty')}>
          <Select<number> value={p.warrantyMonths ?? 12} onChange={(v) => void send({ type: 'product.warranty', productId: p.id, months: v })} options={WARRANTY_MONTHS.map((m) => ({ value: m, label: t('ops.months', { n: m }) }))} />
        </Field>
      </div>
      {p.status === 'onSale' && (
        <>
          <div className="grid grid-cols-[1fr_auto] items-end gap-2">
            <Field label={t('product.autoRestock')} hint={restock ? int(restock) : t('settings.off')}>
              <NumberInput value={restock} min={0} step={1000} onChange={(v) => setRestock(Math.max(0, Math.floor(v)))} />
            </Field>
            <Button onClick={() => void send({ type: 'product.restock', productId: p.id, target: restock, factoryId: src || undefined })}>{t('action.apply')}</Button>
          </div>
          <div className="grid grid-cols-[1fr_auto] items-end gap-2">
            <Field label={t('product.marketing')} hint={`${money(marketing)}/${t('unit.mo')}`}>
              <NumberInput value={marketing} min={0} step={10000} onChange={(v) => setMarketing(Math.max(0, v))} />
            </Field>
            <Button onClick={() => void send({ type: 'product.marketing', productId: p.id, perMonth: marketing })}>{t('action.apply')}</Button>
          </div>
        </>
      )}
      <div className="flex gap-2 border-t border-line pt-3">
        {p.status === 'ready' && (
          <Button variant="primary" disabled={p.inventory + pipeline === 0} title={p.inventory + pipeline === 0 ? t('product.needStock') : undefined} onClick={() => void send({ type: 'product.launch', productId: p.id })}>
            <Rocket size={15} /> {t('product.launch')}
          </Button>
        )}
        <Button variant="danger" onClick={() => void send({ type: 'product.discontinue', productId: p.id })}>
          <Square size={14} /> {t('product.discontinue')}
        </Button>
      </div>
    </div>
  );
}

function Detail({ p, state }: { p: Product; state: GameState }) {
  const t = useT();
  const [tab, setTab] = useState<'overview' | 'specs' | 'bench'>('overview');
  const owner = state.companies.find((c) => c.id === p.companyId);
  const pipeline = pipelineUnits(p);
  return (
    <Card pad={false} className="flex h-full flex-col">
      <div className="flex gap-4 border-b border-line p-4">
        <div className="h-28 w-40 shrink-0 rounded-card bg-surface2 p-2">
          <ProductArt spec={p.spec} color={owner?.color} brand={owner?.shortName} model={p.name} className="h-full w-full" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-xl font-semibold">{p.name}</h3>
            <Badge tone={STATUS_TONE[p.status]}>{t(`status.${p.status}`)}</Badge>
          </div>
          <div className="text-sm text-muted">
            {t(`cat.${p.category}`)} {p.launchedDay !== null && `· ${t('product.launched', { d: gameDate(state.settings.startYear, p.launchedDay) })}`}
          </div>
          <div className="mt-3 grid grid-cols-5 gap-3">
            <Stat label={t('product.price')} value={money(p.price)} />
            <Stat label={t('product.stock')} value={int(p.inventory)} sub={pipeline ? t('product.inProduction', { n: int(pipeline) }) : undefined} tone={p.status === 'onSale' && p.inventory === 0 ? 'bad' : undefined} />
            <Stat label={t('product.sold')} value={int(p.unitsSold)} sub={t('product.lastMonth', { n: int(p.lastMonthUnits) })} />
            <Stat label={t('product.revenue')} value={money(p.revenue)} sub={t('product.gross', { v: money(p.grossProfit) })} />
            <Stat label={t('product.review')} value={p.reviewScore !== null ? `${p.reviewScore.toFixed(1)}/10` : '—'} tone={p.reviewScore !== null ? (p.reviewScore >= 7 ? 'ok' : p.reviewScore < 4.5 ? 'bad' : undefined) : undefined} />
          </div>
          {p.missedUnits > 0 && <div className="mt-2 text-xs text-warn">{t('product.missed', { n: int(p.missedUnits) })}</div>}
          <OemLine p={p} state={state} />
        </div>
      </div>
      <div className="px-4">
        <Tabs value={tab} onChange={setTab} tabs={[{ value: 'overview', label: t('tab.manage') }, { value: 'specs', label: t('tab.specs') }, { value: 'bench', label: t('tab.bench') }]} />
      </div>
      <div className="flex-1 overflow-auto p-4">
        {tab === 'overview' && <Actions p={p} state={state} />}
        {tab === 'specs' && <SpecTable p={p} />}
        {tab === 'bench' && <Benchmarks p={p} state={state} />}
      </div>
    </Card>
  );
}

export function Portfolio({ state }: { state: GameState }) {
  const t = useT();
  const selected = useGame((s) => s.selectedProduct);
  const go = useGame((s) => s.go);
  const [show, setShow] = useState<'active' | 'all'>('active');
  const mine = useMemo(
    () => state.products.filter((p) => p.companyId === state.playerId && (show === 'all' || p.status !== 'discontinued')).sort((a, b) => b.createdDay - a.createdDay),
    [state.products, state.playerId, show],
  );
  const current = mine.find((p) => p.id === selected) ?? mine[0];
  if (mine.length === 0)
    return (
      <div className="p-5">
        <Empty icon={<Package size={32} />} title={t('portfolio.empty')} text={t('portfolio.emptyText')} action={<Button variant="primary" onClick={() => go('newProduct')}>{t('nav.newProduct')}</Button>} />
      </div>
    );
  return (
    <div className="grid h-full grid-cols-[360px_1fr] gap-4 p-5">
      <div className="flex min-h-0 flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t('nav.portfolio')}</h2>
          <div className="flex gap-1">
            <Button size="sm" variant={show === 'active' ? 'primary' : 'ghost'} onClick={() => setShow('active')}>{t('portfolio.active')}</Button>
            <Button size="sm" variant={show === 'all' ? 'primary' : 'ghost'} onClick={() => setShow('all')}>{t('portfolio.all')}</Button>
          </div>
        </div>
        <div className="min-h-0 flex-1 space-y-2 overflow-auto pr-1">
          {mine.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => go('portfolio', p.id)}
              className={cx('flex w-full items-center gap-3 rounded-card border p-3 text-left', current?.id === p.id ? 'border-accent bg-accent/10' : 'border-line bg-surface hover:bg-hover')}
            >
              <div className="h-12 w-16 shrink-0">
                <ProductArt spec={p.spec} color={state.companies[0]?.color} className="h-full w-full" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate font-medium">{p.name}</span>
                  <Badge tone={STATUS_TONE[p.status]}>{t(`status.${p.status}`)}</Badge>
                </div>
                <div className="num truncate text-xs text-muted">
                  {money(p.price)} · {int(p.unitsSold)} {t('product.unitsShort')} · {t('product.stockShort', { n: int(p.inventory) })}
                </div>
                {p.status === 'development' && <Progress value={p.devDaysDone / p.stats.devDays} className="mt-1.5" />}
              </div>
            </button>
          ))}
        </div>
      </div>
      {current && <Detail p={current} state={state} />}
    </div>
  );
}

/** Systems from other companies that use this product as a component, and what they bought. */
function OemLine({ p, state }: { p: Product; state: GameState }) {
  const t = useT();
  const users = state.products.filter(
    (x) => x.status === 'onSale' && x.spec.kind === 'desktop' && x.companyId !== p.companyId && pcComponents(x.spec).some((r) => r.productId === p.id),
  );
  if (p.category === 'desktop' || (!users.length && !p.oemUnitsSold)) return null;
  const names = users.slice(0, 4).map((x) => x.name).join(', ') + (users.length > 4 ? ` +${users.length - 4}` : '');
  return (
    <div className="mt-2 text-xs text-muted">
      {t('product.oem', { n: int(p.oemUnitsSold ?? 0), m: int(p.oemLastMonthUnits ?? 0), v: money(p.oemRevenue ?? 0) })}
      {users.length > 0 && <> · {t('product.oemUsers', { list: names })}</>}
    </div>
  );
}
