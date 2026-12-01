/** World content: market segments, countries, fictional companies, offices, banks, names. */
import type { CategoryId, Difficulty, Specialization, Strategy } from '../core/types';

// ---------------------------------------------------------------- benchmarks (original in-game suites)

export interface BenchmarkDef {
  id: string;
  category: CategoryId;
  /** Lower is better? (none of the current ones) */
  unit: 'pts' | 'fps';
}

export const BENCHMARKS: readonly BenchmarkDef[] = [
  { id: 'forgeST', category: 'cpu', unit: 'pts' },
  { id: 'forgeMT', category: 'cpu', unit: 'pts' },
  { id: 'arena', category: 'cpu', unit: 'pts' },
  { id: 'prism', category: 'cpu', unit: 'pts' },
  { id: 'compile', category: 'cpu', unit: 'pts' },
  { id: 'neuro', category: 'cpu', unit: 'pts' },
  { id: 'server', category: 'cpu', unit: 'pts' },
  { id: 'vista1080', category: 'gpu', unit: 'fps' },
  { id: 'vista1440', category: 'gpu', unit: 'fps' },
  { id: 'vista4k', category: 'gpu', unit: 'fps' },
  { id: 'raybench', category: 'gpu', unit: 'pts' },
  { id: 'neuroGpu', category: 'gpu', unit: 'pts' },
  { id: 'prismGpu', category: 'gpu', unit: 'pts' },
  { id: 'sysGaming', category: 'desktop', unit: 'pts' },
  { id: 'sysOffice', category: 'desktop', unit: 'pts' },
  { id: 'sysCreate', category: 'desktop', unit: 'pts' },
  { id: 'lapGaming', category: 'laptop', unit: 'pts' },
  { id: 'lapOffice', category: 'laptop', unit: 'pts' },
  { id: 'lapCreate', category: 'laptop', unit: 'pts' },
  { id: 'lapBattery', category: 'laptop', unit: 'pts' },
  { id: 'lapPortable', category: 'laptop', unit: 'pts' },
  { id: 'lapDisplay', category: 'laptop', unit: 'pts' },
  { id: 'srvCompute', category: 'server', unit: 'pts' },
  { id: 'srvMemory', category: 'server', unit: 'pts' },
  { id: 'srvStorage', category: 'server', unit: 'pts' },
  { id: 'srvAi', category: 'server', unit: 'pts' },
  { id: 'srvUptime', category: 'server', unit: 'pts' },
  { id: 'srvDensity', category: 'server', unit: 'pts' },
  { id: 'boardFeatures', category: 'motherboard', unit: 'pts' },
  { id: 'boardPower', category: 'motherboard', unit: 'pts' },
  { id: 'ramWork', category: 'ram', unit: 'pts' },
  { id: 'ramSpeed', category: 'ram', unit: 'pts' },
  { id: 'storMix', category: 'storage', unit: 'pts' },
  { id: 'storSeq', category: 'storage', unit: 'pts' },
  { id: 'storRand', category: 'storage', unit: 'pts' },
  { id: 'storCap', category: 'storage', unit: 'pts' },
  { id: 'psuScore', category: 'psu', unit: 'pts' },
  { id: 'psuPower', category: 'psu', unit: 'pts' },
  { id: 'caseCooling', category: 'case', unit: 'pts' },
  { id: 'caseBuild', category: 'case', unit: 'pts' },
  { id: 'coolCapacity', category: 'cooler', unit: 'pts' },
  { id: 'coolQuiet', category: 'cooler', unit: 'pts' },
  // Peripherals (phase 5).
  { id: 'monImage', category: 'monitor', unit: 'pts' },
  { id: 'monSpeed', category: 'monitor', unit: 'pts' },
  { id: 'monErgo', category: 'monitor', unit: 'pts' },
  { id: 'kbFeel', category: 'keyboard', unit: 'pts' },
  { id: 'kbSpeed', category: 'keyboard', unit: 'pts' },
  { id: 'kbFeatures', category: 'keyboard', unit: 'pts' },
  { id: 'mouseAim', category: 'mouse', unit: 'pts' },
  { id: 'mouseComfort', category: 'mouse', unit: 'pts' },
  { id: 'headQuality', category: 'headset', unit: 'pts' },
  { id: 'headComfort', category: 'headset', unit: 'pts' },
  { id: 'micQuality', category: 'microphone', unit: 'pts' },
  { id: 'micVersatility', category: 'microphone', unit: 'pts' },
  { id: 'camImage', category: 'webcam', unit: 'pts' },
  { id: 'camFeatures', category: 'webcam', unit: 'pts' },
  { id: 'spkQuality', category: 'speakers', unit: 'pts' },
  { id: 'spkPower', category: 'speakers', unit: 'pts' },
  { id: 'padFeel', category: 'gamepad', unit: 'pts' },
  { id: 'padSpeed', category: 'gamepad', unit: 'pts' },
];

// ---------------------------------------------------------------- market segments

export interface SegmentDef {
  id: string;
  category: CategoryId;
  /** Potential buyers per month at full adoption in year 2000 (world). */
  baseUnits: number;
  /** Reference price in year-2000 USD. */
  refPrice: number;
  /** Benchmark weights for the segment's perception of performance. */
  bench: Record<string, number>;
  /** Performance the segment expects relative to the market reference (1 = top products). */
  expect: number;
  perfW: number;
  priceW: number;
  brandW: number;
  qualityW: number;
  efficiencyW: number;
  /** Preferred product target (e.g. server CPUs), mismatches get a utility penalty. */
  target?: string;
}

export const SEGMENTS: readonly SegmentDef[] = [
  { id: 'cpu-budget', category: 'cpu', baseUnits: 5_000_000, refPrice: 70, bench: { forgeST: 0.5, forgeMT: 0.3, arena: 0.2 }, expect: 0.45, perfW: 1.2, priceW: 3.0, brandW: 0.8, qualityW: 0.6, efficiencyW: 0.4, target: 'desktop' },
  { id: 'cpu-mainstream', category: 'cpu', baseUnits: 4_500_000, refPrice: 180, bench: { forgeST: 0.35, forgeMT: 0.35, arena: 0.3 }, expect: 0.7, perfW: 2.0, priceW: 2.0, brandW: 1.0, qualityW: 0.8, efficiencyW: 0.3, target: 'desktop' },
  { id: 'cpu-enthusiast', category: 'cpu', baseUnits: 1_500_000, refPrice: 420, bench: { arena: 0.45, forgeST: 0.3, forgeMT: 0.25 }, expect: 0.95, perfW: 3.2, priceW: 1.2, brandW: 1.2, qualityW: 0.8, efficiencyW: 0.1, target: 'desktop' },
  { id: 'cpu-server', category: 'cpu', baseUnits: 450_000, refPrice: 1300, bench: { server: 0.6, forgeMT: 0.3, compile: 0.1 }, expect: 0.9, perfW: 2.8, priceW: 1.0, brandW: 1.6, qualityW: 1.4, efficiencyW: 0.8, target: 'server' },

  { id: 'gpu-budget', category: 'gpu', baseUnits: 1_800_000, refPrice: 100, bench: { vista1080: 1 }, expect: 0.4, perfW: 1.4, priceW: 2.8, brandW: 0.8, qualityW: 0.6, efficiencyW: 0.3, target: 'consumer' },
  { id: 'gpu-mainstream', category: 'gpu', baseUnits: 1_500_000, refPrice: 250, bench: { vista1080: 0.5, vista1440: 0.5 }, expect: 0.7, perfW: 2.2, priceW: 1.9, brandW: 1.0, qualityW: 0.8, efficiencyW: 0.2, target: 'consumer' },
  { id: 'gpu-enthusiast', category: 'gpu', baseUnits: 500_000, refPrice: 650, bench: { vista1440: 0.4, vista4k: 0.4, raybench: 0.2 }, expect: 0.95, perfW: 3.2, priceW: 1.1, brandW: 1.2, qualityW: 0.8, efficiencyW: 0.1, target: 'consumer' },
  { id: 'gpu-pro', category: 'gpu', baseUnits: 150_000, refPrice: 1800, bench: { prismGpu: 0.5, neuroGpu: 0.5 }, expect: 0.85, perfW: 2.6, priceW: 0.9, brandW: 1.6, qualityW: 1.4, efficiencyW: 0.6, target: 'professional' },

  { id: 'pc-budget', category: 'desktop', baseUnits: 3_000_000, refPrice: 450, bench: { sysOffice: 0.7, sysGaming: 0.3 }, expect: 0.45, perfW: 1.2, priceW: 3.0, brandW: 0.9, qualityW: 0.8, efficiencyW: 0.2 },
  { id: 'pc-office', category: 'desktop', baseUnits: 3_200_000, refPrice: 700, bench: { sysOffice: 1 }, expect: 0.6, perfW: 1.4, priceW: 2.2, brandW: 1.3, qualityW: 1.3, efficiencyW: 0.5 },
  { id: 'pc-gaming', category: 'desktop', baseUnits: 1_300_000, refPrice: 1400, bench: { sysGaming: 0.8, sysCreate: 0.2 }, expect: 0.9, perfW: 2.8, priceW: 1.4, brandW: 1.0, qualityW: 0.8, efficiencyW: 0.1 },
  { id: 'pc-workstation', category: 'desktop', baseUnits: 400_000, refPrice: 3000, bench: { sysCreate: 0.8, sysOffice: 0.2 }, expect: 0.9, perfW: 2.6, priceW: 1.0, brandW: 1.4, qualityW: 1.4, efficiencyW: 0.2 },

  // Laptops (phase 4).
  { id: 'laptop-budget', category: 'laptop', baseUnits: 2_500_000, refPrice: 550, bench: { lapOffice: 0.5, lapBattery: 0.3, lapPortable: 0.2 }, expect: 0.45, perfW: 1.2, priceW: 3.0, brandW: 0.9, qualityW: 0.8, efficiencyW: 0.2 },
  { id: 'laptop-ultrabook', category: 'laptop', baseUnits: 1_800_000, refPrice: 1200, bench: { lapPortable: 0.35, lapBattery: 0.35, lapOffice: 0.2, lapDisplay: 0.1 }, expect: 0.75, perfW: 2.0, priceW: 1.8, brandW: 1.4, qualityW: 1.4, efficiencyW: 0.4 },
  { id: 'laptop-gaming', category: 'laptop', baseUnits: 800_000, refPrice: 1500, bench: { lapGaming: 0.7, lapDisplay: 0.2, lapCreate: 0.1 }, expect: 0.9, perfW: 2.8, priceW: 1.4, brandW: 1.0, qualityW: 0.8, efficiencyW: 0.1 },
  { id: 'laptop-workstation', category: 'laptop', baseUnits: 250_000, refPrice: 2800, bench: { lapCreate: 0.7, lapDisplay: 0.15, lapOffice: 0.15 }, expect: 0.9, perfW: 2.6, priceW: 1.0, brandW: 1.4, qualityW: 1.4, efficiencyW: 0.2 },
  // Servers (phase 4).
  { id: 'server-small', category: 'server', baseUnits: 120_000, refPrice: 2500, bench: { srvCompute: 0.4, srvStorage: 0.3, srvUptime: 0.3 }, expect: 0.5, perfW: 1.4, priceW: 2.4, brandW: 1.2, qualityW: 1.2, efficiencyW: 0.3 },
  { id: 'server-enterprise', category: 'server', baseUnits: 90_000, refPrice: 9000, bench: { srvCompute: 0.35, srvMemory: 0.25, srvUptime: 0.25, srvDensity: 0.15 }, expect: 0.85, perfW: 2.4, priceW: 1.2, brandW: 1.6, qualityW: 1.6, efficiencyW: 0.6 },
  { id: 'server-ai', category: 'server', baseUnits: 6_000, refPrice: 60000, bench: { srvAi: 0.8, srvMemory: 0.1, srvCompute: 0.1 }, expect: 0.9, perfW: 3.0, priceW: 0.9, brandW: 1.4, qualityW: 1.2, efficiencyW: 0.6 },
  // DIY part markets (upgrades and self-built systems).
  { id: 'mb-budget', category: 'motherboard', baseUnits: 2_200_000, refPrice: 70, bench: { boardFeatures: 1 }, expect: 0.45, perfW: 1.2, priceW: 3.0, brandW: 0.8, qualityW: 0.8, efficiencyW: 0 },
  { id: 'mb-mainstream', category: 'motherboard', baseUnits: 1_800_000, refPrice: 130, bench: { boardFeatures: 0.7, boardPower: 0.3 }, expect: 0.7, perfW: 2.0, priceW: 2.0, brandW: 1.0, qualityW: 1.0, efficiencyW: 0 },
  { id: 'mb-enthusiast', category: 'motherboard', baseUnits: 500_000, refPrice: 300, bench: { boardFeatures: 0.5, boardPower: 0.5 }, expect: 0.95, perfW: 3.0, priceW: 1.2, brandW: 1.2, qualityW: 1.0, efficiencyW: 0 },
  { id: 'ram-budget', category: 'ram', baseUnits: 3_000_000, refPrice: 45, bench: { ramWork: 1 }, expect: 0.45, perfW: 1.4, priceW: 3.0, brandW: 0.6, qualityW: 0.6, efficiencyW: 0 },
  { id: 'ram-mainstream', category: 'ram', baseUnits: 2_400_000, refPrice: 100, bench: { ramWork: 0.6, ramSpeed: 0.4 }, expect: 0.7, perfW: 2.2, priceW: 2.0, brandW: 0.8, qualityW: 0.8, efficiencyW: 0 },
  { id: 'ram-enthusiast', category: 'ram', baseUnits: 600_000, refPrice: 240, bench: { ramSpeed: 0.7, ramWork: 0.3 }, expect: 0.95, perfW: 3.0, priceW: 1.3, brandW: 1.0, qualityW: 0.9, efficiencyW: 0 },
  { id: 'storage-bulk', category: 'storage', baseUnits: 2_800_000, refPrice: 70, bench: { storCap: 1 }, expect: 0.5, perfW: 1.6, priceW: 2.6, brandW: 0.8, qualityW: 1.0, efficiencyW: 0 },
  { id: 'storage-mainstream', category: 'storage', baseUnits: 2_600_000, refPrice: 110, bench: { storMix: 1 }, expect: 0.7, perfW: 2.0, priceW: 2.0, brandW: 1.0, qualityW: 1.0, efficiencyW: 0 },
  { id: 'storage-performance', category: 'storage', baseUnits: 700_000, refPrice: 230, bench: { storSeq: 0.5, storRand: 0.5 }, expect: 0.95, perfW: 3.0, priceW: 1.3, brandW: 1.1, qualityW: 1.1, efficiencyW: 0 },
  { id: 'psu-budget', category: 'psu', baseUnits: 1_800_000, refPrice: 35, bench: { psuPower: 1 }, expect: 0.45, perfW: 1.2, priceW: 3.0, brandW: 0.6, qualityW: 0.8, efficiencyW: 0 },
  { id: 'psu-mainstream', category: 'psu', baseUnits: 1_500_000, refPrice: 75, bench: { psuScore: 1 }, expect: 0.7, perfW: 2.0, priceW: 2.0, brandW: 1.0, qualityW: 1.2, efficiencyW: 0 },
  { id: 'psu-enthusiast', category: 'psu', baseUnits: 450_000, refPrice: 180, bench: { psuScore: 1 }, expect: 0.95, perfW: 2.8, priceW: 1.2, brandW: 1.2, qualityW: 1.4, efficiencyW: 0 },
  { id: 'case-budget', category: 'case', baseUnits: 1_800_000, refPrice: 40, bench: { caseCooling: 1 }, expect: 0.45, perfW: 1.2, priceW: 3.0, brandW: 0.6, qualityW: 0.6, efficiencyW: 0 },
  { id: 'case-mainstream', category: 'case', baseUnits: 1_500_000, refPrice: 80, bench: { caseCooling: 0.6, caseBuild: 0.4 }, expect: 0.7, perfW: 2.0, priceW: 2.0, brandW: 0.9, qualityW: 0.9, efficiencyW: 0 },
  { id: 'case-enthusiast', category: 'case', baseUnits: 450_000, refPrice: 180, bench: { caseBuild: 0.5, caseCooling: 0.5 }, expect: 0.95, perfW: 2.8, priceW: 1.2, brandW: 1.1, qualityW: 1.0, efficiencyW: 0 },
  { id: 'cooler-budget', category: 'cooler', baseUnits: 1_200_000, refPrice: 22, bench: { coolCapacity: 1 }, expect: 0.45, perfW: 1.2, priceW: 3.0, brandW: 0.6, qualityW: 0.6, efficiencyW: 0 },
  { id: 'cooler-mainstream', category: 'cooler', baseUnits: 1_000_000, refPrice: 50, bench: { coolCapacity: 0.6, coolQuiet: 0.4 }, expect: 0.7, perfW: 2.0, priceW: 2.0, brandW: 0.9, qualityW: 0.9, efficiencyW: 0 },
  { id: 'cooler-enthusiast', category: 'cooler', baseUnits: 400_000, refPrice: 130, bench: { coolCapacity: 0.6, coolQuiet: 0.4 }, expect: 0.95, perfW: 2.8, priceW: 1.2, brandW: 1.1, qualityW: 1.0, efficiencyW: 0 },
  // Peripherals (phase 5).
  { id: 'monitor-office', category: 'monitor', baseUnits: 2_000_000, refPrice: 180, bench: { monImage: 0.5, monErgo: 0.4, monSpeed: 0.1 }, expect: 0.5, perfW: 1.4, priceW: 2.8, brandW: 0.9, qualityW: 1.0, efficiencyW: 0.3 },
  { id: 'monitor-gaming', category: 'monitor', baseUnits: 800_000, refPrice: 350, bench: { monSpeed: 0.6, monImage: 0.4 }, expect: 0.85, perfW: 2.6, priceW: 1.6, brandW: 1.0, qualityW: 0.8, efficiencyW: 0 },
  { id: 'monitor-pro', category: 'monitor', baseUnits: 250_000, refPrice: 800, bench: { monImage: 0.8, monErgo: 0.2 }, expect: 0.9, perfW: 2.8, priceW: 1.0, brandW: 1.4, qualityW: 1.4, efficiencyW: 0 },
  { id: 'keyboard-budget', category: 'keyboard', baseUnits: 3_000_000, refPrice: 25, bench: { kbFeatures: 0.6, kbFeel: 0.4 }, expect: 0.4, perfW: 1.0, priceW: 3.2, brandW: 0.6, qualityW: 0.8, efficiencyW: 0 },
  { id: 'keyboard-office', category: 'keyboard', baseUnits: 1_500_000, refPrice: 60, bench: { kbFeel: 0.5, kbFeatures: 0.5 }, expect: 0.65, perfW: 1.8, priceW: 2.0, brandW: 1.0, qualityW: 1.2, efficiencyW: 0 },
  { id: 'keyboard-gaming', category: 'keyboard', baseUnits: 800_000, refPrice: 130, bench: { kbSpeed: 0.5, kbFeel: 0.3, kbFeatures: 0.2 }, expect: 0.9, perfW: 2.8, priceW: 1.3, brandW: 1.2, qualityW: 0.9, efficiencyW: 0 },
  { id: 'mouse-budget', category: 'mouse', baseUnits: 4_000_000, refPrice: 12, bench: { mouseComfort: 0.6, mouseAim: 0.4 }, expect: 0.4, perfW: 1.0, priceW: 3.2, brandW: 0.6, qualityW: 0.8, efficiencyW: 0 },
  { id: 'mouse-office', category: 'mouse', baseUnits: 1_800_000, refPrice: 35, bench: { mouseComfort: 0.7, mouseAim: 0.3 }, expect: 0.65, perfW: 1.8, priceW: 2.0, brandW: 1.0, qualityW: 1.2, efficiencyW: 0 },
  { id: 'mouse-gaming', category: 'mouse', baseUnits: 900_000, refPrice: 70, bench: { mouseAim: 0.75, mouseComfort: 0.25 }, expect: 0.9, perfW: 2.8, priceW: 1.3, brandW: 1.2, qualityW: 0.9, efficiencyW: 0 },
  { id: 'headset-budget', category: 'headset', baseUnits: 1_500_000, refPrice: 30, bench: { headQuality: 0.5, headComfort: 0.5 }, expect: 0.4, perfW: 1.0, priceW: 3.0, brandW: 0.7, qualityW: 0.8, efficiencyW: 0 },
  { id: 'headset-gaming', category: 'headset', baseUnits: 800_000, refPrice: 90, bench: { headComfort: 0.5, headQuality: 0.5 }, expect: 0.75, perfW: 2.2, priceW: 1.7, brandW: 1.1, qualityW: 1.0, efficiencyW: 0 },
  { id: 'headset-premium', category: 'headset', baseUnits: 300_000, refPrice: 250, bench: { headQuality: 0.75, headComfort: 0.25 }, expect: 0.92, perfW: 2.8, priceW: 1.0, brandW: 1.5, qualityW: 1.3, efficiencyW: 0 },
  { id: 'mic-budget', category: 'microphone', baseUnits: 400_000, refPrice: 30, bench: { micQuality: 0.5, micVersatility: 0.5 }, expect: 0.4, perfW: 1.0, priceW: 3.0, brandW: 0.7, qualityW: 0.8, efficiencyW: 0 },
  { id: 'mic-streamer', category: 'microphone', baseUnits: 250_000, refPrice: 100, bench: { micQuality: 0.6, micVersatility: 0.4 }, expect: 0.75, perfW: 2.2, priceW: 1.7, brandW: 1.1, qualityW: 1.0, efficiencyW: 0 },
  { id: 'mic-studio', category: 'microphone', baseUnits: 80_000, refPrice: 250, bench: { micQuality: 0.85, micVersatility: 0.15 }, expect: 0.92, perfW: 2.8, priceW: 1.0, brandW: 1.5, qualityW: 1.3, efficiencyW: 0 },
  { id: 'webcam-budget', category: 'webcam', baseUnits: 900_000, refPrice: 25, bench: { camImage: 0.5, camFeatures: 0.5 }, expect: 0.4, perfW: 1.0, priceW: 3.0, brandW: 0.7, qualityW: 0.8, efficiencyW: 0 },
  { id: 'webcam-office', category: 'webcam', baseUnits: 600_000, refPrice: 60, bench: { camImage: 0.5, camFeatures: 0.5 }, expect: 0.65, perfW: 1.8, priceW: 2.0, brandW: 1.1, qualityW: 1.2, efficiencyW: 0 },
  { id: 'webcam-streamer', category: 'webcam', baseUnits: 200_000, refPrice: 150, bench: { camImage: 0.8, camFeatures: 0.2 }, expect: 0.9, perfW: 2.8, priceW: 1.2, brandW: 1.3, qualityW: 1.0, efficiencyW: 0 },
  { id: 'speakers-budget', category: 'speakers', baseUnits: 1_000_000, refPrice: 25, bench: { spkQuality: 0.5, spkPower: 0.5 }, expect: 0.4, perfW: 1.0, priceW: 3.0, brandW: 0.7, qualityW: 0.8, efficiencyW: 0 },
  { id: 'speakers-mainstream', category: 'speakers', baseUnits: 500_000, refPrice: 70, bench: { spkQuality: 0.5, spkPower: 0.5 }, expect: 0.7, perfW: 2.0, priceW: 2.0, brandW: 1.0, qualityW: 1.0, efficiencyW: 0 },
  { id: 'speakers-premium', category: 'speakers', baseUnits: 150_000, refPrice: 220, bench: { spkQuality: 0.75, spkPower: 0.25 }, expect: 0.92, perfW: 2.8, priceW: 1.0, brandW: 1.5, qualityW: 1.3, efficiencyW: 0 },
  { id: 'gamepad-budget', category: 'gamepad', baseUnits: 800_000, refPrice: 20, bench: { padFeel: 0.5, padSpeed: 0.5 }, expect: 0.4, perfW: 1.0, priceW: 3.0, brandW: 0.7, qualityW: 0.8, efficiencyW: 0 },
  { id: 'gamepad-mainstream', category: 'gamepad', baseUnits: 600_000, refPrice: 55, bench: { padFeel: 0.6, padSpeed: 0.4 }, expect: 0.7, perfW: 2.0, priceW: 2.0, brandW: 1.2, qualityW: 1.0, efficiencyW: 0 },
  { id: 'gamepad-pro', category: 'gamepad', baseUnits: 150_000, refPrice: 150, bench: { padSpeed: 0.5, padFeel: 0.5 }, expect: 0.92, perfW: 2.8, priceW: 1.1, brandW: 1.3, qualityW: 1.1, efficiencyW: 0 },
];

/** Era price level per category relative to year-2000 prices (early PCs were luxury items). */
export const ERA_PRICE: Record<CategoryId, ReadonlyArray<[number, number]>> = {
  cpu: [[1978, 1], [2030, 1]],
  gpu: [[1978, 1], [2030, 1]],
  desktop: [[1978, 4], [1990, 2.2], [2000, 1], [2010, 0.9], [2030, 0.9]],
  laptop: [[1985, 5], [1995, 2.4], [2005, 1.2], [2015, 0.9], [2030, 0.9]],
  server: [[1985, 3], [2000, 1], [2030, 1.1]],
  motherboard: [[1978, 2.5], [1995, 1.2], [2000, 1], [2030, 1.1]],
  ram: [[1978, 4], [1995, 2], [2000, 1.5], [2005, 1], [2030, 1]],
  storage: [[1978, 4], [1995, 1.6], [2000, 1], [2030, 1]],
  psu: [[1978, 1.5], [2000, 1], [2030, 1.1]],
  case: [[1978, 1.5], [2000, 1], [2030, 1.1]],
  cooler: [[1978, 1], [2030, 1.2]],
  monitor: [[1978, 3], [1995, 1.8], [2005, 1.1], [2015, 0.9], [2030, 0.9]],
  keyboard: [[1978, 2], [1995, 1.3], [2005, 1], [2030, 1]],
  mouse: [[1978, 2], [1995, 1.3], [2005, 1], [2030, 1]],
  headset: [[1978, 2], [1995, 1.3], [2005, 1], [2030, 1]],
  microphone: [[1978, 2], [1995, 1.3], [2005, 1], [2030, 1]],
  webcam: [[1978, 2], [1995, 1.3], [2005, 1], [2030, 1]],
  speakers: [[1978, 2], [1995, 1.3], [2005, 1], [2030, 1]],
  gamepad: [[1978, 2], [1995, 1.3], [2005, 1], [2030, 1]],
};

/** Technology adoption of each category over time (logistic midpoint & slope in years). */
export const ADOPTION: Record<CategoryId, { mid: number; slope: number; growth: number }> = {
  cpu: { mid: 1994, slope: 5, growth: 0.012 },
  gpu: { mid: 2001, slope: 3.5, growth: 0.02 },
  desktop: { mid: 1993, slope: 5, growth: 0.004 },
  laptop: { mid: 2004, slope: 4, growth: 0.02 },
  server: { mid: 1998, slope: 4, growth: 0.03 },
  motherboard: { mid: 1996, slope: 4, growth: 0.004 },
  ram: { mid: 1992, slope: 5, growth: 0.008 },
  storage: { mid: 1993, slope: 5, growth: 0.012 },
  psu: { mid: 1997, slope: 4, growth: 0.004 },
  case: { mid: 1997, slope: 4, growth: 0.004 },
  cooler: { mid: 2001, slope: 4, growth: 0.01 },
  monitor: { mid: 1995, slope: 5, growth: 0.006 },
  keyboard: { mid: 1993, slope: 5, growth: 0.004 },
  mouse: { mid: 1995, slope: 5, growth: 0.006 },
  headset: { mid: 2005, slope: 4, growth: 0.02 },
  microphone: { mid: 2012, slope: 3, growth: 0.03 },
  webcam: { mid: 2010, slope: 3, growth: 0.02 },
  speakers: { mid: 1999, slope: 4, growth: 0.004 },
  gamepad: { mid: 2005, slope: 4, growth: 0.015 },
};

// ---------------------------------------------------------------- countries

export interface CountryDef {
  id: string;
  population: number; // millions
  income: number; // relative purchasing power, 1 = world average
  tax: number; // corporate tax rate
  labor: number; // salary multiplier
  cities: string[];
  /** Map position (degrees) and region (phase 7). */
  lat: number;
  lon: number;
  region: Region;
  /** Growth above/below the world economy (annual). */
  growth: number;
  /** Appetite for technology relative to income. */
  tech: number;
}

export type Region = 'na' | 'sa' | 'eu' | 'me' | 'as';
export const REGIONS: readonly Region[] = ['na', 'sa', 'eu', 'me', 'as'];

export const COUNTRIES: readonly CountryDef[] = [
  { id: 'TR', population: 85, income: 0.9, tax: 0.25, labor: 0.55, cities: ['İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Kocaeli'], lat: 39, lon: 35, region: 'me', growth: 0.012, tech: 0.9 },
  { id: 'US', population: 335, income: 2.2, tax: 0.21, labor: 1.25, cities: ['San Jose', 'Austin', 'Seattle', 'Boston', 'New York'], lat: 39, lon: -98, region: 'na', growth: 0.0, tech: 1.15 },
  { id: 'DE', population: 84, income: 1.8, tax: 0.3, labor: 1.1, cities: ['Munich', 'Berlin', 'Dresden', 'Hamburg'], lat: 51, lon: 10, region: 'eu', growth: -0.005, tech: 1.05 },
  { id: 'GB', population: 68, income: 1.7, tax: 0.25, labor: 1.05, cities: ['London', 'Cambridge', 'Manchester'], lat: 53.5, lon: -1.5, region: 'eu', growth: -0.003, tech: 1.05 },
  { id: 'FR', population: 68, income: 1.6, tax: 0.25, labor: 1.0, cities: ['Paris', 'Grenoble', 'Lyon'], lat: 46.5, lon: 2.5, region: 'eu', growth: -0.004, tech: 1.0 },
  { id: 'NL', population: 18, income: 1.9, tax: 0.25, labor: 1.05, cities: ['Eindhoven', 'Amsterdam'], lat: 52.2, lon: 5.3, region: 'eu', growth: 0.0, tech: 1.1 },
  { id: 'JP', population: 124, income: 1.5, tax: 0.3, labor: 0.95, cities: ['Tokyo', 'Osaka', 'Kyoto'], lat: 36.5, lon: 138.5, region: 'as', growth: -0.01, tech: 1.1 },
  { id: 'KR', population: 52, income: 1.4, tax: 0.24, labor: 0.85, cities: ['Seoul', 'Suwon', 'Busan'], lat: 36.5, lon: 127.8, region: 'as', growth: 0.005, tech: 1.25 },
  { id: 'TW', population: 24, income: 1.3, tax: 0.2, labor: 0.7, cities: ['Hsinchu', 'Taipei', 'Taichung'], lat: 23.7, lon: 121, region: 'as', growth: 0.008, tech: 1.2 },
  { id: 'CN', population: 1410, income: 0.75, tax: 0.25, labor: 0.45, cities: ['Shenzhen', 'Shanghai', 'Beijing'], lat: 35, lon: 104, region: 'as', growth: 0.025, tech: 1.0 },
  { id: 'IN', population: 1430, income: 0.35, tax: 0.25, labor: 0.3, cities: ['Bengaluru', 'Hyderabad', 'Pune'], lat: 22, lon: 79, region: 'as', growth: 0.03, tech: 0.85 },
  { id: 'IL', population: 10, income: 1.6, tax: 0.23, labor: 1.0, cities: ['Haifa', 'Tel Aviv'], lat: 31.4, lon: 35, region: 'me', growth: 0.01, tech: 1.2 },
  { id: 'SE', population: 10, income: 1.8, tax: 0.21, labor: 1.05, cities: ['Stockholm', 'Gothenburg'], lat: 62, lon: 16, region: 'eu', growth: -0.002, tech: 1.1 },
  { id: 'CA', population: 40, income: 1.7, tax: 0.26, labor: 1.0, cities: ['Toronto', 'Vancouver', 'Ottawa'], lat: 56, lon: -106, region: 'na', growth: -0.002, tech: 1.05 },
  { id: 'BR', population: 216, income: 0.6, tax: 0.34, labor: 0.4, cities: ['São Paulo', 'Campinas'], lat: -10, lon: -52, region: 'sa', growth: 0.005, tech: 0.8 },
];

export const countryById = (id: string): CountryDef => COUNTRIES.find((c) => c.id === id) ?? (COUNTRIES[0] as CountryDef);

// ---------------------------------------------------------------- fictional competitors

export interface CompetitorDef {
  id: string;
  name: string;
  shortName: string;
  color: string;
  country: string;
  city: string;
  foundedYear: number;
  focus: CategoryId[];
  strategy: Strategy;
  /** Relative size at founding: drives starting cash, awareness and reputation. */
  size: number; // 0.2..1
  techLag: number;
  /** Part specialist: added on top of the selected number of core rivals. */
  parts?: boolean;
}

export const COMPETITORS: readonly CompetitorDef[] = [
  { id: 'vectra', name: 'Vectra Microsystems', shortName: 'VMX', color: '#3B82F6', country: 'US', city: 'San Jose', foundedYear: 1968, focus: ['cpu'], strategy: 'premium', size: 1, techLag: 0 },
  { id: 'helion', name: 'Helion Semiconductor', shortName: 'HLN', color: '#EF4444', country: 'US', city: 'Austin', foundedYear: 1969, focus: ['cpu', 'gpu'], strategy: 'budget', size: 0.7, techLag: 1 },
  { id: 'quantra', name: 'Quantra Graphics', shortName: 'QGX', color: '#22C55E', country: 'US', city: 'Santa Clara', foundedYear: 1993, focus: ['gpu'], strategy: 'performance', size: 0.6, techLag: 0 },
  { id: 'novabyte', name: 'Novabyte Computers', shortName: 'NBC', color: '#F59E0B', country: 'US', city: 'Austin', foundedYear: 1984, focus: ['desktop', 'laptop'], strategy: 'budget', size: 0.8, techLag: 1 },
  { id: 'ironleaf', name: 'Ironleaf Systems', shortName: 'ILS', color: '#14B8A6', country: 'TW', city: 'Taipei', foundedYear: 1976, focus: ['desktop', 'laptop'], strategy: 'gamer', size: 0.6, techLag: 1 },
  { id: 'zentrix', name: 'Zentrix Devices', shortName: 'ZTX', color: '#A855F7', country: 'JP', city: 'Tokyo', foundedYear: 1975, focus: ['desktop', 'laptop'], strategy: 'premium', size: 0.7, techLag: 1 },
  { id: 'aurora', name: 'Aurora Silicon', shortName: 'AUS', color: '#EC4899', country: 'KR', city: 'Suwon', foundedYear: 1985, focus: ['cpu'], strategy: 'efficiency', size: 0.4, techLag: 2 },
  { id: 'kestrel', name: 'Kestrel Computing', shortName: 'KST', color: '#0EA5E9', country: 'DE', city: 'Munich', foundedYear: 1979, focus: ['desktop', 'server'], strategy: 'enterprise', size: 0.5, techLag: 1 },
  { id: 'polaris', name: 'Polaris Digital', shortName: 'PLD', color: '#84CC16', country: 'CN', city: 'Shenzhen', foundedYear: 1990, focus: ['desktop', 'laptop', 'gpu'], strategy: 'aggressive', size: 0.5, techLag: 2 },
  { id: 'corvane', name: 'Corvane Technologies', shortName: 'CRV', color: '#F97316', country: 'GB', city: 'Cambridge', foundedYear: 1990, focus: ['cpu'], strategy: 'research', size: 0.35, techLag: 0 },
  { id: 'lumen', name: 'Lumen Circuitworks', shortName: 'LMC', color: '#EAB308', country: 'TW', city: 'Hsinchu', foundedYear: 1987, focus: ['gpu'], strategy: 'budget', size: 0.4, techLag: 2 },
  { id: 'obsidian', name: 'Obsidian Hardware', shortName: 'OBH', color: '#64748B', country: 'US', city: 'Seattle', foundedYear: 1998, focus: ['desktop', 'laptop'], strategy: 'gamer', size: 0.35, techLag: 1 },
  { id: 'stratos', name: 'Stratos Machines', shortName: 'STM', color: '#6366F1', country: 'US', city: 'Boston', foundedYear: 1982, focus: ['cpu', 'desktop', 'server'], strategy: 'enterprise', size: 0.55, techLag: 1 },
  { id: 'nimbus', name: 'Nimbus PC', shortName: 'NPC', color: '#06B6D4', country: 'NL', city: 'Eindhoven', foundedYear: 2004, focus: ['laptop', 'desktop'], strategy: 'efficiency', size: 0.3, techLag: 1 },
  { id: 'arclight', name: 'Arclight Graphics', shortName: 'ARC', color: '#D946EF', country: 'CA', city: 'Toronto', foundedYear: 1985, focus: ['gpu'], strategy: 'premium', size: 0.45, techLag: 1 },
  { id: 'tessara', name: 'Tessara Labs', shortName: 'TSL', color: '#10B981', country: 'IL', city: 'Haifa', foundedYear: 2012, focus: ['cpu', 'gpu'], strategy: 'research', size: 0.3, techLag: 0 },
  // Part specialists: always present in addition to the chosen number of core rivals.
  { id: 'mnemos', name: 'Mnemos Memory', shortName: 'MNM', color: '#F43F5E', country: 'KR', city: 'Seoul', foundedYear: 1983, focus: ['ram'], strategy: 'budget', size: 0.35, techLag: 0, parts: true },
  { id: 'ferrite', name: 'Ferrite Storage', shortName: 'FRS', color: '#78716C', country: 'US', city: 'Boston', foundedYear: 1979, focus: ['storage'], strategy: 'enterprise', size: 0.4, techLag: 0, parts: true },
  { id: 'pyxis', name: 'Pyxis Data', shortName: 'PYX', color: '#38BDF8', country: 'TW', city: 'Hsinchu', foundedYear: 2009, focus: ['storage', 'ram'], strategy: 'aggressive', size: 0.25, techLag: 0, parts: true },
  { id: 'voltaris', name: 'Voltaris Power', shortName: 'VLT', color: '#FACC15', country: 'TW', city: 'Taipei', foundedYear: 1984, focus: ['psu'], strategy: 'efficiency', size: 0.25, techLag: 0, parts: true },
  { id: 'frostline', name: 'Frostline Thermal', shortName: 'FRT', color: '#67E8F9', country: 'DE', city: 'Hamburg', foundedYear: 1994, focus: ['cooler'], strategy: 'premium', size: 0.2, techLag: 0, parts: true },
  { id: 'monolith', name: 'Monolith Chassis', shortName: 'MCH', color: '#A3A3A3', country: 'TW', city: 'Taichung', foundedYear: 1986, focus: ['case', 'psu'], strategy: 'budget', size: 0.25, techLag: 0, parts: true },
  { id: 'keystone', name: 'Keystone Mainboards', shortName: 'KMB', color: '#2DD4BF', country: 'TW', city: 'Taipei', foundedYear: 1986, focus: ['motherboard'], strategy: 'gamer', size: 0.35, techLag: 0, parts: true },
  { id: 'orbis', name: 'Orbis Electronics', shortName: 'ORB', color: '#FB923C', country: 'CN', city: 'Shenzhen', foundedYear: 1992, focus: ['motherboard', 'cooler', 'case'], strategy: 'aggressive', size: 0.3, techLag: 1, parts: true },
  // Peripheral specialists (phase 5).
  { id: 'vireo', name: 'Vireo Displays', shortName: 'VRD', color: '#8B5CF6', country: 'KR', city: 'Seoul', foundedYear: 1985, focus: ['monitor'], strategy: 'premium', size: 0.4, techLag: 0, parts: true },
  { id: 'lumora', name: 'Lumora Visual', shortName: 'LMV', color: '#FDE047', country: 'TW', city: 'Taipei', foundedYear: 1990, focus: ['monitor', 'webcam'], strategy: 'budget', size: 0.3, techLag: 1, parts: true },
  { id: 'tactis', name: 'Tactis Input', shortName: 'TCI', color: '#4ADE80', country: 'SE', city: 'Stockholm', foundedYear: 1981, focus: ['keyboard', 'mouse', 'webcam'], strategy: 'efficiency', size: 0.35, techLag: 0, parts: true },
  { id: 'kinetiq', name: 'Kinetiq Gear', shortName: 'KNQ', color: '#F87171', country: 'US', city: 'Irvine', foundedYear: 2000, focus: ['keyboard', 'mouse', 'headset', 'gamepad'], strategy: 'gamer', size: 0.3, techLag: 0, parts: true },
  { id: 'sonaris', name: 'Sonaris Audio', shortName: 'SNA', color: '#C084FC', country: 'NL', city: 'Amsterdam', foundedYear: 1982, focus: ['headset', 'speakers', 'microphone'], strategy: 'premium', size: 0.3, techLag: 0, parts: true },
  { id: 'echofield', name: 'Echofield', shortName: 'ECF', color: '#2563EB', country: 'US', city: 'Chicago', foundedYear: 2009, focus: ['microphone', 'headset'], strategy: 'aggressive', size: 0.2, techLag: 0, parts: true },
];

// ---------------------------------------------------------------- offices

export interface OfficeDef {
  level: number;
  key: string;
  capacity: number;
  /** Monthly rent, year-2000 USD. */
  rent: number;
  research: number; // RP multiplier
  productivity: number; // dev speed multiplier
  /** Parallel research projects allowed. */
  labs: number;
}

export const OFFICES: readonly OfficeDef[] = [
  { level: 0, key: 'homeOffice', capacity: 3, rent: 0, research: 0.9, productivity: 0.9, labs: 1 },
  { level: 1, key: 'garage', capacity: 6, rent: 800, research: 0.95, productivity: 0.95, labs: 1 },
  { level: 2, key: 'smallOffice', capacity: 12, rent: 3500, research: 1, productivity: 1, labs: 2 },
  { level: 3, key: 'coworking', capacity: 20, rent: 7000, research: 1, productivity: 1.02, labs: 2 },
  { level: 4, key: 'officeFloor', capacity: 40, rent: 16000, research: 1.05, productivity: 1.05, labs: 3 },
  { level: 5, key: 'corporateOffice', capacity: 80, rent: 38000, research: 1.08, productivity: 1.08, labs: 3 },
  { level: 6, key: 'researchCenter', capacity: 150, rent: 80000, research: 1.2, productivity: 1.08, labs: 4 },
  { level: 7, key: 'regionalHq', capacity: 300, rent: 170000, research: 1.2, productivity: 1.12, labs: 5 },
  { level: 8, key: 'tower', capacity: 600, rent: 360000, research: 1.25, productivity: 1.15, labs: 6 },
  { level: 9, key: 'campus', capacity: 1200, rent: 750000, research: 1.35, productivity: 1.2, labs: 7 },
  { level: 10, key: 'globalHq', capacity: 3000, rent: 1_800_000, research: 1.45, productivity: 1.25, labs: 8 },
];

// ---------------------------------------------------------------- banks

export interface BankDef {
  id: string;
  name: string;
  /** Spread over the central rate. */
  spread: number;
  /** Max loan relative to the computed credit limit. */
  appetite: number;
  terms: number[];
}

export const BANKS: readonly BankDef[] = [
  { id: 'meridian', name: 'Meridian Trust', spread: 0.025, appetite: 0.8, terms: [12, 24, 36] },
  { id: 'northgate', name: 'Northgate Capital', spread: 0.04, appetite: 1.2, terms: [12, 24, 36, 60] },
  { id: 'atlas', name: 'Atlas Commerce Bank', spread: 0.055, appetite: 1.6, terms: [6, 12, 24] },
];

// ---------------------------------------------------------------- tuning

export const DIFFICULTY: Record<Difficulty, { demand: number; cost: number; aiAggression: number; startCash: number }> = {
  easy: { demand: 1.2, cost: 0.92, aiAggression: 0.7, startCash: 1.5 },
  normal: { demand: 1, cost: 1, aiAggression: 1, startCash: 1 },
  hard: { demand: 0.9, cost: 1.08, aiAggression: 1.2, startCash: 0.75 },
  expert: { demand: 0.8, cost: 1.15, aiAggression: 1.4, startCash: 0.5 },
};

export const START_YEARS = [1980, 1990, 2000, 2005, 2010, 2015, 2020, 2025] as const;
export const START_CAPITAL = [250_000, 1_000_000, 5_000_000, 20_000_000] as const;

export const SPECIALIZATION_BONUS: Record<Specialization, { techCategory?: string; cashMult: number }> = {
  cpu: { techCategory: 'cpu', cashMult: 1 },
  gpu: { techCategory: 'gpu', cashMult: 1 },
  pc: { techCategory: 'systems', cashMult: 1.2 },
  semiconductor: { techCategory: 'semiconductor', cashMult: 1 },
  general: { cashMult: 1.1 },
};

/** Salary per year in year-2000 USD at skill 50, per department. */
export const BASE_SALARY: Record<string, number> = {
  research: 62_000,
  engineering: 66_000,
  marketing: 50_000,
  operations: 42_000,
};

export const FIRST_NAMES = [
  'Ada', 'Alan', 'Ayşe', 'Mehmet', 'Elif', 'Can', 'Deniz', 'Zeynep', 'Emre', 'Selin', 'Kerem', 'Ece', 'Lena', 'Jonas', 'Mia', 'Noah',
  'Sofia', 'Lucas', 'Yuki', 'Haruto', 'Min-jun', 'Seo-yeon', 'Wei', 'Lin', 'Arjun', 'Priya', 'Omar', 'Layla', 'Mateo', 'Valentina',
  'Erik', 'Astrid', 'Noor', 'Daniel', 'Grace', 'Henry', 'Clara', 'Felix', 'Ines', 'Kai', 'Leila', 'Marco', 'Nadia', 'Oscar', 'Rina',
];
export const LAST_NAMES = [
  'Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Aydın', 'Öztürk', 'Arslan', 'Doğan', 'Koç', 'Weber', 'Fischer', 'Novak', 'Larsen',
  'Tanaka', 'Sato', 'Kim', 'Park', 'Chen', 'Wang', 'Sharma', 'Patel', 'Haddad', 'Silva', 'Costa', 'Rossi', 'Martin', 'Dubois',
  'Andersson', 'Berg', 'Cohen', 'Levi', 'Murphy', 'Walsh', 'Novák', 'Horvat', 'Ivanova', 'Morales', 'Reyes', 'Nakamura',
];

/** Historical recessions forced in historical mode: [year, month, durationMonths]. */
export const HISTORICAL_SHOCKS: ReadonlyArray<[number, number, number]> = [
  [1982, 1, 10],
  [1991, 1, 8],
  [2001, 4, 8],
  [2008, 10, 14],
  [2020, 3, 4],
];
