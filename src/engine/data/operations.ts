/**
 * Operations content (phase 6): factory types, production rates, quality control, suppliers,
 * shipping, bills of materials and historical supply shocks. All money is in year-2000 USD and
 * scaled by the price index at runtime.
 */
import type { CategoryId, FactoryType, Maintenance, Material, QcLevel, ShippingMode, SupplierTier } from '../core/types';

export interface FactoryDef {
  categories: readonly CategoryId[];
  /** Build cost: base + per line (fabs are priced from the process node instead). */
  baseCost: number;
  lineCost: number;
  /** Workers per line at automation level 1 (one shift). */
  workers: number;
  buildDays: number;
  /** Capability that unlocks the factory type. */
  requires: string;
}

export const FACTORY_DEFS: Record<FactoryType, FactoryDef> = {
  assembly: { categories: ['desktop', 'laptop', 'server'], baseCost: 4_000_000, lineCost: 2_000_000, workers: 60, buildDays: 120, requires: 'factory' },
  components: { categories: ['motherboard', 'ram', 'storage', 'psu', 'case', 'cooler'], baseCost: 5_000_000, lineCost: 2_500_000, workers: 50, buildDays: 150, requires: 'factory' },
  peripherals: { categories: ['monitor', 'keyboard', 'mouse', 'headset', 'microphone', 'webcam', 'speakers', 'gamepad'], baseCost: 3_000_000, lineCost: 1_500_000, workers: 50, buildDays: 90, requires: 'factory' },
  fab: { categories: ['cpu', 'gpu'], baseCost: 0, lineCost: 0, workers: 400, buildDays: 540, requires: 'fab' },
};

export const MAX_LINES = 12;
/** Work units one line finishes per day at automation 1, one shift. */
export const LINE_RATE = 400;
/** Wafer starts per fab line per month. */
export const FAB_WAFERS_PER_LINE = 4000;
/** A fab line costs this many months of its wafer output at the node's wafer price. */
export const FAB_COST_MONTHS = 36;
/** Own-fab variable cost per wafer as a share of the foundry price. */
export const FAB_VARIABLE_SHARE = 0.3;

/** Work per unit (1 = a desktop PC). Drives how many units a line makes per day. */
export const WORK_PER_UNIT: Partial<Record<CategoryId, number>> = {
  desktop: 1, laptop: 1.4, server: 4,
  motherboard: 0.5, ram: 0.1, storage: 0.25, psu: 0.4, case: 0.5, cooler: 0.2,
  monitor: 0.6, keyboard: 0.12, mouse: 0.05, headset: 0.1, microphone: 0.15, webcam: 0.08, speakers: 0.25, gamepad: 0.1,
};

/** Shipping weight per unit (kg). */
export const UNIT_WEIGHT: Record<CategoryId, number> = {
  cpu: 0.1, gpu: 1.5, desktop: 12, laptop: 3, server: 25, motherboard: 1, ram: 0.1, storage: 0.4, psu: 2, case: 8, cooler: 1,
  monitor: 7, keyboard: 1, mouse: 0.2, headset: 0.5, microphone: 0.7, webcam: 0.2, speakers: 4, gamepad: 0.4,
};

export const AUTOMATION = [
  { rate: 1, workers: 1, defects: 1.2, upgrade: 0, requires: 'factory' },
  { rate: 1.35, workers: 0.7, defects: 1, upgrade: 0.4, requires: 'automation-2' },
  { rate: 1.8, workers: 0.45, defects: 0.8, upgrade: 0.8, requires: 'automation-3' },
  { rate: 2.4, workers: 0.25, defects: 0.6, upgrade: 1.2, requires: 'automation-4' },
] as const;

export const SHIFTS: Record<1 | 2 | 3, { rate: number; wage: number; wear: number; defects: number }> = {
  1: { rate: 1, wage: 1, wear: 1, defects: 1 },
  2: { rate: 1.9, wage: 1.1, wear: 1.4, defects: 1.05 },
  3: { rate: 2.7, wage: 1.2, wear: 1.8, defects: 1.12 },
};

/** Monthly worker cost at labor index 1. */
export const WORKER_WAGE = 2200;

export const MAINTENANCE: Record<Maintenance, { share: number; condition: number }> = {
  low: { share: 0.003, condition: -2.5 },
  standard: { share: 0.007, condition: -1 },
  high: { share: 0.012, condition: 1 },
};

export const QC: Record<QcLevel, { cost: number; days: number; defects: number; requires?: string }> = {
  minimal: { cost: 0.97, days: 0.9, defects: 1.8 },
  standard: { cost: 1, days: 1, defects: 1 },
  strict: { cost: 1.04, days: 1.15, defects: 0.5, requires: 'qc-strict' },
  sixSigma: { cost: 1.09, days: 1.3, defects: 0.25, requires: 'qc-sixSigma' },
};

export const SUPPLIERS: Record<SupplierTier, { cost: number; leadDays: number; defects: number }> = {
  budget: { cost: 0.95, leadDays: 9, defects: 1.5 },
  standard: { cost: 1, leadDays: 5, defects: 1 },
  premium: { cost: 1.06, leadDays: 3, defects: 0.7 },
};

/** Freight per kg (year-2000 USD) and transit days. */
export const SHIPPING: Record<ShippingMode, { perKg: number; days: number }> = {
  sea: { perKg: 0.5, days: 24 },
  rail: { perKg: 0.9, days: 14 },
  road: { perKg: 1.4, days: 6 },
  air: { perKg: 5, days: 3 },
};
/** Production in the home country ships by road. */
export const DOMESTIC_SHIPPING: ShippingMode = 'road';
/** Country of the contract manufacturer. */
export const CONTRACT_COUNTRY = 'TW';
/** Customs duty on products made abroad. */
export const IMPORT_DUTY = 0.03;
/** Contract manufacturers' margin, saved when producing in-house. */
export const CONTRACT_MARGIN = 0.2;

/** Warehousing: share of inventory value per month plus storage per kg. */
export const HOLDING_SHARE = 0.008;
export const HOLDING_PER_KG = 0.05;

/** Bill of materials: share of unit cost exposed to each commodity (the rest is labor and overhead). */
export const BOM: Record<CategoryId, Partial<Record<Material, number>>> = {
  cpu: { silicon: 0.6, copper: 0.05, pcb: 0.1 },
  gpu: { silicon: 0.35, dram: 0.2, pcb: 0.1, copper: 0.08, aluminum: 0.07 },
  desktop: { silicon: 0.15, dram: 0.1, nand: 0.1, steel: 0.05, aluminum: 0.05, plastic: 0.05, pcb: 0.05, copper: 0.03 },
  laptop: { silicon: 0.15, dram: 0.1, nand: 0.1, glass: 0.06, aluminum: 0.06, plastic: 0.05, pcb: 0.05, copper: 0.03 },
  server: { silicon: 0.25, dram: 0.2, nand: 0.12, steel: 0.05, pcb: 0.05, copper: 0.03 },
  motherboard: { pcb: 0.3, copper: 0.1, silicon: 0.15 },
  ram: { dram: 0.7, pcb: 0.1 },
  storage: { nand: 0.55, rareEarth: 0.05, aluminum: 0.05, silicon: 0.05 },
  psu: { copper: 0.3, steel: 0.1, pcb: 0.1 },
  case: { steel: 0.4, glass: 0.15, plastic: 0.1, aluminum: 0.1 },
  cooler: { copper: 0.35, aluminum: 0.3 },
  monitor: { glass: 0.35, silicon: 0.1, plastic: 0.1, aluminum: 0.05 },
  keyboard: { plastic: 0.4, pcb: 0.15, copper: 0.05, silicon: 0.05 },
  mouse: { plastic: 0.4, pcb: 0.15, silicon: 0.1 },
  headset: { plastic: 0.3, rareEarth: 0.15, copper: 0.1 },
  microphone: { rareEarth: 0.1, aluminum: 0.2, copper: 0.1 },
  webcam: { silicon: 0.3, glass: 0.15, plastic: 0.2 },
  speakers: { plastic: 0.2, rareEarth: 0.15, copper: 0.1 },
  gamepad: { plastic: 0.4, pcb: 0.15, copper: 0.05 },
};

/** Categories whose problems can be fixed with a firmware/driver update. */
export const FIRMWARE_CATEGORIES: readonly CategoryId[] = ['cpu', 'gpu', 'desktop', 'laptop', 'server', 'motherboard', 'storage', 'monitor', 'keyboard', 'mouse', 'headset', 'webcam', 'gamepad'];

/** Historical supply shocks (historical mode): year, month, commodity or freight, multiplier. */
export const SUPPLY_EVENTS: ReadonlyArray<[number, number, Material | 'freight', number]> = [
  [1988, 3, 'dram', 1.8],
  [1999, 9, 'dram', 1.5],
  [2008, 6, 'copper', 1.4],
  [2010, 10, 'rareEarth', 2.2],
  [2016, 10, 'dram', 1.6],
  [2017, 1, 'nand', 1.35],
  [2020, 10, 'silicon', 1.6],
  [2021, 3, 'freight', 3],
  [2022, 3, 'aluminum', 1.4],
];
