/** Research screen (spec §24, §60): zoomable technology graph, details and the research queue. */
import { Check, Lock, Minus, Plus, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { RESEARCH_CATEGORIES, TECHS, currentYear, labSlots, player, researchBlock, researchCost, researchPerDay, techById, type GameState, type ResearchCategory, type TechDef } from '@engine/index';
import { Badge, Button, Card, Progress, TextInput, cx } from '@/components/ui';
import { useTechName } from '@/components/NewsLine';
import { useT } from '@/i18n';
import { int, money, pct } from '@/lib/format';
import { useGame } from '@/store/game';

const NODE_W = 170;
const NODE_H = 58;
const COL_GAP = 44;
const ROW_GAP = 16;

function layout(techs: TechDef[]) {
  const years = [...new Set(techs.map((t) => t.year))].sort((a, b) => a - b);
  const rows = new Map<number, number>();
  const pos = new Map<string, { x: number; y: number }>();
  for (const t of [...techs].sort((a, b) => a.year - b.year || a.id.localeCompare(b.id))) {
    const col = years.indexOf(t.year);
    const row = rows.get(col) ?? 0;
    rows.set(col, row + 1);
    pos.set(t.id, { x: 20 + col * (NODE_W + COL_GAP), y: 20 + row * (NODE_H + ROW_GAP) });
  }
  const width = 40 + years.length * (NODE_W + COL_GAP);
  const height = 40 + Math.max(1, ...rows.values()) * (NODE_H + ROW_GAP);
  return { pos, width, height };
}

export function Research({ state }: { state: GameState }) {
  const t = useT();
  const techName = useTechName();
  const send = useGame((s) => s.send);
  const [cat, setCat] = useState<ResearchCategory>('cpu');
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [zoom, setZoom] = useState(1);
  const year = currentYear(state);
  const researched = useMemo(() => new Set(state.researched), [state.researched]);
  const historical = state.settings.history === 'historical';
  const active = new Map(state.research.map((r) => [r.techId, r]));
  const slots = labSlots(state);

  const techs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TECHS.filter((x) => (q ? techName(x.id).toLowerCase().includes(q) || x.id.includes(q) : x.category === cat));
  }, [cat, query, techName]);
  const { pos, width, height } = useMemo(() => layout(techs), [techs]);
  const sel = selected ? techById(selected) : null;

  const statusOf = (id: string) => {
    if (researched.has(id)) return 'done' as const;
    if (active.has(id)) return 'active' as const;
    return researchBlock(id, researched, year, historical) ?? ('available' as const);
  };

  const rpDay = researchPerDay(state);
  const p = player(state);

  return (
    <div className="flex h-full flex-col">
      <div className="flex min-h-0 flex-1">
        <aside className="w-[210px] shrink-0 space-y-1 border-r border-line bg-sidebar p-3">
          <div className="relative mb-3">
            <Search size={14} className="absolute left-2.5 top-2.5 text-muted" />
            <TextInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('research.search')} className="pl-8" />
          </div>
          {RESEARCH_CATEGORIES.map((c) => {
            const all = TECHS.filter((x) => x.category === c);
            const done = all.filter((x) => researched.has(x.id)).length;
            return (
              <button key={c} type="button" onClick={() => { setCat(c); setQuery(''); }} className={cx('flex w-full items-center justify-between rounded-btn px-2.5 py-2 text-sm', cat === c && !query ? 'bg-accent/15 text-accent' : 'text-muted hover:bg-hover hover:text-text')}>
                <span>{t(`rcat.${c}`)}</span>
                <span className="num text-xs">{done}/{all.length}</span>
              </button>
            );
          })}
        </aside>

        <section className="relative min-w-0 flex-1 overflow-auto bg-bg" onWheel={(e) => { if (e.ctrlKey) { e.preventDefault(); setZoom((z) => Math.min(1.6, Math.max(0.5, z - e.deltaY * 0.001))); } }}>
          <div className="sticky left-0 top-0 z-10 flex gap-1 p-2">
            <Button size="sm" onClick={() => setZoom((z) => Math.max(0.5, z - 0.1))} aria-label="zoom out"><Minus size={14} /></Button>
            <Button size="sm" onClick={() => setZoom((z) => Math.min(1.6, z + 0.1))} aria-label="zoom in"><Plus size={14} /></Button>
            <span className="num self-center text-xs text-muted">{Math.round(zoom * 100)}%</span>
          </div>
          <div style={{ width: width * zoom, height: height * zoom }} className="relative">
            <div style={{ transform: `scale(${zoom})`, transformOrigin: '0 0', width, height }} className="absolute left-0 top-0">
              <svg width={width} height={height} className="absolute left-0 top-0">
                {techs.flatMap((tech) =>
                  tech.prereqs
                    .filter((pr) => pos.has(pr))
                    .map((pr) => {
                      const a = pos.get(pr)!;
                      const b = pos.get(tech.id)!;
                      const x1 = a.x + NODE_W, y1 = a.y + NODE_H / 2, x2 = b.x, y2 = b.y + NODE_H / 2;
                      const done = researched.has(pr);
                      return <path key={`${pr}-${tech.id}`} d={`M${x1},${y1} C${x1 + 24},${y1} ${x2 - 24},${y2} ${x2},${y2}`} fill="none" stroke={done ? 'rgb(var(--accent))' : 'rgb(var(--line))'} strokeOpacity={done ? 0.6 : 1} strokeWidth="2" />;
                    }),
                )}
              </svg>
              {techs.map((tech) => {
                const at = pos.get(tech.id)!;
                const st = statusOf(tech.id);
                const r = active.get(tech.id);
                return (
                  <button
                    key={tech.id}
                    type="button"
                    onClick={() => setSelected(tech.id)}
                    style={{ left: at.x, top: at.y, width: NODE_W, height: NODE_H }}
                    className={cx(
                      'absolute rounded-card border px-2.5 py-1.5 text-left text-xs transition-colors',
                      st === 'done' && 'border-ok/50 bg-ok/10',
                      st === 'active' && 'border-accent bg-accent/15',
                      st === 'available' && 'border-accent/50 bg-surface hover:bg-hover',
                      (st === 'prereq' || st === 'year') && 'border-line bg-surface/60 text-muted',
                      selected === tech.id && 'ring-2 ring-accent',
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate font-medium text-text">{techName(tech.id)}</span>
                      {st === 'done' ? <Check size={13} className="shrink-0 text-ok" /> : st === 'prereq' || st === 'year' ? <Lock size={12} className="shrink-0" /> : null}
                    </div>
                    <div className="num mt-0.5 flex justify-between text-muted">
                      <span>{tech.year}</span>
                      <span>{int(researchCost(tech.id, year).rp)} {t('unit.rp')}</span>
                    </div>
                    {r && <Progress value={r.progress / r.required} className="mt-1" />}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <aside className="w-[320px] shrink-0 border-l border-line bg-surface p-4">
          {sel ? (
            (() => {
              const st = statusOf(sel.id);
              const cost = researchCost(sel.id, year);
              const money$ = cost.money * state.economy.priceIndex;
              const days = rpDay > 0 ? Math.ceil(cost.rp / (rpDay / Math.max(1, Math.min(slots, state.research.length + 1)))) : Infinity;
              return (
                <div className="space-y-4">
                  <div>
                    <div className="text-xs uppercase tracking-wide text-muted">{t(`rcat.${sel.category}`)}</div>
                    <h3 className="text-lg font-semibold">{techName(sel.id)}</h3>
                    <div className="mt-1 flex gap-2">
                      <Badge tone={st === 'done' ? 'ok' : st === 'available' ? 'accent' : st === 'active' ? 'info' : 'warn'}>{t(`rstatus.${st}`)}</Badge>
                      <Badge>{t('research.year', { y: sel.year })}</Badge>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between"><span className="text-muted">{t('research.cost')}</span><span className="num">{int(cost.rp)} {t('unit.rp')} · {money(money$)}</span></div>
                    <div className="flex justify-between"><span className="text-muted">{t('research.eta')}</span><span className="num">{Number.isFinite(days) ? t('unit.days', { n: days }) : '—'}</span></div>
                    {!historical && sel.year > year + 1 && <div className="text-xs text-warn">{t('research.earlyPremium')}</div>}
                  </div>
                  <div>
                    <div className="mb-1 text-xs text-muted">{t('research.prereqs')}</div>
                    {sel.prereqs.length === 0 ? <div className="text-sm text-muted">—</div> : sel.prereqs.map((pr) => (
                      <button key={pr} type="button" onClick={() => setSelected(pr)} className="flex w-full items-center gap-2 py-0.5 text-left text-sm hover:text-accent">
                        {researched.has(pr) ? <Check size={13} className="text-ok" /> : <Lock size={12} className="text-warn" />} {techName(pr)}
                      </button>
                    ))}
                  </div>
                  <div>
                    <div className="mb-1 text-xs text-muted">{t('research.unlocks')}</div>
                    <ul className="list-disc space-y-0.5 pl-5 text-sm">
                      {sel.unlocks.map((u, i) => <li key={i}>{t(`unlock.${u.kind}`, { ...(u as unknown as Record<string, string | number>), pct: 'value' in u && u.value < 1 ? Math.round((1 - u.value) * 100) : undefined, cat: u.kind === 'category' ? t(`cat.${u.id}`) : undefined })}</li>)}
                    </ul>
                  </div>
                  {st === 'available' && (
                    <Button variant="primary" className="w-full" disabled={p.cash < money$ && state.settings.mode !== 'sandbox'} onClick={() => void send({ type: 'research.start', techId: sel.id })}>
                      {t('research.start')}
                    </Button>
                  )}
                  {st === 'active' && <Button variant="danger" className="w-full" onClick={() => void send({ type: 'research.cancel', techId: sel.id })}>{t('research.cancel')}</Button>}
                  {st === 'year' && <div className="text-xs text-warn">{t('research.blockedYear', { y: sel.year - 1 })}</div>}
                  {st === 'prereq' && <div className="text-xs text-warn">{t('research.blockedPrereq')}</div>}
                </div>
              );
            })()
          ) : (
            <div className="text-sm text-muted">{t('research.pick')}</div>
          )}
        </aside>
      </div>

      <div className="shrink-0 border-t border-line bg-surface p-3">
        <div className="mb-2 flex items-center justify-between text-xs text-muted">
          <span>{t('research.queue', { used: Math.min(slots, state.research.length), slots })}</span>
          <span className="num">{rpDay.toFixed(1)} {t('unit.rpDay')}</span>
        </div>
        {state.research.length === 0 ? (
          <div className="text-sm text-muted">{t('research.idle')}</div>
        ) : (
          <div className="grid grid-cols-4 gap-3">
            {state.research.map((r, i) => (
              <Card key={r.techId} className={cx(i >= slots && 'opacity-60')}>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate">{techName(r.techId)}</span>
                  <button type="button" aria-label={t('research.cancel')} onClick={() => void send({ type: 'research.cancel', techId: r.techId })} className="text-muted hover:text-bad"><X size={14} /></button>
                </div>
                <Progress value={r.progress / r.required} className="mt-2" />
                <div className="num mt-1 text-xs text-muted">{pct(r.progress / r.required, 0)} {i >= slots ? `· ${t('research.waiting')}` : ''}</div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
