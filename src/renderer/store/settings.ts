/** Player preferences (persisted locally, separate from save games). */
import { create } from 'zustand';

export type Theme = 'dark' | 'light' | 'amoled' | 'system';

export interface Settings {
  theme: Theme;
  uiScale: number;
  reducedMotion: boolean;
  /** Autosave interval in real minutes (0 = off). */
  autosaveMinutes: number;
  /** Autosave also at the start of every in-game month. */
  autosaveMonthly: boolean;
  pauseOnEvents: boolean;
}

const DEFAULTS: Settings = {
  theme: 'dark',
  uiScale: 1,
  reducedMotion: false,
  autosaveMinutes: 5,
  autosaveMonthly: false,
  pauseOnEvents: false,
};

function load(): Settings {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem('pcet.settings') ?? '{}') as Partial<Settings>) };
  } catch {
    return DEFAULTS;
  }
}

export const useSettings = create<Settings & { set: (p: Partial<Settings>) => void }>((set, get) => ({
  ...load(),
  set: (patch) => {
    set(patch);
    const { set: _s, ...rest } = get();
    localStorage.setItem('pcet.settings', JSON.stringify(rest));
    applySettings();
  },
}));

export function applySettings(): void {
  const s = useSettings.getState();
  const root = document.documentElement;
  const theme = s.theme === 'system' ? (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : s.theme;
  root.dataset.theme = theme;
  root.dataset.reducedMotion = String(s.reducedMotion);
  (document.body.style as CSSStyleDeclaration & { zoom: string }).zoom = String(s.uiScale);
}
