// Tiny pixel-buffer toolkit used to draw every sprite and tile in code.
// All art in this game is generated here at boot: no external image assets.

export type Col = string | null;

export class Pix {
  w: number;
  h: number;
  d: Col[];
  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.d = new Array(w * h).fill(null);
  }
  get(x: number, y: number): Col {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    return this.d[y * this.w + x];
  }
  set(x: number, y: number, c: Col) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.d[y * this.w + x] = c;
  }
  rect(x: number, y: number, w: number, h: number, c: Col) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }
  fill(c: Col) {
    this.d.fill(c);
  }
  hline(x: number, y: number, w: number, c: Col) {
    this.rect(x, y, w, 1, c);
  }
  vline(x: number, y: number, h: number, c: Col) {
    this.rect(x, y, 1, h, c);
  }
  disc(cx: number, cy: number, r: number, c: Col) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++)
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const dx = x - cx, dy = y - cy;
        if (dx * dx + dy * dy <= r * r + r * 0.6) this.set(x, y, c);
      }
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: Col) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1.05) this.set(x, y, c);
      }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: Col) {
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const n = Math.max(dx, dy, 1);
    for (let i = 0; i <= n; i++) this.set(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c);
  }
  /** Paint a string grid. Each char maps through `map`; '.' and ' ' are transparent. */
  grid(rows: string[], map: Record<string, Col>, ox = 0, oy = 0, flip = false) {
    for (let y = 0; y < rows.length; y++) {
      const r = rows[y];
      for (let x = 0; x < r.length; x++) {
        const ch = r[x];
        if (ch === '.' || ch === ' ') continue;
        const c = map[ch];
        if (c === undefined) continue;
        const px = flip ? ox + (r.length - 1 - x) : ox + x;
        this.set(px, oy + y, c);
      }
    }
  }
  /** Add a 1px outline around every filled pixel (4-neighbour). */
  outline(c: string, diag = false) {
    const add: number[] = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (this.get(x, y)) continue;
        const n =
          this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1) ||
          (diag && (this.get(x - 1, y - 1) || this.get(x + 1, y - 1) || this.get(x - 1, y + 1) || this.get(x + 1, y + 1)));
        if (n) add.push(y * this.w + x);
      }
    for (const i of add) this.d[i] = c;
  }
  /** Mirror the left half onto the right half (for symmetric monsters). */
  mirrorX() {
    const half = Math.floor(this.w / 2);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < half; x++) this.set(this.w - 1 - x, y, this.get(x, y));
  }
  clone(): Pix {
    const p = new Pix(this.w, this.h);
    p.d = this.d.slice();
    return p;
  }
  flipped(): Pix {
    const p = new Pix(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) p.set(x, y, this.get(this.w - 1 - x, y));
    return p;
  }
  blit(src: Pix, ox: number, oy: number) {
    for (let y = 0; y < src.h; y++)
      for (let x = 0; x < src.w; x++) {
        const c = src.get(x, y);
        if (c) this.set(ox + x, oy + y, c);
      }
  }
  /** Replace colours. */
  recolor(map: Record<string, string>) {
    for (let i = 0; i < this.d.length; i++) {
      const c = this.d[i];
      if (c && map[c]) this.d[i] = map[c];
    }
  }
  draw(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const c = this.d[y * this.w + x];
        if (!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
  }
}

/** Small deterministic RNG so procedural tiles look the same every boot. */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

export function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

export function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}
