/** Finance: income statement, balance, cash flow chart, banks and loans (spec §42–43, first slice). */
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BANKS, LEDGER_KEYS, fixedAssets, annuityPayment, creditLimit, creditScore, inventoryValue, loanOffers, netProfitOf, operatingExpenses, player, totalDebt, type GameState, type Ledger } from '@engine/index';
import { Button, Card, Empty, Field, NumberInput, Segmented, Select, Stat } from '@/components/ui';
import { useT } from '@/i18n';
import { compact, money, monthLabel, pct } from '@/lib/format';
import { chartTheme } from '@/lib/chart';
import { useGame } from '@/store/game';

type Period = 'month' | 'quarter' | 'year' | 'all';
const sumLedgers = (ls: Ledger[]): Ledger => {
  const out = Object.fromEntries(LEDGER_KEYS.map((k) => [k, 0])) as Ledger;
  for (const l of ls) for (const k of LEDGER_KEYS) out[k] += l[k] ?? 0;
  return out;
};

export function Finance({ state }: { state: GameState }) {
  const t = useT();
  const send = useGame((s) => s.send);
  const [period, setPeriod] = useState<Period>('year');
  const ct = chartTheme();
  const n = { month: 1, quarter: 3, year: 12, all: state.reports.length }[period];
  const slice = state.reports.slice(-n);
  const l = sumLedgers(slice.map((r) => r.ledger));
  const p = player(state);
  const offers = loanOffers(state);
  const [bankId, setBank] = useState(BANKS[0]?.id ?? '');
  const offer = offers.find((o) => o.bankId === bankId);
  const [amount, setAmount] = useState(100_000);
  const [months, setMonths] = useState(24);
  const term = offer?.terms.includes(months) ? months : (offer?.terms[0] ?? 12);

  const row = (label: string, v: number, strong = false, neg = false) => (
    <div className={`flex justify-between py-1.5 text-sm ${strong ? 'border-t border-line font-semibold' : ''}`}>
      <span className={strong ? '' : 'text-muted'}>{label}</span>
      <span className={`num ${v < 0 ? 'text-bad' : ''}`}>{money(neg ? -v : v, { exact: true })}</span>
    </div>
  );

  const chart = state.reports.slice(-24).map((r) => ({ name: monthLabel(r.year, r.month), net: Math.round(r.netProfit), cash: Math.round(r.cash) }));
  const inv = inventoryValue(state);
  const debt = totalDebt(state);

  return (
    <div className="animate-in grid grid-cols-[1fr_380px] gap-4 p-5">
      <div className="space-y-4">
        <div className="grid grid-cols-4 gap-3">
          <Card><Stat label={t('fin.cash')} value={money(p.cash)} tone={p.cash < 0 ? 'bad' : undefined} /></Card>
          <Card><Stat label={t('fin.inventory')} value={money(inv)} /></Card>
          <Card><Stat label={t('fin.debt')} value={money(debt)} /></Card>
          <Card><Stat label={t('fin.equity')} value={money(p.cash + inv + fixedAssets(state) - debt)} sub={fixedAssets(state) > 0 ? t('fin.fixedAssets', { v: money(fixedAssets(state)) }) : undefined} /></Card>
        </div>
        <Card title={t('fin.income')} actions={<div className="w-80"><Segmented<Period> value={period} onChange={setPeriod} options={(['month', 'quarter', 'year', 'all'] as Period[]).map((x) => ({ value: x, label: t(`period.${x}`) }))} /></div>}>
          {slice.length === 0 ? (
            <Empty title={t('dash.noHistory')} text={t('dash.noHistoryText')} />
          ) : (
            <div className="grid grid-cols-2 gap-8">
              <div>
                {row(t('fin.sales'), l.sales)}
                {row(t('fin.cogs'), l.cogs, false, true)}
                {row(t('fin.gross'), l.sales - l.cogs, true)}
                {row(t('fin.research'), l.research, false, true)}
                {row(t('fin.development'), l.development, false, true)}
                {row(t('fin.salaries'), l.salaries, false, true)}
                {row(t('fin.rent'), l.rent, false, true)}
                {row(t('fin.marketing'), l.marketing, false, true)}
                {row(t('fin.manufacturing'), l.manufacturing ?? 0, false, true)}
                {row(t('fin.warranty'), l.warranty ?? 0, false, true)}
                {row(t('fin.logistics'), l.logistics ?? 0, false, true)}
                {row(t('fin.depreciation'), l.depreciation ?? 0, false, true)}
                {row(t('fin.other'), l.other, false, true)}
                {row(t('fin.operating'), l.sales - l.cogs - operatingExpenses(l), true)}
                {row(t('fin.investment'), l.investment ?? 0)}
                {row(t('fin.interest'), l.interest, false, true)}
                {row(t('fin.tax'), l.tax, false, true)}
                {row(t('fin.net'), netProfitOf(l), true)}
              </div>
              <div className="space-y-3">
                <Stat label={t('fin.grossMargin')} value={l.sales ? pct((l.sales - l.cogs) / l.sales) : '—'} />
                <Stat label={t('fin.netMargin')} value={l.sales ? pct(netProfitOf(l) / l.sales) : '—'} />
                <Stat label={t('fin.taxCarry')} value={money(state.taxLossCarry)} sub={t('fin.taxCarryHelp')} />
                <p className="text-xs text-muted">{t('fin.currentMonth', { v: money(netProfitOf(state.ledger), { signed: true }) })}</p>
              </div>
            </div>
          )}
        </Card>
        <div className="grid grid-cols-2 gap-4">
          <Card title={t('fin.netChart')}>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chart}>
                <CartesianGrid stroke={ct.grid} vertical={false} />
                <XAxis dataKey="name" stroke={ct.axis} fontSize={11} />
                <YAxis stroke={ct.axis} fontSize={11} tickFormatter={(v: number) => compact(v)} width={56} />
                <Tooltip contentStyle={ct.tooltip} formatter={(v) => money(Number(v), { exact: true })} />
                <Bar dataKey="net" name={t('fin.net')} fill={ct.accent} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
          <Card title={t('fin.cashChart')}>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={chart}>
                <CartesianGrid stroke={ct.grid} vertical={false} />
                <XAxis dataKey="name" stroke={ct.axis} fontSize={11} />
                <YAxis stroke={ct.axis} fontSize={11} tickFormatter={(v: number) => compact(v)} width={56} />
                <Tooltip contentStyle={ct.tooltip} formatter={(v) => money(Number(v), { exact: true })} />
                <Line type="monotone" dataKey="cash" name={t('fin.cash')} stroke={ct.ok} dot={false} strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </div>
      </div>

      <div className="space-y-4">
        <Card title={t('bank.title')}>
          <div className="mb-3 grid grid-cols-2 gap-3">
            <Stat label={t('bank.score')} value={creditScore(state).toFixed(0)} />
            <Stat label={t('bank.limit')} value={money(creditLimit(state))} />
          </div>
          <div className="space-y-3">
            <Field label={t('bank.bank')}>
              <Select value={bankId} onChange={setBank} options={offers.map((o) => ({ value: o.bankId, label: `${BANKS.find((b) => b.id === o.bankId)?.name ?? o.bankId} · ${pct(o.annualRate)} · ≤ ${money(o.maxAmount)}` }))} />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label={t('bank.amount')}>
                <NumberInput value={amount} min={0} step={10000} onChange={(v) => setAmount(Math.max(0, v))} />
              </Field>
              <Field label={t('bank.term')}>
                <Select<number> value={term} onChange={setMonths} options={(offer?.terms ?? []).map((m) => ({ value: m, label: t('bank.months', { n: m }) }))} />
              </Field>
            </div>
            {offer && <div className="text-xs text-muted">{t('bank.payment', { p: money(annuityPayment(amount, offer.annualRate, term)) })}</div>}
            <Button variant="primary" className="w-full" disabled={!offer || amount <= 0 || amount > offer.maxAmount} onClick={() => void send({ type: 'bank.borrow', bankId, amount, months: term })}>
              {t('bank.borrow')}
            </Button>
          </div>
        </Card>
        <Card title={t('bank.loans')}>
          {state.loans.length === 0 ? (
            <div className="text-sm text-muted">{t('bank.noLoans')}</div>
          ) : (
            <div className="space-y-2">
              {state.loans.map((ln) => (
                <div key={ln.id} className="rounded-btn border border-line p-2.5 text-sm">
                  <div className="flex justify-between">
                    <span>{BANKS.find((b) => b.id === ln.bankId)?.name}</span>
                    <span className="num">{money(ln.balance)}</span>
                  </div>
                  <div className="num flex justify-between text-xs text-muted">
                    <span>{pct(ln.annualRate)} · {t('bank.left', { n: ln.monthsLeft })}</span>
                    <span>{money(ln.payment)}/{t('unit.mo')}</span>
                  </div>
                  <Button size="sm" className="mt-2" disabled={p.cash < ln.balance} onClick={() => void send({ type: 'bank.repay', loanId: ln.id })}>{t('bank.repay')}</Button>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card title={t('econ.title')}>
          <div className="grid grid-cols-2 gap-3">
            <Stat label={t('econ.phase')} value={t(`econ.${state.economy.phase}`)} />
            <Stat label={t('econ.interest')} value={pct(state.economy.interestRate)} />
            <Stat label={t('econ.inflation')} value={pct(state.economy.inflation)} />
            <Stat label={t('econ.demand')} value={`×${state.economy.demand.toFixed(2)}`} />
          </div>
        </Card>
      </div>
    </div>
  );
}
