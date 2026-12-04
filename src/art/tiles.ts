import { Pix, rng, mix } from './pix';

// Every map tile, drawn procedurally. `frames` > 1 means the tile animates.
export interface TileDef {
  key: string;
  solid?: boolean;
  water?: boolean; // deep water: blocks walking
  frames?: number;
  draw: (p: Pix, f: number) => void;
}

const OUT = '#1b1622';

// ---------- helpers ----------
function noise(p: Pix, seed: number, cols: string[], density: number) {
  const r = rng(seed);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (r() < density) p.set(x, y, cols[Math.floor(r() * cols.length)]);
}
function planksH(p: Pix, base: string, dark: string, light: string, seed: number, gap = 4) {
  p.fill(base);
  const r = rng(seed);
  for (let y = 0; y < 16; y += gap) {
    p.hline(0, y + gap - 1, 16, dark);
    const j = Math.floor(r() * 12) + 2;
    p.vline(j, y, gap - 1, dark);
    for (let k = 0; k < 3; k++) p.set(Math.floor(r() * 16), y + Math.floor(r() * (gap - 1)), light);
  }
}
function planksV(p: Pix, base: string, dark: string, light: string, seed: number) {
  p.fill(base);
  const r = rng(seed);
  for (let x = 0; x < 16; x += 4) {
    p.vline(x + 3, 0, 16, dark);
    const j = Math.floor(r() * 12) + 2;
    p.hline(x, j, 3, dark);
    for (let k = 0; k < 3; k++) p.set(x + Math.floor(r() * 3), Math.floor(r() * 16), light);
  }
}
function bricks(p: Pix, base: string, mortar: string, light: string, seed: number, bw = 8, bh = 4) {
  p.fill(base);
  const r = rng(seed);
  for (let y = 0; y < 16; y += bh) {
    p.hline(0, y + bh - 1, 16, mortar);
    const off = (y / bh) % 2 ? bw / 2 : 0;
    for (let x = off; x < 16 + bw; x += bw) p.vline(x - 1, y, bh - 1, mortar);
    for (let k = 0; k < 2; k++) p.set(Math.floor(r() * 16), y + Math.floor(r() * (bh - 1)), light);
  }
}
function waterBase(p: Pix, f: number, deep: string, mid: string, hi: string, seed: number) {
  p.fill(deep);
  const r = rng(seed);
  for (let k = 0; k < 5; k++) {
    const y = Math.floor(r() * 16), x0 = Math.floor(r() * 16), w = 2 + Math.floor(r() * 4);
    const dx = (f * 2 + Math.floor(r() * 4)) % 16;
    for (let i = 0; i < w; i++) p.set((x0 + dx + i) % 16, y, mid);
  }
  for (let k = 0; k < 2; k++) {
    const y = Math.floor(r() * 16), x0 = Math.floor(r() * 16);
    const dx = (f * 3) % 16;
    p.set((x0 + dx) % 16, y, hi);
    p.set((x0 + dx + 1) % 16, y, hi);
  }
}

// ---------- palettes ----------
const GYM = { wood: '#c98a45', woodD: '#a5672d', woodL: '#e2a865', line: '#f4f1e6', red: '#b8323a', wall: '#e6dcc2', wallD: '#c9bc9c', trim: '#7b2430' };
const SNOW = { s: '#eef3fa', s2: '#d6e1ef', s3: '#b8c7dc', stone: '#8a93a6', stoneD: '#646b7e', stoneL: '#a9b2c4', ice: '#b9dcf0' };
const NIGHT = { dock: '#6a4b3a', dockD: '#4a3329', dockL: '#856049', water: '#13283a', waterM: '#1e3b52', waterH: '#4f7792', amber: '#ffc35a', amberD: '#e48a2e' };
const SEA = { cob: '#4b5d63', cobD: '#36464c', cobL: '#647a80', wet: '#2c4a55', shal: '#2f6072', shalH: '#62a3b4', deep: '#0f2534', deepM: '#1a3a4e', barn: '#a8a28a', moss: '#3f7c5a' };
const IN = { floor: '#9a6a44', floorD: '#7a4f32', floorL: '#b5835a', wall: '#d9c39c', wallD: '#b29a72', beam: '#6b4630' };
const STONE = { f: '#6e6a74', fD: '#55515c', fL: '#8a8690', w: '#57525f', wD: '#3e3a46', wL: '#76717f' };

export const TILES: TileDef[] = [
  { key: 'void', solid: true, draw: (p) => p.fill('#0b0910') },
  // ---------------- SCHOOL GYM ----------------
  { key: 'gym', draw: (p) => planksH(p, GYM.wood, GYM.woodD, GYM.woodL, 11) },
  { key: 'gym2', draw: (p) => { planksH(p, GYM.wood, GYM.woodD, GYM.woodL, 12); p.set(5, 6, '#f0c88a'); p.set(6, 6, '#f0c88a'); } },
  { key: 'gymLineH', draw: (p) => { planksH(p, GYM.wood, GYM.woodD, GYM.woodL, 13); p.hline(0, 7, 16, GYM.line); p.hline(0, 8, 16, GYM.line); } },
  { key: 'gymLineV', draw: (p) => { planksH(p, GYM.wood, GYM.woodD, GYM.woodL, 14); p.vline(7, 0, 16, GYM.line); p.vline(8, 0, 16, GYM.line); } },
  { key: 'gymRed', draw: (p) => { planksH(p, GYM.wood, GYM.woodD, GYM.woodL, 15); p.hline(0, 7, 16, GYM.red); p.hline(0, 8, 16, GYM.red); } },
  { key: 'gymCircle', draw: (p) => { planksH(p, GYM.wood, GYM.woodD, GYM.woodL, 16); p.disc(8, 8, 6, GYM.red); p.disc(8, 8, 4, GYM.wood); p.set(8, 8, GYM.line); } },
  {
    key: 'gymWall', solid: true, draw: (p) => {
      bricks(p, GYM.wall, GYM.wallD, '#f2ead6', 21);
      p.rect(0, 12, 16, 4, GYM.trim); p.hline(0, 12, 16, '#9a3442');
    },
  },
  { key: 'gymWallTop', solid: true, draw: (p) => { p.fill('#5a4c46'); p.hline(0, 15, 16, '#3a302c'); p.hline(0, 0, 16, '#6e5f58'); } },
  {
    key: 'gymLight', solid: true, frames: 4, draw: (p, f) => {
      bricks(p, GYM.wall, GYM.wallD, '#f2ead6', 22);
      p.rect(0, 12, 16, 4, GYM.trim);
      p.rect(2, 2, 12, 5, '#9aa0a8');
      p.rect(3, 3, 10, 3, f === 2 ? '#c8d0d0' : '#f6fbff');
    },
  },
  {
    key: 'gymHoop', solid: true, draw: (p) => {
      bricks(p, GYM.wall, GYM.wallD, '#f2ead6', 23);
      p.rect(0, 12, 16, 4, GYM.trim);
      p.rect(2, 1, 12, 8, '#f8f8f8'); p.rect(2, 1, 12, 1, '#c0c0c0'); p.rect(5, 4, 6, 4, '#ffffff');
      p.rect(5, 4, 6, 1, GYM.red); p.vline(5, 4, 4, GYM.red); p.vline(10, 4, 4, GYM.red);
      p.hline(4, 9, 8, '#e86a2a'); p.hline(5, 10, 6, '#e0e0e0'); p.hline(6, 11, 4, '#d0d0d0');
    },
  },
  {
    key: 'gymScore', solid: true, frames: 2, draw: (p, f) => {
      bricks(p, GYM.wall, GYM.wallD, '#f2ead6', 24);
      p.rect(0, 12, 16, 4, GYM.trim);
      p.rect(1, 1, 14, 9, '#1c1c24'); p.rect(2, 2, 5, 4, '#3a0e0e'); p.rect(9, 2, 5, 4, '#3a0e0e');
      p.rect(3, 3, 3, 2, f ? '#ff4040' : '#c02020'); p.rect(10, 3, 3, 2, f ? '#ff4040' : '#c02020');
      p.hline(4, 7, 8, '#f0c040');
    },
  },
  {
    key: 'bleacher', solid: true, draw: (p) => {
      p.fill('#7c818c');
      for (let y = 0; y < 16; y += 5) { p.rect(0, y, 16, 3, '#d8a465'); p.hline(0, y, 16, '#eebd80'); p.hline(0, y + 3, 16, '#4c505a'); }
    },
  },
  {
    key: 'gymDoor', solid: true, draw: (p) => {
      bricks(p, GYM.wall, GYM.wallD, '#f2ead6', 25);
      p.rect(1, 1, 14, 15, '#5e6c7c'); p.rect(2, 2, 5, 14, '#8494a6'); p.rect(9, 2, 5, 14, '#8494a6');
      p.rect(3, 3, 3, 4, '#c4e0f0'); p.rect(10, 3, 3, 4, '#c4e0f0'); p.vline(8, 1, 15, '#3c4652');
      p.hline(2, 9, 12, '#d0d0d0');
    },
  },
  {
    key: 'equipDoor', solid: true, draw: (p) => {
      bricks(p, GYM.wall, GYM.wallD, '#f2ead6', 26);
      p.rect(3, 1, 10, 15, '#7a4a28'); p.rect(4, 2, 8, 14, '#a0663a');
      p.rect(5, 4, 6, 3, '#f0e6c8'); p.hline(6, 5, 4, '#555');
      p.set(10, 10, '#f0c040');
    },
  },
  {
    key: 'equipDoorOpen', solid: false, frames: 4, draw: (p, f) => {
      p.fill('#dfe9f5');
      const r = rng(31 + f);
      for (let i = 0; i < 18; i++) p.set(Math.floor(r() * 16), Math.floor(r() * 16), '#ffffff');
      p.rect(0, 0, 3, 16, '#7a4a28'); p.rect(13, 0, 3, 16, '#7a4a28');
      p.rect(3, 0, 10, 3, '#9aa6bc');
    },
  },
  { key: 'mat', draw: (p) => { p.fill('#3a62a8'); p.rect(0, 0, 16, 1, '#5a82c8'); p.vline(0, 0, 16, '#5a82c8'); p.hline(0, 15, 16, '#2a4a80'); p.vline(15, 0, 16, '#2a4a80'); p.hline(0, 7, 16, '#2a4a80'); } },
  {
    key: 'trophy', solid: true, draw: (p) => {
      p.fill('#6a4a30'); p.rect(1, 1, 14, 13, '#a9c8d8'); p.rect(2, 2, 12, 11, '#cfe6f0');
      p.rect(3, 4, 3, 3, '#e8c040'); p.rect(4, 7, 1, 3, '#c89a20'); p.rect(3, 10, 3, 1, '#c89a20');
      p.rect(9, 3, 3, 4, '#c0c0c8'); p.rect(10, 7, 1, 3, '#909098'); p.rect(9, 10, 3, 1, '#909098');
      p.hline(1, 14, 14, '#4a3020');
    },
  },
  // ---------------- SNOWY COURTYARD ----------------
  { key: 'snow', draw: (p) => { p.fill(SNOW.s); noise(p, 41, [SNOW.s2], 0.08); noise(p, 42, ['#ffffff'], 0.04); } },
  { key: 'snow2', draw: (p) => { p.fill(SNOW.s); noise(p, 43, [SNOW.s2], 0.06); p.ellipse(8, 10, 5, 2, SNOW.s2); p.hline(4, 9, 8, '#ffffff'); } },
  {
    key: 'snowPath', draw: (p) => {
      p.fill(SNOW.stoneL);
      for (let y = 0; y < 16; y += 8) for (let x = (y / 8) % 2 ? -4 : 0; x < 16; x += 8) { p.rect(x, y, 7, 7, SNOW.stone); p.hline(x, y, 7, SNOW.stoneL); }
      noise(p, 44, [SNOW.s, SNOW.s2], 0.12);
    },
  },
  {
    key: 'stoneWall', solid: true, draw: (p) => {
      bricks(p, SNOW.stone, SNOW.stoneD, SNOW.stoneL, 45, 8, 5);
      p.rect(0, 0, 16, 3, SNOW.s); p.hline(0, 3, 16, SNOW.s2); p.set(3, 4, SNOW.s2); p.set(11, 4, SNOW.s2);
    },
  },
  { key: 'stoneWallLow', solid: true, draw: (p) => { bricks(p, SNOW.stoneD, '#4a5060', SNOW.stone, 46, 8, 5); } },
  {
    key: 'ice', draw: (p) => {
      p.fill(SNOW.ice); p.ellipse(8, 8, 7, 6, '#cbe8f7');
      p.line(3, 5, 7, 9, '#ffffff'); p.line(9, 4, 12, 7, '#ffffff'); noise(p, 47, ['#a5cde6'], 0.05);
    },
  },
  {
    key: 'snowEdge', solid: true, draw: (p) => {
      p.fill('#5d6b86'); p.rect(0, 0, 16, 6, SNOW.s); p.hline(0, 6, 16, SNOW.s3);
      noise(p, 48, ['#4c5872'], 0.1); p.rect(0, 0, 16, 5, SNOW.s);
    },
  },
  {
    key: 'steps', draw: (p) => {
      p.fill(SNOW.stoneD);
      for (let y = 0; y < 16; y += 4) { p.rect(0, y, 16, 3, SNOW.stone); p.hline(0, y, 16, SNOW.stoneL); p.rect(0, y, 3, 1, SNOW.s); p.rect(12, y, 4, 1, SNOW.s); }
    },
  },
  {
    key: 'archDoor', solid: true, draw: (p) => {
      bricks(p, SNOW.stone, SNOW.stoneD, SNOW.stoneL, 49, 8, 5);
      p.rect(3, 3, 10, 13, '#6a4028'); p.rect(4, 4, 8, 12, '#8a5634'); p.rect(4, 3, 8, 1, SNOW.stoneD);
      p.vline(8, 4, 12, '#5a3420'); p.set(10, 10, '#d8b040'); p.rect(0, 0, 16, 2, SNOW.s);
    },
  },
  // ---------------- BELLWICK (EVENING) ----------------
  { key: 'dock', draw: (p) => planksV(p, NIGHT.dock, NIGHT.dockD, NIGHT.dockL, 51) },
  { key: 'dock2', draw: (p) => { planksV(p, NIGHT.dock, NIGHT.dockD, NIGHT.dockL, 52); p.set(5, 4, '#2a1c16'); p.set(9, 11, '#2a1c16'); } },
  {
    key: 'dockEdge', draw: (p) => {
      planksV(p, NIGHT.dock, NIGHT.dockD, NIGHT.dockL, 53);
      p.rect(0, 12, 16, 4, NIGHT.dockD); p.hline(0, 12, 16, '#2c1e18'); p.rect(1, 13, 2, 3, '#3a2820'); p.rect(12, 13, 2, 3, '#3a2820');
    },
  },
  { key: 'water', water: true, solid: true, frames: 4, draw: (p, f) => waterBase(p, f, NIGHT.water, NIGHT.waterM, NIGHT.waterH, 54) },
  {
    key: 'waterGlow', water: true, solid: true, frames: 4, draw: (p, f) => {
      waterBase(p, f, NIGHT.water, NIGHT.waterM, NIGHT.waterH, 55);
      const r = rng(56 + f);
      for (let i = 0; i < 6; i++) { const y = 2 + i * 2; const x = 4 + Math.floor(r() * 6); p.hline(x, y, 3 + Math.floor(r() * 3), i % 2 ? NIGHT.amberD : NIGHT.amber); }
    },
  },
  {
    key: 'sunkRoof', water: true, solid: true, frames: 4, draw: (p, f) => {
      p.fill(NIGHT.water);
      for (let y = 3; y < 16; y += 3) { p.hline(0, y, 16, '#22384c'); for (let x = (y % 2) * 2; x < 16; x += 4) p.set(x, y + 1, '#1a2e40'); }
      p.line(0, 3, 7, 0, '#2c465c'); p.line(8, 0, 15, 3, '#2c465c');
      const dx = (f * 2) % 16; p.hline(dx, 6, 3, NIGHT.waterH); p.hline((dx + 9) % 16, 12, 2, NIGHT.waterM);
    },
  },
  {
    key: 'sunkWindow', water: true, solid: true, frames: 4, draw: (p, f) => {
      p.fill('#1a3044'); p.rect(4, 4, 8, 7, '#0e1c28'); p.vline(8, 4, 7, '#22384c'); p.hline(4, 7, 8, '#22384c');
      const dx = (f * 3) % 16; p.hline(dx, 2, 3, NIGHT.waterH); p.hline((dx + 7) % 16, 13, 3, NIGHT.waterM);
    },
  },
  {
    key: 'houseWall', solid: true, draw: (p) => {
      p.fill('#7a6a5e'); for (let y = 0; y < 16; y += 4) { p.hline(0, y + 3, 16, '#5c4e46'); p.hline(0, y, 16, '#8e7e70'); }
    },
  },
  {
    key: 'houseWin', solid: true, frames: 4, draw: (p, f) => {
      p.fill('#7a6a5e'); for (let y = 0; y < 16; y += 4) { p.hline(0, y + 3, 16, '#5c4e46'); p.hline(0, y, 16, '#8e7e70'); }
      p.rect(3, 3, 10, 9, '#3a2a22'); const g = f === 1 ? '#ffd27a' : NIGHT.amber;
      p.rect(4, 4, 8, 7, g); p.vline(8, 4, 7, '#a0582a'); p.hline(4, 7, 8, '#a0582a'); p.rect(4, 4, 2, 2, '#fff0b8');
      p.hline(2, 12, 12, '#4a3a30');
    },
  },
  {
    key: 'houseDoor', solid: true, draw: (p) => {
      p.fill('#7a6a5e'); for (let y = 0; y < 16; y += 4) p.hline(0, y + 3, 16, '#5c4e46');
      p.rect(3, 2, 10, 14, '#3e2a20'); p.rect(4, 3, 8, 13, '#6a4430'); p.vline(8, 3, 13, '#4e3224'); p.set(10, 9, '#e0b040');
      p.rect(5, 4, 6, 2, NIGHT.amber);
    },
  },
  {
    key: 'roof', solid: true, draw: (p) => {
      p.fill('#3c4660'); for (let y = 0; y < 16; y += 4) { p.hline(0, y + 3, 16, '#2a3248'); for (let x = (y / 4) % 2 ? 2 : 0; x < 16; x += 4) p.vline(x, y, 3, '#2a3248'); p.hline(0, y, 16, '#4e5a78'); }
    },
  },
  {
    key: 'roofFrost', solid: true, draw: (p) => {
      p.fill('#3c4660'); for (let y = 0; y < 16; y += 4) { p.hline(0, y + 3, 16, '#2a3248'); for (let x = (y / 4) % 2 ? 2 : 0; x < 16; x += 4) p.vline(x, y, 3, '#2a3248'); }
      p.rect(0, 0, 16, 2, '#c8d4e8'); p.hline(0, 2, 16, '#8a98b8'); p.set(4, 3, '#8a98b8'); p.set(12, 3, '#8a98b8');
    },
  },
  {
    key: 'roofEave', solid: true, draw: (p) => {
      p.fill('#3c4660'); for (let y = 0; y < 12; y += 4) { p.hline(0, y + 3, 16, '#2a3248'); p.hline(0, y, 16, '#4e5a78'); }
      p.rect(0, 12, 16, 4, '#2a1e1a'); p.hline(0, 12, 16, '#5a463a');
    },
  },
  {
    key: 'rail', solid: true, draw: (p) => {
      planksV(p, NIGHT.dock, NIGHT.dockD, NIGHT.dockL, 57);
      p.rect(1, 2, 2, 12, '#3a2820'); p.rect(13, 2, 2, 12, '#3a2820'); p.hline(0, 4, 16, '#c8b088'); p.hline(0, 9, 16, '#a89068');
    },
  },
  {
    key: 'stairsWater', draw: (p) => {
      p.fill('#3a3a44');
      for (let y = 0; y < 16; y += 4) { p.rect(0, y, 16, 3, y < 8 ? '#6e6a74' : '#4a5a66'); p.hline(0, y, 16, y < 8 ? '#8a8690' : '#5a7484'); }
    },
  },
  {
    key: 'lampPost', solid: true, frames: 4, draw: (p, f) => {
      planksV(p, NIGHT.dock, NIGHT.dockD, NIGHT.dockL, 58);
      p.rect(7, 6, 2, 10, '#2a2a30'); p.rect(5, 0, 6, 6, '#2a2a30');
      p.rect(6, 1, 4, 4, f === 3 ? '#ffd88a' : NIGHT.amber); p.set(7, 2, '#fff4c8');
    },
  },
  { key: 'quay', draw: (p) => { bricks(p, '#5e6270', '#44485a', '#767a88', 59, 8, 4); noise(p, 60, ['#6a6e7a'], 0.05); } },
  // ---------------- INTERIOR ----------------
  { key: 'inFloor', draw: (p) => planksH(p, IN.floor, IN.floorD, IN.floorL, 61) },
  {
    key: 'inWall', solid: true, draw: (p) => {
      p.fill(IN.wall); noise(p, 62, [IN.wallD], 0.06); p.rect(0, 0, 16, 2, IN.beam); p.rect(0, 13, 16, 3, IN.beam); p.vline(0, 0, 16, IN.beam);
    },
  },
  {
    key: 'inWin', solid: true, frames: 2, draw: (p, f) => {
      p.fill(IN.wall); p.rect(0, 0, 16, 2, IN.beam); p.rect(0, 13, 16, 3, IN.beam);
      p.rect(3, 3, 10, 8, IN.beam); p.rect(4, 4, 8, 6, '#1a2a44'); p.vline(8, 4, 6, IN.beam);
      if (f) p.set(5, 5, '#f8f8ff'); else p.set(10, 6, '#f8f8ff');
    },
  },
  { key: 'rug', draw: (p) => { p.fill('#8a3030'); p.rect(1, 1, 14, 14, '#a84444'); p.rect(3, 3, 10, 10, '#8a3030'); p.rect(5, 5, 6, 6, '#c8a050'); } },
  {
    key: 'hearth', solid: true, frames: 4, draw: (p, f) => {
      p.fill('#6a6470'); bricks(p, '#7a7480', '#4e4a56', '#908a96', 63, 8, 4);
      p.rect(3, 6, 10, 10, '#1a1416');
      const r = rng(64 + f);
      for (let i = 0; i < 12; i++) { const x = 4 + Math.floor(r() * 8), y = 9 + Math.floor(r() * 6); p.set(x, y, r() < 0.5 ? '#ff9a2a' : '#ffd84a'); }
      p.rect(5, 14, 6, 2, '#ff6a1a');
    },
  },
  {
    key: 'shelf', solid: true, draw: (p) => {
      p.fill(IN.wall); p.rect(1, 1, 14, 14, '#5a3a26'); p.hline(1, 6, 14, '#3e2818'); p.hline(1, 11, 14, '#3e2818');
      p.rect(3, 3, 2, 3, '#6aa86a'); p.rect(6, 2, 2, 4, '#c85a5a'); p.rect(10, 3, 3, 3, '#e0c070');
      p.rect(3, 8, 3, 3, '#7a9ac8'); p.rect(8, 7, 2, 4, '#d8d0b8'); p.rect(11, 8, 2, 3, '#a070c0');
    },
  },
  {
    key: 'counter', solid: true, draw: (p) => {
      p.fill('#6a4430'); p.rect(0, 0, 16, 5, '#9a6a44'); p.hline(0, 0, 16, '#b8865a'); p.hline(0, 5, 16, '#3e2818');
    },
  },
  {
    key: 'table', solid: true, draw: (p) => {
      planksH(p, IN.floor, IN.floorD, IN.floorL, 65);
      p.rect(1, 2, 14, 9, '#8a5a36'); p.hline(1, 2, 14, '#aa7a4e'); p.rect(2, 11, 2, 4, '#5a3a22'); p.rect(12, 11, 2, 4, '#5a3a22');
      p.ellipse(6, 6, 2, 1, '#e8e0d0'); p.set(6, 5, '#c88040'); p.rect(10, 4, 2, 3, '#c8c0b0');
    },
  },
  {
    key: 'bed', solid: true, draw: (p) => {
      planksH(p, IN.floor, IN.floorD, IN.floorL, 66);
      p.rect(1, 0, 14, 16, '#5a3a22'); p.rect(2, 1, 12, 4, '#f0ece0'); p.rect(2, 5, 12, 10, '#4a6aa0'); p.hline(2, 5, 12, '#6a8ac0');
    },
  },
  { key: 'barrelIn', solid: true, draw: (p) => { planksH(p, IN.floor, IN.floorD, IN.floorL, 67); p.ellipse(8, 9, 6, 6, '#8a5a36'); p.hline(2, 6, 12, '#4a4a50'); p.hline(2, 12, 12, '#4a4a50'); p.ellipse(8, 4, 5, 2, '#a87048'); } },
  // ---------------- WATCH POST ----------------
  { key: 'stoneFloor', draw: (p) => { bricks(p, STONE.f, STONE.fD, STONE.fL, 71, 8, 8); } },
  { key: 'stoneWallIn', solid: true, draw: (p) => { bricks(p, STONE.w, STONE.wD, STONE.wL, 72, 8, 4); p.rect(0, 13, 16, 3, STONE.wD); } },
  {
    key: 'frostFloor', draw: (p) => {
      bricks(p, '#8a9aae', '#6a7a90', '#b8c8dc', 73, 8, 8);
      noise(p, 74, ['#dbe8f6', '#ffffff'], 0.18);
    },
  },
  {
    key: 'pipeH', solid: true, draw: (p) => { bricks(p, STONE.f, STONE.fD, STONE.fL, 75, 8, 8); p.rect(0, 5, 16, 6, '#7a5a3a'); p.hline(0, 5, 16, '#a07a50'); p.hline(0, 10, 16, '#4a3420'); p.rect(7, 4, 2, 8, '#5a4028'); } },
  { key: 'pipeHFrost', solid: true, draw: (p) => { bricks(p, '#8a9aae', '#6a7a90', '#b8c8dc', 76, 8, 8); p.rect(0, 5, 16, 6, '#a8c0d8'); p.hline(0, 5, 16, '#ffffff'); p.hline(0, 10, 16, '#7890a8'); p.set(3, 11, '#dff'); p.set(3, 12, '#dff'); p.set(11, 11, '#dff'); } },
  {
    key: 'grate', solid: true, draw: (p) => {
      p.fill('#1a1820'); for (let x = 1; x < 16; x += 3) p.vline(x, 0, 16, '#6a6470'); p.hline(0, 2, 16, '#6a6470'); p.hline(0, 13, 16, '#6a6470');
    },
  },
  {
    key: 'stairDown', draw: (p) => {
      p.fill('#141018');
      for (let y = 0; y < 16; y += 4) { const sh = Math.floor(y / 2); p.rect(sh / 2, y, 16 - sh, 3, mix('#6e6a74', '#141018', y / 18)); }
    },
  },
  {
    key: 'floodStair', water: true, solid: true, frames: 4, draw: (p, f) => {
      waterBase(p, f, '#1e3b52', '#2e5470', '#7aa4c0', 77);
      p.hline(0, 3, 16, '#3a5a70'); p.hline(0, 9, 16, '#2a4a60');
    },
  },
  // ---------------- DROWNED OLD BELLWICK ----------------
  { key: 'cobble', draw: (p) => { p.fill(SEA.cobD); const r = rng(81); for (let y = 0; y < 16; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < 16; x += 4) { p.rect(x, y, 3, 3, r() < 0.5 ? SEA.cob : SEA.cobL); } } },
  { key: 'cobbleWet', draw: (p) => { p.fill(SEA.cobD); const r = rng(82); for (let y = 0; y < 16; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < 16; x += 4) p.rect(x, y, 3, 3, r() < 0.5 ? SEA.cob : SEA.wet); p.set(5, 6, '#9ad'); p.set(11, 13, '#9ad'); } },
  {
    key: 'shallow', frames: 4, draw: (p, f) => {
      p.fill(SEA.shal); const r = rng(83); for (let y = 0; y < 16; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < 16; x += 4) if (r() < 0.5) p.rect(x, y, 3, 3, '#2a5566');
      const dx = (f * 2) % 16; p.hline(dx, 4, 3, SEA.shalH); p.hline((dx + 8) % 16, 11, 3, SEA.shalH); p.set((dx + 4) % 16, 8, '#a8dcea');
    },
  },
  { key: 'deep', water: true, solid: true, frames: 4, draw: (p, f) => waterBase(p, f, SEA.deep, SEA.deepM, '#3a6a86', 84) },
  {
    key: 'oldWall', solid: true, draw: (p) => {
      bricks(p, '#4e5a62', '#34404a', '#66727a', 85, 8, 5);
      noise(p, 86, [SEA.barn, '#8a8470'], 0.07); p.rect(0, 12, 16, 4, '#2c3a40'); noise(p, 87, [SEA.moss], 0.05);
    },
  },
  {
    key: 'oldWin', solid: true, draw: (p) => {
      bricks(p, '#4e5a62', '#34404a', '#66727a', 88, 8, 5);
      p.rect(4, 3, 8, 8, '#16222a'); p.vline(8, 3, 8, '#4e5a62'); p.rect(0, 12, 16, 4, '#2c3a40'); noise(p, 89, [SEA.barn], 0.05);
    },
  },
  { key: 'oldRoof', solid: true, draw: (p) => { p.fill('#2e3a4a'); for (let y = 0; y < 16; y += 3) p.hline(0, y + 2, 16, '#222c3a'); noise(p, 90, [SEA.barn, SEA.moss], 0.08); } },
  {
    key: 'kelp', frames: 2, draw: (p, f) => {
      p.fill(SEA.shal); const dx = f ? 1 : 0;
      p.line(4 + dx, 15, 3, 4, '#3f8a5a'); p.line(10, 15, 11 + dx, 3, '#3f8a5a'); p.line(7, 15, 7 - dx, 7, '#5aaa6a'); p.set(3, 4, '#6ac87a'); p.set(11 + dx, 3, '#6ac87a');
    },
  },
  {
    key: 'glowMoss', solid: true, frames: 4, draw: (p, f) => {
      bricks(p, '#4e5a62', '#34404a', '#66727a', 91, 8, 5); p.rect(0, 12, 16, 4, '#2c3a40');
      const c = ['#6af0c0', '#8affd8', '#6af0c0', '#4ac0a0'][f];
      p.disc(5, 7, 2, c); p.disc(11, 5, 1.5, c); p.set(8, 10, c); p.set(5, 7, '#e0fff4');
    },
  },
  {
    key: 'gap', water: true, solid: true, frames: 4, draw: (p, f) => {
      waterBase(p, f, SEA.deep, SEA.deepM, '#3a6a86', 92);
      p.rect(0, 0, 16, 2, '#22303a');
    },
  },
  {
    key: 'plank', draw: (p) => { p.fill(SEA.deep); p.rect(2, 0, 12, 16, '#6a5038'); p.vline(5, 0, 16, '#4a3626'); p.vline(9, 0, 16, '#4a3626'); p.hline(2, 4, 12, '#4a3626'); p.hline(2, 12, 12, '#4a3626'); } },
  { key: 'plankH', draw: (p) => { p.fill(SEA.deep); p.rect(0, 2, 16, 12, '#6a5038'); p.hline(0, 5, 16, '#4a3626'); p.hline(0, 9, 16, '#4a3626'); p.vline(4, 2, 12, '#4a3626'); p.vline(12, 2, 12, '#4a3626'); } },
  {
    key: 'mural', solid: true, draw: (p) => {
      bricks(p, '#5a6268', '#3a4248', '#6a727a', 93, 16, 16); p.rect(1, 1, 14, 11, '#8a8a7a');
      // two towers and dragons circling between them
      p.rect(2, 6, 2, 5, '#3a3a44'); p.rect(12, 4, 2, 7, '#3a3a44');
      p.line(4, 5, 8, 2, '#b84a3a'); p.line(8, 2, 12, 4, '#b84a3a'); p.line(12, 9, 8, 11, '#3a6ab8'); p.line(8, 11, 4, 9, '#3a6ab8');
      p.set(8, 2, '#e8c040'); p.set(8, 11, '#e8c040'); p.rect(0, 12, 16, 4, '#2c3a40');
    },
  },
  {
    key: 'statue', solid: true, draw: (p) => {
      p.fill(SEA.cobD); p.rect(3, 11, 10, 5, '#5a6068'); p.hline(3, 11, 10, '#7a8088');
      p.rect(6, 2, 4, 9, '#8a9098'); p.disc(8, 2, 2, '#8a9098'); p.line(10, 3, 13, 0, '#a8aeb6');
      p.line(4, 13, 12, 14, '#2a2a30'); p.line(5, 14, 11, 12, '#2a2a30');
    },
  },
  {
    key: 'towerWall', solid: true, draw: (p) => {
      bricks(p, '#6a5e52', '#4a4038', '#867868', 94, 8, 4); noise(p, 95, [SEA.barn], 0.05);
    },
  },
  { key: 'towerFloor', draw: (p) => { bricks(p, '#5e5248', '#463c34', '#74685c', 96, 8, 8); } },
  {
    key: 'furnace', solid: true, frames: 4, draw: (p, f) => {
      p.fill('#463c34'); p.rect(1, 1, 14, 15, '#3a3a40'); p.rect(2, 2, 12, 2, '#5a5a62');
      p.rect(4, 7, 8, 7, '#140e0e');
      const r = rng(97 + f); for (let i = 0; i < 14; i++) p.set(4 + Math.floor(r() * 8), 9 + Math.floor(r() * 5), r() < 0.5 ? '#ff8a2a' : '#ffd040');
      p.rect(6, 4, 4, 2, '#7a7a82');
    },
  },
  {
    key: 'furnaceCold', solid: true, draw: (p) => {
      p.fill('#463c34'); p.rect(1, 1, 14, 15, '#3a3a40'); p.rect(2, 2, 12, 2, '#5a5a62'); p.rect(4, 7, 8, 7, '#140e0e'); p.rect(5, 12, 6, 2, '#3a3030');
    },
  },
  { key: 'skyDay', solid: true, draw: (p) => { p.fill('#8fa3c0'); noise(p, 111, ['#9fb2cc', '#a8bad2'], 0.15); } },
  { key: 'skyLow', solid: true, draw: (p) => { p.fill('#b4c4d8'); noise(p, 112, ['#c4d2e4'], 0.2); p.hline(0, 15, 16, '#d6e1ef'); } },
  {
    key: 'crateFloat', frames: 4, draw: (p, f) => {
      waterBase(p, f, SEA.deep, SEA.deepM, '#3a6a86', 113);
      p.rect(2, 2, 12, 12, '#8a6a3a'); p.rect(2, 2, 12, 2, '#a8844e'); p.line(3, 4, 12, 13, '#5a4224'); p.line(12, 4, 3, 13, '#5a4224');
    },
  },
  {
    key: 'towerDoor', solid: true, draw: (p) => {
      bricks(p, '#6a5e52', '#4a4038', '#867868', 114, 8, 4);
      p.rect(2, 2, 12, 14, '#3a2a1e'); p.rect(3, 3, 10, 13, '#5a4230'); p.vline(8, 3, 13, '#3a2a1e');
      for (let y = 5; y < 15; y += 4) { p.line(3, y, 12, y + 2, '#8a8a94'); }
    },
  },
  { key: 'towerDoorOpen', draw: (p) => { bricks(p, '#6a5e52', '#4a4038', '#867868', 115, 8, 4); p.rect(2, 2, 12, 14, '#0e0a0a'); p.rect(3, 12, 10, 4, '#2a1e18'); } },
  // ---------------- PROLOGUE TOWER (STORM) ----------------
  { key: 'pFloor', draw: (p) => { bricks(p, '#3e4250', '#2a2c38', '#525666', 101, 8, 8); noise(p, 102, ['#5a6a8a'], 0.05); } },
  { key: 'pWall', solid: true, draw: (p) => { bricks(p, '#2e3240', '#1c1e28', '#40445a', 103, 8, 4); } },
  {
    key: 'pParapet', solid: true, draw: (p) => {
      p.fill('#141826'); p.rect(0, 6, 16, 10, '#2e3240'); p.rect(0, 2, 5, 4, '#2e3240'); p.rect(10, 2, 6, 4, '#2e3240'); p.hline(0, 6, 16, '#40445a');
    },
  },
  {
    key: 'pTorch', solid: true, frames: 4, draw: (p, f) => {
      bricks(p, '#2e3240', '#1c1e28', '#40445a', 104, 8, 4);
      p.rect(7, 7, 2, 6, '#5a3a22'); const c = f % 2 ? '#ffb040' : '#ff7a20'; p.disc(8, 5, 2, c); p.set(8, 4 - (f % 2), '#fff0a0');
    },
  },
  { key: 'pSky', solid: true, frames: 4, draw: (p, f) => { p.fill(f === 3 ? '#3a3a5a' : '#10121e'); noise(p, 105 + f, ['#2a3050'], 0.05); } },
];

export const TILE_INDEX: Record<string, number> = {};
TILES.forEach((t, i) => (TILE_INDEX[t.key] = i));
export const TILE_COLS = 16;

export { OUT };
