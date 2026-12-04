import Phaser from 'phaser';
import { view } from '../core/display';
import { input } from '../core/input';
import { playMusic, sfx } from '../core/audio';
import { readSave, loadSave } from '../core/save';
import { newGame, setState, G } from '../core/state';
import { UI, COL, safeRect } from '../ui/ui';
import { soundPage } from '../ui/menu';
import { events } from '../core/events';
import { Pix, makeCanvas } from '../art/pix';

// Title: a painted pixel night over Bellwick, with big tappable buttons.
export class Title extends Phaser.Scene {
  ui!: UI;
  layer!: Phaser.GameObjects.Layer;
  img?: Phaser.GameObjects.Image;
  snow: { x: number; y: number; s: number }[] = [];
  snowG!: Phaser.GameObjects.Graphics;
  constructor() { super('title'); }

  create() {
    this.layer = this.add.layer();
    this.ui = new UI(this);
    this.ui.ignoreWorld(this.layer);
    this.snowG = this.add.graphics().setDepth(10);
    this.layer.add(this.snowG);
    input.setMode('none');
    playMusic('title');
    const onLayout = () => this.build();
    events.on('layout', onLayout);
    this.events.once('shutdown', () => events.off('layout', onLayout));
    this.build();
    this.cameras.main.fadeIn(500);
    (window as any).__title = this;
  }

  backdrop() {
    const W = Math.ceil(view.devW / view.P), H = Math.ceil(view.devH / view.P);
    const key = `titlebg_${W}x${H}`;
    if (!this.textures.exists(key)) {
      const p = new Pix(W, H);
      for (let y = 0; y < H; y++) { const t = y / H; p.rect(0, y, W, 1, t < 0.55 ? (t < 0.25 ? '#0e1230' : t < 0.4 ? '#1a1e48' : '#2a2a5a') : '#0f2236'); }
      let s = 7;
      const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < W * 0.4; i++) p.set(Math.floor(rnd() * W), Math.floor(rnd() * H * 0.45), rnd() < 0.3 ? '#ffffff' : '#8890c0');
      const sea = Math.floor(H * 0.62);
      // mountains with a tiny beacon fire
      for (let x = 0; x < W; x++) { const h = Math.floor(18 + 14 * Math.sin(x / 23) + 8 * Math.sin(x / 7.3)); p.rect(x, sea - h - 10, 1, h + 10, '#20244a'); if (h > 34) p.set(x, sea - h - 10, '#c8d0f0'); }
      const bx = Math.floor(W * 0.82); p.rect(bx, sea - 50, 2, 2, '#ffb040');
      // the ruined tower on the ridge
      const tx = Math.floor(W * 0.2);
      p.rect(tx, sea - 46, 10, 40, '#161834'); p.rect(tx + 3, sea - 40, 4, 5, '#0a0a1a'); p.rect(tx + 4, sea - 38, 2, 2, '#8a6a3a');
      // Bellwick on stilts with amber windows
      for (let i = 0; i < 7; i++) {
        const hx = Math.floor(W * 0.35 + i * 13), hw = 10, hh = 8 + (i % 3) * 3;
        p.rect(hx, sea - hh, hw, hh, '#14162c'); p.rect(hx - 1, sea - hh - 3, hw + 2, 3, '#1c1e3a');
        p.rect(hx + 3, sea - hh + 3, 2, 2, '#ffc35a'); if (i % 2) p.rect(hx + 6, sea - hh + 3, 2, 2, '#ffc35a');
        p.rect(hx + 1, sea, 1, 4, '#14162c'); p.rect(hx + hw - 2, sea, 1, 4, '#14162c');
      }
      // reflections and the drowned roofs
      for (let y = sea + 3; y < H; y += 2) for (let x = 0; x < W; x += 1) if ((x * 13 + y * 7) % 37 === 0) p.rect(x, y, 3, 1, '#2a4a66');
      for (let i = 0; i < 7; i++) if (i % 2) { const hx = Math.floor(W * 0.35 + i * 13); for (let y = sea + 6; y < sea + 14; y += 2) p.rect(hx + 3, y, 2, 1, '#a0702a'); }
      for (let i = 0; i < 4; i++) { const rx = Math.floor(W * (0.15 + i * 0.22)); p.rect(rx, H - 14, 12, 2, '#1a3448'); p.rect(rx + 2, H - 16, 8, 2, '#1a3448'); }
      const { c, ctx } = makeCanvas(W, H);
      p.draw(ctx, 0, 0);
      this.textures.addCanvas(key, c);
    }
    this.img?.destroy();
    this.img = this.add.image(0, 0, key).setOrigin(0, 0);
    this.layer.add(this.img);
    const cam = this.cameras.main;
    cam.setSize(view.devW, view.devH); cam.setZoom(view.P); cam.centerOn(W / 2, H / 2);
  }

  build() {
    this.backdrop();
    this.ui.layout();
    this.ui.clearAll();
    const p = this.ui.push();
    const r = safeRect(14);
    const big = Math.round(Math.min(view.cssW / 13, view.fs * 2.6));
    const landscape = view.landscape;
    const titleY = r.y + (landscape ? r.h * 0.06 : r.h * 0.12);
    p.text(view.cssW / 2, titleY, 'Shepard', { size: Math.round(big * 0.75), align: 'center', color: '#ffe8b0', stroke: true });
    p.text(view.cssW / 2, titleY + big * 0.9, 'and the Last Storm Bell', { size: big, align: 'center', color: '#ffd76a', stroke: true, wrap: r.w });
    const save = readSave();
    const bw = Math.min(r.w, view.fs * 15), bh = Math.max(50, view.fs * 2.7);
    const items: [string, () => void, string?][] = [];
    if (save) items.push(['Continue', () => this.cont(), `${save.state.label} · ${fmtTime(save.state.playMs)}`]);
    items.push(['New Game', () => this.newGame()]);
    items.push(['Sound & Text', () => { p.close(); soundPage(this.ui, () => this.build()); }]);
    const gap = 12;
    const totalH = items.length * (bh + gap);
    const footH = view.fs * 1.4;
    const y0 = landscape ? Math.max(titleY + big * 2.4, r.y + r.h - totalH - footH) : r.y + r.h * 0.5;
    const showFoot = y0 + totalH - gap + footH * 0.6 <= r.y + r.h;
    items.forEach(([l, f, sub], i) => p.button(view.cssW / 2 - bw / 2, y0 + i * (bh + gap), bw, bh, l, f, { sub, size: Math.round(view.fs * 1.05), fill: i === 0 ? 0x2a3a6e : 0x1e2850 }));
    if (showFoot) p.text(view.cssW / 2, r.y + r.h - view.fs * 0.7, 'An original adventure for Shepard · v1.0 · Chapter 1', { size: Math.round(view.fs * 0.62), align: 'center', color: COL.dim });
    if (save?.recovered) p.text(view.cssW / 2, y0 - view.fs * 1.6, 'Your last save was damaged, so the backup save was restored.', { size: Math.round(view.fs * 0.75), align: 'center', color: COL.gold, wrap: r.w });
    p.showFocus = true;
    p.redraw();
  }

  update(_t: number, dt: number) {
    this.ui.update();
    const W = view.devW / view.P, H = view.devH / view.P;
    const g = this.snowG; g.clear();
    while (this.snow.length < 60) this.snow.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() });
    for (const f of this.snow) { f.y += dt * 0.012 * (0.5 + f.s); f.x += Math.sin(f.y / 15) * 0.1; if (f.y > H) { f.y = 0; f.x = Math.random() * W; } g.fillStyle(0xffffff, 0.5 + f.s * 0.5); g.fillRect(Math.round(f.x), Math.round(f.y), 1, 1); }
  }

  cont() {
    const r = loadSave();
    if (!r) { this.build(); return; }
    for (const id of G.party) if (G.members[id].hp <= 0) G.members[id].hp = 1;
    sfx('confirm');
    this.startWorld();
  }

  newGame() {
    const save = readSave();
    if (save) {
      this.ui.clearAll();
      const p = this.ui.push();
      const r = safeRect(14);
      const w = Math.min(r.w, view.fs * 24), h = view.fs * 9;
      const x = view.cssW / 2 - w / 2, y = r.y + r.h / 2 - h / 2;
      p.panel(x, y, w, h, 0.97);
      p.text(x + 20, y + 16, `Start a brand new adventure? Your saved game ("${save.state.label}") will be replaced the next time the game saves.`, { wrap: w - 40, size: Math.round(view.fs * 0.85) });
      const bh = Math.max(46, view.fs * 2.3), bw = (w - 52) / 2;
      p.button(x + 20, y + h - bh - 14, bw, bh, 'Keep my save', () => this.build());
      p.button(x + 32 + bw, y + h - bh - 14, bw, bh, 'Start over', () => this.begin(), { fill: 0x5a2a2a });
      p.onBack = () => this.build();
      p.showFocus = true; p.redraw();
      return;
    }
    this.begin();
  }

  begin() {
    sfx('confirm');
    setState(newGame());
    this.startWorld();
  }

  startWorld() {
    this.cameras.main.fadeOut(400);
    this.time.delayedCall(420, () => { this.scene.start('world', { fresh: true }); });
  }
}

export function fmtTime(ms: number) {
  const m = Math.floor(ms / 60000);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}m`;
}
