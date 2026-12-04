// Dev-only art sheet: open /preview.html to inspect every generated sprite.
import { Pix, makeCanvas } from './art/pix';
import { TILES } from './art/tiles';
import { CHARACTERS, buildSheet, CH_H } from './art/characters';
import { OBJECTS, MAPMON, BATTLEMON, ICONS } from './art/objects';
const S = 3, W = 400;
const { c, ctx } = makeCanvas(W, 420);
ctx.fillStyle = '#556'; ctx.fillRect(0, 0, W, 420);
let x = 0, y = 0;
const put = (p: Pix) => { if (x + p.w > W) { x = 0; y += 58; } p.draw(ctx, x, y); x += p.w + 2; };
TILES.forEach((t) => { const p = new Pix(16, 16); t.draw(p, 0); if (x + 16 > W) { x = 0; y += 18; } p.draw(ctx, x, y); x += 17; });
x = 0; y += 20;
for (const s of Object.values(CHARACTERS)) { const p = buildSheet(s); if (x + p.w > W) { x = 0; y += CH_H + 2; } p.draw(ctx, x, y); x += p.w + 2; }
x = 0; y += CH_H + 4;
for (const d of [...OBJECTS, ...MAPMON, ...BATTLEMON, ...ICONS]) { const p = new Pix(d.w, d.h); d.draw(p, 0); put(p); }
const out = document.getElementById('c') as HTMLCanvasElement;
out.width = W * S; out.height = 420 * S; out.style.imageRendering = 'pixelated';
const o = out.getContext('2d')!; o.imageSmoothingEnabled = false; o.drawImage(c, 0, 0, W * S, 420 * S);
(window as any).__ready = true;
