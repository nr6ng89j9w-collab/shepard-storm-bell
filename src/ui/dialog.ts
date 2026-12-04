import Phaser from 'phaser';
import { UI, Page, COL, safeRect } from './ui';
import { view } from '../core/display';
import { input } from '../core/input';
import { sfx } from '../core/audio';

export const textSpeed = { fast: false };
try { textSpeed.fast = localStorage.getItem('stormbell.fasttext') === '1'; } catch { /* ignore */ }

// Dialogue box: typewriter text, tap/A to advance, hold A (or the fast-text setting) to speed up.
export class Dialog {
  page?: Page;
  name: string | null = null;
  color = COL.ink;
  pages: string[] = [];
  idx = 0;
  shown = 0;
  resolve?: () => void;
  txt?: Phaser.GameObjects.Text;
  arrow?: Phaser.GameObjects.Text;
  acc = 0;
  choiceState?: { prompt: string | null; opts: string[]; resolve: (i: number) => void };
  constructor(public ui: UI) {}

  box() {
    const r = safeRect(10);
    const w = Math.min(r.w, view.fs * 38);
    const h = Math.round(view.fs * 5.2);
    return { x: Math.round(view.cssW / 2 - w / 2), y: r.y + r.h - h, w, h };
  }

  say(name: string | null, text: string, color: string): Promise<void> {
    return new Promise((res) => {
      this.name = name; this.color = color;
      this.pages = this.paginate(text);
      this.idx = 0; this.shown = 0; this.acc = 0;
      this.resolve = res;
      this.render();
    });
  }

  paginate(text: string): string[] {
    const b = this.box();
    const probe = this.ui.scene.add.text(0, 0, '', { fontFamily: '"Pixelify Sans", sans-serif', fontSize: `${view.fs}px`, wordWrap: { width: b.w - 36, useAdvancedWrap: true }, lineSpacing: Math.round(view.fs * 0.18) }).setVisible(false);
    this.ui.cam.ignore(probe);
    this.ui.scene.cameras.main.ignore(probe);
    const maxH = b.h - view.fs * 1.9;
    const out: string[] = [];
    for (const para of text.split('\n\n')) {
      const words = para.split(' ');
      let cur = '';
      for (const w of words) {
        const next = cur ? cur + ' ' + w : w;
        probe.setText(next);
        if (probe.height > maxH && cur) { out.push(cur); cur = w; } else cur = next;
      }
      if (cur) out.push(cur);
    }
    probe.destroy();
    return out;
  }

  render() {
    this.page?.close();
    if (!this.resolve && !this.choiceState) return;
    const p = this.ui.push();
    this.page = p;
    const b = this.box();
    if (this.choiceState) return this.renderChoice(p);
    p.panel(b.x, b.y, b.w, b.h, 0.94);
    if (this.name) {
      const nw = Math.max(view.fs * 5, this.name.length * view.fs * 0.62 + 24);
      p.panel(b.x + 10, b.y - view.fs * 1.5, nw, view.fs * 1.9, 1, 0x232c58);
      p.text(b.x + 10 + nw / 2, b.y - view.fs * 1.5 + view.fs * 0.32, this.name, { size: Math.round(view.fs * 0.9), color: this.color, align: 'center' });
    }
    this.txt = p.text(b.x + 18, b.y + (this.name ? view.fs * 0.8 : view.fs * 0.6), '', { wrap: b.w - 36 });
    this.arrow = p.text(b.x + b.w - 26, b.y + b.h - view.fs * 1.4, '▼', { size: Math.round(view.fs * 0.8), color: COL.gold });
    this.arrow.setVisible(false);
    this.ui.scene.tweens.add({ targets: this.arrow, y: this.arrow.y + 3, duration: 300, yoyo: true, repeat: -1 });
    p.onTap = () => this.advance();
    this.updateText();
  }

  relayout() {
    if (this.resolve && this.pages.length) {
      // re-paginate the remaining text for the new box size, keep position roughly
      const rest = this.pages.slice(this.idx).join(' ');
      const shownAll = this.shown >= (this.pages[this.idx] || '').length;
      this.pages = this.paginate(rest);
      this.idx = 0;
      this.shown = shownAll ? (this.pages[0] || '').length : 0;
    }
    this.render();
  }

  updateText() {
    const cur = this.pages[this.idx] || '';
    this.txt?.setText(cur.slice(0, this.shown));
    this.arrow?.setVisible(this.shown >= cur.length);
  }

  update(dt: number) {
    if (!this.resolve) return;
    const cur = this.pages[this.idx] || '';
    if (this.shown < cur.length) {
      const fast = textSpeed.fast || input.aHeld();
      this.acc += dt * (fast ? 0.25 : 0.055);
      const n = Math.floor(this.acc);
      if (n > 0) {
        this.acc -= n;
        this.shown = Math.min(cur.length, this.shown + n);
        if (Math.random() < 0.35) sfx('text');
        this.updateText();
      }
    }
  }

  /** Drop any open dialogue without resolving it (used by the stuck-recovery button). */
  reset() { this.resolve = undefined; this.choiceState = undefined; this.page?.close(); this.page = undefined; }

  advance() {
    if (!this.resolve) return;
    const cur = this.pages[this.idx] || '';
    if (this.shown < cur.length) { this.shown = cur.length; this.updateText(); return; }
    this.idx++;
    this.shown = 0;
    if (this.idx >= this.pages.length) {
      const r = this.resolve;
      this.resolve = undefined;
      this.page?.close();
      this.page = undefined;
      r();
      return;
    }
    sfx('blip');
    this.updateText();
  }

  choose(prompt: string | null, opts: string[]): Promise<number> {
    return new Promise((res) => {
      this.choiceState = { prompt, opts, resolve: res };
      this.render();
    });
  }

  renderChoice(p: Page) {
    const c = this.choiceState!;
    const b = this.box();
    const bh = Math.max(48, Math.round(view.fs * 2.6));
    const cols = opts2cols(c.opts.length, b.w);
    const rowsN = Math.ceil(c.opts.length / cols);
    const promptH = c.prompt ? view.fs * 2.2 : 0;
    const H = promptH + rowsN * (bh + 10) + 24;
    const y0 = b.y + b.h - H;
    p.panel(b.x, y0, b.w, H, 0.95);
    if (c.prompt) p.text(b.x + 18, y0 + 14, c.prompt, { wrap: b.w - 36 });
    const bw = (b.w - 36 - (cols - 1) * 12) / cols;
    c.opts.forEach((o, i) => {
      const cx = i % cols, cy = Math.floor(i / cols);
      p.button(b.x + 18 + cx * (bw + 12), y0 + promptH + 12 + cy * (bh + 10), bw, bh, o, () => {
        sfx('confirm');
        const r = c.resolve;
        this.choiceState = undefined;
        this.page?.close();
        this.page = undefined;
        r(i);
      });
    });
    p.showFocus = true;
    p.redraw();
  }
}

function opts2cols(n: number, w: number) {
  if (n <= 1) return 1;
  if (w > view.fs * 26) return Math.min(n, n === 4 ? 2 : 3);
  return n >= 3 ? 1 : 2;
}
