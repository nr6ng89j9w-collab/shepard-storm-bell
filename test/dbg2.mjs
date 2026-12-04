import { launch, Driver, sleep } from './lib.mjs';
import { readFileSync } from 'node:fs';
const storage = JSON.parse(readFileSync('test-output/saves/bellwick.json', 'utf8'));
const { b, page, errors } = await launch({ url: 'http://localhost:5173/', viewport: { width: 844, height: 390 }, dpr: 2, storage });
const d = new Driver(page);
await d.tapLabel('title', 'Continue'); await d.settle();
await d.ev(() => { const w = window.__world; w.run(() => new Promise(() => {})); });
for (let i = 0; i < 4; i++) { await sleep(4000); console.log(await d.ev(() => { const w = window.__world; return { s: w.stuckMs, busy: w.busy, ba: w.battleActive, top: w.ui.top()?.btns.length, dr: !!w.dialog.resolve, disp: document.getElementById('stuck').style.display }; })); }
console.log(errors); await b.close();
