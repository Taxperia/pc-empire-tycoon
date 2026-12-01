/**
 * Competitor AI. Rival companies run on the same rules as the player: they design products with
 * the shared designers/calculators (using technology a few years behind the frontier, per
 * company), launch them through the same market, set and react to prices, pay expenses and can
 * go bankrupt. Decisions happen monthly.
 */
import { clamp, round } from '../core/math';
import { chance, int, pick, range } from '../core/rng';
import { CATEGORY_IDS, type CategoryId, type Company, type ComponentRef, type GameState, type PartCategory, type PcSpec, type Product, type Strategy } from '../core/types';
import { memById, storageById, storageMaxGB, STORAGE_SIZES } from '../data/hardware';
import { COMPETITORS, SEGMENTS, type CompetitorDef } from '../data/world';
import { designCpu, designGpu, type Tier } from './designs';
import { discontinue, launchProduct, makeProduct } from './lifecycle';
import { analyzeMarket, segmentRefPrice } from './market';
import { componentRef, recommendedRamGB, syncPcParts, systemDraw, validatePc } from './pc';
import { designContext } from './products';
import { CASE_FITS, designPart, isPartCategory, partAttrs } from './parts';
import { designLaptop } from './laptop';
import { designServer } from './server';
import { designPeripheral, isPeripheralCategory } from './peripherals';
import { aiWarranty } from './operations';
import { capsOf, currentYear, pushNews } from './state';

const SERIES_WORDS: Record<CategoryId, string[]> = {
  cpu: ['Axon', 'Pulse', 'Titan', 'Volt', 'Quark', 'Strata', 'Helix', 'Onyx'],
  gpu: ['Vortex', 'Prism', 'Nebula', 'Aether', 'Flux', 'Radiant', 'Halo'],
  desktop: ['Forge', 'Atlas', 'Orbit', 'Summit', 'Nova', 'Bastion', 'Vista'],
  laptop: ['Aero', 'Voyager', 'Slate', 'Comet', 'Wing', 'Glide'],
  server: ['Citadel', 'Rampart', 'Grid', 'Sentinel', 'Keystone', 'Monarch'],
  motherboard: ['Anvil', 'Keel', 'Spine', 'Lattice', 'Frame', 'Matrix'],
  ram: ['Recall', 'Echo', 'Cache', 'Ember', 'Glint', 'Trace'],
  storage: ['Vault', 'Archive', 'Depot', 'Strata', 'Ledger', 'Silo'],
  psu: ['Surge', 'Current', 'Ampere', 'Dynamo', 'Flux', 'Spark'],
  case: ['Shell', 'Citadel', 'Hull', 'Keep', 'Rampart', 'Cube'],
  cooler: ['Glacier', 'Breeze', 'Tundra', 'Drift', 'Frost', 'Polar'],
  monitor: ['Vista', 'Lumen', 'Pane', 'Horizon', 'Iris', 'Canvas'],
  keyboard: ['Tactile', 'Strike', 'Keyline', 'Cadence', 'Rune', 'Script'],
  mouse: ['Dart', 'Glide', 'Swift', 'Talon', 'Pointer', 'Zephyr'],
  headset: ['Aria', 'Echo', 'Resonance', 'Tempo', 'Cadenza', 'Hush'],
  microphone: ['Voice', 'Vox', 'Studio', 'Cardinal', 'Herald', 'Chorus'],
  webcam: ['Lens', 'Optic', 'Gaze', 'Focus', 'Frame', 'Clarity'],
  speakers: ['Boom', 'Sonic', 'Timbre', 'Pulse', 'Basso', 'Forte'],
  gamepad: ['Grip', 'Trigger', 'Rally', 'Combo', 'Thumb', 'Rumble'],
};

const TIER_DIGIT: Record<Tier, number> = { budget: 3, mainstream: 5, enthusiast: 7, pro: 9 };

const STRATEGY_TIERS: Record<Strategy, Tier[]> = {
  premium: ['mainstream', 'enthusiast'],
  budget: ['budget', 'mainstream'],
  performance: ['mainstream', 'enthusiast'],
  efficiency: ['budget', 'mainstream'],
  enterprise: ['mainstream', 'pro'],
  research: ['enthusiast', 'pro'],
  gamer: ['mainstream', 'enthusiast'],
  aggressive: ['budget', 'mainstream', 'enthusiast'],
};

const MARGIN: Record<Strategy, number> = {
  premium: 1.9,
  budget: 1.3,
  performance: 1.6,
  efficiency: 1.5,
  enterprise: 1.8,
  research: 1.6,
  gamer: 1.6,
  aggressive: 1.25,
};

const CATEGORY_MARGIN: Record<CategoryId, number> = { cpu: 1.45, gpu: 1.15, desktop: 1, laptop: 1.05, server: 1.2, motherboard: 1.1, ram: 1, storage: 1, psu: 1.1, case: 1.15, cooler: 1.2, monitor: 1.1, keyboard: 1.3, mouse: 1.3, headset: 1.3, microphone: 1.3, webcam: 1.25, speakers: 1.25, gamepad: 1.25 };
/** SG&A as a share of revenue (excluding R&D and marketing). */
const OPEX_SHARE: Record<CategoryId, number> = { cpu: 0.16, gpu: 0.12, desktop: 0.06, laptop: 0.07, server: 0.1, motherboard: 0.08, ram: 0.06, storage: 0.07, psu: 0.08, case: 0.08, cooler: 0.08, monitor: 0.08, keyboard: 0.1, mouse: 0.1, headset: 0.1, microphone: 0.1, webcam: 0.1, speakers: 0.1, gamepad: 0.1 };

export const CYCLE_DAYS: Record<Strategy, number> = {
  premium: 420,
  budget: 480,
  performance: 380,
  efficiency: 450,
  enterprise: 540,
  research: 330,
  gamer: 400,
  aggressive: 360,
};

const TIER_SEGMENT: Record<CategoryId, Record<Tier, string>> = {
  cpu: { budget: 'cpu-budget', mainstream: 'cpu-mainstream', enthusiast: 'cpu-enthusiast', pro: 'cpu-server' },
  gpu: { budget: 'gpu-budget', mainstream: 'gpu-mainstream', enthusiast: 'gpu-enthusiast', pro: 'gpu-pro' },
  desktop: { budget: 'pc-budget', mainstream: 'pc-office', enthusiast: 'pc-gaming', pro: 'pc-workstation' },
  laptop: { budget: 'laptop-budget', mainstream: 'laptop-ultrabook', enthusiast: 'laptop-gaming', pro: 'laptop-workstation' },
  server: { budget: 'server-small', mainstream: 'server-enterprise', enthusiast: 'server-enterprise', pro: 'server-ai' },
  motherboard: { budget: 'mb-budget', mainstream: 'mb-mainstream', enthusiast: 'mb-enthusiast', pro: 'mb-enthusiast' },
  ram: { budget: 'ram-budget', mainstream: 'ram-mainstream', enthusiast: 'ram-enthusiast', pro: 'ram-enthusiast' },
  storage: { budget: 'storage-bulk', mainstream: 'storage-mainstream', enthusiast: 'storage-performance', pro: 'storage-performance' },
  psu: { budget: 'psu-budget', mainstream: 'psu-mainstream', enthusiast: 'psu-enthusiast', pro: 'psu-enthusiast' },
  case: { budget: 'case-budget', mainstream: 'case-mainstream', enthusiast: 'case-enthusiast', pro: 'case-enthusiast' },
  cooler: { budget: 'cooler-budget', mainstream: 'cooler-mainstream', enthusiast: 'cooler-enthusiast', pro: 'cooler-enthusiast' },
  monitor: { budget: 'monitor-office', mainstream: 'monitor-office', enthusiast: 'monitor-gaming', pro: 'monitor-pro' },
  keyboard: { budget: 'keyboard-budget', mainstream: 'keyboard-office', enthusiast: 'keyboard-gaming', pro: 'keyboard-gaming' },
  mouse: { budget: 'mouse-budget', mainstream: 'mouse-office', enthusiast: 'mouse-gaming', pro: 'mouse-gaming' },
  headset: { budget: 'headset-budget', mainstream: 'headset-gaming', enthusiast: 'headset-premium', pro: 'headset-premium' },
  microphone: { budget: 'mic-budget', mainstream: 'mic-streamer', enthusiast: 'mic-studio', pro: 'mic-studio' },
  webcam: { budget: 'webcam-budget', mainstream: 'webcam-office', enthusiast: 'webcam-streamer', pro: 'webcam-streamer' },
  speakers: { budget: 'speakers-budget', mainstream: 'speakers-mainstream', enthusiast: 'speakers-premium', pro: 'speakers-premium' },
  gamepad: { budget: 'gamepad-budget', mainstream: 'gamepad-mainstream', enthusiast: 'gamepad-pro', pro: 'gamepad-pro' },
};

/** Parts and peripherals: sold as standalone products in three retail segments. */
const isComponentLike = (c: CategoryId): boolean => isPartCategory(c) || isPeripheralCategory(c);

export function tiersFor(c: Company): Tier[] {
  const ai = c.ai;
  if (!ai) return [];
  const base = STRATEGY_TIERS[ai.strategy];
  // Part specialists cover the three DIY segments (their "pro" tier maps to the enthusiast segment).
  if (ai.focus.every(isComponentLike)) return c.awareness > 0.5 ? ['budget', 'mainstream', 'enthusiast'] : base.filter((t) => t !== 'pro').concat(base.includes('pro') ? ['enthusiast'] : []).filter((t, i, a) => a.indexOf(t) === i);
  return c.awareness > 0.75 ? ['budget', 'mainstream', 'enthusiast', 'pro'] : base;
}

export function createCompetitor(def: CompetitorDef, startYear: number, priceIndex: number): Company {
  const age = Math.max(0, startYear - def.foundedYear);
  const maturity = clamp(age / 20, 0.15, 1);
  return {
    id: def.id,
    name: def.name,
    shortName: def.shortName,
    slogan: '',
    color: def.color,
    country: def.country,
    city: def.city,
    foundedYear: def.foundedYear,
    isPlayer: false,
    specialization: def.parts ? 'general' : def.focus[0] === 'cpu' ? 'cpu' : def.focus[0] === 'gpu' ? 'gpu' : 'pc',
    cash: def.size * maturity * 400_000_000 * priceIndex,
    reputation: round(45 + def.size * 30 * maturity, 1),
    awareness: round(clamp(0.15 + def.size * 0.75 * maturity, 0.05, 0.92), 3),
    fans: Math.round(def.size * maturity * 2_000_000),
    bankrupt: false,
    negativeCashMonths: 0,
    ai: {
      strategy: def.strategy,
      focus: [...def.focus],
      techLag: def.techLag,
      cycleDays: CYCLE_DAYS[def.strategy],
      lastRelease: {},
      aggressiveness: def.strategy === 'aggressive' ? 0.9 : def.strategy === 'budget' ? 0.7 : 0.45,
    },
  };
}

// ---------------------------------------------------------------- design

function pickComponent(candidates: Product[], bench: string, exponent: number, maxPrice: number): Product | null {
  let best: Product | null = null;
  let bestV = -Infinity;
  for (const p of candidates) {
    const s = p.stats.bench[bench] ?? 0;
    if (s <= 0 || p.price > maxPrice) continue;
    const v = exponent * Math.log(s) - Math.log(p.price);
    if (v > bestV) {
      bestV = v;
      best = p;
    }
  }
  return best;
}

function designPcFor(state: GameState, c: Company, tier: Tier): PcSpec | null {
  const caps = capsOf(state, c.id);
  const year = currentYear(state);
  const pi = state.economy.priceIndex;
  // Rivals buy from everyone, the player included, as long as the player has stock to ship.
  const onSale = state.products.filter((p) => p.status === 'onSale' && p.companyId !== c.id && (p.infiniteStock || p.inventory > 0));
  const cpus = onSale.filter((p) => p.spec.kind === 'cpu' && p.spec.target === 'desktop');
  const gpus = onSale.filter((p) => p.spec.kind === 'gpu');
  const exp = { budget: 1, mainstream: 1.2, enthusiast: 2, pro: 2.5 }[tier];
  const budgetShare = { budget: 0.22, mainstream: 0.25, enthusiast: 0.3, pro: 0.3 }[tier];
  const segDef = SEGMENTS.find((s) => s.id === TIER_SEGMENT.desktop[tier]);
  const segRef = segDef ? segmentRefPrice(state, segDef) : 700 * pi;
  const cpu = pickComponent(cpus, tier === 'pro' ? 'forgeMT' : tier === 'enthusiast' ? 'arena' : 'forgeST', exp, segRef * budgetShare * 1.6);
  if (!cpu || cpu.spec.kind !== 'cpu') return null;
  const wantGpu = tier === 'enthusiast' || tier === 'pro' || !cpu.spec.igpu;
  const gpu = wantGpu ? pickComponent(gpus, tier === 'pro' ? 'prismGpu' : 'vista1080', exp, segRef * (tier === 'budget' ? 0.15 : 0.4)) : null;
  const mem = memById(cpu.spec.memType);
  const ramWant = recommendedRamGB(year) * { budget: 0.5, mainstream: 1, enthusiast: 2, pro: 4 }[tier];
  const ramGB = mem.sizes.reduce((b, s) => (Math.abs(Math.log(s / ramWant)) < Math.abs(Math.log(b / ramWant)) ? s : b), mem.sizes[0] as number);
  const storageType = tier === 'budget' ? (caps.storage.includes('sata_ssd') ? 'sata_ssd' : 'hdd') : (caps.storage.includes('nvme') ? 'nvme' : caps.storage.includes('sata_ssd') ? 'sata_ssd' : 'hdd');
  const maxGB = storageMaxGB(storageById(storageType), year);
  const storWant = maxGB * { budget: 0.12, mainstream: 0.2, enthusiast: 0.35, pro: 0.5 }[tier];
  const storageGB = STORAGE_SIZES.filter((s) => s <= maxGB).reduce((b, s) => (Math.abs(Math.log(s / storWant)) < Math.abs(Math.log(b / storWant)) ? s : b), STORAGE_SIZES[0] as number);
  const spec: PcSpec = {
    kind: 'desktop',
    formFactor: tier === 'enthusiast' || tier === 'pro' ? 'full' : 'mid',
    cpu: componentRef(cpu, false, year),
    gpu: gpu ? componentRef(gpu, false, year) : null,
    ramGB,
    ramType: mem.id,
    storageType,
    storageGB,
    psuW: 0,
    psuTier: tier === 'budget' ? 'basic' : caps.features.has('psu-gold') ? 'gold' : caps.features.has('psu-bronze') ? 'bronze' : 'basic',
    cooler: 'stock',
    os: true,
  };
  const cpuW = cpu.stats.powerW;
  spec.cooler = cpuW > 200 && caps.features.has('cooler-aio') ? 'aio' : cpuW > 95 && caps.features.has('cooler-tower') ? 'tower' : 'stock';
  spec.psuW = Math.max(150, Math.ceil((systemDraw(spec) * 1.4) / 50) * 50);
  return fitParts(state, spec, onSale, tier, segRef, caps, year);
}

const PART_BENCH: Record<PartCategory, string> = {
  motherboard: 'boardFeatures', ram: 'ramSpeed', storage: 'storMix', psu: 'psuScore', case: 'caseCooling', cooler: 'coolCapacity',
};
const PART_BUDGET: Record<PartCategory, number> = { motherboard: 0.14, ram: 0.12, storage: 0.12, psu: 0.09, case: 0.08, cooler: 0.07 };

/**
 * Rival system builders fit real part products (from part makers or the player) where one fits the
 * design; any slot without a suitable product keeps a generic part. A combination that fails the
 * compatibility check falls back to generic parts entirely.
 */
function fitParts(state: GameState, base: PcSpec, onSale: Product[], tier: Tier, segRef: number, caps: ReturnType<typeof capsOf>, year: number): PcSpec {
  const exp = { budget: 0.6, mainstream: 1, enthusiast: 1.6, pro: 2 }[tier];
  const cpuMem = base.cpu?.memType;
  const cpuW = base.cpu?.powerW ?? 0;
  const attrs = new Map<string, Record<string, number | string>>();
  const a = (p: Product) => {
    let v = attrs.get(p.id);
    if (!v) attrs.set(p.id, (v = partAttrs(p.spec as Parameters<typeof partAttrs>[0], year)));
    return v;
  };
  const choose = (cat: PartCategory, ok: (x: Record<string, number | string>) => boolean): Product | null =>
    pickComponent(onSale.filter((p) => p.category === cat && ok(a(p))), PART_BENCH[cat], exp, segRef * PART_BUDGET[cat] * 1.6);

  const parts: NonNullable<PcSpec['parts']> = {};
  const ref = (p: Product): ComponentRef => componentRef(p, false, year);
  const cs = choose('case', (x) => x.size === base.formFactor);
  if (cs) parts.case = ref(cs);
  const fits = CASE_FITS[base.formFactor];
  const board = choose('motherboard', (x) => x.memType === cpuMem && fits.includes(x.formFactor as never) && Number(x.vrmW) >= cpuW);
  if (board) parts.motherboard = ref(board);
  const ramWant = base.ramGB;
  const slots = board ? Number(a(board).memSlots) : 8;
  const ram = choose('ram', (x) => x.memType === cpuMem && Number(x.modules) <= slots && Number(x.totalGB) >= ramWant / 2 && Number(x.totalGB) <= ramWant * 2);
  if (ram) parts.ram = ref(ram);
  const m2 = board ? Number(a(board).m2Slots) > 0 : true;
  const storage = choose('storage', (x) => (x.type === base.storageType || (x.type === 'nvme' ? m2 : true)) && (x.type !== 'nvme' || m2));
  if (storage) parts.storage = ref(storage);
  const radMax = cs ? Number(a(cs).radiatorMm) : 360;
  const cooler = cpuW > 0 ? choose('cooler', (x) => Number(x.capacity) >= cpuW * 1.1 && Number(x.radiatorMm) <= radMax) : null;
  if (cooler) parts.cooler = ref(cooler);
  const draw = systemDraw(syncPcParts({ ...base, parts }));
  const psu = choose('psu', (x) => Number(x.watts) >= draw * 1.3 && Number(x.watts) <= draw * 3 && x.formFactor === 'atx');
  if (psu) parts.psu = ref(psu);
  if (!Object.keys(parts).length) return base;
  const fitted = syncPcParts({ ...base, parts });
  if (validatePc(fitted, caps, year).some((i) => i.level === 'error')) return base;
  return fitted;
}

/** Lowest price a rival accepts: part makers must also cover their overhead. */
function priceFloor(p: Product): number {
  return p.stats.unitCost * (isComponentLike(p.category) ? 1.12 + OPEX_SHARE[p.category] : 1.08);
}

function priceFor(state: GameState, c: Company, p: Product, tier: Tier): number {
  const ai = c.ai;
  if (!ai) return p.stats.unitCost * 1.5;
  const seg = SEGMENTS.find((s) => s.id === TIER_SEGMENT[p.category][tier]);
  const ref = seg ? segmentRefPrice(state, seg) : 100 * state.economy.priceIndex;
  const raw = p.stats.unitCost * MARGIN[ai.strategy] * CATEGORY_MARGIN[p.category];
  const anchored = (raw * 0.6 + ref * 0.4) * (1 + (ai.priceBias ?? 0));
  return round(Math.max(priceFloor(p), clamp(anchored, ref * 0.35, ref * 3)), 2);
}

/** A company's product lines: CPU makers also run a mobile line that sells only inside laptops. */
type Line = 'main' | 'mobile';
const lineOf = (p: Product): Line => (p.spec.kind === 'cpu' && p.spec.target === 'laptop' ? 'mobile' : 'main');
const LAPTOP_ERA = 1988;

export function releaseProduct(state: GameState, c: Company, cat: CategoryId, tier: Tier, line: Line = 'main'): Product | null {
  const ai = c.ai;
  if (!ai) return null;
  const caps = capsOf(state, c.id);
  if (!caps.categories.has(cat)) return null;
  const ctx = designContext(state, c.id);
  const spec =
    cat === 'cpu' ? designCpu(caps, tier, ai.strategy, ctx, line === 'mobile')
    : cat === 'gpu' ? designGpu(caps, tier, ai.strategy, ctx)
    : cat === 'desktop' ? designPcFor(state, c, tier)
    : cat === 'laptop' ? designLaptop(state, c.id, tier)
    : cat === 'server' ? designServer(state, c.id, tier)
    : isPeripheralCategory(cat) ? designPeripheral(cat, caps, tier, ctx)
    : designPart(cat, caps, tier, ctx);
  if (!spec) return null;
  const gen = Math.max(1, currentYear(state) - 1975);
  const word = SERIES_WORDS[cat][(c.name.length + TIER_DIGIT[tier]) % SERIES_WORDS[cat].length] as string;
  const name = `${c.shortName} ${word} ${TIER_DIGIT[tier]}${String(gen % 100).padStart(2, '0')}0${line === 'mobile' ? 'M' : ''}`;
  const product = makeProduct(state, c.id, spec, name, word);
  if (typeof product === 'string') return null;
  product.tier = tier;
  product.warrantyMonths = aiWarranty(c.ai?.strategy);
  product.status = 'ready';
  // Mobile processors are sold to laptop makers only: a plain cost-plus list price.
  product.price = line === 'mobile' ? round(product.stats.unitCost * MARGIN[ai.strategy], 2) : priceFor(state, c, product, tier);
  product.marketingPerMonth = Math.round(product.price * 500 * (ai.strategy === 'premium' || ai.strategy === 'gamer' ? 1.5 : 1));
  state.products.push(product);
  launchProduct(state, product.id);
  c.cash -= product.stats.devCost;
  ai.lastRelease[cat] = state.day;
  return product;
}

// ---------------------------------------------------------------- monthly decisions

/** Every (category, tier, line) a company keeps on the market. */
function productLines(c: Company, year: number): Array<[CategoryId, Tier, Line]> {
  const out: Array<[CategoryId, Tier, Line]> = [];
  const tiers = tiersFor(c);
  for (const cat of c.ai?.focus ?? []) {
    for (const tier of tiers) {
      out.push([cat, tier, 'main']);
      if (cat === 'cpu' && tier !== 'pro' && year >= LAPTOP_ERA) out.push([cat, tier, 'mobile']);
    }
  }
  return out;
}

export function monthlyCompetitors(state: GameState): void {
  const year = currentYear(state);
  const views = analyzeMarket(state);
  for (const c of state.companies) {
    const ai = c.ai;
    if (!ai || c.bankrupt || c.foundedYear > year) continue;
    const mine = state.products.filter((p) => p.companyId === c.id && p.status === 'onSale');

    // 1) Refresh product lines that are old or missing.
    for (const [cat, tier, line] of productLines(c, year)) {
      {
        const current = mine.filter((p) => p.category === cat && p.tier === tier && lineOf(p) === line);
        const newest = current.reduce<Product | null>((b, p) => (!b || (p.launchedDay ?? 0) > (b.launchedDay ?? 0) ? p : b), null);
        const age = newest ? state.day - (newest.launchedDay ?? 0) : Infinity;
        const due = age > ai.cycleDays * range(state.rng, 0.9, 1.15);
        if (!due || c.cash < -50_000_000 * state.economy.priceIndex) continue;
        const released = releaseProduct(state, c, cat, tier, line);
        if (released) for (const old of current) discontinue(state, old.id);
      }
    }

    // 2) Pricing: react to sales and to stronger/cheaper rivals (including the player).
    for (const p of mine) {
      if (!p.tier || lineOf(p) === 'mobile') continue;
      const seg = views.find((v) => v.segment.id === TIER_SEGMENT[p.category][p.tier as Tier]);
      if (!seg) continue;
      const row = seg.products.find((r) => r.product.id === p.id);
      const leader = seg.products.reduce((b, r) => (r.share > b.share ? r : b), { share: 0, utility: -Infinity, product: p });
      const floor = isComponentLike(p.category) ? priceFloor(p) : p.stats.unitCost * 1.05;
      const ageYears = (state.day - (p.launchedDay ?? state.day)) / 360;
      let price = p.price * (1 - 0.006 * Math.min(3, ageYears)); // natural price erosion
      if (row && leader.product.id !== p.id && leader.utility > row.utility + 0.3) {
        price *= 1 - 0.03 * ai.aggressiveness;
      } else if (row && row.share > 0.25) {
        price *= 1.01;
      }
      const playerThreat = seg.products.some((r) => r.product.companyId === state.playerId && row && r.utility > row.utility && r.share > 0.03);
      if (playerThreat) price *= 1 - 0.02 * ai.aggressiveness;
      p.price = round(Math.max(floor, price), 2);
    }

    // 3) Expenses, R&D and solvency.
    const revenue = mine.reduce((s, p) => s + p.monthUnits * p.price + (p.oemMonthRevenue ?? 0), 0);
    const def = COMPETITORS.find((d) => d.id === c.id);
    const size = def?.size ?? 0.4;
    const fixed = size * 3_000_000 * state.economy.priceIndex;
    const rd = revenue * (ai.strategy === 'research' ? 0.14 : 0.08);
    const opexShare = mine.reduce((s, p) => s + (p.monthUnits * p.price + (p.oemMonthRevenue ?? 0)) * OPEX_SHARE[p.category], 0);
    const marketing = mine.reduce((s, p) => s + p.marketingPerMonth, 0);
    c.cash -= fixed + rd + marketing + opexShare;
    if (c.cash < -size * 50_000_000 * state.economy.priceIndex) {
      c.negativeCashMonths += 1;
      if (c.negativeCashMonths >= 6) bankrupt(state, c);
    } else {
      c.negativeCashMonths = 0;
    }
  }
  spawnEntrants(state);
}

function bankrupt(state: GameState, c: Company): void {
  c.bankrupt = true;
  for (const p of state.products) if (p.companyId === c.id && p.status === 'onSale') discontinue(state, p.id);
  pushNews(state, { kind: 'competitor', severity: 'warn', key: 'news.competitor.bankrupt', params: { name: c.name }, player: false });
}

/** New companies that were founded after the start year enter the market on their founding year. */
function spawnEntrants(state: GameState): void {
  const year = currentYear(state);
  for (const def of COMPETITORS) {
    if (def.foundedYear !== year || state.companies.some((c) => c.id === def.id)) continue;
    const active = state.companies.filter((c) => !c.isPlayer && !c.bankrupt).length;
    if (active >= state.settings.competitorCount + 3) continue;
    if (!chance(state.rng, 0.15)) continue;
    const c = createCompetitor(def, def.foundedYear - 3, state.economy.priceIndex);
    state.companies.push(c);
    pushNews(state, { kind: 'competitor', severity: 'info', key: 'news.competitor.entered', params: { name: c.name }, player: false });
  }
}

/** World setup: give every rival an initial, staggered product line-up. */
export function seedCompetitorProducts(state: GameState): void {
  // Systems are built from components that already exist, so desktops, laptops and servers go last.
  const year = currentYear(state);
  const systems: CategoryId[] = ['desktop', 'laptop', 'server'];
  for (const pass of [false, true]) {
    for (const c of state.companies) {
      const ai = c.ai;
      if (!ai) continue;
      for (const [cat, tier, line] of productLines(c, year)) {
        if (systems.includes(cat) !== pass) continue;
        const p = releaseProduct(state, c, cat, tier, line);
        if (!p) continue;
        const age = int(state.rng, 0, Math.floor(ai.cycleDays * 0.8));
        p.launchedDay = -age;
        p.createdDay = -age - p.stats.devDays;
        ai.lastRelease[cat] = -age;
      }
    }
  }
  state.news = [];
}

export const pickSeriesWord = (state: GameState, cat: CategoryId): string => pick(state.rng, SERIES_WORDS[cat]);
