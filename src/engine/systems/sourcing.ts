/**
 * Component sourcing shared by every system designer (desktops, laptops, servers): which products a
 * company may build into a system, and a simple value-for-money picker.
 */
import type { ComponentRef, GameState, Product, ProductSpec } from '../core/types';

/**
 * Products a company can fit into a system: its own finished designs (at production cost) and
 * other companies' products on sale (at OEM price). Rivals only buy from the player while the
 * player has stock to ship.
 */
export function sourceableProducts(state: GameState, companyId: string): Product[] {
  const isPlayer = companyId === state.playerId;
  return state.products.filter((p) => {
    if (p.companyId === companyId) return isPlayer ? p.status === 'ready' || p.status === 'onSale' : false;
    return p.status === 'onSale' && (p.infiniteStock || p.inventory > 0);
  });
}

/** Best performance-per-price product under a price cap; `exponent` weights performance over price. */
export function pickComponent(candidates: Product[], bench: string, exponent: number, maxPrice: number): Product | null {
  let best: Product | null = null;
  let bestV = -Infinity;
  for (const p of candidates) {
    const s = p.stats.bench[bench] ?? 0;
    if (s <= 0 || p.price > maxPrice) continue;
    const v = exponent * Math.log(s) - Math.log(Math.max(1e-6, p.price));
    if (v > bestV) {
      bestV = v;
      best = p;
    }
  }
  return best;
}

/** Nearest value in a list (log scale), for sizes like RAM and storage. */
export const nearestLog = (list: readonly number[], want: number): number =>
  list.reduce((b, v) => (Math.abs(Math.log(v / want)) < Math.abs(Math.log(b / want)) ? v : b), list[0] as number);

/** Components bought into one unit of a system, with how many of each it uses. */
export function systemComponents(spec: ProductSpec): Array<{ ref: ComponentRef; qty: number }> {
  const out: Array<{ ref: ComponentRef; qty: number }> = [];
  const add = (ref: ComponentRef | null | undefined, qty = 1) => {
    if (ref && qty > 0) out.push({ ref, qty });
  };
  if (spec.kind === 'desktop') {
    add(spec.cpu);
    add(spec.gpu);
    for (const r of Object.values(spec.parts ?? {})) add(r);
  } else if (spec.kind === 'laptop') {
    add(spec.cpu);
    add(spec.gpu);
  } else if (spec.kind === 'server') {
    add(spec.cpu, spec.sockets);
    add(spec.gpu, spec.gpus);
  }
  return out;
}
