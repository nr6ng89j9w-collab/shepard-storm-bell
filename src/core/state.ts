// The whole save-able game state lives here.
export type KidId = 'shepard' | 'andrew' | 'bo';
export interface Member { id: KidId; lv: number; xp: number; hp: number; mhp: number; atk: number; def: number; spd: number }
export interface GameState {
  v: number;
  map: string; x: number; y: number; facing: 'up' | 'down' | 'left' | 'right';
  flags: Record<string, number | boolean | string>;
  party: KidId[];
  members: Record<string, Member>;
  items: Record<string, number>;
  shells: number;
  playMs: number;
  savedAt: number;
  label: string; // human-readable checkpoint name shown on Continue
}

export const KIDS: Record<KidId, { name: string; color: string; base: Omit<Member, 'id' | 'lv' | 'xp' | 'hp'>; grow: [number, number, number, number] }> = {
  shepard: { name: 'Shepard', color: '#ffcf6a', base: { mhp: 30, atk: 7, def: 4, spd: 5 }, grow: [6, 2, 1, 1] },
  andrew: { name: 'Andrew', color: '#8fd3ff', base: { mhp: 34, atk: 6, def: 3, spd: 6 }, grow: [7, 1, 1, 1] },
  bo: { name: 'Bo', color: '#8af0a8', base: { mhp: 24, atk: 4, def: 2, spd: 7 }, grow: [5, 1, 1, 1] },
};

export function xpForLevel(lv: number) { return Math.round(8 * Math.pow(lv, 1.6)); }

export function newMember(id: KidId, lv = 1): Member {
  const k = KIDS[id];
  const m: Member = { id, lv: 1, xp: 0, hp: k.base.mhp, ...k.base };
  while (m.lv < lv) levelUp(m);
  m.hp = m.mhp;
  return m;
}

export function levelUp(m: Member) {
  const g = KIDS[m.id].grow;
  m.lv++;
  m.mhp += g[0]; m.atk += g[1]; m.def += g[2]; m.spd += g[3];
  if (m.lv % 2 === 0) m.atk += 1;
  m.hp = Math.min(m.mhp, m.hp + g[0]);
}

export function newGame(): GameState {
  return {
    v: 1, map: 'prologue', x: 7, y: 13, facing: 'up', flags: {}, party: ['shepard', 'andrew'],
    members: { shepard: newMember('shepard'), andrew: newMember('andrew') },
    items: { bun: 2 }, shells: 0, playMs: 0, savedAt: 0, label: 'Prologue',
  };
}

export let G: GameState = newGame();
export function setState(s: GameState) { G = s; }

export const ITEMS: Record<string, { name: string; desc: string; battle: boolean; target: 'one' | 'all' | 'down' }> = {
  bun: { name: 'Kelp Bun', desc: 'Salty and squishy. Heals 25 HP.', battle: true, target: 'one' },
  cocoa: { name: 'Hot Cocoa', desc: 'Warms the whole party. Heals 15 HP each.', battle: true, target: 'all' },
  salts: { name: 'Sea Salts', desc: 'A sharp sniff wakes a fallen friend.', battle: true, target: 'down' },
};

export const flag = (k: string) => G.flags[k];
export const setFlag = (k: string, v: number | boolean | string = true) => { G.flags[k] = v; };
export const healAll = () => { for (const id of G.party) G.members[id].hp = G.members[id].mhp; };
