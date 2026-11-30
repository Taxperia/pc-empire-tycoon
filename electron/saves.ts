import fs from 'node:fs';
import path from 'node:path';

/** Save slots are plain names; anything else is rejected before touching the file system. */
const SLOT_RE = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_BYTES = 200 * 1024 * 1024;

export interface SaveMeta {
  slot: string;
  company: string;
  gameDate: string;
  savedAt: string;
  version: number;
}

function assertSlot(slot: unknown): string {
  if (typeof slot !== 'string' || !SLOT_RE.test(slot)) throw new Error('Invalid save slot name');
  return slot;
}

function parseMeta(meta: unknown, slot: string): SaveMeta {
  const m = (meta ?? {}) as Record<string, unknown>;
  const str = (v: unknown, max = 120) => (typeof v === 'string' ? v.slice(0, max) : '');
  return {
    slot,
    company: str(m.company),
    gameDate: str(m.gameDate, 32),
    savedAt: new Date().toISOString(),
    version: typeof m.version === 'number' && Number.isFinite(m.version) ? m.version : 0,
  };
}

/**
 * Atomic save storage: data is written to a temp file, fsynced, the previous save is kept as
 * `.bak`, and then the temp file is renamed into place. A failed write never destroys the last
 * good save, and a corrupt main file falls back to the backup on load.
 */
export class SaveStore {
  constructor(private readonly dir: string) {
    fs.mkdirSync(dir, { recursive: true });
  }

  private file(slot: string, ext: string): string {
    return path.join(this.dir, `${slot}.${ext}`);
  }

  list(): SaveMeta[] {
    return fs
      .readdirSync(this.dir)
      .filter((f) => f.endsWith('.meta.json'))
      .map((f) => {
        try {
          return JSON.parse(fs.readFileSync(path.join(this.dir, f), 'utf8')) as SaveMeta;
        } catch {
          return null;
        }
      })
      .filter((m): m is SaveMeta => m !== null)
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  }

  read(slotArg: unknown): { data: string; recovered: boolean } {
    const slot = assertSlot(slotArg);
    const main = this.file(slot, 'save.json');
    const bak = this.file(slot, 'save.json.bak');
    for (const [p, recovered] of [[main, false], [bak, true]] as const) {
      try {
        const data = fs.readFileSync(p, 'utf8');
        JSON.parse(data); // integrity check
        return { data, recovered };
      } catch {
        /* try next */
      }
    }
    throw new Error('Save not found or corrupt');
  }

  write(slotArg: unknown, data: unknown, meta: unknown): SaveMeta {
    const slot = assertSlot(slotArg);
    if (typeof data !== 'string' || data.length > MAX_BYTES) throw new Error('Invalid save payload');
    JSON.parse(data); // never persist something we cannot load back
    const target = this.file(slot, 'save.json');
    const tmp = this.file(slot, 'save.json.tmp');
    const fd = fs.openSync(tmp, 'w');
    try {
      fs.writeSync(fd, data);
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    if (fs.existsSync(target)) fs.copyFileSync(target, this.file(slot, 'save.json.bak'));
    fs.renameSync(tmp, target);
    const m = parseMeta(meta, slot);
    fs.writeFileSync(this.file(slot, 'meta.json'), JSON.stringify(m));
    return m;
  }

  remove(slotArg: unknown): void {
    const slot = assertSlot(slotArg);
    for (const ext of ['save.json', 'save.json.bak', 'save.json.tmp', 'meta.json']) {
      fs.rmSync(this.file(slot, ext), { force: true });
    }
  }
}
