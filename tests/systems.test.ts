import { describe, expect, it } from 'vitest';
import {
  advanceDays, capsOf, computeLaptop, computeServer, designContext, designLaptop, designServer, validateLaptop, validateServer,
  type ComponentRef, type LaptopSpec, type ServerSpec,
} from '../src/engine';
import { newGame } from './helpers';

const allFinite = (o: unknown): boolean => {
  if (typeof o === 'number') return Number.isFinite(o);
  if (Array.isArray(o)) return o.every(allFinite);
  if (o && typeof o === 'object') return Object.values(o).every(allFinite);
  return true;
};

describe('laptop and server designers', () => {
  for (const year of [1992, 2005, 2018]) {
    it(`designs valid laptops and servers in ${year}`, () => {
      const s = newGame({ startYear: year });
      advanceDays(s, 2);
      const caps = capsOf(s, s.playerId);
      const ctx = designContext(s, s.playerId);
      for (const tier of ['budget', 'mainstream', 'enthusiast', 'pro'] as const) {
        const lap = designLaptop(s, s.playerId, tier);
        expect(lap, `laptop ${tier}`).toBeTruthy();
        expect(validateLaptop(lap!, caps, year).filter((i) => i.level === 'error'), `laptop ${tier} ${year}`).toEqual([]);
        expect(allFinite(computeLaptop(lap!, ctx).stats)).toBe(true);
        const srv = designServer(s, s.playerId, tier);
        expect(srv, `server ${tier}`).toBeTruthy();
        expect(validateServer(srv!, caps, year).filter((i) => i.level === 'error'), `server ${tier} ${year}`).toEqual([]);
        expect(allFinite(computeServer(srv!, ctx).stats)).toBe(true);
      }
    });
  }
});

describe('laptop trade-offs', () => {
  const s = newGame({ startYear: 2020 });
  const ctx = designContext(s, s.playerId);
  const base = designLaptop(s, s.playerId, 'enthusiast')!;

  it('weak cooling throttles a hot laptop', () => {
    const cool = computeLaptop({ ...base, fans: 3, heatpipes: 6 }, ctx).stats;
    const hot = computeLaptop({ ...base, fans: 1, heatpipes: 1 }, ctx).stats;
    expect(hot.bench.lapGaming as number).toBeLessThan(cool.bench.lapGaming as number);
    expect(hot.thermal).toBeLessThan(cool.thermal);
  });

  it('a bigger battery lasts longer but weighs more', () => {
    const small: LaptopSpec = { ...base, batteryWh: 40 };
    const big: LaptopSpec = { ...base, batteryWh: 90 };
    expect(computeLaptop(big, ctx).stats.bench.lapBattery as number).toBeGreaterThan(computeLaptop(small, ctx).stats.bench.lapBattery as number);
    expect(computeLaptop(big, ctx).stats.bench.lapPortable as number).toBeLessThan(computeLaptop(small, ctx).stats.bench.lapPortable as number);
  });
});

describe('server rules', () => {
  it('rejects multi-socket desktop processors and missing accelerators', () => {
    const s = newGame({ startYear: 2020 });
    const caps = capsOf(s, s.playerId);
    const srv = designServer(s, s.playerId, 'mainstream')!;
    const desktopCpu: ComponentRef = { ...srv.cpu!, target: 'desktop' };
    const keys = validateServer({ ...srv, cpu: desktopCpu, sockets: 2, gpus: 1, gpu: null } as ServerSpec, caps, 2020).map((i) => i.key);
    expect(keys).toContain('issue.srvSocket');
    expect(keys).toContain('issue.srvNoGpu');
  });

  it('more sockets give more throughput and cost more', () => {
    const s = newGame({ startYear: 2020 });
    const ctx = designContext(s, s.playerId);
    const srv = designServer(s, s.playerId, 'mainstream')!;
    const one = computeServer({ ...srv, sockets: 1 }, ctx).stats;
    const two = computeServer({ ...srv, sockets: 2 }, ctx).stats;
    expect(two.bench.srvCompute as number).toBeGreaterThan(one.bench.srvCompute as number);
    expect(two.unitCost).toBeGreaterThan(one.unitCost);
  });
});

describe('rival systems', () => {
  it('rivals sell laptops built on mobile processors from other companies', () => {
    const s = newGame({ startYear: 2015 });
    advanceDays(s, 40);
    const laptops = s.products.filter((p) => p.category === 'laptop' && p.status === 'onSale');
    expect(laptops.length).toBeGreaterThan(0);
    expect(laptops.some((p) => (p.spec as LaptopSpec).cpu?.target === 'laptop')).toBe(true);
    const mobile = s.products.filter((p) => p.spec.kind === 'cpu' && p.spec.target === 'laptop');
    expect(mobile.some((p) => (p.oemUnitsSold ?? 0) > 0)).toBe(true);
    expect(s.products.some((p) => p.category === 'server' && p.status === 'onSale')).toBe(true);
  });
});
