/**
 * Investments (spec §44–45): stock market, the player's own shares (IPO, issues, buybacks,
 * dividends), acquisitions (due diligence, offers, negotiation) and the holding (subsidiaries).
 * Every figure comes from the engine; buttons send commands.
 */
import { Building2, Handshake, LineChart as LineIcon, Merge, Search, TrendingDown, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  CATEGORY_IDS, IPO_FLOATS, STAKE_CAP, STRATEGIES, annualized, antitrustBlock, basePrice, companyValue, diligenceCost, diligenceValid, groupIds, ipoCheck, ipoQuote,
  marketShare, mergePreview, offerCost, player, stakeOf, tradeQuote,
  type CategoryId, type Company, type GameState, type Stock, type Strategy,
} from '@engine/index';
import { Badge, Button, Card, Empty, Field, NumberInput, Progress, Segmented, Select, Slider, Stat, Tabs, cx } from '@/components/ui';
import { useTechName } from '@/components/NewsLine';
import { useT } from '@/i18n';
import { compact, int, money, pct } from '@/lib/format';
import { chartTheme } from '@/lib/chart';
import { useGame } from '@/store/game';

type Tab = 'market' | 'own' | 'deals' | 'holding';

const change = (xs: number[], back: number): number | null => {
  if (xs.length <= back) return null;
  const a = xs[xs.length - 1 - back] ?? 0;
  const b = xs[xs.length - 1] ?? 0;
  return a > 0 ? b / a - 1 : null;
};

function Delta({ v }: { v: number | null }) {
  if (v === null) return <span className="text-muted">—</span>;
  return <span className={cx('num', v > 0 ? 'text-ok' : v < 0 ? 'text-bad' : 'text-muted')}>{v > 0 ? '+' : ''}{pct(v)}</span>;
}

function PriceChart({ series, height = 180 }: { series: number[]; height?: number }) {
  const ct = chartTheme();
  const data = series.map((v, i) => ({ i, v }));
  const up = (series[series.length - 1] ?? 0) >= (series[0] ?? 0);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data}>
        <CartesianGrid stroke={ct.grid} vertical={false} />
        <XAxis dataKey="i" hide />
        <YAxis stroke={ct.axis} fontSize={11} width={56} domain={['auto', 'auto']} tickFormatter={(v: number) => compact(v)} />
        <Tooltip contentStyle={ct.tooltip} formatter={(v) => money(Number(v))} labelFormatter={() => ''} />
        <Line type="monotone" dataKey="v" stroke={up ? ct.ok : ct.bad} dot={false} strokeWidth={2} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

const nameOf = (state: GameState, id: string): Company | undefined => state.companies.find((c) => c.id === id);

function profit12(state: GameState, id: string): { revenue: number; profit: number } {
  const b = state.capital.books[id];
  return { revenue: b ? annualized(b.revenue) : 0, profit: b ? annualized(b.profit) : 0 };
}

// ---------------------------------------------------------------- stock market

function StockDetail({ state, st, onOffer }: { state: GameState; st: Stock; onOffer: (id: string) => void }) {
  const t = useT();
  const send = useGame((s) => s.send);
  const c = nameOf(state, st.companyId);
  const [range, setRange] = useState<'d' | 'm'>('d');
  const [n, setN] = useState(1000);
  const held = state.capital.holdings[st.companyId];
  const stake = stakeOf(state, st.companyId);
  const buy = tradeQuote(state, st.companyId, n);
  const sell = tradeQuote(state, st.companyId, -Math.min(n, held?.shares ?? 0));
  const maxBuy = Math.max(0, Math.floor(st.shares * STAKE_CAP) - (held?.shares ?? 0));
  const f = profit12(state, st.companyId);
  if (!c) return null;
  const series = range === 'd' ? st.daily : st.monthly;
  return (
    <Card title={c.name} actions={<Segmented<'d' | 'm'> value={range} onChange={setRange} options={[{ value: 'd', label: t('inv.range.days') }, { value: 'm', label: t('inv.range.months') }]} />}>
      <div className="mb-2 flex items-end gap-3">
        <div className="num text-2xl font-semibold">{money(st.price)}</div>
        <Delta v={change(series, range === 'd' ? Math.min(30, series.length - 1) : Math.min(12, series.length - 1))} />
      </div>
      {series.length > 1 ? <PriceChart series={series} /> : <div className="py-10 text-center text-sm text-muted">{t('inv.noHistory')}</div>}
      <div className="mt-3 grid grid-cols-3 gap-3">
        <Stat label={t('inv.marketCap')} value={money(st.price * st.shares)} />
        <Stat label={t('inv.revenue12')} value={money(f.revenue)} />
        <Stat label={t('inv.profit12')} value={money(f.profit)} tone={f.profit < 0 ? 'bad' : undefined} />
        <Stat label={t('inv.pe')} value={f.profit > 0 ? ((st.price * st.shares) / f.profit).toFixed(1) : '—'} />
        <Stat label={t('inv.yield')} value={st.price > 0 ? pct(st.dividend / st.price) : '—'} />
        <Stat label={t('inv.analyst')} value={money(st.fair)} sub={t('inv.analystHint')} />
      </div>
      <div className="mt-4 space-y-2 rounded-card bg-surface2 p-3">
        <div className="flex items-center justify-between text-sm">
          <span>{t('inv.yourStake')}</span>
          <span className="num font-semibold">{pct(stake)} · {int(held?.shares ?? 0)}</span>
        </div>
        {held && <div className="text-xs text-muted">{t('inv.costBasis', { cost: money(held.cost), value: money(held.shares * st.price) })}</div>}
        <Field label={t('inv.shares')} hint={t('inv.maxBuy', { n: int(maxBuy), cap: pct(STAKE_CAP, 0) })}>
          <NumberInput value={n} min={1} step={1000} onChange={(v) => setN(Math.max(1, Math.floor(v)))} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" disabled={n > maxBuy && c.parentId !== state.playerId} onClick={() => void send({ type: 'stock.buy', companyId: st.companyId, shares: n })}>
            <TrendingUp size={15} /> {t('inv.buy', { c: money(buy.total) })}
          </Button>
          <Button disabled={!held} onClick={() => void send({ type: 'stock.sell', companyId: st.companyId, shares: Math.min(n, held?.shares ?? 0) })}>
            <TrendingDown size={15} /> {t('inv.sell', { c: money(sell.total) })}
          </Button>
          <Button variant="ghost" onClick={() => onOffer(st.companyId)}>
            <Handshake size={15} /> {t('inv.toOffer')}
          </Button>
        </div>
        <p className="text-xs text-muted">{t('inv.tradeHint')}</p>
      </div>
    </Card>
  );
}

function MarketTab({ state, onOffer }: { state: GameState; onOffer: (id: string) => void }) {
  const t = useT();
  const cap = state.capital;
  const listed = Object.values(cap.stocks).filter((s) => s.listed).sort((a, b) => b.price * b.shares - a.price * a.shares);
  const [sel, setSel] = useState<string | null>(null);
  const current = listed.find((s) => s.companyId === sel) ?? listed[0];
  const sentiment = cap.sentiment > 0.08 ? 'up' : cap.sentiment < -0.08 ? 'down' : 'flat';
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-3">
        <Card><Stat label={t('inv.index')} value={cap.index.toFixed(0)} sub={<Delta v={change(cap.indexDaily, Math.min(30, cap.indexDaily.length - 1))} />} /></Card>
        <Card><Stat label={t('inv.sentiment')} value={t(`inv.sentiment.${sentiment}`)} sub={t(`econ.${state.economy.phase}`)} /></Card>
        <Card><Stat label={t('inv.portfolio')} value={money(Object.entries(cap.holdings).reduce((s, [id, h]) => s + h.shares * (cap.stocks[id]?.listed ? cap.stocks[id]!.price : cap.stocks[id]?.fair ?? 0), 0))} sub={t('inv.positions', { n: Object.keys(cap.holdings).length })} /></Card>
        <Card><Stat label={t('inv.listed')} value={int(listed.length)} /></Card>
      </div>
      <div className="grid grid-cols-[1.25fr_1fr] gap-4">
        <Card title={t('inv.stocks')} pad={false}>
          <div className="max-h-[620px] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-surface text-left text-xs text-muted">
                <tr className="border-b border-line">
                  <th className="px-4 py-2 font-medium">{t('market.company')}</th>
                  <th className="px-2 py-2 text-right font-medium">{t('inv.price')}</th>
                  <th className="px-2 py-2 text-right font-medium">{t('inv.day')}</th>
                  <th className="px-2 py-2 text-right font-medium">{t('inv.month')}</th>
                  <th className="px-2 py-2 text-right font-medium">{t('inv.marketCap')}</th>
                  <th className="px-4 py-2 text-right font-medium">{t('inv.stake')}</th>
                </tr>
              </thead>
              <tbody>
                {listed.map((st) => {
                  const c = nameOf(state, st.companyId);
                  if (!c) return null;
                  return (
                    <tr key={st.companyId} onClick={() => setSel(st.companyId)} className={cx('cursor-pointer border-b border-line/50 last:border-0 hover:bg-hover', current?.companyId === st.companyId && 'bg-hover', c.isPlayer && 'font-semibold text-accent')}>
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-2">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
                          <span className="truncate">{c.name}</span>
                          <span className="text-xs text-muted">{c.shortName}</span>
                        </div>
                      </td>
                      <td className="num px-2 py-2 text-right">{money(st.price)}</td>
                      <td className="px-2 py-2 text-right"><Delta v={change(st.daily, 1)} /></td>
                      <td className="px-2 py-2 text-right"><Delta v={change(st.daily, Math.min(30, st.daily.length - 1))} /></td>
                      <td className="num px-2 py-2 text-right">{money(st.price * st.shares)}</td>
                      <td className="num px-4 py-2 text-right">{c.isPlayer ? '—' : stakeOf(state, st.companyId) > 0 ? pct(stakeOf(state, st.companyId)) : ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
        {current && current.companyId !== state.playerId ? <StockDetail state={state} st={current} onOffer={onOffer} /> : current ? <OwnSummary state={state} /> : <Empty title={t('inv.noStocks')} />}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- own company

function OwnSummary({ state }: { state: GameState }) {
  const t = useT();
  const own = state.capital.own;
  const st = state.capital.stocks[state.playerId];
  if (!st) return null;
  return (
    <Card title={t('inv.ownShares')}>
      <div className="num mb-2 text-2xl font-semibold">{money(st.price)}</div>
      <PriceChart series={st.daily} />
      <div className="mt-3 grid grid-cols-3 gap-3">
        <Stat label={t('inv.marketCap')} value={money(st.price * own.shares)} />
        <Stat label={t('inv.control')} value={pct(own.founderShares / own.shares)} tone={own.founderShares / own.shares < 0.5 ? 'warn' : undefined} />
        <Stat label={t('inv.approval')} value={`${own.approval}%`} />
      </div>
    </Card>
  );
}

function OwnTab({ state }: { state: GameState }) {
  const t = useT();
  const send = useGame((s) => s.send);
  const own = state.capital.own;
  const [float, setFloat] = useState<number>(0.2);
  const [pctIssue, setPctIssue] = useState(0.1);
  const st = state.capital.stocks[state.playerId];
  if (!own.listed || !st) {
    const chk = ipoCheck(state);
    const q = ipoQuote(state, float);
    const sandbox = state.settings.mode === 'sandbox';
    return (
      <div className="grid grid-cols-2 gap-4">
        <Card title={t('inv.ipo')}>
          <p className="mb-3 text-sm text-muted">{t('inv.ipoText')}</p>
          <div className="space-y-3">
            <Req label={t('inv.req.months', { n: 12 })} value={`${chk.months}/12`} p={chk.months / 12} />
            <Req label={t('inv.req.revenue', { v: money(chk.minRevenue) })} value={money(chk.revenue)} p={chk.revenue / chk.minRevenue} />
            <Req label={t('inv.req.value', { v: money(chk.minValue) })} value={money(chk.value)} p={chk.value / chk.minValue} />
          </div>
        </Card>
        <Card title={t('inv.ipoOffer')}>
          <div className="space-y-3">
            <Field label={t('inv.float')}>
              <Segmented<string> value={String(float)} onChange={(v) => setFloat(Number(v))} options={IPO_FLOATS.map((f) => ({ value: String(f), label: pct(f, 0) }))} />
            </Field>
            <p className="text-xs text-muted">{t('inv.floatHint')}</p>
            <div className="grid grid-cols-3 gap-3 rounded-card bg-surface2 p-3">
              <Stat label={t('inv.ipoPrice')} value={money(q.price)} />
              <Stat label={t('inv.newShares')} value={compact(q.newShares)} />
              <Stat label={t('inv.proceeds')} value={money(q.proceeds)} sub={t('inv.ipoFee')} />
            </div>
            <div className="text-xs text-muted">{t('inv.afterIpo', { c: pct(1 - float, 0) })}</div>
            <Button variant="primary" disabled={!chk.ok && !sandbox} onClick={() => void send({ type: 'own.ipo', float })}>
              <LineIcon size={15} /> {t('inv.goPublic')}
            </Button>
            {!chk.ok && !sandbox && <div className="text-xs text-warn">{t('error.ipoNotReady')}</div>}
          </div>
        </Card>
      </div>
    );
  }
  const control = own.founderShares / own.shares;
  const issueN = Math.round(own.shares * pctIssue);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-5 gap-3">
        <Card><Stat label={t('inv.price')} value={money(st.price)} sub={<Delta v={change(st.daily, Math.min(30, st.daily.length - 1))} />} /></Card>
        <Card><Stat label={t('inv.marketCap')} value={money(st.price * own.shares)} sub={t('inv.bookValue', { v: money(companyValue(state)) })} /></Card>
        <Card><Stat label={t('inv.control')} value={pct(control)} tone={control < 0.5 ? 'warn' : undefined} sub={control < 0.5 ? t('inv.controlLost') : t('inv.controlOk')} /></Card>
        <Card><Stat label={t('inv.approval')} value={`${own.approval}%`} sub={t('inv.meetingHint')} /></Card>
        <Card><Stat label={t('inv.founderWealth')} value={money(own.founderShares * st.price + own.founderCash)} sub={t('inv.founderCash', { v: money(own.founderCash) })} /></Card>
      </div>
      <div className="grid grid-cols-[1.4fr_1fr] gap-4">
        <Card title={t('inv.ownShares')}>
          <PriceChart series={st.daily} height={220} />
          <div className="mt-3 grid grid-cols-3 gap-3">
            <Stat label={t('inv.expected')} value={money(own.expected)} sub={t('inv.expectedHint')} />
            <Stat label={t('inv.lastQuarter')} value={own.lastSurprise === undefined ? '—' : own.lastSurprise >= 0 ? t('inv.beat') : t('inv.miss')} tone={own.lastSurprise === undefined ? undefined : own.lastSurprise >= 0 ? 'ok' : 'bad'} />
            <Stat label={t('inv.yield')} value={pct(st.dividend / Math.max(0.01, st.price))} />
          </div>
        </Card>
        <div className="space-y-4">
          <Card title={t('inv.dividends')}>
            <Field label={t('inv.payout', { p: pct(own.payout, 0) })}>
              <Slider value={own.payout * 100} min={0} max={80} step={5} onChange={(v) => void send({ type: 'own.payout', payout: v / 100 })} />
            </Field>
            <p className="mt-1 text-xs text-muted">{t('inv.payoutHint')}</p>
          </Card>
          <Card title={t('inv.capitalActions')}>
            <Field label={t('inv.amount')}>
              <Segmented<string> value={String(pctIssue)} onChange={(v) => setPctIssue(Number(v))} options={[0.05, 0.1, 0.15, 0.2].map((f) => ({ value: String(f), label: pct(f, 0) }))} />
            </Field>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={() => void send({ type: 'own.issue', pct: pctIssue })}>{t('inv.issue', { c: money(issueN * st.price * 0.95 * 0.97) })}</Button>
              <Button onClick={() => void send({ type: 'own.buyback', pct: pctIssue })}>{t('inv.buyback', { c: money(issueN * st.price * 1.02) })}</Button>
            </div>
            <p className="mt-2 text-xs text-muted">{t('inv.capitalHint')}</p>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Req({ label, value, p }: { label: string; value: string; p: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span>{label}</span>
        <span className={cx('num', p >= 1 ? 'text-ok' : 'text-muted')}>{value}</span>
      </div>
      <Progress value={p} tone={p >= 1 ? 'ok' : 'accent'} />
    </div>
  );
}

// ---------------------------------------------------------------- acquisitions

function DealsTab({ state, sel, setSel }: { state: GameState; sel: string | null; setSel: (id: string) => void }) {
  const t = useT();
  const send = useGame((s) => s.send);
  const targets = state.companies.filter((c) => !c.isPlayer && !c.bankrupt && !c.merged && c.foundedYear <= state.settings.startYear + state.day / 360);
  const rows = targets
    .map((c) => ({ c, st: state.capital.stocks[c.id] }))
    .filter((r): r is { c: Company; st: Stock } => !!r.st)
    .sort((a, b) => basePrice(a.st) * a.st.shares - basePrice(b.st) * b.st.shares);
  const current = rows.find((r) => r.c.id === sel) ?? rows[0];
  const [target, setTarget] = useState<'0.51' | '1'>('1');
  const [premium, setPremium] = useState(30);
  const [outcome, setOutcome] = useState<{ id: string; text: string } | null>(null);
  if (!current) return <Empty title={t('inv.noTargets')} />;
  const { c, st } = current;
  const talk = state.capital.talks[c.id];
  const dd = diligenceValid(state, talk) ? talk?.diligence : undefined;
  const q = offerCost(state, c.id, Number(target), premium / 100);
  const block = antitrustBlock(state, c.id);
  const ownedByRival = c.parentId && c.parentId !== state.playerId ? nameOf(state, c.parentId) : undefined;
  const mine = c.parentId === state.playerId;
  const cooldown = talk?.cooldownDay && state.day < talk.cooldownDay ? talk.cooldownDay - state.day : 0;
  const f = profit12(state, c.id);
  const offer = async () => {
    const r = await send({ type: 'deal.offer', companyId: c.id, target: Number(target), premium: premium / 100 });
    if (r.ok && r.id) setOutcome({ id: c.id, text: t(`inv.outcome.${r.id}`, { p: pct(state.capital.talks[c.id]?.counter ?? 0, 0) }) });
  };
  return (
    <div className="grid grid-cols-[1fr_1.1fr] gap-4">
      <Card title={t('inv.targets')} pad={false}>
        <div className="max-h-[640px] overflow-auto">
          {rows.map(({ c: x, st: s }) => {
            const owner = x.parentId ? nameOf(state, x.parentId) : undefined;
            return (
              <button key={x.id} type="button" onClick={() => setSel(x.id)} className={cx('flex w-full items-center gap-3 border-b border-line/50 px-4 py-2 text-left text-sm hover:bg-hover', current.c.id === x.id && 'bg-hover')}>
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: x.color }} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{x.name}</span>
                  <span className="block text-xs text-muted">{x.ai?.focus.slice(0, 3).map((k) => t(`cat.${k}`)).join(', ')}</span>
                </span>
                {owner && <Badge tone={owner.isPlayer ? 'accent' : 'neutral'}>{owner.isPlayer ? t('inv.yours') : owner.shortName}</Badge>}
                {!s.listed && !owner && <Badge>{t('inv.private')}</Badge>}
                {x.negativeCashMonths > 0 && <Badge tone="bad">{t('inv.distressed')}</Badge>}
                <span className="num w-20 text-right">{money(basePrice(s) * s.shares)}</span>
              </button>
            );
          })}
        </div>
      </Card>
      <div className="space-y-4">
        <Card title={c.name}>
          <div className="grid grid-cols-3 gap-3">
            <Stat label={st.listed ? t('inv.marketCap') : t('inv.valuation')} value={money(basePrice(st) * st.shares)} />
            <Stat label={t('inv.revenue12')} value={money(f.revenue)} />
            <Stat label={t('inv.profit12')} value={money(f.profit)} tone={f.profit < 0 ? 'bad' : undefined} />
            <Stat label={t('market.cash')} value={money(c.cash)} tone={c.cash < 0 ? 'bad' : undefined} />
            <Stat label={t('top.reputation')} value={c.reputation.toFixed(0)} />
            <Stat label={t('inv.stake')} value={pct(stakeOf(state, c.id))} />
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {CATEGORY_IDS.filter((k) => marketShare(state, c.id, k) > 0.005).map((k) => (
              <Badge key={k}>{t(`cat.${k}`)} {pct(marketShare(state, c.id, k), 0)}</Badge>
            ))}
          </div>
        </Card>
        <Card title={t('inv.diligence')}>
          {dd ? (
            <div className="space-y-1 text-sm">
              <div>{t('inv.ddRange', { low: pct(dd.low, 0), high: pct(dd.high, 0) })}</div>
              <div className={dd.liabilities > 0 ? 'text-warn' : 'text-ok'}>{dd.liabilities > 0 ? t('inv.ddLiabilities', { v: money(dd.liabilities) }) : t('inv.ddClean')}</div>
              <div className="text-xs text-muted">{t('inv.ddValid', { n: 180 - (state.day - dd.day) })}</div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-muted">{t('inv.ddText')}</p>
              <Button disabled={!!ownedByRival} onClick={() => void send({ type: 'deal.diligence', companyId: c.id })}>
                <Search size={15} /> {t('inv.ddButton', { c: money(diligenceCost(state, c.id)) })}
              </Button>
            </div>
          )}
        </Card>
        <Card title={t('inv.offer')}>
          {ownedByRival ? (
            <p className="text-sm text-muted">{t('inv.ownedBy', { name: ownedByRival.name })}</p>
          ) : mine && stakeOf(state, c.id) >= 0.999 ? (
            <p className="text-sm text-muted">{t('inv.alreadyOwned')}</p>
          ) : (
            <div className="space-y-3">
              <Field label={t('inv.offerTarget')}>
                <Segmented<'0.51' | '1'> value={target} onChange={setTarget} options={[{ value: '0.51', label: t('inv.majority') }, { value: '1', label: t('inv.full') }]} />
              </Field>
              <Field label={t('inv.premium', { p: `${premium}%` })}>
                <Slider value={premium} min={0} max={100} step={1} onChange={setPremium} />
              </Field>
              <p className="text-xs text-muted">{t('inv.premiumHint')}</p>
              <div className="grid grid-cols-3 gap-3 rounded-card bg-surface2 p-3">
                <Stat label={t('inv.offerPrice')} value={money(q.price)} />
                <Stat label={t('inv.shares')} value={compact(q.shares)} />
                <Stat label={t('inv.offerTotal')} value={money(q.total)} sub={dd && dd.liabilities > 0 ? t('inv.lessLiabilities') : undefined} />
              </div>
              {talk?.counter !== undefined && <div className="text-sm text-warn">{t('inv.counter', { p: pct(talk.counter, 0) })}</div>}
              {cooldown > 0 && <div className="text-sm text-bad">{t('inv.cooldown', { n: cooldown })}</div>}
              {block && <div className="text-sm text-bad">{t('inv.antitrust', { cat: t(`cat.${block}`) })}</div>}
              {!dd && <div className="text-xs text-warn">{t('inv.noDdWarning')}</div>}
              <Button variant="primary" disabled={cooldown > 0 || !!block} onClick={() => void offer()}>
                <Handshake size={15} /> {t('inv.makeOffer')}
              </Button>
              {outcome && outcome.id === c.id && <div className="text-sm">{outcome.text}</div>}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- holding

function SubsidiaryCard({ state, c }: { state: GameState; c: Company }) {
  const t = useT();
  const techName = useTechName();
  const send = useGame((st) => st.send);
  const sub = state.capital.subsidiaries[c.id];
  const st = state.capital.stocks[c.id];
  const [inject, setInject] = useState(1_000_000);
  const f = profit12(state, c.id);
  const stake = stakeOf(state, c.id);
  const preview = useMemo(() => mergePreview(state, c.id), [state, c.id]);
  const set = (patch: Record<string, unknown>) => void send({ type: 'sub.set', companyId: c.id, patch });
  if (!c.ai || !st) return null;
  const focus = c.ai.focus;
  return (
    <Card title={<span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />{c.name}</span>} actions={<Badge tone="accent">{pct(stake, 0)}</Badge>}>
      <div className="grid grid-cols-4 gap-3">
        <Stat label={t('inv.valuation')} value={money(st.fair * st.shares)} />
        <Stat label={t('market.cash')} value={money(c.cash)} tone={c.cash < 0 ? 'bad' : undefined} />
        <Stat label={t('inv.revenue12')} value={money(f.revenue)} />
        <Stat label={t('inv.profit12')} value={money(f.profit)} tone={f.profit < 0 ? 'bad' : undefined} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4">
        <div className="space-y-3">
          <Field label={t('inv.brandStrategy')}>
            <Select<Strategy> value={c.ai.strategy} onChange={(v) => set({ strategy: v })} options={STRATEGIES.map((x) => ({ value: x, label: t(`strategy.${x}`) }))} />
          </Field>
          <Field label={t('inv.priceBias', { p: `${Math.round((c.ai.priceBias ?? 0) * 100)}%` })}>
            <Slider value={Math.round((c.ai.priceBias ?? 0) * 100)} min={-20} max={20} step={5} onChange={(v) => set({ priceBias: v / 100 })} />
          </Field>
          <Field label={t('inv.subPayout', { p: pct(sub?.payout ?? 0.5, 0) })}>
            <Slider value={Math.round((sub?.payout ?? 0.5) * 100)} min={0} max={100} step={10} onChange={(v) => set({ payout: v / 100 })} />
          </Field>
        </div>
        <div className="space-y-3">
          <Field label={t('inv.focus')}>
            <div className="flex flex-wrap gap-1">
              {CATEGORY_IDS.map((k: CategoryId) => {
                const on = focus.includes(k);
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => set({ focus: on ? focus.filter((x) => x !== k) : [...focus, k] })}
                    className={cx('rounded-btn border px-2 py-0.5 text-xs', on ? 'border-accent bg-accent/15 text-accent' : 'border-line text-muted hover:bg-hover')}
                  >
                    {t(`cat.${k}`)}
                  </button>
                );
              })}
            </div>
          </Field>
          <Field label={t('inv.inject')}>
            <div className="flex gap-2">
              <NumberInput value={inject} min={0} step={100_000} onChange={setInject} />
              <Button onClick={() => void send({ type: 'sub.inject', companyId: c.id, amount: inject })}>{t('inv.injectButton')}</Button>
            </div>
          </Field>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <Button disabled={stake < 0.999} onClick={() => void send({ type: 'sub.merge', companyId: c.id })} title={stake < 0.999 ? t('error.needFullOwnership') : undefined}>
          <Merge size={15} /> {t('inv.merge')}
        </Button>
        <Button variant="ghost" disabled={st.listed} onClick={() => void send({ type: 'sub.divest', companyId: c.id })}>
          {t('inv.divest', { c: money((state.capital.holdings[c.id]?.shares ?? 0) * st.fair * 0.9) })}
        </Button>
        <span className="text-xs text-muted">
          {t('inv.mergePreview', { products: preview.products, techs: preview.techs.length, staff: preview.staff })}
          {preview.techs.length > 0 && ` (${preview.techs.slice(0, 3).map(techName).join(', ')}${preview.techs.length > 3 ? '…' : ''})`}
        </span>
      </div>
    </Card>
  );
}

function HoldingTab({ state, goDeals }: { state: GameState; goDeals: () => void }) {
  const t = useT();
  const subs = state.companies.filter((c) => c.parentId === state.playerId && !c.bankrupt);
  const group = groupIds(state);
  const shares = CATEGORY_IDS.map((k) => ({ k, own: marketShare(state, state.playerId, k), group: group.reduce((sum, id) => sum + marketShare(state, id, k), 0) })).filter((x) => x.group > 0.001);
  return (
    <div className="space-y-4">
      <Card title={t('inv.group')}>
        <p className="mb-3 text-sm text-muted">{t('inv.groupText', { name: player(state).name, n: subs.length })}</p>
        {shares.length === 0 ? <div className="text-sm text-muted">{t('market.noData')}</div> : (
          <div className="grid grid-cols-4 gap-2">
            {shares.map((x) => (
              <div key={x.k} className="rounded-card bg-surface2 p-2">
                <div className="text-xs text-muted">{t(`cat.${x.k}`)}</div>
                <div className="num font-semibold">{pct(x.group)}</div>
                {x.group > x.own + 0.0005 && <div className="text-xs text-muted">{t('inv.ownShare', { p: pct(x.own) })}</div>}
              </div>
            ))}
          </div>
        )}
      </Card>
      {subs.length === 0 ? (
        <Empty icon={<Building2 size={28} />} title={t('inv.noSubs')} text={t('inv.noSubsText')} action={<Button onClick={goDeals}>{t('inv.tab.deals')}</Button>} />
      ) : (
        subs.map((c) => <SubsidiaryCard key={c.id} state={state} c={c} />)
      )}
    </div>
  );
}

export function Invest({ state }: { state: GameState }) {
  const t = useT();
  const [tab, setTab] = useState<Tab>('market');
  const [target, setTarget] = useState<string | null>(null);
  return (
    <div className="animate-in space-y-4 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">{t('nav.invest')}</h2>
        <Tabs<Tab>
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'market', label: t('inv.tab.market') },
            { value: 'own', label: t('inv.tab.own') },
            { value: 'deals', label: t('inv.tab.deals') },
            { value: 'holding', label: t('inv.tab.holding') },
          ]}
        />
      </div>
      {tab === 'market' && <MarketTab state={state} onOffer={(id) => { setTarget(id); setTab('deals'); }} />}
      {tab === 'own' && <OwnTab state={state} />}
      {tab === 'deals' && <DealsTab state={state} sel={target} setSel={setTarget} />}
      {tab === 'holding' && <HoldingTab state={state} goDeals={() => setTab('deals')} />}
    </div>
  );
}
