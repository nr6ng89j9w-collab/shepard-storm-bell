import { showOops } from '../core/guard';
import Phaser from 'phaser';
import { view } from '../core/display';
import { input } from '../core/input';
import { G, KIDS, ITEMS, xpForLevel, levelUp, KidId, flag } from '../core/state';
import { playMusic, sfx } from '../core/audio';
import { UI, Page, COL, safeRect } from '../ui/ui';
import { ENEMIES, GROUPS, ANCIENTS, Intent, EnemyDef } from '../data/enemies';
import { events } from '../core/events';
import { TILE_INDEX } from '../art/tiles';

interface BKid {
  id: string; name: string; color: string; sheet: string;
  hp: number; mhp: number; atk: number; def: number; lv: number;
  impact: number; impactTTL: number; heat: number; heatTTL: number;
  braced: boolean; clear: boolean; catching: boolean; down: boolean;
  kit: string[]; sprite: Phaser.GameObjects.Sprite; x: number; y: number;
}
interface BEnemy {
  def: EnemyDef; name: string; hp: number; mhp: number; guard: boolean; offBalance: boolean;
  windup: Intent | null; intent: Intent; step: number; alive: boolean;
  sprite: Phaser.GameObjects.Sprite; x: number; y: number;
}
interface Plan { kid: number; act: string; target: number; item?: string }

const ACT: Record<string, { name: string; desc: string; target: 'enemy' | 'ally' | 'down' | 'none' }> = {
  attack: { name: 'Attack', desc: 'A solid hit', target: 'enemy' },
  brace: { name: 'Brace', desc: 'Catch hits as Impact', target: 'none' },
  bash: { name: 'Bash', desc: 'Release Impact', target: 'enemy' },
  hook: { name: 'Hook', desc: 'Pull a foe off guard', target: 'enemy' },
  clear: { name: 'Pull Clear', desc: 'Yank a friend to safety', target: 'ally' },
  mend: { name: 'Mend', desc: 'Heal one friend', target: 'ally' },
  catch: { name: 'Catch Heat', desc: 'Store warmth', target: 'none' },
  hotmend: { name: 'Hot Mend', desc: 'Spend Heat: heal all', target: 'none' },
  item: { name: 'Item', desc: 'Use something', target: 'none' },
};

const hintSeen: Record<string, boolean> = {};

export class Battle extends Phaser.Scene {
  ui!: UI;
  layer!: Phaser.GameObjects.Layer;
  bg!: Phaser.GameObjects.Graphics;
  bgTiles: Phaser.GameObjects.TileSprite[] = [];
  kids: BKid[] = [];
  foes: BEnemy[] = [];
  plans: Plan[] = [];
  sel: number | null = null;
  pending: { act: string; item?: string } | null = null;
  phase: 'plan' | 'target' | 'items' | 'exec' | 'end' = 'plan';
  round = 0;
  log = '';
  hint = '';
  page?: Page;
  done!: (r: 'win' | 'lose' | 'run') => void;
  group = '';
  area = '';
  opts: { noRun?: boolean; music?: string; prologue?: boolean } = {};
  snapshot = '';
  furnace = false;
  ended = false;
  rain: { x: number; y: number }[] = [];
  rainG?: Phaser.GameObjects.Graphics;

  constructor() { super('battle'); }

  create(data: { group: string; opts: any; done: (r: 'win' | 'lose' | 'run') => void; area: string }) {
    this.done = data.done; this.group = data.group; this.opts = data.opts || {}; this.area = data.area;
    this.kids = []; this.foes = []; this.plans = []; this.sel = null; this.pending = null; this.phase = 'plan'; this.round = 0; this.ended = false; this.log = ''; this.hint = '';
    this.furnace = this.area === 'tower';
    this.layer = this.add.layer();
    this.ui = new UI(this);
    this.ui.ignoreWorld(this.layer);
    this.bg = this.add.graphics();
    this.layer.add(this.bg);
    this.snapshot = JSON.stringify(G.members);
    this.setupParty();
    this.setupFoes();
    input.setMode('none');
    playMusic(this.opts.music ?? (this.group === 'boss' ? 'boss' : this.opts.prologue ? 'prologue' : 'battle'));
    const onLayout = () => this.layoutAll();
    events.on('layout', onLayout);
    this.events.once('shutdown', () => events.off('layout', onLayout));
    this.layoutAll();
    this.cameras.main.fadeIn(250, 255, 255, 255);
    this.startRound();
    (window as any).__battle = this;
  }

  // ------------------------------------------------------------------ setup
  setupParty() {
    const ids = this.opts.prologue ? ['brannoc', 'edric'] : G.party;
    for (const id of ids) {
      let k: BKid;
      if (this.opts.prologue) {
        const a = ANCIENTS[id];
        k = { id, name: a.name, color: a.color, sheet: a.sheet, hp: a.hp, mhp: a.hp, atk: a.atk, def: a.def, lv: 5, kit: a.kit } as BKid;
      } else {
        const m = G.members[id];
        const kit = id === 'shepard' ? (flag('shield') ? ['attack', 'brace', 'bash'] : ['attack'])
          : id === 'andrew' ? (flag('spear') ? (m.lv >= 4 ? ['attack', 'hook', 'clear'] : ['attack', 'hook']) : ['attack'])
            : ['mend', 'catch', 'hotmend', 'attack'];
        const sheet = id === 'shepard' ? (flag('shield') ? 'ch_shepardV' : 'ch_shepard') : id === 'andrew' ? (flag('spear') ? 'ch_andrewS' : 'ch_andrew') : 'ch_' + id;
        k = { id, name: KIDS[id as KidId].name, color: KIDS[id as KidId].color, sheet, hp: m.hp, mhp: m.mhp, atk: m.atk, def: m.def, lv: m.lv, kit } as BKid;
        if (k.hp <= 0) k.hp = 1;
      }
      Object.assign(k, { impact: 0, impactTTL: 0, heat: 0, heatTTL: 0, braced: false, clear: false, catching: false, down: false, x: 0, y: 0 });
      if (id === 'bo' && flag('emberCharm')) { k.heat = 1; k.heatTTL = 3; }
      k.kit.push('item');
      k.sprite = this.add.sprite(0, 0, k.sheet, 6).setFlipX(true).setOrigin(0.5, 1);
      this.layer.add(k.sprite);
      this.kids.push(k);
    }
  }

  setupFoes() {
    const list = GROUPS[this.group] || ['frostnip'];
    const counts: Record<string, number> = {};
    list.forEach((key) => (counts[key] = (counts[key] || 0) + 1));
    const seen: Record<string, number> = {};
    for (const key of list) {
      const d = ENEMIES[key];
      seen[key] = (seen[key] || 0) + 1;
      const name = counts[key] > 1 ? `${d.name} ${String.fromCharCode(64 + seen[key])}` : d.name;
      const e: BEnemy = { def: d, name, hp: d.hp, mhp: d.hp, guard: !!d.startGuard, offBalance: false, windup: null, intent: { kind: 'idle', name: '', power: 0 }, step: 0, alive: true, sprite: this.add.sprite(0, 0, d.sprite, 0).setOrigin(0.5, 1), x: 0, y: 0 };
      this.layer.add(e.sprite);
      this.foes.push(e);
    }
  }

  // ------------------------------------------------------------------ layout
  W() { return view.devW / view.P; }
  H() { return view.devH / view.P; }
  bottomReserveCss() { return view.safe.bottom + 12 + this.cardH() + 12 + this.actH() + 10; }
  cardH() { return Math.round(view.fs * 4.6); }
  actH() { return Math.max(46, Math.round(view.fs * 2.7)); }
  topReserveCss() { return view.safe.top + view.fs * 2.6; }
  toCss(x: number, y: number) { return { x: (x * view.P) / view.dpr, y: (y * view.P) / view.dpr }; }

  layoutAll() {
    const cam = this.cameras.main;
    cam.setSize(view.devW, view.devH);
    cam.setZoom(view.P);
    cam.centerOn(this.W() / 2, this.H() / 2);
    this.ui.layout();
    const W = this.W(), H = this.H();
    const top = (this.topReserveCss() * view.dpr) / view.P;
    const bottom = H - (this.bottomReserveCss() * view.dpr) / view.P;
    const fieldH = Math.max(40, bottom - top);
    this.drawBackdrop(top, bottom);
    const alive = this.foes;
    if (view.landscape) {
      const base = top + fieldH * 0.82;
      const x0 = W * 0.1, x1 = W * 0.56;
      alive.forEach((e, i) => { e.x = alive.length === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * (i + 0.5)) / alive.length; e.y = base - (i % 2) * 6; });
      this.kids.forEach((k, i) => {
        const n = this.kids.length;
        k.x = W * 0.72 + i * 10;
        k.y = top + fieldH * (n === 1 ? 0.7 : 0.38 + (0.5 * i) / Math.max(1, n - 1));
      });
    } else {
      const base = top + fieldH * 0.5;
      alive.forEach((e, i) => { e.x = (W * (i + 1)) / (alive.length + 1); e.y = base - (i % 2) * 4; });
      this.kids.forEach((k, i) => { k.x = (W * (i + 1)) / (this.kids.length + 1); k.y = top + fieldH * 0.93; k.sprite.setFlipX(false); k.sprite.setFrame(3); });
    }
    if (view.landscape) this.kids.forEach((k) => { k.sprite.setFlipX(true); if (!k.down) k.sprite.setFrame(6); });
    for (const e of this.foes) e.sprite.setPosition(Math.round(e.x), Math.round(e.y)).setDepth(e.y);
    for (const k of this.kids) k.sprite.setPosition(Math.round(k.x), Math.round(k.y)).setDepth(k.y);
    this.renderUI();
  }

  drawBackdrop(top: number, bottom: number) {
    const g = this.bg;
    const W = this.W(), H = this.H();
    g.clear();
    for (const t of this.bgTiles) t.destroy();
    this.bgTiles = [];
    const pal: Record<string, [number, number, string]> = {
      prologue: [0x10121e, 0x2a2e40, 'pFloor'],
      courtyard: [0x8fa3c0, 0xd6e1ef, 'snow'],
      watchpost: [0x1e1c26, 0x3a3644, 'stoneFloor'],
      drowned: [0x0a1a28, 0x16303e, 'cobbleWet'],
      secret: [0x0a1a28, 0x16303e, 'cobbleWet'],
      tower: [0x1a1008, 0x3a2414, 'towerFloor'],
    };
    const [sky, mid, tile] = pal[this.area] || pal.courtyard;
    g.fillStyle(sky, 1); g.fillRect(0, 0, W, H);
    const horizon = top + (bottom - top) * (view.landscape ? 0.35 : 0.2);
    // distant silhouettes
    g.fillStyle(mid, 1);
    for (let x = 0; x < W; x += 24) { const h = 10 + ((x * 37) % 23); g.fillRect(x, horizon - h, 20, h); }
    if (this.area === 'tower') {
      g.fillStyle(0x3a3a40, 1); g.fillRect(W * 0.04, horizon - 30, 18, 30); g.fillRect(W * 0.9, horizon - 30, 18, 30);
      g.fillStyle(0xff9a2a, 1); g.fillRect(W * 0.04 + 4, horizon - 14, 10, 8); g.fillRect(W * 0.9 + 4, horizon - 14, 10, 8);
    }
    if (this.area === 'courtyard') { g.fillStyle(0x5a6070, 1); g.fillRect(W * 0.8, horizon - 60, 14, 60); g.fillStyle(0x1a1c28, 1); g.fillRect(W * 0.8 + 4, horizon - 50, 6, 6); }
    const ts = this.add.tileSprite(0, horizon, W, H - horizon, 'tiles', TILE_INDEX[tile]).setOrigin(0, 0).setDepth(-5);
    this.layer.add(ts);
    this.bgTiles.push(ts);
    const shade = this.add.rectangle(0, horizon, W, H - horizon, 0x000000, 0.25).setOrigin(0, 0).setDepth(-4);
    this.layer.add(shade);
    this.bgTiles.push(shade as any);
    if (this.opts.prologue && !this.rainG) { this.rainG = this.add.graphics().setDepth(5000); this.layer.add(this.rainG); }
  }

  update(t: number, dt: number) {
    try { this.tick(t, dt); } catch (e: any) { console.error(e); showOops('Battle: ' + (e?.message || e)); }
  }
  tick(_t: number, dt: number) {
    this.ui.update();
    if (this.rainG) {
      const g = this.rainG; g.clear(); const W = this.W(), H = this.H();
      while (this.rain.length < 60) this.rain.push({ x: Math.random() * W, y: Math.random() * H });
      g.lineStyle(1, 0x8aa0d0, 0.5);
      for (const p of this.rain) { p.y += dt * 0.25; p.x -= dt * 0.06; if (p.y > H) { p.y = 0; p.x = Math.random() * W * 1.2; } g.lineBetween(p.x, p.y, p.x - 2, p.y + 6); }
    }
    // idle bob
    const t = this.time.now;
    for (const e of this.foes) if (e.alive) e.sprite.setFrame(Math.floor(t / 450) % 2);
  }

  // ------------------------------------------------------------------ rounds
  livingKids() { return this.kids.map((k, i) => ({ k, i })).filter((o) => !o.k.down); }
  livingFoes() { return this.foes.map((e, i) => ({ e, i })).filter((o) => o.e.alive); }

  startRound() {
    this.round++;
    this.plans = [];
    this.sel = null;
    this.pending = null;
    for (const e of this.foes) {
      if (!e.alive) continue;
      let it: Intent;
      if (e.windup) { it = e.windup; e.windup = null; }
      else it = e.def.plan(this.round, { hp: e.hp, mhp: e.mhp, step: e.step });
      e.step++;
      it = { ...it };
      if (it.target !== undefined) {
        const alive = this.livingKids();
        if (it.target < 0 || !this.kids[it.target] || this.kids[it.target].down) it.target = alive[Math.floor(Math.random() * alive.length)].i;
      }
      if (it.next && it.next.target !== undefined) it.next = { ...it.next, target: it.next.target < 0 ? this.livingKids()[Math.floor(Math.random() * this.livingKids().length)].i : it.next.target };
      e.intent = it;
      e.sprite.setTexture(e.guard && e.def.guardSprite ? e.def.guardSprite : e.def.sprite);
      if (it.kind === 'windup') { sfx('windup'); this.tweens.add({ targets: e.sprite, y: e.y - 3, duration: 120, yoyo: true, repeat: 2 }); }
    }
    this.phase = 'plan';
    this.hint = this.pickHint();
    this.log = '';
    this.renderUI();
  }

  pickHint(): string {
    const has = (a: string) => this.kids.some((k) => !k.down && k.kit.includes(a));
    const show = (key: string, text: string) => { if (hintSeen[key] && key !== 'pro2') return ''; hintSeen[key] = true; return text; };
    if (this.opts.prologue) {
      const b = this.kids[0];
      if (b.impact > 0) return show('pro2', 'Brannoc is holding Impact! Tap Brannoc and choose Bash to put that force back into the drake.');
      if (this.foes[0].intent.kind === 'windup' || this.foes[0].intent.big) return show('pro1', 'The drake is winding up to strike Edric. Tap Brannoc and choose Brace: he steps in front and catches the blow as Impact.');
      return '';
    }
    if (this.round === 1 && !hintSeen.basics) return show('basics', 'Tap a kid, then choose their move. The order you choose is the order they act. Then tap GO.');
    const foes = this.livingFoes().map((o) => o.e);
    if (foes.some((e) => e.guard)) {
      if (has('hook')) return show('hookFirst', "That shell is shut tight. Choose Andrew's Hook FIRST to pull it open, then attack.");
      if (has('brace')) return show('braceShell', "Shut shells shrug off hits. Brace to catch the crab's pinch as Impact, then Bash the shell open next round.");
    }
    if (foes.some((e) => e.intent.kind === 'heatThief') && has('catch')) return show('thief', 'A Heat Thief is coming! If Bo uses Catch Heat this round, Bo snatches that heat instead of anyone getting hurt.');
    if (foes.some((e) => e.intent.kind === 'windup')) {
      if (has('hook') && foes.some((e) => e.intent.kind === 'windup' && e.def.small)) return show('hookWind', "Something is winding up! Andrew's Hook can pull a small foe off balance and cancel it.");
      if (has('bash')) return show('bashWind', 'A big wind-up! A Bash with 2 or more Impact can stagger it. Or Brace and get ready to heal.');
    }
    if (this.group === 'boss' && this.round === 1) return show('boss', "Watch Clangmaw's plan each round. Brace for its CRUSH, then Bash with the Impact. The furnaces here give Bo extra Heat.");
    return '';
  }

  // ------------------------------------------------------------------ UI
  renderUI() {
    if (!this.ui) return;
    this.page?.close();
    const p = this.ui.push();
    this.page = p;
    const r = safeRect(8);
    const fs = view.fs;
    const small = Math.round(fs * 0.78);
    // enemy plans
    for (const e of this.foes) {
      if (!e.alive) continue;
      const c = this.toCss(e.x, e.y - e.sprite.height);
      const label = this.intentLabel(e);
      const w = Math.min(fs * 12, Math.max(fs * 5, label.length * small * 0.55 + 30));
      const x = Math.max(r.x, Math.min(r.x + r.w - w, c.x - w / 2));
      const y = Math.max(r.y + (this.hint || this.log ? fs * 2.4 : 0), c.y - fs * 2.6);
      p.panel(x, y, w, fs * 2.1, 0.85, e.intent.big || e.intent.kind === 'windup' ? 0x4a1a22 : 0x141a33);
      p.text(x + w / 2, y + fs * 0.35, label, { size: small, align: 'center', color: e.intent.big || e.intent.kind === 'windup' ? '#ffb0a0' : COL.ink });
      // hp bar
      const hc = this.toCss(e.x, e.y);
      const bw = Math.max(40, (e.sprite.width * view.P) / view.dpr * 0.8);
      p.rect(hc.x - bw / 2, hc.y + 4, bw, 6, 0x000000, 0.6);
      p.rect(hc.x - bw / 2 + 1, hc.y + 5, (bw - 2) * (e.hp / e.mhp), 4, e.guard ? 0x8fb0ff : 0xff6a6a, 1);
      p.text(hc.x, hc.y + 12, e.name + (e.guard ? ' · SHELL SHUT' : ''), { size: Math.round(fs * 0.68), align: 'center', color: e.guard ? '#a8c0ff' : COL.dim, stroke: true });
    }
    // hint / log banner
    const banner = this.log || this.hint;
    if (banner) {
      const w = Math.min(r.w, fs * 34);
      p.panel(view.cssW / 2 - w / 2, r.y, w, fs * 2.2 + (banner.length > 60 ? fs * 1.1 : 0), 0.92, this.log ? 0x141a33 : 0x2a3a1a);
      p.text(view.cssW / 2, r.y + fs * 0.45, banner, { size: Math.round(fs * 0.82), align: 'center', wrap: w - 24, color: this.log ? COL.ink : '#e8ffd0' });
    }
    this.drawCards(p);
    if (this.phase === 'plan') this.drawPlanControls(p);
    if (this.phase === 'target') this.drawTargets(p);
    if (this.phase === 'items') this.drawItems(p);
    p.onBack = () => this.back();
  }

  intentLabel(e: BEnemy) {
    const it = e.intent;
    const who = it.target !== undefined && this.kids[it.target] ? this.kids[it.target].name : '';
    switch (it.kind) {
      case 'attack': return `${it.name} → ${who}`;
      case 'heatThief': return `${it.name} → ${who}`;
      case 'all': return `${it.name} → everyone`;
      case 'guard': return `${it.name} (shut shell)`;
      case 'windup': return `${it.name}... ${it.next?.name ?? ''} next!`;
      default: return '...';
    }
  }

  cardRect(i: number) {
    const r = safeRect(8);
    const n = this.kids.length;
    const goW = view.landscape ? Math.max(90, view.fs * 5.5) : 0;
    const gap = 8;
    const w = Math.min(view.fs * 15, (r.w - goW - gap * n) / n);
    const total = w * n + gap * (n - 1) + (goW ? goW + gap : 0);
    const x0 = view.cssW / 2 - total / 2;
    return { x: x0 + i * (w + gap), y: r.y + r.h - this.cardH(), w, h: this.cardH(), goX: x0 + n * (w + gap), goW };
  }

  drawCards(p: Page) {
    const fs = view.fs;
    this.kids.forEach((k, i) => {
      const c = this.cardRect(i);
      const plan = this.plans.findIndex((pl) => pl.kid === i);
      const selected = this.sel === i;
      const b = p.button(c.x, c.y, c.w, c.h, '', () => this.tapCard(i), { fill: selected ? 0x3a4a8a : k.down ? 0x2a1a1a : 0x1c2448, edge: selected ? 0xffd76a : 0xc8d0f0, enabled: this.phase === 'plan' || this.phase === 'target' });
      void b;
      p.text(c.x + 10, c.y + 6, k.name, { size: Math.round(fs * 0.9), color: k.color });
      if (plan >= 0) {
        p.panel(c.x + c.w - fs * 1.9, c.y - fs * 0.6, fs * 1.8, fs * 1.8, 1, 0x6a4a10);
        p.text(c.x + c.w - fs, c.y - fs * 0.35, String(plan + 1), { size: fs, align: 'center', color: COL.gold });
      }
      const bw = c.w - 20;
      p.rect(c.x + 10, c.y + fs * 1.45, bw, 7, 0x000000, 0.7);
      p.rect(c.x + 11, c.y + fs * 1.45 + 1, Math.max(0, (bw - 2) * (k.hp / k.mhp)), 5, k.hp / k.mhp < 0.3 ? 0xff6a6a : 0x6ad87a, 1);
      p.text(c.x + 10, c.y + fs * 1.45 + 10, k.down ? 'Worn out' : `HP ${k.hp}/${k.mhp}`, { size: Math.round(fs * 0.72), color: k.down ? COL.red : COL.ink });
      const charges: string[] = [];
      if (k.kit.includes('brace') || k.impact) charges.push(`Impact ${'●'.repeat(k.impact)}${'○'.repeat(Math.max(0, 3 - k.impact))}${k.impact ? (k.impactTTL <= 1 ? ' fades soon' : '') : ''}`);
      if (k.kit.includes('catch')) charges.push(`Heat ${'●'.repeat(k.heat)}${'○'.repeat(Math.max(0, 3 - k.heat))}${k.heat ? ` ${k.heatTTL}r` : ''}`);
      const act = plan >= 0 ? this.planLabel(this.plans[plan]) : '';
      p.text(c.x + 10, c.y + fs * 2.75, (charges.join('  ') + (act ? (charges.length ? '\n' : '') + '▶ ' + act : '')) || (this.phase === 'plan' && !k.down ? 'Tap to choose' : ''), { size: Math.round(fs * 0.66), color: act ? COL.gold : '#ffcf8a', wrap: c.w - 16 });
    });
  }

  planLabel(pl: Plan) {
    const a = ACT[pl.act];
    const t = a.target === 'enemy' ? this.foes[pl.target]?.name : a.target === 'ally' || a.target === 'down' ? this.kids[pl.target]?.name : '';
    const n = pl.act === 'item' && pl.item ? ITEMS[pl.item].name : a.name;
    return t ? `${n} → ${t}` : n;
  }

  actionRow(p: Page, n: number) {
    const r = safeRect(8);
    const y = r.y + r.h - this.cardH() - 12 - this.actH();
    const w = Math.min(r.w, view.fs * 40);
    const x0 = view.cssW / 2 - w / 2;
    const bw = (w - (n - 1) * 8) / n;
    return { y, x: (i: number) => x0 + i * (bw + 8), w: bw };
  }

  drawPlanControls(p: Page) {
    const fs = view.fs;
    if (this.sel === null) {
      const living = this.livingKids().length;
      const ready = this.plans.length >= living;
      const row = this.actionRow(p, view.landscape ? 1 : 2);
      if (view.landscape) {
        const c = this.cardRect(0);
        p.button(c.goX, c.y, c.goW, c.h, ready ? 'GO!' : 'GO', () => this.go(), { size: Math.round(fs * 1.2), fill: ready ? 0x2a6a3a : 0x26325e, enabled: this.plans.length > 0 });
        const tip = ready ? 'Everyone is ready. Tap GO!' : `Choose moves: ${this.plans.length} of ${living} ready`;
        p.text(view.cssW / 2, row.y + this.actH() / 2 - fs * 0.55, tip, { size: Math.round(fs * 0.85), align: 'center', color: ready ? COL.green : COL.dim, stroke: true });
        if (!this.opts.noRun) p.button(safeRect(8).x, row.y, fs * 5, this.actH(), 'Run', () => this.run(), { size: Math.round(fs * 0.85) });
        if (this.plans.length) p.button(safeRect(8).x + safeRect(8).w - fs * 5.5, row.y, fs * 5.5, this.actH(), 'Undo', () => { this.plans.pop(); sfx('cancel'); this.renderUI(); }, { size: Math.round(fs * 0.85) });
      } else {
        const btns: [string, () => void, boolean][] = [[ready ? 'GO!' : `GO (${this.plans.length}/${living})`, () => this.go(), this.plans.length > 0]];
        if (this.plans.length) btns.push(['Undo', () => { this.plans.pop(); sfx('cancel'); this.renderUI(); }, true]);
        else if (!this.opts.noRun) btns.push(['Run', () => this.run(), true]);
        const rr = this.actionRow(p, btns.length);
        btns.forEach(([l, f, en], i) => p.button(rr.x(i), rr.y, rr.w, this.actH(), l, f, { enabled: en, fill: i === 0 && ready ? 0x2a6a3a : 0x26325e }));
      }
      return;
    }
    const k = this.kids[this.sel];
    const acts = k.kit;
    const row = this.actionRow(p, acts.length + 1);
    acts.forEach((a, i) => {
      const { ok, why } = this.canUse(k, a);
      p.button(row.x(i), row.y, row.w, this.actH(), ACT[a].name, () => this.chooseAct(a), { enabled: ok, sub: ok ? ACT[a].desc : why, size: Math.round(fs * 0.85) });
    });
    p.button(row.x(acts.length), row.y, row.w, this.actH(), 'Back', () => this.back(), { size: Math.round(fs * 0.85) });
    p.showFocus = true;
    p.redraw();
  }

  canUse(k: BKid, a: string): { ok: boolean; why: string } {
    if (a === 'bash' && k.impact <= 0) return { ok: false, why: 'Needs Impact' };
    if (a === 'hotmend' && k.heat <= 0) return { ok: false, why: 'Needs Heat' };
    if (a === 'item' && !Object.keys(G.items).some((i) => G.items[i] > 0 && this.itemUsable(i))) return { ok: false, why: 'No items' };
    if (a === 'item' && this.opts.prologue) return { ok: false, why: 'None' };
    return { ok: true, why: '' };
  }
  itemUsable(i: string) { return ITEMS[i]?.target !== 'down' || this.kids.some((k) => k.down); }

  drawTargets(p: Page) {
    const fs = view.fs;
    const a = ACT[this.pending!.act];
    const kind = this.pending!.item ? ITEMS[this.pending!.item].target : a.target;
    if (kind === 'enemy') {
      this.livingFoes().forEach(({ e, i }) => {
        const c = this.toCss(e.x, e.y);
        const w = Math.max(84, (e.sprite.width * view.P) / view.dpr + 16), h = Math.max(70, (e.sprite.height * view.P) / view.dpr + 16);
        p.button(c.x - w / 2, c.y - h + 8, w, h, '', () => this.chooseTarget(i), { fill: 0xffd76a, edge: 0xffd76a });
        p.text(c.x, c.y - h - fs * 0.2, '▼ ' + e.name, { size: Math.round(fs * 0.8), align: 'center', color: COL.gold, stroke: true });
      });
      // the boxes are see-through-ish
      p.btns.forEach((b) => b.g.setAlpha(0.35));
    }
    const row = this.actionRow(p, 1);
    const tip = kind === 'enemy' ? 'Tap a monster' : kind === 'down' ? 'Tap a worn-out friend' : 'Tap a friend';
    p.text(view.cssW / 2, row.y - fs * 1.4, `${a.name}: ${tip}`, { size: Math.round(fs * 0.9), align: 'center', color: COL.gold, stroke: true });
    p.button(row.x(0) + row.w / 2 - fs * 4, row.y, fs * 8, this.actH(), 'Cancel', () => this.back());
    p.showFocus = true;
    p.redraw();
  }

  drawItems(p: Page) {
    const keys = Object.keys(G.items).filter((k) => G.items[k] > 0 && this.itemUsable(k));
    const row = this.actionRow(p, keys.length + 1);
    keys.forEach((k, i) => p.button(row.x(i), row.y, row.w, this.actH(), `${ITEMS[k].name} ×${G.items[k] - this.plans.filter((pl) => pl.item === k).length}`, () => {
      if (G.items[k] - this.plans.filter((pl) => pl.item === k).length <= 0) { sfx('cancel'); return; }
      this.pending = { act: 'item', item: k };
      if (ITEMS[k].target === 'all') this.commit(0); else { this.phase = 'target'; this.renderUI(); }
    }, { size: Math.round(view.fs * 0.8) }));
    p.button(row.x(keys.length), row.y, row.w, this.actH(), 'Back', () => this.back(), { size: Math.round(view.fs * 0.8) });
    p.showFocus = true;
    p.redraw();
  }

  // ------------------------------------------------------------------ choices
  tapCard(i: number) {
    if (this.phase === 'target') {
      const a = this.pending!;
      const kind = a.item ? ITEMS[a.item].target : ACT[a.act].target;
      if (kind === 'ally' || kind === 'one') { if (this.kids[i].down) { sfx('cancel'); return; } this.chooseTarget(i); }
      else if (kind === 'down') { if (!this.kids[i].down) { sfx('cancel'); return; } this.chooseTarget(i); }
      return;
    }
    if (this.phase !== 'plan') return;
    const k = this.kids[i];
    if (k.down) { sfx('cancel'); return; }
    // re-choosing a kid removes their old plan (and later order numbers shift)
    const idx = this.plans.findIndex((pl) => pl.kid === i);
    if (idx >= 0) this.plans.splice(idx, 1);
    this.sel = i;
    sfx('blip');
    this.renderUI();
  }

  chooseAct(a: string) {
    const k = this.kids[this.sel!];
    if (!this.canUse(k, a).ok) { sfx('cancel'); return; }
    sfx('confirm');
    if (a === 'item') { this.pending = { act: 'item' }; this.phase = 'items'; this.renderUI(); return; }
    this.pending = { act: a };
    if (ACT[a].target === 'none') { this.commit(0); return; }
    if (ACT[a].target === 'enemy' && this.livingFoes().length === 1) { this.commit(this.livingFoes()[0].i); return; }
    this.phase = 'target';
    this.renderUI();
  }

  chooseTarget(i: number) { sfx('confirm'); this.commit(i); }

  commit(target: number) {
    if (this.sel === null || !this.pending) return;
    this.plans.push({ kid: this.sel, act: this.pending.act, target, item: this.pending.item });
    this.sel = null; this.pending = null; this.phase = 'plan';
    // auto-select the next kid who still needs a move
    const next = this.livingKids().find((o) => !this.plans.some((pl) => pl.kid === o.i));
    if (next && this.plans.length === 1 && this.round <= 2) this.sel = null;
    this.renderUI();
  }

  back() {
    if (this.phase === 'target' || this.phase === 'items') { this.phase = 'plan'; this.pending = null; this.renderUI(); return; }
    if (this.phase === 'plan' && this.sel !== null) { this.sel = null; this.renderUI(); }
  }

  // ------------------------------------------------------------------ execution
  wait(ms: number) { return new Promise<void>((r) => this.time.delayedCall(ms, r)); }
  async say(text: string, ms = 1000) { this.log = text; this.renderUI(); await this.wait(ms); }

  pop(x: number, y: number, text: string, color: string) {
    const p = this.page;
    if (!p) return;
    const c = this.toCss(x, y);
    const t = p.text(c.x, c.y - 20, text, { size: Math.round(view.fs * 1.2), align: 'center', color, stroke: true });
    this.tweens.add({ targets: t, y: c.y - 60, alpha: 0, duration: 900, onComplete: () => t.destroy() });
  }

  async lunge(s: Phaser.GameObjects.Sprite, dx: number) {
    await new Promise<void>((r) => this.tweens.add({ targets: s, x: s.x + dx, duration: 90, yoyo: true, onComplete: () => r() }));
  }
  flashHit(s: Phaser.GameObjects.Sprite) {
    s.setTintFill(0xffffff);
    this.time.delayedCall(90, () => s.clearTint());
    this.tweens.add({ targets: s, x: s.x + 2, duration: 40, yoyo: true, repeat: 2 });
  }

  dmg(atk: number, def: number, power: number) {
    return Math.max(1, Math.round(atk * power * (0.9 + Math.random() * 0.2) - def * 0.6));
  }

  async go() {
    if (this.phase !== 'plan' || !this.plans.length) return;
    const living = this.livingKids();
    // anyone left without a plan just attacks the first foe
    for (const { k, i } of living) if (!this.plans.some((p) => p.kid === i)) this.plans.push({ kid: i, act: k.kit.includes('mend') ? 'mend' : 'attack', target: k.kit.includes('mend') ? this.mostHurt() : this.livingFoes()[0].i });
    this.phase = 'exec';
    this.hint = '';
    sfx('confirm');
    for (const k of this.kids) { k.braced = false; k.clear = false; k.catching = false; }
    for (const pl of this.plans) {
      if (this.ended) return;
      const k = this.kids[pl.kid];
      if (k.down) continue;
      await this.doKid(k, pl);
      if (await this.checkEnd()) return;
    }
    await this.enemyPhase();
    if (await this.checkEnd()) return;
    // charges fade: "hold it briefly"
    for (const k of this.kids) {
      if (k.impact > 0) { k.impactTTL--; if (k.impactTTL <= 0) { k.impact = 0; await this.say(`${k.name}'s stored Impact fades away.`, 800); } }
      if (k.heat > 0) { k.heatTTL--; if (k.heatTTL <= 0) { k.heat = 0; await this.say(`Bo's stored Heat fades away.`, 800); } }
    }
    for (const e of this.foes) e.offBalance = false;
    this.startRound();
  }

  mostHurt() { return this.livingKids().sort((a, b) => a.k.hp / a.k.mhp - b.k.hp / b.k.mhp)[0].i; }

  retarget(i: number) {
    if (this.foes[i]?.alive) return i;
    const f = this.livingFoes()[0];
    return f ? f.i : -1;
  }

  async doKid(k: BKid, pl: Plan) {
    const kx = view.landscape ? -10 : 0;
    switch (pl.act) {
      case 'attack': case 'bash': {
        const ti = this.retarget(pl.target);
        if (ti < 0) return;
        const e = this.foes[ti];
        let power = 1;
        let note = '';
        const label = pl.act === 'bash' ? 'Bash' : k.id === 'shepard' && !flag('shield') && !this.opts.prologue ? 'throws the dodgeball' : k.id === 'andrew' && !flag('spear') && !this.opts.prologue ? 'swings the hockey stick' : k.id === 'bo' ? 'bonks' : 'attacks';
        if (pl.act === 'bash') {
          if (k.impact <= 0) { await this.say(`${k.name} has no Impact stored, so the Bash has nothing behind it. (Brace first!)`, 1300); return; }
          power = 1 + 0.8 * k.impact;
          if (e.guard) { e.guard = false; note = ' The shell bursts open!'; }
          if (k.impact >= 2 && e.intent.kind === 'windup') { e.windup = null; e.intent = { kind: 'idle', name: 'Staggered', power: 0 }; note += ` ${e.name} staggers! Its wind-up is broken.`; }
          k.impact = 0; k.impactTTL = 0;
        } else if (k.id === 'bo') power = 0.6;
        if (e.guard) { power *= 0.25; note += ' It glances off the shell!' + (this.kids.some((kk) => kk.kit.includes('hook')) ? ' (Hook it open first.)' : ' (Try Brace, then Bash.)'); }
        if (e.offBalance) { power *= 1.5; note += ' It was off balance: big hit!'; e.offBalance = false; }
        sfx(pl.act === 'bash' ? 'bighit' : 'hit');
        await this.lunge(k.sprite, kx || 0);
        const d = this.dmg(k.atk, e.def.def, power);
        e.hp = Math.max(0, e.hp - d);
        this.flashHit(e.sprite);
        if (pl.act === 'bash') this.cameras.main.shake(200, 0.01);
        this.pop(e.x, e.y - e.sprite.height / 2, String(d), pl.act === 'bash' ? '#ffd76a' : '#ffffff');
        await this.say(`${k.name} ${pl.act === 'bash' ? 'BASHES' : label}! ${d} damage.${note}`, note ? 1500 : 900);
        if (e.hp <= 0) await this.defeat(e);
        else e.sprite.setTexture(e.guard && e.def.guardSprite ? e.def.guardSprite : e.def.sprite);
        return;
      }
      case 'brace':
        k.braced = true;
        sfx('brace');
        this.tweens.add({ targets: k.sprite, scaleX: 1.15, duration: 120, yoyo: true });
        await this.say(`${k.name} plants the shield and braces. Hits aimed at friends will land on the shield instead.`, 1100);
        return;
      case 'hook': {
        const ti = this.retarget(pl.target);
        if (ti < 0) return;
        const e = this.foes[ti];
        sfx('hook');
        await this.lunge(k.sprite, kx * 2);
        let note = '';
        if (e.guard) { e.guard = false; note = ' Its shell pops open!'; }
        e.offBalance = true;
        if (e.intent.kind === 'windup') {
          if (e.def.small) { e.windup = null; e.intent = { kind: 'idle', name: 'Tangled', power: 0 }; note += ` Its wind-up is cancelled!`; }
          else note += ' It is too big to pull over, but its guard is down.';
        }
        const d = this.dmg(k.atk, e.def.def, 0.5);
        e.hp = Math.max(0, e.hp - d);
        this.flashHit(e.sprite);
        e.sprite.setTexture(e.def.sprite);
        this.pop(e.x, e.y - e.sprite.height / 2, String(d), '#8fd3ff');
        await this.say(`Andrew hooks ${e.name} and YANKS!${note} The next hit will land extra hard.`, 1500);
        if (e.hp <= 0) await this.defeat(e);
        return;
      }
      case 'clear': {
        const t = this.kids[pl.target];
        t.clear = true;
        sfx('hook');
        await this.say(`Andrew keeps his hook ready to yank ${t.name} out of harm's way.`, 1000);
        return;
      }
      case 'mend': {
        const t = this.kids[pl.target];
        if (t.down) { await this.say(`${t.name} is too worn out for Mend. (Sea Salts can wake them.)`, 1100); return; }
        const h = 9 + k.lv * 2;
        t.hp = Math.min(t.mhp, t.hp + h);
        sfx('heal');
        this.pop(t.x, t.y - 20, '+' + h, '#8af0a8');
        await this.say(`Bo mends ${t.name}. +${h} HP.`, 900);
        return;
      }
      case 'catch': {
        const thief = this.foes.some((e) => e.alive && e.intent.kind === 'heatThief');
        k.catching = true;
        const g = this.furnace ? 2 : 1;
        k.heat = Math.min(3, k.heat + g); k.heatTTL = 3;
        sfx('heat');
        await this.say(thief ? `Bo spreads both hands, ready to snatch back any stolen heat! Heat +${g}.` : `Bo catches the warmth${this.furnace ? ' pouring off the furnaces' : ' in the air'}. Heat +${g}.`, 1100);
        return;
      }
      case 'hotmend': {
        const h = 6 + 7 * k.heat;
        for (const t of this.kids) if (!t.down) { t.hp = Math.min(t.mhp, t.hp + h); this.pop(t.x, t.y - 20, '+' + h, '#ffcf6a'); }
        k.heat = 0; k.heatTTL = 0;
        sfx('heal'); sfx('heat');
        await this.say(`Bo pours out the stored heat. Everyone warms up! +${h} HP each.`, 1100);
        return;
      }
      case 'item': {
        const it = pl.item!;
        if ((G.items[it] || 0) <= 0) return;
        G.items[it]--;
        sfx('heal');
        if (it === 'cocoa') { for (const t of this.kids) if (!t.down) { t.hp = Math.min(t.mhp, t.hp + 15); this.pop(t.x, t.y - 20, '+15', '#8af0a8'); } await this.say(`${k.name} passes around Hot Cocoa. +15 HP each.`, 1000); }
        else if (it === 'salts') { const t = this.kids[pl.target]; if (t.down) { t.down = false; t.hp = Math.ceil(t.mhp / 2); t.sprite.setAngle(0).setAlpha(1); await this.say(`${t.name} sniffs the Sea Salts and sits bolt upright!`, 1100); } }
        else { const t = this.kids[pl.target]; if (!t.down) { t.hp = Math.min(t.mhp, t.hp + 25); this.pop(t.x, t.y - 20, '+25', '#8af0a8'); await this.say(`${t.name} eats a Kelp Bun. +25 HP.`, 1000); } }
        return;
      }
    }
  }

  async defeat(e: BEnemy) {
    e.alive = false;
    sfx('bighit');
    await new Promise<void>((r) => this.tweens.add({ targets: e.sprite, alpha: 0, y: e.sprite.y + 6, duration: 400, onComplete: () => r() }));
    await this.say(`${e.name} is beaten!`, 600);
  }

  async enemyPhase() {
    for (const e of this.foes) {
      if (!e.alive || this.ended) continue;
      const it = e.intent;
      if (this.livingKids().length === 0) return;
      if (it.kind === 'idle') { await this.say(`${e.name} is ${it.name.toLowerCase()} and can't act!`, 900); continue; }
      if (it.kind === 'guard') { e.guard = true; e.sprite.setTexture(e.def.guardSprite ?? e.def.sprite); sfx('clang'); await this.say(`${e.name} pulls into its shell. Hits will glance off now.`, 1100); continue; }
      if (it.kind === 'windup') { e.windup = it.next ?? null; sfx('windup'); this.tweens.add({ targets: e.sprite, scale: 1.08, duration: 200, yoyo: true }); await this.say(`${e.name} is ${it.name.toLowerCase()}! Next turn: ${it.next?.name}${it.next?.kind === 'all' ? ' on everyone' : ''}.`, 1300); continue; }
      const dir = view.landscape ? 10 : 0;
      await this.lunge(e.sprite, dir);
      if (it.kind === 'all') {
        sfx(it.big ? 'bighit' : 'hit');
        if (it.big) this.cameras.main.shake(300, 0.012);
        const hits: string[] = [];
        for (const k of this.kids) {
          if (k.down) continue;
          let d = this.dmg(e.def.atk + (e.hp < e.mhp / 2 && !e.def.small ? 2 : 0), k.def, it.power);
          if (k.braced) { d = Math.ceil(d / 2); k.impact = Math.min(3, k.impact + 1); k.impactTTL = 2; hits.push(`${k.name} catches part of it (Impact +1)`); }
          this.hurt(k, d);
        }
        await this.say(`${e.name} uses ${it.name}!${hits.length ? ' ' + hits.join('. ') + '.' : ''}`, 1300);
      } else {
        let t = this.kids[it.target ?? 0];
        if (!t || t.down) t = this.livingKids()[0].k;
        if (it.kind === 'heatThief') {
          const bo = this.kids.find((k) => k.id === 'bo' && k.catching && !k.down);
          if (bo) { bo.heat = Math.min(3, bo.heat + 2); bo.heatTTL = 3; sfx('heat'); this.pop(bo.x, bo.y - 20, 'Heat +2', '#ffb040'); await this.say(`${e.name} reaches for ${t.name}'s warmth, but Bo snatches it out of the air! Heat +2, no harm done.`, 1500); continue; }
        }
        if (t.clear) { sfx('hook'); await this.say(`Andrew hooks ${t.name} out of the way! ${it.name} misses.`, 1200); continue; }
        const shield = this.kids.find((k) => k.braced && !k.down);
        let note = '';
        let target = t;
        let d = this.dmg(e.def.atk + (e.hp < e.mhp / 2 && !e.def.small ? 2 : 0), t.def, it.power);
        if (shield) {
          target = shield;
          d = Math.ceil(this.dmg(e.def.atk, shield.def, it.power) / 2);
          const gain = it.big ? 2 : 1;
          shield.impact = Math.min(3, shield.impact + gain); shield.impactTTL = 2;
          note = shield === t ? ` ${shield.name} catches it on the shield! Impact +${gain}.` : ` ${shield.name} jumps in front of ${t.name} and catches it! Impact +${gain}.`;
          sfx('clang');
          this.pop(shield.x, shield.y - 30, `Impact +${gain}`, '#ffcf6a');
        } else sfx(it.big ? 'bighit' : 'hit');
        if (it.big && !shield) this.cameras.main.shake(250, 0.01);
        this.hurt(target, d);
        await this.say(`${e.name} uses ${it.name} on ${t.name}! ${d} damage.${note}`, note ? 1500 : 1000);
      }
      if (e.def.reguard && e.alive) { e.guard = true; e.sprite.setTexture(e.def.guardSprite ?? e.def.sprite); }
    }
  }

  hurt(k: BKid, d: number) {
    k.hp = Math.max(0, k.hp - d);
    this.flashHit(k.sprite);
    this.pop(k.x, k.y - 20, String(d), '#ff8a8a');
    if (k.hp <= 0) { k.down = true; k.impact = 0; k.heat = 0; k.sprite.setAngle(view.landscape ? -90 : 90).setAlpha(0.6); }
  }

  // ------------------------------------------------------------------ ending
  async checkEnd(): Promise<boolean> {
    if (this.ended) return true;
    if (this.opts.prologue) {
      const d = this.foes[0];
      if (d.hp <= d.mhp * 0.55 || this.round >= 5) {
        this.ended = true;
        await this.say('The drake shrieks and tears away into the storm, circling the top of the tower.', 1800);
        this.finish('win');
        return true;
      }
    }
    if (this.livingFoes().length === 0) { this.ended = true; await this.victory(); return true; }
    if (this.livingKids().length === 0) { this.ended = true; await this.wipe(); return true; }
    return false;
  }

  syncBack() {
    if (this.opts.prologue) return;
    for (const k of this.kids) { const m = G.members[k.id]; if (m) m.hp = Math.max(1, k.hp); }
  }

  async victory() {
    playMusic('victory');
    let xp = 0, shells = 0;
    for (const e of this.foes) { xp += e.def.xp; shells += e.def.shells; }
    G.shells += shells;
    this.syncBack();
    const lines = [`Victory! +${xp} xp, +${shells} shells.`];
    for (const k of this.kids) {
      const m = G.members[k.id];
      if (!m) continue;
      if (k.down) m.hp = 1;
      m.xp += xp;
      while (m.xp >= xpForLevel(m.lv)) {
        levelUp(m);
        lines.push(`${KIDS[m.id].name} reached level ${m.lv}!` + (m.id === 'andrew' && m.lv === 4 && flag('spear') ? ' Andrew learned Pull Clear!' : ''));
      }
    }
    if (lines.length > 1) sfx('levelup');
    this.phase = 'end';
    await this.endCard(lines.join('\n'), [['Continue', () => this.finish('win')]]);
  }

  async wipe() {
    this.phase = 'end';
    await this.endCard('Everyone is worn out...\nNo progress is lost: try the fight again, or go back to your last save.', [
      ['Try again', () => this.retry()],
      ['Last save', () => this.finish('lose')],
    ]);
  }

  retry() {
    G.members = JSON.parse(this.snapshot);
    for (const id of Object.keys(G.members)) G.members[id].hp = G.members[id].mhp;
    this.page?.close();
    this.scene.restart({ group: this.group, opts: this.opts, done: this.done, area: this.area });
  }

  async run() {
    if (this.opts.noRun || this.phase !== 'plan') return;
    this.phase = 'exec';
    sfx('cancel');
    await this.say('The kids back away and run for it!', 900);
    this.syncBack();
    this.finish('run');
  }

  endCard(text: string, btns: [string, () => void][]) {
    this.page?.close();
    const p = this.ui.push();
    this.page = p;
    const r = safeRect(12);
    const w = Math.min(r.w, view.fs * 26);
    const lines = text.split('\n').length;
    const bh = Math.max(46, view.fs * 2.5);
    const h = view.fs * 1.5 * lines + bh + 50;
    const x = view.cssW / 2 - w / 2, y = r.y + r.h / 2 - h / 2;
    p.panel(x, y, w, h, 0.96);
    p.text(view.cssW / 2, y + 16, text, { align: 'center', wrap: w - 30 });
    const bw = (w - 30 - (btns.length - 1) * 10) / btns.length;
    btns.forEach(([l, f], i) => p.button(x + 15 + i * (bw + 10), y + h - bh - 14, bw, bh, l, () => { p.close(); f(); }));
    p.showFocus = true;
    p.redraw();
    return Promise.resolve();
  }

  finish(r: 'win' | 'lose' | 'run') {
    if ((this as any)._fin) return;
    (this as any)._fin = true;
    if (r === 'win' && this.opts.prologue) { /* nothing persists */ }
    const done = this.done;
    this.cameras.main.fadeOut(250);
    this.time.delayedCall(260, () => { this.scene.stop(); done(r); });
  }

  init() { (this as any)._fin = false; }
}
