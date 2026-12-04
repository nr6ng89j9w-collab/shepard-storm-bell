// Playwright helpers that drive the real game through its real inputs:
// keyboard for walking, touch taps on the on-screen buttons and battle UI.
import { chromium, webkit } from '/opt/node22/lib/node_modules/playwright/index.mjs';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch({ browser = 'chromium', viewport = { width: 844, height: 390 }, dpr = 2, touch = true, url, storage } = {}) {
  const bt = browser === 'webkit' ? webkit : chromium;
  const b = await bt.launch({ args: browser === 'chromium' ? ['--use-gl=angle', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'] : [] });
  const ctx = await b.newContext({ viewport, deviceScaleFactor: dpr, isMobile: touch && browser === 'chromium', hasTouch: touch });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|favicon|sw\.js/.test(m.text())) errors.push(m.text()); });
  if (storage) await page.addInitScript((s) => { if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded', '1'); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, storage);
  await page.goto(url);
  await page.waitForFunction(() => window.__title, null, { timeout: 30000 });
  await sleep(600);
  return { b, ctx, page, errors };
}

export class Driver {
  constructor(page, { touch = true, log = console.log, shots = null } = {}) { this.page = page; this.touch = touch; this.log = log; this.shots = shots; this.n = 0; }

  async tap(x, y) {
    if (this.touch) await this.page.touchscreen.tap(x, y);
    else await this.page.mouse.click(x, y);
    await sleep(120);
  }
  async shot(name) {
    if (!this.shots) return;
    this.n++;
    await this.page.screenshot({ path: `${this.shots}/${String(this.n).padStart(3, '0')}-${name}.png` });
  }
  ev(fn, arg) { return this.page.evaluate(fn, arg); }

  /** Find a button on the top UI page of a scene by its label and tap it. */
  async tapLabel(scene, label, { exact = false, optional = false } = {}) {
    const pos = await this.ev(([scene, label, exact]) => {
      const s = window['__' + scene];
      const p = s?.ui?.top();
      if (!p) return null;
      const b = p.btns.find((b) => b.enabled && (exact ? b.label.text === label : b.label.text.startsWith(label)));
      return b ? { x: b.x + b.w / 2, y: b.y + b.h / 2 } : null;
    }, [scene, label, exact]);
    if (!pos) { if (optional) return false; throw new Error(`no button "${label}" in ${scene}`); }
    await this.tap(pos.x, pos.y);
    return true;
  }

  async world() {
    return this.ev(() => {
      const w = window.__world;
      if (!w || !w.scene.isActive() && !w.scene.isSleeping()) return null;
      return { map: w.map?.id, x: w.player?.tx, y: w.player?.ty, busy: w.busy, moving: w.player?.moving, dialog: !!w.dialog.resolve, choice: w.dialog.choiceState ? w.dialog.choiceState.opts : null,
        text: w.dialog.pages?.[w.dialog.idx] ?? '', battle: !!window.__battle?.scene.isActive(), sleeping: w.scene.isSleeping(), heat: w.heatSteps };
    });
  }

  /** Advance dialogue/handle battles until the player is free to move. */
  async settle({ choices = [], maxMs = 120000, battle = null } = {}) {
    const t0 = Date.now();
    let idle = 0;
    while (Date.now() - t0 < maxMs) {
      const s = await this.world();
      if (s?.battle || (await this.ev(() => !!window.__battle?.scene.isActive()))) { await this.fight(battle); idle = 0; continue; }
      if (!s) { await sleep(150); continue; }
      if (s.choice) {
        const want = choices.length ? choices.shift() : 0;
        const idx = typeof want === 'number' ? want : s.choice.findIndex((o) => o.startsWith(want));
        this.log(`  choice: ${s.choice[idx]}`);
        const pos = await this.ev((i) => { const b = window.__world.ui.top().btns[i]; return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; }, idx);
        await this.tap(pos.x, pos.y);
        await sleep(200);
        idle = 0;
        continue;
      }
      if (s.dialog) {
        // tap the dialogue box (touch) or press Z: alternate to exercise both
        if (this.touch) { const p = await this.ev(() => { const b = window.__world.dialog.box(); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; }); await this.tap(p.x, p.y); }
        else await this.page.keyboard.press('z');
        await sleep(60);
        idle = 0;
        continue;
      }
      if (s.busy === 0 && !s.moving && !s.sleeping) { idle++; if (idle > 2) return s; }
      await sleep(120);
    }
    throw new Error('settle timeout ' + JSON.stringify(await this.world()) + ' script=' + (await this.ev(() => window.__lastScript)) + ' ui=' + (await this.ev(() => { const t = window.__world?.ui.top(); return t ? JSON.stringify(t.btns?.map((b) => b.label)) : 'none'; })));
  }

  async pathTo(tx, ty, adjacent = false) {
    return this.ev(([tx, ty, adjacent]) => {
      const w = window.__world;
      const sx = w.player.tx, sy = w.player.ty;
      const key = (x, y) => x + ',' + y;
      const prev = new Map([[key(sx, sy), null]]);
      const q = [[sx, sy]];
      const goal = (x, y) => (adjacent ? Math.abs(x - tx) + Math.abs(y - ty) === 1 : x === tx && y === ty);
      const enemyAt = (x, y) => [...w.actors.values()].some((a) => a.def?.kind === 'enemy' && a.tx === x && a.ty === y);
      while (q.length) {
        const [x, y] = q.shift();
        if (goal(x, y)) {
          const path = [];
          let k = key(x, y);
          while (prev.get(k)) { const [px, py, d] = prev.get(k); path.unshift(d); k = key(px, py); }
          return path;
        }
        for (const [dx, dy, d] of [[0, -1, 'up'], [0, 1, 'down'], [-1, 0, 'left'], [1, 0, 'right']]) {
          const nx = x + dx, ny = y + dy;
          if (prev.has(key(nx, ny))) continue;
          if (!(goal(nx, ny) && !adjacent) && (w.blocked(nx, ny, w.player) || enemyAt(nx, ny))) { if (!(nx === tx && ny === ty && !adjacent && !w.blocked(nx, ny, w.player))) continue; }
          prev.set(key(nx, ny), [x, y, d]);
          q.push([nx, ny]);
        }
      }
      return null;
    }, [tx, ty, adjacent]);
  }

  async step(dir) {
    const k = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[dir];
    const before = await this.world();
    await this.page.keyboard.down(k);
    const t0 = Date.now();
    while (Date.now() - t0 < 600) {
      const s = await this.world();
      if (!s || s.x !== before.x || s.y !== before.y || s.busy > 0 || s.map !== before.map || s.battle) break;
      await sleep(15);
    }
    await this.page.keyboard.up(k);
    for (let i = 0; i < 40; i++) { const s = await this.world(); if (!s || !s.moving) break; await sleep(20); }
    await sleep(40);
  }

  /** Walk to a tile (or next to it), handling any battles/cutscenes on the way. */
  async goto(tx, ty, { adjacent = false, opts = {} } = {}) {
    const startMap = (await this.world())?.map;
    for (let tries = 0; tries < 40; tries++) {
      const s = await this.settle(opts);
      if (s.map !== startMap) return s;
      if (adjacent ? Math.abs(s.x - tx) + Math.abs(s.y - ty) === 1 : s.x === tx && s.y === ty) return s;
      const path = await this.pathTo(tx, ty, adjacent);
      if (!path) throw new Error(`no path to ${tx},${ty} on ${s.map} from ${s.x},${s.y}`);
      if (!path.length) return s;
      for (const d of path.slice(0, 6)) {
        const st = await this.world();
        if (st.busy > 0 || st.battle || st.map !== s.map) break;
        await this.step(d);
      }
      const after = await this.world();
      if (after.map !== s.map) return this.settle(opts);
    }
    throw new Error(`could not reach ${tx},${ty}`);
  }

  async face(dir) {
    const k = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[dir];
    await this.ev((d) => { const w = window.__world; w.player.facing = d; w.player.pose(); }, dir);
    void k;
  }

  /** Press the on-screen action button (touch) or Z. */
  async action() {
    if (this.touch) {
      const r = await this.ev(() => { const e = document.getElementById('btnA').getBoundingClientRect(); return { x: e.left + e.width / 2, y: e.top + e.height / 2, vis: getComputedStyle(document.getElementById('btnA')).display !== 'none' }; });
      if (!r.vis) throw new Error('action button hidden while exploring');
      await this.tap(r.x, r.y);
    } else await this.page.keyboard.press('z');
    await sleep(150);
  }

  /** Walk up to an object (by id or coordinates) and interact. */
  async use(id, opts = {}) {
    const o = await this.ev((id) => {
      const w = window.__world;
      const ob = w.map.objects.find((o) => o.id === id && (!o.when || o.when()));
      if (!ob) return null;
      const a = w.actors.get(id);
      return { x: a ? a.tx : ob.x, y: a ? a.ty : ob.y, wide: ob.wide || 0, tall: ob.tall || 0 };
    }, id);
    if (!o) throw new Error('no object ' + id);
    // try each tile the object covers, nearest first
    const cells = [];
    for (let dx = 0; dx <= o.wide; dx++) for (let dy = 0; dy <= o.tall; dy++) cells.push([o.x + dx, o.y - dy]);
    for (const [cx, cy] of cells) {
      const path = await this.pathTo(cx, cy, true);
      if (!path) continue;
      const s = await this.goto(cx, cy, { adjacent: true, opts });
      const dir = cx > s.x ? 'right' : cx < s.x ? 'left' : cy > s.y ? 'down' : 'up';
      await this.face(dir);
      await sleep(60);
      await this.action();
      return this.settle(opts);
    }
    throw new Error('cannot reach object ' + id);
  }

  // ---------------------------------------------------------------- battles
  async fight(strategy) {
    for (let guard = 0; guard < 400; guard++) {
      const st = await this.ev(() => {
        const b = window.__battle;
        if (!b || !b.scene.isActive()) return null;
        return {
          phase: b.phase, sel: b.sel, round: b.round, plans: b.plans.length,
          kids: b.kids.map((k) => ({ id: k.id, hp: k.hp, mhp: k.mhp, down: k.down, impact: k.impact, heat: k.heat, kit: k.kit })),
          foes: b.foes.map((e) => ({ name: e.name, alive: e.alive, guard: e.guard, hp: e.hp, small: e.def.small, intent: e.intent.kind, big: !!e.intent.big, target: e.intent.target })),
          endBtns: b.phase === 'end' ? b.ui.top()?.btns.map((x) => x.label.text) : null,
        };
      });
      if (!st) return;
      if (st.phase === 'end') {
        const want = strategy === 'lose-checkpoint' ? 'Last save' : strategy === 'lose-retry' ? 'Try again' : st.endBtns?.[0];
        this.log(`  battle end: ${st.endBtns?.join('/')} -> ${want}`);
        await this.tapLabel('battle', want);
        if (strategy && strategy.startsWith('lose')) strategy = null;
        await sleep(800);
        continue;
      }
      if (st.phase !== 'plan') { await sleep(150); continue; }
      if (strategy === 'lose-checkpoint' || strategy === 'lose-retry') {
        // make the party lose quickly to test defeat recovery
        await this.ev(() => { const b = window.__battle; for (const k of b.kids) k.hp = 1; b.renderUI(); });
      }
      await this.planRound(st, strategy);
      await this.tapLabel('battle', 'GO');
      await sleep(300);
    }
  }

  async planRound(st, strategy) {
    const living = st.kids.map((k, i) => ({ ...k, i })).filter((k) => !k.down);
    const foes = st.foes.map((f, i) => ({ ...f, i })).filter((f) => f.alive);
    const guarded = foes.find((f) => f.guard);
    const windup = foes.find((f) => f.intent === 'windup');
    const thief = foes.some((f) => f.intent === 'heatThief');
    const bigSingle = foes.some((f) => (f.intent === 'attack' && f.big) || (f.intent === 'windup'));
    const order = [...living].sort((a, b) => (a.kit.includes('hook') ? -1 : 0) - (b.kit.includes('hook') ? -1 : 0));
    for (const k of order) {
      let act = 'Attack', target = foes[0];
      if (k.kit.includes('hook') && (guarded || (windup && windup.small))) { act = 'Hook'; target = guarded || windup; }
      else if (k.kit.includes('bash') && k.impact > 0) { act = 'Bash'; target = windup || guarded || foes[0]; }
      else if (k.kit.includes('brace') && (bigSingle || (guarded && !living.some((x) => x.kit.includes('hook'))))) act = 'Brace';
      else if (k.kit.includes('mend')) {
        const hurt = living.filter((x) => x.hp / x.mhp < 0.55);
        if (k.heat >= 2 && hurt.length >= 2) act = 'Hot Mend';
        else if (hurt.length) { act = 'Mend'; target = hurt.sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]; }
        else act = 'Catch Heat';
        if (thief && act !== 'Hot Mend' && !hurt.some((x) => x.hp / x.mhp < 0.35)) act = 'Catch Heat';
      } else if (guarded && foes.length > 1) target = foes.find((f) => !f.guard) || foes[0];
      if (strategy === 'basic' && act !== 'Mend') act = k.kit.includes('mend') && living.some((x) => x.hp / x.mhp < 0.5) ? 'Mend' : act === 'Hot Mend' || act === 'Catch Heat' ? 'Catch Heat' : act;
      // tap the kid's card
      const c = await this.ev((i) => { const r = window.__battle.cardRect(i); return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }, k.i);
      await this.tap(c.x, c.y);
      await this.tapLabel('battle', act, { exact: true });
      await sleep(120);
      const ph = await this.ev(() => window.__battle.phase);
      if (ph === 'target') {
        const needAlly = ['Mend', 'Pull Clear'].includes(act);
        if (needAlly) {
          const c2 = await this.ev((i) => { const r = window.__battle.cardRect(i); return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }, target.i);
          await this.tap(c2.x, c2.y);
        } else {
          const pos = await this.ev((i) => { const b = window.__battle; const e = b.foes[i]; const c = b.toCss(e.x, e.y - e.sprite.height / 2); return c; }, target.i);
          await this.tap(pos.x, pos.y);
        }
        await sleep(120);
      }
    }
  }
}

Driver.prototype.flag = function (k) { return this.ev((k) => window.__world && (window.__world.flag(k) ?? null), k); };
Driver.prototype.fightEnemy = async function (id, strategy) {
  for (let i = 0; i < 12; i++) {
    if (await this.flag('def_' + id)) return;
    const a = await this.ev((id) => { const a = window.__world.actors.get(id); return a ? { x: a.tx, y: a.ty } : null; }, id);
    if (!a) return;
    const s = await this.goto(a.x, a.y, { adjacent: true, opts: { battle: strategy } });
    if (await this.flag('def_' + id)) return;
    const b = await this.ev((id) => { const a = window.__world.actors.get(id); return a ? { x: a.tx, y: a.ty } : null; }, id);
    if (!b) return;
    if (Math.abs(b.x - s.x) + Math.abs(b.y - s.y) !== 1) continue;
    const dir = b.x > s.x ? 'right' : b.x < s.x ? 'left' : b.y > s.y ? 'down' : 'up';
    await this.step(dir);
    await this.settle({ battle: strategy });
  }
  if (!(await this.flag('def_' + id))) throw new Error('could not beat ' + id);
};
Driver.prototype.useFrom = async function (x, y, dir, opts = {}) {
  await this.goto(x, y, { opts });
  await this.face(dir);
  await sleep(60);
  await this.action();
  return this.settle(opts);
};
