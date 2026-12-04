import { Pix } from './pix';
import { OUT } from './tiles';

// Character sprites: one template body, recoloured and dressed per character.
// Frame layout per sheet (16x20 each): 0-2 down (stand, stepA, stepB), 3-5 up, 6-8 right. Left = flipped right.
export const CH_W = 16, CH_H = 20;

const DOWN = [
  '....HHHHHHHH....',
  '...HHHHHHHHHH...',
  '...HHHHHHHHHH...',
  '...HhHHHHHHhH...',
  '...HSSSSSSSSH...',
  '...HSESSSSESH...',
  '...HSSSSSSSSH...',
  '....SSSmmSSS....',
  '....CCWWWWCC....',
  '...CCCCCCCCCC...',
  '...CCCCCCCCCC...',
  '...SccccccccS...',
  '....PPP..PPP....',
  '....BBB..BBB....',
];
const UP = [
  '....HHHHHHHH....',
  '...HHHHHHHHHH...',
  '...HHHHHHHHHH...',
  '...HHHHHHHHHH...',
  '...HHHHHHHHHH...',
  '...HHHHHHHHHH...',
  '...hHHHHHHHHh...',
  '....hhhhhhhh....',
  '....CCCCCCCC....',
  '...CCCCCCCCCC...',
  '...CCCCCCCCCC...',
  '...SccccccccS...',
  '....PPP..PPP....',
  '....BBB..BBB....',
];
const RIGHT = [
  '.....HHHHHH.....',
  '....HHHHHHHH....',
  '...HHHHHHHHHH...',
  '...HHHHHHHSSS...',
  '...HHHHHSSSSS...',
  '...HHHHSSSESS...',
  '...hHHHSSSSSS...',
  '....hHSSSSSS....',
  '.....CCCCCC.....',
  '.....CCCCCC.....',
  '.....CcCCCC.....',
  '.....cSccc......',
  '.....PP..PP.....',
  '.....BB..BBB....',
];
const STEP: Record<string, [string, string, string][]> = {
  // [arms row 11, legs row 12, feet row 13]
  down: [
    ['...SccccccccS...', '....PPP..BBB....', '....BBB.........'],
    ['...SccccccccS...', '....BBB..PPP....', '.........BBB....'],
  ],
  up: [
    ['...SccccccccS...', '....PPP..BBB....', '....BBB.........'],
    ['...SccccccccS...', '....BBB..PPP....', '.........BBB....'],
  ],
  right: [
    ['....Sccccc......', '....PPP..PP.....', '...BB.....BB....'],
    ['.....ccccS......', '.....PPPPP......', '.....BBBB.......'],
  ],
};

export type Build = 'kid' | 'big' | 'adult' | 'bigAdult';
export type Hair = 'short' | 'spiky' | 'bun' | 'long' | 'cap' | 'bald' | 'hood' | 'helm' | 'curly';
export type Gear = 'cloak' | 'shield' | 'axe' | 'spear' | 'sword' | 'satchel' | 'apron' | 'beard' | 'whistle' | 'barefoot' | 'staff' | 'armor' | 'sash' | 'lantern';

export interface CharSpec {
  build: Build;
  hair: Hair;
  gear?: Gear[];
  col: Record<string, string>; // H h S E C c W P B m (mouth/blush) + A accent K cloak T wood M metal F fur
}

function widen(rows: string[], from: number): string[] {
  return rows.map((r, i) => (i >= from ? (r.slice(0, 8) + r[8] + r.slice(8)).slice(1) : r));
}

function bodyRows(dir: 'down' | 'up' | 'right', step: number, build: Build): string[] {
  const base = (dir === 'down' ? DOWN : dir === 'up' ? UP : RIGHT).slice();
  if (step > 0) {
    const s = STEP[dir][step - 1];
    base[11] = s[0]; base[12] = s[1]; base[13] = s[2];
  }
  let rows = base;
  if (build === 'big' || build === 'bigAdult') {
    rows = [...rows.slice(0, 10), rows[9], ...rows.slice(10)];
    rows = widen(rows, 8);
  }
  if (build === 'adult' || build === 'bigAdult') {
    const legI = rows.length - 2;
    rows = [...rows.slice(0, 9), rows[9], ...rows.slice(9, legI), rows[legI].replace(/B/g, 'P'), ...rows.slice(legI)];
  }
  return rows;
}

function frame(spec: CharSpec, dir: 'down' | 'up' | 'right', step: number): Pix {
  const p = new Pix(CH_W, CH_H);
  const rows = bodyRows(dir, step, spec.build);
  const top = CH_H - 1 - rows.length; // leave 1px for bottom outline
  const gear = new Set(spec.gear || []);
  const c = { ...spec.col };
  if (gear.has('barefoot')) c.B = c.S;
  const map: Record<string, string> = {
    H: c.H, h: c.h || c.H, S: c.S, E: c.E || '#1b1622', C: c.C, c: c.c || c.C, W: c.W || c.C, P: c.P, B: c.B || '#2a2228', m: c.m || c.S,
  };
  // hair styles modify the head before painting
  const r = rows.slice();
  const hairRow = (i: number, s: string) => (r[i] = s);
  const hs = spec.hair;
  if (hs === 'bald') {
    if (dir === 'down') { hairRow(0, '....SSSSSSSS....'); hairRow(1, '...SSSSSSSSSS...'); hairRow(2, '...HSSSSSSSSH...'); hairRow(3, '...HSSSSSSSSH...'); }
    if (dir === 'up') { hairRow(0, '....SSSSSSSS....'); hairRow(1, '...SSSSSSSSSS...'); hairRow(2, '...SSSSSSSSSS...'); hairRow(3, '...HSSSSSSSSH...'); }
    if (dir === 'right') { hairRow(0, '.....SSSSSS.....'); hairRow(1, '....SSSSSSSS....'); hairRow(2, '...SSSSSSSSSS...'); hairRow(3, '...HHSSSSSSSS...'); }
  }
  if (hs === 'cap' || hs === 'helm') {
    const a = hs === 'helm' ? 'M' : 'A';
    if (dir === 'down') { hairRow(0, `....${a.repeat(8)}....`); hairRow(1, `...${a.repeat(10)}...`); hairRow(2, `...${a.repeat(10)}...`); hairRow(3, hs === 'cap' ? `..${a.repeat(12)}..` : '...HSSSSSSSSH...'); }
    if (dir === 'up') { hairRow(0, `....${a.repeat(8)}....`); hairRow(1, `...${a.repeat(10)}...`); hairRow(2, `...${a.repeat(10)}...`); hairRow(3, `...${a.repeat(10)}...`); }
    if (dir === 'right') { hairRow(0, `.....${a.repeat(6)}.....`); hairRow(1, `....${a.repeat(8)}....`); hairRow(2, `...${a.repeat(10)}...`); hairRow(3, hs === 'cap' ? `...HHH${a.repeat(9)}.` : '...HHHHHHHSSS...'); }
  }
  if (hs === 'hood') {
    const k = (s: string) => s.replace(/H/g, 'A').replace(/h/g, 'A');
    for (let i = 0; i < 8; i++) r[i] = k(r[i]);
    if (dir === 'down') { r[7] = '...ASSSmmSSSA...'; }
  }
  if (hs === 'curly') {
    if (dir !== 'up') r[3] = dir === 'down' ? '...HHhHHHHhHH...' : '...HHhHHHHSSS...';
  }
  p.grid(r, { ...map, A: c.A || '#7a4a8a', M: c.M || '#9aa0aa' }, 0, top);
  // extra hair shapes
  if (hs === 'spiky') {
    if (dir === 'down') p.grid(['....H.HH.HH.....', '.....HHHHHH.....'], map, 0, top - 2);
    if (dir === 'up') p.grid(['.....HH.HH.H....', '....HHHHHHH.....'], map, 0, top - 2);
    if (dir === 'right') p.grid(['.....H.HHH.H....', '....HHHHHHHH....'], map, 0, top - 2);
    if (dir === 'down') { p.set(3, top + 4, c.H); p.set(12, top + 4, c.H); }
  }
  if (hs === 'bun') {
    if (dir !== 'right') p.grid(['......hHHh......', '.....HHHHHH.....'], map, 0, top - 2);
    else p.grid(['...hHH..........', '...HHHH.........'], map, 0, top - 1);
  }
  if (hs === 'long') {
    if (dir === 'down') for (let i = 4; i < 10; i++) { p.set(3, top + i, c.H); p.set(12, top + i, c.H); p.set(2, top + i + 1, c.h || c.H); p.set(13, top + i + 1, c.h || c.H); }
    if (dir === 'up') for (let i = 6; i < 11; i++) for (let x = 4; x < 12; x++) p.set(x, top + i, i === 10 ? c.h || c.H : c.H);
    if (dir === 'right') for (let i = 6; i < 11; i++) { p.set(3, top + i, c.H); p.set(4, top + i, c.h || c.H); }
  }
  if (hs === 'curly' && dir === 'up') for (let x = 4; x < 12; x += 2) p.set(x, top + 2, c.h || c.H);
  // ---------- gear ----------
  const bodyTop = top + 8;
  const bodyH = rows.length - 10;
  const K = c.K || '#8a7a62', F = c.F || '#e0d6c0', T = c.T || '#8a5a32', M = c.M || '#a0a8b4', A = c.A || '#c84040';
  const xs = (row: number) => {
    // leftmost/rightmost filled pixel on a row
    let a = 99, b = -1;
    for (let x = 0; x < 16; x++) if (p.get(x, row)) { a = Math.min(a, x); b = Math.max(b, x); }
    return [a, b];
  };
  if (gear.has('beard') && dir !== 'up') {
    const w = c.W || '#e8e8e8';
    if (dir === 'down') { p.rect(4, top + 6, 8, 3, w); p.set(5, top + 6, c.S); p.set(10, top + 6, c.S); p.rect(6, top + 9, 4, 1, w); }
    else { p.rect(7, top + 6, 6, 3, w); p.rect(8, top + 9, 3, 1, w); }
  }
  if (gear.has('apron') && dir !== 'up') {
    const w = '#ece6d6';
    if (dir === 'down') p.rect(5, bodyTop + 1, 6, bodyH + 1, w);
    else p.rect(9, bodyTop + 1, 2, bodyH + 1, w);
  }
  if (gear.has('armor')) {
    for (let y = bodyTop; y < bodyTop + bodyH; y++) { const [a, b] = xs(y); for (let x = a + 1; x < b; x += 3) p.set(x, y, M); }
  }
  if (gear.has('sash') && dir !== 'up') p.line(dir === 'down' ? 4 : 6, bodyTop, dir === 'down' ? 11 : 10, bodyTop + bodyH, A);
  if (gear.has('cloak')) {
    if (dir === 'down') {
      for (let y = bodyTop; y < bodyTop + bodyH + 1; y++) { const [a, b] = xs(y); p.set(a, y, K); p.set(b, y, K); p.set(a - 1 < 0 ? 0 : a - 1, y + 1, K); p.set(b + 1, y + 1, K); }
      p.rect(4, bodyTop, 8, 1, F); p.set(8, bodyTop + 1, '#d8b040');
    } else if (dir === 'up') {
      for (let y = bodyTop; y < bodyTop + bodyH + 2; y++) { const w = y === bodyTop ? 8 : 10; p.rect(8 - w / 2, y, w, 1, y === bodyTop ? F : K); }
      for (let y = bodyTop + 2; y < bodyTop + bodyH + 2; y += 2) p.set(6, y, c.h || '#5a4c3a');
    } else {
      for (let y = bodyTop; y < bodyTop + bodyH + 2; y++) p.rect(4, y, 2, 1, K);
      p.rect(5, bodyTop, 6, 1, F);
    }
  }
  if (gear.has('shield')) {
    const rim = M, wood = c.T || '#a06a3a', boss = '#d8d8e0';
    if (dir === 'up') { p.disc(8, bodyTop + 3, 3.4, rim); p.disc(8, bodyTop + 3, 2.4, wood); p.vline(8, bodyTop + 1, 5, '#7a4a28'); p.set(8, bodyTop + 3, boss); }
    if (dir === 'right') { p.ellipse(4, bodyTop + 3, 2, 4, rim); p.ellipse(4, bodyTop + 3, 1, 3, wood); }
    if (dir === 'down') { p.ellipse(2, bodyTop + 3, 1.6, 3.4, rim); p.ellipse(2, bodyTop + 3, 0.6, 2.4, wood); }
  }
  if (gear.has('axe')) {
    if (dir === 'down') { p.vline(13, bodyTop + 1, 5, T); p.rect(14, bodyTop + 1, 2, 3, M); p.set(13, bodyTop + 1, M); }
    if (dir === 'right') { p.vline(11, bodyTop + 1, 5, T); p.rect(12, bodyTop + 1, 2, 3, M); }
  }
  if (gear.has('spear')) {
    if (dir === 'down') { p.vline(14, 0, CH_H - 2, T); p.rect(14, 0, 1, 3, M); p.set(15, 2, M); p.set(15, 1, M); p.set(13, 13, c.S); }
    if (dir === 'up') { p.vline(1, 0, CH_H - 2, T); p.rect(1, 0, 1, 3, M); p.set(0, 2, M); p.set(0, 1, M); }
    if (dir === 'right') { p.vline(12, 0, CH_H - 3, T); p.rect(12, 0, 1, 3, M); p.set(13, 2, M); p.set(13, 1, M); p.set(11, bodyTop + 3, c.S); }
  }
  if (gear.has('sword')) {
    if (dir === 'down') { p.vline(13, bodyTop - 2, 8, M); p.hline(12, bodyTop + 5, 3, '#d8b040'); p.vline(13, bodyTop + 6, 2, T); }
    if (dir === 'right') { p.line(10, bodyTop + 4, 15, bodyTop - 2, M); p.set(10, bodyTop + 4, '#d8b040'); }
    if (dir === 'up') { p.line(3, bodyTop - 1, 10, bodyTop + 6, M); }
  }
  if (gear.has('staff')) {
    if (dir === 'down') { p.vline(14, 2, CH_H - 4, T); p.disc(14, 2, 1, A); }
    if (dir === 'right') { p.vline(12, 2, CH_H - 5, T); p.disc(12, 2, 1, A); }
    if (dir === 'up') { p.vline(1, 2, CH_H - 4, T); }
  }
  if (gear.has('satchel') && dir !== 'up') {
    if (dir === 'down') { p.line(4, bodyTop, 11, bodyTop + bodyH - 1, '#6a4a2a'); p.rect(11, bodyTop + bodyH - 2, 3, 3, '#8a6034'); }
    else p.rect(5, bodyTop + 2, 3, 3, '#8a6034');
  }
  if (gear.has('lantern')) {
    if (dir === 'down') { p.rect(2, bodyTop + bodyH - 1, 2, 3, '#ffb040'); p.set(2, bodyTop + bodyH - 1, '#fff0a0'); }
    if (dir === 'right') { p.rect(10, bodyTop + bodyH - 1, 2, 3, '#ffb040'); }
  }
  if (gear.has('whistle') && dir === 'down') { p.line(6, bodyTop, 8, bodyTop + 2, '#e0e0e0'); p.set(8, bodyTop + 3, '#c0c0c8'); }
  p.outline(c.O || OUT);
  return p;
}

/** Build a 9-frame sheet (3 dirs x stand/stepA/stepB) as a Pix strip. */
export function buildSheet(spec: CharSpec): Pix {
  const sheet = new Pix(CH_W * 9, CH_H);
  const dirs: ('down' | 'up' | 'right')[] = ['down', 'up', 'right'];
  dirs.forEach((d, di) => {
    for (let s = 0; s < 3; s++) sheet.blit(frame(spec, d, s), (di * 3 + s) * CH_W, 0);
  });
  return sheet;
}

const SKIN = { a: '#f2c69a', b: '#e0a878', c: '#a86e48', d: '#7a4a2e' };
const NAVY = { C: '#2c3e6e', c: '#1e2c50', W: '#f4f4f4', P: '#6a6a78', B: '#2a2228' };

export const CHARACTERS: Record<string, CharSpec> = {
  shepard: { build: 'kid', hair: 'short', col: { H: '#6a3e24', h: '#4a2a18', S: SKIN.a, m: '#e8a888', ...NAVY } },
  shepardV: {
    build: 'kid', hair: 'short', gear: ['cloak', 'shield', 'axe'],
    col: { H: '#6a3e24', h: '#4a2a18', S: SKIN.a, m: '#e8a888', C: '#8a3a2a', c: '#6a2a1e', W: '#8a3a2a', P: '#5a4632', B: '#3a2a20', K: '#7e7058', F: '#e4dac4', T: '#a06a3a', M: '#6a6e7a' },
  },
  andrew: { build: 'big', hair: 'spiky', col: { H: '#f0d060', h: '#c8a040', S: SKIN.a, m: '#eaa890', ...NAVY } },
  andrewS: { build: 'big', hair: 'spiky', gear: ['spear'], col: { H: '#f0d060', h: '#c8a040', S: SKIN.a, m: '#eaa890', ...NAVY, T: '#8a5a32', M: '#b8c0cc' } },
  bo: {
    build: 'kid', hair: 'bun', gear: ['satchel', 'lantern'],
    col: { H: '#2a1a14', h: '#140a08', S: SKIN.c, m: '#94583a', C: '#3a8a7a', c: '#2a6a5a', W: '#e0a040', P: '#4a3a30', B: '#3a2a20' },
  },
  // prologue warriors (a hundred years ago)
  edric: { build: 'big', hair: 'short', gear: ['sword'], col: { H: '#b84a2a', h: '#8a3018', S: SKIN.a, C: '#3a5a9a', c: '#2a4070', W: '#3a5a9a', P: '#4a4050', B: '#2a2228', M: '#d0d8e0', T: '#6a4a2a' } },
  wren: { build: 'adult', hair: 'long', gear: ['armor', 'sash'], col: { H: '#3a2420', h: '#24140f', S: SKIN.b, C: '#7a7a8a', c: '#5a5a6a', W: '#7a7a8a', P: '#4a4a58', B: '#2a2228', M: '#a8aab8', A: '#b83030' } },
  brannoc: { build: 'bigAdult', hair: 'short', gear: ['beard', 'shield', 'cloak'], col: { H: '#7a4a28', h: '#5a321a', S: SKIN.b, C: '#5a6a3a', c: '#444f2a', W: '#a07a4a', P: '#4a3a2a', B: '#2a2228', K: '#6a5a48', F: '#c8b898', T: '#8a5a30', M: '#7a7a84' } },
  ilse: { build: 'adult', hair: 'hood', gear: ['staff'], col: { H: '#d8c8a0', S: SKIN.c, C: '#4a6a5a', c: '#344c40', W: '#4a6a5a', P: '#3a3a44', B: '#2a2228', A: '#3c5a4c', T: '#7a5a3a' } },
  // present-day / Vey NPCs
  coach: { build: 'adult', hair: 'cap', gear: ['whistle'], col: { H: '#3a2a20', S: SKIN.b, A: '#b83a3a', C: '#7a2430', c: '#5a1a22', W: '#f0f0f0', P: '#3a3a48', B: '#f0f0f0' } },
  marta: { build: 'adult', hair: 'long', gear: ['apron'], col: { H: '#c8a878', h: '#a08058', S: SKIN.b, C: '#7a3a4a', c: '#5a2a36', W: '#7a3a4a', P: '#4a3a3a', B: '#3a2a20' } },
  fenn: { build: 'adult', hair: 'bald', gear: ['beard', 'barefoot'], col: { H: '#c8c8c8', S: SKIN.b, C: '#4a5a6a', c: '#38444e', W: '#e8e8e8', P: '#5a5048', B: '#2a2228' } },
  ottile: { build: 'adult', hair: 'hood', col: { H: '#d0d0d0', S: SKIN.d, A: '#6a4a7a', C: '#6a4a7a', c: '#4e3460', W: '#6a4a7a', P: '#3a3040', B: '#2a2228' } },
  fisher: { build: 'adult', hair: 'cap', gear: ['beard'], col: { H: '#5a3a24', S: SKIN.a, A: '#3a5a7a', C: '#c8a040', c: '#a08030', W: '#6a5a4a', P: '#3a4a5a', B: '#2a2228' } },
  guard: { build: 'bigAdult', hair: 'helm', gear: ['spear'], col: { H: '#3a2a20', S: SKIN.c, C: '#5a4a6a', c: '#42364e', W: '#5a4a6a', P: '#3a3440', B: '#2a2228', M: '#9aa0aa', T: '#6a4a2a' } },
  pell: { build: 'kid', hair: 'long', col: { H: '#d86a2a', h: '#a84a18', S: SKIN.a, C: '#c84a6a', c: '#a03a54', W: '#f0e0e0', P: '#4a4a6a', B: '#2a2228' } },
  trader: { build: 'adult', hair: 'curly', gear: ['satchel'], col: { H: '#1a1a1a', h: '#000000', S: SKIN.d, C: '#3a6a3a', c: '#2a4e2a', W: '#e8d8a0', P: '#5a4a3a', B: '#2a2228' } },
  elder: { build: 'adult', hair: 'long', gear: ['staff'], col: { H: '#e0e0e8', h: '#b8b8c8', S: SKIN.b, C: '#4a4a7a', c: '#36365a', W: '#4a4a7a', P: '#3a3a48', B: '#2a2228', T: '#6a4a2a', A: '#7ac0e0' } },
};
