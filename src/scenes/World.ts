import Phaser from 'phaser';
import { view, worldView } from '../core/display';
import { input, Dir } from '../core/input';
import { G, setFlag, flag, KidId, newMember, ITEMS } from '../core/state';
import { playMusic, sfx } from '../core/audio';
import { writeSave, loadSave } from '../core/save';
import { TILE_INDEX, TILES } from '../art/tiles';
import { animateTiles } from '../art/atlas';
import { UI, Page, COL, safeRect } from '../ui/ui';
import { Dialog } from '../ui/dialog';
import { openMenu } from '../ui/menu';
import { showOops, setStuck } from '../core/guard';
import { MAPS } from '../data/maps';
import { MapDef, Obj, Facing } from '../data/mapkit';
import { SPEAKERS, kidSheet } from '../data/speakers';
import { events } from '../core/events';

const STEP_MS = 150;
const DV: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export class Actor {
  sprite: Phaser.GameObjects.Sprite;
  tx: number; ty: number;
  px: number; py: number;
  fromX = 0; fromY = 0; t = 1;
  facing: Facing = 'down';
  moving = false;
  stepPhase = 0;
  isChar: boolean;
  wanderT = 0;
  stunned = 0;
  hidden = false;
  animT = 0;
  constructor(public w: World, public id: string, key: string, x: number, y: number, public def?: Obj) {
    this.tx = x; this.ty = y; this.px = x * 16; this.py = y * 16;
    this.isChar = key.startsWith('ch_');
    this.sprite = w.add.sprite(0, 0, key, def?.frame ?? 0).setOrigin(0.5, 1);
    w.worldLayer.add(this.sprite);
    if (def?.facing) this.facing = def.facing;
    this.place();
  }
  setSheet(key: string) { if (this.sprite.texture.key !== key) { this.sprite.setTexture(key, 0); this.pose(); } }
  place() {
    const ox = this.def?.ox ?? 0, oy = this.def?.oy ?? 0;
    this.sprite.setPosition(Math.round(this.px + 8 + ox), Math.round(this.py + 16 + oy));
    this.sprite.setDepth(this.py + 16 + (this.def?.depthOffset ?? 0) + (this.isChar ? 1 : 0));
    this.pose();
  }
  pose() {
    if (!this.isChar) return;
    const base = this.facing === 'down' ? 0 : this.facing === 'up' ? 3 : 6;
    const f = this.moving ? (this.stepPhase % 2 ? 2 : 1) : 0;
    this.sprite.setFrame(base + f);
    this.sprite.setFlipX(this.facing === 'left');
  }
  startMove(d: Dir, ms = STEP_MS) {
    const [dx, dy] = DV[d];
    this.facing = d;
    this.fromX = this.tx; this.fromY = this.ty;
    this.tx += dx; this.ty += dy;
    this.t = 0; this.moving = true; this.stepPhase++;
    this.moveMs = ms;
  }
  moveMs = STEP_MS;
  update(dt: number) {
    if (this.moving) {
      this.t = Math.min(1, this.t + dt / this.moveMs);
      this.px = (this.fromX + (this.tx - this.fromX) * this.t) * 16;
      this.py = (this.fromY + (this.ty - this.fromY) * this.t) * 16;
      if (this.t >= 1) { this.moving = false; this.px = this.tx * 16; this.py = this.ty * 16; }
      this.place();
    }
    if (this.def?.anim && !this.isChar) {
      this.animT += dt;
      const n = this.sprite.texture.frameTotal - 1;
      if (n > 1) this.sprite.setFrame(Math.floor(this.animT / this.def.anim) % n);
    }
  }
  destroy() { this.sprite.destroy(); }
}

export class World extends Phaser.Scene {
  map!: MapDef;
  worldLayer!: Phaser.GameObjects.Layer;
  tileLayer?: Phaser.Tilemaps.TilemapLayer;
  tilemap?: Phaser.Tilemaps.Tilemap;
  ui!: UI;
  dialog!: Dialog;
  actors = new Map<string, Actor>();
  player!: Actor;
  followers: Actor[] = [];
  trail: { x: number; y: number; f: Facing }[] = [];
  busy = 0; // >0 while a script or menu runs
  fx!: Phaser.GameObjects.Graphics;
  tint!: Phaser.GameObjects.Rectangle;
  weather: { x: number; y: number; v: number; s: number }[] = [];
  bumpCool = 0;
  tileT = 0;
  hud?: Page;
  heatSteps = 0; // Bo carrying heat in the world
  onStepHooks: ((x: number, y: number) => void)[] = [];
  battleActive = false;
  camOverride: { x: number; y: number } | null = null;
  camTarget: Actor | null = null;
  partyOverride: string[] | null = null;

  constructor() { super('world'); }

  create(data: { map?: string; x?: number; y?: number; facing?: Facing; fresh?: boolean }) {
    this.worldLayer = this.add.layer();
    this.ui = new UI(this);
    this.ui.ignoreWorld(this.worldLayer);
    this.dialog = new Dialog(this.ui);
    this.fx = this.add.graphics().setDepth(100000);
    this.worldLayer.add(this.fx);
    this.tint = this.add.rectangle(0, 0, 10, 10, 0x000000, 0).setOrigin(0, 0).setDepth(99999);
    this.worldLayer.add(this.tint);
    this.cameras.main.setBackgroundColor('#0b0910');
    this.cameras.main.setRoundPixels(true);
    this.layoutCams();
    const onLayout = () => { this.layoutCams(); this.ui.layout(); this.dialog.relayout(); this.drawHud(); };
    events.on('layout', onLayout);
    const onCard = () => this.run(() => this.titleCard());
    const onDefeat = () => this.toCheckpoint();
    const onEnd = () => this.run(() => this.chapterEnd());
    const onTitle = () => { this.cameras.main.fadeOut(300); this.time.delayedCall(320, () => { this.scene.stop('battle'); this.scene.start('title'); }); };
    events.on('titleCard', onCard); events.on('defeat', onDefeat); events.on('chapterEnd', onEnd); events.on('toTitle', onTitle);
    this.events.once('shutdown', () => { events.off('layout', onLayout); events.off('titleCard', onCard); events.off('defeat', onDefeat); events.off('chapterEnd', onEnd); events.off('toTitle', onTitle); });
    this.loadMap(data.map ?? G.map, data.x ?? G.x, data.y ?? G.y, data.facing ?? G.facing);
    this.cameras.main.fadeIn(400, 0, 0, 0);
    (window as any).__world = this;
  }

  layoutCams() {
    const cam = this.cameras.main;
    cam.setSize(view.devW, view.devH);
    cam.setZoom(view.P);
  }

  // ---------------------------------------------------------------- map
  loadMap(id: string, x: number, y: number, facing: Facing) {
    const def = MAPS[id];
    if (!def) throw new Error('no map ' + id);
    if (!def.base) def.base = def.grid.map((r) => r.slice());
    def.grid = def.base.map((r) => r.slice());
    this.map = def;
    this.partyOverride = def.party ?? null;
    this.camTarget = null;
    this.camOverride = null;
    this.heatSteps = 0;
    this.onStepHooks = [];
    G.map = id; G.x = x; G.y = y; G.facing = facing;
    for (const a of this.actors.values()) a.destroy();
    this.actors.clear();
    this.followers = [];
    this.tileLayer?.destroy();
    this.tilemap?.destroy();
    const data = def.grid.map((r) => r.map((k) => { const i = TILE_INDEX[k]; if (i === undefined) throw new Error('tile ' + k); return i; }));
    this.tilemap = this.make.tilemap({ data, tileWidth: 16, tileHeight: 16 });
    const ts = this.tilemap.addTilesetImage('tiles', 'tiles', 16, 16, 0, 0)!;
    this.tileLayer = this.tilemap.createLayer(0, ts, 0, 0)!;
    this.tileLayer.setDepth(-10);
    this.worldLayer.add(this.tileLayer);
    def.prep?.(this);
    this.cameras.main.setBackgroundColor(def.bg ?? 0x0b0910);
    // party
    this.player = new Actor(this, 'player', 'ch_shepard', x, y);
    this.player.facing = facing;
    this.actors.set('player', this.player);
    this.rebuildParty();
    this.refresh();
    this.weather = [];
    this.snapCamera();
    this.drawHud();
    const m = typeof def.music === 'function' ? def.music(this) : def.music;
    if (m) playMusic(m);
    if (def.enter) this.run(async () => { await def.enter!(this); });
  }

  partyIds(): string[] {
    if (this.partyOverride) return this.partyOverride;
    return G.party;
  }

  rebuildParty() {
    const ids = this.partyIds();
    this.player.setSheet(ids[0].startsWith('ch_') ? ids[0] : kidSheet(ids[0]));
    for (const f of this.followers) { f.destroy(); this.actors.delete(f.id); }
    this.followers = [];
    this.trail = [];
    ids.slice(1).forEach((k, i) => {
      const a = new Actor(this, k.replace('ch_', ''), k.startsWith('ch_') ? k : kidSheet(k), this.player.tx, this.player.ty);
      a.facing = this.player.facing;
      a.place();
      this.followers.push(a);
      this.actors.set(a.id, a);
      void i;
    });
    this.player.place();
  }

  /** Re-evaluate which map objects exist (after flags change). */
  refresh() {
    for (const o of this.map.objects) {
      const want = !o.when || o.when();
      const have = this.actors.get(o.id);
      if (want && !have && o.sprite) {
        const a = new Actor(this, o.id, o.sprite, o.x, o.y, o);
        if (o.anim && !a.isChar) a.sprite.setFrame(0);
        this.actors.set(o.id, a);
      } else if (!want && have) {
        have.destroy();
        this.actors.delete(o.id);
      }
    }
  }

  objAt(x: number, y: number, needTalk = false): Obj | undefined {
    for (const o of this.map.objects) {
      if (o.when && !o.when()) continue;
      const a = this.actors.get(o.id);
      const ox = a ? a.tx : o.x, oy = a ? a.ty : o.y;
      const inX = x >= ox && x <= ox + (o.wide ?? 0);
      const inY = y <= oy && y >= oy - (o.tall ?? 0);
      if (inX && inY && (!needTalk || o.talk)) return o;
    }
    return undefined;
  }

  tileKey(x: number, y: number) { return this.map.grid[y]?.[x] ?? 'void'; }
  setTile(x: number, y: number, key: string) {
    this.map.grid[y][x] = key;
    this.tilemap?.putTileAt(TILE_INDEX[key], x, y);
  }

  blocked(x: number, y: number, self?: Actor): boolean {
    if (x < 0 || y < 0 || x >= this.map.w || y >= this.map.h) return true;
    const t = TILES[TILE_INDEX[this.tileKey(x, y)]];
    if (t.solid) return true;
    for (const a of this.actors.values()) {
      if (a === self || a === this.player || this.followers.includes(a) || a.hidden) continue;
      if (a.def && a.def.solid === false) continue;
      if (a.def && (a.def.kind === 'trigger' || a.def.kind === 'warp')) continue;
      const d = a.def;
      const ax = a.tx, ay = a.ty;
      if (x >= ax && x <= ax + (d?.wide ?? 0) && y <= ay && y >= ay - (d?.tall ?? 0)) return true;
      if (a.moving && a.fromX === x && a.fromY === y) return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- loop
  stuckMs = 0;
  stuckSince = 0;
  update(t: number, dtRaw: number) {
    try { this.tick(t, dtRaw); } catch (e: any) { console.error(e); showOops('World: ' + (e?.message || e)); }
    // stall watchdog: a script is running but there is nothing to read or tap
    const idleScript = this.busy > 0 && !this.dialog.resolve && !this.battleActive && !(this.ui.top()?.btns.length);
    if (!idleScript) this.stuckSince = 0; else if (!this.stuckSince) this.stuckSince = performance.now();
    this.stuckMs = this.stuckSince ? performance.now() - this.stuckSince : 0;
    setStuck(this.stuckMs > 12000, () => this.unstick());
  }
  /** Escape hatch for any stalled cutscene: drop the script and reload the current map where the player stands. */
  unstick() {
    this.stuckMs = 0;
    this.stuckSince = 0;
    this.busy = 0;
    this.ui.clearAll();
    this.dialog.reset();
    this.camTarget = null;
    this.camOverride = null;
    this.cameras.main.resetFX();
    this.cameras.main.setAlpha(1);
    const p = this.player;
    this.loadMap(G.map, p ? p.tx : G.x, p ? p.ty : G.y, G.facing);
    input.clearHeld();
  }
  tick(_t: number, dtRaw: number) {
    const dt = Math.min(dtRaw, 50);
    if (!this.battleActive) G.playMs += dt;
    this.tileT += dt;
    if (this.tileT > 180) { this.tileT = 0; animateTiles(this); }
    for (const a of this.actors.values()) a.update(dt);
    this.updateEnemies(dt);
    this.updateCamera();
    this.drawWeather(dt);
    this.dialog.update(dt);
    if (this.busy > 0) {
      input.setMode('none');
      this.ui.update();
      return;
    }
    input.setMode('explore');
    this.updateActionLabel();
    if (input.menu()) { this.openMenu(); return; }
    // walking
    if (!this.player.moving) {
      if (input.a()) { this.interact(); return; }
      input.b();
      const d = input.dir();
      if (d) this.tryMove(d);
      else this.player.pose();
    }
    if (this.bumpCool > 0) this.bumpCool -= dt;
  }

  tryMove(d: Dir) {
    const p = this.player;
    p.facing = d;
    const [dx, dy] = DV[d];
    const nx = p.tx + dx, ny = p.ty + dy;
    // walking into a visible enemy starts a battle
    for (const a of this.actors.values()) {
      if (a.def?.kind === 'enemy' && a.tx === nx && a.ty === ny && !a.stunned) { this.encounter(a); return; }
    }
    if (this.blocked(nx, ny, p)) {
      p.pose();
      if (this.bumpCool <= 0) { sfx('bump'); this.bumpCool = 250; }
      return;
    }
    this.trail.unshift({ x: p.tx, y: p.ty, f: p.facing });
    this.trail.length = Math.min(this.trail.length, 8);
    p.startMove(d);
    this.followers.forEach((f, i) => {
      const tgt = this.trail[i];
      if (!tgt) return;
      const fx = tgt.x - f.tx, fy = tgt.y - f.ty;
      if (fx === 0 && fy === 0) return;
      const fd: Dir = Math.abs(fx) > Math.abs(fy) ? (fx > 0 ? 'right' : 'left') : fy > 0 ? 'down' : 'up';
      if (Math.abs(fx) + Math.abs(fy) === 1) f.startMove(fd);
      else { f.tx = tgt.x; f.ty = tgt.y; f.px = f.tx * 16; f.py = f.ty * 16; f.facing = tgt.f; f.place(); }
    });
    this.time.delayedCall(STEP_MS + 5, () => this.arrived());
  }

  arrived() {
    const p = this.player;
    G.x = p.tx; G.y = p.ty; G.facing = p.facing;
    if (this.heatSteps > 0) { this.heatSteps--; if (this.heatSteps === 0) this.heatFizzle(); this.drawHud(); }
    for (const h of this.onStepHooks) h(p.tx, p.ty);
    for (const o of this.map.objects) {
      if (o.when && !o.when()) continue;
      if (o.x !== p.tx || o.y !== p.ty) continue;
      if (o.kind === 'warp' && o.to) { const to = o.to; this.run(async () => { await this.warp(to.map, to.x, to.y, to.facing ?? p.facing); }); return; }
      if (o.step) { this.run(async () => { await o.step!(this); }); return; }
    }
  }

  facingTile() { const [dx, dy] = DV[this.player.facing]; return { x: this.player.tx + dx, y: this.player.ty + dy }; }

  updateActionLabel() {
    const f = this.facingTile();
    const o = this.objAt(f.x, f.y, true);
    input.setActionLabel(o ? o.verb ?? (o.kind === 'npc' || o.sprite?.startsWith('ch_') ? 'Talk' : 'Look') : '');
  }

  interact() {
    const f = this.facingTile();
    const o = this.objAt(f.x, f.y, true);
    if (!o) return;
    const a = this.actors.get(o.id);
    if (a && a.isChar && o.kind !== 'enemy') {
      a.facing = this.player.facing === 'up' ? 'down' : this.player.facing === 'down' ? 'up' : this.player.facing === 'left' ? 'right' : 'left';
      a.pose();
    }
    if (o.kind === 'enemy') { if (a) this.encounter(a); return; }
    this.run(async () => { await o.talk!(this); });
  }

  // ---------------------------------------------------------------- enemies
  updateEnemies(dt: number) {
    if (this.busy > 0) return;
    for (const a of this.actors.values()) {
      if (a.def?.kind !== 'enemy' || a.moving) continue;
      if (a.stunned > 0) { a.stunned -= dt; a.sprite.setAlpha(Math.floor(a.stunned / 120) % 2 ? 0.4 : 1); if (a.stunned <= 0) a.sprite.setAlpha(1); continue; }
      a.wanderT -= dt;
      a.animT += dt;
      a.sprite.setFrame(Math.floor(a.animT / 400) % 2);
      if (a.wanderT > 0) continue;
      const p = this.player;
      const dist = Math.abs(a.tx - p.tx) + Math.abs(a.ty - p.ty);
      const chase = a.def.enemy?.chase ?? 4;
      let d: Dir | null = null;
      if (dist <= chase) {
        const dx = p.tx - a.tx, dy = p.ty - a.ty;
        d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
        a.wanderT = 520;
      } else {
        a.wanderT = 900 + Math.random() * 900;
        if (Math.random() < 0.6) d = (['up', 'down', 'left', 'right'] as Dir[])[Math.floor(Math.random() * 4)];
      }
      if (!d) continue;
      const [dx, dy] = DV[d];
      const nx = a.tx + dx, ny = a.ty + dy;
      if ((nx === p.tx && ny === p.ty) || (p.moving && nx === p.fromX && ny === p.fromY)) { this.encounter(a); return; }
      const home = a.def;
      if (Math.abs(nx - home.x) + Math.abs(ny - home.y) > (home.wander ?? 3)) continue;
      if (this.blocked(nx, ny, a) || this.followers.some((f) => f.tx === nx && f.ty === ny)) continue;
      a.startMove(d, 260);
    }
  }

  encounter(a: Actor) {
    if (this.busy > 0 || !a.def?.enemy) return;
    const def = a.def;
    this.run(async () => {
      const r = await this.battle(def.enemy!.group);
      if (r === 'win') { setFlag('def_' + def.id); this.refresh(); }
      else if (r === 'run') { const ac = this.actors.get(def.id); if (ac) ac.stunned = 2500; }
    });
  }

  // ---------------------------------------------------------------- camera & fx
  snapCamera() { this.updateCamera(true); }
  updateCamera(_snap = false) {
    const cam = this.cameras.main;
    const v = worldView();
    const tgt = this.camTarget ?? this.player;
    let cx = this.camOverride ? this.camOverride.x : tgt.px + 8;
    let cy = this.camOverride ? this.camOverride.y : tgt.py + 8;
    // portrait: lift the player above the control zone a bit
    if (!view.landscape && !this.camOverride) cy += v.h * 0.08;
    const mw = this.map.w * 16, mh = this.map.h * 16;
    cx = mw <= v.w ? mw / 2 : Phaser.Math.Clamp(cx, v.w / 2, mw - v.w / 2);
    cy = mh <= v.h ? mh / 2 : Phaser.Math.Clamp(cy, v.h / 2, mh - v.h / 2);
    cam.centerOn(Math.round(cx * view.P) / view.P, Math.round(cy * view.P) / view.P);
    const wv = cam.worldView;
    const t = this.map.tint?.();
    this.tint.setPosition(wv.x - 2, wv.y - 2).setSize(wv.width + 4, wv.height + 4);
    this.tint.setFillStyle(t ? t.color : 0, t ? t.alpha : 0);
  }

  drawWeather(dt: number) {
    const g = this.fx;
    g.clear();
    const kind = typeof this.map.weather === 'function' ? this.map.weather() : this.map.weather;
    if (!kind || kind === 'none') return;
    const wv = this.cameras.main.worldView;
    const n = kind === 'snow' ? 70 : 90;
    while (this.weather.length < n) this.weather.push({ x: Math.random(), y: Math.random(), v: 0.5 + Math.random(), s: Math.random() });
    const W = wv.width, H = wv.height;
    for (const p of this.weather) {
      if (kind === 'snow') {
        p.y += (dt * 0.02 * p.v) / H; p.x += (Math.sin((p.y * H + p.s * 100) / 20) * 0.15) / W;
      } else { p.y += (dt * 0.25 * p.v) / H; p.x -= (dt * 0.06) / W; }
      p.x = ((p.x % 1) + 1) % 1; p.y = ((p.y % 1) + 1) % 1;
      const x = Math.round(wv.x + p.x * W), y = Math.round(wv.y + p.y * H);
      if (kind === 'snow') { g.fillStyle(0xffffff, 0.6 + p.s * 0.4); g.fillRect(x, y, p.s > 0.7 ? 2 : 1, p.s > 0.7 ? 2 : 1); }
      else { g.lineStyle(1, 0x8aa0d0, 0.55); g.lineBetween(x, y, x - 2, y + 6); }
    }
  }

  // ---------------------------------------------------------------- HUD
  drawHud() {
    this.hud?.close();
    this.hud = undefined;
    if (this.heatSteps <= 0) return;
    const p = this.ui.push();
    // keep HUD below other pages: move to front of list
    this.ui.pages.splice(this.ui.pages.indexOf(p), 1);
    this.ui.pages.unshift(p);
    const r = safeRect(10);
    const w = view.fs * 11, h = view.fs * 2.4;
    p.panel(r.x, r.y, w, h, 0.85);
    p.text(r.x + 12, r.y + 8, `Bo holds heat`, { size: Math.round(view.fs * 0.8), color: COL.gold });
    const n = Math.max(0, this.heatSteps);
    p.text(r.x + 12, r.y + 8 + view.fs, '●'.repeat(Math.ceil(n / 2)) + '○'.repeat(Math.max(0, 6 - Math.ceil(n / 2))) + `  ${n} steps`, { size: Math.round(view.fs * 0.8), color: '#ffb040' });
    this.hud = p;
  }
  heatFizzle() {
    this.heatSteps = 0;
    this.drawHud();
    this.run(async () => { await this.say('bo', 'Ugh, it slipped away. Heat only holds for a little while. Let me grab more from the boiler.'); });
  }

  // ---------------------------------------------------------------- scripting API
  async run(fn: () => Promise<void>) {
    this.busy++;
    input.clearHeld();
    (window as any).__lastScript = fn.toString().slice(0, 160) + ' @' + (this.map?.id ?? '');
    try { await fn(); } catch (e) { console.error(e); }
    this.busy = Math.max(0, this.busy - 1);
    input.flush();
  }
  wait(ms: number) { return new Promise<void>((r) => this.time.delayedCall(ms, r)); }
  async say(who: string, text: string) {
    const s = SPEAKERS[who];
    await this.dialog.say(s ? s.name : who, text, s ? s.color : COL.ink);
  }
  async narrate(text: string) { await this.dialog.say(null, text, COL.ink); }
  choose(prompt: string | null, opts: string[]) { return this.dialog.choose(prompt, opts); }
  actor(id: string): Actor | undefined {
    if (id === 'shepard' && this.partyIds()[0] === 'shepard') return this.player;
    return this.actors.get(id);
  }
  async walk(id: string, path: string, ms = 200) {
    const a = this.actor(id);
    if (!a) return;
    const m: Record<string, Dir> = { u: 'up', d: 'down', l: 'left', r: 'right' };
    for (const c of path) {
      if (c === ' ') continue;
      if (c === 'w') { await this.wait(ms); continue; }
      a.startMove(m[c], ms);
      await this.wait(ms + 5);
    }
    if (a === this.player) { G.x = a.tx; G.y = a.ty; G.facing = a.facing; }
    a.pose();
  }
  /** Move the whole party in step: followers trail the leader. */
  async partyWalk(path: string, ms = 200) {
    const m: Record<string, Dir> = { u: 'up', d: 'down', l: 'left', r: 'right' };
    for (const c of path) {
      const d = m[c];
      if (!d) continue;
      const p = this.player;
      this.trail.unshift({ x: p.tx, y: p.ty, f: p.facing });
      p.startMove(d, ms);
      this.followers.forEach((f, i) => {
        const tgt = this.trail[i];
        if (!tgt) return;
        const fx = tgt.x - f.tx, fy = tgt.y - f.ty;
        if (Math.abs(fx) + Math.abs(fy) !== 1) { f.tx = tgt.x; f.ty = tgt.y; f.px = f.tx * 16; f.py = f.ty * 16; f.place(); return; }
        f.startMove(Math.abs(fx) > Math.abs(fy) ? (fx > 0 ? 'right' : 'left') : fy > 0 ? 'down' : 'up', ms);
      });
      await this.wait(ms + 5);
    }
    G.x = this.player.tx; G.y = this.player.ty; G.facing = this.player.facing;
    this.player.pose();
  }
  /** Gather followers onto the leader's trail (after cutscenes). */
  regroup() {
    this.trail = [];
    for (const f of this.followers) { f.tx = this.player.tx; f.ty = this.player.ty; f.px = f.tx * 16; f.py = f.ty * 16; f.facing = this.player.facing; f.place(); }
  }
  face(id: string, d: Facing) { const a = this.actor(id); if (a) { a.facing = d; a.pose(); } }
  async emote(id: string, s: string) {
    const a = this.actor(id);
    if (!a) return;
    const t = this.add.text(a.sprite.x, a.sprite.y - 22, s, { fontFamily: 'monospace', fontSize: '10px', color: '#ffffff', stroke: '#000', strokeThickness: 2, resolution: view.P }).setOrigin(0.5, 1).setDepth(99990);
    this.worldLayer.add(t);
    sfx('blip');
    this.tweens.add({ targets: t, y: t.y - 4, duration: 200, yoyo: true });
    await this.wait(700);
    t.destroy();
  }
  hide(id: string, h = true) { const a = this.actor(id); if (a) { a.hidden = h; a.sprite.setVisible(!h); } }
  place(id: string, x: number, y: number, f?: Facing) {
    const a = this.actor(id);
    if (!a) return;
    a.tx = x; a.ty = y; a.px = x * 16; a.py = y * 16; if (f) a.facing = f; a.moving = false; a.place();
    if (a === this.player) { G.x = x; G.y = y; if (f) G.facing = f; }
  }
  spawn(id: string, sheet: string, x: number, y: number, f: Facing = 'down') {
    this.despawn(id);
    const a = new Actor(this, id, sheet, x, y, { id, x, y, facing: f, solid: false });
    a.facing = f; a.place();
    this.actors.set(id, a);
    return a;
  }
  despawn(id: string) { const a = this.actors.get(id); if (a && a !== this.player) { a.destroy(); this.actors.delete(id); } }
  async fadeOut(ms = 400, c = 0) { this.cameras.main.fadeOut(ms, (c >> 16) & 255, (c >> 8) & 255, c & 255); await this.wait(ms + 20); }
  async fadeIn(ms = 400) { this.cameras.main.fadeIn(ms, 0, 0, 0); await this.wait(ms); }
  flash(ms = 300, c = 0xffffff) { this.cameras.main.flash(ms, (c >> 16) & 255, (c >> 8) & 255, c & 255); }
  shake(ms = 300, k = 0.006) { this.cameras.main.shake(ms, k); }
  async caption(text: string, ms = 2200) {
    const p = this.ui.push();
    const r = safeRect(12);
    const t = p.text(view.cssW / 2, r.y + 4, text, { size: Math.round(view.fs * 0.95), color: '#fff4c8', align: 'center', stroke: true, wrap: r.w - 40 });
    t.setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, duration: 200 });
    await this.wait(ms);
    this.tweens.add({ targets: t, alpha: 0, duration: 300 });
    await this.wait(320);
    p.close();
  }
  /** The bell: sound + visible ripple + on-screen caption (for players with sound off). */
  async toll(text = '[ BONG ]  A bell tolls.', far = false) {
    sfx(far ? 'tollFar' : 'toll');
    this.shake(far ? 300 : 600, far ? 0.003 : 0.008);
    const p = this.player;
    const ring = this.add.circle(p.px + 8, p.py + 8, 4).setStrokeStyle(1, 0xffe8a0, 0.9).setDepth(99998);
    this.worldLayer.add(ring);
    this.tweens.add({ targets: ring, radius: 120, alpha: 0, duration: 1400, onComplete: () => ring.destroy() });
    await this.caption(text, 1800);
  }
  async warp(map: string, x: number, y: number, facing: Facing = 'down', silent = false) {
    if (!silent) sfx('door');
    await this.fadeOut(250);
    this.loadMap(map, x, y, facing);
    await this.fadeIn(250);
  }
  music(id: string | null) { playMusic(id); }
  autosave(label: string) { writeSave(label); this.toast('Autosaved'); }
  toast(text: string) {
    const p = this.ui.push();
    this.ui.pages.splice(this.ui.pages.indexOf(p), 1);
    this.ui.pages.unshift(p);
    const r = safeRect(10);
    const w = view.fs * 7;
    p.panel(r.x + r.w - w, r.y + r.h - view.fs * 2.2, w, view.fs * 2.1, 0.8);
    p.text(r.x + r.w - w / 2, r.y + r.h - view.fs * 1.75, text, { size: Math.round(view.fs * 0.8), align: 'center', color: COL.green });
    this.time.delayedCall(1600, () => p.close());
  }
  give(item: string, n = 1) { G.items[item] = (G.items[item] || 0) + n; }
  async getItem(item: string, n = 1) {
    this.give(item, n);
    sfx('item');
    await this.narrate(`Got ${n > 1 ? n + ' ' : ''}${ITEMS[item]?.name ?? item}${n > 1 ? 's' : ''}!`);
  }
  join(id: KidId, lv: number) {
    if (!G.members[id]) G.members[id] = newMember(id, lv);
    if (!G.party.includes(id)) G.party.push(id);
    this.rebuildParty();
  }
  async battle(group: string, opts: { noRun?: boolean; music?: string; prologue?: boolean } = {}): Promise<'win' | 'lose' | 'run'> {
    sfx('encounter');
    input.clearHeld();
    await this.fadeOut(300, 0xffffff);
    this.battleActive = true;
    const prevSong = typeof this.map.music === 'function' ? this.map.music(this) : this.map.music;
    const result = await new Promise<'win' | 'lose' | 'run'>((resolve) => {
      this.scene.launch('battle', { group, opts, done: resolve, area: this.map.id });
      this.scene.sleep();
    });
    this.scene.wake();
    this.battleActive = false;
    this.layoutCams(); this.ui.layout(); this.dialog.relayout(); this.drawHud();
    if (result === 'lose') {
      // back to the last checkpoint: handled by the title-level loader
      events.emit('defeat');
      return result;
    }
    playMusic(prevSong);
    this.cameras.main.fadeIn(300, 0, 0, 0);
    await this.wait(300);
    return result;
  }
  async savePoint() {
    for (const id of G.party) G.members[id].hp = G.members[id].mhp;
    sfx('save');
    await this.narrate('The little bell-lantern hums. Everyone feels rested.');
    const i = await this.choose('Save your adventure here?', ['Save', 'Not now']);
    if (i === 0) {
      const ok = writeSave(this.map.name);
      await this.narrate(ok ? 'Saved! You can Continue from here.' : 'Hmm, this browser would not store the save. Try Safari outside private mode.');
    }
  }
  openMenu() {
    this.busy++;
    input.clearHeld();
    openMenu(this, () => { this.busy = Math.max(0, this.busy - 1); input.flush(); });
  }
  flag = flag;
  setFlag = setFlag;

  /** Big title reveal after the prologue, then the present day. */
  async titleCard() {
    const p = this.ui.push();
    p.rect(0, 0, view.cssW, view.cssH, 0x000000, 1);
    const big = Math.round(Math.min(view.cssW / 13, view.fs * 2.6));
    const a = p.text(view.cssW / 2, view.cssH * 0.3, 'Shepard', { size: Math.round(big * 0.75), align: 'center', color: '#ffe8b0' });
    const b = p.text(view.cssW / 2, view.cssH * 0.3 + big, 'and the Last Storm Bell', { size: big, align: 'center', color: '#ffd76a', wrap: view.cssW - 40 });
    const c = p.text(view.cssW / 2, view.cssH * 0.3 + big * 2.6, 'Chapter One: Bellwick', { size: Math.round(view.fs * 1.1), align: 'center', color: COL.dim });
    for (const t of [a, b, c]) t.setAlpha(0);
    this.cameras.main.fadeIn(10);
    this.music('title');
    this.tweens.add({ targets: [a, b], alpha: 1, duration: 1400 });
    await this.wait(1600);
    this.tweens.add({ targets: c, alpha: 1, duration: 800 });
    await this.wait(2600);
    await this.fadeOut(600);
    p.close();
    setFlag('prologueDone');
    G.party = ['shepard', 'andrew'];
    this.loadMap('gym', 9, 7, 'up');
    this.place('andrew', 11, 6, 'left');
    writeSave('Larkhill gym');
    await this.fadeIn(600);
  }

  /** Party wiped and chose to go back: reload the last save, healed. */
  toCheckpoint() {
    const r = loadSave();
    if (r) for (const id of G.party) G.members[id].hp = G.members[id].mhp;
    else for (const id of G.party) G.members[id].hp = G.members[id].mhp;
    this.busy = 0;
    this.loadMap(G.map, G.x, G.y, G.facing);
    this.cameras.main.fadeIn(500);
    this.toast('Back at your last save');
  }

  async chapterEnd() {
    const p = this.ui.push();
    p.rect(0, 0, view.cssW, view.cssH, 0x05060e, 1);
    const r = safeRect(16);
    const big = Math.round(Math.min(view.cssW / 14, view.fs * 2.2));
    this.cameras.main.fadeIn(10);
    this.music('ending');
    p.text(view.cssW / 2, r.y + r.h * 0.08, 'End of Chapter One', { size: big, align: 'center', color: '#ffd76a' });
    p.text(view.cssW / 2, r.y + r.h * 0.08 + big * 1.5, 'Bellwick', { size: Math.round(big * 0.7), align: 'center', color: '#ffe8b0' });
    const lv = G.party.map((id) => `${SPEAKERS[id].name} Lv ${G.members[id].lv}`).join('   ');
    const mins = Math.max(1, Math.round(G.playMs / 60000));
    p.text(view.cssW / 2, r.y + r.h * 0.08 + big * 2.7, `${lv}\nPlay time: ${mins} min${flag('emberCharm') ? '   ·   Secret found!' : '   ·   A secret is still hidden in the old town...'}`, { size: Math.round(view.fs * 0.85), align: 'center', color: COL.ink, wrap: r.w });
    p.text(view.cssW / 2, r.y + r.h * 0.08 + big * 2.7 + view.fs * 3.4, 'Someone from Highcairn is fixing the bells. Winter is coming back.\nNext: Chapter Two, The Mountain Kingdom.', { size: Math.round(view.fs * 0.85), align: 'center', color: COL.dim, wrap: r.w });
    const bh = Math.max(48, view.fs * 2.5), bw = Math.min(r.w / 2 - 10, view.fs * 13);
    await new Promise<void>((res) => {
      p.button(view.cssW / 2 - bw - 6, r.y + r.h - bh, bw, bh, 'Keep exploring', () => res());
      p.button(view.cssW / 2 + 6, r.y + r.h - bh, bw, bh, 'Title screen', () => { p.close(); events.emit('toTitle'); });
      p.showFocus = true; p.redraw();
    });
    p.close();
    this.music('bellwick');
    await this.fadeIn(400);
  }
}
