import { launch, Driver, sleep } from './lib.mjs';
import { readFileSync } from 'node:fs';
const storage = JSON.parse(readFileSync('test-output/saves/night.json', 'utf8'));
const { b, page, errors } = await launch({ url: 'http://localhost:5173/', viewport: { width: 844, height: 390 }, dpr: 2, storage });
const d = new Driver(page, { shots: 'test-output/dbg' });
await d.tapLabel('title', 'Continue');
await d.settle();
await d.ev(() => { const G = window.__G; Object.assign(G.flags, { wp_unlocked: 1, wp_in: 1, shield: 1, pumpOn: 1, thaw: 2, def_crab: 1 }); window.__world.warp('watchpost', 7, 10, 'up'); });
await sleep(1500);
await d.settle();
console.log(await d.world());
try { await d.goto(7, 11); console.log('after exit', await d.world()); await d.use('gate', {}); console.log('ok', await d.world()); }
catch (e) { console.log('ERR', e.message); await d.shot('stall'); console.log(await d.ev(() => { const w = window.__world; return { ui: w.ui.stack?.length, cam: !!w.camTarget, over: w.camOverride, top: w.ui.top()?.btns?.map(b=>b.label) }; })); }
console.log(errors);
await b.close();
