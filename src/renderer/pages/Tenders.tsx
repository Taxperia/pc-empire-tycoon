/**
 * Corporate deals and tenders (spec §46): open tenders with their requirements and a bid form,
 * active contracts with delivery progress and penalties, and past results.
 */
import { FileSignature, Gavel, X } from 'lucide-react';
import { useState } from 'react';
import {
  CONTRACT_GRACE, TENDER_DEFS, eligibility, monthsLate, relativePerformance,
  type GameState, type Tender,
} from '@engine/index';
import { Badge, Button, Card, Empty, Field, NumberInput, Progress, Select, Stat, Tabs, cx } from '@/components/ui';
import { useT } from '@/i18n';
import { compact, int, money, pct } from '@/lib/format';
import { useGame } from '@/store/game';

type Tab = 'open' | 'contracts' | 'history';

function TenderCard({ state, tender }: { state: GameState; tender: Tender }) {
  const t = useT();
  const send = useGame((s) => s.send);
  const mine = state.products.filter((p) => p.companyId === state.playerId && p.status === 'onSale' && p.category === tender.category);
  const [productId, setProductId] = useState(tender.bid?.productId ?? mine[0]?.id ?? '');
  const product = mine.find((p) => p.id === productId);
  const [price, setPrice] = useState(tender.bid?.price ?? Math.round((product?.price ?? tender.maxPrice) * 0.95 * 100) / 100);
  const err = product ? eligibility(state, tender, product) : 'error.tenderNoProduct';
  const [wp, wf, wb] = TENDER_DEFS[tender.kind].weights;
  const margin = product ? price - (product.inventory > 0 ? product.avgUnitCost : product.stats.unitCost) : 0;
  return (
    <Card
      title={`${t(`tender.kind.${tender.kind}`)} · ${t(`country.${tender.country}`)}`}
      actions={tender.bid ? <Badge tone="accent">{t('tender.bidPlaced')}</Badge> : <Badge>{t('tender.closesIn', { n: tender.closeDay - state.day })}</Badge>}
    >
      <div className="grid grid-cols-4 gap-3">
        <Stat label={t('tender.product')} value={t(`cat.${tender.category}`)} sub={t(`seg.${tender.segmentId}`)} />
        <Stat label={t('tender.units')} value={int(tender.units)} sub={t('tender.value', { v: money(tender.units * tender.maxPrice) })} />
        <Stat label={t('tender.maxPrice')} value={money(tender.maxPrice)} />
        <Stat label={t('tender.delivery')} value={t('unit.days', { n: tender.deliveryDays })} sub={t('tender.penalty', { p: pct(tender.penalty, 0) })} />
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
        <Badge>{t('tender.minPerf', { p: pct(tender.minPerf, 0) })}</Badge>
        <Badge>{t('tender.minQuality', { n: tender.minQuality })}</Badge>
        <Badge tone="info">{t('tender.weights', { p: pct(wp, 0), f: pct(wf, 0), b: pct(wb, 0) })}</Badge>
      </div>
      <div className="mt-3 grid grid-cols-[1.4fr_1fr_auto] items-end gap-3 rounded-card bg-surface2 p-3">
        <Field label={t('tender.yourProduct')}>
          {mine.length ? (
            <Select<string>
              value={productId}
              onChange={setProductId}
              options={mine.map((p) => ({ value: p.id, label: `${p.name} · ${pct(relativePerformance(state, p, tender.segmentId), 0)} · Q${Math.round(p.stats.quality)} · ${int(p.inventory)}` }))}
            />
          ) : (
            <div className="text-sm text-muted">{t('tender.noProduct')}</div>
          )}
        </Field>
        <Field label={t('tender.unitPrice')}>
          <NumberInput value={price} min={0} step={1} onChange={setPrice} />
        </Field>
        <div className="flex gap-2">
          <Button variant="primary" disabled={!!err || price > tender.maxPrice || price <= 0} onClick={() => void send({ type: 'tender.bid', tenderId: tender.id, productId, price })}>
            <Gavel size={15} /> {tender.bid ? t('tender.update') : t('tender.bid')}
          </Button>
          {tender.bid && (
            <Button variant="ghost" onClick={() => void send({ type: 'tender.withdraw', tenderId: tender.id })}>
              <X size={15} />
            </Button>
          )}
        </div>
      </div>
      <div className="mt-2 text-xs">
        {err ? <span className="text-warn">{t(err)}</span> : product && (
          <span className={cx(margin < 0 ? 'text-bad' : 'text-muted')}>
            {t('tender.margin', { m: money(margin), total: money(margin * tender.units) })}
            {product.inventory < tender.units && ` · ${t('tender.stockShort', { n: int(tender.units - product.inventory) })}`}
          </span>
        )}
      </div>
    </Card>
  );
}

export function Tenders({ state }: { state: GameState }) {
  const t = useT();
  const send = useGame((s) => s.send);
  const [tab, setTab] = useState<Tab>('open');
  const deals = state.deals;
  const open = deals.tenders.filter((x) => x.status === 'open').sort((a, b) => a.closeDay - b.closeDay);
  const active = deals.contracts.filter((c) => c.status === 'active');
  const history = deals.tenders.filter((x) => x.status !== 'open').slice().reverse();
  const finished = deals.contracts.filter((c) => c.status !== 'active').slice().reverse();
  const productName = (id: string) => state.products.find((p) => p.id === id)?.name ?? '—';
  const winner = (id?: string) => state.companies.find((c) => c.id === id)?.name ?? '—';
  return (
    <div className="animate-in space-y-4 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">{t('nav.tenders')}</h2>
        <Tabs<Tab>
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'open', label: t('tender.tab.open', { n: open.length }) },
            { value: 'contracts', label: t('tender.tab.contracts', { n: active.length }) },
            { value: 'history', label: t('tender.tab.history') },
          ]}
        />
      </div>
      <div className="grid grid-cols-4 gap-3">
        <Card><Stat label={t('tender.won')} value={int(deals.won)} /></Card>
        <Card><Stat label={t('tender.lost')} value={int(deals.lost)} /></Card>
        <Card><Stat label={t('tender.active')} value={int(active.length)} sub={money(active.reduce((s, c) => s + (c.units - c.delivered) * c.price, 0))} /></Card>
        <Card><Stat label={t('tender.penaltiesPaid')} value={money(deals.contracts.reduce((s, c) => s + c.penaltiesPaid, 0))} /></Card>
      </div>
      {tab === 'open' && (
        open.length === 0 ? <Empty icon={<Gavel size={28} />} title={t('tender.none')} text={t('tender.noneText')} /> : (
          <div className="space-y-3">
            <p className="text-sm text-muted">{t('tender.intro')}</p>
            {open.map((x) => <TenderCard key={x.id} state={state} tender={x} />)}
          </div>
        )
      )}
      {tab === 'contracts' && (
        active.length === 0 ? <Empty icon={<FileSignature size={28} />} title={t('tender.noContracts')} text={t('tender.noContractsText')} /> : (
          <div className="space-y-3">
            {active.map((c) => {
              const prod = state.products.find((p) => p.id === c.productId);
              const left = c.dueDay - state.day;
              const late = monthsLate(state, c);
              return (
                <Card key={c.id} title={`${t(`tender.kind.${c.kind}`)} · ${t(`country.${c.country}`)}`} actions={late > 0 ? <Badge tone="bad">{t('tender.late', { n: -left })}</Badge> : <Badge tone="ok">{t('tender.dueIn', { n: left })}</Badge>}>
                  <div className="grid grid-cols-5 gap-3">
                    <Stat label={t('tender.product')} value={productName(c.productId)} />
                    <Stat label={t('tender.delivered')} value={`${compact(c.delivered)} / ${compact(c.units)}`} />
                    <Stat label={t('tender.unitPrice')} value={money(c.price)} />
                    <Stat label={t('tender.stock')} value={int(prod?.inventory ?? 0)} tone={(prod?.inventory ?? 0) === 0 ? 'warn' : undefined} />
                    <Stat label={t('tender.penaltiesPaid')} value={money(c.penaltiesPaid)} tone={c.penaltiesPaid > 0 ? 'bad' : undefined} />
                  </div>
                  <Progress className="mt-3" value={c.delivered / c.units} tone={late > 0 ? 'bad' : 'ok'} />
                  <div className="mt-2 flex items-center justify-between text-xs text-muted">
                    <span>{late > 0 ? t('tender.lateText', { p: pct(c.penalty, 0), n: CONTRACT_GRACE + left }) : t('tender.deliverText')}</span>
                    <Button size="sm" variant="danger" onClick={() => void send({ type: 'contract.cancel', contractId: c.id })}>
                      {t('tender.cancel', { c: money((c.units - c.delivered) * c.price * 0.25) })}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )
      )}
      {tab === 'history' && (
        <div className="grid grid-cols-2 gap-4">
          <Card title={t('tender.results')} pad={false}>
            <div className="max-h-[560px] overflow-auto">
              {history.length === 0 ? <div className="p-4 text-sm text-muted">{t('market.noData')}</div> : history.map((x) => (
                <div key={x.id} className="flex items-center gap-3 border-b border-line/50 px-4 py-2 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{t(`tender.kind.${x.kind}`)} · {t(`seg.${x.segmentId}`)} · {t(`country.${x.country}`)}</span>
                    <span className="block text-xs text-muted">{compact(x.units)} × {x.winPrice ? money(x.winPrice) : '—'} · {winner(x.winnerId)}</span>
                  </span>
                  {x.winnerId === state.playerId ? <Badge tone="ok">{t('tender.wonBadge')}</Badge> : x.bid ? <Badge tone="bad">{t('tender.lostBadge')}</Badge> : <Badge>{t('tender.noBid')}</Badge>}
                </div>
              ))}
            </div>
          </Card>
          <Card title={t('tender.finished')} pad={false}>
            <div className="max-h-[560px] overflow-auto">
              {finished.length === 0 ? <div className="p-4 text-sm text-muted">{t('market.noData')}</div> : finished.map((c) => (
                <div key={c.id} className="flex items-center gap-3 border-b border-line/50 px-4 py-2 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{t(`tender.kind.${c.kind}`)} · {productName(c.productId)}</span>
                    <span className="block text-xs text-muted">{compact(c.delivered)} / {compact(c.units)} · {money(c.delivered * c.price)}</span>
                  </span>
                  <Badge tone={c.status === 'done' ? 'ok' : 'bad'}>{t(`tender.status.${c.status}`)}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
