import Phaser from 'phaser';
import { view } from '../core/display';
import { input, Dir } from '../core/input';
import { sfx } from '../core/audio';

// UI lives on its own camera in CSS-pixel coordinates, so text and touch targets
// stay readable no matter how large the pixel art is scaled.
export const FONT = '"Pixelify Sans", "Trebuchet MS", sans-serif';
export const COL = { win: 0x141a33, winHi: 0x1f2a52, edge: 0xf2ead2, edge2: 0x6a7ab8, ink: '#f6f1e0', dim: '#a9b0cc', gold: '#ffd76a', red: '#ff7a7a', green: '#8af0a8', blue: '#8fd3ff' };

export interface TextOpts { size?: number; color?: string; wrap?: number; align?: 'left' | 'center' | 'right'; bold?: boolean; stroke?: boolean }

export class Btn {
  x = 0; y = 0; w = 0; h = 0;
  enabled = true;
  g: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  sub?: Phaser.GameObjects.Text;
  constructor(public page: Page, public onPress: () => void, public style: { fill: number; edge: number; text: string }) {
    this.g = page.ui.scene.add.graphics();
    this.label = page.ui.scene.add.text(0, 0, '', {});
  }
  draw(focused: boolean, down = false) {
    const g = this.g;
    g.clear();
    const r = Math.min(10, this.h / 4);
    g.fillStyle(0x000000, 0.35); g.fillRoundedRect(this.x + 2, this.y + 3, this.w, this.h, r);
    g.fillStyle(down ? 0xffffff : this.enabled ? this.style.fill : 0x2a2e40, down ? 0.9 : 0.94); g.fillRoundedRect(this.x, this.y, this.w, this.h, r);
    g.lineStyle(focused ? 3 : 2, focused ? 0xffd76a : this.enabled ? this.style.edge : 0x4a4e60, 1); g.strokeRoundedRect(this.x, this.y, this.w, this.h, r);
    this.label.setColor(this.enabled ? this.style.text : '#6a6e80');
  }
  contains(px: number, py: number) { return px >= this.x && py >= this.y && px <= this.x + this.w && py <= this.y + this.h; }
}

export class Page {
  objs: Phaser.GameObjects.GameObject[] = [];
  btns: Btn[] = [];
  focus = 0;
  showFocus = false;
  onBack?: () => void;
  onTap?: (x: number, y: number) => void;
  closed = false;
  constructor(public ui: UI) {}
  add<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.objs.push(o);
    this.ui.layer.add(o);
    return o;
  }
  text(x: number, y: number, s: string, o: TextOpts = {}) {
    const size = o.size ?? view.fs;
    const t = this.ui.scene.add.text(Math.round(x), Math.round(y), s, {
      fontFamily: FONT, fontSize: `${size}px`, color: o.color ?? COL.ink, align: o.align ?? 'left',
      wordWrap: o.wrap ? { width: o.wrap, useAdvancedWrap: true } : undefined,
      fontStyle: o.bold ? 'bold' : undefined, lineSpacing: Math.round(size * 0.18),
      stroke: o.stroke ? '#0b0d1a' : undefined, strokeThickness: o.stroke ? Math.max(2, Math.round(size / 6)) : 0,
      resolution: view.dpr,
    });
    if (o.align === 'center') t.setOrigin(0.5, 0);
    if (o.align === 'right') t.setOrigin(1, 0);
    return this.add(t);
  }
  panel(x: number, y: number, w: number, h: number, alpha = 0.92, fill = COL.win) {
    const g = this.ui.scene.add.graphics();
    const r = 8;
    g.fillStyle(0x000000, 0.35); g.fillRoundedRect(x + 3, y + 4, w, h, r);
    g.fillStyle(fill, alpha); g.fillRoundedRect(x, y, w, h, r);
    g.lineStyle(3, COL.edge, 1); g.strokeRoundedRect(x + 1.5, y + 1.5, w - 3, h - 3, r);
    g.lineStyle(1, COL.edge2, 1); g.strokeRoundedRect(x + 5, y + 5, w - 10, h - 10, r - 3);
    return this.add(g);
  }
  rect(x: number, y: number, w: number, h: number, color: number, alpha = 1) {
    const g = this.ui.scene.add.graphics();
    g.fillStyle(color, alpha); g.fillRect(x, y, w, h);
    return this.add(g);
  }
  button(x: number, y: number, w: number, h: number, label: string, onPress: () => void, o: { size?: number; fill?: number; edge?: number; color?: string; sub?: string; enabled?: boolean } = {}) {
    const b = new Btn(this, onPress, { fill: o.fill ?? 0x26325e, edge: o.edge ?? 0xc8d0f0, text: o.color ?? COL.ink });
    b.x = Math.round(x); b.y = Math.round(y); b.w = Math.round(w); b.h = Math.round(h);
    b.enabled = o.enabled ?? true;
    this.add(b.g);
    const size = o.size ?? view.fs;
    b.label.setStyle({ fontFamily: FONT, fontSize: `${size}px`, color: b.style.text, align: 'center', resolution: view.dpr, wordWrap: { width: w - 8, useAdvancedWrap: true } });
    b.label.setText(label);
    b.label.setOrigin(0.5, 0.5);
    b.label.setPosition(Math.round(x + w / 2), Math.round(y + h / 2 - (o.sub ? size * 0.45 : 0)));
    this.add(b.label);
    if (o.sub) {
      b.sub = this.ui.scene.add.text(Math.round(x + w / 2), Math.round(y + h / 2 + size * 0.55), o.sub, { fontFamily: FONT, fontSize: `${Math.round(size * 0.72)}px`, color: COL.dim, align: 'center', resolution: view.dpr });
      b.sub.setOrigin(0.5, 0.5);
      this.add(b.sub);
    }
    this.btns.push(b);
    b.draw(false);
    return b;
  }
  image(x: number, y: number, key: string, frame: number, scale: number) {
    const im = this.ui.scene.add.image(Math.round(x), Math.round(y), key, frame).setScale(scale).setOrigin(0, 0);
    return this.add(im);
  }
  redraw() { this.btns.forEach((b, i) => b.draw(this.showFocus && i === this.focus)); }
  close() {
    if (this.closed) return;
    this.closed = true;
    for (const o of this.objs) o.destroy();
    this.objs = []; this.btns = [];
    const i = this.ui.pages.indexOf(this);
    if (i >= 0) this.ui.pages.splice(i, 1);
  }
}

export class UI {
  layer: Phaser.GameObjects.Layer;
  pages: Page[] = [];
  cam: Phaser.Cameras.Scene2D.Camera;
  constructor(public scene: Phaser.Scene) {
    this.layer = scene.add.layer();
    this.layer.setDepth(1000);
    this.cam = scene.cameras.add(0, 0, view.devW, view.devH, false, 'ui');
    scene.cameras.main.ignore(this.layer);
    this.layout();
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.tap(p.x / view.dpr, p.y / view.dpr));
  }
  /** Make the world camera(s) skip UI and the UI camera skip world objects. */
  ignoreWorld(objs: any) { this.cam.ignore(objs); }
  layout() {
    this.cam.setSize(view.devW, view.devH);
    this.cam.setZoom(view.dpr);
    this.cam.centerOn(view.cssW / 2, view.cssH / 2);
  }
  push(): Page { const p = new Page(this); this.pages.push(p); return p; }
  top(): Page | undefined { return this.pages[this.pages.length - 1]; }
  clearAll() { [...this.pages].forEach((p) => p.close()); }
  tap(x: number, y: number) {
    const p = this.top();
    if (!p) return;
    for (let i = p.btns.length - 1; i >= 0; i--) {
      const b = p.btns[i];
      if (b.enabled && b.contains(x, y)) {
        p.focus = i;
        b.draw(p.showFocus, true);
        sfx('blip');
        this.scene.time.delayedCall(70, () => { if (!p.closed) p.redraw(); });
        b.onPress();
        return;
      }
    }
    p.onTap?.(x, y);
  }
  /** Keyboard / D-pad navigation for the top page. Call once per frame. */
  update() {
    const p = this.top();
    if (!p) return;
    const d = input.dirPress();
    if (d && p.btns.length) { p.showFocus = true; this.move(p, d); sfx('blip'); }
    if (input.a()) {
      if (p.btns.length) {
        const b = p.btns[p.focus];
        if (b && b.enabled) { p.showFocus = true; sfx('blip'); b.onPress(); }
      } else p.onTap?.(-1, -1);
    }
    if (input.b() && p.onBack) { sfx('cancel'); p.onBack(); }
  }
  move(p: Page, d: Dir) {
    const cur = p.btns[p.focus];
    if (!cur) { p.focus = 0; p.redraw(); return; }
    const cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2;
    let best = -1, bestScore = 1e9;
    p.btns.forEach((b, i) => {
      if (i === p.focus || !b.enabled) return;
      const dx = b.x + b.w / 2 - cx, dy = b.y + b.h / 2 - cy;
      const ok = d === 'up' ? dy < -4 : d === 'down' ? dy > 4 : d === 'left' ? dx < -4 : dx > 4;
      if (!ok) return;
      const main = d === 'up' || d === 'down' ? Math.abs(dy) : Math.abs(dx);
      const side = d === 'up' || d === 'down' ? Math.abs(dx) : Math.abs(dy);
      const s = main + side * 2.5;
      if (s < bestScore) { bestScore = s; best = i; }
    });
    if (best < 0) {
      // wrap through the list order
      const step = d === 'up' || d === 'left' ? -1 : 1;
      let i = p.focus;
      for (let k = 0; k < p.btns.length; k++) { i = (i + step + p.btns.length) % p.btns.length; if (p.btns[i].enabled) { best = i; break; } }
    }
    if (best >= 0) p.focus = best;
    p.redraw();
  }
}

/** Safe content rectangle in CSS px. */
export function safeRect(margin = 10) {
  const s = view.safe;
  const x = s.left + margin, y = s.top + margin;
  return { x, y, w: view.cssW - s.left - s.right - margin * 2, h: view.cssH - s.top - s.bottom - margin * 2 };
}
