/** Finds which technology unlocks a given option, so locked controls can explain themselves. */
import { TECHS, type Unlock } from '@engine/index';

export function unlockingTech(match: (u: Unlock) => boolean): string | null {
  const t = TECHS.filter((x) => x.unlocks.some(match)).sort((a, b) => a.year - b.year)[0];
  return t ? t.id : null;
}

export const featureTech = (id: string) => unlockingTech((u) => u.kind === 'feature' && u.id === id);
export const nodeTech = (nm: number) => unlockingTech((u) => u.kind === 'node' && u.nm === nm);
export const memTech = (id: string) => unlockingTech((u) => u.kind === 'memType' && u.id === id);
export const gpuMemTech = (id: string) => unlockingTech((u) => u.kind === 'gpuMem' && u.id === id);
export const isaTech = (id: string) => unlockingTech((u) => u.kind === 'isa' && u.id === id);
export const storageTech = (id: string) => unlockingTech((u) => u.kind === 'storage' && u.id === id);
export const categoryTech = (id: string) => unlockingTech((u) => u.kind === 'category' && u.id === id);
