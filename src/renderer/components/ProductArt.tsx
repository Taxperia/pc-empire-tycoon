/**
 * Parametric product illustrations (original SVG art). The drawings react to the design: core
 * count and chiplets change the CPU package, fan count / cooler type / length change the GPU,
 * form factor / cooler / GPU presence change the PC.
 */
import type React from 'react';
import { PeripheralArt } from './PeripheralArt';
import type { CaseSpec, CoolerSpec, CpuSpec, GpuSpec, LaptopSpec, MotherboardSpec, PcSpec, ProductSpec, PsuSpec, RamSpec, ServerSpec, StorageSpec } from '@engine/index';

export type ArtView = 'front' | 'back';

interface ArtProps {
  spec: ProductSpec;
  color?: string;
  brand?: string;
  model?: string;
  view?: ArtView;
  animate?: boolean;
  className?: string;
}

export function ProductArt({ spec, color = '#4F8CFF', brand = '', model = '', view = 'front', animate = false, className }: ArtProps) {
  switch (spec.kind) {
    case 'cpu':
      return <CpuArt spec={spec} color={color} brand={brand} model={model} view={view} className={className} />;
    case 'gpu':
      return <GpuArt spec={spec} color={color} brand={brand} view={view} animate={animate} className={className} />;
    case 'desktop':
      return <PcArt spec={spec} color={color} view={view} animate={animate} className={className} />;
    case 'motherboard':
      return <BoardArt spec={spec} color={color} brand={brand} view={view} className={className} />;
    case 'ram':
      return <RamArt spec={spec} color={color} brand={brand} view={view} className={className} />;
    case 'storage':
      return <StorageArt spec={spec} color={color} brand={brand} view={view} className={className} />;
    case 'psu':
      return <PsuArt spec={spec} color={color} brand={brand} view={view} animate={animate} className={className} />;
    case 'case':
      return <CaseArt spec={spec} color={color} view={view} animate={animate} className={className} />;
    case 'cooler':
      return <CoolerArt spec={spec} color={color} brand={brand} view={view} animate={animate} className={className} />;
    case 'laptop':
      return <LaptopArt spec={spec} color={color} brand={brand} view={view} className={className} />;
    case 'server':
      return <ServerArt spec={spec} color={color} brand={brand} view={view} animate={animate} className={className} />;
    default:
      return <PeripheralArt spec={spec} color={color} brand={brand} view={view} className={className} />;
  }
}

function CpuArt({ spec, color, brand, model, view, className }: { spec: CpuSpec; color: string; brand: string; model: string; view: ArtView; className?: string }) {
  const size = spec.target === 'server' ? 260 : 220;
  const x0 = (300 - size) / 2;
  if (view === 'back') {
    // Underside: land/pin grid and the dies visible through the substrate schematic.
    const pins: React.ReactElement[] = [];
    const n = spec.target === 'server' ? 26 : 22;
    const step = (size - 30) / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const cx = x0 + 15 + i * step + step / 2;
        const cy = x0 + 15 + j * step + step / 2;
        const inner = Math.abs(i - n / 2) < n / 5 && Math.abs(j - n / 2) < n / 5;
        if (!inner) pins.push(<circle key={`${i}-${j}`} cx={cx} cy={cy} r={step * 0.22} fill="#C9A44C" />);
      }
    return (
      <svg viewBox="0 0 300 300" className={className} role="img" aria-label="CPU underside">
        <rect x={x0} y={x0} width={size} height={size} rx="10" fill="#1F5130" stroke="#0E2A18" strokeWidth="3" />
        {pins}
        <rect x={150 - size / 8} y={150 - size / 8} width={size / 4} height={size / 4} rx="4" fill="#173d25" stroke="#2c6b40" />
      </svg>
    );
  }
  const dies = spec.chiplet ? Math.min(8, Math.ceil(spec.cores / 8)) : 1;
  return (
    <svg viewBox="0 0 300 300" className={className} role="img" aria-label="CPU">
      <defs>
        <linearGradient id="ihs" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E5E9F0" />
          <stop offset="0.5" stopColor="#B8C0CC" />
          <stop offset="1" stopColor="#8E97A5" />
        </linearGradient>
      </defs>
      <rect x={x0} y={x0} width={size} height={size} rx="10" fill="#1E5A35" stroke="#0E2A18" strokeWidth="3" />
      {Array.from({ length: 18 }).map((_, i) => (
        <rect key={i} x={x0 + 14 + i * ((size - 28) / 18)} y={x0 + 4} width="4" height="5" fill="#C9A44C" />
      ))}
      <rect x={x0 + 26} y={x0 + 26} width={size - 52} height={size - 52} rx="8" fill="url(#ihs)" stroke="#6B7380" strokeWidth="2" />
      <rect x={x0 + 26} y={x0 + 26} width={size - 52} height="10" rx="4" fill={color} opacity="0.85" />
      <text x="150" y="128" textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="800" fontSize="22" fill="#2A3240">
        {brand.slice(0, 14)}
      </text>
      <text x="150" y="154" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="13" fill="#3A4352">
        {model.slice(0, 20)}
      </text>
      <text x="150" y="176" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="10" fill="#555F6E">
        {spec.cores}C/{spec.smt ? spec.cores * 2 : spec.cores}T · {spec.nodeNm}nm · {spec.tdpW}W
      </text>
      {Array.from({ length: dies }).map((_, i) => (
        <rect key={i} x={150 - (dies * 18) / 2 + i * 18 + 2} y="196" width="14" height="10" rx="2" fill="#5A6372" opacity="0.6" />
      ))}
    </svg>
  );
}

function Fan({ cx, cy, r, animate }: { cx: number; cy: number; r: number; animate: boolean }) {
  const blades = Array.from({ length: 9 }).map((_, i) => {
    const a = (i * 360) / 9;
    return <path key={i} d={`M0 0 Q ${r * 0.35} ${-r * 0.55} ${r * 0.08} ${-r * 0.92} Q ${-r * 0.12} ${-r * 0.5} 0 0`} fill="#2B3442" transform={`rotate(${a})`} />;
  });
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <circle r={r} fill="#141A23" stroke="#3A4556" strokeWidth="2" />
      <g className={animate ? 'fan-spin' : undefined}>{blades}</g>
      <circle r={r * 0.22} fill="#3A4556" />
    </g>
  );
}

function GpuArt({ spec, color, brand, view, animate, className }: { spec: GpuSpec; color: string; brand: string; view: ArtView; animate: boolean; className?: string }) {
  const fans = spec.cooler === 'passive' ? 0 : spec.cooler === 'blower' ? 1 : Math.max(1, Math.min(4, spec.fans));
  const len = 200 + fans * 50 + (spec.cooler === 'vapor' ? 30 : 0);
  const x0 = (460 - len) / 2;
  if (view === 'back') {
    return (
      <svg viewBox="0 0 460 220" className={className} role="img" aria-label="GPU backplate">
        <rect x={x0} y="40" width={len} height="120" rx="10" fill="#252D3A" stroke="#3A4556" strokeWidth="2" />
        {Array.from({ length: 12 }).map((_, i) => (
          <rect key={i} x={x0 + 20 + i * ((len - 40) / 12)} y="58" width="4" height="84" rx="2" fill="#1A2029" />
        ))}
        <text x={x0 + len - 20} y="150" textAnchor="end" fontFamily="Inter, sans-serif" fontWeight="800" fontSize="16" fill={color}>
          {brand.slice(0, 12)}
        </text>
        <rect x={x0 + 30} y="160" width={Math.min(len - 60, 220)} height="12" fill="#C9A44C" />
      </svg>
    );
  }
  const fanR = Math.min(48, (len - 40) / Math.max(1, fans) / 2 - 4);
  return (
    <svg viewBox="0 0 460 220" className={className} role="img" aria-label="GPU">
      <rect x={x0} y="40" width={len} height="120" rx="12" fill="#1C232E" stroke="#3A4556" strokeWidth="2" />
      <rect x={x0} y="40" width={len} height="8" rx="4" fill={color} />
      {fans === 0 &&
        Array.from({ length: 16 }).map((_, i) => <rect key={i} x={x0 + 14 + i * ((len - 28) / 16)} y="58" width="5" height="90" rx="2" fill="#2B3442" />)}
      {spec.cooler === 'blower' && (
        <>
          <Fan cx={x0 + len - 60} cy={100} r={44} animate={animate} />
          {Array.from({ length: 10 }).map((_, i) => (
            <rect key={i} x={x0 + 16 + i * 14} y="62" width="8" height="76" rx="2" fill="#2B3442" />
          ))}
        </>
      )}
      {spec.cooler !== 'blower' &&
        Array.from({ length: fans }).map((_, i) => <Fan key={i} cx={x0 + ((i + 0.5) * len) / fans} cy={100} r={fanR} animate={animate} />)}
      <text x={x0 + 16} y="152" fontFamily="Inter, sans-serif" fontWeight="700" fontSize="11" fill="#94A3B8">
        {brand.slice(0, 14)}
      </text>
      {spec.rtCores && <rect x={x0 + len - 60} y="146" width="44" height="8" rx="3" fill={color} opacity="0.7" />}
      <rect x={x0 + 30} y="160" width={Math.min(len - 60, 220)} height="12" fill="#C9A44C" />
      <rect x={x0 - 6} y="44" width="6" height="112" fill="#8E97A5" />
    </svg>
  );
}

function PcArt({ spec, color, view, animate, className }: { spec: PcSpec; color: string; view: ArtView; animate: boolean; className?: string }) {
  const h = spec.formFactor === 'mini' ? 200 : spec.formFactor === 'mid' ? 280 : 330;
  const w = spec.formFactor === 'mini' ? 150 : spec.formFactor === 'mid' ? 190 : 215;
  const x0 = (300 - w) / 2;
  const y0 = 350 - h - 10;
  if (view === 'front') {
    return (
      <svg viewBox="0 0 300 350" className={className} role="img" aria-label="PC front">
        <rect x={x0} y={y0} width={w} height={h} rx="10" fill="#1A2029" stroke="#3A4556" strokeWidth="2" />
        <rect x={x0 + 14} y={y0 + 14} width={w - 28} height={h - 28} rx="6" fill="#141A23" />
        {Array.from({ length: Math.floor((h - 60) / 14) }).map((_, i) => (
          <line key={i} x1={x0 + 22} x2={x0 + w - 22} y1={y0 + 30 + i * 14} y2={y0 + 30 + i * 14} stroke="#222A36" strokeWidth="5" />
        ))}
        <rect x={x0 + w / 2 - 2} y={y0 + 14} width="4" height={h - 28} fill={color} opacity="0.75" />
        <circle cx={x0 + w / 2} cy={y0 + h - 26} r="6" fill="#0D1117" stroke={color} strokeWidth="2" />
      </svg>
    );
  }
  // Side window view with visible components.
  return (
    <svg viewBox="0 0 300 350" className={className} role="img" aria-label="PC side">
      <rect x={x0} y={y0} width={w} height={h} rx="10" fill="#1A2029" stroke="#3A4556" strokeWidth="2" />
      <rect x={x0 + 10} y={y0 + 10} width={w - 20} height={h - 20} rx="6" fill="#0F141B" stroke={color} strokeOpacity="0.5" />
      {/* motherboard */}
      <rect x={x0 + 20} y={y0 + 20} width={w - 50} height={h * 0.55} rx="3" fill="#18202B" stroke="#2A3545" />
      {/* cpu cooler */}
      {spec.cooler === 'tower' && <rect x={x0 + 40} y={y0 + 34} width="44" height="54" rx="3" fill="#8E97A5" />}
      {spec.cooler === 'aio' && <circle cx={x0 + 62} cy={y0 + 60} r="18" fill="#252D3A" stroke={color} strokeWidth="3" />}
      {spec.cooler === 'stock' && <Fan cx={x0 + 62} cy={y0 + 60} r={16} animate={animate} />}
      {/* ram */}
      {Array.from({ length: 2 }).map((_, i) => (
        <rect key={i} x={x0 + 96 + i * 9} y={y0 + 30} width="5" height="60" fill={color} opacity="0.8" />
      ))}
      {/* gpu */}
      {spec.gpu && <rect x={x0 + 24} y={y0 + h * 0.42} width={w - 60} height="22" rx="3" fill="#2B3442" stroke={color} strokeOpacity="0.6" />}
      {/* psu */}
      <rect x={x0 + 18} y={y0 + h - 64} width={w * 0.5} height="44" rx="4" fill="#252D3A" />
      {/* storage */}
      <rect x={x0 + w - 70} y={y0 + h - 64} width="40" height={spec.storageType === 'hdd' ? 30 : 12} rx="3" fill="#3A4556" />
      {/* rear fan */}
      <Fan cx={x0 + w - 26} cy={y0 + 50} r={14} animate={animate} />
    </svg>
  );
}

// ---------------------------------------------------------------- PC parts

const FONT = 'Inter, sans-serif';
const TIER_COLOR: Record<PsuSpec['tier'], string> = { basic: '#94A3B8', bronze: '#B87333', gold: '#D4AF37', platinum: '#C9D1D9', titanium: '#7DD3FC' };

function BoardArt({ spec, color, brand, view, className }: { spec: MotherboardSpec; color: string; brand: string; view: ArtView; className?: string }) {
  const w = { itx: 170, matx: 215, atx: 240, eatx: 280 }[spec.formFactor];
  const h = { itx: 170, matx: 215, atx: 280, eatx: 300 }[spec.formFactor];
  const x0 = (300 - w) / 2;
  const y0 = (320 - h) / 2;
  if (view === 'back') {
    return (
      <svg viewBox="0 0 300 320" className={className} role="img" aria-label="Motherboard underside">
        <rect x={x0} y={y0} width={w} height={h} rx="6" fill="#16301F" stroke="#0B1A10" strokeWidth="2" />
        {Array.from({ length: 18 }).map((_, i) => (
          <path key={i} d={`M${x0 + 10 + i * (w / 18)} ${y0 + 10} l 14 ${h * 0.3} l -8 ${h * 0.3} l 10 ${h * 0.3}`} stroke="#2E5E3D" strokeWidth="1.5" fill="none" />
        ))}
        <rect x={x0 + 60} y={y0 + 40} width="60" height="60" rx="3" fill="none" stroke="#C9A44C" strokeWidth="2" />
      </svg>
    );
  }
  const pcie = { itx: 1, matx: 3, atx: 4, eatx: 6 }[spec.formFactor];
  const vrmBlocks = Math.max(1, Math.min(5, Math.round(spec.vrmPhases / 3)));
  return (
    <svg viewBox="0 0 300 320" className={className} role="img" aria-label="Motherboard">
      <rect x={x0} y={y0} width={w} height={h} rx="6" fill="#141A22" stroke="#2A3545" strokeWidth="2" />
      {spec.rgb && <rect x={x0} y={y0} width={w} height={h} rx="6" fill="none" stroke={color} strokeWidth="3" opacity="0.6" />}
      {/* VRM heatsinks */}
      {Array.from({ length: vrmBlocks }).map((_, i) => (
        <rect key={i} x={x0 + 14 + i * 20} y={y0 + 12} width="16" height="26" rx="2" fill="#4B5563" />
      ))}
      {/* socket */}
      <rect x={x0 + 30} y={y0 + 48} width="64" height="64" rx="3" fill="#C0C7D2" stroke="#6B7280" />
      <rect x={x0 + 40} y={y0 + 58} width="44" height="44" rx="2" fill="#9AA3AF" />
      {/* RAM slots */}
      {Array.from({ length: spec.memSlots }).map((_, i) => (
        <rect key={i} x={x0 + 108 + i * 12} y={y0 + 20} width="7" height={Math.min(120, h * 0.45)} rx="2" fill={i % 2 ? '#334155' : color} opacity="0.85" />
      ))}
      {/* expansion slots */}
      {Array.from({ length: pcie }).map((_, i) => (
        <rect key={i} x={x0 + 18} y={y0 + h * 0.52 + i * Math.min(24, (h * 0.42) / pcie)} width={w * 0.62} height="7" rx="2" fill={i === 0 && spec.pcieGen >= 4 ? '#9CA3AF' : '#1F2937'} stroke="#374151" />
      ))}
      {/* M.2 */}
      {Array.from({ length: spec.m2Slots }).map((_, i) => (
        <rect key={i} x={x0 + w * 0.7} y={y0 + h * 0.55 + i * 18} width={w * 0.24} height="10" rx="2" fill="#475569" />
      ))}
      {/* chipset */}
      <rect x={x0 + w - 54} y={y0 + h - 54} width="38" height="38" rx="4" fill="#1F2937" stroke={color} strokeOpacity="0.7" />
      <text x={x0 + w - 35} y={y0 + h - 31} textAnchor="middle" fontFamily={FONT} fontWeight="800" fontSize="9" fill={color}>{brand.slice(0, 4)}</text>
      {/* I/O + Wi-Fi antennas */}
      <rect x={x0 - 6} y={y0 + 10} width="10" height="70" rx="2" fill="#6B7280" />
      {spec.wifi && <path d={`M${x0 - 4} ${y0 + 12} l -10 -24 M${x0 - 4} ${y0 + 30} l -14 -20`} stroke="#9CA3AF" strokeWidth="3" strokeLinecap="round" />}
    </svg>
  );
}

function RamArt({ spec, color, brand, view, className }: { spec: RamSpec; color: string; brand: string; view: ArtView; className?: string }) {
  const n = Math.min(4, spec.modules);
  const stick = (i: number) => {
    const y = 70 + i * 26;
    const x = 30 + i * 8;
    return (
      <g key={i}>
        <rect x={x} y={y} width="240" height="70" rx="4" fill="#1E4D2B" stroke="#0E2A18" />
        {view === 'front' && spec.heatsink ? (
          <>
            <rect x={x - 2} y={y - 6} width="244" height="62" rx="5" fill="#2A313D" stroke="#3E4756" />
            <path d={`M${x + 10} ${y + 12} l 40 0 l 10 10 l 60 0`} stroke={color} strokeWidth="3" fill="none" />
            <text x={x + 230} y={y + 40} textAnchor="end" fontFamily={FONT} fontWeight="800" fontSize="13" fill="#CBD5E1">{brand.slice(0, 10)}</text>
            {spec.rgb && <rect x={x - 2} y={y - 12} width="244" height="7" rx="3" fill={color} opacity="0.85" />}
          </>
        ) : (
          Array.from({ length: 8 }).map((_, j) => <rect key={j} x={x + 12 + j * 28} y={y + 10} width="20" height="26" rx="2" fill="#111827" />)
        )}
        <rect x={x + 6} y={y + 58} width="228" height="9" fill="#C9A44C" />
        <rect x={x + 104} y={y + 58} width="6" height="12" fill="#1E4D2B" />
      </g>
    );
  };
  return (
    <svg viewBox="0 0 300 260" className={className} role="img" aria-label="Memory kit">
      {Array.from({ length: n }).map((_, i) => stick(n - 1 - i))}
      {spec.ecc && <rect x="250" y="40" width="34" height="16" rx="3" fill="#0EA5E9" />}
    </svg>
  );
}

function StorageArt({ spec, color, brand, view, className }: { spec: StorageSpec; color: string; brand: string; view: ArtView; className?: string }) {
  if (spec.type === 'nvme') {
    const chips = Math.max(1, Math.min(4, spec.channels / 2));
    return (
      <svg viewBox="0 0 300 140" className={className} role="img" aria-label="NVMe drive">
        <rect x="20" y="40" width="260" height="60" rx="4" fill={view === 'back' ? '#14361F' : '#1E4D2B'} />
        <path d="M20 40 h 8 v 60 h -8 z" fill="#C9A44C" />
        {view === 'front' && (
          <>
            <rect x="44" y="52" width="40" height="36" rx="2" fill="#111827" stroke={color} strokeOpacity="0.6" />
            {Array.from({ length: chips }).map((_, i) => <rect key={i} x={96 + i * 44} y="50" width="38" height="40" rx="2" fill="#0B0F15" />)}
            {spec.dram && <rect x={96 + chips * 44} y="56" width="18" height="28" rx="2" fill="#1F2937" />}
            <text x="268" y="94" textAnchor="end" fontFamily={FONT} fontWeight="700" fontSize="9" fill="#9CA3AF">{brand.slice(0, 8)}</text>
          </>
        )}
        <circle cx="272" cy="70" r="6" fill="#0B0F15" stroke="#C9A44C" />
      </svg>
    );
  }
  const hdd = spec.type === 'hdd';
  return (
    <svg viewBox="0 0 300 220" className={className} role="img" aria-label={hdd ? 'Hard disk' : 'SSD'}>
      <rect x="50" y="20" width="200" height="180" rx="10" fill={hdd ? '#AEB6C2' : '#1C232E'} stroke={hdd ? '#6B7280' : '#3A4556'} strokeWidth="2" />
      {view === 'front' && hdd && (
        <>
          <circle cx="150" cy="100" r="62" fill="#C9D1DB" stroke="#8B95A3" />
          <circle cx="150" cy="100" r="10" fill="#8B95A3" />
          <path d="M222 168 L170 108" stroke="#4B5563" strokeWidth="8" strokeLinecap="round" />
          <circle cx="222" cy="168" r="12" fill="#4B5563" />
        </>
      )}
      {view === 'front' && !hdd && (
        <>
          <rect x="70" y="50" width="160" height="90" rx="6" fill="#252D3A" />
          <rect x="70" y="50" width="160" height="10" rx="5" fill={color} />
          <text x="150" y="110" textAnchor="middle" fontFamily={FONT} fontWeight="800" fontSize="18" fill="#E2E8F0">{brand.slice(0, 8)}</text>
          <text x="150" y="128" textAnchor="middle" fontFamily={FONT} fontSize="10" fill="#94A3B8">SSD · {spec.nand.toUpperCase()}</text>
        </>
      )}
      {view === 'back' && <rect x="80" y="60" width="140" height="100" rx="4" fill={hdd ? '#14361F' : '#252D3A'} />}
      <rect x="90" y="196" width="80" height="8" fill="#C9A44C" />
    </svg>
  );
}

function PsuArt({ spec, color, brand, view, animate, className }: { spec: PsuSpec; color: string; brand: string; view: ArtView; animate: boolean; className?: string }) {
  const sfx = spec.formFactor === 'sfx';
  const w = sfx ? 180 : 240;
  const h = sfx ? 110 : 140;
  const x0 = (300 - w) / 2;
  const y0 = (220 - h) / 2;
  if (view === 'back') {
    const sockets = spec.modular === 'full' ? 8 : spec.modular === 'semi' ? 4 : 0;
    return (
      <svg viewBox="0 0 300 220" className={className} role="img" aria-label="PSU connectors">
        <rect x={x0} y={y0} width={w} height={h} rx="8" fill="#1C232E" stroke="#3A4556" strokeWidth="2" />
        {spec.modular === 'none' && Array.from({ length: 6 }).map((_, i) => <path key={i} d={`M${x0 + 30 + i * 30} ${y0 + h / 2} q 10 60 ${-20 + i * 5} 90`} stroke="#0B0F15" strokeWidth="7" fill="none" />)}
        {Array.from({ length: sockets }).map((_, i) => (
          <rect key={i} x={x0 + 20 + (i % 4) * ((w - 40) / 4)} y={y0 + 30 + Math.floor(i / 4) * 44} width={(w - 60) / 4} height="28" rx="3" fill="#0B0F15" stroke="#4B5563" />
        ))}
      </svg>
    );
  }
  const r = Math.min(h / 2 - 12, spec.fanMm * 0.42);
  return (
    <svg viewBox="0 0 300 220" className={className} role="img" aria-label="Power supply">
      <rect x={x0} y={y0} width={w} height={h} rx="8" fill="#1C232E" stroke="#3A4556" strokeWidth="2" />
      <circle cx={x0 + w / 2} cy={y0 + h / 2} r={r + 6} fill="#111827" stroke="#2B3442" strokeWidth="3" />
      {Array.from({ length: 5 }).map((_, i) => <circle key={i} cx={x0 + w / 2} cy={y0 + h / 2} r={((i + 1) * (r + 4)) / 5} fill="none" stroke="#2B3442" />)}
      <Fan cx={x0 + w / 2} cy={y0 + h / 2} r={r} animate={animate} />
      <rect x={x0 + 10} y={y0 + h - 26} width="56" height="18" rx="4" fill={TIER_COLOR[spec.tier]} />
      <text x={x0 + 38} y={y0 + h - 13} textAnchor="middle" fontFamily={FONT} fontWeight="800" fontSize="9" fill="#111827">80+</text>
      <text x={x0 + w - 10} y={y0 + 22} textAnchor="end" fontFamily={FONT} fontWeight="800" fontSize="12" fill={color}>{brand.slice(0, 10)}</text>
      <text x={x0 + w - 10} y={y0 + h - 12} textAnchor="end" fontFamily={FONT} fontWeight="700" fontSize="13" fill="#CBD5E1">{spec.watts}W</text>
    </svg>
  );
}

function CaseArt({ spec, color, view, animate, className }: { spec: CaseSpec; color: string; view: ArtView; animate: boolean; className?: string }) {
  const h = spec.size === 'mini' ? 200 : spec.size === 'mid' ? 280 : 330;
  const w = spec.size === 'mini' ? 150 : spec.size === 'mid' ? 190 : 215;
  const x0 = (300 - w) / 2;
  const y0 = 350 - h - 10;
  const shell = spec.material === 'aluminum' ? '#3B4452' : '#1A2029';
  if (view === 'back') {
    return (
      <svg viewBox="0 0 300 350" className={className} role="img" aria-label="Case side">
        <rect x={x0} y={y0} width={w} height={h} rx="10" fill={shell} stroke="#3A4556" strokeWidth="2" />
        {spec.material === 'glass' ? (
          <rect x={x0 + 10} y={y0 + 10} width={w - 20} height={h - 20} rx="6" fill="#0F141B" stroke={color} strokeOpacity="0.5" opacity="0.9" />
        ) : (
          <rect x={x0 + 14} y={y0 + 14} width={w - 28} height={h - 28} rx="6" fill={shell} stroke="#2A3545" />
        )}
        {spec.radiatorMm > 0 && <rect x={x0 + 20} y={y0 + 18} width={w - 40} height="14" rx="3" fill="#252D3A" />}
        <rect x={x0 + 18} y={y0 + h - 60} width={w * 0.5} height="42" rx="4" fill="#252D3A" />
      </svg>
    );
  }
  const fans = Math.min(3, spec.fans);
  const fanR = Math.min(w / 2 - 22, (h - 80) / Math.max(1, fans) / 2 - 4);
  return (
    <svg viewBox="0 0 300 350" className={className} role="img" aria-label="Case front">
      <rect x={x0} y={y0} width={w} height={h} rx="10" fill={shell} stroke="#3A4556" strokeWidth="2" />
      <rect x={x0 + 14} y={y0 + 14} width={w - 28} height={h - 28} rx="6" fill="#141A23" />
      {spec.airflow === 'mesh' &&
        Array.from({ length: Math.floor((h - 40) / 10) }).map((_, i) => (
          <line key={i} x1={x0 + 18} x2={x0 + w - 18} y1={y0 + 20 + i * 10} y2={y0 + 20 + i * 10} stroke="#2B3442" strokeWidth="4" strokeDasharray="4 3" />
        ))}
      {spec.airflow === 'vented' &&
        Array.from({ length: 8 }).map((_, i) => <rect key={i} x={x0 + 6} y={y0 + 30 + i * 22} width="6" height="14" rx="2" fill="#0B0F15" />)}
      {spec.airflow !== 'closed' && Array.from({ length: fans }).map((_, i) => <Fan key={i} cx={x0 + w / 2} cy={y0 + 40 + fanR + i * (fanR * 2 + 8)} r={fanR} animate={animate} />)}
      {spec.rgb && <rect x={x0 + 14} y={y0 + 14} width={w - 28} height={h - 28} rx="6" fill="none" stroke={color} strokeWidth="3" opacity="0.8" />}
      <circle cx={x0 + w / 2} cy={y0 + h - 22} r="6" fill="#0D1117" stroke={color} strokeWidth="2" />
    </svg>
  );
}

function CoolerArt({ spec, color, brand, view, animate, className }: { spec: CoolerSpec; color: string; brand: string; view: ArtView; animate: boolean; className?: string }) {
  if (spec.type === 'aio') {
    const fans = Math.max(1, Math.round(spec.radiatorMm / 120));
    const len = fans * 90 + 20;
    const x0 = (320 - len) / 2;
    return (
      <svg viewBox="0 0 320 240" className={className} role="img" aria-label="Liquid cooler">
        <rect x={x0} y="30" width={len} height="100" rx="6" fill="#1C232E" stroke="#3A4556" strokeWidth="2" />
        {view === 'front'
          ? Array.from({ length: fans }).map((_, i) => <Fan key={i} cx={x0 + 55 + i * 90} cy={80} r={40} animate={animate} />)
          : Array.from({ length: 30 }).map((_, i) => <rect key={i} x={x0 + 6 + i * ((len - 12) / 30)} y="38" width="2" height="84" fill="#2B3442" />)}
        <path d={`M${x0 + 20} 130 C ${x0 + 20} 190, 140 170, 150 190`} stroke="#0B0F15" strokeWidth="9" fill="none" />
        <path d={`M${x0 + 40} 130 C ${x0 + 40} 200, 170 170, 170 190`} stroke="#0B0F15" strokeWidth="9" fill="none" />
        <circle cx="160" cy="205" r="26" fill="#252D3A" stroke={spec.rgb ? color : '#3A4556'} strokeWidth="4" />
        <text x="160" y="209" textAnchor="middle" fontFamily={FONT} fontWeight="800" fontSize="9" fill="#CBD5E1">{brand.slice(0, 5)}</text>
      </svg>
    );
  }
  if (spec.type === 'lowProfile') {
    return (
      <svg viewBox="0 0 300 220" className={className} role="img" aria-label="Low-profile cooler">
        {Array.from({ length: 18 }).map((_, i) => <rect key={i} x={60 + i * 10} y={view === 'front' ? 110 : 90} width="5" height="60" fill="#9CA3AF" />)}
        <rect x="55" y="165" width="190" height="14" rx="3" fill={spec.copperBase ? '#B87333' : '#6B7280'} />
        {view === 'front' && <Fan cx={150} cy={100} r={spec.fanMm * 0.55} animate={animate} />}
      </svg>
    );
  }
  const dual = spec.type === 'dualTower';
  const towers = dual ? 2 : 1;
  return (
    <svg viewBox="0 0 300 260" className={className} role="img" aria-label="Tower cooler">
      {Array.from({ length: spec.heatpipes }).map((_, i) => (
        <path key={i} d={`M${110 + i * (80 / spec.heatpipes)} 230 v -190`} stroke={spec.copperBase ? '#B87333' : '#9CA3AF'} strokeWidth="5" />
      ))}
      {Array.from({ length: towers }).map((_, t) => (
        <g key={t}>
          {Array.from({ length: 22 }).map((_, i) => (
            <rect key={i} x={dual ? 60 + t * 100 : 90} y={30 + i * 8} width={dual ? 80 : 120} height="3" fill="#B8C0CC" />
          ))}
        </g>
      ))}
      <rect x="110" y="214" width="80" height="20" rx="3" fill={spec.copperBase ? '#B87333' : '#6B7280'} />
      {view === 'front' && Array.from({ length: Math.min(spec.fans, towers + 1) }).map((_, i) => (
        <Fan key={i} cx={dual ? 100 + i * 100 : 150} cy={115} r={Math.min(70, spec.fanMm * 0.5)} animate={animate} />
      ))}
      {spec.rgb && <rect x="90" y="22" width="120" height="6" rx="3" fill={color} />}
    </svg>
  );
}

const SHELL: Record<LaptopSpec['material'], string> = { plastic: '#1A2029', aluminum: '#4A5361', magnesium: '#2E3440' };

function LaptopArt({ spec, color, brand, view, className }: { spec: LaptopSpec; color: string; brand: string; view: ArtView; className?: string }) {
  const w = 150 + spec.screenIn * 8;
  const x0 = (320 - w) / 2;
  const shell = SHELL[spec.material];
  if (view === 'back') {
    // Underside: vents over the fans, battery outline and feet.
    const vents = spec.fans * 7;
    return (
      <svg viewBox="0 0 320 240" className={className} role="img" aria-label="Laptop underside">
        <rect x={x0} y="40" width={w} height="160" rx="12" fill={shell} stroke="#3A4556" strokeWidth="2" />
        {Array.from({ length: vents }).map((_, i) => <rect key={i} x={x0 + 20 + i * ((w - 40) / vents)} y="58" width={(w - 40) / vents - 3} height="34" rx="2" fill="#0B0F15" />)}
        <rect x={x0 + 24} y="110" width={w - 48} height={30 + spec.batteryWh * 0.4} rx="6" fill="none" stroke="#5B6575" strokeDasharray="4 3" />
        <text x={x0 + w / 2} y={128 + spec.batteryWh * 0.2} textAnchor="middle" fontFamily={FONT} fontSize="11" fill="#94A3B8">{spec.batteryWh} Wh</text>
        {[0, 1].map((i) => <rect key={i} x={i ? x0 + w - 40 : x0 + 16} y="186" width="24" height="6" rx="3" fill="#0B0F15" />)}
      </svg>
    );
  }
  const screenH = w * (spec.screenIn >= 16 ? 0.6 : 0.58);
  const bezel = spec.material === 'plastic' ? 10 : 6;
  const res: Record<LaptopSpec['resolution'], number> = { vga: 6, xga: 8, hd: 10, fhd: 12, qhd: 14, uhd: 16 };
  return (
    <svg viewBox="0 0 320 240" className={className} role="img" aria-label="Laptop">
      <rect x={x0} y={196 - screenH} width={w} height={screenH} rx="8" fill={shell} stroke="#3A4556" strokeWidth="2" />
      <rect x={x0 + bezel} y={196 - screenH + bezel} width={w - bezel * 2} height={screenH - bezel * 2} rx="3" fill={spec.panel === 'oled' ? '#05070A' : '#0E1622'} />
      {Array.from({ length: res[spec.resolution] }).map((_, i) => (
        <rect key={i} x={x0 + bezel + 10} y={196 - screenH + bezel + 10 + i * ((screenH - bezel * 2 - 20) / res[spec.resolution])} width={(w - bezel * 2 - 20) * (0.3 + ((i * 37) % 60) / 100)} height="2" rx="1" fill={color} opacity={0.15 + (spec.panel === 'oled' ? 0.25 : 0.1)} />
      ))}
      {spec.webcam !== 'none' && <circle cx={x0 + w / 2} cy={196 - screenH + bezel / 2} r="2" fill="#475569" />}
      <path d={`M${x0 - 14} 198 L${x0 + w + 14} 198 L${x0 + w + 4} 212 L${x0 - 4} 212 Z`} fill={shell} stroke="#3A4556" strokeWidth="2" />
      <rect x={x0 + w / 2 - 22} y="200" width="44" height="4" rx="2" fill="#0B0F15" />
      {spec.keyboard !== 'basic' && <rect x={x0 + 8} y="198" width={w - 16} height="1.5" fill={spec.keyboard === 'rgb' ? '#A855F7' : '#93C5FD'} opacity="0.7" />}
      <text x={x0 + w / 2} y={196 - bezel / 2 - 1} textAnchor="middle" fontFamily={FONT} fontWeight="800" fontSize="7" fill="#94A3B8">{brand.slice(0, 10)}</text>
    </svg>
  );
}

function ServerArt({ spec, color, brand, view, animate, className }: { spec: ServerSpec; color: string; brand: string; view: ArtView; animate: boolean; className?: string }) {
  if (spec.formFactor === 'tower') return <PcArt spec={{ kind: 'desktop', formFactor: 'full', cpu: spec.cpu, gpu: spec.gpus ? spec.gpu : null, ramGB: 0, ramType: spec.ramType, storageType: spec.driveType, storageGB: spec.driveGB, psuW: 0, psuTier: 'gold', cooler: 'tower', os: true }} color={color} view={view} animate={animate} className={className} />;
  const units = spec.formFactor === 'blade' ? 1 : Number(spec.formFactor.replace('u', ''));
  const uh = 34;
  const h = units * uh;
  const y0 = (240 - h) / 2;
  const w = 290;
  const x0 = 15;
  if (view === 'back') {
    return (
      <svg viewBox="0 0 320 240" className={className} role="img" aria-label="Server rear">
        <rect x={x0} y={y0} width={w} height={h} rx="3" fill="#161B22" stroke="#3A4556" strokeWidth="2" />
        {Array.from({ length: spec.redundantPsu ? 2 : 1 }).map((_, i) => <rect key={i} x={x0 + w - 60 - i * 54} y={y0 + 4} width="50" height={Math.min(h - 8, 26)} rx="2" fill="#0B0F15" stroke="#4B5563" />)}
        {Array.from({ length: spec.nic === '1g' ? 2 : 4 }).map((_, i) => <rect key={i} x={x0 + 12 + i * 16} y={y0 + 8} width="12" height="10" fill={spec.nic === '1g' ? '#64748B' : '#38BDF8'} />)}
        {Array.from({ length: Math.min(spec.gpus, 8) }).map((_, i) => <rect key={i} x={x0 + 12 + i * 22} y={y0 + h - 22} width="18" height="14" fill={color} opacity="0.6" />)}
      </svg>
    );
  }
  const bays = Math.min(spec.drives, units * 12);
  const perRow = Math.min(12, Math.max(4, Math.ceil(bays / units)));
  return (
    <svg viewBox="0 0 320 240" className={className} role="img" aria-label="Rack server">
      <rect x={x0} y={y0} width={w} height={h} rx="3" fill="#1A2029" stroke="#3A4556" strokeWidth="2" />
      <rect x={x0} y={y0} width="10" height={h} fill="#2B3442" />
      <rect x={x0 + w - 10} y={y0} width="10" height={h} fill="#2B3442" />
      {Array.from({ length: bays }).map((_, i) => {
        const row = Math.floor(i / perRow);
        const col = i % perRow;
        const bw = (w - 90) / perRow;
        return <rect key={i} x={x0 + 18 + col * bw} y={y0 + 5 + row * uh} width={bw - 3} height={uh - 10} rx="2" fill="#0B0F15" stroke={spec.hotSwap ? '#4B5563' : '#1F2937'} />;
      })}
      <circle cx={x0 + w - 30} cy={y0 + 12} r="3" fill="#22C55E" />
      {spec.bmc && <circle cx={x0 + w - 42} cy={y0 + 12} r="3" fill="#3B82F6" />}
      <text x={x0 + w - 22} y={y0 + h - 8} textAnchor="end" fontFamily={FONT} fontWeight="800" fontSize="10" fill={color}>{brand.slice(0, 10)}</text>
    </svg>
  );
}
