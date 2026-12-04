// Full Chapter 1 playthrough through real touch/keyboard input.
// Segments save their progress so a later segment can be re-run with FROM=<segment>.
import { launch, Driver, sleep } from './lib.mjs';
import { mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
const url = process.argv[2] || 'http://localhost:5173/';
const vw = +(process.argv[3] || 844), vh = +(process.argv[4] || 390);
const browser = process.argv[5] || 'chromium';
const FROM = process.env.FROM || 'start';
const out = `test-output/play-${browser}-${vw}x${vh}`;
const saves = 'test-output/saves';
mkdirSync(saves, { recursive: true });
if (FROM === 'start') rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
let storage;
if (FROM !== 'start') storage = JSON.parse(readFileSync(`${saves}/${FROM}.json`, 'utf8'));
const { b, page, errors } = await launch({ url, viewport: { width: vw, height: vh }, dpr: 2, browser, storage });
const d = new Driver(page, { shots: out });
const t0 = Date.now();
const log = (s) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
const expect = async (k) => { if (!(await d.flag(k))) throw new Error('expected flag ' + k); };
const checkpoint = async (name) => {
  await d.ev(() => { const w = window.__world; if (w) { w.busy = 0; } });
  const st = await page.evaluate(() => { const w = window.__world; return w; }) ;
  void st;
  await page.evaluate(() => window.__world && window.__saveNow && window.__saveNow());
  const ls = await page.evaluate(() => ({ 'stormbell.save.v1': localStorage.getItem('stormbell.save.v1') }));
  writeFileSync(`${saves}/${name}.json`, JSON.stringify(ls));
  log('checkpoint ' + name);
};

const segments = {
  async start() {
    await d.shot('title');
    await d.tapLabel('title', 'New Game');
    log('prologue');
    await d.settle(); await d.shot('prologue');
    await d.goto(7, 10); await expect('pro_drake');
    await d.goto(7, 6);
    await d.settle();
    log('gym'); await d.shot('gym');
    for (const id of ['ball1', 'ball2', 'ball3']) await d.use(id);
    await d.use('bin'); await expect('gym_bell'); await d.shot('gym-door-open');
    await d.use('equipIn');
    log('courtyard'); await d.shot('courtyard');
    await checkpoint('courtyard');
  },
  async courtyard() {
    await d.use('fp1');
    for (const id of ['nip1', 'nip2', 'nip3']) { await d.fightEnemy(id); log('beat ' + id); }
    await d.use('save1', { choices: ['Save'] });
    await d.goto(20, 23);
    log('bellwick'); await d.settle(); await d.shot('bellwick');
    await checkpoint('bellwick');
  },
  async bellwick() {
    for (const id of ['pell', 'fenn', 'ned', 'orrin']) await d.use(id);
    await d.use('juniper', { choices: ['Kelp', 'Nothing'] });
    await d.use('elderDoor'); await d.use('hask'); await d.use('book1'); await d.use('book2'); await d.use('book3'); await d.shot('elder');
    await d.goto(5, 7);
    await d.use('healDoor'); await d.use('ottile'); await d.use('bo'); await d.use('bo'); await d.goto(5, 7);
    log('inn');
    await d.use('innDoor'); await d.shot('inn');
    await d.use('marta', { choices: ['Go to bed'] });
    await expect('night'); await expect('watchKey');
    log('night: Bo joined'); await d.shot('bo-joined');
    await d.goto(6, 8);
    await checkpoint('night');
  },
  async night() {
    await d.use('wpDoor');
    log('watch post'); await d.shot('watchpost');
    await d.use('chest'); await expect('shield');
    await d.fightEnemy('crab'); log('beat watch post crab');
    await d.useFrom(7, 5, 'right'); await d.useFrom(8, 5, 'right');
    await d.use('boiler'); await d.shot('heat-carry');
    await d.useFrom(14, 4, 'up');
    await d.use('boiler');
    await d.useFrom(14, 4, 'up');
    await expect('pumpOn'); await d.shot('pump-on');
    log('pump running');
    await d.goto(7, 11);
    await d.use('gate');
    await d.use('innDoor'); await d.use('marta'); await expect('spear');
    await d.goto(6, 8);
    await d.use('gate'); await expect('gateOpen');
    await d.goto(15, 18);
    log('drowned town'); await d.settle(); await d.shot('drowned');
    await checkpoint('drowned');
  },
  async drowned() {
    await d.use('mural'); await d.use('statue');
    await d.fightEnemy('crabA'); log('beat crabA');
    await d.useFrom(11, 11, 'down'); await expect('dr_plank');
    await d.fightEnemy('wispA'); log('beat wispA');
    await d.fightEnemy('crabB'); log('beat crabB');
    await d.useFrom(12, 19, 'down'); await expect('dr_crate'); await d.shot('crate-bridge');
    await d.use('secretWall'); await expect('dr_secret');
    await d.goto(1, 23);
    log('secret room'); await d.shot('secret');
    await d.useFrom(6, 2, 'down');
    await d.use('stove');
    await d.useFrom(2, 3, 'up'); await expect('emberCharm');
    await d.goto(11, 6);
    for (const id of ['eelA', 'mixA', 'eelB']) { await d.fightEnemy(id); log('beat ' + id); }
    await d.use('save', { choices: ['Save'] });
    await checkpoint('moat');
  },
  async moat() {
    await d.goto(11, 29);
    log('Andrew on the beam'); await d.shot('beam');
    await d.goto(17, 30);
    await d.use('winch'); await expect('dr_winch');
    await d.goto(11, 33);
    log('tower'); await d.settle(); await d.shot('tower');
    await d.use('save', { choices: ['Save'] });
    await checkpoint('tower');
  },
  async tower() {
    await d.goto(6, 7);
    await d.settle();
    await expect('bossDown'); log('boss beaten');
    await d.goto(6, 1);
    log('belfry'); await d.settle(); await d.shot('belfry');
    await d.use('bell'); await d.use('tools'); await d.use('note');
    await d.use('fenn', { maxMs: 90000 }).catch((e) => log('ending card up: ' + e.message.slice(0, 40)));
    for (let i = 0; i < 100; i++) { const ok = await d.tapLabel('world', 'Keep exploring', { optional: true }); if (ok) break; await d.settle({ maxMs: 3000 }).catch(() => {}); await sleep(300); }
    await d.shot('after-ending');
    await expect('chapter1');
    const s = await d.settle();
    log(`chapter complete on ${s.map} at ${s.x},${s.y}`);
    await checkpoint('end');
  },
  async end() {
    await page.reload();
    await page.waitForFunction(() => window.__title);
    await sleep(800);
    await d.shot('title-continue');
    await d.tapLabel('title', 'Continue');
    await sleep(1500);
    const c = await d.settle();
    log(`continued at ${c.map} ${c.x},${c.y}, rescued=${await d.flag('rescued')}`);
    await d.use('martaM'); await d.use('hask');
    await d.shot('continued');
  },
};
const order = Object.keys(segments);
try {
  if (FROM !== 'start') { await d.tapLabel('title', 'Continue'); await sleep(1200); await d.settle(); }
  for (const k of order.slice(order.indexOf(FROM))) await segments[k]();
  console.log('party:', await d.ev(() => JSON.stringify(window.__G?.members)));
  console.log('RESULT: PASS', ((Date.now() - t0) / 1000).toFixed(0) + 's');
} catch (e) {
  console.log('RESULT: FAIL', e.message);
  console.log(await d.world().catch(() => null));
  await d.shot('fail');
}
console.log('errors:', errors.length ? errors : 'none');
await b.close();
