/** Company overview (spec §55). Every number here comes from the simulation snapshot. */
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useMemo } from 'react';
import { CATEGORY_IDS, companyValue, operatingExpenses, player, type GameState } from '@engine/index';
import { Badge, Card, Empty, Progress, Stat } from '@/components/ui';
import { NewsLine, useTechName } from '@/components/NewsLine';
import { useT } from '@/i18n';
import { compact, int, money, monthLabel, pct } from '@/lib/format';
import { useGame } from '@/store/game';
import { chartTheme } from '@/lib/chart';

function Spark({ data, color }: { data: number[]; color: string }) {
  if (data.length < 2) return <div className="h-8" />;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${30 - ((v - min) / (max - min || 1)) * 28}`).join(' ');
  return (
    <svg viewBox="0 0 100 32" className="h-8 w-full" preserveAspectRatio="none" aria-hidden>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Kpi({ label, value, series, title }: { label: string; value: string; series: number[]; title?: string }) {
  const last = series[series.length - 1] ?? 0;
  const prev = series[series.length - 2];
  const change = prev !== undefined && prev !== 0 ? (last - prev) / Math.abs(prev) : null;
  return (
    <div className="rounded-card border border-line bg-surface p-4" title={title}>
      <div className="flex items-center justify-between">
        <div className="text-xs text-muted">{label}</div>
        {change !== null && <Badge tone={change >= 0 ? 'ok' : 'bad'}>{`${change >= 0 ? '+' : ''}${(change * 100).toFixed(1)}%`}</Badge>}
      </div>
      <div className="num mt-1 text-[26px] font-semibold leading-tight">{value}</div>
      <Spark data={series} color={change !== null && change < 0 ? 'rgb(var(--bad))' : 'rgb(var(--accent))'} />
    </div>
  );
}

export function Dashboard({ state }: { state: GameState }) {
  const t = useT();
  const go = useGame((s) => s.go);
  const techName = useTechName();
  const p = player(state);
  const reports = state.reports.slice(-24);
  const value = useMemo(() => companyValue(state), [state]);
  const ct = chartTheme();

  const chart = reports.map((r) => ({
    name: monthLabel(r.year, r.month),
    revenue: Math.round(r.revenue),
    expenses: Math.round(r.ledger.cogs + operatingExpenses(r.ledger) + r.ledger.interest + r.ledger.tax),
    profit: Math.round(r.netProfit),
  }));
  // Core categories always; part categories once the player sells in them.
  const shown = CATEGORY_IDS.filter((c) => ['cpu', 'gpu', 'desktop'].includes(c) || state.products.some((x) => x.companyId === state.playerId && x.category === c && x.status === 'onSale'));
  const share = shown.map((c) => ({ name: t(`cat.${c}`), share: +(((reports[reports.length - 1]?.marketShare[c] ?? 0) * 100).toFixed(2)) }));
  const bestShare = Math.max(0, ...share.map((s) => s.share));

  const mine = state.products.filter((x) => x.companyId === p.id);
  const dev = mine.filter((x) => x.status === 'development');
  const top = mine.filter((x) => x.status === 'onSale').sort((a, b) => b.lastMonthUnits - a.lastMonthUnits).slice(0, 5);
  const lowStock = mine.filter((x) => x.status === 'onSale' && x.inventory < (x.lastMonthUnits + (x.oemLastMonthUnits ?? 0)) * 0.5);
  const morale = state.employees.length ? state.employees.reduce((s, e) => s + e.morale, 0) / state.employees.length : null;

  return (
    <div className="animate-in space-y-4 p-5">
      <div className="grid grid-cols-6 gap-3">
        <Kpi label={t('kpi.value')} value={money(value)} series={reports.map((r) => r.companyValue)} title={money(value, { exact: true })} />
        <Kpi label={t('kpi.cash')} value={money(p.cash)} series={reports.map((r) => r.cash)} />
        <Kpi label={t('kpi.revenue')} value={money(reports[reports.length - 1]?.revenue ?? 0)} series={reports.map((r) => r.revenue)} />
        <Kpi label={t('kpi.profit')} value={money(reports[reports.length - 1]?.netProfit ?? 0, { signed: true })} series={reports.map((r) => r.netProfit)} />
        <Kpi label={t('kpi.share')} value={`${bestShare.toFixed(2)}%`} series={reports.map((r) => Math.max(0, ...Object.values(r.marketShare).map((v) => v ?? 0)) * 100)} />
        <Kpi label={t('kpi.reputation')} value={p.reputation.toFixed(1)} series={reports.map((r) => r.reputation)} />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card title={t('dash.revenueVsExpenses')} className="col-span-2">
          {chart.length < 2 ? (
            <Empty title={t('dash.noHistory')} text={t('dash.noHistoryText')} />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={chart}>
                <CartesianGrid stroke={ct.grid} vertical={false} />
                <XAxis dataKey="name" stroke={ct.axis} fontSize={11} />
                <YAxis stroke={ct.axis} fontSize={11} tickFormatter={(v: number) => compact(v)} width={56} />
                <Tooltip contentStyle={ct.tooltip} formatter={(v) => money(Number(v), { exact: true })} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="revenue" name={t('fin.revenue')} stroke={ct.accent} fill={ct.accent} fillOpacity={0.15} />
                <Area type="monotone" dataKey="expenses" name={t('fin.expenses')} stroke={ct.bad} fill={ct.bad} fillOpacity={0.08} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </Card>
        <Card title={t('dash.marketShare')}>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={share} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid stroke={ct.grid} horizontal={false} />
              <XAxis type="number" stroke={ct.axis} fontSize={11} unit="%" />
              <YAxis type="category" dataKey="name" stroke={ct.axis} fontSize={11} width={90} />
              <Tooltip contentStyle={ct.tooltip} formatter={(v) => `${String(v)}%`} />
              <Bar dataKey="share" fill={ct.accent} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card title={t('dash.projects')}>
          {dev.length === 0 && state.research.length === 0 ? (
            <Empty title={t('dash.noProjects')} />
          ) : (
            <div className="space-y-3">
              {dev.map((d) => (
                <div key={d.id}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="truncate">{d.name}</span>
                    <span className="num text-muted">{pct(d.devDaysDone / d.stats.devDays, 0)}</span>
                  </div>
                  <Progress value={d.devDaysDone / d.stats.devDays} />
                </div>
              ))}
              {state.research.map((r) => (
                <div key={r.techId}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="truncate">{techName(r.techId)}</span>
                    <span className="num text-muted">{pct(r.progress / r.required, 0)}</span>
                  </div>
                  <Progress value={r.progress / r.required} tone="ok" />
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card title={t('dash.topProducts')}>
          {top.length === 0 ? (
            <Empty title={t('dash.noProducts')} action={<button type="button" className="text-sm text-accent" onClick={() => go('newProduct')}>{t('nav.newProduct')}</button>} />
          ) : (
            <div className="space-y-2">
              {top.map((x) => (
                <button key={x.id} type="button" className="flex w-full items-center justify-between rounded-btn px-2 py-1.5 text-sm hover:bg-hover" onClick={() => go('portfolio', x.id)}>
                  <span className="truncate">{x.name}</span>
                  <span className="num text-muted">{int(x.lastMonthUnits)} / {t('unit.month')}</span>
                </button>
              ))}
            </div>
          )}
          {lowStock.length > 0 && <div className="mt-3 text-xs text-warn">{t('dash.lowStock', { n: lowStock.length })}</div>}
        </Card>
        <Card title={t('dash.news')}>
          <div className="space-y-2 text-sm">
            {state.news.length === 0 && <div className="text-muted">{t('event.none')}</div>}
            {state.news.slice(0, 7).map((n) => (
              <div key={n.id} className="min-w-0">
                <NewsLine item={n} state={state} />
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3">
            <Stat label={t('dash.employees')} value={String(state.employees.length)} />
            <Stat label={t('dash.morale')} value={morale === null ? '—' : morale.toFixed(0)} tone={morale !== null && morale < 40 ? 'bad' : undefined} />
          </div>
        </Card>
      </div>
    </div>
  );
}
