/**
 * Parametric illustrations for peripherals (phase 5, original SVG art). Each drawing reacts to the
 * design: panel type, size and curve for monitors, layout and switches for keyboards, weight and
 * shape for mice, and so on. The back view shows ports and labels.
 */
import type {
  GamepadSpec, HeadsetSpec, KeyboardSpec, MicrophoneSpec, MonitorSpec, MouseSpec, PeripheralSpec, SpeakersSpec, WebcamSpec,
} from '@engine/index';

const FONT = 'Inter, system-ui, sans-serif';
const DARK = '#161B22';
const EDGE = '#3A4556';
const SHELL: Record<string, string> = { plastic: '#232A35', aluminum: '#8A94A3', wood: '#7C4A2A' };

type View = 'front' | 'back';
interface P<S> { spec: S; color: string; brand: string; view: View; className?: string }

export function PeripheralArt({ spec, color, brand, view, className }: { spec: PeripheralSpec; color: string; brand: string; view: View; className?: string }) {
  switch (spec.kind) {
    case 'monitor':
      return <MonitorArt spec={spec} color={color} brand={brand} view={view} className={className} />;
    case 'keyboard':
      return <KeyboardArt spec={spec} color={color} brand={brand} view={view} className={className} />;
    case 'mouse':
      return <MouseArt spec={spec} color={color} brand={brand} view={view} className={className} />;
    case 'headset':
      return <HeadsetArt spec={spec} color={color} brand={brand} view={view} className={className} />;
    case 'microphone':
      return <MicArt spec={spec} color={color} brand={brand} view={view} className={className} />;
    case 'webcam':
      return <WebcamArt spec={spec} color={color} brand={brand} view={view} className={className} />;
    case 'speakers':
      return <SpeakersArt spec={spec} color={color} brand={brand} view={view} className={className} />;
    case 'gamepad':
      return <GamepadArt spec={spec} color={color} brand={brand} view={view} className={className} />;
  }
}

const RATIO: Record<MonitorSpec['aspect'], number> = { '4:3': 0.75, '16:9': 0.5625, '21:9': 0.43, '32:9': 0.28 };
const LINES: Record<MonitorSpec['resolution'], number> = { vga: 6, xga: 8, sxga: 9, fhd: 11, qhd: 13, uhd: 16, '5k': 18 };

function MonitorArt({ spec, color, brand, view, className }: P<MonitorSpec>) {
  const w = Math.min(290, 120 + spec.sizeIn * 5.2);
  const h = Math.min(170, w * RATIO[spec.aspect]);
  const x0 = (320 - w) / 2;
  const y0 = 18 + (170 - h) / 2;
  const crt = spec.panel === 'crt';
  const bezel = crt ? 14 : spec.panel === 'tn' ? 8 : 4;
  const stand = spec.stand;
  if (view === 'back') {
    return (
      <svg viewBox="0 0 320 240" className={className} role="img" aria-label="Monitor rear">
        {crt ? <path d={`M${x0 + 20} ${y0} L${x0 + w - 20} ${y0} L${x0 + w - 50} ${y0 + h} L${x0 + 50} ${y0 + h} Z`} fill={DARK} stroke={EDGE} strokeWidth="2" />
          : <rect x={x0} y={y0} width={w} height={h} rx="6" fill={DARK} stroke={EDGE} strokeWidth="2" />}
        {spec.vesa && [0, 1, 2, 3].map((i) => <circle key={i} cx={160 + (i % 2 ? 18 : -18)} cy={y0 + h / 2 + (i < 2 ? -18 : 18)} r="3" fill="#0B0F15" />)}
        {['HDMI', 'DP', spec.usbC ? 'USB-C' : ''].filter(Boolean).map((p, i) => (
          <g key={p}>
            <rect x={x0 + 20 + i * 34} y={y0 + h - 22} width="28" height="10" rx="2" fill="#0B0F15" stroke="#4B5563" />
            <text x={x0 + 34 + i * 34} y={y0 + h - 26} textAnchor="middle" fontFamily={FONT} fontSize="6" fill="#94A3B8">{p}</text>
          </g>
        ))}
        <text x="160" y={y0 + 20} textAnchor="middle" fontFamily={FONT} fontWeight="800" fontSize="10" fill={color}>{brand.slice(0, 10)}</text>
      </svg>
    );
  }
  const curve = spec.curved ? 10 : 0;
  return (
    <svg viewBox="0 0 320 240" className={className} role="img" aria-label="Monitor">
      {stand === 'height' && <rect x="152" y={y0 + h - 10} width="16" height={226 - (y0 + h)} rx="3" fill="#2B3442" />}
      {stand !== 'height' && <rect x="150" y={y0 + h} width="20" height={222 - (y0 + h)} fill="#2B3442" />}
      <rect x="110" y="220" width="100" height="8" rx="4" fill="#2B3442" />
      <path
        d={`M${x0} ${y0 + curve} Q160 ${y0 - curve} ${x0 + w} ${y0 + curve} L${x0 + w} ${y0 + h - curve} Q160 ${y0 + h + curve} ${x0} ${y0 + h - curve} Z`}
        fill={crt ? '#D6D3C4' : DARK} stroke={EDGE} strokeWidth="2"
      />
      <rect x={x0 + bezel} y={y0 + bezel} width={w - bezel * 2} height={h - bezel * 2} rx={crt ? 14 : 2} fill={spec.panel === 'oled' ? '#020305' : crt ? '#1E2B22' : '#0E1622'} />
      {Array.from({ length: LINES[spec.resolution] }).map((_, i) => (
        <rect key={i} x={x0 + bezel + 8} y={y0 + bezel + 8 + i * ((h - bezel * 2 - 16) / LINES[spec.resolution])} width={(w - bezel * 2 - 16) * (0.25 + ((i * 41) % 65) / 100)} height="2" rx="1" fill={crt ? '#4ADE80' : color} opacity={spec.hdr ? 0.55 : 0.3} />
      ))}
      {spec.refreshHz >= 144 && <text x={x0 + w - bezel - 4} y={y0 + h - bezel - 4} textAnchor="end" fontFamily={FONT} fontSize="8" fill={color}>{spec.refreshHz} Hz</text>}
      <text x="160" y={y0 + h - 2} textAnchor="middle" fontFamily={FONT} fontWeight="800" fontSize="6" fill="#64748B">{brand.slice(0, 10)}</text>
    </svg>
  );
}

const KEY_COLS: Record<KeyboardSpec['layout'], number> = { full: 22, tkl: 18, '75': 16, '65': 16, '60': 15 };

function KeyboardArt({ spec, color, brand, view, className }: P<KeyboardSpec>) {
  const cols = KEY_COLS[spec.layout];
  const rows = spec.layout === '60' || spec.layout === '65' ? 5 : 6;
  const k = 12.5;
  const w = cols * k + 16;
  const h = rows * k + 16;
  const x0 = (320 - w) / 2;
  const y0 = (240 - h) / 2 - (spec.wristRest ? 12 : 0);
  const body = spec.caseMat === 'aluminum' ? '#8A94A3' : '#232A35';
  if (view === 'back') {
    return (
      <svg viewBox="0 0 320 240" className={className} role="img" aria-label="Keyboard underside">
        <rect x={x0} y={y0} width={w} height={h} rx="8" fill={DARK} stroke={EDGE} strokeWidth="2" />
        {[0, 1].map((i) => <rect key={i} x={i ? x0 + w - 34 : x0 + 14} y={y0 + 8} width="20" height="6" rx="2" fill="#0B0F15" />)}
        <text x={x0 + w / 2} y={y0 + h / 2 + 4} textAnchor="middle" fontFamily={FONT} fontWeight="800" fontSize="11" fill={color}>{brand.slice(0, 10)}</text>
        {spec.connection === 'wired' && <path d={`M${x0 + w / 2} ${y0} C${x0 + w / 2} ${y0 - 30} 200 10 230 4`} stroke="#4B5563" strokeWidth="3" fill="none" />}
      </svg>
    );
  }
  const capColor = spec.keycaps === 'pbt' ? '#2E3644' : '#1F2530';
  return (
    <svg viewBox="0 0 320 240" className={className} role="img" aria-label="Keyboard">
      {spec.connection === 'wired' && <path d={`M${x0 + w / 2} ${y0} C${x0 + w / 2} ${y0 - 30} 200 10 230 4`} stroke="#4B5563" strokeWidth="3" fill="none" />}
      <rect x={x0} y={y0} width={w} height={h} rx="8" fill={body} stroke={EDGE} strokeWidth="2" />
      {Array.from({ length: rows }).map((_, r) =>
        Array.from({ length: cols }).map((__, c) => {
          const space = r === rows - 1 && c > 3 && c < 10;
          if (space && c > 4) return null;
          return (
            <rect
              key={`${r}-${c}`} x={x0 + 8 + c * k} y={y0 + 8 + r * k} width={space ? k * 6 - 2 : k - 2} height={k - 2} rx="2"
              fill={capColor} stroke={spec.rgb ? (r + c) % 3 === 0 ? color : '#A855F7' : spec.switchType === 'membrane' ? '#2B3442' : '#3A4556'} strokeWidth={spec.rgb ? 0.8 : 0.5}
            />
          );
        }),
      )}
      {spec.mediaKeys && <circle cx={x0 + w - 14} cy={y0 - 2} r="5" fill="#2B3442" stroke={EDGE} />}
      {spec.wristRest && <rect x={x0 + 6} y={y0 + h + 4} width={w - 12} height="18" rx="9" fill="#1A1F27" />}
    </svg>
  );
}

function MouseArt({ spec, color, brand, view, className }: P<MouseSpec>) {
  const scale = 0.85 + spec.weightG / 400;
  const w = 80 * scale;
  const h = 130 * scale;
  const x0 = 160 - w / 2;
  const y0 = 120 - h / 2;
  const ergo = spec.shape === 'ergo';
  const shell = `M${x0 + w / 2} ${y0} C${x0 + w + (ergo ? 10 : 0)} ${y0} ${x0 + w} ${y0 + h * 0.7} ${x0 + w / 2 + (ergo ? 8 : 0)} ${y0 + h} C${x0} ${y0 + h} ${x0 - (ergo ? 4 : 0)} ${y0 + h * 0.6} ${x0 + w / 2} ${y0} Z`;
  if (view === 'back') {
    return (
      <svg viewBox="0 0 320 240" className={className} role="img" aria-label="Mouse underside">
        <path d={shell} fill={DARK} stroke={EDGE} strokeWidth="2" />
        {spec.sensor === 'ball' ? <circle cx="160" cy="125" r="14" fill="#475569" /> : <circle cx="160" cy="120" r="6" fill={spec.sensor === 'laser' ? '#EF4444' : '#F87171'} opacity="0.8" />}
        {spec.ptfeSkates && [0, 1].map((i) => <rect key={i} x={x0 + w / 2 - 18} y={i ? y0 + h - 18 : y0 + 12} width="36" height="6" rx="3" fill="#E2E8F0" opacity="0.7" />)}
        <text x="160" y={y0 + h - 30} textAnchor="middle" fontFamily={FONT} fontSize="8" fill="#94A3B8">{spec.dpi} DPI</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 320 240" className={className} role="img" aria-label="Mouse">
      {spec.connection === 'wired' && <path d={`M160 ${y0} C160 ${y0 - 30} 220 10 260 6`} stroke="#4B5563" strokeWidth="3" fill="none" />}
      <path d={shell} fill="#232A35" stroke={EDGE} strokeWidth="2" />
      <line x1="160" y1={y0 + 4} x2="160" y2={y0 + h * 0.38} stroke="#0B0F15" strokeWidth="2" />
      {spec.buttons >= 3 && <rect x="156" y={y0 + 16} width="8" height="16" rx="4" fill="#0B0F15" />}
      {spec.buttons >= 5 && [0, 1].map((i) => <rect key={i} x={x0 + 2} y={y0 + h * 0.4 + i * 14} width="6" height="11" rx="2" fill="#475569" />)}
      {spec.weightG <= 60 && Array.from({ length: 12 }).map((_, i) => <circle key={i} cx={x0 + w * 0.3 + (i % 4) * w * 0.13} cy={y0 + h * 0.55 + Math.floor(i / 4) * 10} r="3" fill="#0B0F15" />)}
      {spec.rgb && <path d={`M${x0 + w * 0.3} ${y0 + h - 12} Q160 ${y0 + h + 2} ${x0 + w * 0.75} ${y0 + h - 12}`} stroke={color} strokeWidth="3" fill="none" />}
      <text x="160" y={y0 + h * 0.85} textAnchor="middle" fontFamily={FONT} fontWeight="800" fontSize="7" fill="#64748B">{brand.slice(0, 8)}</text>
    </svg>
  );
}

function HeadsetArt({ spec, color, brand, view, className }: P<HeadsetSpec>) {
  const cup = 28 + spec.driverMm * 0.45;
  const pad = spec.earpads === 'velour' ? '#3F3F46' : spec.earpads === 'memory' ? '#27272A' : '#1C1917';
  const shell = SHELL[spec.material] ?? SHELL.plastic;
  return (
    <svg viewBox="0 0 320 240" className={className} role="img" aria-label={view === 'back' ? 'Headset rear' : 'Headset'}>
      <path d={`M${160 - 78} 140 C${160 - 82} 20 ${160 + 82} 20 ${160 + 78} 140`} stroke={shell} strokeWidth="12" fill="none" strokeLinecap="round" />
      <path d={`M${160 - 70} 120 C${160 - 70} 50 ${160 + 70} 50 ${160 + 70} 120`} stroke="#0B0F15" strokeWidth="6" fill="none" />
      {[-1, 1].map((s) => (
        <g key={s}>
          <rect x={160 + s * 80 - cup / 2} y={150 - cup * 0.7} width={cup} height={cup * 1.4} rx={cup / 2} fill={pad} />
          <rect x={160 + s * 86 - cup / 2.4} y={150 - cup * 0.6} width={cup / 1.2} height={cup * 1.2} rx={cup / 2.4} fill={shell} stroke={EDGE} strokeWidth="2" />
          {spec.rgb && <circle cx={160 + s * 86} cy="150" r={cup / 4} fill="none" stroke={color} strokeWidth="2" />}
        </g>
      ))}
      {spec.mic !== 'none' && <path d={`M${160 - 86} 175 Q${160 - 80} 215 ${160 - 30} 214`} stroke="#475569" strokeWidth="4" fill="none" strokeLinecap="round" />}
      {spec.mic !== 'none' && <circle cx={160 - 28} cy="214" r="5" fill="#0B0F15" />}
      {spec.anc && <text x={160 + 86} y={150 + cup * 0.6 + 14} textAnchor="middle" fontFamily={FONT} fontSize="7" fill="#94A3B8">ANC</text>}
      <text x="160" y="40" textAnchor="middle" fontFamily={FONT} fontWeight="800" fontSize="9" fill={color}>{brand.slice(0, 10)}</text>
    </svg>
  );
}

function MicArt({ spec, color, brand, view, className }: P<MicrophoneSpec>) {
  const condenser = spec.capsule === 'condenser';
  const w = condenser ? 54 : 44;
  const h = condenser ? 110 : 96;
  const x0 = 160 - w / 2;
  const y0 = 30;
  return (
    <svg viewBox="0 0 320 240" className={className} role="img" aria-label={view === 'back' ? 'Microphone rear' : 'Microphone'}>
      {spec.stand === 'boom'
        ? <path d={`M${160} ${y0 + h} L${160} ${y0 + h + 20} L240 180 L240 230`} stroke="#475569" strokeWidth="5" fill="none" strokeLinejoin="round" />
        : <><rect x="155" y={y0 + h} width="10" height={210 - y0 - h} fill="#2B3442" /><rect x="115" y="210" width="90" height="12" rx="6" fill="#2B3442" /></>}
      {spec.shockMount && <rect x={x0 - 10} y={y0 + h * 0.35} width={w + 20} height={h * 0.45} rx="6" fill="none" stroke="#64748B" strokeWidth="2" strokeDasharray="3 3" />}
      <rect x={x0} y={y0} width={w} height={h} rx={w / 2} fill="#232A35" stroke={EDGE} strokeWidth="2" />
      {Array.from({ length: 8 }).map((_, i) => <line key={i} x1={x0 + 6} y1={y0 + 10 + i * 6} x2={x0 + w - 6} y2={y0 + 10 + i * 6} stroke="#475569" strokeWidth="1" />)}
      {spec.popFilter && <circle cx={x0 - 24} cy={y0 + 30} r="20" fill="#0B0F15" opacity="0.6" stroke="#475569" />}
      {spec.connection === 'usb' && <circle cx="160" cy={y0 + h - 18} r="3" fill={color} />}
      <text x="160" y={y0 + h - 30} textAnchor="middle" fontFamily={FONT} fontWeight="800" fontSize="6" fill={color}>{brand.slice(0, 8)}</text>
      {view === 'back' && <text x="160" y={y0 + h + 12} textAnchor="middle" fontFamily={FONT} fontSize="7" fill="#94A3B8">{spec.connection.toUpperCase()} · {spec.sampleKHz} kHz / {spec.bitDepth}-bit</text>}
    </svg>
  );
}

function WebcamArt({ spec, color, brand, view, className }: P<WebcamSpec>) {
  const lens = { small: 16, medium: 20, large: 26 }[spec.sensor];
  return (
    <svg viewBox="0 0 320 240" className={className} role="img" aria-label={view === 'back' ? 'Webcam rear' : 'Webcam'}>
      <path d="M130 140 L160 160 L190 140 L200 200 L120 200 Z" fill="#2B3442" />
      <rect x="80" y="70" width="160" height="70" rx="35" fill="#1A2029" stroke={EDGE} strokeWidth="2" />
      {view === 'front' ? (
        <>
          <circle cx="160" cy="105" r={lens} fill="#0B0F15" stroke="#4B5563" strokeWidth="3" />
          <circle cx="160" cy="105" r={lens * 0.5} fill="#1E293B" />
          <circle cx={160 - lens * 0.2} cy={105 - lens * 0.2} r={lens * 0.15} fill="#64748B" />
          {spec.mic !== 'none' && [-1, ...(spec.mic === 'stereo' ? [1] : [])].map((s) => <circle key={s} cx={160 + s * 58} cy="105" r="3" fill="#0B0F15" />)}
          {spec.privacyShutter && <rect x={160 - lens} y={68} width={lens * 2} height="6" rx="3" fill="#475569" />}
          <circle cx="200" cy="90" r="2.5" fill="#22C55E" />
        </>
      ) : (
        <text x="160" y="110" textAnchor="middle" fontFamily={FONT} fontWeight="800" fontSize="11" fill={color}>{brand.slice(0, 10)}</text>
      )}
      <text x="160" y="230" textAnchor="middle" fontFamily={FONT} fontSize="9" fill="#94A3B8">{spec.resolution.toUpperCase()} · {spec.fps} fps</text>
    </svg>
  );
}

function SpeakersArt({ spec, color, brand, view, className }: P<SpeakersSpec>) {
  const body = SHELL[spec.material] ?? SHELL.plastic;
  const box = 50 + spec.driverMm * 0.35;
  const sub = spec.channels !== '2.0';
  return (
    <svg viewBox="0 0 320 240" className={className} role="img" aria-label={view === 'back' ? 'Speakers rear' : 'Speakers'}>
      {[-1, 1].map((s) => {
        const x = 160 + s * (sub ? 105 : 70) - box / 2;
        const y = 210 - box * 1.6;
        return (
          <g key={s}>
            <rect x={x} y={y} width={box} height={box * 1.6} rx="6" fill={body} stroke={EDGE} strokeWidth="2" />
            {view === 'front' && <circle cx={x + box / 2} cy={y + box * 1.05} r={box * 0.34} fill="#0B0F15" stroke="#475569" strokeWidth="2" />}
            {view === 'front' && <circle cx={x + box / 2} cy={y + box * 0.35} r={box * 0.14} fill="#0B0F15" stroke="#475569" />}
            {view === 'back' && <rect x={x + box / 2 - 8} y={y + box} width="16" height="10" fill="#0B0F15" />}
            {spec.rgb && <rect x={x} y={y + box * 1.6 - 4} width={box} height="3" fill={color} />}
          </g>
        );
      })}
      {sub && <rect x="115" y="130" width="90" height="80" rx="6" fill={body} stroke={EDGE} strokeWidth="2" />}
      {sub && view === 'front' && <circle cx="160" cy="170" r="30" fill="#0B0F15" stroke="#475569" strokeWidth="2" />}
      <text x="160" y="228" textAnchor="middle" fontFamily={FONT} fontWeight="800" fontSize="9" fill={color}>{brand.slice(0, 10)} · {spec.channels}</text>
    </svg>
  );
}

function GamepadArt({ spec, color, brand, view, className }: P<GamepadSpec>) {
  const offset = spec.layout === 'offset';
  const leftStick: [number, number] = offset ? [110, 100] : [125, 135];
  const dpad: [number, number] = offset ? [125, 135] : [110, 100];
  return (
    <svg viewBox="0 0 320 240" className={className} role="img" aria-label={view === 'back' ? 'Gamepad rear' : 'Gamepad'}>
      <path d="M95 70 L225 70 C270 70 290 150 280 185 C272 210 245 205 230 180 L215 160 L105 160 L90 180 C75 205 48 210 40 185 C30 150 50 70 95 70 Z" fill="#232A35" stroke={EDGE} strokeWidth="2" />
      {spec.textured && <path d="M50 160 C48 185 60 195 72 190 M270 160 C272 185 260 195 248 190" stroke="#0B0F15" strokeWidth="6" fill="none" strokeDasharray="2 2" />}
      {view === 'front' ? (
        <>
          <circle cx={leftStick[0]} cy={leftStick[1]} r="16" fill="#0B0F15" stroke={spec.sticks === 'hall' ? color : '#4B5563'} strokeWidth="2" />
          <circle cx="195" cy="135" r="16" fill="#0B0F15" stroke={spec.sticks === 'hall' ? color : '#4B5563'} strokeWidth="2" />
          <path d={`M${dpad[0] - 14} ${dpad[1] - 4} h10 v-10 h8 v10 h10 v8 h-10 v10 h-8 v-10 h-10 Z`} fill="#0B0F15" />
          {[[215, 90], [230, 105], [200, 105], [215, 120]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6" fill="#0B0F15" stroke={['#22C55E', '#EF4444', '#3B82F6', '#EAB308'][i]} strokeWidth="1.5" />)}
          <text x="160" y="95" textAnchor="middle" fontFamily={FONT} fontWeight="800" fontSize="7" fill={color}>{brand.slice(0, 8)}</text>
        </>
      ) : (
        <>
          {[110, 210].map((x) => <rect key={x} x={x - 22} y="58" width="44" height="16" rx="6" fill="#0B0F15" />)}
          {spec.backButtons && [130, 190].map((x) => <rect key={x} x={x - 8} y="150" width="16" height="24" rx="5" fill="#475569" />)}
          {spec.triggerStops && [110, 210].map((x) => <rect key={x} x={x - 4} y="80" width="8" height="8" fill={color} />)}
        </>
      )}
    </svg>
  );
}
