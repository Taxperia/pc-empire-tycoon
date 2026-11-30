/** Market analysis and competitors (spec §34, §40, §59 first slice). */
import { useMemo, useState } from 'react';
import { BENCHMARKS, CATEGORY_IDS, analyzeMarket, marketShare, type CategoryId, type GameState } from '@engine/index';
import { Badge, Bar, Card, Select, cx } from '@/components/ui';
import { NewsLine } from '@/components/NewsLine';
import { useT } from '@/i18n';
import { compact, int, money, pct } from '@/lib/format';

export function Market({ state }: { state: GameState }) {
  const t = useT();
  const [cat, setCat] = useState<CategoryId>('cpu');
  const views = useMemo(() => analyzeMarket(state).filter((v) => v.segment.category === cat), [state, cat]);
  const rivals = state.companies.filter((c) => !c.isPlayer).sort((a, b) => Number(a.bankrupt) - Number(b.bankrupt) || b.awareness - a.awareness);
  const shares = state.companies
    .map((c) => ({ c, s: marketShare(state, c.id, cat), units: state.market.units[c.id]?.[cat] ?? 0 }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s);
  const headline = BENCHMARKS.find((b) => b.category === cat)?.id ?? '';
  const onSale = state.products.filter((p) => p.status === 'onSale' && p.category === cat).sort((a, b) => (b.stats.bench[headline] ?? 0) - (a.stats.bench[headline] ?? 0));

  return (
    <div className="animate-in space-y-4 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">{t('nav.market')}</h2>
        <div className="w-72">
          <Select<CategoryId> value={cat} onChange={setCat} options={CATEGORY_IDS.map((c) => ({ value: c, label: t(`cat.${c}`) }))} />
        </div>
      </div>
      <div className={cx('grid gap-3', views.length === 3 ? 'grid-cols-3' : 'grid-cols-4')}>
        {views.map((v) => (
          <Card key={v.segment.id}>
            <div className="text-xs text-muted">{t(`seg.${v.segment.id}`)}</div>
            <div className="num text-xl font-semibold">{compact(v.size)}<span className="text-xs text-muted"> / {t('unit.month')}</span></div>
            <div className="text-xs text-muted">{t('market.conversion', { p: pct(v.conversion, 0) })}</div>
            <div className="mt-2 space-y-1">
              {[...v.products].sort((a, b) => b.share - a.share).slice(0, 4).map((r) => (
                <div key={r.product.id} className={cx('flex justify-between text-xs', r.product.companyId === state.playerId && 'font-semibold text-accent')}>
                  <span className="truncate">{r.product.name}</span>
                  <span className="num">{pct(r.share)}</span>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Card title={t('market.shares')}>
          {shares.length === 0 ? <div className="text-sm text-muted">{t('market.noData')}</div> : (
            <div className="space-y-2">
              {shares.map(({ c, s, units }) => (
                <Bar key={c.id} label={c.name} value={s} max={shares[0]?.s ?? 1} display={`${pct(s)} · ${compact(units)}`} highlight={c.isPlayer} />
              ))}
            </div>
          )}
        </Card>
        <Card title={t('market.ranking', { bench: t(`bench.${headline}`) })}>
          <div className="max-h-[340px] space-y-1.5 overflow-auto pr-1">
            {onSale.slice(0, 20).map((p) => (
              <div key={p.id} className={cx('grid grid-cols-[1fr_90px_70px_60px] gap-2 text-sm', p.companyId === state.playerId && 'font-semibold text-accent')}>
                <span className="truncate">{p.name}</span>
                <span className="num text-right">{compact(p.stats.bench[headline] ?? 0)}</span>
                <span className="num text-right">{money(p.price)}</span>
                <span className="num text-right text-muted">{p.reviewScore?.toFixed(1) ?? '—'}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card title={t('market.competitors')} pad={false}>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted">
            <tr className="border-b border-line">
              <th className="px-4 py-2 font-medium">{t('market.company')}</th>
              <th className="px-2 py-2 font-medium">{t('market.strategy')}</th>
              <th className="px-2 py-2 font-medium">{t('market.focus')}</th>
              <th className="px-2 py-2 text-right font-medium">{t('market.cash')}</th>
              <th className="px-2 py-2 text-right font-medium">{t('top.reputation')}</th>
              <th className="px-2 py-2 text-right font-medium">{t('market.awareness')}</th>
              <th className="px-4 py-2 text-right font-medium">{t('market.products')}</th>
            </tr>
          </thead>
          <tbody>
            {rivals.map((c) => (
              <tr key={c.id} className={cx('border-b border-line/50 last:border-0', c.bankrupt && 'opacity-50')}>
                <td className="px-4 py-2">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
                    <span className="font-medium">{c.name}</span>
                    {c.bankrupt && <Badge tone="bad">{t('market.bankrupt')}</Badge>}
                  </div>
                  <div className="text-xs text-muted">{c.city}, {t(`country.${c.country}`)} · {c.foundedYear}</div>
                </td>
                <td className="px-2 py-2">{c.ai ? t(`strategy.${c.ai.strategy}`) : '—'}</td>
                <td className="px-2 py-2 text-xs">{c.ai?.focus.map((f) => t(`cat.${f}`)).join(', ')}</td>
                <td className="num px-2 py-2 text-right">{money(c.cash)}</td>
                <td className="num px-2 py-2 text-right">{c.reputation.toFixed(0)}</td>
                <td className="num px-2 py-2 text-right">{pct(c.awareness, 0)}</td>
                <td className="num px-4 py-2 text-right">{int(state.products.filter((p) => p.companyId === c.id && p.status === 'onSale').length)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card title={t('market.rivalNews')}>
        <div className="space-y-1.5 text-sm">
          {state.news.filter((n) => n.kind === 'competitor').slice(0, 8).map((n) => (
            <NewsLine key={n.id} item={n} state={state} withDate />
          ))}
        </div>
      </Card>
    </div>
  );
}
