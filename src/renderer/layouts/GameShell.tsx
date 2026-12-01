/** Main game layout: collapsible sidebar, status bar, content area and event bar (spec §54). */
import {
  BarChart3, Bell, CandlestickChart, Gavel, Building2, Factory, ChevronLeft, ChevronRight, Cpu, FlaskConical, Gauge, Globe2, Home, Landmark, LogOut, Newspaper,
  Package, Pause, Play, PlusSquare, Save, Settings as SettingsIcon, Users,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { SPEEDS, type Speed } from '@engine/core/time';
import { companyValue, labSlots, player, researchPerDay, type GameState } from '@engine/index';
import { Button, cx } from '@/components/ui';
import { NewsLine } from '@/components/NewsLine';
import { useT } from '@/i18n';
import { gameDate, money, compact } from '@/lib/format';
import { useGame, type Page } from '@/store/game';
import { useSettings } from '@/store/settings';
import { SettingsPanel } from '@/pages/SettingsPage';

interface NavItem {
  page: Page;
  icon: ReactNode;
  key: string;
}

const NAV: Array<{ group: string; items: NavItem[] }> = [
  { group: 'nav.general', items: [{ page: 'dashboard', icon: <Home size={17} />, key: 'nav.dashboard' }, { page: 'news', icon: <Newspaper size={17} />, key: 'nav.news' }] },
  { group: 'nav.products', items: [{ page: 'newProduct', icon: <PlusSquare size={17} />, key: 'nav.newProduct' }, { page: 'portfolio', icon: <Package size={17} />, key: 'nav.portfolio' }] },
  { group: 'nav.company', items: [{ page: 'employees', icon: <Users size={17} />, key: 'nav.employees' }, { page: 'operations', icon: <Factory size={17} />, key: 'nav.operations' }, { page: 'research', icon: <FlaskConical size={17} />, key: 'nav.research' }] },
  { group: 'nav.finance', items: [{ page: 'finance', icon: <Landmark size={17} />, key: 'nav.finance' }, { page: 'invest', icon: <CandlestickChart size={17} />, key: 'nav.invest' }] },
  {
    group: 'nav.world',
    items: [
      { page: 'market', icon: <BarChart3 size={17} />, key: 'nav.market' },
      { page: 'tenders', icon: <Gavel size={17} />, key: 'nav.tenders' },
      { page: 'worldMap', icon: <Globe2 size={17} />, key: 'nav.worldMap' },
    ],
  },
];

function Sidebar({ state }: { state: GameState }) {
  const t = useT();
  const page = useGame((s) => s.page);
  const go = useGame((s) => s.go);
  const exit = useGame((s) => s.exitToMenu);
  const [collapsed, setCollapsed] = useState(false);
  const [settings, setSettings] = useState(false);
  const p = player(state);
  return (
    <aside className={cx('flex h-full shrink-0 flex-col border-r border-line bg-sidebar transition-[width]', collapsed ? 'w-[64px]' : 'w-[236px]')}>
      <div className="flex h-[68px] items-center gap-3 border-b border-line px-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-black text-white" style={{ background: p.color }}>
          {p.shortName.slice(0, 3)}
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <div className="truncate font-semibold">{p.name}</div>
            <div className="truncate text-xs text-muted">{t('shell.founded', { year: p.foundedYear })}</div>
          </div>
        )}
      </div>
      <nav className="flex-1 overflow-y-auto px-2 py-3">
        {NAV.map((g) => (
          <div key={g.group} className="mb-3">
            {!collapsed && <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted/70">{t(g.group)}</div>}
            {g.items.map((it) => (
              <button
                key={it.page}
                type="button"
                title={t(it.key)}
                onClick={() => go(it.page)}
                className={cx(
                  'mb-0.5 flex h-9 w-full items-center gap-3 rounded-btn px-2.5 text-sm transition-colors',
                  page === it.page ? 'bg-accent/15 text-accent' : 'text-muted hover:bg-hover hover:text-text',
                )}
              >
                {it.icon}
                {!collapsed && <span className="truncate">{t(it.key)}</span>}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="border-t border-line p-2">
        <button type="button" onClick={() => setSettings(true)} className="flex h-9 w-full items-center gap-3 rounded-btn px-2.5 text-sm text-muted hover:bg-hover hover:text-text">
          <SettingsIcon size={17} />
          {!collapsed && t('nav.settings')}
        </button>
        <button type="button" onClick={() => void exit()} className="flex h-9 w-full items-center gap-3 rounded-btn px-2.5 text-sm text-muted hover:bg-hover hover:text-text">
          <LogOut size={17} />
          {!collapsed && t('nav.mainMenu')}
        </button>
        <button type="button" onClick={() => setCollapsed(!collapsed)} className="flex h-8 w-full items-center justify-center rounded-btn text-muted hover:bg-hover" aria-label="toggle sidebar">
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
      {settings && <SettingsPanel onClose={() => setSettings(false)} />}
    </aside>
  );
}

function TopStat({ icon, label, value, title, tone }: { icon: ReactNode; label: string; value: string; title?: string; tone?: 'ok' | 'bad' }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 px-3" title={title}>
      <div className="text-muted">{icon}</div>
      <div className="min-w-0">
        <div className="truncate text-[11px] text-muted">{label}</div>
        <div className={cx('num truncate text-[15px] font-semibold', tone === 'ok' && 'text-ok', tone === 'bad' && 'text-bad')}>{value}</div>
      </div>
    </div>
  );
}

function TopBar({ state }: { state: GameState }) {
  const t = useT();
  const speed = useGame((s) => s.speed);
  const setSpeed = useGame((s) => s.setSpeed);
  const save = useGame((s) => s.save);
  const go = useGame((s) => s.go);
  const p = player(state);
  const last = state.reports[state.reports.length - 1];
  const value = useMemo(() => companyValue(state), [state]);
  const rp = researchPerDay(state);
  const active = state.products.filter((x) => x.companyId === p.id && x.status === 'development').length + state.research.length;
  const unread = state.news.filter((n) => n.player && n.day >= state.day - 7).length;
  return (
    <header className="flex h-[68px] shrink-0 items-center border-b border-line bg-surface">
      <div className="flex min-w-0 flex-1 items-center divide-x divide-line">
        <TopStat icon={<Landmark size={18} />} label={t('top.cash')} value={money(p.cash)} title={money(p.cash, { exact: true })} tone={p.cash < 0 ? 'bad' : undefined} />
        <TopStat icon={<Building2 size={18} />} label={t('top.value')} value={money(value)} title={money(value, { exact: true })} />
        <TopStat
          icon={<BarChart3 size={18} />}
          label={t('top.monthly')}
          value={last ? money(last.netProfit, { signed: true }) : '—'}
          tone={last ? (last.netProfit >= 0 ? 'ok' : 'bad') : undefined}
          title={last ? money(last.netProfit, { exact: true }) : undefined}
        />
        <TopStat icon={<FlaskConical size={18} />} label={t('top.research')} value={`${rp.toFixed(1)} ${t('unit.rpDay')}`} title={t('top.researchTip', { slots: labSlots(state) })} />
        <TopStat icon={<Gauge size={18} />} label={t('top.reputation')} value={`${p.reputation.toFixed(0)} / 100`} title={t('top.awareness', { v: (p.awareness * 100).toFixed(1) })} />
        <TopStat icon={<Users size={18} />} label={t('top.fans')} value={compact(p.fans)} />
        <TopStat icon={<Cpu size={18} />} label={t('top.projects')} value={String(active)} />
      </div>
      <div className="flex shrink-0 items-center gap-3 px-4">
        <div className="text-right">
          <div className="text-[11px] text-muted">{t('top.date')}</div>
          <div className="num text-[15px] font-semibold">{gameDate(state.settings.startYear, state.day)}</div>
        </div>
        <div className="flex items-center gap-0.5 rounded-btn border border-line bg-surface2 p-0.5" role="group" aria-label={t('top.speed')}>
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              title={s === 0 ? t('top.pause') : `${s}x`}
              onClick={() => setSpeed(s as Speed)}
              className={cx('num flex h-7 min-w-[30px] items-center justify-center rounded-md px-1.5 text-xs', speed === s ? 'bg-accent text-white' : 'text-muted hover:bg-hover hover:text-text')}
            >
              {s === 0 ? <Pause size={13} /> : s === 1 ? <Play size={13} /> : `${s}x`}
            </button>
          ))}
        </div>
        <Button variant="ghost" size="sm" onClick={() => go('news')} aria-label={t('nav.news')}>
          <Bell size={16} />
          {unread > 0 && <span className="num text-xs text-accent">{unread}</span>}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => void save()} aria-label={t('action.save')} title={t('action.save')}>
          <Save size={16} />
        </Button>
      </div>
    </header>
  );
}

function EventBar({ state }: { state: GameState }) {
  const t = useT();
  const lastSave = useGame((s) => s.lastSave);
  const saving = useGame((s) => s.saving);
  const latest = state.news.find((n) => n.player) ?? state.news[0];
  const res = state.research[0];
  const [, force] = useState(0);
  useEffect(() => {
    const id = setInterval(() => force((x) => x + 1), 15_000);
    return () => clearInterval(id);
  }, []);
  const ago = lastSave ? Math.round((Date.now() - lastSave) / 60000) : null;
  return (
    <footer className="flex h-9 shrink-0 items-center gap-4 border-t border-line bg-sidebar px-4 text-xs text-muted">
      <div className="min-w-0 flex-1 truncate">{latest ? <NewsLine item={latest} state={state} /> : t('event.none')}</div>
      {res && (
        <div className="shrink-0">
          {t('event.research', { pct: Math.floor((res.progress / res.required) * 100) })} · {state.research.length}
        </div>
      )}
      {player(state).cash < 0 && <div className="shrink-0 font-semibold text-bad">{t('event.negativeCash')}</div>}
      <div className="shrink-0">{saving ? t('event.saving') : ago === null ? t('event.notSaved') : t('event.saved', { min: ago })}</div>
    </footer>
  );
}

export function GameShell({ children }: { children: ReactNode }) {
  const state = useGame((s) => s.state);
  const autosaveMinutes = useSettings((s) => s.autosaveMinutes);
  const autosaveMonthly = useSettings((s) => s.autosaveMonthly);
  const save = useGame((s) => s.save);
  const setSpeed = useGame((s) => s.setSpeed);
  const speed = useGame((s) => s.speed);
  const month = state ? Math.floor(state.day / 30) : 0;

  useEffect(() => {
    if (!autosaveMinutes) return;
    const id = setInterval(() => void save(), autosaveMinutes * 60_000);
    return () => clearInterval(id);
  }, [autosaveMinutes, save]);

  useEffect(() => {
    if (autosaveMonthly && month > 0) void save();
  }, [month, autosaveMonthly, save]);

  // Space toggles pause, 1..6 pick speeds.
  useEffect(() => {
    let previous: Speed = 1;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (speed === 0) setSpeed(previous);
        else {
          previous = speed;
          setSpeed(0);
        }
      }
      const n = Number(e.key);
      if (n >= 1 && n <= 6) setSpeed(SPEEDS[n] as Speed);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [speed, setSpeed]);

  if (!state) return <div className="flex h-full items-center justify-center text-muted">…</div>;
  return (
    <div className="flex h-full">
      <Sidebar state={state} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar state={state} />
        <main className="min-h-0 flex-1 overflow-auto">{children}</main>
        <EventBar state={state} />
      </div>
    </div>
  );
}
