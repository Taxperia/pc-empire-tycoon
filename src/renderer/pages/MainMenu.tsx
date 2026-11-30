/** Main menu (spec §53) with an original isometric tech-campus composition. */
import { FolderOpen, Play, Plus, Power, Settings as SettingsIcon, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SAVE_VERSION } from '@engine/index';
import { Button, Empty, Modal } from '@/components/ui';
import { useT } from '@/i18n';
import { saves, isDesktop, type SaveMeta } from '@/lib/saves';
import { useGame } from '@/store/game';
import { SettingsPanel } from './SettingsPage';

function Campus() {
  // Original isometric composition: a campus block, a CPU and a graphics card floating above.
  const iso = (x: number, y: number) => `${300 + (x - y) * 0.866 * 40},${260 + (x + y) * 0.5 * 40}`;
  const block = (x: number, y: number, w: number, d: number, h: number, top: string, left: string, right: string, key: string) => {
    const lift = (pt: string) => {
      const [a, b] = pt.split(',').map(Number);
      return `${a},${(b as number) - h}`;
    };
    const p1 = iso(x, y), p2 = iso(x + w, y), p3 = iso(x + w, y + d), p4 = iso(x, y + d);
    return (
      <g key={key}>
        <polygon points={`${lift(p1)} ${lift(p2)} ${lift(p3)} ${lift(p4)}`} fill={top} />
        <polygon points={`${p4} ${p3} ${lift(p3)} ${lift(p4)}`} fill={left} />
        <polygon points={`${p2} ${p3} ${lift(p3)} ${lift(p2)}`} fill={right} />
      </g>
    );
  };
  return (
    <svg viewBox="0 0 600 560" className="h-full w-full">
      <defs>
        <radialGradient id="glow" cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="rgb(var(--accent))" stopOpacity="0.25" />
          <stop offset="1" stopColor="rgb(var(--accent))" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="600" height="560" fill="url(#glow)" />
      {block(-3, -3, 7, 7, 6, '#1C2532', '#111720', '#161D27', 'ground')}
      {block(-2, -2, 2, 2, 120, '#263244', '#161D27', '#1C2532', 'tower')}
      {block(1, -2, 2.5, 1.5, 70, '#263244', '#161D27', '#1C2532', 'lab')}
      {block(-2, 1, 1.5, 2.5, 55, '#263244', '#161D27', '#1C2532', 'fab')}
      {block(1, 1, 2.5, 2.5, 34, '#2A3545', '#161D27', '#1C2532', 'hall')}
      {Array.from({ length: 6 }).map((_, i) => (
        <rect key={i} x={238 + (i % 2) * 18} y={150 + Math.floor(i / 2) * 26} width="10" height="14" fill="rgb(var(--accent))" opacity={0.3 + (i % 3) * 0.2} />
      ))}
      <g transform="translate(410 90) rotate(-12)">
        <rect width="110" height="110" rx="10" fill="#1E5A35" />
        <rect x="14" y="14" width="82" height="82" rx="6" fill="#B8C0CC" />
        <rect x="14" y="14" width="82" height="8" rx="3" fill="rgb(var(--accent))" />
      </g>
      <g transform="translate(70 380) rotate(8)">
        <rect width="200" height="64" rx="8" fill="#1C232E" stroke="#3A4556" />
        <circle cx="50" cy="32" r="24" fill="#141A23" stroke="#3A4556" />
        <circle cx="120" cy="32" r="24" fill="#141A23" stroke="#3A4556" />
        <rect y="0" width="200" height="5" rx="2" fill="rgb(var(--accent2))" />
      </g>
    </svg>
  );
}

function LoadDialog({ onClose }: { onClose: () => void }) {
  const t = useT();
  const loadSlot = useGame((s) => s.loadSlot);
  const toast = useGame((s) => s.toast);
  const [list, setList] = useState<SaveMeta[] | null>(null);
  const refresh = () => void saves().list().then(setList);
  useEffect(refresh, []);
  return (
    <Modal title={t('menu.load')} onClose={onClose} width={620}>
      {list === null ? (
        <div className="text-muted">…</div>
      ) : list.length === 0 ? (
        <Empty icon={<FolderOpen />} title={t('load.empty')} />
      ) : (
        <div className="divide-y divide-line rounded-card border border-line">
          {list.map((m) => (
            <div key={m.slot} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{m.company || m.slot}</div>
                <div className="num text-xs text-muted">
                  {m.gameDate} · {new Date(m.savedAt).toLocaleString()} {m.version > SAVE_VERSION ? '⚠' : ''}
                </div>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() =>
                  void loadSlot(m.slot).catch((e: unknown) => toast('error', `${t('toast.loadFailed')}: ${e instanceof Error ? e.message : String(e)}`))
                }
              >
                {t('action.load')}
              </Button>
              <Button variant="ghost" size="sm" aria-label={t('action.delete')} onClick={() => void saves().remove(m.slot).then(refresh)}>
                <Trash2 size={15} />
              </Button>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

export function MainMenu() {
  const t = useT();
  const setScreen = useGame((s) => s.setScreen);
  const loadSlot = useGame((s) => s.loadSlot);
  const toast = useGame((s) => s.toast);
  const [latest, setLatest] = useState<SaveMeta | null>(null);
  const [dialog, setDialog] = useState<'load' | 'settings' | null>(null);
  useEffect(() => void saves().list().then((l) => setLatest(l[0] ?? null)), [dialog]);

  const item = (icon: React.ReactNode, label: string, onClick: () => void, disabled = false, primary = false) => (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex h-12 w-full items-center gap-3 rounded-btn px-4 text-left text-[15px] font-medium transition-colors disabled:opacity-35 ${primary ? 'bg-accent text-white hover:bg-accent/90' : 'text-text hover:bg-hover'}`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div className="grid h-full grid-cols-[minmax(340px,420px)_1fr] bg-bg">
      <div className="flex flex-col justify-between border-r border-line bg-sidebar p-10">
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-[0.3em] text-accent">{t('menu.tagline')}</div>
          <h1 className="text-[34px] font-black leading-tight tracking-tight">PC Empire<br />Tycoon</h1>
          <div className="mt-10 space-y-1.5">
            {item(<Play size={18} />, t('menu.continue'), () => latest && void loadSlot(latest.slot).catch((e: unknown) => toast('error', String(e))), !latest, !!latest)}
            {item(<Plus size={18} />, t('menu.new'), () => setScreen('newGame'), false, !latest)}
            {item(<FolderOpen size={18} />, t('menu.load'), () => setDialog('load'))}
            {item(<SettingsIcon size={18} />, t('menu.settings'), () => setDialog('settings'))}
            {isDesktop() && item(<Power size={18} />, t('menu.quit'), () => window.close())}
          </div>
        </div>
        <div className="text-xs text-muted">
          {latest ? t('menu.lastSave', { company: latest.company, date: latest.gameDate }) : t('menu.noSave')}
          <div className="num mt-1">v0.5.0 · {t('menu.phase')}</div>
        </div>
      </div>
      <div className="relative overflow-hidden">
        <Campus />
      </div>
      {dialog === 'load' && <LoadDialog onClose={() => setDialog(null)} />}
      {dialog === 'settings' && <SettingsPanel onClose={() => setDialog(null)} />}
    </div>
  );
}
