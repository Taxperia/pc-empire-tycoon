import type { RngState } from './rng';

/** Product categories implemented in the engine. New categories plug in through the registry in systems/products. */
export type CategoryId =
  | 'cpu' | 'gpu' | 'desktop' | 'laptop' | 'server' | 'motherboard' | 'ram' | 'storage' | 'psu' | 'case' | 'cooler'
  | 'monitor' | 'keyboard' | 'mouse' | 'headset' | 'microphone' | 'webcam' | 'speakers' | 'gamepad';
export const CATEGORY_IDS: readonly CategoryId[] = [
  'cpu', 'gpu', 'desktop', 'laptop', 'server', 'motherboard', 'ram', 'storage', 'psu', 'case', 'cooler',
  'monitor', 'keyboard', 'mouse', 'headset', 'microphone', 'webcam', 'speakers', 'gamepad',
];
/** Peripherals (phase 5): stand-alone products sold to end users. */
export type PeripheralCategory = 'monitor' | 'keyboard' | 'mouse' | 'headset' | 'microphone' | 'webcam' | 'speakers' | 'gamepad';
export const PERIPHERAL_CATEGORIES: readonly PeripheralCategory[] = ['monitor', 'keyboard', 'mouse', 'headset', 'microphone', 'webcam', 'speakers', 'gamepad'];
/** Complete systems assembled from component products (phase 4 adds laptops and servers). */
export type SystemCategory = 'desktop' | 'laptop' | 'server';
export const SYSTEM_CATEGORIES: readonly SystemCategory[] = ['desktop', 'laptop', 'server'];
/** Stand-alone PC parts (phase 3). They sell to the DIY market and can be fitted into systems. */
export type PartCategory = 'motherboard' | 'ram' | 'storage' | 'psu' | 'case' | 'cooler';
export const PART_CATEGORIES: readonly PartCategory[] = ['motherboard', 'ram', 'storage', 'psu', 'case', 'cooler'];

export type GameMode = 'career' | 'sandbox';
export type HistoryMode = 'historical' | 'alternative';
export type Difficulty = 'easy' | 'normal' | 'hard' | 'expert';
export type Realism = 'relaxed' | 'standard' | 'realistic';
export type Specialization =
  | 'cpu'
  | 'gpu'
  | 'pc'
  | 'semiconductor'
  | 'general';

export type Strategy =
  | 'premium'
  | 'budget'
  | 'performance'
  | 'efficiency'
  | 'enterprise'
  | 'research'
  | 'gamer'
  | 'aggressive';

export interface GameSettings {
  mode: GameMode;
  history: HistoryMode;
  difficulty: Difficulty;
  economicRealism: Realism;
  competitorCount: number;
  seed: number;
  startYear: number;
  sandbox: { instantResearch: boolean; noBankruptcy: boolean };
}

export interface FounderSkills {
  engineering: number; // 1..10
  programming: number;
  design: number;
  finance: number;
  marketing: number;
  leadership: number;
  charisma: number;
}

export interface Founder {
  firstName: string;
  lastName: string;
  age: number;
  education: 'highschool' | 'bachelor' | 'master' | 'phd';
  skills: FounderSkills;
  riskTaking: number; // 1..10
}

export interface CompanyAi {
  strategy: Strategy;
  focus: CategoryId[];
  /** Years behind the historical technology frontier this company designs with. */
  techLag: number;
  /** Days between product generations. */
  cycleDays: number;
  lastRelease: Partial<Record<CategoryId, number>>;
  aggressiveness: number; // 0..1, how strongly it reacts to rivals' prices
  /** Price policy set by a parent company (phase 7): −0.2..+0.2 on the list price. */
  priceBias?: number;
}

export interface Company {
  id: string;
  name: string;
  shortName: string;
  slogan: string;
  color: string;
  country: string;
  city: string;
  foundedYear: number;
  isPlayer: boolean;
  specialization: Specialization;
  cash: number;
  /** 0..100: perceived quality and trust. Drives purchase utility. */
  reputation: number;
  /** 0..1: share of buyers who know the brand at all. */
  awareness: number;
  fans: number;
  bankrupt: boolean;
  negativeCashMonths: number;
  ai?: CompanyAi;
  /** Monthly failure rate of units in warranty (phase 6); hurts reputation. */
  failRate?: number;
  /** Phase 7: controlling parent company (a subsidiary keeps its own brand and AI). */
  parentId?: string;
  /** Phase 7: merged into its parent; the brand no longer exists on its own. */
  merged?: boolean;
}

export type Department = 'research' | 'engineering' | 'marketing' | 'operations';
export const DEPARTMENTS: readonly Department[] = ['research', 'engineering', 'marketing', 'operations'];

export interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  age: number;
  department: Department;
  skill: number; // 1..100
  experience: number; // years
  salary: number; // per year, nominal
  morale: number; // 0..100
  hiredDay: number;
}

export interface Candidate extends Omit<Employee, 'hiredDay' | 'morale'> {
  expiresDay: number;
}

export interface ResearchProject {
  techId: string;
  progress: number; // RP accumulated
  required: number; // RP needed
}

// ---------------------------------------------------------------- product specs

export interface CpuSpec {
  kind: 'cpu';
  target: 'desktop' | 'laptop' | 'server';
  arch: string; // isa id
  uarchGen: number;
  nodeNm: number;
  cores: number;
  smt: boolean;
  baseGHz: number;
  boostGHz: number;
  l2KBPerCore: number;
  l3MB: number;
  memType: string;
  memChannels: number;
  tdpW: number;
  igpu: boolean;
  chiplet: boolean;
  cache3d: boolean;
  npu: boolean;
}

export interface GpuSpec {
  kind: 'gpu';
  target: 'consumer' | 'professional';
  uarchGen: number;
  nodeNm: number;
  shaders: number;
  baseMHz: number;
  boostMHz: number;
  memType: string;
  vramGB: number;
  busWidth: number;
  rtCores: boolean;
  aiCores: boolean;
  cooler: 'passive' | 'blower' | 'axial' | 'vapor';
  fans: number;
  tbpW: number;
}

/** Frozen copy of a component at the time a system was designed (an OEM purchase contract). */
export interface ComponentRef {
  productId: string;
  companyId: string;
  name: string;
  unitCost: number;
  memType?: string;
  igpu?: boolean;
  /** Processor/graphics target market (desktop, laptop, server; consumer, professional). */
  target?: string;
  powerW: number;
  bench: Record<string, number>;
  /** Part attributes a system needs for compatibility and performance (see systems/parts). */
  attrs?: Record<string, number | string>;
}

export interface MotherboardSpec {
  kind: 'motherboard';
  memType: string;
  formFactor: 'itx' | 'matx' | 'atx' | 'eatx';
  chipset: 'basic' | 'mainstream' | 'performance' | 'workstation';
  vrmPhases: number;
  memSlots: number;
  pcieGen: number; // 0 = legacy expansion bus
  m2Slots: number;
  usbPorts: number;
  wifi: boolean;
  lan: '1g' | '2.5g' | '10g';
  overclock: boolean;
  rgb: boolean;
}

export interface RamSpec {
  kind: 'ram';
  memType: string;
  moduleGB: number;
  modules: number;
  speedBin: number; // 0 = standard speed, 1..3 faster bins
  timing: 'relaxed' | 'standard' | 'tight';
  heatsink: boolean;
  ecc: boolean;
  rgb: boolean;
}

export interface StorageSpec {
  kind: 'storage';
  type: string; // storage id: hdd | sata_ssd | nvme
  capacityGB: number;
  rpm: number; // HDD only
  cacheMB: number; // HDD only
  nand: 'slc' | 'mlc' | 'tlc' | 'qlc'; // SSD only
  dram: boolean; // SSD only
  channels: number; // SSD only
  pcieGen: number; // NVMe only
}

export interface PsuSpec {
  kind: 'psu';
  watts: number;
  tier: 'basic' | 'bronze' | 'gold' | 'platinum' | 'titanium';
  modular: 'none' | 'semi' | 'full';
  fanMm: number;
  formFactor: 'atx' | 'sfx';
  protections: boolean;
}

export interface CaseSpec {
  kind: 'case';
  size: 'mini' | 'mid' | 'full';
  material: 'steel' | 'aluminum' | 'glass';
  airflow: 'closed' | 'vented' | 'mesh';
  fans: number;
  radiatorMm: number;
  dustFilters: boolean;
  toolless: boolean;
  rgb: boolean;
}

export interface CoolerSpec {
  kind: 'cooler';
  type: 'lowProfile' | 'tower' | 'dualTower' | 'aio';
  heatpipes: number; // air coolers
  radiatorMm: number; // AIO
  fanMm: number;
  fans: number;
  copperBase: boolean;
  rgb: boolean;
}

export type PartSpec = MotherboardSpec | RamSpec | StorageSpec | PsuSpec | CaseSpec | CoolerSpec;

export interface PcSpec {
  kind: 'desktop';
  formFactor: 'mini' | 'mid' | 'full';
  cpu: ComponentRef | null;
  gpu: ComponentRef | null;
  ramGB: number;
  ramType: string;
  storageType: string;
  storageGB: number;
  psuW: number;
  psuTier: 'basic' | 'bronze' | 'gold' | 'platinum' | 'titanium';
  cooler: 'stock' | 'tower' | 'aio';
  os: boolean;
  /** Real part products fitted into the system. A missing slot uses a generic part. */
  parts?: Partial<Record<PartCategory, ComponentRef>>;
}

export interface LaptopSpec {
  kind: 'laptop';
  cpu: ComponentRef | null;
  gpu: ComponentRef | null;
  screenIn: number;
  panel: 'tn' | 'ips' | 'oled';
  resolution: 'vga' | 'xga' | 'hd' | 'fhd' | 'qhd' | 'uhd';
  refreshHz: number;
  material: 'plastic' | 'aluminum' | 'magnesium';
  fans: number;
  heatpipes: number;
  batteryWh: number;
  /** Power limit given to the discrete GPU (W). */
  tgpW: number;
  ramType: string;
  ramGB: number;
  solderedRam: boolean;
  storageType: string;
  storageGB: number;
  ssdSlots: number;
  keyboard: 'basic' | 'backlit' | 'rgb';
  webcam: 'none' | 'vga' | 'hd' | 'fhd';
  fingerprint: boolean;
  wifi: boolean;
  thunderbolt: boolean;
  usbcCharge: boolean;
  mux: boolean;
  os: boolean;
}

export interface ServerSpec {
  kind: 'server';
  cpu: ComponentRef | null;
  /** Accelerator card fitted `gpus` times (none when gpus = 0). */
  gpu: ComponentRef | null;
  formFactor: 'tower' | '1u' | '2u' | '4u' | 'blade';
  sockets: number;
  ramType: string;
  dimmsPerSocket: number;
  moduleGB: number;
  ecc: boolean;
  drives: number;
  driveType: string;
  driveGB: number;
  raid: boolean;
  gpus: number;
  nic: '1g' | '10g' | '25g' | '100g';
  redundantPsu: boolean;
  bmc: boolean;
  hotSwap: boolean;
}

export type SystemSpec = PcSpec | LaptopSpec | ServerSpec;

type Connection = 'wired' | 'wireless24' | 'bluetooth';

export interface MonitorSpec {
  kind: 'monitor';
  sizeIn: number;
  aspect: '4:3' | '16:9' | '21:9' | '32:9';
  panel: 'crt' | 'tn' | 'va' | 'ips' | 'oled' | 'miniled';
  resolution: 'vga' | 'xga' | 'sxga' | 'fhd' | 'qhd' | 'uhd' | '5k';
  refreshHz: number;
  hdr: boolean;
  adaptiveSync: boolean;
  curved: boolean;
  usbC: boolean;
  speakers: boolean;
  stand: 'basic' | 'tilt' | 'height';
  vesa: boolean;
  kvm: boolean;
}

export interface KeyboardSpec {
  kind: 'keyboard';
  switchType: 'membrane' | 'mechanical' | 'optical' | 'hall';
  switchFeel: 'linear' | 'tactile' | 'clicky';
  layout: 'full' | 'tkl' | '75' | '65' | '60';
  keycaps: 'abs' | 'pbt';
  caseMat: 'plastic' | 'aluminum';
  connection: Connection;
  pollingHz: number;
  hotSwap: boolean;
  rapidTrigger: boolean;
  gasket: boolean;
  macroKeys: boolean;
  mediaKeys: boolean;
  wristRest: boolean;
  rgb: boolean;
}

export interface MouseSpec {
  kind: 'mouse';
  sensor: 'ball' | 'optical' | 'laser';
  dpi: number;
  pollingHz: number;
  buttons: number;
  weightG: number;
  shape: 'ambi' | 'ergo';
  connection: Connection;
  opticalSwitches: boolean;
  ptfeSkates: boolean;
  adjustableWeight: boolean;
  rgb: boolean;
}

export interface HeadsetSpec {
  kind: 'headset';
  driverMm: number;
  connection: 'analog' | 'usb' | 'wireless24' | 'bluetooth';
  mic: 'none' | 'boom' | 'detachable';
  anc: boolean;
  surround: boolean;
  batteryH: number;
  material: 'plastic' | 'aluminum';
  earpads: 'leatherette' | 'velour' | 'memory';
  rgb: boolean;
}

export interface MicrophoneSpec {
  kind: 'microphone';
  capsule: 'dynamic' | 'condenser';
  pattern: 'cardioid' | 'omni' | 'multi';
  sampleKHz: number;
  bitDepth: number;
  connection: 'analog' | 'usb' | 'xlr';
  popFilter: boolean;
  shockMount: boolean;
  stand: 'desk' | 'boom';
  monitorJack: boolean;
}

export interface WebcamSpec {
  kind: 'webcam';
  resolution: 'vga' | 'hd' | 'fhd' | 'qhd' | 'uhd';
  fps: number;
  sensor: 'small' | 'medium' | 'large';
  autofocus: boolean;
  hdr: boolean;
  fovDeg: number;
  mic: 'none' | 'mono' | 'stereo';
  privacyShutter: boolean;
  lowLight: boolean;
}

export interface SpeakersSpec {
  kind: 'speakers';
  channels: '2.0' | '2.1' | '5.1';
  watts: number;
  driverMm: number;
  connection: 'analog' | 'usb' | 'bluetooth';
  material: 'plastic' | 'wood';
  rgb: boolean;
}

export interface GamepadSpec {
  kind: 'gamepad';
  layout: 'classic' | 'offset';
  sticks: 'potentiometer' | 'hall';
  rumble: 'none' | 'basic' | 'hd';
  triggerStops: boolean;
  connection: Connection;
  pollingHz: number;
  backButtons: boolean;
  batteryH: number;
  textured: boolean;
}

export type PeripheralSpec = MonitorSpec | KeyboardSpec | MouseSpec | HeadsetSpec | MicrophoneSpec | WebcamSpec | SpeakersSpec | GamepadSpec;

export type ProductSpec = CpuSpec | GpuSpec | PcSpec | LaptopSpec | ServerSpec | PartSpec | PeripheralSpec;

export interface ProductStats {
  /** Named in-game benchmark scores (original suites; see data/benchmarks). */
  bench: Record<string, number>;
  powerW: number;
  /** 0..100, higher = cooler running. */
  thermal: number;
  /** 0..100 */
  durability: number;
  /** 0..100: build quality, affected by engineering team and QA research. */
  quality: number;
  unitCost: number;
  devCost: number;
  devDays: number;
  /** 0..100 manufacturing difficulty. */
  difficulty: number;
  dieMm2?: number;
  transistorsM?: number;
  yield?: number;
}

export type ProductStatus = 'development' | 'ready' | 'onSale' | 'discontinued';

export interface ProductionOrder {
  units: number;
  daysLeft: number;
  unitCost: number;
  /** Own factory producing this order (absent = contract manufacturer). Factory orders run at the factory's daily capacity. */
  factoryId?: string;
  /** Units already finished and moved to stock (factory orders). */
  done?: number;
  /** Share of units that leave the line with a hidden defect. */
  defectRate?: number;
  /** Factory work (or fab wafers) per unit, fixed when the order was placed. */
  workPerUnit?: number;
}

// ---------------------------------------------------------------- operations (phase 6)

export type QcLevel = 'minimal' | 'standard' | 'strict' | 'sixSigma';
export const QC_LEVELS: readonly QcLevel[] = ['minimal', 'standard', 'strict', 'sixSigma'];
export const WARRANTY_MONTHS = [6, 12, 24, 36, 60] as const;
export type ShippingMode = 'sea' | 'rail' | 'road' | 'air';
export const SHIPPING_MODES: readonly ShippingMode[] = ['sea', 'rail', 'road', 'air'];
export type SupplierTier = 'budget' | 'standard' | 'premium';
export const SUPPLIER_TIERS: readonly SupplierTier[] = ['budget', 'standard', 'premium'];
export type Maintenance = 'low' | 'standard' | 'high';
export const MAINTENANCE_LEVELS: readonly Maintenance[] = ['low', 'standard', 'high'];
export type Material = 'silicon' | 'copper' | 'aluminum' | 'steel' | 'plastic' | 'glass' | 'rareEarth' | 'dram' | 'nand' | 'pcb';
export const MATERIALS: readonly Material[] = ['silicon', 'copper', 'aluminum', 'steel', 'plastic', 'glass', 'rareEarth', 'dram', 'nand', 'pcb'];
export type FactoryType = 'assembly' | 'components' | 'peripherals' | 'fab';
export const FACTORY_TYPES: readonly FactoryType[] = ['assembly', 'components', 'peripherals', 'fab'];

export interface Factory {
  id: string;
  type: FactoryType;
  country: string;
  city: string;
  lines: number;
  /** 1..4: more robots, fewer workers, fewer defects. */
  automation: number;
  shifts: 1 | 2 | 3;
  maintenance: Maintenance;
  /** 0..100: falls without maintenance; low condition causes breakdowns. */
  condition: number;
  /** Days the factory is still stopped after a breakdown. */
  downDays: number;
  builtDay: number;
  /** Construction finishes on this day; no output before it. */
  readyDay: number;
  /** Capital spent (build + upgrades), depreciated monthly into `bookValue`. */
  invested: number;
  bookValue: number;
  /** Fabs only: process node the fab runs (it can also run older, larger nodes). */
  nodeNm?: number;
  /** Fabs only: sell idle wafer capacity to other companies. */
  foundryService?: boolean;
  /** Last month: utilisation 0..1, units out, fixed cost, foundry revenue. */
  last?: { utilization: number; units: number; cost: number; foundry: number; breakdowns: number };
  month?: { work: number; capacity: number; units: number; foundry: number; breakdowns: number };
}

export interface Operations {
  factories: Factory[];
  /** Commodity price indices, 1 = normal. */
  materials: Record<Material, number>;
  /** Freight price multiplier (shipping crises). */
  freight: number;
  supplier: SupplierTier;
  shipping: ShippingMode;
  /** Last month's operations summary for the player. */
  last: { warrantyClaims: number; warrantyCost: number; holdingCost: number; factoryCost: number; foundryRevenue: number; defectsShipped: number };
  month: { warrantyClaims: number; warrantyCost: number; holdingCost: number; factoryCost: number; foundryRevenue: number; defectsShipped: number };
}

export interface ProductIssue {
  day: number;
  /** firmware: fixable with an update; hardware: needs a recall. */
  kind: 'firmware' | 'hardware';
  resolved: boolean;
  /** Day a firmware fix ships (in progress). */
  fixDay?: number;
}

export interface Product {
  id: string;
  companyId: string;
  category: CategoryId;
  name: string;
  series: string;
  /** Market tier the product was designed for (AI uses it to plan refreshes). */
  tier: 'budget' | 'mainstream' | 'enthusiast' | 'pro' | null;
  spec: ProductSpec;
  stats: ProductStats;
  status: ProductStatus;
  createdDay: number;
  devDaysDone: number;
  launchedDay: number | null;
  discontinuedDay: number | null;
  price: number;
  inventory: number;
  /** Weighted average cost of units in stock (for COGS and inventory valuation). */
  avgUnitCost: number;
  orders: ProductionOrder[];
  /** Keep at least this many units in stock/in production (0 = off). */
  autoRestock: number;
  /** Own factory used by auto-restock (absent = contract manufacturer). */
  restockFactoryId?: string;
  marketingPerMonth: number;
  /** 0..10, set at launch by reviewers. */
  reviewScore: number | null;
  buzz: number; // 0..1, decays
  unitsSold: number;
  revenue: number;
  grossProfit: number;
  monthUnits: number;
  lastMonthUnits: number;
  /** Units lost to empty shelves this month (player only). */
  missedUnits: number;
  /** AI products are produced to order; the player's need inventory. */
  infiniteStock: boolean;
  /** Units sold to other companies' PCs as an OEM component (optional: added in v0.3). */
  oemUnitsSold?: number;
  oemRevenue?: number;
  oemMonthUnits?: number;
  oemMonthRevenue?: number;
  oemLastMonthUnits?: number;
  /** Phase 6 (optional, v0.5): quality control level of new production orders. */
  qc?: QcLevel;
  warrantyMonths?: number;
  /** Defect share of units in stock (player) or of production (AI). */
  defectRate?: number;
  /** Defective units in customers' hands that have not failed yet. */
  pendingDefects?: number;
  /** Units still under warranty (exponential approximation). */
  warrantyBase?: number;
  /** Warranty claims this month / last month. */
  claimsMonth?: number;
  claimsLast?: number;
  /** Monthly failure rate customers saw last month (claims / units in warranty). */
  failRate?: number;
  warrantyCost?: number;
  issue?: ProductIssue;
  recalls?: number;
}

// ---------------------------------------------------------------- economy & finance

export type EconomyPhase = 'expansion' | 'slowdown' | 'recession' | 'recovery';

export interface Economy {
  /** Price level, 1.0 = year 2000. */
  priceIndex: number;
  inflation: number; // annual rate
  interestRate: number; // annual central rate
  growth: number; // annual GDP growth
  phase: EconomyPhase;
  phaseMonths: number;
  /** Multiplier on all hardware demand. */
  demand: number;
  /** Multiplier on component material costs (shortages push it up). */
  materialCost: number;
}

export const LEDGER_KEYS = [
  'sales',
  'cogs',
  'research',
  'development',
  'salaries',
  'rent',
  'marketing',
  'interest',
  'tax',
  'manufacturing',
  'warranty',
  'logistics',
  'depreciation',
  'other',
  'investment',
] as const;
export type LedgerKey = (typeof LEDGER_KEYS)[number];
export type Ledger = Record<LedgerKey, number>;

export interface MonthlyReport {
  year: number;
  month: number;
  ledger: Ledger;
  revenue: number;
  grossProfit: number;
  operatingProfit: number;
  netProfit: number;
  cash: number;
  inventoryValue: number;
  debt: number;
  companyValue: number;
  unitsSold: number;
  marketShare: Partial<Record<CategoryId, number>>;
  reputation: number;
}

export interface Loan {
  id: string;
  bankId: string;
  principal: number;
  balance: number;
  annualRate: number;
  monthsLeft: number;
  payment: number;
  takenDay: number;
}

export interface NewsItem {
  id: string;
  day: number;
  kind: 'economy' | 'competitor' | 'product' | 'research' | 'company' | 'finance' | 'world';
  severity: 'info' | 'good' | 'warn' | 'bad';
  key: string;
  params: Record<string, string | number>;
  player: boolean;
}

export interface MarketSnapshot {
  /** Units sold last month per company per category. */
  units: Record<string, Partial<Record<CategoryId, number>>>;
  /** Running totals for the current month. */
  current: Record<string, Partial<Record<CategoryId, number>>>;
  totalUnits: Partial<Record<CategoryId, number>>;
}

export interface GameState {
  version: number;
  settings: GameSettings;
  day: number;
  rng: RngState;
  nextId: number;
  playerId: string;
  founder: Founder;
  companies: Company[];
  products: Product[];
  employees: Employee[];
  candidates: Candidate[];
  officeLevel: number;
  researched: string[];
  research: ResearchProject[];
  researchPoints: number; // banked RP for display/overflow
  economy: Economy;
  ledger: Ledger; // current month, player
  reports: MonthlyReport[];
  loans: Loan[];
  taxLossCarry: number;
  news: NewsItem[];
  market: MarketSnapshot;
  gameOver: null | { reason: 'bankrupt'; day: number };
  stats: { totalRevenue: number; peakValue: number };
  /** Phase 6: factories, supply chain and after-sales (save version 5). */
  operations: Operations;
  /** Phase 7: stock market, holdings and acquisitions (save version 6). */
  capital: Capital;
  /** Phase 7: tenders and corporate contracts (save version 6). */
  deals: Deals;
}

// ---------------------------------------------------------------- phase 7: capital markets and deals

export interface Stock {
  companyId: string;
  shares: number;
  price: number;
  /** Fundamental value per share, recomputed monthly; the daily price drifts towards it. */
  fair: number;
  /** Last 120 daily closes and last 240 monthly closes. */
  daily: number[];
  monthly: number[];
  listed: boolean;
  /** Annual dividend per share (paid quarterly). */
  dividend: number;
  /** Share count set from the first month's accounts. */
  calibrated?: boolean;
}

/** Monthly revenue and profit history of a rival (last 24 months), derived from its cash flow. */
export interface CompanyBooks {
  revenue: number[];
  profit: number[];
  lastCash: number;
  /** Payouts / injections this month, added back so profit is operating profit. */
  adj: number;
}

export interface Holding {
  shares: number;
  /** Total cost basis. */
  cost: number;
}

export interface Subsidiary {
  /** Share of monthly profit sent up to the owners. */
  payout: number;
  acquiredDay: number;
}

export interface DealTalk {
  /** Hidden negotiation factor of the target's board. */
  noise: number;
  /** Hidden liabilities that surface after a takeover unless due diligence found them. */
  liabilities: number;
  cooldownDay?: number;
  /** Premium the board asked for in its counter-offer. */
  counter?: number;
  diligence?: { day: number; low: number; high: number; liabilities: number };
}

export interface OwnShares {
  /** Shares outstanding and the founder's own shares. */
  shares: number;
  founderShares: number;
  listed: boolean;
  ipoDay?: number;
  /** Share of quarterly net profit paid as dividends. */
  payout: number;
  /** Quarterly net profit investors expect. */
  expected: number;
  /** Personal wealth the founder has received as dividends. */
  founderCash: number;
  /** 0..100: shareholder approval at the last annual meeting. */
  approval: number;
  lastSurprise?: number;
}

export interface Capital {
  stocks: Record<string, Stock>;
  books: Record<string, CompanyBooks>;
  holdings: Record<string, Holding>;
  subsidiaries: Record<string, Subsidiary>;
  talks: Record<string, DealTalk>;
  own: OwnShares;
  /** Market index (cap weighted, 1000 at the start). */
  index: number;
  indexDaily: number[];
  indexMonthly: number[];
  /** Investor mood, mean-reverting around 0. */
  sentiment: number;
}

export type TenderKind = 'government' | 'university' | 'school' | 'datacenter' | 'corporate' | 'oemCpu' | 'oemGpu' | 'bulk';
export const TENDER_KINDS: readonly TenderKind[] = ['government', 'university', 'school', 'datacenter', 'corporate', 'oemCpu', 'oemGpu', 'bulk'];

export interface Tender {
  id: string;
  kind: TenderKind;
  category: CategoryId;
  segmentId: string;
  country: string;
  units: number;
  /** Highest unit price the client accepts. */
  maxPrice: number;
  /** Minimum performance relative to the best product on sale (0..1). */
  minPerf: number;
  minQuality: number;
  /** Days to deliver after the award. */
  deliveryDays: number;
  /** Penalty per month late, share of the undelivered value. */
  penalty: number;
  postedDay: number;
  closeDay: number;
  bid?: { productId: string; price: number };
  status: 'open' | 'won' | 'lost';
  winnerId?: string;
  winPrice?: number;
}

export interface Contract {
  id: string;
  tenderId: string;
  kind: TenderKind;
  category: CategoryId;
  country: string;
  productId: string;
  units: number;
  delivered: number;
  price: number;
  startDay: number;
  dueDay: number;
  penalty: number;
  penaltiesPaid: number;
  status: 'active' | 'done' | 'failed' | 'cancelled';
}

export interface Deals {
  tenders: Tender[];
  contracts: Contract[];
  won: number;
  lost: number;
}
