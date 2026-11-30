/**
 * Simulation worker. Owns the authoritative GameState so economic and AI calculations never
 * block the UI thread. The UI sends commands and speed changes; the worker posts snapshots.
 */
import {
  advanceDay,
  applyCommand,
  createGame,
  deserialize,
  serialize,
  type Command,
  type GameState,
  type NewGameOptions,
} from '@engine/index';

export type ToWorker =
  | { type: 'new'; options: NewGameOptions }
  | { type: 'load'; text: string }
  | { type: 'speed'; daysPerSecond: number }
  | { type: 'cmd'; id: number; cmd: Command }
  | { type: 'serialize'; id: number }
  | { type: 'unload' };

export type FromWorker =
  | { type: 'state'; state: GameState }
  | { type: 'cmdResult'; id: number; result: ReturnType<typeof applyCommand> }
  | { type: 'serialized'; id: number; text: string }
  | { type: 'error'; message: string; id?: number };

let state: GameState | null = null;
let daysPerSecond = 0;
let carry = 0;
let last = performance.now();
let dirty = false;

const post = (m: FromWorker) => (self as unknown as Worker).postMessage(m);

function publish(): void {
  if (state) post({ type: 'state', state });
  dirty = false;
}

const TICK_MS = 100;
setInterval(() => {
  const now = performance.now();
  const dt = Math.min(1000, now - last);
  last = now;
  if (!state || daysPerSecond <= 0 || state.gameOver) {
    if (dirty) publish();
    return;
  }
  carry += (dt / 1000) * daysPerSecond;
  let days = Math.floor(carry);
  carry -= days;
  if (days <= 0 && !dirty) return;
  while (days-- > 0 && !state.gameOver) advanceDay(state);
  publish();
}, TICK_MS);

self.onmessage = (e: MessageEvent<ToWorker>) => {
  const m = e.data;
  try {
    switch (m.type) {
      case 'new':
        state = createGame(m.options);
        daysPerSecond = 0;
        publish();
        break;
      case 'load':
        state = deserialize(m.text);
        daysPerSecond = 0;
        publish();
        break;
      case 'unload':
        state = null;
        daysPerSecond = 0;
        break;
      case 'speed':
        daysPerSecond = Math.max(0, Math.min(50, m.daysPerSecond));
        carry = 0;
        last = performance.now();
        break;
      case 'cmd': {
        if (!state) throw new Error('No game loaded');
        const result = applyCommand(state, m.cmd);
        post({ type: 'cmdResult', id: m.id, result });
        dirty = true;
        publish();
        break;
      }
      case 'serialize':
        if (!state) throw new Error('No game loaded');
        post({ type: 'serialized', id: m.id, text: serialize(state) });
        break;
    }
  } catch (err) {
    post({ type: 'error', message: err instanceof Error ? err.message : String(err), id: 'id' in m ? m.id : undefined });
  }
};
