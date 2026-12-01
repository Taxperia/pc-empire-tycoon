/**
 * World map (spec §62): a zoomable, draggable map with the player's sites, rival headquarters,
 * the contract manufacturer and logistics routes, data layers per country and a country panel.
 * Coastlines are simplified, hand-drawn outlines (no external map data).
 */
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { useMemo, useRef, useState, type PointerEvent, type WheelEvent } from 'react';
import {
  CONTRACT_COUNTRY, COUNTRIES, MAP_LAYERS, countryById, playerSites, productionHubs, worldView,
  type CountryView, type GameState, type MapLayer,
} from '@engine/index';
import { Badge, Card, Select, Stat, Toggle, cx } from '@/components/ui';
import { useT } from '@/i18n';
import { compact, int, pct } from '@/lib/format';

const W = 1000;
const H = 403;
const LAT_TOP = 85;
const LAT_SPAN = 145;
const px = (lon: number, lat: number): [number, number] => [((lon + 180) / 360) * W, ((LAT_TOP - lat) / LAT_SPAN) * H];

/** Simplified land outlines as [lon, lat] rings. */
const LAND: number[][][] = [
  // North America
  [[-168, 66], [-162, 70], [-140, 70], [-125, 72], [-95, 72], [-80, 73], [-62, 66], [-55, 52], [-66, 45], [-70, 41], [-76, 35], [-81, 31], [-80, 25], [-82, 29], [-90, 30], [-97, 27], [-97, 21], [-91, 18], [-87, 21], [-88, 15], [-83, 9], [-79, 8], [-86, 12], [-93, 15], [-105, 20], [-110, 24], [-112, 30], [-117, 32], [-121, 35], [-124, 41], [-124, 48], [-133, 56], [-150, 60], [-158, 57], [-165, 60]],
  [[-125, 74], [-80, 74], [-62, 82], [-100, 82]],
  // Greenland, Iceland
  [[-55, 60], [-44, 60], [-20, 70], [-18, 77], [-30, 83], [-60, 82], [-70, 77]],
  [[-24, 64], [-14, 64], [-15, 66], [-22, 66]],
  // South America
  [[-79, 8], [-72, 12], [-62, 11], [-52, 5], [-35, -5], [-39, -15], [-48, -26], [-58, -38], [-65, -42], [-68, -52], [-75, -50], [-73, -38], [-71, -30], [-70, -18], [-76, -14], [-81, -5], [-80, 0], [-77, 7]],
  // Europe, Britain, Ireland, Scandinavia
  [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [2, 51], [5, 53], [8, 54], [10, 57], [12, 55], [20, 55], [22, 60], [30, 60], [31, 70], [40, 67], [44, 68], [60, 70], [60, 55], [50, 47], [40, 47], [37, 45], [29, 41], [26, 40], [23, 36], [20, 40], [16, 38], [18, 40], [13, 44], [12, 45], [9, 44], [3, 43], [-1, 37], [-6, 36]],
  [[-5, 50], [1, 51], [1, 53], [-2, 56], [-5, 58], [-6, 56], [-3, 54], [-5, 52]],
  [[-10, 52], [-6, 52], [-6, 55], [-10, 54]],
  [[5, 58], [8, 58], [11, 59], [12, 56], [16, 56], [19, 60], [17, 62], [21, 64], [25, 66], [28, 70], [20, 70], [14, 68], [8, 63], [5, 60]],
  // Africa, Madagascar
  [[-17, 21], [-16, 28], [-10, 30], [-6, 36], [10, 37], [11, 33], [20, 31], [32, 31], [35, 28], [43, 12], [51, 12], [42, -1], [40, -10], [41, -15], [35, -25], [32, -29], [27, -34], [19, -35], [14, -23], [12, -12], [13, -5], [9, 4], [4, 6], [-8, 4], [-14, 10], [-17, 15]],
  [[44, -25], [47, -25], [50, -15], [49, -12], [44, -17]],
  // Asia and the Middle East
  [[26, 40], [29, 41], [37, 45], [40, 47], [50, 47], [60, 55], [60, 70], [70, 73], [90, 76], [110, 77], [140, 73], [160, 70], [180, 70], [180, 65], [163, 62], [156, 58], [150, 59], [140, 58], [135, 55], [141, 52], [141, 48], [135, 44], [129, 42], [129, 35], [126, 38], [122, 40], [119, 35], [122, 31], [120, 27], [115, 22], [108, 21], [109, 12], [106, 10], [103, 10], [104, 1], [98, 8], [98, 16], [94, 17], [92, 22], [87, 21], [80, 16], [80, 13], [77, 8], [73, 21], [67, 24], [62, 25], [57, 26], [59, 22], [52, 16], [43, 13], [35, 28], [34, 31], [36, 36]],
  // Japan, Taiwan, Sri Lanka
  [[130, 31], [132, 34], [135, 34], [140, 35], [141, 38], [142, 41], [140, 41], [139, 38], [136, 37], [132, 35], [130, 33]],
  [[140, 42], [145, 43], [145, 45], [141, 45]],
  [[120, 22], [122, 25], [121.5, 25.3], [120, 23.5]],
  [[80, 6], [82, 7], [81, 9.5], [79.8, 8]],
  // South-east Asia
  [[95, 5], [98, 4], [106, -6], [104, -6]],
  [[109, 1], [117, 7], [119, 1], [116, -4], [110, -3]],
  [[105, -6], [114, -7], [114, -8], [105, -7]],
  [[131, -1], [141, -3], [150, -10], [141, -9], [134, -4]],
  [[120, 18], [122, 18], [126, 7], [123, 7], [120, 14]],
  // Australia, New Zealand
  [[114, -22], [122, -18], [130, -12], [137, -12], [142, -11], [146, -19], [153, -25], [150, -37], [141, -38], [135, -35], [129, -32], [115, -34]],
  [[172, -34], [178, -38], [174, -41], [171, -44], [167, -46], [172, -41]],
];

const ringPath = (ring: number[][]): string => ring.map(([lon, lat], i) => `${i ? 'L' : 'M'}${px(lon ?? 0, lat ?? 0).map((v) => v.toFixed(1)).join(',')}`).join('') + 'Z';

/** Value of a layer for a country, and whether higher is "better" (green) or "costlier" (amber). */
function layerValue(v: CountryView, layer: MapLayer): number {
  switch (layer) {
    case 'share': return v.share;
    case 'sales': return v.playerUnits;
    case 'economy': return v.economy;
    case 'demand': return v.demand;
    case 'tax': return v.tax;
    case 'production': return v.production;
    case 'labor': return v.labor;
    case 'rivals': return v.rivalHqs;
    case 'logistics': return v.logistics;
  }
}
const COST_LAYERS = new Set<MapLayer>(['tax', 'production', 'labor', 'rivals', 'logistics']);

function formatLayer(layer: MapLayer, x: number): string {
  if (layer === 'share' || layer === 'tax') return pct(x);
  if (layer === 'sales') return compact(x);
  if (layer === 'rivals') return int(x);
  if (layer === 'demand') return pct(x, 0);
  return `×${x.toFixed(2)}`;
}

export function WorldMap({ state }: { state: GameState }) {
  const t = useT();
  const [layer, setLayer] = useState<MapLayer>('demand');
  const [sel, setSel] = useState<string>(state.companies.find((c) => c.id === state.playerId)?.country ?? 'TR');
  const [view, setView] = useState({ k: 1, x: 0, y: 0 });
  const [show, setShow] = useState({ sites: true, rivals: true, supplier: true, routes: true });
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const data = useMemo(() => worldView(state), [state]);
  const byId = new Map(data.map((d) => [d.id, d]));
  const values = data.map((d) => layerValue(d, layer));
  const max = Math.max(1e-9, ...values);
  const sites = playerSites(state);
  const hubs = productionHubs(state);
  const rivals = state.companies.filter((c) => !c.isPlayer && !c.bankrupt);
  const topMarkets = [...data].sort((a, b) => b.playerUnits - a.playerUnits).filter((d) => d.playerUnits > 0).slice(0, 5);
  const vw = W / view.k;
  const vh = H / view.k;
  const clampView = (v: { k: number; x: number; y: number }) => ({ k: v.k, x: Math.max(0, Math.min(W - W / v.k, v.x)), y: Math.max(0, Math.min(H - H / v.k, v.y)) });
  const zoom = (f: number, cx = view.x + vw / 2, cy = view.y + vh / 2) => {
    const k = Math.max(1, Math.min(6, view.k * f));
    setView(clampView({ k, x: cx - (cx - view.x) * (view.k / k), y: cy - (cy - view.y) * (view.k / k) }));
  };
  const toMap = (e: { clientX: number; clientY: number }) => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r) return [view.x + vw / 2, view.y + vh / 2] as const;
    return [view.x + ((e.clientX - r.left) / r.width) * vw, view.y + ((e.clientY - r.top) / r.height) * vh] as const;
  };
  const onWheel = (e: WheelEvent<SVGSVGElement>) => {
    const [mx, my] = toMap(e);
    zoom(e.deltaY < 0 ? 1.25 : 0.8, mx, my);
  };
  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
  };
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    const r = svgRef.current?.getBoundingClientRect();
    if (!d || !r) return;
    setView(clampView({ k: view.k, x: d.vx - ((e.clientX - d.x) / r.width) * vw, y: d.vy - ((e.clientY - d.y) / r.height) * vh }));
  };
  const s = 1 / Math.sqrt(view.k); // keep markers readable when zoomed
  const country = countryById(sel);
  const cv = byId.get(sel);
  const leader = state.companies.find((c) => c.id === cv?.leaderId);
  const here = sites.filter((x) => x.country === sel);
  const rivalsHere = rivals.filter((c) => c.country === sel);
  const cost = COST_LAYERS.has(layer);

  return (
    <div className="animate-in space-y-4 p-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-2xl font-semibold">{t('nav.worldMap')}</h2>
        <div className="flex items-center gap-3">
          <div className="w-64">
            <Select<MapLayer> value={layer} onChange={setLayer} options={MAP_LAYERS.map((l) => ({ value: l, label: t(`map.layer.${l}`) }))} />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-[1fr_320px] gap-4">
        <Card pad={false} className="relative self-start overflow-hidden">
          <svg
            ref={svgRef}
            viewBox={`${view.x} ${view.y} ${vw} ${vh}`}
            className="block h-auto w-full cursor-grab touch-none select-none bg-[rgb(var(--surface2))] active:cursor-grabbing"
            onWheel={onWheel}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={() => (drag.current = null)}
            onPointerLeave={() => (drag.current = null)}
            role="img"
            aria-label={t('nav.worldMap')}
          >
            {[-60, -30, 0, 30, 60].map((lat) => <line key={lat} x1={0} x2={W} y1={px(0, lat)[1]} y2={px(0, lat)[1]} stroke="rgb(var(--line))" strokeWidth={0.4 * s} />)}
            {[-120, -60, 0, 60, 120].map((lon) => <line key={lon} y1={0} y2={H} x1={px(lon, 0)[0]} x2={px(lon, 0)[0]} stroke="rgb(var(--line))" strokeWidth={0.4 * s} />)}
            {LAND.map((ring, i) => <path key={i} d={ringPath(ring)} fill="rgb(var(--hover))" stroke="rgb(var(--line))" strokeWidth={0.6 * s} />)}
            {show.routes && hubs.flatMap((h) => topMarkets.filter((m) => m.id !== h).map((m) => {
              const a = countryById(h);
              const b = countryById(m.id);
              const [x1, y1] = px(a.lon, a.lat);
              const [x2, y2] = px(b.lon, b.lat);
              const mx = (x1 + x2) / 2;
              const my = (y1 + y2) / 2 - Math.abs(x2 - x1) * 0.15;
              return <path key={`${h}-${m.id}`} d={`M${x1},${y1} Q${mx},${my} ${x2},${y2}`} fill="none" stroke="rgb(var(--accent))" strokeOpacity={0.55} strokeWidth={1.2 * s} strokeDasharray={`${4 * s} ${3 * s}`} />;
            }))}
            {data.map((d) => {
              const c = countryById(d.id);
              const [x, y] = px(c.lon, c.lat);
              const v = layerValue(d, layer) / max;
              const r = (5 + 18 * Math.sqrt(Math.max(0, v))) * s;
              return (
                <g key={d.id} onClick={() => setSel(d.id)} className="cursor-pointer">
                  <circle cx={x} cy={y} r={r} fill={cost ? 'rgb(var(--warn))' : 'rgb(var(--ok))'} fillOpacity={0.15 + 0.5 * v} stroke={sel === d.id ? 'rgb(var(--text))' : cost ? 'rgb(var(--warn))' : 'rgb(var(--ok))'} strokeWidth={(sel === d.id ? 2 : 0.8) * s} />
                  <text x={x} y={y + r + 9 * s} textAnchor="middle" fontSize={9 * s} fill="rgb(var(--muted))">{d.id}</text>
                </g>
              );
            })}
            {show.rivals && rivals.map((c, i) => {
              const home = countryById(c.country);
              const n = rivals.filter((x) => x.country === c.country).indexOf(c);
              const a = (n / 6) * Math.PI * 2 + i * 0.1;
              const [x, y] = px(home.lon + Math.cos(a) * 2.6, home.lat + Math.sin(a) * 2.2);
              return <circle key={c.id} cx={x} cy={y} r={2.6 * s} fill={c.color} stroke="rgb(var(--surface))" strokeWidth={0.6 * s}><title>{c.name}</title></circle>;
            })}
            {show.supplier && (() => {
              const c = countryById(CONTRACT_COUNTRY);
              const [x, y] = px(c.lon + 3, c.lat - 3);
              return <path d={`M${x},${y - 5 * s} L${x + 5 * s},${y + 4 * s} L${x - 5 * s},${y + 4 * s} Z`} fill="rgb(var(--info))"><title>{t('map.supplier')}</title></path>;
            })()}
            {show.sites && sites.map((site, i) => {
              const c = countryById(site.country);
              const [x, y] = px(c.lon - 2.5 + (i % 3) * 1.6, c.lat + 2 - Math.floor(i / 3) * 1.4);
              const size = (site.kind === 'hq' ? 6 : 4.5) * s;
              return site.kind === 'hq' ? (
                <rect key={i} x={x - size / 2} y={y - size / 2} width={size} height={size} transform={`rotate(45 ${x} ${y})`} fill="rgb(var(--accent))" stroke="white" strokeWidth={0.8 * s}><title>{t('map.hq')}: {site.label}</title></rect>
              ) : (
                <rect key={i} x={x - size / 2} y={y - size / 2} width={size} height={size} rx={site.kind === 'fab' ? size / 2 : 1} fill="rgb(var(--accent2))" stroke="white" strokeWidth={0.8 * s}><title>{t(site.kind === 'fab' ? 'map.fab' : 'map.factory')}: {site.label}</title></rect>
              );
            })}
          </svg>
          <div className="absolute right-3 top-3 flex flex-col gap-1">
            <button type="button" className="rounded-btn border border-line bg-surface p-1.5 hover:bg-hover" onClick={() => zoom(1.4)} aria-label="+"><Plus size={14} /></button>
            <button type="button" className="rounded-btn border border-line bg-surface p-1.5 hover:bg-hover" onClick={() => zoom(1 / 1.4)} aria-label="-"><Minus size={14} /></button>
            <button type="button" className="rounded-btn border border-line bg-surface p-1.5 hover:bg-hover" onClick={() => setView({ k: 1, x: 0, y: 0 })} aria-label="reset"><RotateCcw size={14} /></button>
          </div>
          <div className="flex flex-wrap items-center gap-4 border-t border-line px-4 py-2 text-xs text-muted">
            <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rotate-45 bg-accent" />{t('map.hq')}</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-sm bg-accent2" />{t('map.factory')}</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-full bg-muted" />{t('map.rivalHq')}</span>
            <span className="flex items-center gap-1.5"><span className="text-info">▲</span>{t('map.supplier')}</span>
            <span className="flex items-center gap-1.5"><span className="text-accent">╌</span>{t('map.routes')}</span>
            <span className="ml-auto">{t('map.hint')}</span>
          </div>
        </Card>
        <div className="space-y-4">
          <Card title={t(`country.${sel}`)} actions={<Badge>{t(`region.${country.region}`)}</Badge>}>
            <div className="grid grid-cols-2 gap-3">
              <Stat label={t('map.population')} value={`${int(country.population)}M`} />
              <Stat label={t('map.income')} value={`×${country.income.toFixed(2)}`} />
              <Stat label={t('map.growth')} value={pct(cv?.growth ?? 0)} tone={(cv?.growth ?? 0) < 0 ? 'bad' : undefined} />
              <Stat label={t('map.demand')} value={pct(cv?.demand ?? 0, 0)} />
              <Stat label={t('map.salesAll')} value={compact(cv?.units ?? 0)} sub={t('unit.month')} />
              <Stat label={t('map.salesYou')} value={compact(cv?.playerUnits ?? 0)} sub={pct(cv?.share ?? 0)} />
              <Stat label={t('map.tax')} value={pct(country.tax, 0)} />
              <Stat label={t('map.labor')} value={`×${country.labor.toFixed(2)}`} />
              <Stat label={t('map.logistics')} value={`×${(cv?.logistics ?? 0).toFixed(2)}`} />
              <Stat label={t('map.leader')} value={leader?.shortName ?? '—'} sub={leader?.name} />
            </div>
            {(here.length > 0 || rivalsHere.length > 0) && (
              <div className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
                {here.map((x, i) => <div key={i} className="text-accent">{t(x.kind === 'hq' ? 'map.hq' : x.kind === 'fab' ? 'map.fab' : 'map.factory')} · {x.label}</div>)}
                {rivalsHere.map((c) => (
                  <div key={c.id} className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: c.color }} />{c.name} <span className="text-xs text-muted">{c.city}</span></div>
                ))}
              </div>
            )}
          </Card>
          <Card title={t('map.layers')}>
            <div className="space-y-2">
              <Toggle checked={show.sites} onChange={(v) => setShow({ ...show, sites: v })} label={t('map.showSites')} />
              <Toggle checked={show.rivals} onChange={(v) => setShow({ ...show, rivals: v })} label={t('map.showRivals')} />
              <Toggle checked={show.supplier} onChange={(v) => setShow({ ...show, supplier: v })} label={t('map.showSupplier')} />
              <Toggle checked={show.routes} onChange={(v) => setShow({ ...show, routes: v })} label={t('map.showRoutes')} />
            </div>
          </Card>
          <Card title={t('map.ranking', { layer: t(`map.layer.${layer}`) })}>
            <div className="space-y-1 text-sm">
              {[...data].sort((a, b) => layerValue(b, layer) - layerValue(a, layer)).slice(0, 8).map((d) => (
                <button key={d.id} type="button" onClick={() => setSel(d.id)} className={cx('flex w-full justify-between rounded px-1 hover:bg-hover', d.id === sel && 'font-semibold')}>
                  <span>{t(`country.${d.id}`)}</span>
                  <span className="num">{formatLayer(layer, layerValue(d, layer))}</span>
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted">{t('map.note')}</p>
          </Card>
        </div>
      </div>
      <p className="text-xs text-muted">{t('map.countries', { n: COUNTRIES.length })}</p>
    </div>
  );
}
