/**
 * Hardware technology tables. Everything the product calculators know about physics and cost
 * comes from here, so balancing or modding never touches engine code. Money is in year-2000 USD
 * and is scaled by the economy's price index at runtime.
 */

export interface NodeDef {
  nm: number;
  year: number;
  /** Million transistors per mm². */
  density: number;
  /** 300 mm-equivalent wafer cost, year-2000 USD. */
  waferCost: number;
  /** Practical CPU clock ceiling in GHz. */
  fmaxGHz: number;
  voltage: number;
  /** Switching power coefficient per million transistors per GHz per V². */
  cap: number;
}

export const NODES: readonly NodeDef[] = [
  { nm: 3000, year: 1979, density: 0.001, waferCost: 300, fmaxGHz: 0.01, voltage: 5, cap: 400 },
  { nm: 1500, year: 1983, density: 0.003, waferCost: 400, fmaxGHz: 0.025, voltage: 5, cap: 60 },
  { nm: 1000, year: 1987, density: 0.012, waferCost: 500, fmaxGHz: 0.04, voltage: 5, cap: 13 },
  { nm: 800, year: 1990, density: 0.025, waferCost: 600, fmaxGHz: 0.075, voltage: 5, cap: 2.8 },
  { nm: 600, year: 1994, density: 0.05, waferCost: 800, fmaxGHz: 0.15, voltage: 3.3, cap: 2.5 },
  { nm: 350, year: 1996, density: 0.1, waferCost: 1000, fmaxGHz: 0.3, voltage: 2.8, cap: 1.75 },
  { nm: 250, year: 1998, density: 0.2, waferCost: 1200, fmaxGHz: 0.6, voltage: 2.2, cap: 1.2 },
  { nm: 180, year: 2000, density: 0.35, waferCost: 1500, fmaxGHz: 1.5, voltage: 1.7, cap: 0.5 },
  { nm: 130, year: 2002, density: 0.7, waferCost: 2000, fmaxGHz: 3.2, voltage: 1.5, cap: 0.34 },
  { nm: 90, year: 2004, density: 1.4, waferCost: 2600, fmaxGHz: 3.8, voltage: 1.4, cap: 0.3 },
  { nm: 65, year: 2006, density: 2.2, waferCost: 3000, fmaxGHz: 3.6, voltage: 1.3, cap: 0.074 },
  { nm: 45, year: 2008, density: 3.5, waferCost: 3500, fmaxGHz: 3.8, voltage: 1.25, cap: 0.055 },
  { nm: 32, year: 2010, density: 6, waferCost: 4000, fmaxGHz: 4.0, voltage: 1.2, cap: 0.026 },
  { nm: 22, year: 2012, density: 10, waferCost: 5000, fmaxGHz: 4.2, voltage: 1.15, cap: 0.02 },
  { nm: 14, year: 2015, density: 20, waferCost: 6500, fmaxGHz: 4.6, voltage: 1.1, cap: 0.0075 },
  { nm: 10, year: 2018, density: 40, waferCost: 8000, fmaxGHz: 5.0, voltage: 1.05, cap: 0.005 },
  { nm: 7, year: 2019, density: 65, waferCost: 9500, fmaxGHz: 5.0, voltage: 1.0, cap: 0.0045 },
  { nm: 5, year: 2021, density: 120, waferCost: 13000, fmaxGHz: 5.7, voltage: 0.95, cap: 0.0025 },
  { nm: 3, year: 2023, density: 180, waferCost: 16000, fmaxGHz: 6.0, voltage: 0.9, cap: 0.0018 },
  { nm: 2, year: 2026, density: 240, waferCost: 20000, fmaxGHz: 6.2, voltage: 0.85, cap: 0.0013 },
  { nm: 1.4, year: 2029, density: 320, waferCost: 24000, fmaxGHz: 6.5, voltage: 0.8, cap: 0.001 },
];

export const nodeByNm = (nm: number): NodeDef => {
  const n = NODES.find((x) => x.nm === nm);
  if (!n) throw new Error(`Unknown process node ${nm}`);
  return n;
};

export interface IsaDef {
  id: string;
  year: number;
  ipc: number;
  power: number;
  /** Software compatibility on desktops: base, growth per year since intro, cap. */
  compat: [number, number, number];
  bits: 16 | 32 | 64;
}

export const ISAS: readonly IsaDef[] = [
  { id: 'x86-16', year: 1978, ipc: 1, power: 1, compat: [1, 0, 1], bits: 16 },
  { id: 'x86-32', year: 1985, ipc: 1.05, power: 1, compat: [0.9, 0.05, 1], bits: 32 },
  { id: 'x86-64', year: 2003, ipc: 1.08, power: 1, compat: [0.9, 0.05, 1], bits: 64 },
  { id: 'arm64', year: 2011, ipc: 1.05, power: 0.78, compat: [0.45, 0.04, 0.92], bits: 64 },
  { id: 'riscv', year: 2017, ipc: 1.0, power: 0.82, compat: [0.3, 0.035, 0.8], bits: 64 },
];

export const isaById = (id: string): IsaDef => ISAS.find((x) => x.id === id) ?? (ISAS[0] as IsaDef);

export function isaCompat(isa: IsaDef, year: number): number {
  const [base, slope, cap] = isa.compat;
  return Math.min(cap, base + slope * Math.max(0, year - isa.year));
}

export interface CpuUarchDef {
  gen: number;
  year: number;
  ipc: number;
  /** Million transistors per core (logic + L1). */
  coreMTr: number;
  power: number;
}

export const CPU_UARCHS: readonly CpuUarchDef[] = [
  { gen: 1, year: 1978, ipc: 0.08, coreMTr: 0.03, power: 1 },
  { gen: 2, year: 1982, ipc: 0.15, coreMTr: 0.13, power: 1 },
  { gen: 3, year: 1985, ipc: 0.25, coreMTr: 0.28, power: 1 },
  { gen: 4, year: 1989, ipc: 0.55, coreMTr: 1.0, power: 1 },
  { gen: 5, year: 1993, ipc: 1.0, coreMTr: 3, power: 1 },
  { gen: 6, year: 1995, ipc: 1.4, coreMTr: 5.5, power: 1 },
  { gen: 7, year: 2000, ipc: 1.3, coreMTr: 25, power: 1.3 },
  { gen: 8, year: 2006, ipc: 2.0, coreMTr: 60, power: 1 },
  { gen: 9, year: 2011, ipc: 2.5, coreMTr: 140, power: 1 },
  { gen: 10, year: 2017, ipc: 3.0, coreMTr: 250, power: 1.05 },
  { gen: 11, year: 2020, ipc: 3.5, coreMTr: 400, power: 1.1 },
  { gen: 12, year: 2023, ipc: 4.0, coreMTr: 600, power: 1.15 },
  { gen: 13, year: 2026, ipc: 4.4, coreMTr: 800, power: 1.2 },
  { gen: 14, year: 2029, ipc: 4.8, coreMTr: 1000, power: 1.25 },
];

export const cpuUarch = (gen: number): CpuUarchDef =>
  CPU_UARCHS.find((u) => u.gen === gen) ?? (CPU_UARCHS[0] as CpuUarchDef);

export interface GpuUarchDef {
  gen: number;
  year: number;
  /** Work per shader per clock. */
  eff: number;
  /** Million transistors per shader unit. */
  shaderMTr: number;
}

export const GPU_UARCHS: readonly GpuUarchDef[] = [
  { gen: 1, year: 1996, eff: 1, shaderMTr: 2 },
  { gen: 2, year: 1999, eff: 1.3, shaderMTr: 3 },
  { gen: 3, year: 2002, eff: 1.6, shaderMTr: 6 },
  { gen: 4, year: 2006, eff: 2.4, shaderMTr: 5 },
  { gen: 5, year: 2010, eff: 3.0, shaderMTr: 3.5 },
  { gen: 6, year: 2014, eff: 3.6, shaderMTr: 3.2 },
  { gen: 7, year: 2018, eff: 4.2, shaderMTr: 3.6 },
  { gen: 8, year: 2020, eff: 4.8, shaderMTr: 2.8 },
  { gen: 9, year: 2022, eff: 5.4, shaderMTr: 3.0 },
  { gen: 10, year: 2025, eff: 6.0, shaderMTr: 3.2 },
  { gen: 11, year: 2028, eff: 6.6, shaderMTr: 3.3 },
];

export const gpuUarch = (gen: number): GpuUarchDef =>
  GPU_UARCHS.find((u) => u.gen === gen) ?? (GPU_UARCHS[0] as GpuUarchDef);

export interface MemDef {
  id: string;
  year: number;
  /** GB/s per channel. */
  bw: number;
  /** Year-2000 USD per GB at introduction. */
  costPerGB: number;
  /** Module capacity options in GB for systems using this memory. */
  sizes: number[];
}

const KB = 1 / (1024 * 1024);
const MB = 1 / 1024;

export const MEMORY: readonly MemDef[] = [
  { id: 'FPM', year: 1978, bw: 0.02, costPerGB: 6_000_000, sizes: [64 * KB, 128 * KB, 256 * KB, 512 * KB, 1 * MB, 2 * MB, 4 * MB, 8 * MB, 16 * MB] },
  { id: 'EDO', year: 1993, bw: 0.25, costPerGB: 40_000, sizes: [4 * MB, 8 * MB, 16 * MB, 32 * MB, 64 * MB] },
  { id: 'SDR', year: 1996, bw: 0.8, costPerGB: 8_000, sizes: [16 * MB, 32 * MB, 64 * MB, 128 * MB, 256 * MB, 512 * MB] },
  { id: 'DDR', year: 2000, bw: 2.1, costPerGB: 1_000, sizes: [128 * MB, 256 * MB, 512 * MB, 1, 2] },
  { id: 'DDR2', year: 2004, bw: 6.4, costPerGB: 150, sizes: [0.5, 1, 2, 4, 8] },
  { id: 'DDR3', year: 2007, bw: 12.8, costPerGB: 40, sizes: [1, 2, 4, 8, 16, 32] },
  { id: 'DDR4', year: 2014, bw: 25.6, costPerGB: 10, sizes: [4, 8, 16, 32, 64, 128] },
  { id: 'DDR5', year: 2021, bw: 44.8, costPerGB: 6, sizes: [8, 16, 32, 64, 128, 256] },
  { id: 'DDR6', year: 2028, bw: 70, costPerGB: 4, sizes: [16, 32, 64, 128, 256, 512] },
];

export const memById = (id: string): MemDef => MEMORY.find((m) => m.id === id) ?? (MEMORY[0] as MemDef);

export interface GpuMemDef {
  id: string;
  year: number;
  /** Gbps per pin. */
  gbps: number;
  costPerGB: number;
  maxGB: number;
  /** HBM uses a fixed very wide bus. */
  hbm?: boolean;
}

export const GPU_MEMORY: readonly GpuMemDef[] = [
  { id: 'SDR', year: 1996, gbps: 0.2, costPerGB: 2500, maxGB: 0.032 },
  { id: 'GDDR', year: 2000, gbps: 0.6, costPerGB: 600, maxGB: 0.256 },
  { id: 'GDDR3', year: 2004, gbps: 1.6, costPerGB: 300, maxGB: 1 },
  { id: 'GDDR5', year: 2008, gbps: 4, costPerGB: 60, maxGB: 12 },
  { id: 'GDDR5X', year: 2016, gbps: 10, costPerGB: 12, maxGB: 12 },
  { id: 'GDDR6', year: 2018, gbps: 14, costPerGB: 9, maxGB: 24 },
  { id: 'GDDR6X', year: 2020, gbps: 21, costPerGB: 10, maxGB: 24 },
  { id: 'GDDR7', year: 2024, gbps: 28, costPerGB: 9, maxGB: 48 },
  { id: 'HBM', year: 2015, gbps: 1, costPerGB: 40, maxGB: 8, hbm: true },
  { id: 'HBM2', year: 2017, gbps: 2, costPerGB: 25, maxGB: 32, hbm: true },
  { id: 'HBM3', year: 2022, gbps: 6.4, costPerGB: 18, maxGB: 96, hbm: true },
];

export const gpuMemById = (id: string): GpuMemDef =>
  GPU_MEMORY.find((m) => m.id === id) ?? (GPU_MEMORY[0] as GpuMemDef);

export const VRAM_SIZES = [0.004, 0.008, 0.016, 0.032, 0.064, 0.128, 0.256, 0.512, 1, 2, 3, 4, 6, 8, 10, 12, 16, 20, 24, 32, 48, 64, 96];
export const BUS_WIDTHS = [64, 128, 192, 256, 320, 384, 512];

export interface StorageDef {
  id: string;
  year: number;
  costPerGB: number;
  decline: number;
  floor: number;
  fixed: number;
  /** Relative responsiveness for system scores. */
  speed: number;
  /** log2 growth: max capacity = base * 2^((year - year0) / doubling). */
  capBase: number;
  doubling: number;
}

export const STORAGE: readonly StorageDef[] = [
  { id: 'hdd', year: 1978, costPerGB: 100_000, decline: 0.62, floor: 0.02, fixed: 25, speed: 1, capBase: 0.01, doubling: 1.5 },
  { id: 'sata_ssd', year: 2008, costPerGB: 3, decline: 0.72, floor: 0.04, fixed: 10, speed: 4, capBase: 64, doubling: 2 },
  { id: 'nvme', year: 2015, costPerGB: 0.5, decline: 0.75, floor: 0.045, fixed: 12, speed: 8, capBase: 256, doubling: 2 },
];

export const storageById = (id: string): StorageDef => STORAGE.find((s) => s.id === id) ?? (STORAGE[0] as StorageDef);

export const STORAGE_SIZES = [0.005, 0.01, 0.02, 0.04, 0.1, 0.2, 0.5, 1, 2, 4, 10, 20, 40, 80, 120, 250, 500, 1000, 2000, 4000, 8000];

export function storageMaxGB(def: StorageDef, year: number): number {
  return Math.min(20000, def.capBase * 2 ** ((year - def.year) / def.doubling));
}

/** Price of a technology component after `years` since introduction (learning curve). */
export function declinedCost(introCost: number, years: number, decline = 0.7, floorShare = 0.15): number {
  return introCost * Math.max(floorShare, decline ** Math.max(0, years));
}

/** Historical price index (year 2000 = 1.0) used to seed the economy at the start year. */
export const PRICE_INDEX_ANCHORS: ReadonlyArray<[number, number]> = [
  [1980, 0.48], [1990, 0.76], [2000, 1.0], [2005, 1.13], [2010, 1.27], [2015, 1.38], [2020, 1.5], [2025, 1.82], [2030, 2.0],
];

const RAM_ANCHORS: ReadonlyArray<[number, number]> = [
  [1978, 0.0625 / 1024], [1990, 2 / 1024], [2000, 128 / 1024], [2005, 1], [2010, 4], [2015, 8], [2020, 16], [2025, 32], [2030, 64],
];

/** Typical system memory of an era (log-interpolated), in GB. */
export function recommendedRamGB(year: number): number {
  let prev = RAM_ANCHORS[0] as [number, number];
  if (year <= prev[0]) return prev[1];
  for (const a of RAM_ANCHORS) {
    if (year <= a[0]) return Math.exp(Math.log(prev[1]) + ((Math.log(a[1]) - Math.log(prev[1])) * (year - prev[0])) / (a[0] - prev[0]));
    prev = a;
  }
  return prev[1];
}

