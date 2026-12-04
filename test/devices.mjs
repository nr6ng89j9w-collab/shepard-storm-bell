// Device checks: viewports + rotation, safe areas, multitouch, backgrounding, save recovery, defeat options.
import { launch, Driver, sleep } from './lib.mjs';
import { readFileSync, mkdirSync } from 'node:fs';
const url = process.argv[2] || 'http://localhost:5173/';
const browser = process.argv[3] || 'chromium';
const out = `test-output/devices-${browser}`; mkdirSync(out, { recursive: true });
const save = JSON.parse(readFileSync('test-output/saves/bellwick.json', 'utf8'));
const results = [];
const ok = (name, pass, info = '') => { results.push({ name, pass, info }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name} ${info}`); };

const sizes = [['iphone-land', 844, 390, 3], ['iphone-port', 390, 844, 3], ['ipad-land', 1024, 768, 2], ['ipad-port', 768, 1024, 2], ['iphone-se-port', 375, 667, 2]];
const { b, ctx, page, errors } = await launch({ url, viewport: { width: 844, height: 390 }, dpr: 3, browser, storage: save });
const d = new Driver(page, { shots: out });
await d.shot('title-844x390');
await d.tapLabel('title', 'Continue'); await d.settle();

const layoutCheck = async (tag, w, h) => {
  await page.setViewportSize({ width: w, height: h });
  await sleep(900);
  const r = await d.ev(() => {
    const rect = (id) => { const e = document.getElementById(id); const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, vis: getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' }; };
    const c = document.querySelector('#game canvas');
    return { pad: rect('pad'), a: rect('btnA'), menu: rect('btnMenu'), canvas: c && { w: c.clientWidth, h: c.clientHeight }, scroll: document.scrollingElement.scrollHeight > innerHeight + 1 || document.scrollingElement.scrollWidth > innerWidth + 1, iw: innerWidth, ih: innerHeight, P: window.__world?.cameras.main.zoom };
  });
  const inside = (q) => q.l >= 0 && q.t >= 0 && q.r <= r.iw && q.b <= r.ih;
  const overlap = !(r.pad.r <= r.a.l || r.a.r <= r.pad.l || r.pad.b <= r.a.t || r.a.b <= r.pad.t);
  const fills = r.canvas && Math.abs(r.canvas.w - w) <= 1 && Math.abs(r.canvas.h - h) <= 1;
  ok(`layout ${tag} ${w}x${h}`, r.pad.vis && r.a.vis && inside(r.pad) && inside(r.a) && inside(r.menu) && !overlap && fills && !r.scroll,
    `pad ${Math.round(r.pad.r - r.pad.l)}px A ${Math.round(r.a.r - r.a.l)}px canvas ${r.canvas?.w}x${r.canvas?.h} worldZoom ${r.P?.toFixed?.(2)}`);
  await d.shot(`world-${tag}-${w}x${h}`);
};
for (const [tag, w, h] of sizes) await layoutCheck(tag, w, h);
// rotation back and forth mid-dialogue
await page.setViewportSize({ width: 844, height: 390 }); await sleep(500);
await d.use('innSign').catch(() => {});
await d.ev(() => { const w = window.__world; w.run(async () => { await w.narrate('Rotation test: this dialogue box should reflow when the device turns, without losing its place.'); }); });
await sleep(400);
await page.setViewportSize({ width: 390, height: 844 }); await sleep(800); await d.shot('rotate-dialog-portrait');
await page.setViewportSize({ width: 844, height: 390 }); await sleep(800); await d.shot('rotate-dialog-landscape');
const st = await d.world();
ok('dialogue survives rotation', st.dialog === true);
await d.settle();

// safe areas: emulate notch insets via CSS env override is not possible; check that CSS uses env() and controls move with padding
const css = await d.ev(() => [...document.styleSheets].map((s) => { try { return [...s.cssRules].map((r) => r.cssText).join('\n'); } catch { return ''; } }).join('\n'));
ok('controls use safe-area insets', /safe-area-inset-left/.test(css) && /safe-area-inset-right/.test(css) && /safe-area-inset-bottom/.test(css));

if (browser === 'chromium') {
// multitouch: hold the pad and press A at the same time
const cdp = await ctx.newCDPSession(page);
const centers = await d.ev(() => { const p = document.getElementById('pad').getBoundingClientRect(); const a = document.getElementById('btnA').getBoundingClientRect(); return { pad: { x: p.left + p.width / 2, y: p.top + p.height / 2, w: p.width }, a: { x: a.left + a.width / 2, y: a.top + a.height / 2 } }; });
const padRight = { x: centers.pad.x + centers.pad.w * 0.32, y: centers.pad.y, id: 1 };
const before = await d.world();
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [padRight] });
await sleep(700);
const mid = await d.world();
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [padRight, { ...centers.a, id: 2 }] });
await sleep(120);
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [padRight] });
await sleep(500);
const mid2 = await d.world();
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
await sleep(500);
const after = await d.world();
ok('multitouch: pad keeps walking while A is pressed', mid.x !== before.x || mid.y !== before.y, `x ${before.x}->${mid.x}->${mid2.x}`);
ok('multitouch: pad continues after the A tap', mid2.x !== mid.x || mid2.dialog, `x ${mid.x}->${mid2.x}`);
await sleep(600);
const stopped = await d.world();
ok('releasing all touches stops movement', !stopped.moving && stopped.x === (await d.world()).x);
await d.settle();

}
// blur clears held input
await page.keyboard.down('ArrowLeft'); await sleep(300);
await d.ev(() => window.dispatchEvent(new Event('blur')));
await sleep(500); const bx = (await d.world()).x; await sleep(600);
ok('blur clears a held direction', (await d.world()).x === bx);
await page.keyboard.up('ArrowLeft');

// backgrounding: visibility hidden writes a snapshot, visible resumes
await d.ev(() => { localStorage.removeItem('stormbell.save.v1'); Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
await sleep(300);
const snap = await d.ev(() => !!localStorage.getItem('stormbell.save.v1'));
await d.ev(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
ok('backgrounding writes a safe save', snap);

// save corruption: break the main slot, reload, Continue should recover from backup
await d.ev(() => window.__saveNow());
await d.ev(() => window.__saveNow());
await d.ev(() => localStorage.setItem('stormbell.save.v1', '{"broken":'));
await page.reload(); await page.waitForFunction(() => window.__title, null, { timeout: 30000 }); await sleep(800);
await d.shot('title-recovered');
const hasCont = await d.tapLabel('title', 'Continue', { optional: true });
await sleep(2500);
await d.shot('after-recover-continue');
const rec = await d.world();
ok('damaged save recovers from backup', hasCont && !!rec?.map, JSON.stringify({ hasCont, map: rec?.map }));
await d.settle();

// reopen: fresh page in same context resumes
const p2 = await ctx.newPage(); await p2.goto(url); await p2.waitForFunction(() => window.__title, null, { timeout: 30000 });
const cont2 = await p2.evaluate(() => window.__title.ui.top().btns.some((b) => b.label.text.startsWith('Continue')));
ok('reopening shows Continue', cont2); await p2.close();

// defeat: lose a fight -> Try again / Last save offered
await d.ev(() => { const w = window.__world; w.run(async () => { await w.battle('eel1'); }); });
await page.waitForFunction(() => window.__battle?.scene.isActive(), null, { timeout: 10000 });
await sleep(800);
await d.ev(() => { const bt = window.__battle; for (const f of bt.foes) { f.hp = 999; f.maxHp = 999; } });
const lost = await d.fight('lose-checkpoint').then(() => true).catch(async (e) => (console.log(e.message, JSON.stringify(await d.ev(() => window.__battle?.ui?.top()?.btns?.map((b) => b.label.text)))), await d.shot('defeat-fail'), false));
await sleep(1500);
ok('defeat returns to last save', lost && (await d.world())?.map === 'bellwick');

// stalled cutscene: the stuck button appears and recovers
await d.settle();
await d.ev(() => { const w = window.__world; w.run(() => new Promise(() => {})); });
await sleep(13500);
const stuckVis = await d.ev(() => getComputedStyle(document.getElementById('stuck')).display !== 'none');
if (stuckVis) { const r = await d.ev(() => { const b = document.getElementById('stuck').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }); await d.tap(r.x, r.y); await sleep(800); }
const afterStuck = await d.world();
ok('stalled script shows a working "Stuck?" button', stuckVis && afterStuck.busy === 0);
// D-pad drag: slide finger from right to up without lifting
{
  const cdp2 = await ctx.newCDPSession(page);
  const c = await d.ev(() => { const p = document.getElementById('pad').getBoundingClientRect(); return { x: p.left + p.width / 2, y: p.top + p.height / 2, w: p.width }; });
  await cdp2.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c.x + c.w * 0.3, y: c.y, id: 7 }] });
  await sleep(200);
  const d1 = await d.ev(() => document.getElementById('pad').dataset.dir);
  await cdp2.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: c.x, y: c.y - c.w * 0.3, id: 7 }] });
  await sleep(200);
  const d2 = await d.ev(() => document.getElementById('pad').dataset.dir);
  await cdp2.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(200);
  const d3 = await d.ev(() => document.getElementById('pad').dataset.dir);
  ok('D-pad follows a sliding finger', d1 === 'right' && d2 === 'up' && !d3, `${d1} -> ${d2} -> '${d3}'`);
  await d.settle();
}
// an unexpected error shows the recovery card instead of a frozen screen
await d.ev(() => setTimeout(() => { throw new Error('test crash'); }, 0));
await sleep(500);
ok('crash shows the reload card', await d.ev(() => getComputedStyle(document.getElementById('oops')).display !== 'none'));
await d.shot('oops-card');
console.log('errors:', errors);
const fails = results.filter((r) => !r.pass);
console.log(`RESULT ${fails.length ? 'FAIL' : 'PASS'} ${results.length - fails.length}/${results.length}`);
await b.close();
