import Phaser from 'phaser';
import { Pix, makeCanvas } from './pix';
import { TILES, TILE_COLS } from './tiles';
import { CHARACTERS, buildSheet, CH_W, CH_H } from './characters';
import { OBJECTS, MAPMON, BATTLEMON, ICONS, SpriteDef } from './objects';

let tileCanvas: HTMLCanvasElement;
let tileCtx: CanvasRenderingContext2D;
const animFrames: { idx: number; frames: HTMLCanvasElement[] }[] = [];

function addFrames(tex: Phaser.Textures.Texture, w: number, h: number, n: number) {
  for (let i = 0; i < n; i++) tex.add(i, 0, i * w, 0, w, h);
}

function pixCanvas(p: Pix) {
  const { c, ctx } = makeCanvas(p.w, p.h);
  p.draw(ctx, 0, 0);
  return c;
}

function addSprite(scene: Phaser.Scene, d: SpriteDef) {
  const strip = new Pix(d.w * d.frames, d.h);
  for (let f = 0; f < d.frames; f++) {
    const p = new Pix(d.w, d.h);
    d.draw(p, f);
    strip.blit(p, f * d.w, 0);
  }
  const tex = scene.textures.addCanvas(d.key, pixCanvas(strip))!;
  addFrames(tex, d.w, d.h, d.frames);
}

export function buildArt(scene: Phaser.Scene) {
  // ---- tiles ----
  const rows = Math.ceil(TILES.length / TILE_COLS);
  const mc = makeCanvas(TILE_COLS * 16, rows * 16);
  tileCanvas = mc.c;
  tileCtx = mc.ctx;
  TILES.forEach((t, i) => {
    const x = (i % TILE_COLS) * 16, y = Math.floor(i / TILE_COLS) * 16;
    const n = t.frames || 1;
    const frames: HTMLCanvasElement[] = [];
    for (let f = 0; f < n; f++) {
      const p = new Pix(16, 16);
      t.draw(p, f);
      frames.push(pixCanvas(p));
    }
    tileCtx.drawImage(frames[0], x, y);
    if (n > 1) animFrames.push({ idx: i, frames });
  });
  const tt = scene.textures.addCanvas('tiles', tileCanvas)!;
  TILES.forEach((_, i) => tt.add(i, 0, (i % TILE_COLS) * 16, Math.floor(i / TILE_COLS) * 16, 16, 16));
  // Single-tile textures too, for decorations placed as images
  // ---- characters ----
  for (const [k, spec] of Object.entries(CHARACTERS)) {
    const tex = scene.textures.addCanvas('ch_' + k, pixCanvas(buildSheet(spec)))!;
    addFrames(tex, CH_W, CH_H, 9);
  }
  for (const d of [...OBJECTS, ...MAPMON, ...BATTLEMON, ...ICONS]) addSprite(scene, d);
}

let animTick = 0;
/** Advance animated tiles (water, fire, lights). Called a few times per second. */
export function animateTiles(scene: Phaser.Scene) {
  animTick++;
  for (const a of animFrames) {
    const i = a.idx;
    const x = (i % TILE_COLS) * 16, y = Math.floor(i / TILE_COLS) * 16;
    const f = animTick % a.frames.length;
    tileCtx.clearRect(x, y, 16, 16);
    tileCtx.drawImage(a.frames[f], x, y);
  }
  const tex = scene.textures.get('tiles') as Phaser.Textures.CanvasTexture;
  if ((tex as any).refresh) (tex as any).refresh();
  else {
    // addCanvas returns a CanvasTexture in Phaser 3.9x
    const src = tex.source[0];
    if (src && (src as any).update) (src as any).update();
  }
}

/** Debug: render a preview of every sprite onto a canvas. */
export function previewCanvas(): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#556';
  ctx.fillRect(0, 0, 512, 512);
  ctx.drawImage(tileCanvas, 0, 0);
  let x = 0, y = Math.ceil(TILES.length / TILE_COLS) * 16 + 4;
  for (const spec of Object.values(CHARACTERS)) {
    const s = pixCanvas(buildSheet(spec));
    if (x + s.width > 512) { x = 0; y += CH_H + 2; }
    ctx.drawImage(s, x, y);
    x += s.width + 2;
  }
  y += CH_H + 4; x = 0;
  for (const d of [...OBJECTS, ...MAPMON, ...BATTLEMON, ...ICONS]) {
    const p = new Pix(d.w, d.h);
    d.draw(p, 0);
    if (x + d.w > 512) { x = 0; y += 58; }
    ctx.drawImage(pixCanvas(p), x, y);
    x += d.w + 2;
  }
  return c;
}
