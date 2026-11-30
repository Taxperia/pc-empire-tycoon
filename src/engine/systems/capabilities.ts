/**
 * Turns a set of researched technologies into concrete design capabilities. Both the player and
 * AI companies go through this, so the rules for what can be built are identical for everyone.
 */
import type { CategoryId } from '../core/types';
import { TECHS, techById } from '../data/technologies';

export interface Capabilities {
  nodes: number[];
  isas: string[];
  cpuUarch: number;
  gpuUarch: number;
  maxCores: number;
  maxShaders: number;
  maxL2KB: number;
  maxL3PerCore: number;
  memTypes: string[];
  memChannels: number;
  gpuMemTypes: string[];
  busWidths: number[];
  storage: string[];
  features: Set<string>;
  categories: Set<CategoryId>;
  qualityBonus: number;
  costMult: number;
  powerMult: number;
}

export function emptyCaps(): Capabilities {
  return {
    nodes: [],
    isas: [],
    cpuUarch: 0,
    gpuUarch: 0,
    maxCores: 1,
    maxShaders: 0,
    maxL2KB: 0,
    maxL3PerCore: 0,
    memTypes: [],
    memChannels: 1,
    gpuMemTypes: [],
    busWidths: [],
    storage: ['hdd'],
    features: new Set(),
    categories: new Set(),
    qualityBonus: 0,
    costMult: 1,
    powerMult: 1,
  };
}

export function capabilitiesOf(techIds: Iterable<string>): Capabilities {
  const c = emptyCaps();
  for (const id of techIds) {
    const t = techById(id);
    if (!t) continue;
    for (const u of t.unlocks) {
      switch (u.kind) {
        case 'node':
          c.nodes.push(u.nm);
          break;
        case 'isa':
          c.isas.push(u.id);
          break;
        case 'cpuUarch':
          c.cpuUarch = Math.max(c.cpuUarch, u.gen);
          break;
        case 'gpuUarch':
          c.gpuUarch = Math.max(c.gpuUarch, u.gen);
          break;
        case 'maxCores':
          c.maxCores = Math.max(c.maxCores, u.value);
          break;
        case 'maxShaders':
          c.maxShaders = Math.max(c.maxShaders, u.value);
          break;
        case 'maxL2':
          c.maxL2KB = Math.max(c.maxL2KB, u.kb);
          break;
        case 'maxL3PerCore':
          c.maxL3PerCore = Math.max(c.maxL3PerCore, u.mb);
          break;
        case 'memType':
          c.memTypes.push(u.id);
          break;
        case 'memChannels':
          c.memChannels = Math.max(c.memChannels, u.value);
          break;
        case 'gpuMem':
          c.gpuMemTypes.push(u.id);
          break;
        case 'busWidth':
          c.busWidths.push(u.value);
          break;
        case 'storage':
          c.storage.push(u.id);
          break;
        case 'feature':
          c.features.add(u.id);
          break;
        case 'category':
          c.categories.add(u.id);
          break;
        case 'quality':
          c.qualityBonus += u.value;
          break;
        case 'costMult':
          c.costMult *= u.value;
          break;
        case 'powerMult':
          c.powerMult *= u.value;
          break;
      }
    }
  }
  c.nodes.sort((a, b) => b - a);
  c.busWidths.sort((a, b) => a - b);
  return c;
}

/** All technologies whose historical year is at or before `year` (used for AI and world setup). */
export function techsUpToYear(year: number): string[] {
  return TECHS.filter((t) => t.year <= year).map((t) => t.id);
}

export type ResearchBlock = 'researched' | 'prereq' | 'year' | null;

/**
 * Whether a technology can be started now. In historical mode technologies cannot be researched
 * more than one year before their real-world date; alternative history lifts the gate but makes
 * early research expensive (see researchCost).
 */
export function researchBlock(
  techId: string,
  researched: ReadonlySet<string>,
  currentYear: number,
  historical: boolean,
): ResearchBlock {
  const t = techById(techId);
  if (!t) return 'prereq';
  if (researched.has(techId)) return 'researched';
  if (!t.prereqs.every((p) => researched.has(p))) return 'prereq';
  if (historical && t.year > currentYear + 1) return 'year';
  return null;
}

export function researchCost(techId: string, currentYear: number): { rp: number; money: number } {
  const t = techById(techId);
  if (!t) return { rp: Infinity, money: Infinity };
  const early = Math.max(0, t.year - currentYear - 1);
  const mult = 1 + 0.35 * early;
  return { rp: Math.round(t.cost * mult), money: Math.round(t.cost * mult * 80) };
}
