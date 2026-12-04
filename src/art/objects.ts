import { Pix, rng } from './pix';
import { OUT } from './tiles';

// Map objects, monsters and battle icons. Each entry builds one or more frames.
export interface SpriteDef { key: string; w: number; h: number; frames: number; draw: (p: Pix, f: number) => void }

const o = (p: Pix) => p.outline(OUT);

export const OBJECTS: SpriteDef[] = [
  {
    key: 'chest', w: 16, h: 16, frames: 2, draw: (p, f) => {
      if (!f) { p.rect(2, 5, 12, 9, '#8a5a2a'); p.rect(2, 5, 12, 4, '#a8703a'); p.hline(2, 9, 12, '#5a3a1a'); p.rect(7, 8, 2, 3, '#e8c040'); p.vline(4, 5, 9, '#6a6a74'); p.vline(11, 5, 9, '#6a6a74'); }
      else { p.rect(2, 8, 12, 6, '#8a5a2a'); p.rect(2, 3, 12, 5, '#5a3a1a'); p.rect(3, 4, 10, 4, '#2a1a0a'); p.vline(4, 3, 11, '#6a6a74'); p.vline(11, 3, 11, '#6a6a74'); }
      o(p);
    },
  },
  {
    key: 'sign', w: 16, h: 16, frames: 1, draw: (p) => {
      p.rect(7, 9, 2, 6, '#5a3a22'); p.rect(2, 3, 12, 7, '#a8784a'); p.hline(2, 3, 12, '#c8986a'); p.hline(4, 5, 8, '#5a3a22'); p.hline(4, 7, 6, '#5a3a22'); o(p);
    },
  },
  {
    key: 'savebell', w: 16, h: 16, frames: 4, draw: (p, f) => {
      const glow = ['#ffd860', '#fff0a0', '#ffd860', '#e8b040'][f];
      p.rect(7, 0, 2, 2, '#6a6a74'); p.ellipse(8, 6, 4, 4, '#c89a40'); p.rect(4, 6, 9, 4, '#c89a40'); p.hline(3, 10, 11, '#a87a28');
      p.rect(6, 4, 2, 4, glow); p.set(8, 11, '#6a5020'); p.rect(5, 13, 7, 2, '#5a5a64'); p.set(4 + f, 2, '#fff8d0');
      o(p);
    },
  },
  { key: 'ball', w: 16, h: 16, frames: 1, draw: (p) => { p.disc(8, 10, 4, '#d83a3a'); p.disc(7, 9, 2, '#f06060'); p.set(6, 8, '#ffb0b0'); p.hline(4, 10, 9, '#a82a2a'); o(p); } },
  {
    key: 'bin', w: 16, h: 16, frames: 4, draw: (p, f) => {
      p.rect(2, 6, 12, 9, '#4a4a54'); for (let x = 3; x < 14; x += 2) p.vline(x, 7, 7, '#8a8a94');
      const n = f; const cols = ['#d83a3a', '#3a6ad8', '#e8c040'];
      for (let i = 0; i < n; i++) p.disc(5 + i * 3, 5, 2, cols[i]);
      p.hline(2, 6, 12, '#aaaab4'); o(p);
    },
  },
  { key: 'barrel', w: 16, h: 16, frames: 1, draw: (p) => { p.ellipse(8, 9, 6, 6, '#7a5030'); p.hline(2, 6, 12, '#3a3a40'); p.hline(2, 12, 12, '#3a3a40'); p.ellipse(8, 4, 5, 2, '#9a6840'); p.vline(5, 5, 9, '#6a4428'); o(p); } },
  { key: 'crate', w: 16, h: 16, frames: 1, draw: (p) => { p.rect(2, 3, 12, 12, '#9a7040'); p.rect(2, 3, 12, 2, '#b88a54'); p.line(3, 5, 13, 14, '#6a4a28'); p.line(13, 5, 3, 14, '#6a4a28'); o(p); } },
  { key: 'nets', w: 16, h: 16, frames: 1, draw: (p) => { for (let y = 4; y < 15; y += 2) p.hline(2, y, 12, '#c8b888'); for (let x = 2; x < 15; x += 3) p.vline(x, 4, 11, '#a89868'); p.disc(5, 8, 1, '#e8a040'); o(p); } },
  {
    key: 'pine', w: 16, h: 32, frames: 1, draw: (p) => {
      p.rect(7, 26, 3, 5, '#5a3a22');
      for (let i = 0; i < 4; i++) { const w = 3 + i * 2, y = 4 + i * 6; for (let j = 0; j < 7; j++) p.hline(8 - Math.floor(w * j / 7) - 1, y + j, Math.floor(w * j / 7) * 2 + 2, '#2a4a3a'); p.hline(8 - w, y + 6, w * 2, '#eef3fa'); }
      p.set(8, 3, '#eef3fa'); o(p);
    },
  },
  {
    key: 'bareTree', w: 32, h: 40, frames: 1, draw: (p) => {
      p.rect(14, 22, 4, 17, '#4a3a34'); p.line(15, 24, 6, 10, '#4a3a34'); p.line(16, 22, 26, 8, '#4a3a34'); p.line(15, 18, 12, 4, '#4a3a34');
      p.line(6, 10, 3, 6, '#4a3a34'); p.line(26, 8, 29, 4, '#4a3a34'); p.line(20, 16, 24, 14, '#4a3a34'); p.line(10, 16, 6, 16, '#4a3a34');
      p.hline(5, 9, 3, '#eef3fa'); p.hline(24, 7, 4, '#eef3fa'); p.hline(11, 4, 3, '#eef3fa'); p.ellipse(16, 38, 6, 1, '#d6e1ef'); o(p);
    },
  },
  {
    key: 'ruinTower', w: 48, h: 80, frames: 1, draw: (p) => {
      const r = rng(7);
      p.rect(12, 14, 24, 64, '#5a6070'); p.rect(12, 14, 4, 64, '#6e7486'); p.rect(32, 14, 4, 64, '#464c5c');
      for (let y = 18; y < 78; y += 5) p.hline(12, y, 24, '#4a5060');
      // broken top
      for (let x = 12; x < 36; x++) { const h = Math.floor(r() * 10); p.rect(x, 4 + h, 1, 10 - h, '#5a6070'); }
      p.rect(20, 24, 8, 10, '#1a1c28'); p.ellipse(24, 24, 4, 3, '#1a1c28'); // belfry opening
      p.ellipse(24, 30, 3, 3, '#8a6a3a'); // a bell, still hanging
      p.rect(21, 50, 6, 8, '#1a1c28');
      p.rect(8, 74, 32, 6, '#eef3fa'); for (let x = 12; x < 36; x += 3) p.set(x, 14 + Math.floor(r() * 4), '#eef3fa');
    },
  },
  {
    key: 'footprints', w: 16, h: 16, frames: 1, draw: (p) => {
      for (const [x, y] of [[4, 2], [9, 6], [4, 10], [9, 14]]) { p.rect(x, y, 2, 3, '#b8c7dc'); p.set(x, y + 3, '#a8b8d0'); }
    },
  },
  {
    key: 'wetprints', w: 16, h: 16, frames: 1, draw: (p) => {
      for (const [x, y] of [[4, 1], [9, 5], [4, 9], [9, 13]]) { p.rect(x, y, 2, 3, '#2a3a4a'); p.set(x + 1, y, '#5a7a9a'); }
    },
  },
  {
    key: 'boiler', w: 16, h: 32, frames: 5, draw: (p, f) => {
      // frame 4 = cold
      p.rect(2, 4, 12, 26, '#5a4a3a'); p.rect(3, 4, 10, 26, '#7a6048'); p.ellipse(8, 4, 6, 3, '#8a7058'); p.rect(6, 0, 4, 4, '#4a4a52');
      for (let y = 8; y < 30; y += 6) p.hline(2, y, 12, '#4a3a2a');
      p.rect(4, 18, 8, 8, '#1a1010');
      if (f < 4) {
        const r = rng(13 + f); for (let i = 0; i < 16; i++) p.set(4 + Math.floor(r() * 8), 20 + Math.floor(r() * 6), r() < 0.5 ? '#ff8a2a' : '#ffd040');
        p.rect(7, 12, 2, 2, '#ff6040'); // pressure light
        if (f % 2) p.set(7, -0, '#d0d0d0');
      }
      o(p);
    },
  },
  {
    key: 'pump', w: 16, h: 32, frames: 3, draw: (p, f) => {
      // 0 frozen, 1-2 running
      p.rect(3, 10, 10, 20, '#6a5040'); p.rect(4, 10, 8, 20, '#8a6a50'); p.disc(8, 10, 5, '#5a5a64'); p.disc(8, 10, 3, '#8a8a94');
      const a = f === 2 ? 1 : 0; p.line(8, 10, 8 + (a ? 4 : -4), 10 - 4, '#3a3a40'); p.line(8, 10, 8 - (a ? 4 : -4), 10 + 4, '#3a3a40');
      p.rect(0, 22, 4, 4, '#7a5a3a'); p.rect(12, 22, 4, 4, '#7a5a3a');
      if (f === 0) { p.rect(3, 4, 10, 4, '#e8f4ff'); p.vline(4, 8, 6, '#cfe8f8'); p.vline(11, 8, 9, '#cfe8f8'); p.vline(7, 15, 6, '#e8f4ff'); p.rect(3, 26, 10, 3, '#cfe8f8'); }
      else { p.set(1, 27 + (f - 1), '#6aaad8'); p.set(14, 28 - (f - 1), '#6aaad8'); }
      o(p);
    },
  },
  {
    key: 'lever', w: 16, h: 16, frames: 2, draw: (p, f) => {
      p.rect(4, 11, 8, 4, '#4a4a54'); p.line(8, 12, f ? 12 : 4, 4, '#8a8a94'); p.disc(f ? 12 : 4, 4, 1.5, '#d84a3a'); o(p);
    },
  },
  {
    key: 'gate', w: 16, h: 16, frames: 1, draw: (p) => {
      for (let x = 1; x < 16; x += 3) p.vline(x, 0, 16, '#6a5a4a'); p.hline(0, 3, 16, '#5a4a3a'); p.hline(0, 12, 16, '#5a4a3a');
      p.set(1, 15, '#8a4a2a'); p.set(7, 14, '#8a4a2a'); o(p);
    },
  },
  {
    key: 'bell', w: 48, h: 48, frames: 1, draw: (p) => {
      p.rect(22, 0, 4, 4, '#5a5a64'); p.ellipse(24, 10, 10, 7, '#a8782e');
      for (let y = 10; y < 38; y++) { const w = 10 + Math.floor(((y - 10) / 28) ** 2 * 12); p.hline(24 - w, y, w * 2, '#a8782e'); p.set(24 - w, y, '#7a5420'); p.set(24 - w + 1, y, '#c8963e'); }
      p.hline(2, 38, 44, '#7a5420'); p.hline(1, 39, 46, '#6a4818'); p.ellipse(24, 40, 20, 3, '#3a2a14');
      // bright new patch riveted from the inside
      p.rect(28, 22, 7, 7, '#e0b868'); for (const [x, y] of [[28, 22], [34, 22], [28, 28], [34, 28]]) p.set(x, y, '#fff2c0');
      p.hline(12, 16, 24, '#c8963e'); p.hline(10, 31, 28, '#8a6224');
      p.outline(OUT);
    },
  },
  {
    key: 'heatOrb', w: 16, h: 16, frames: 4, draw: (p, f) => {
      const r = 3 + (f % 2); p.disc(8, 8, r + 1, '#ff8a2a'); p.disc(8, 8, r, '#ffc040'); p.disc(8, 8, r - 2, '#fff4c0');
    },
  },
  {
    key: 'frost', w: 16, h: 16, frames: 1, draw: (p) => {
      const r = rng(77); for (let i = 0; i < 30; i++) p.set(Math.floor(r() * 16), Math.floor(r() * 16), r() < 0.6 ? '#e8f4ff' : '#ffffff');
      p.line(2, 2, 6, 6, '#ffffff'); p.line(12, 3, 9, 7, '#ffffff');
    },
  },
  { key: 'sparkle', w: 16, h: 16, frames: 2, draw: (p, f) => { const c = '#ffffff'; if (f) { p.vline(8, 4, 9, c); p.hline(4, 8, 9, c); } else { p.vline(8, 6, 5, c); p.hline(6, 8, 5, c); } } },
  {
    key: 'spearRack', w: 16, h: 16, frames: 2, draw: (p, f) => {
      p.rect(1, 10, 14, 2, '#5a3a22'); if (!f) { p.line(2, 7, 14, 7, '#8a5a32'); p.rect(12, 5, 3, 2, '#b8c0cc'); p.set(13, 4, '#b8c0cc'); } p.rect(2, 12, 2, 3, '#5a3a22'); p.rect(12, 12, 2, 3, '#5a3a22'); o(p);
    },
  },
  {
    key: 'stew', w: 16, h: 16, frames: 2, draw: (p, f) => { p.ellipse(8, 10, 5, 3, '#e0d8c8'); p.ellipse(8, 9, 4, 2, '#b8682a'); p.set(6, 9, '#e8a040'); p.set(10, 9, '#6aa040'); p.set(7 + f, 5, '#d8d8e0'); p.set(9 - f, 3, '#d8d8e0'); o(p); },
  },
  {
    key: 'oldnote', w: 16, h: 16, frames: 1, draw: (p) => { p.rect(4, 4, 8, 9, '#e8dcb8'); p.hline(5, 6, 6, '#7a6a5a'); p.hline(5, 8, 5, '#7a6a5a'); p.hline(5, 10, 6, '#7a6a5a'); p.set(11, 12, '#c84a2a'); o(p); },
  },
  {
    key: 'toolroll', w: 16, h: 16, frames: 1, draw: (p) => { p.rect(2, 8, 12, 5, '#6a4a32'); p.rect(4, 5, 2, 4, '#b8c0cc'); p.rect(8, 4, 1, 5, '#b8c0cc'); p.rect(10, 6, 2, 3, '#8a8a94'); p.disc(12, 10, 1.5, '#e85a2a'); p.set(12, 9, '#ffd040'); o(p); },
  },
];

// ---------------- MONSTERS ----------------
// Overworld (16x16, 2 frames) and battle sprites.
export const MAPMON: SpriteDef[] = [
  { key: 'm_frostnip', w: 16, h: 16, frames: 2, draw: (p, f) => { p.ellipse(8, 10 - f, 5, 4, '#f4f8ff'); p.ellipse(8, 9 - f, 3, 2, '#ffffff'); p.set(6, 9 - f, '#2a5ad8'); p.set(10, 9 - f, '#2a5ad8'); p.set(4, 14, '#9ab0d0'); p.set(12, 14, '#9ab0d0'); p.set(8, 5 - f, '#cfe8ff'); o(p); } },
  { key: 'm_crab', w: 16, h: 16, frames: 2, draw: (p, f) => { p.ellipse(8, 10, 5, 3, '#b8582a'); p.ellipse(8, 9, 4, 2, '#d8784a'); p.disc(2, 7 - f, 2, '#b8582a'); p.disc(14, 7 + f - 1, 2, '#b8582a'); p.set(6, 7, '#111'); p.set(10, 7, '#111'); for (const x of [4, 6, 10, 12]) p.set(x, 13 + (f && x < 8 ? 0 : 1) - 1, '#8a3a1a'); o(p); } },
  { key: 'm_wisp', w: 16, h: 16, frames: 2, draw: (p, f) => { p.disc(8, 7, 4, '#6ac8e8'); p.disc(8, 7, 2, '#d8f8ff'); p.line(8, 11, 6 + f * 4, 15, '#4a9ac0'); p.set(7, 6, '#0a1a2a'); p.set(9, 6, '#0a1a2a'); o(p); } },
  { key: 'm_eel', w: 16, h: 16, frames: 2, draw: (p, f) => { p.ellipse(8, 13, 6, 2, '#2a4a5a'); p.line(6, 13, 8 + f, 4, '#5a7a3a'); p.line(7, 13, 9 + f, 4, '#6a8a4a'); p.disc(9 + f, 4, 2, '#6a8a4a'); p.set(10 + f, 3, '#f8e040'); o(p); } },
];

function frostnip(p: Pix, f: number) {
  const b = f ? 1 : 0;
  p.ellipse(12, 12 + b, 10, 7, '#e4ecf8'); p.ellipse(12, 10 + b, 8, 5, '#ffffff');
  for (let i = 0; i < 6; i++) p.set(4 + i * 3, 4 + b + (i % 2), '#cfe0f4');
  p.disc(8, 11 + b, 2, '#1a2a6a'); p.disc(16, 11 + b, 2, '#1a2a6a'); p.set(8, 10 + b, '#8ab0ff'); p.set(16, 10 + b, '#8ab0ff');
  p.hline(10, 15 + b, 4, '#3a3a5a'); p.set(10, 16 + b, '#ffffff'); p.set(13, 16 + b, '#ffffff');
  p.rect(5, 18, 2, 2, '#9ab0d0'); p.rect(17, 18, 2, 2, '#9ab0d0');
  p.outline(OUT);
}
function crab(p: Pix, f: number, guard: boolean) {
  // left half then mirror (32 wide)
  p.ellipse(16, 16, 11, 7, '#a84a22'); p.ellipse(16, 14, 9, 5, '#c8643a'); p.ellipse(13, 12, 3, 1, '#e08a5a');
  for (let i = 0; i < 4; i++) p.line(8 + i * 2, 20, 4 + i * 2, 25, '#7a3016');
  if (guard) { p.ellipse(6, 13, 5, 6, '#8a3a1a'); p.ellipse(6, 12, 3, 4, '#b8582a'); }
  else { p.line(8, 14, 4, 8 - f, '#a84a22'); p.disc(4, 6 - f, 3, '#c8643a'); p.rect(1, 2 - f, 2, 4, '#c8643a'); p.set(2, 1 - f, '#e08a5a'); }
  p.rect(12, 7, 1, 4, '#5a2a12'); p.disc(12, 7, 1.4, '#111');
  p.mirrorX();
  for (let x = 9; x < 24; x += 3) p.set(x, 19, '#d8c8a0'); // barnacles
  p.outline(OUT);
}
function wisp(p: Pix, f: number) {
  const s = f ? 1 : 0;
  p.ellipse(12, 11, 9 - s, 9 + s, '#3a8ac0'); p.ellipse(12, 10, 7, 7, '#6ac8e8'); p.ellipse(12, 9, 4, 4, '#d8f8ff');
  p.line(12, 19, 6 + s * 2, 28, '#3a8ac0'); p.line(13, 19, 16 - s * 2, 27, '#6ac8e8'); p.line(11, 19, 10, 25, '#3a8ac0');
  p.disc(9, 10, 1.5, '#0a1a2a'); p.disc(15, 10, 1.5, '#0a1a2a'); p.ellipse(12, 14, 2, 1, '#0a1a2a');
  p.set(5, 3 - s, '#d8f8ff'); p.set(19, 5 + s, '#d8f8ff');
  p.outline('#0e2030');
}
function eel(p: Pix, f: number) {
  const s = f ? 1 : 0;
  p.ellipse(16, 32, 14, 3, '#1a3a4e'); p.hline(4, 31, 24, '#3a6a86');
  for (let y = 30; y > 8; y--) { const x = 16 + Math.round(Math.sin((y + s * 3) / 4) * 4); p.hline(x - 3, y, 7, '#4a6a3a'); p.set(x - 3, y, '#3a5a2a'); p.set(x + 2, y, '#7a9a5a'); }
  p.ellipse(18, 8, 7, 5, '#5a7a4a'); p.ellipse(19, 7, 5, 3, '#7a9a5a');
  p.disc(21, 6, 1.5, '#f8e040'); p.set(21, 6, '#111'); p.line(14, 11, 24, 11, '#2a2a1a'); p.set(16, 12, '#ffffff'); p.set(20, 12, '#ffffff');
  p.line(11, 4, 8, 0, '#a8c868'); p.line(12, 5, 10, 1, '#a8c868');
  p.outline(OUT);
}
function boss(p: Pix, f: number, guard: boolean) {
  // Old Clangmaw: huge crab wearing a broken bronze bell as a shell. 72x56, symmetric.
  const W = 72, cx = 36;
  // legs
  for (let i = 0; i < 4; i++) { p.line(22 + i * 3, 40, 10 + i * 4, 54, '#6a2a12'); p.line(23 + i * 3, 40, 11 + i * 4, 54, '#8a3a1a'); }
  // body
  p.ellipse(cx, 38, 22, 10, '#9a4020'); p.ellipse(cx, 36, 19, 7, '#b85a30');
  // bell shell
  for (let y = 6; y < 34; y++) { const w = 8 + Math.floor(((y - 6) / 28) ** 1.6 * 14); p.hline(cx - w, y, w * 2, '#8a6a2a'); p.set(cx - w, y, '#5a4416'); p.set(cx - w + 1, y, '#b8903e'); p.set(cx - w + 2, y, '#b8903e'); }
  p.ellipse(cx, 6, 8, 3, '#8a6a2a'); p.hline(cx - 22, 33, 44, '#5a4416'); p.hline(cx - 21, 14, 42, '#a8803a');
  // crack + green verdigris
  p.line(cx - 4, 8, cx - 9, 20, '#2a1a08'); p.line(cx - 9, 20, cx - 6, 30, '#2a1a08');
  const r = rng(91); for (let i = 0; i < 40; i++) p.set(cx - 20 + Math.floor(r() * 20), 10 + Math.floor(r() * 22), r() < 0.5 ? '#5a9a7a' : '#7ab89a');
  // eyes on stalks
  p.vline(cx - 7, 26, 6, '#7a3016'); p.disc(cx - 7, 25, 2.5, '#f0e8c0'); p.set(cx - 7, 25, '#111');
  // claws
  if (guard) { p.ellipse(13, 30, 11, 12, '#8a3418'); p.ellipse(13, 28, 8, 9, '#b85a30'); p.line(6, 26, 18, 34, '#6a2a12'); }
  else { const lift = f ? 3 : 0; p.line(20, 36, 10, 24 - lift, '#9a4020'); p.line(21, 36, 11, 24 - lift, '#9a4020'); p.ellipse(9, 18 - lift, 8, 7, '#b85a30'); p.rect(2, 6 - lift, 5, 10, '#b85a30'); p.rect(10, 8 - lift, 4, 8, '#c86a3a'); p.set(4, 5 - lift, '#e8a070'); }
  p.mirrorX();
  // asymmetric bright patch (repaired from inside)
  p.rect(cx + 6, 18, 6, 5, '#e0b868'); p.set(cx + 6, 18, '#fff2c0'); p.set(cx + 11, 22, '#fff2c0');
  p.outline(OUT);
  void W;
}
function drake(p: Pix, f: number) {
  // Storm drake (prologue). 64x48, front view, symmetric.
  const cx = 32, s = f ? 2 : 0;
  // wings
  for (let i = 0; i < 5; i++) p.line(cx - 8, 16, cx - 30 + i * 3, 4 + s + i * 6, '#3a4a6a');
  p.line(cx - 8, 14, cx - 30, 4 + s, '#5a6a8a'); p.line(cx - 30, 4 + s, cx - 22, 30, '#2a3450');
  for (let y = 6; y < 30; y++) for (let x = cx - 29; x < cx - 8; x++) if (Math.abs((x - (cx - 18)) * 0.6) + Math.abs(y - 16) < 12 && (x + y) % 2 === 0) p.set(x, y, '#2e3c5c');
  // body + neck + head
  p.ellipse(cx, 32, 9, 11, '#5a6a8a'); p.ellipse(cx, 34, 5, 8, '#a8b8c8');
  p.rect(cx - 3, 12, 6, 12, '#5a6a8a'); p.ellipse(cx, 10, 7, 6, '#6a7a9a'); p.ellipse(cx, 14, 4, 3, '#7a8aaa');
  p.line(cx - 5, 6, cx - 10, 0, '#c8d0e0'); p.line(cx - 4, 7, cx - 8, 1, '#c8d0e0');
  p.disc(cx - 3, 9, 1.5, '#f0f060'); p.set(cx - 3, 9, '#111');
  p.set(cx - 2, 16, '#ffffff');
  // legs + tail
  p.rect(cx - 9, 40, 4, 6, '#4a5a7a'); p.hline(cx - 11, 46, 6, '#c8d0e0');
  p.mirrorX();
  p.line(cx + 6, 40, cx + 18, 46, '#4a5a7a'); p.line(cx + 18, 46, cx + 24, 42, '#4a5a7a');
  p.outline(OUT);
}

export const BATTLEMON: SpriteDef[] = [
  { key: 'b_frostnip', w: 24, h: 22, frames: 2, draw: frostnip },
  { key: 'b_crab', w: 32, h: 28, frames: 2, draw: (p, f) => crab(p, f, false) },
  { key: 'b_crabG', w: 32, h: 28, frames: 2, draw: (p, f) => crab(p, f, true) },
  { key: 'b_wisp', w: 24, h: 30, frames: 2, draw: wisp },
  { key: 'b_eel', w: 32, h: 36, frames: 2, draw: eel },
  { key: 'b_boss', w: 72, h: 56, frames: 2, draw: (p, f) => boss(p, f, false) },
  { key: 'b_bossG', w: 72, h: 56, frames: 2, draw: (p, f) => boss(p, f, true) },
  { key: 'b_drake', w: 64, h: 48, frames: 2, draw: drake },
];

// 10x10 icons for battle intents and charges
export const ICONS: SpriteDef[] = [
  { key: 'i_attack', w: 10, h: 10, frames: 1, draw: (p) => { p.line(1, 8, 7, 2, '#e0e0e8'); p.line(2, 8, 8, 2, '#a0a0b0'); p.line(1, 6, 4, 9, '#c89a40'); p.outline(OUT); } },
  { key: 'i_guard', w: 10, h: 10, frames: 1, draw: (p) => { p.rect(2, 1, 6, 5, '#6a8ad8'); p.line(2, 6, 5, 9, '#6a8ad8'); p.line(7, 6, 5, 9, '#6a8ad8'); p.rect(4, 3, 2, 4, '#c8d8ff'); p.outline(OUT); } },
  { key: 'i_wind', w: 10, h: 10, frames: 1, draw: (p) => { p.disc(5, 5, 4, '#e86a2a'); p.disc(5, 5, 2, '#ffd040'); p.set(5, 5, '#ffffff'); p.outline(OUT); } },
  { key: 'i_all', w: 10, h: 10, frames: 1, draw: (p) => { for (let i = 0; i < 3; i++) p.disc(2 + i * 3, 5, 1.5, '#ff6a6a'); p.outline(OUT); } },
  { key: 'i_heat', w: 10, h: 10, frames: 1, draw: (p) => { p.disc(5, 6, 3, '#ff8a2a'); p.line(5, 1, 5, 5, '#ffb040'); p.disc(5, 6, 1.5, '#fff0a0'); p.outline(OUT); } },
  { key: 'i_impact', w: 10, h: 10, frames: 1, draw: (p) => { p.disc(5, 5, 3.5, '#8a5a32'); p.disc(5, 5, 2.5, '#c88a4a'); p.set(5, 5, '#ffffff'); p.outline(OUT); } },
  { key: 'i_chill', w: 10, h: 10, frames: 1, draw: (p) => { p.vline(5, 1, 8, '#bfe8ff'); p.hline(1, 5, 8, '#bfe8ff'); p.line(2, 2, 8, 8, '#8ac8f0'); p.line(8, 2, 2, 8, '#8ac8f0'); p.outline(OUT); } },
  { key: 'i_heal', w: 10, h: 10, frames: 1, draw: (p) => { p.rect(4, 1, 2, 8, '#6ad87a'); p.rect(1, 4, 8, 2, '#6ad87a'); p.outline(OUT); } },
  { key: 'i_daze', w: 10, h: 10, frames: 1, draw: (p) => { p.set(2, 2, '#ffe060'); p.set(7, 3, '#ffe060'); p.set(4, 7, '#ffe060'); p.set(8, 8, '#ffffff'); p.set(1, 6, '#ffffff'); p.outline(OUT); } },
];
