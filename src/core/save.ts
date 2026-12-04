// Local saves with a checksum and a backup slot, so a torn or corrupted write
// (e.g. the app being killed mid-save) falls back to the previous good save.
import { G, GameState, setState } from './state';

const MAIN = 'stormbell.save.v1';
const BAK = 'stormbell.save.v1.bak';
const mem: Record<string, string> = {}; // used if localStorage is unavailable

function get(k: string): string | null {
  try { return localStorage.getItem(k); } catch { return mem[k] ?? null; }
}
function put(k: string, v: string) {
  try { localStorage.setItem(k, v); } catch { mem[k] = v; }
}
function del(k: string) {
  try { localStorage.removeItem(k); } catch { /* ignore */ }
  delete mem[k];
}

function sum(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
}

function decode(raw: string | null): GameState | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw);
    if (!o || typeof o.data !== 'string' || sum(o.data) !== o.sum) return null;
    const s = JSON.parse(o.data) as GameState;
    if (!s || s.v !== 1 || !s.map || !s.members || !Array.isArray(s.party)) return null;
    return s;
  } catch { return null; }
}

export let lastSaveOk = true;

export function writeSave(label?: string): boolean {
  if (label) G.label = label;
  G.savedAt = Date.now();
  const data = JSON.stringify(G);
  const payload = JSON.stringify({ data, sum: sum(data) });
  const prev = get(MAIN);
  if (decode(prev)) put(BAK, prev!);
  put(MAIN, payload);
  lastSaveOk = !!decode(get(MAIN));
  return lastSaveOk;
}

export interface LoadResult { state: GameState; recovered: boolean }
export function readSave(): LoadResult | null {
  const a = decode(get(MAIN));
  if (a) return { state: a, recovered: false };
  const b = decode(get(BAK));
  if (b) {
    // repair the main slot from the backup
    put(MAIN, get(BAK)!);
    return { state: b, recovered: true };
  }
  return null;
}

export function hasSave() { return !!readSave(); }

export function loadSave(): LoadResult | null {
  const r = readSave();
  if (r) setState(JSON.parse(JSON.stringify(r.state)));
  return r;
}

export function eraseSave() { del(MAIN); del(BAK); }

export const SAVE_KEYS = { MAIN, BAK };
