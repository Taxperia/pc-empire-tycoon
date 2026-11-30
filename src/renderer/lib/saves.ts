/**
 * Save storage. In the desktop app this goes through the preload bridge to the main process
 * (atomic writes + backup). In a plain browser (dev / tests) it falls back to localStorage.
 */
export interface SaveMeta {
  slot: string;
  company: string;
  gameDate: string;
  savedAt: string;
  version: number;
}

interface Bridge {
  saves: {
    list(): Promise<SaveMeta[]>;
    read(slot: string): Promise<{ data: string; recovered: boolean }>;
    write(slot: string, data: string, meta: Record<string, unknown>): Promise<SaveMeta>;
    remove(slot: string): Promise<void>;
  };
  version(): Promise<string>;
}

declare global {
  interface Window {
    pcet?: Bridge;
  }
}

const LS_PREFIX = 'pcet.save.';

const localBridge: Bridge['saves'] = {
  async list() {
    const out: SaveMeta[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(LS_PREFIX + 'meta.')) {
        try {
          out.push(JSON.parse(localStorage.getItem(k) ?? '') as SaveMeta);
        } catch {
          /* ignore */
        }
      }
    }
    return out.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  },
  async read(slot) {
    const data = localStorage.getItem(LS_PREFIX + 'data.' + slot);
    if (!data) throw new Error('Save not found');
    return { data, recovered: false };
  },
  async write(slot, data, meta) {
    const m: SaveMeta = {
      slot,
      company: String(meta.company ?? ''),
      gameDate: String(meta.gameDate ?? ''),
      version: Number(meta.version ?? 0),
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(LS_PREFIX + 'data.' + slot, data);
    localStorage.setItem(LS_PREFIX + 'meta.' + slot, JSON.stringify(m));
    return m;
  },
  async remove(slot) {
    localStorage.removeItem(LS_PREFIX + 'data.' + slot);
    localStorage.removeItem(LS_PREFIX + 'meta.' + slot);
  },
};

export const saves = (): Bridge['saves'] => window.pcet?.saves ?? localBridge;
export const isDesktop = (): boolean => !!window.pcet;

/** File-safe slot name derived from the company name. */
export function slotName(company: string): string {
  const base = company
    .normalize('NFKD')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return base || 'company';
}
