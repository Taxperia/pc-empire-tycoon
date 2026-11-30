/**
 * Operations (spec §28–32): own factories and fabs, supply chain (suppliers, shipping, commodity
 * prices) and quality / after-sales. Every value shown comes from the engine; buttons send commands.
 */
import { AlertTriangle, Factory as FactoryIcon, Hammer, Wrench } from 'lucide-react';
import { useState } from 'react';
import {
  AUTOMATION, COUNTRIES, FACTORY_DEFS, FACTORY_TYPES, MAINTENANCE_LEVELS, MATERIALS, MAX_LINES, QC, SHIPPING, SHIPPING_MODES, SUPPLIERS, SUPPLIER_TIERS,
  automateCost, capsOf, defectOf, expandCost, factoryBuildCost, factoryMonthlyCost, factoryNominalCapacity, factoryWorkers, foundryPrice, retoolCost,
  type Factory, type FactoryType, type GameState, type Maintenance, type ShippingMode, type SupplierTier,
} from '@engine/index';
import { Badge, Button, Card, Empty, Field, NumberInput, Progress, Segmented, Select, Stat, Tabs, Toggle, cx } from '@/components/ui';
import { useTechName } from '@/components/NewsLine';
import { useT } from '@/i18n';
import { compact, int, money, pct } from '@/lib/format';
import { useGame } from '@/store/game';
import { unlockingTech } from './editor/locks';

type Tab = 'factories' | 'supply' | 'quality';

const BUILD_DAYS = (type: FactoryType) => FACTORY_DEFS[type].buildDays;

function BuildForm({ state }: { state: GameState }) {
  const t = useT();
  const techName = useTechName();
  const send = useGame((s) => s.send);
  const caps = capsOf(state, state.playerId);
  const [type, setType] = useState<FactoryType>('assembly');
  const [country, setCountry] = useState(state.companies.find((c) => c.id === state.playerId)?.country ?? 'TR');
  const [lines, setLines] = useState(1);
  const nodes = [...caps.nodes].sort((a, b) => a - b);
  const [node, setNode] = useState(nodes[0] ?? 3000);
  const locked = !caps.features.has(FACTORY_DEFS[type].requires);
  const cost = factoryBuildCost(state, type, lines, type === 'fab' ? node : undefined);
  const preview: Factory = {
    id: '', type, country, city: '', lines, automation: 1, shifts: type === 'fab' ? 3 : 1, maintenance: 'standard', condition: 100, downDays: 0,
    builtDay: 0, readyDay: 0, invested: cost, bookValue: cost, nodeNm: type === 'fab' ? node : undefined,
  };
  const req = locked ? unlockingTech((u) => u.kind === 'feature' && u.id === FACTORY_DEFS[type].requires) : null;
  return (
    <Card title={t('ops.build')}>
      <div className="space-y-3">
        <Field label={t('ops.factoryType')}>
          <Segmented<FactoryType> value={type} onChange={setType} options={FACTORY_TYPES.map((f) => ({ value: f, label: t(`factory.type.${f}`) }))} />
        </Field>
        <p className="text-xs text-muted">{t(`factory.type.${type}.desc`)} · {FACTORY_DEFS[type].categories.map((c) => t(`cat.${c}`)).join(', ')}</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('ops.country')}>
            <Select<string> value={country} onChange={setCountry} options={COUNTRIES.map((c) => ({ value: c.id, label: `${t(`country.${c.id}`)} · ${t('ops.labor')} ×${c.labor.toFixed(2)}` }))} />
          </Field>
          <Field label={t('ops.lines')}>
            <NumberInput value={lines} min={1} max={MAX_LINES} step={1} onChange={(v) => setLines(Math.max(1, Math.min(MAX_LINES, Math.floor(v))))} />
          </Field>
        </div>
        {type === 'fab' && (
          <Field label={t('ops.node')}>
            <Select<number> value={node} onChange={setNode} options={nodes.map((n) => ({ value: n, label: n >= 1000 ? `${n / 1000} µm` : `${n} nm` }))} />
          </Field>
        )}
        <div className="grid grid-cols-3 gap-3 rounded-card bg-surface2 p-3">
          <Stat label={t('ops.buildCost')} value={money(cost)} />
          <Stat label={t('ops.buildTime')} value={t('unit.days', { n: BUILD_DAYS(type) })} />
          <Stat label={t('ops.monthlyCost')} value={money(factoryMonthlyCost(state, preview))} sub={t('ops.workers', { n: int(factoryWorkers(preview)) })} />
        </div>
        <div className="text-xs text-muted">
          {type === 'fab'
            ? t('ops.fabCapacity', { n: int(factoryNominalCapacity(preview) * 30) })
            : t('ops.capacity', { n: int(factoryNominalCapacity(preview)) })}
        </div>
        <Button
          variant="primary"
          disabled={locked || (state.settings.mode !== 'sandbox' && (state.companies.find((c) => c.id === state.playerId)?.cash ?? 0) < cost)}
          title={req ? t('editor.requires', { tech: techName(req) }) : undefined}
          onClick={() => void send({ type: 'factory.build', factoryType: type, country, lines, nodeNm: type === 'fab' ? node : undefined })}
        >
          <Hammer size={15} /> {t('ops.buildButton')}
        </Button>
        {req && <div className="text-xs text-warn">🔒 {t('editor.requires', { tech: techName(req) })}</div>}
        {!req && state.settings.mode !== 'sandbox' && (state.companies.find((c) => c.id === state.playerId)?.cash ?? 0) < cost && <div className="text-xs text-warn">{t('error.noCash')}</div>}
      </div>
    </Card>
  );
}

function FactoryCard({ f, state }: { f: Factory; state: GameState }) {
  const t = useT();
  const send = useGame((s) => s.send);
  const caps = capsOf(state, state.playerId);
  const ready = state.day >= f.readyDay;
  const next = AUTOMATION[f.automation];
  const aCost = automateCost(state, f);
  const busy = state.products.some((p) => p.orders.some((o) => o.factoryId === f.id));
  const newer = f.type === 'fab' ? [...caps.nodes].filter((n) => n < (f.nodeNm ?? 0)).sort((a, b) => b - a) : [];
  const [retool, setRetool] = useState(newer[0] ?? 0);
  const status = !ready ? <Badge tone="info">{t('ops.status.building', { n: f.readyDay - state.day })}</Badge> : f.downDays > 0 ? <Badge tone="bad">{t('ops.status.down', { n: f.downDays })}</Badge> : <Badge tone="ok">{t('ops.status.running')}</Badge>;
  const queue = state.products.flatMap((p) => p.orders.filter((o) => o.factoryId === f.id).map((o) => ({ p, o })));
  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <FactoryIcon size={16} /> {t(`factory.type.${f.type}`)} · {f.city}, {t(`country.${f.country}`)}
          {f.type === 'fab' && f.nodeNm && <span className="num text-muted">· {f.nodeNm >= 1000 ? `${f.nodeNm / 1000} µm` : `${f.nodeNm} nm`}</span>}
        </span>
      }
      actions={status}
    >
      <div className="grid grid-cols-6 gap-3">
        <Stat label={t('ops.lines')} value={f.lines} />
        <Stat label={t('ops.automation')} value={`${f.automation} / 4`} />
        <Stat label={f.type === 'fab' ? t('ops.wafersMonth') : t('ops.capacityDay')} value={compact(factoryNominalCapacity(f) * (f.type === 'fab' ? 30 : 1))} sub={t('ops.workers', { n: int(factoryWorkers(f)) })} />
        <Stat label={t('ops.utilization')} value={f.last ? pct(f.last.utilization, 0) : '—'} sub={f.last ? t('ops.unitsMonth', { n: compact(f.last.units) }) : undefined} />
        <Stat label={t('ops.monthlyCost')} value={money(factoryMonthlyCost(state, f))} />
        <Stat label={t('ops.bookValue')} value={money(f.bookValue)} />
      </div>
      <div className="mt-3 grid grid-cols-[1fr_auto] items-center gap-3">
        <div>
          <div className="mb-1 flex justify-between text-xs text-muted">
            <span>{t('ops.condition')}</span>
            <span className="num">{f.condition.toFixed(0)}</span>
          </div>
          <Progress value={f.condition / 100} tone={f.condition < 40 ? 'bad' : f.condition < 70 ? 'warn' : 'ok'} />
        </div>
        {f.last?.breakdowns ? <span className="text-xs text-warn"><AlertTriangle size={12} className="inline" /> {t('ops.breakdowns', { n: f.last.breakdowns })}</span> : <span />}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4">
        <Field label={t('ops.maintenance')}>
          <Segmented<Maintenance> value={f.maintenance} onChange={(v) => void send({ type: 'factory.maintenance', factoryId: f.id, level: v })} options={MAINTENANCE_LEVELS.map((m) => ({ value: m, label: t(`ops.maint.${m}`) }))} />
        </Field>
        {f.type === 'fab' ? (
          <div className="pt-5">
            <Toggle label={t('ops.foundryService')} checked={!!f.foundryService} onChange={(v) => void send({ type: 'factory.foundry', factoryId: f.id, on: v })} />
            {f.nodeNm && <div className="text-xs text-muted">{t('ops.foundryPrice', { p: money(foundryPrice(state, f.nodeNm).price), d: pct(foundryPrice(state, f.nodeNm).demand, 0) })}{f.last?.foundry ? ` · ${t('ops.foundryLast', { v: money(f.last.foundry) })}` : ''}</div>}
          </div>
        ) : (
          <Field label={t('ops.shifts')}>
            <Segmented<string> value={String(f.shifts)} onChange={(v) => void send({ type: 'factory.shifts', factoryId: f.id, shifts: Number(v) })} options={['1', '2', '3'].map((n) => ({ value: n, label: t('ops.shiftN', { n }) }))} />
          </Field>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-line pt-3">
        <Button size="sm" disabled={f.lines >= MAX_LINES} onClick={() => void send({ type: 'factory.expand', factoryId: f.id })}>
          {t('ops.addLine', { c: money(expandCost(state, f)) })}
        </Button>
        <Button size="sm" disabled={!next || aCost === null || !caps.features.has(next.requires)} onClick={() => void send({ type: 'factory.automate', factoryId: f.id })}>
          <Wrench size={13} /> {next && aCost !== null ? t('ops.automate', { c: money(aCost) }) : t('ops.maxAutomation')}
        </Button>
        {f.type === 'fab' && newer.length > 0 && (
          <>
            <div className="w-32">
              <Select<number> value={retool} onChange={setRetool} options={newer.map((n) => ({ value: n, label: n >= 1000 ? `${n / 1000} µm` : `${n} nm` }))} />
            </div>
            <Button size="sm" disabled={busy} onClick={() => void send({ type: 'factory.retool', factoryId: f.id, nodeNm: retool })}>
              {t('ops.retool', { c: money(retoolCost(state, f, retool)) })}
            </Button>
          </>
        )}
        <Button size="sm" variant="danger" className="ml-auto" disabled={busy} title={busy ? t('error.factoryBusy') : undefined} onClick={() => void send({ type: 'factory.sell', factoryId: f.id })}>
          {t('ops.sell', { v: money(f.bookValue * 0.6) })}
        </Button>
      </div>
      {queue.length > 0 && (
        <div className="mt-3 space-y-1 border-t border-line pt-3 text-xs">
          <div className="font-semibold text-muted">{t('ops.queue')}</div>
          {queue.map(({ p, o }, i) => (
            <div key={`${p.id}-${i}`} className="flex justify-between">
              <span>{p.name}</span>
              <span className="num text-muted">{o.daysLeft > 0 ? t('ops.waitingMaterials', { n: o.daysLeft }) : `${int(o.done ?? 0)} / ${int(o.units)}`}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function Supply({ state }: { state: GameState }) {
  const t = useT();
  const send = useGame((s) => s.send);
  const ops = state.operations;
  const pi = state.economy.priceIndex;
  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="space-y-4">
        <Card title={t('ops.supplier')}>
          <Segmented<SupplierTier> value={ops.supplier} onChange={(v) => void send({ type: 'ops.supplier', tier: v })} options={SUPPLIER_TIERS.map((s) => ({ value: s, label: t(`ops.supplier.${s}`) }))} />
          <div className="mt-3 grid grid-cols-3 gap-3">
            {SUPPLIER_TIERS.map((s) => (
              <div key={s} className={cx('rounded-card border p-3 text-xs', s === ops.supplier ? 'border-accent' : 'border-line')}>
                <div className="mb-1 font-semibold">{t(`ops.supplier.${s}`)}</div>
                <div>{t('ops.costMult', { v: `×${SUPPLIERS[s].cost.toFixed(2)}` })}</div>
                <div>{t('ops.leadTime', { n: SUPPLIERS[s].leadDays })}</div>
                <div>{t('ops.defectMult', { v: `×${SUPPLIERS[s].defects.toFixed(1)}` })}</div>
              </div>
            ))}
          </div>
        </Card>
        <Card title={t('ops.shipping')}>
          <Segmented<ShippingMode> value={ops.shipping} onChange={(v) => void send({ type: 'ops.shipping', mode: v })} options={SHIPPING_MODES.map((m) => ({ value: m, label: t(`ops.ship.${m}`) }))} />
          <div className="mt-3 grid grid-cols-4 gap-2 text-xs">
            {SHIPPING_MODES.map((m) => (
              <div key={m} className={cx('rounded-card border p-2', m === ops.shipping ? 'border-accent' : 'border-line')}>
                <div className="font-semibold">{t(`ops.ship.${m}`)}</div>
                <div>{money(SHIPPING[m].perKg * pi * ops.freight, { exact: true })}/kg</div>
                <div>{t('unit.days', { n: SHIPPING[m].days })}</div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">{t('ops.shippingHelp')}</p>
        </Card>
        <Card title={t('ops.warehouse')}>
          <div className="grid grid-cols-2 gap-3">
            <Stat label={t('ops.holdingLast')} value={money(ops.last.holdingCost)} />
            <Stat label={t('ops.freightIndex')} value={`×${ops.freight.toFixed(2)}`} tone={ops.freight > 1.3 ? 'bad' : undefined} />
          </div>
          <p className="mt-2 text-xs text-muted">{t('ops.warehouseHelp')}</p>
        </Card>
      </div>
      <Card title={t('ops.materials')}>
        <div className="space-y-2">
          {MATERIALS.map((m) => {
            const v = ops.materials[m];
            return (
              <div key={m} className="grid grid-cols-[140px_1fr_60px] items-center gap-3 text-sm">
                <span>{t(`material.${m}`)}</span>
                <Progress value={Math.min(1, v / 2)} tone={v > 1.3 ? 'bad' : v > 1.1 ? 'warn' : v < 0.9 ? 'ok' : 'accent'} />
                <span className={cx('num text-right', v > 1.3 && 'text-bad', v < 0.9 && 'text-ok')}>{v.toFixed(2)}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-muted">{t('ops.materialsHelp')}</p>
      </Card>
    </div>
  );
}

function Quality({ state }: { state: GameState }) {
  const t = useT();
  const go = useGame((s) => s.go);
  const mine = state.products.filter((p) => p.companyId === state.playerId && p.status !== 'development');
  const last = state.operations.last;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-3">
        <Card><Stat label={t('ops.claimsLast')} value={int(last.warrantyClaims)} /></Card>
        <Card><Stat label={t('ops.warrantyLast')} value={money(last.warrantyCost)} /></Card>
        <Card><Stat label={t('ops.failRate')} value={pct(state.companies.find((c) => c.id === state.playerId)?.failRate ?? 0, 2)} /></Card>
        <Card><Stat label={t('ops.issuesOpen')} value={mine.filter((p) => p.issue && !p.issue.resolved).length} /></Card>
      </div>
      <Card title={t('ops.qualityTable')}>
        {mine.length === 0 ? (
          <Empty title={t('portfolio.empty')} />
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="py-1">{t('ops.product')}</th>
                <th>{t('ops.qc')}</th>
                <th>{t('ops.warranty')}</th>
                <th className="text-right">{t('ops.defectRate')}</th>
                <th className="text-right">{t('ops.failRate')}</th>
                <th className="text-right">{t('ops.claims')}</th>
                <th className="text-right">{t('ops.warrantyCost')}</th>
                <th>{t('ops.issue')}</th>
              </tr>
            </thead>
            <tbody>
              {mine.map((p) => (
                <tr key={p.id} className="cursor-pointer border-t border-line/60 hover:bg-hover" onClick={() => go('portfolio', p.id)}>
                  <td className="py-1.5">{p.name}</td>
                  <td>{t(`qc.${p.qc ?? 'standard'}`)}</td>
                  <td>{t('ops.months', { n: p.warrantyMonths ?? 12 })}</td>
                  <td className="num text-right">{pct(defectOf(p), 2)}</td>
                  <td className="num text-right">{pct(p.failRate ?? 0, 2)}</td>
                  <td className="num text-right">{int(p.claimsLast ?? 0)}</td>
                  <td className="num text-right">{money(p.warrantyCost ?? 0)}</td>
                  <td>{p.issue && !p.issue.resolved ? <Badge tone="bad">{t(`issue.kind.${p.issue.kind}`)}</Badge> : p.issue ? <Badge tone="ok">{t('ops.issueFixed')}</Badge> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      <Card title={t('ops.qcLevels')}>
        <div className="grid grid-cols-4 gap-3 text-xs">
          {(Object.keys(QC) as Array<keyof typeof QC>).map((q) => (
            <div key={q} className="rounded-card border border-line p-3">
              <div className="mb-1 font-semibold">{t(`qc.${q}`)}</div>
              <div>{t('ops.costMult', { v: `×${QC[q].cost.toFixed(2)}` })}</div>
              <div>{t('ops.timeMult', { v: `×${QC[q].days.toFixed(2)}` })}</div>
              <div>{t('ops.defectMult', { v: `×${QC[q].defects}` })}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function Operations({ state }: { state: GameState }) {
  const t = useT();
  const [tab, setTab] = useState<Tab>('factories');
  const ops = state.operations;
  const fixed = ops.factories.reduce((s, f) => s + factoryMonthlyCost(state, f), 0);
  return (
    <div className="animate-in space-y-4 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">{t('nav.operations')}</h2>
        <div className="w-[480px]">
          <Tabs<Tab> value={tab} onChange={setTab} tabs={(['factories', 'supply', 'quality'] as Tab[]).map((x) => ({ value: x, label: t(`ops.tab.${x}`) }))} />
        </div>
      </div>
      {tab === 'factories' && (
        <div className="grid grid-cols-[1fr_400px] gap-4">
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-3">
              <Card><Stat label={t('ops.factories')} value={ops.factories.length} /></Card>
              <Card><Stat label={t('ops.fixedMonthly')} value={money(fixed)} /></Card>
              <Card><Stat label={t('ops.assets')} value={money(ops.factories.reduce((s, f) => s + f.bookValue, 0))} /></Card>
              <Card><Stat label={t('ops.foundryRevenue')} value={money(ops.last.foundryRevenue)} /></Card>
            </div>
            {ops.factories.length === 0 ? (
              <Card><Empty icon={<FactoryIcon size={32} />} title={t('ops.noFactories')} text={t('ops.noFactoriesText')} /></Card>
            ) : (
              ops.factories.map((f) => <FactoryCard key={f.id} f={f} state={state} />)
            )}
          </div>
          <BuildForm state={state} />
        </div>
      )}
      {tab === 'supply' && <Supply state={state} />}
      {tab === 'quality' && <Quality state={state} />}
      <p className="text-xs text-muted">{t('ops.footnote')}</p>
    </div>
  );
}
