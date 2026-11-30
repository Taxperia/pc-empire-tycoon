/**
 * Technology tree. Each technology has a historical year, prerequisites, a cost in research
 * points (RP) and a list of unlock effects. The engine only interprets the effect kinds, so new
 * technologies (or mods) are pure data.
 */
import type { CategoryId } from '../core/types';
import { CPU_UARCHS, GPU_MEMORY, GPU_UARCHS, MEMORY, NODES } from './hardware';

export type ResearchCategory =
  | 'semiconductor'
  | 'cpu'
  | 'gpu'
  | 'memory'
  | 'storage'
  | 'systems'
  | 'peripherals'
  | 'manufacturing';

export const RESEARCH_CATEGORIES: readonly ResearchCategory[] = [
  'semiconductor',
  'cpu',
  'gpu',
  'memory',
  'storage',
  'systems',
  'peripherals',
  'manufacturing',
];

export type Unlock =
  | { kind: 'node'; nm: number }
  | { kind: 'isa'; id: string }
  | { kind: 'cpuUarch'; gen: number }
  | { kind: 'gpuUarch'; gen: number }
  | { kind: 'maxCores'; value: number }
  | { kind: 'maxShaders'; value: number }
  | { kind: 'maxL2'; kb: number }
  | { kind: 'maxL3PerCore'; mb: number }
  | { kind: 'memType'; id: string }
  | { kind: 'memChannels'; value: number }
  | { kind: 'gpuMem'; id: string }
  | { kind: 'busWidth'; value: number }
  | { kind: 'storage'; id: string }
  | { kind: 'feature'; id: string }
  | { kind: 'category'; id: CategoryId }
  | { kind: 'quality'; value: number }
  | { kind: 'costMult'; value: number }
  | { kind: 'powerMult'; value: number };

export interface TechDef {
  id: string;
  category: ResearchCategory;
  year: number;
  cost: number;
  prereqs: string[];
  unlocks: Unlock[];
  /** Translation key + params for the display name (names are templated, not hard-coded). */
  name: { key: string; params?: Record<string, string | number> };
}

const rp = (year: number, weight = 1): number => Math.round((150 + 18 * Math.max(0, year - 1978)) * weight);

const list: TechDef[] = [];
const add = (t: Omit<TechDef, 'cost'> & { weight?: number }): void => {
  const { weight, ...rest } = t;
  list.push({ ...rest, cost: rp(t.year, weight ?? 1) });
};

// --- semiconductor process nodes (chain)
NODES.forEach((n, i) => {
  const prev = NODES[i - 1];
  add({
    id: `node-${n.nm}`,
    category: 'semiconductor',
    year: n.year,
    prereqs: prev ? [`node-${prev.nm}`] : [],
    unlocks: [{ kind: 'node', nm: n.nm }],
    name: { key: 'tech.node', params: { nm: n.nm } },
    weight: 1.5,
  });
});

// --- CPU micro-architectures (chain)
CPU_UARCHS.forEach((u, i) => {
  const prev = CPU_UARCHS[i - 1];
  add({
    id: `cpu-gen-${u.gen}`,
    category: 'cpu',
    year: u.year,
    prereqs: prev ? [`cpu-gen-${prev.gen}`] : [],
    unlocks: [{ kind: 'cpuUarch', gen: u.gen }],
    name: { key: 'tech.cpuGen', params: { gen: u.gen } },
    weight: 1.4,
  });
});

add({ id: 'isa-x86-16', category: 'cpu', year: 1978, prereqs: [], unlocks: [{ kind: 'isa', id: 'x86-16' }, { kind: 'category', id: 'cpu' }, { kind: 'category', id: 'desktop' }], name: { key: 'tech.isa', params: { isa: 'x86-16' } } });
add({ id: 'isa-x86-32', category: 'cpu', year: 1985, prereqs: ['isa-x86-16', 'cpu-gen-3'], unlocks: [{ kind: 'isa', id: 'x86-32' }], name: { key: 'tech.isa', params: { isa: 'x86-32' } } });
add({ id: 'isa-x86-64', category: 'cpu', year: 2003, prereqs: ['isa-x86-32', 'cpu-gen-7'], unlocks: [{ kind: 'isa', id: 'x86-64' }], name: { key: 'tech.isa', params: { isa: 'x86-64' } }, weight: 1.3 });
add({ id: 'isa-arm64', category: 'cpu', year: 2011, prereqs: ['isa-x86-32', 'cpu-gen-8'], unlocks: [{ kind: 'isa', id: 'arm64' }], name: { key: 'tech.isa', params: { isa: 'ARM64' } }, weight: 1.2 });
add({ id: 'isa-riscv', category: 'cpu', year: 2017, prereqs: ['isa-arm64'], unlocks: [{ kind: 'isa', id: 'riscv' }], name: { key: 'tech.isa', params: { isa: 'RISC-V' } } });

const cores: Array<[number, number]> = [[2, 2005], [4, 2007], [6, 2010], [8, 2011], [12, 2017], [16, 2019], [24, 2022], [32, 2024], [48, 2027]];
cores.forEach(([c, y], i) => {
  const prev = cores[i - 1];
  add({
    id: `cores-${c}`,
    category: 'cpu',
    year: y,
    prereqs: prev ? [`cores-${prev[0]}`] : ['cpu-gen-7'],
    unlocks: [{ kind: 'maxCores', value: c }],
    name: { key: 'tech.cores', params: { n: c } },
  });
});

add({ id: 'cache-l2', category: 'cpu', year: 1989, prereqs: ['cpu-gen-3'], unlocks: [{ kind: 'maxL2', kb: 256 }], name: { key: 'tech.cacheL2' }, weight: 0.8 });
add({ id: 'cache-l2-big', category: 'cpu', year: 2006, prereqs: ['cache-l2'], unlocks: [{ kind: 'maxL2', kb: 1024 }], name: { key: 'tech.cacheL2Big' }, weight: 0.8 });
add({ id: 'cache-l2-huge', category: 'cpu', year: 2020, prereqs: ['cache-l2-big'], unlocks: [{ kind: 'maxL2', kb: 3072 }], name: { key: 'tech.cacheL2Huge' }, weight: 0.8 });
add({ id: 'cache-l3', category: 'cpu', year: 2002, prereqs: ['cache-l2'], unlocks: [{ kind: 'maxL3PerCore', mb: 1 }], name: { key: 'tech.cacheL3' }, weight: 0.9 });
add({ id: 'cache-l3-2', category: 'cpu', year: 2011, prereqs: ['cache-l3'], unlocks: [{ kind: 'maxL3PerCore', mb: 2 }], name: { key: 'tech.cacheL3Big', params: { mb: 2 } }, weight: 0.9 });
add({ id: 'cache-l3-4', category: 'cpu', year: 2019, prereqs: ['cache-l3-2'], unlocks: [{ kind: 'maxL3PerCore', mb: 4 }], name: { key: 'tech.cacheL3Big', params: { mb: 4 } }, weight: 0.9 });
add({ id: 'smt', category: 'cpu', year: 2002, prereqs: ['cpu-gen-7'], unlocks: [{ kind: 'feature', id: 'smt' }], name: { key: 'tech.smt' } });
add({ id: 'igpu', category: 'cpu', year: 2010, prereqs: ['cpu-gen-8', 'gpu-3d'], unlocks: [{ kind: 'feature', id: 'igpu' }], name: { key: 'tech.igpu' } });
add({ id: 'chiplet', category: 'cpu', year: 2017, prereqs: ['cpu-gen-9', 'cores-8'], unlocks: [{ kind: 'feature', id: 'chiplet' }], name: { key: 'tech.chiplet' }, weight: 1.3 });
add({ id: 'cache3d', category: 'cpu', year: 2022, prereqs: ['chiplet', 'cache-l3-4'], unlocks: [{ kind: 'feature', id: 'cache3d' }], name: { key: 'tech.cache3d' }, weight: 1.2 });
add({ id: 'npu', category: 'cpu', year: 2023, prereqs: ['cpu-gen-11'], unlocks: [{ kind: 'feature', id: 'npu' }], name: { key: 'tech.npu' }, weight: 1.2 });

// --- memory
MEMORY.forEach((m, i) => {
  const prev = MEMORY[i - 1];
  add({
    id: `mem-${m.id}`,
    category: 'memory',
    year: m.year,
    prereqs: prev ? [`mem-${prev.id}`] : [],
    unlocks: [{ kind: 'memType', id: m.id }],
    name: { key: 'tech.mem', params: { id: m.id } },
  });
});
add({ id: 'mem-dual', category: 'memory', year: 2003, prereqs: ['mem-DDR'], unlocks: [{ kind: 'memChannels', value: 2 }], name: { key: 'tech.memChannels', params: { n: 2 } }, weight: 0.8 });
add({ id: 'mem-quad', category: 'memory', year: 2008, prereqs: ['mem-dual'], unlocks: [{ kind: 'memChannels', value: 4 }], name: { key: 'tech.memChannels', params: { n: 4 } }, weight: 0.9 });
add({ id: 'mem-octa', category: 'memory', year: 2017, prereqs: ['mem-quad'], unlocks: [{ kind: 'memChannels', value: 8 }], name: { key: 'tech.memChannels', params: { n: 8 } }, weight: 0.9 });

// --- GPU
add({ id: 'gpu-3d', category: 'gpu', year: 1996, prereqs: ['node-600'], unlocks: [{ kind: 'category', id: 'gpu' }, { kind: 'gpuUarch', gen: 1 }, { kind: 'maxShaders', value: 2 }, { kind: 'gpuMem', id: 'SDR' }, { kind: 'busWidth', value: 64 }], name: { key: 'tech.gpu3d' }, weight: 1.3 });
GPU_UARCHS.slice(1).forEach((u, i) => {
  const prev = GPU_UARCHS[i] as (typeof GPU_UARCHS)[number];
  add({
    id: `gpu-gen-${u.gen}`,
    category: 'gpu',
    year: u.year,
    prereqs: [prev.gen === 1 ? 'gpu-3d' : `gpu-gen-${prev.gen}`],
    unlocks: [{ kind: 'gpuUarch', gen: u.gen }],
    name: { key: 'tech.gpuGen', params: { gen: u.gen } },
    weight: 1.4,
  });
});
const shaders: Array<[number, number]> = [[8, 1999], [32, 2002], [128, 2006], [512, 2009], [1536, 2012], [3072, 2015], [5120, 2018], [10240, 2020], [16384, 2022], [24576, 2025], [32768, 2028]];
shaders.forEach(([s, y], i) => {
  const prev = shaders[i - 1];
  add({
    id: `gpu-sh-${s}`,
    category: 'gpu',
    year: y,
    prereqs: [prev ? `gpu-sh-${prev[0]}` : 'gpu-3d'],
    unlocks: [{ kind: 'maxShaders', value: s }],
    name: { key: 'tech.shaders', params: { n: s } },
  });
});
GPU_MEMORY.filter((m) => m.id !== 'SDR').forEach((m) => {
  const sameFamily = GPU_MEMORY.filter((x) => !!x.hbm === !!m.hbm && x.year < m.year);
  const prev = sameFamily[sameFamily.length - 1];
  const prereq = !prev ? 'gpumem-GDDR5' : prev.id === 'SDR' ? 'gpu-3d' : `gpumem-${prev.id}`;
  add({
    id: `gpumem-${m.id}`,
    category: 'gpu',
    year: m.year,
    prereqs: [prereq],
    unlocks: [{ kind: 'gpuMem', id: m.id }],
    name: { key: 'tech.gpuMem', params: { id: m.id } },
    weight: 0.9,
  });
});
add({ id: 'gpu-bus-128', category: 'gpu', year: 1998, prereqs: ['gpu-3d'], unlocks: [{ kind: 'busWidth', value: 128 }], name: { key: 'tech.bus', params: { n: 128 } }, weight: 0.7 });
add({ id: 'gpu-bus-256', category: 'gpu', year: 2002, prereqs: ['gpu-bus-128'], unlocks: [{ kind: 'busWidth', value: 192 }, { kind: 'busWidth', value: 256 }], name: { key: 'tech.bus', params: { n: 256 } }, weight: 0.7 });
add({ id: 'gpu-bus-384', category: 'gpu', year: 2008, prereqs: ['gpu-bus-256'], unlocks: [{ kind: 'busWidth', value: 320 }, { kind: 'busWidth', value: 384 }], name: { key: 'tech.bus', params: { n: 384 } }, weight: 0.7 });
add({ id: 'gpu-bus-512', category: 'gpu', year: 2013, prereqs: ['gpu-bus-384'], unlocks: [{ kind: 'busWidth', value: 512 }], name: { key: 'tech.bus', params: { n: 512 } }, weight: 0.7 });
add({ id: 'gpu-vapor', category: 'gpu', year: 2012, prereqs: ['gpu-gen-5'], unlocks: [{ kind: 'feature', id: 'vapor' }], name: { key: 'tech.vapor' }, weight: 0.8 });
add({ id: 'gpu-rt', category: 'gpu', year: 2018, prereqs: ['gpu-gen-7'], unlocks: [{ kind: 'feature', id: 'rt' }], name: { key: 'tech.rt' }, weight: 1.3 });
add({ id: 'gpu-ai', category: 'gpu', year: 2018, prereqs: ['gpu-gen-7'], unlocks: [{ kind: 'feature', id: 'aicores' }], name: { key: 'tech.aiCores' }, weight: 1.2 });

// --- storage
add({ id: 'storage-ssd', category: 'storage', year: 2008, prereqs: ['node-45'], unlocks: [{ kind: 'storage', id: 'sata_ssd' }], name: { key: 'tech.ssd' } });
add({ id: 'storage-nvme', category: 'storage', year: 2015, prereqs: ['storage-ssd'], unlocks: [{ kind: 'storage', id: 'nvme' }], name: { key: 'tech.nvme' } });

// --- systems
add({ id: 'cool-tower', category: 'systems', year: 2000, prereqs: [], unlocks: [{ kind: 'feature', id: 'cooler-tower' }], name: { key: 'tech.coolTower' }, weight: 0.6 });
add({ id: 'cool-aio', category: 'systems', year: 2010, prereqs: ['cool-tower'], unlocks: [{ kind: 'feature', id: 'cooler-aio' }], name: { key: 'tech.coolAio' }, weight: 0.7 });
add({ id: 'psu-bronze', category: 'systems', year: 2005, prereqs: [], unlocks: [{ kind: 'feature', id: 'psu-bronze' }], name: { key: 'tech.psu', params: { tier: 'Bronze' } }, weight: 0.6 });
add({ id: 'psu-gold', category: 'systems', year: 2008, prereqs: ['psu-bronze'], unlocks: [{ kind: 'feature', id: 'psu-gold' }], name: { key: 'tech.psu', params: { tier: 'Gold' } }, weight: 0.6 });
add({ id: 'psu-platinum', category: 'systems', year: 2011, prereqs: ['psu-gold'], unlocks: [{ kind: 'feature', id: 'psu-platinum' }], name: { key: 'tech.psu', params: { tier: 'Platinum' } }, weight: 0.6 });

// --- PC parts (phase 3): categories and part-specific features
add({ id: 'ram-modules', category: 'memory', year: 1978, prereqs: ['mem-FPM'], unlocks: [{ kind: 'category', id: 'ram' }], name: { key: 'tech.ramModules' }, weight: 0.6 });
add({ id: 'ram-xmp', category: 'memory', year: 2008, prereqs: ['mem-DDR3', 'ram-modules'], unlocks: [{ kind: 'feature', id: 'xmp' }], name: { key: 'tech.xmp' }, weight: 0.7 });
add({ id: 'storage-hdd', category: 'storage', year: 1978, prereqs: [], unlocks: [{ kind: 'category', id: 'storage' }], name: { key: 'tech.hdd' }, weight: 0.6 });
add({ id: 'hdd-10k', category: 'storage', year: 2003, prereqs: ['storage-hdd'], unlocks: [{ kind: 'feature', id: 'hdd-10k' }], name: { key: 'tech.hdd10k' }, weight: 0.7 });
add({ id: 'nand-tlc', category: 'storage', year: 2013, prereqs: ['storage-ssd'], unlocks: [{ kind: 'feature', id: 'nand-tlc' }], name: { key: 'tech.nand', params: { id: 'TLC' } }, weight: 0.8 });
add({ id: 'nand-qlc', category: 'storage', year: 2018, prereqs: ['nand-tlc'], unlocks: [{ kind: 'feature', id: 'nand-qlc' }], name: { key: 'tech.nand', params: { id: 'QLC' } }, weight: 0.8 });
const pcie: Array<[number, number]> = [[1, 2004], [2, 2007], [3, 2011], [4, 2019], [5, 2022], [6, 2027]];
pcie.forEach(([g, y], i) =>
  add({ id: `pcie-${g}`, category: 'systems', year: y, prereqs: i ? [`pcie-${g - 1}`] : ['board-design'], unlocks: [{ kind: 'feature', id: `pcie-${g}` }], name: { key: 'tech.pcie', params: { n: g } }, weight: 0.8 }),
);
add({ id: 'board-design', category: 'systems', year: 1981, prereqs: [], unlocks: [{ kind: 'category', id: 'motherboard' }], name: { key: 'tech.boardDesign' }, weight: 0.7 });
add({ id: 'board-oc', category: 'systems', year: 1998, prereqs: ['board-design'], unlocks: [{ kind: 'feature', id: 'overclock' }], name: { key: 'tech.boardOc' }, weight: 0.6 });
add({ id: 'board-wifi', category: 'systems', year: 2003, prereqs: ['board-design'], unlocks: [{ kind: 'feature', id: 'wifi' }], name: { key: 'tech.wifi' }, weight: 0.6 });
add({ id: 'board-m2', category: 'systems', year: 2015, prereqs: ['storage-nvme', 'pcie-3'], unlocks: [{ kind: 'feature', id: 'm2' }], name: { key: 'tech.m2' }, weight: 0.6 });
add({ id: 'lan-10g', category: 'systems', year: 2015, prereqs: ['board-design'], unlocks: [{ kind: 'feature', id: 'lan-10g' }], name: { key: 'tech.lan', params: { n: '10' } }, weight: 0.6 });
add({ id: 'lan-2.5g', category: 'systems', year: 2019, prereqs: ['board-design'], unlocks: [{ kind: 'feature', id: 'lan-2.5g' }], name: { key: 'tech.lan', params: { n: '2.5' } }, weight: 0.5 });
add({ id: 'psu-design', category: 'systems', year: 1981, prereqs: [], unlocks: [{ kind: 'category', id: 'psu' }], name: { key: 'tech.psuDesign' }, weight: 0.6 });
add({ id: 'psu-sfx', category: 'systems', year: 2005, prereqs: ['psu-design'], unlocks: [{ kind: 'feature', id: 'psu-sfx' }], name: { key: 'tech.psuSfx' }, weight: 0.5 });
add({ id: 'psu-modular', category: 'systems', year: 2006, prereqs: ['psu-design'], unlocks: [{ kind: 'feature', id: 'psu-modular' }], name: { key: 'tech.psuModular' }, weight: 0.5 });
add({ id: 'psu-titanium', category: 'systems', year: 2014, prereqs: ['psu-platinum'], unlocks: [{ kind: 'feature', id: 'psu-titanium' }], name: { key: 'tech.psu', params: { tier: 'Titanium' } }, weight: 0.6 });
add({ id: 'case-design', category: 'systems', year: 1981, prereqs: [], unlocks: [{ kind: 'category', id: 'case' }], name: { key: 'tech.caseDesign' }, weight: 0.5 });
add({ id: 'case-glass', category: 'systems', year: 2015, prereqs: ['case-design'], unlocks: [{ kind: 'feature', id: 'case-glass' }], name: { key: 'tech.caseGlass' }, weight: 0.5 });
add({ id: 'case-mesh', category: 'systems', year: 2016, prereqs: ['case-design'], unlocks: [{ kind: 'feature', id: 'case-mesh' }], name: { key: 'tech.caseMesh' }, weight: 0.5 });
add({ id: 'rgb', category: 'systems', year: 2016, prereqs: [], unlocks: [{ kind: 'feature', id: 'rgb' }], name: { key: 'tech.rgb' }, weight: 0.5 });
add({ id: 'cooler-design', category: 'systems', year: 1993, prereqs: [], unlocks: [{ kind: 'category', id: 'cooler' }], name: { key: 'tech.coolerDesign' }, weight: 0.5 });
add({ id: 'cool-dual', category: 'systems', year: 2009, prereqs: ['cool-tower'], unlocks: [{ kind: 'feature', id: 'cooler-dual' }], name: { key: 'tech.coolDual' }, weight: 0.6 });

// --- laptops and servers (phase 4)
const sys = (id: string, year: number, prereqs: string[], unlock: Unlock, key: string, weight = 0.6, params?: Record<string, string | number>): void =>
  add({ id, category: 'systems', year, prereqs, unlocks: [unlock], name: { key, params }, weight });
sys('laptop-design', 1985, [], { kind: 'category', id: 'laptop' }, 'tech.laptopDesign', 0.8);
sys('laptop-dgpu', 1999, ['laptop-design'], { kind: 'feature', id: 'laptop-dgpu' }, 'tech.laptopDgpu');
sys('laptop-thin', 2008, ['laptop-design'], { kind: 'feature', id: 'laptop-thin' }, 'tech.laptopThin');
sys('usbc-pd', 2016, ['laptop-design'], { kind: 'feature', id: 'usbc-pd' }, 'tech.usbcPd', 0.5);
sys('laptop-mux', 2017, ['laptop-dgpu'], { kind: 'feature', id: 'mux' }, 'tech.mux', 0.5);
sys('server-design', 1990, [], { kind: 'category', id: 'server' }, 'tech.serverDesign', 0.8);
sys('server-smp', 1995, ['server-design'], { kind: 'feature', id: 'server-smp' }, 'tech.serverSmp');
sys('server-quad', 1998, ['server-smp'], { kind: 'feature', id: 'server-quad' }, 'tech.serverQuad', 0.7);
sys('server-rack', 1994, ['server-design'], { kind: 'feature', id: 'server-rack' }, 'tech.serverRack');
sys('server-blade', 2002, ['server-rack'], { kind: 'feature', id: 'server-blade' }, 'tech.serverBlade', 0.7);
sys('server-hotswap', 1996, ['server-design'], { kind: 'feature', id: 'server-hotswap' }, 'tech.serverHotswap', 0.5);
sys('server-redundant', 1997, ['server-design'], { kind: 'feature', id: 'server-redundant' }, 'tech.serverRedundant', 0.5);
sys('server-bmc', 1998, ['server-design'], { kind: 'feature', id: 'server-bmc' }, 'tech.serverBmc', 0.5);
sys('nic-10g', 2004, ['server-design'], { kind: 'feature', id: 'nic-10g' }, 'tech.nic', 0.6, { n: '10' });
sys('nic-25g', 2016, ['nic-10g'], { kind: 'feature', id: 'nic-25g' }, 'tech.nic', 0.6, { n: '25' });
sys('nic-100g', 2019, ['nic-25g'], { kind: 'feature', id: 'nic-100g' }, 'tech.nic', 0.7, { n: '100' });
sys('server-gpu', 2009, ['server-rack'], { kind: 'feature', id: 'server-gpu' }, 'tech.serverGpu', 0.8);
sys('server-ai', 2016, ['server-gpu'], { kind: 'feature', id: 'server-ai' }, 'tech.serverAi', 0.9);

// --- peripherals (phase 5)
const per = (id: string, year: number, prereqs: string[], unlock: Unlock, key: string, weight = 0.5): void =>
  add({ id, category: 'peripherals', year, prereqs, unlocks: [unlock], name: { key }, weight });
per('monitor-design', 1978, [], { kind: 'category', id: 'monitor' }, 'tech.monitorDesign', 0.6);
per('lcd-panel', 1997, ['monitor-design'], { kind: 'feature', id: 'lcd' }, 'tech.lcdPanel', 0.8);
per('panel-va', 2004, ['lcd-panel'], { kind: 'feature', id: 'panel-va' }, 'tech.panelVa', 0.6);
per('monitor-ips', 2009, ['lcd-panel'], { kind: 'feature', id: 'monitor-ips' }, 'tech.monitorIps', 0.7);
per('adaptive-sync', 2014, ['lcd-panel'], { kind: 'feature', id: 'adaptive-sync' }, 'tech.adaptiveSync');
per('hdr', 2016, ['lcd-panel'], { kind: 'feature', id: 'hdr' }, 'tech.hdr', 0.6);
per('monitor-oled', 2019, ['monitor-ips'], { kind: 'feature', id: 'monitor-oled' }, 'tech.monitorOled', 0.9);
per('mini-led', 2020, ['hdr'], { kind: 'feature', id: 'mini-led' }, 'tech.miniLed', 0.8);
per('keyboard-design', 1978, [], { kind: 'category', id: 'keyboard' }, 'tech.keyboardDesign', 0.4);
per('optical-switch', 2017, ['keyboard-design'], { kind: 'feature', id: 'optical-switch' }, 'tech.opticalSwitch');
per('hall-effect', 2021, ['keyboard-design'], { kind: 'feature', id: 'hall-effect' }, 'tech.hallEffect', 0.6);
per('mouse-design', 1981, [], { kind: 'category', id: 'mouse' }, 'tech.mouseDesign', 0.4);
per('optical-mouse', 1999, ['mouse-design'], { kind: 'feature', id: 'optical-mouse' }, 'tech.opticalMouse', 0.6);
per('laser-mouse', 2004, ['optical-mouse'], { kind: 'feature', id: 'laser-mouse' }, 'tech.laserMouse');
per('bluetooth', 2003, [], { kind: 'feature', id: 'bluetooth' }, 'tech.bluetooth');
per('wireless-24', 2006, [], { kind: 'feature', id: 'wireless-24' }, 'tech.wireless24');
per('headset-design', 1995, [], { kind: 'category', id: 'headset' }, 'tech.headsetDesign');
per('virtual-surround', 2006, ['headset-design'], { kind: 'feature', id: 'virtual-surround' }, 'tech.virtualSurround');
per('anc', 2016, ['headset-design'], { kind: 'feature', id: 'anc' }, 'tech.anc', 0.7);
per('mic-design', 2000, [], { kind: 'category', id: 'microphone' }, 'tech.micDesign');
per('webcam-design', 2000, [], { kind: 'category', id: 'webcam' }, 'tech.webcamDesign');
per('speaker-design', 1985, [], { kind: 'category', id: 'speakers' }, 'tech.speakerDesign', 0.4);
per('gamepad-design', 1990, [], { kind: 'category', id: 'gamepad' }, 'tech.gamepadDesign');

// --- manufacturing & quality (company-wide modifiers)
[1985, 1995, 2005, 2015, 2025].forEach((y, i) =>
  add({ id: `qa-${i + 1}`, category: 'manufacturing', year: y, prereqs: i ? [`qa-${i}`] : [], unlocks: [{ kind: 'quality', value: 4 }], name: { key: 'tech.qa', params: { n: i + 1 } }, weight: 0.8 }),
);
[1990, 2000, 2010, 2020, 2030].forEach((y, i) =>
  add({ id: `auto-${i + 1}`, category: 'manufacturing', year: y, prereqs: i ? [`auto-${i}`] : [], unlocks: [{ kind: 'costMult', value: 0.96 }], name: { key: 'tech.automation', params: { n: i + 1 } }, weight: 0.9 }),
);
[1995, 2005, 2015, 2025].forEach((y, i) =>
  add({ id: `eff-${i + 1}`, category: 'manufacturing', year: y, prereqs: i ? [`eff-${i}`] : [], unlocks: [{ kind: 'powerMult', value: 0.96 }], name: { key: 'tech.efficiency', params: { n: i + 1 } }, weight: 0.8 }),
);

// --- operations (phase 6): own factories, automation, quality control, fabs
const ops = (id: string, year: number, prereqs: string[], feature: string, key: string, category: ResearchCategory = 'manufacturing', weight = 0.8) =>
  add({ id, category, year, prereqs, unlocks: [{ kind: 'feature', id: feature }], name: { key }, weight });
ops('own-factory', 1978, [], 'factory', 'tech.ownFactory', 'manufacturing', 0.5);
ops('industrial-robots', 1982, ['own-factory'], 'automation-2', 'tech.industrialRobots');
ops('flexible-manufacturing', 1992, ['industrial-robots'], 'automation-3', 'tech.flexibleManufacturing');
ops('smart-factory', 2016, ['flexible-manufacturing'], 'automation-4', 'tech.smartFactory', 'manufacturing', 1);
ops('statistical-qc', 1980, [], 'qc-strict', 'tech.statisticalQc');
ops('six-sigma', 1993, ['statistical-qc'], 'qc-sixSigma', 'tech.sixSigma');
ops('semiconductor-fab', 1978, [], 'fab', 'tech.semiconductorFab', 'semiconductor', 1);

export const TECHS: readonly TechDef[] = list;
const byId = new Map(TECHS.map((t) => [t.id, t]));
export const techById = (id: string): TechDef | undefined => byId.get(id);
