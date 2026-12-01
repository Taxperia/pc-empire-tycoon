/**
 * UI-side game store. Mirrors the worker's latest snapshot and exposes async actions. Components
 * read the snapshot (read-only) and send commands; they never mutate game state themselves.
 */
import { create } from 'zustand';
import { SPEEDS, formatDate, toDate, type Speed } from '@engine/core/time';
import { SAVE_VERSION, type Command, type CommandResult, type GameState, type NewGameOptions } from '@engine/index';
import { saves, slotName } from '@/lib/saves';
import type { FromWorker, ToWorker } from '@/worker/sim.worker';
import { t } from '@/i18n';

export type Screen = 'menu' | 'newGame' | 'load' | 'settings' | 'game';
export type Page = 'dashboard' | 'news' | 'newProduct' | 'portfolio' | 'research' | 'employees' | 'operations' | 'finance' | 'market' | 'invest' | 'tenders' | 'worldMap';

export interface Toast {
  id: number;
  kind: 'info' | 'ok' | 'error';
  text: string;
}

interface GameStore {
  screen: Screen;
  page: Page;
  state: GameState | null;
  speed: Speed;
  slot: string | null;
  lastSave: number | null;
  saving: boolean;
  toasts: Toast[];
  selectedProduct: string | null;
  setScreen: (s: Screen) => void;
  go: (p: Page, productId?: string | null) => void;
  newGame: (o: NewGameOptions) => void;
  loadSlot: (slot: string) => Promise<void>;
  exitToMenu: () => Promise<void>;
  setSpeed: (s: Speed) => void;
  send: (cmd: Command) => Promise<CommandResult>;
  save: (slot?: string) => Promise<void>;
  toast: (kind: Toast['kind'], text: string) => void;
}

const worker = new Worker(new URL('../worker/sim.worker.ts', import.meta.url), { type: 'module' });
const post = (m: ToWorker) => worker.postMessage(m);

let reqId = 0;
const pending = new Map<number, (v: unknown) => void>();
let loadedResolve: (() => void) | null = null;

function request<T>(build: (id: number) => ToWorker): Promise<T> {
  const id = ++reqId;
  return new Promise<T>((resolve) => {
    pending.set(id, resolve as (v: unknown) => void);
    post(build(id));
  });
}

let toastId = 0;

export const useGame = create<GameStore>((set, get) => ({
  screen: 'menu',
  page: 'dashboard',
  state: null,
  speed: 0,
  slot: null,
  lastSave: null,
  saving: false,
  toasts: [],
  selectedProduct: null,

  setScreen: (screen) => set({ screen }),
  go: (page, productId) => set({ page, selectedProduct: productId === undefined ? get().selectedProduct : productId }),

  newGame: (options) => {
    set({ state: null, slot: slotName(options.company.name), page: 'dashboard', speed: 0, lastSave: null });
    post({ type: 'new', options });
    set({ screen: 'game' });
  },

  loadSlot: async (slot) => {
    const { data, recovered } = await saves().read(slot);
    await new Promise<void>((resolve) => {
      loadedResolve = resolve;
      post({ type: 'load', text: data });
    });
    set({ slot, screen: 'game', page: 'dashboard', speed: 0, lastSave: Date.now() });
    if (recovered) get().toast('info', t('toast.recovered'));
  },

  exitToMenu: async () => {
    await get().save();
    post({ type: 'speed', daysPerSecond: 0 });
    post({ type: 'unload' });
    set({ screen: 'menu', state: null, speed: 0 });
  },

  setSpeed: (speed) => {
    if (!SPEEDS.includes(speed)) return;
    post({ type: 'speed', daysPerSecond: speed });
    set({ speed });
  },

  send: async (cmd) => {
    const r = await request<CommandResult>((id) => ({ type: 'cmd', id, cmd }));
    if (!r.ok) get().toast('error', t(r.error));
    return r;
  },

  save: async (slotArg) => {
    const s = get().state;
    const slot = slotArg ?? get().slot;
    if (!s || !slot || get().saving) return;
    set({ saving: true });
    try {
      const text = await request<string>((id) => ({ type: 'serialize', id }));
      const player = s.companies.find((c) => c.id === s.playerId);
      await saves().write(slot, text, {
        company: player?.name ?? '',
        gameDate: formatDate(toDate(s.settings.startYear, s.day)),
        version: SAVE_VERSION,
      });
      set({ lastSave: Date.now(), slot });
    } catch (err) {
      get().toast('error', `${t('toast.saveFailed')}: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      set({ saving: false });
    }
  },

  toast: (kind, text) => {
    const id = ++toastId;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, kind, text }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), 4500);
  },
}));

worker.onmessage = (e: MessageEvent<FromWorker>) => {
  const m = e.data;
  switch (m.type) {
    case 'state':
      useGame.setState({ state: m.state });
      if (m.state.gameOver && useGame.getState().speed !== 0) useGame.getState().setSpeed(0);
      if (loadedResolve) {
        loadedResolve();
        loadedResolve = null;
      }
      break;
    case 'cmdResult':
      pending.get(m.id)?.(m.result);
      pending.delete(m.id);
      break;
    case 'serialized':
      pending.get(m.id)?.(m.text);
      pending.delete(m.id);
      break;
    case 'error':
      if (m.id !== undefined) {
        pending.get(m.id)?.({ ok: false, error: m.message });
        pending.delete(m.id);
      }
      useGame.getState().toast('error', m.message);
      if (loadedResolve) {
        loadedResolve();
        loadedResolve = null;
      }
      break;
  }
};
