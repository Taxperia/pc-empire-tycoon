/**
 * Peripherals (phase 5): monitors, keyboards, mice, headsets, microphones, webcams, speakers and
 * gamepads. Like PC parts they are described by a field schema that drives the editor, validation
 * and the automatic designer. Most components are bought from suppliers, so options open up by
 * year; the defining technologies (panel types, switches, sensors, wireless) need research.
 */
import { clamp } from '../core/math';
import type {
  GamepadSpec, HeadsetSpec, KeyboardSpec, MicrophoneSpec, MonitorSpec, MouseSpec, PeripheralCategory, PeripheralSpec, SpeakersSpec, WebcamSpec,
} from '../core/types';
import type { Capabilities } from './capabilities';
import type { DesignContext, DesignIssue } from './cpu';
import type { Tier } from './designs';
import { bool, designFields, feat, finish, normalizeFields, validateFields, vals, type FieldDef, type OptionDef, type Result } from './parts';

export const PERIPHERAL_STEPS = ['identity', 'design', 'features', 'review'] as const;

const since = (year: number, list: Array<[string | number, number]>): OptionDef[] => list.filter(([, y]) => year >= y).map(([value]) => ({ value }));
const until = (year: number, list: Array<[string | number, number, number]>): OptionDef[] =>
  list.filter(([, from, to]) => year >= from && year < to).map(([value]) => ({ value }));
const boolSince = (from: number, requires?: ReturnType<typeof feat>) => (_s: unknown, year: number): OptionDef[] =>
  year >= from ? [{ value: false }, { value: true, requires }] : [{ value: false }];
const connections = (): OptionDef[] => [{ value: 'wired' }, { value: 'wireless24', requires: feat('wireless-24') }, { value: 'bluetooth', requires: feat('bluetooth') }];
const wireless = (c: string) => c === 'wireless24' || c === 'bluetooth';

type Fields<S> = readonly FieldDef<S>[];

const MONITOR: Fields<MonitorSpec> = [
  { key: 'sizeIn', step: 'design', control: 'select', format: 'inch', options: (_s, y) => until(y, [[12, 1978, 1995], [14, 1978, 2005], [15, 1985, 2010], [17, 1990, 2015], [19, 1995, 2100], [21.5, 2008, 2100], [24, 2005, 2100], [27, 2009, 2100], [32, 2012, 2100], [34, 2015, 2100], [49, 2018, 2100]]), tierShare: [0.3, 0.5, 0.6, 0.8] },
  { key: 'aspect', step: 'design', control: 'segmented', format: 'raw', options: (_s, y) => until(y, [['16:9', 2006, 2100], ['4:3', 1978, 2011], ['21:9', 2013, 2100], ['32:9', 2018, 2100]]), tierShare: [0, 0, 0, 0] },
  { key: 'panel', step: 'design', control: 'segmented', format: 'key', options: (_s, y) => [...until(y, [['crt', 1978, 2009]]), { value: 'tn', requires: feat('lcd') }, { value: 'va', requires: feat('panel-va') }, { value: 'ips', requires: feat('monitor-ips') }, { value: 'oled', requires: feat('monitor-oled') }, { value: 'miniled', requires: feat('mini-led') }], tierShare: [0.2, 0.5, 0.6, 0.85] },
  { key: 'resolution', step: 'design', control: 'segmented', format: 'key', options: (_s, y) => until(y, [['vga', 1978, 1996], ['xga', 1990, 2008], ['sxga', 1998, 2012], ['fhd', 2006, 2100], ['qhd', 2010, 2100], ['uhd', 2013, 2100], ['5k', 2015, 2100]]), tierShare: [0.3, 0.5, 0.6, 0.9] },
  { key: 'refreshHz', step: 'design', control: 'segmented', format: 'hz', options: (_s, y) => since(y, [[60, 1978], [75, 1990], [120, 2010], [144, 2012], [240, 2017], [360, 2020], [500, 2023]]), tierShare: [0, 0.2, 1, 0.2] },
  { key: 'stand', step: 'design', control: 'segmented', format: 'key', options: () => vals(['basic', 'tilt', 'height']), tierShare: [0, 0.5, 1, 1] },
  { key: 'hdr', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('hdr')), tierShare: [0, 0, 1, 1] },
  { key: 'adaptiveSync', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('adaptive-sync')), tierShare: [0, 1, 1, 1] },
  { key: 'curved', step: 'features', control: 'toggle', format: 'raw', options: boolSince(2013), tierShare: [0, 0, 1, 0] },
  { key: 'usbC', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('usbc-pd')), tierShare: [0, 0, 0, 1] },
  { key: 'speakers', step: 'features', control: 'toggle', format: 'raw', options: bool(), tierShare: [1, 1, 0, 0] },
  { key: 'vesa', step: 'features', control: 'toggle', format: 'raw', options: bool(), tierShare: [0, 1, 1, 1] },
  { key: 'kvm', step: 'features', control: 'toggle', format: 'raw', options: boolSince(2019), tierShare: [0, 0, 0, 1] },
];

const KEYBOARD: Fields<KeyboardSpec> = [
  { key: 'switchType', step: 'design', control: 'segmented', format: 'key', options: () => [{ value: 'membrane' }, { value: 'mechanical' }, { value: 'optical', requires: feat('optical-switch') }, { value: 'hall', requires: feat('hall-effect') }], tierShare: [0, 0.34, 0.67, 0.34] },
  { key: 'switchFeel', step: 'design', control: 'segmented', format: 'key', options: () => vals(['linear', 'tactile', 'clicky']), visible: (s) => s.switchType !== 'membrane', tierShare: [0, 0.5, 0, 0.5] },
  { key: 'layout', step: 'design', control: 'segmented', format: 'key', options: (_s, y) => since(y, [['full', 1978], ['tkl', 1985], ['75', 2015], ['65', 2015], ['60', 2010]]), tierShare: [0, 0, 0.25, 0] },
  { key: 'keycaps', step: 'design', control: 'segmented', format: 'key', options: () => vals(['abs', 'pbt']), tierShare: [0, 0, 1, 1] },
  { key: 'caseMat', step: 'design', control: 'segmented', format: 'key', options: () => vals(['plastic', 'aluminum']), tierShare: [0, 0, 0, 1] },
  { key: 'connection', step: 'design', control: 'segmented', format: 'key', options: connections, tierShare: [0, 0.5, 0, 1] },
  { key: 'pollingHz', step: 'design', control: 'segmented', format: 'hz', options: (_s, y) => since(y, [[125, 1978], [500, 2005], [1000, 2008], [8000, 2021]]), tierShare: [0, 0.34, 1, 0.34] },
  { key: 'hotSwap', step: 'features', control: 'toggle', format: 'raw', options: boolSince(2018), visible: (s) => s.switchType !== 'membrane', tierShare: [0, 0, 1, 1] },
  { key: 'rapidTrigger', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('hall-effect')), visible: (s) => s.switchType === 'hall', tierShare: [0, 0, 1, 0] },
  { key: 'gasket', step: 'features', control: 'toggle', format: 'raw', options: boolSince(2019), visible: (s) => s.switchType !== 'membrane', tierShare: [0, 0, 1, 1] },
  { key: 'macroKeys', step: 'features', control: 'toggle', format: 'raw', options: bool(), tierShare: [0, 0, 1, 0] },
  { key: 'mediaKeys', step: 'features', control: 'toggle', format: 'raw', options: bool(), tierShare: [0, 1, 1, 1] },
  { key: 'wristRest', step: 'features', control: 'toggle', format: 'raw', options: bool(), tierShare: [0, 0, 0, 1] },
  { key: 'rgb', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('rgb')), tierShare: [0, 0, 1, 0] },
];

export const maxMouseDpi = (year: number): number => clamp(400 * 1.25 ** (year - 1995), 400, 44000);
const MOUSE: Fields<MouseSpec> = [
  { key: 'sensor', step: 'design', control: 'segmented', format: 'key', options: () => [{ value: 'ball' }, { value: 'optical', requires: feat('optical-mouse') }, { value: 'laser', requires: feat('laser-mouse') }], tierShare: [0.5, 0.5, 0.5, 1] },
  { key: 'dpi', step: 'design', control: 'select', format: 'raw', options: (s, y) => vals([200, 400, 800, 1600, 3200, 6400, 12000, 16000, 26000, 32000, 44000].filter((d) => d <= (s.sensor === 'ball' ? 400 : maxMouseDpi(y)))), tierShare: [0.3, 0.5, 1, 0.7] },
  { key: 'pollingHz', step: 'design', control: 'segmented', format: 'hz', options: (_s, y) => since(y, [[125, 1978], [500, 2004], [1000, 2006], [4000, 2021], [8000, 2022]]), tierShare: [0, 0.34, 1, 0.34] },
  { key: 'buttons', step: 'design', control: 'segmented', format: 'raw', options: (_s, y) => since(y, [[2, 1978], [3, 1985], [5, 1999], [7, 2004], [12, 2008]]), tierShare: [0.25, 0.5, 0.5, 1] },
  { key: 'weightG', step: 'design', control: 'segmented', format: 'raw', options: (_s, y) => since(y, [[120, 1978], [100, 1978], [80, 1995], [60, 2019], [50, 2021]]), tierShare: [0, 0.34, 1, 0.34] },
  { key: 'shape', step: 'design', control: 'segmented', format: 'key', options: () => vals(['ambi', 'ergo']), tierShare: [0, 1, 0, 1] },
  { key: 'connection', step: 'design', control: 'segmented', format: 'key', options: connections, tierShare: [0, 0.5, 0.5, 0.5] },
  { key: 'opticalSwitches', step: 'features', control: 'toggle', format: 'raw', options: boolSince(2019), tierShare: [0, 0, 1, 0] },
  { key: 'ptfeSkates', step: 'features', control: 'toggle', format: 'raw', options: bool(), tierShare: [0, 0, 1, 1] },
  { key: 'adjustableWeight', step: 'features', control: 'toggle', format: 'raw', options: boolSince(2005), tierShare: [0, 0, 0, 1] },
  { key: 'rgb', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('rgb')), tierShare: [0, 0, 1, 0] },
];

const HEADSET: Fields<HeadsetSpec> = [
  { key: 'driverMm', step: 'design', control: 'segmented', format: 'mm', options: () => vals([30, 40, 50, 53]), tierShare: [0, 0.34, 0.67, 1] },
  { key: 'connection', step: 'design', control: 'segmented', format: 'key', options: (_s, y) => [{ value: 'analog' }, ...since(y, [['usb', 1998]]), { value: 'wireless24', requires: feat('wireless-24') }, { value: 'bluetooth', requires: feat('bluetooth') }], tierShare: [0, 0.34, 0.67, 0.67] },
  { key: 'mic', step: 'design', control: 'segmented', format: 'key', options: () => vals(['none', 'boom', 'detachable']), tierShare: [0.5, 0.5, 1, 0] },
  { key: 'material', step: 'design', control: 'segmented', format: 'key', options: () => vals(['plastic', 'aluminum']), tierShare: [0, 0, 1, 1] },
  { key: 'earpads', step: 'design', control: 'segmented', format: 'key', options: () => vals(['leatherette', 'velour', 'memory']), tierShare: [0, 0.5, 1, 1] },
  { key: 'batteryH', step: 'features', control: 'segmented', format: 'raw', options: () => vals([10, 20, 30, 50, 80]), visible: (s) => wireless(s.connection), tierShare: [0.25, 0.5, 0.5, 1] },
  { key: 'anc', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('anc')), tierShare: [0, 0, 0, 1] },
  { key: 'surround', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('virtual-surround')), tierShare: [0, 0, 1, 0] },
  { key: 'rgb', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('rgb')), tierShare: [0, 0, 1, 0] },
];

const MICROPHONE: Fields<MicrophoneSpec> = [
  { key: 'capsule', step: 'design', control: 'segmented', format: 'key', options: () => vals(['dynamic', 'condenser']), tierShare: [0, 1, 1, 1] },
  { key: 'pattern', step: 'design', control: 'segmented', format: 'key', options: (_s, y) => since(y, [['cardioid', 1978], ['omni', 1978], ['multi', 2009]]), tierShare: [0, 0, 0.5, 1] },
  { key: 'sampleKHz', step: 'design', control: 'segmented', format: 'raw', options: (_s, y) => since(y, [[44, 1978], [48, 1995], [96, 2010], [192, 2015]]), tierShare: [0, 0.34, 0.67, 1] },
  { key: 'bitDepth', step: 'design', control: 'segmented', format: 'raw', options: (_s, y) => since(y, [[16, 1978], [24, 2005], [32, 2019]]), tierShare: [0, 0.5, 1, 1] },
  { key: 'connection', step: 'design', control: 'segmented', format: 'key', options: (_s, y) => [{ value: 'analog' }, ...since(y, [['usb', 1998]]), { value: 'xlr' }], tierShare: [0.5, 0.5, 0.5, 1] },
  { key: 'stand', step: 'design', control: 'segmented', format: 'key', options: () => vals(['desk', 'boom']), tierShare: [0, 0, 1, 1] },
  { key: 'popFilter', step: 'features', control: 'toggle', format: 'raw', options: bool(), tierShare: [0, 1, 1, 1] },
  { key: 'shockMount', step: 'features', control: 'toggle', format: 'raw', options: bool(), tierShare: [0, 0, 1, 1] },
  { key: 'monitorJack', step: 'features', control: 'toggle', format: 'raw', options: bool(), tierShare: [0, 1, 1, 1] },
];

const WEBCAM: Fields<WebcamSpec> = [
  { key: 'resolution', step: 'design', control: 'segmented', format: 'key', options: (_s, y) => until(y, [['vga', 2000, 2012], ['hd', 2006, 2100], ['fhd', 2010, 2100], ['qhd', 2017, 2100], ['uhd', 2018, 2100]]), tierShare: [0.2, 0.5, 0.75, 1] },
  { key: 'fps', step: 'design', control: 'segmented', format: 'raw', options: (_s, y) => since(y, [[15, 2000], [30, 2000], [60, 2015]]), tierShare: [0.5, 0.5, 1, 1] },
  { key: 'sensor', step: 'design', control: 'segmented', format: 'key', options: () => vals(['small', 'medium', 'large']), tierShare: [0, 0.5, 1, 1] },
  { key: 'fovDeg', step: 'design', control: 'segmented', format: 'raw', options: () => vals([60, 78, 90]), tierShare: [0, 0.5, 1, 0.5] },
  { key: 'mic', step: 'design', control: 'segmented', format: 'key', options: () => vals(['none', 'mono', 'stereo']), tierShare: [0.5, 0.5, 1, 1] },
  { key: 'autofocus', step: 'features', control: 'toggle', format: 'raw', options: boolSince(2008), tierShare: [0, 1, 1, 1] },
  { key: 'hdr', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('hdr')), tierShare: [0, 0, 1, 1] },
  { key: 'privacyShutter', step: 'features', control: 'toggle', format: 'raw', options: boolSince(2015), tierShare: [1, 1, 1, 1] },
  { key: 'lowLight', step: 'features', control: 'toggle', format: 'raw', options: boolSince(2016), tierShare: [0, 0, 1, 1] },
];

const SPEAKERS: Fields<SpeakersSpec> = [
  { key: 'channels', step: 'design', control: 'segmented', format: 'raw', options: (_s, y) => since(y, [['2.0', 1978], ['2.1', 1995], ['5.1', 2000]]), tierShare: [0, 0.5, 1, 0.5] },
  { key: 'watts', step: 'design', control: 'segmented', format: 'w', options: () => vals([5, 10, 20, 40, 80, 150]), tierShare: [0, 0.34, 0.67, 0.85] },
  { key: 'driverMm', step: 'design', control: 'segmented', format: 'mm', options: () => vals([50, 75, 100, 130]), tierShare: [0, 0.34, 0.67, 1] },
  { key: 'connection', step: 'design', control: 'segmented', format: 'key', options: (_s, y) => [{ value: 'analog' }, ...since(y, [['usb', 1998]]), { value: 'bluetooth', requires: feat('bluetooth') }], tierShare: [0, 0, 0.5, 1] },
  { key: 'material', step: 'design', control: 'segmented', format: 'key', options: () => vals(['plastic', 'wood']), tierShare: [0, 0, 0, 1] },
  { key: 'rgb', step: 'features', control: 'toggle', format: 'raw', options: bool(feat('rgb')), tierShare: [0, 0, 1, 0] },
];

const GAMEPAD: Fields<GamepadSpec> = [
  { key: 'layout', step: 'design', control: 'segmented', format: 'key', options: () => vals(['classic', 'offset']), tierShare: [0, 0, 1, 0] },
  { key: 'sticks', step: 'design', control: 'segmented', format: 'key', options: () => [{ value: 'potentiometer' }, { value: 'hall', requires: feat('hall-effect') }], tierShare: [0, 0, 1, 1] },
  { key: 'rumble', step: 'design', control: 'segmented', format: 'key', options: (_s, y) => since(y, [['none', 1978], ['basic', 1997], ['hd', 2017]]), tierShare: [0.5, 0.5, 1, 1] },
  { key: 'connection', step: 'design', control: 'segmented', format: 'key', options: connections, tierShare: [0, 0.5, 0.5, 1] },
  { key: 'pollingHz', step: 'design', control: 'segmented', format: 'hz', options: (_s, y) => since(y, [[125, 1978], [250, 2005], [500, 2015], [1000, 2019]]), tierShare: [0, 0.34, 1, 1] },
  { key: 'batteryH', step: 'features', control: 'segmented', format: 'raw', options: () => vals([8, 15, 25, 40]), visible: (s) => wireless(s.connection), tierShare: [0.25, 0.5, 0.5, 1] },
  { key: 'triggerStops', step: 'features', control: 'toggle', format: 'raw', options: boolSince(2019), tierShare: [0, 0, 1, 1] },
  { key: 'backButtons', step: 'features', control: 'toggle', format: 'raw', options: boolSince(2015), tierShare: [0, 0, 1, 1] },
  { key: 'textured', step: 'features', control: 'toggle', format: 'raw', options: bool(), tierShare: [0, 1, 1, 1] },
];

export const PERIPHERAL_FIELDS = {
  monitor: MONITOR, keyboard: KEYBOARD, mouse: MOUSE, headset: HEADSET, microphone: MICROPHONE, webcam: WEBCAM, speakers: SPEAKERS, gamepad: GAMEPAD,
} as const satisfies { [K in PeripheralCategory]: Fields<Extract<PeripheralSpec, { kind: K }>> };

/** Schema of one peripheral, typed loosely for generic callers (editor, validation). */
export const peripheralFields = (cat: PeripheralCategory): Fields<PeripheralSpec> => PERIPHERAL_FIELDS[cat] as unknown as Fields<PeripheralSpec>;

export const isPeripheralCategory = (c: string): c is PeripheralCategory => c in PERIPHERAL_FIELDS;

export function defaultPeripheralSpec(cat: PeripheralCategory): PeripheralSpec {
  switch (cat) {
    case 'monitor':
      return { kind: 'monitor', sizeIn: 14, aspect: '4:3', panel: 'crt', resolution: 'vga', refreshHz: 60, hdr: false, adaptiveSync: false, curved: false, usbC: false, speakers: false, stand: 'basic', vesa: false, kvm: false };
    case 'keyboard':
      return { kind: 'keyboard', switchType: 'membrane', switchFeel: 'tactile', layout: 'full', keycaps: 'abs', caseMat: 'plastic', connection: 'wired', pollingHz: 125, hotSwap: false, rapidTrigger: false, gasket: false, macroKeys: false, mediaKeys: false, wristRest: false, rgb: false };
    case 'mouse':
      return { kind: 'mouse', sensor: 'ball', dpi: 400, pollingHz: 125, buttons: 2, weightG: 100, shape: 'ambi', connection: 'wired', opticalSwitches: false, ptfeSkates: false, adjustableWeight: false, rgb: false };
    case 'headset':
      return { kind: 'headset', driverMm: 40, connection: 'analog', mic: 'boom', anc: false, surround: false, batteryH: 20, material: 'plastic', earpads: 'leatherette', rgb: false };
    case 'microphone':
      return { kind: 'microphone', capsule: 'dynamic', pattern: 'cardioid', sampleKHz: 48, bitDepth: 16, connection: 'usb', popFilter: false, shockMount: false, stand: 'desk', monitorJack: false };
    case 'webcam':
      return { kind: 'webcam', resolution: 'vga', fps: 30, sensor: 'small', autofocus: false, hdr: false, fovDeg: 60, mic: 'mono', privacyShutter: false, lowLight: false };
    case 'speakers':
      return { kind: 'speakers', channels: '2.0', watts: 10, driverMm: 75, connection: 'analog', material: 'plastic', rgb: false };
    case 'gamepad':
      return { kind: 'gamepad', layout: 'classic', sticks: 'potentiometer', rumble: 'none', triggerStops: false, connection: 'wired', pollingHz: 125, backButtons: false, batteryH: 15, textured: false };
  }
}

export const normalizePeripheral = (spec: PeripheralSpec, caps: Capabilities, year: number): PeripheralSpec => normalizeFields(peripheralFields(spec.kind), spec, caps, year);

export function designPeripheral(cat: PeripheralCategory, caps: Capabilities, tier: Tier, ctx: DesignContext): PeripheralSpec | null {
  if (!caps.categories.has(cat)) return null;
  return designFields(peripheralFields(cat), defaultPeripheralSpec(cat), caps, tier, ctx.year);
}

export function validatePeripheral(spec: PeripheralSpec, caps: Capabilities, year: number): DesignIssue[] {
  const issues = validateFields(peripheralFields(spec.kind), spec, caps, year);
  if (spec.kind === 'monitor' && spec.panel === 'crt' && (spec.curved || spec.hdr || spec.usbC)) issues.push({ level: 'error', key: 'issue.crtFeatures' });
  if (spec.kind === 'monitor' && spec.panel === 'oled') issues.push({ level: 'warning', key: 'issue.oledBurnIn' });
  return issues;
}

// ---------------------------------------------------------------- calculators

const MEGAPIXELS: Record<MonitorSpec['resolution'], number> = { vga: 0.31, xga: 0.79, sxga: 1.31, fhd: 2.07, qhd: 3.69, uhd: 8.29, '5k': 14.7 };
const PANEL: Record<MonitorSpec['panel'], { img: number; motion: number; cost: number; power: number }> = {
  crt: { img: 0.6, motion: 1, cost: 1, power: 2.5 },
  tn: { img: 0.55, motion: 0.9, cost: 0.8, power: 1 },
  va: { img: 0.75, motion: 0.7, cost: 0.9, power: 1 },
  ips: { img: 0.9, motion: 0.85, cost: 1.1, power: 1.05 },
  oled: { img: 1.2, motion: 1.3, cost: 2.6, power: 0.9 },
  miniled: { img: 1.1, motion: 0.9, cost: 2, power: 1.3 },
};
/** Flat panels started expensive and got much cheaper; tubes did not. */
const lcdEra = (year: number): number => Math.max(0.35, 3 * 0.9 ** (year - 1997));

function computeMonitor(s: MonitorSpec, ctx: DesignContext): Result {
  const p = PANEL[s.panel];
  const mp = MEGAPIXELS[s.resolution];
  const image = 300 * p.img * mp ** 0.35 * (s.sizeIn / 24) ** 0.3 * (s.hdr ? 1.15 : 1) * (s.curved ? 1.02 : 1);
  const speed = 250 * (s.refreshHz / 60) ** 0.6 * p.motion * (s.adaptiveSync ? 1.1 : 1);
  const ergo = 200 + { basic: 0, tilt: 80, height: 200 }[s.stand] + (s.vesa ? 60 : 0) + (s.usbC ? 120 : 0) + (s.kvm ? 80 : 0) + (s.speakers ? 40 : 0);
  const panelCost = (20 + s.sizeIn ** 2 * 0.12) * p.cost * mp ** 0.3 * (s.refreshHz / 60) ** 0.3 * (s.panel === 'crt' ? 1 : lcdEra(ctx.year)) * (s.aspect === '32:9' ? 1.6 : s.aspect === '21:9' ? 1.25 : 1);
  const extras = (s.hdr ? 15 : 0) + (s.adaptiveSync ? 5 : 0) + (s.curved ? 10 : 0) + (s.usbC ? 20 : 0) + (s.speakers ? 6 : 0) + { basic: 0, tilt: 4, height: 15 }[s.stand] + (s.vesa ? 2 : 0) + (s.kvm ? 12 : 0);
  return finish(ctx, { monImage: image, monSpeed: speed, monErgo: ergo }, {
    cost: (panelCost + extras + 8) * ctx.priceIndex * ctx.materialCost,
    power: 10 + s.sizeIn ** 2 * 0.035 * p.power,
    thermal: s.panel === 'crt' ? 60 : 90,
    durability: 75 - (s.panel === 'oled' ? 10 : 0) + (s.stand === 'height' ? 3 : 0),
    quality: ctx.quality + (s.stand === 'height' ? 3 : 0),
    devDays: 40,
    difficulty: 15 + (s.panel === 'oled' || s.panel === 'miniled' ? 20 : 0) + (s.refreshHz >= 240 ? 10 : 0),
  });
}

const SWITCH_FEEL: Record<KeyboardSpec['switchType'], number> = { membrane: 0.6, mechanical: 1, optical: 1, hall: 1.05 };
const SWITCH_SPEED: Record<KeyboardSpec['switchType'], number> = { membrane: 0.7, mechanical: 1, optical: 1.2, hall: 1.25 };
const SWITCH_COST: Record<KeyboardSpec['switchType'], number> = { membrane: 6, mechanical: 25, optical: 30, hall: 45 };
const LAYOUT_SIZE: Record<KeyboardSpec['layout'], number> = { full: 1, tkl: 0.87, '75': 0.8, '65': 0.72, '60': 0.65 };
const LINK_SPEED: Record<string, number> = { wired: 1, analog: 1, usb: 1, xlr: 1, wireless24: 0.97, bluetooth: 0.8 };

function computeKeyboard(s: KeyboardSpec, ctx: DesignContext): Result {
  const feel = 300 * SWITCH_FEEL[s.switchType] * (s.keycaps === 'pbt' ? 1.1 : 1) * (s.caseMat === 'aluminum' ? 1.08 : 1) * (s.gasket ? 1.1 : 1);
  const speed = 300 * (s.pollingHz / 125) ** 0.25 * SWITCH_SPEED[s.switchType] * (s.rapidTrigger ? 1.15 : 1) * (LINK_SPEED[s.connection] ?? 1);
  const features = 200 + { full: 120, tkl: 60, '75': 70, '65': 40, '60': 20 }[s.layout] + (s.macroKeys ? 80 : 0) + (s.mediaKeys ? 60 : 0) + (s.wristRest ? 40 : 0) + (s.rgb ? 60 : 0) + (s.hotSwap ? 60 : 0) + (s.connection !== 'wired' ? 80 : 0);
  const cost = SWITCH_COST[s.switchType] * LAYOUT_SIZE[s.layout] + (s.keycaps === 'pbt' ? 6 : 0) + (s.caseMat === 'aluminum' ? 25 : 0) + (s.gasket ? 6 : 0) +
    { wired: 0, wireless24: 8, bluetooth: 6 }[s.connection] + (s.pollingHz >= 8000 ? 4 : 0) + (s.hotSwap ? 5 : 0) + (s.macroKeys ? 3 : 0) + (s.mediaKeys ? 2 : 0) + (s.wristRest ? 5 : 0) + (s.rgb ? 6 : 0) + 4;
  return finish(ctx, { kbFeel: feel, kbSpeed: speed, kbFeatures: features }, {
    cost: cost * ctx.priceIndex * ctx.materialCost,
    power: 0.5 + (s.rgb ? 2 : 0),
    thermal: 100,
    durability: 60 + (s.switchType === 'membrane' ? 0 : 20) + (s.keycaps === 'pbt' ? 5 : 0) + (s.caseMat === 'aluminum' ? 5 : 0),
    quality: ctx.quality + (s.gasket ? 3 : 0),
    devDays: 25,
    difficulty: 10 + (s.switchType === 'hall' ? 15 : 0) + (s.caseMat === 'aluminum' ? 10 : 0),
  });
}

function computeMouse(s: MouseSpec, ctx: DesignContext): Result {
  const sensorF = { ball: 0.4, optical: 1, laser: 0.95 }[s.sensor];
  const aim = 300 * (s.dpi / 800) ** 0.2 * sensorF * (s.pollingHz / 125) ** 0.15 * (100 / s.weightG) ** 0.4 * (s.ptfeSkates ? 1.05 : 1) * (s.opticalSwitches ? 1.04 : 1) * (LINK_SPEED[s.connection] ?? 1);
  const comfort = 300 * (s.shape === 'ergo' ? 1.25 : 1) * (1 - Math.abs(s.weightG - 85) / 200) + s.buttons * 15 + (s.adjustableWeight ? 30 : 0) + (s.connection !== 'wired' ? 40 : 0);
  const cost = { ball: 3, optical: 6, laser: 9 }[s.sensor] * (s.dpi / 1600) ** 0.15 + (s.pollingHz > 1000 ? 4 : 0) + s.buttons * 0.6 + (s.weightG < 70 ? 8 : 0) +
    { wired: 0, wireless24: 6, bluetooth: 5 }[s.connection] + (s.opticalSwitches ? 3 : 0) + (s.ptfeSkates ? 2 : 0) + (s.adjustableWeight ? 4 : 0) + (s.rgb ? 3 : 0) + 3;
  return finish(ctx, { mouseAim: aim, mouseComfort: comfort }, {
    cost: cost * ctx.priceIndex * ctx.materialCost,
    power: 0.3 + (s.rgb ? 0.7 : 0),
    thermal: 100,
    durability: 60 + (s.opticalSwitches ? 15 : 0) + (s.sensor === 'ball' ? -10 : 5),
    quality: ctx.quality,
    devDays: 22,
    difficulty: 10 + (s.weightG <= 60 ? 15 : 0),
  });
}

function computeHeadset(s: HeadsetSpec, ctx: DesignContext): Result {
  const wl = wireless(s.connection);
  const sound = 300 * (s.driverMm / 40) ** 0.5 * (s.material === 'aluminum' ? 1.05 : 1) * (s.anc ? 1.1 : 1) * (s.connection === 'bluetooth' ? 0.92 : 1) * (s.earpads === 'memory' ? 1.03 : 1);
  const comfort = 250 + { leatherette: 0, velour: 60, memory: 100 }[s.earpads] + (s.material === 'aluminum' ? -20 : 0) + { none: 0, boom: 40, detachable: 60 }[s.mic] + (s.surround ? 60 : 0) + (wl ? 80 + s.batteryH * 1.5 : 0);
  const cost = s.driverMm * 0.15 + { analog: 0, usb: 4, wireless24: 12, bluetooth: 10 }[s.connection] + { none: 0, boom: 3, detachable: 5 }[s.mic] + (s.anc ? 18 : 0) + (s.surround ? 2 : 0) +
    (wl ? s.batteryH * 0.15 : 0) + (s.material === 'aluminum' ? 10 : 0) + { leatherette: 0, velour: 3, memory: 6 }[s.earpads] + (s.rgb ? 4 : 0) + 6;
  return finish(ctx, { headQuality: sound, headComfort: comfort }, {
    cost: cost * ctx.priceIndex * ctx.materialCost,
    power: wl ? 1 : 0.3,
    thermal: 100,
    durability: 60 + (s.material === 'aluminum' ? 15 : 0),
    quality: ctx.quality,
    devDays: 25,
    difficulty: 10 + (s.anc ? 15 : 0) + (wl ? 10 : 0),
  });
}

function computeMicrophone(s: MicrophoneSpec, ctx: DesignContext): Result {
  const quality = 300 * (s.capsule === 'condenser' ? 1.15 : 1) * (s.sampleKHz / 48) ** 0.1 * (s.bitDepth / 16) ** 0.2 * { analog: 0.85, usb: 1, xlr: 1.1 }[s.connection] * (s.popFilter ? 1.05 : 1) * (s.shockMount ? 1.05 : 1);
  const versatility = 200 + { cardioid: 0, omni: 60, multi: 150 }[s.pattern] + (s.monitorJack ? 50 : 0) + (s.stand === 'boom' ? 60 : 0) + (s.connection === 'usb' ? 80 : 0);
  const cost = { dynamic: 15, condenser: 20 }[s.capsule] + (s.pattern === 'multi' ? 10 : 0) + (s.sampleKHz / 48) * 2 + (s.bitDepth >= 32 ? 3 : 0) + { analog: 0, usb: 6, xlr: 4 }[s.connection] +
    (s.popFilter ? 3 : 0) + (s.shockMount ? 5 : 0) + (s.stand === 'boom' ? 10 : 0) + (s.monitorJack ? 2 : 0) + 5;
  return finish(ctx, { micQuality: quality, micVersatility: versatility }, {
    cost: cost * ctx.priceIndex * ctx.materialCost,
    power: s.connection === 'usb' ? 0.5 : 0,
    thermal: 100,
    durability: 70 + (s.capsule === 'dynamic' ? 10 : 0),
    quality: ctx.quality,
    devDays: 22,
    difficulty: 10 + (s.capsule === 'condenser' ? 10 : 0),
  });
}

const CAM_MP: Record<WebcamSpec['resolution'], number> = { vga: 0.31, hd: 0.92, fhd: 2.07, qhd: 3.69, uhd: 8.29 };
function computeWebcam(s: WebcamSpec, ctx: DesignContext): Result {
  const image = 250 * CAM_MP[s.resolution] ** 0.3 * (s.fps / 30) ** 0.3 * { small: 0.7, medium: 1, large: 1.3 }[s.sensor] * (s.autofocus ? 1.1 : 1) * (s.hdr ? 1.1 : 1) * (s.lowLight ? 1.12 : 1);
  const features = 150 + s.fovDeg * 1.5 + { none: 0, mono: 40, stereo: 80 }[s.mic] + (s.privacyShutter ? 50 : 0) + (s.autofocus ? 40 : 0);
  const cost = { vga: 4, hd: 7, fhd: 12, qhd: 22, uhd: 35 }[s.resolution] + (s.fps >= 60 ? 5 : 0) + { small: 0, medium: 6, large: 15 }[s.sensor] + (s.autofocus ? 4 : 0) + (s.hdr ? 5 : 0) +
    (s.fovDeg >= 90 ? 3 : 0) + { none: 0, mono: 1.5, stereo: 3 }[s.mic] + (s.privacyShutter ? 0.5 : 0) + (s.lowLight ? 4 : 0) + 4;
  return finish(ctx, { camImage: image, camFeatures: features }, {
    cost: cost * ctx.priceIndex * ctx.materialCost,
    power: 1.5,
    thermal: 100,
    durability: 75,
    quality: ctx.quality,
    devDays: 22,
    difficulty: 10 + (s.sensor === 'large' ? 10 : 0),
  });
}

function computeSpeakers(s: SpeakersSpec, ctx: DesignContext): Result {
  const sound = 250 * (s.driverMm / 75) ** 0.5 * (s.material === 'wood' ? 1.15 : 1) * { '2.0': 1, '2.1': 1.15, '5.1': 1.2 }[s.channels] * (s.connection === 'bluetooth' ? 0.95 : 1);
  const power = 200 * (s.watts / 20) ** 0.4 * { '2.0': 1, '2.1': 1.2, '5.1': 1.35 }[s.channels];
  const boxes = { '2.0': 2, '2.1': 2, '5.1': 5 }[s.channels];
  const cost = s.watts * 0.25 + s.driverMm * 0.08 * boxes + (s.channels !== '2.0' ? 15 : 0) + (s.channels === '5.1' ? 20 : 0) + { analog: 0, usb: 3, bluetooth: 8 }[s.connection] + (s.material === 'wood' ? 15 : 0) + (s.rgb ? 4 : 0) + 5;
  return finish(ctx, { spkQuality: sound, spkPower: power }, {
    cost: cost * ctx.priceIndex * ctx.materialCost,
    power: s.watts * 0.6,
    thermal: 95,
    durability: 75 + (s.material === 'wood' ? 5 : 0),
    quality: ctx.quality,
    devDays: 22,
    difficulty: 10,
  });
}

function computeGamepad(s: GamepadSpec, ctx: DesignContext): Result {
  const wl = wireless(s.connection);
  const feel = 250 * { none: 1, basic: 1.1, hd: 1.25 }[s.rumble] * (s.textured ? 1.05 : 1) * (s.sticks === 'hall' ? 1.1 : 1) + (s.backButtons ? 60 : 0) + (wl ? s.batteryH * 2 : 0);
  const speed = 250 * (s.pollingHz / 125) ** 0.2 * (s.triggerStops ? 1.1 : 1) * (s.sticks === 'hall' ? 1.08 : 1) * (LINK_SPEED[s.connection] ?? 1);
  const cost = 8 + (s.sticks === 'hall' ? 6 : 0) + { none: 0, basic: 3, hd: 8 }[s.rumble] + (s.triggerStops ? 3 : 0) + { wired: 0, wireless24: 6, bluetooth: 5 }[s.connection] + (s.pollingHz >= 1000 ? 2 : 0) +
    (s.backButtons ? 4 : 0) + (wl ? s.batteryH * 0.2 : 0) + (s.textured ? 1 : 0);
  return finish(ctx, { padFeel: feel, padSpeed: speed }, {
    cost: cost * ctx.priceIndex * ctx.materialCost,
    power: wl ? 0.8 : 0.4,
    thermal: 100,
    durability: 60 + (s.sticks === 'hall' ? 20 : 0),
    quality: ctx.quality,
    devDays: 25,
    difficulty: 10 + (s.rumble === 'hd' ? 10 : 0),
  });
}

export function computePeripheral(spec: PeripheralSpec, ctx: DesignContext): Result {
  switch (spec.kind) {
    case 'monitor':
      return computeMonitor(spec, ctx);
    case 'keyboard':
      return computeKeyboard(spec, ctx);
    case 'mouse':
      return computeMouse(spec, ctx);
    case 'headset':
      return computeHeadset(spec, ctx);
    case 'microphone':
      return computeMicrophone(spec, ctx);
    case 'webcam':
      return computeWebcam(spec, ctx);
    case 'speakers':
      return computeSpeakers(spec, ctx);
    case 'gamepad':
      return computeGamepad(spec, ctx);
  }
}
