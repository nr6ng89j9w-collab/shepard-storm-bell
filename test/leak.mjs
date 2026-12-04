import { launch, Driver, sleep } from './lib.mjs';
import { readFileSync } from 'node:fs';
const storage = JSON.parse(readFileSync('test-output/saves/bellwick.json', 'utf8'));
const { b, page, errors } = await launch({ url: 'http://localhost:5173/', viewport: { width: 844, height: 390 }, dpr: 3, storage });
const d = new Driver(page);
await d.tapLabel('title', 'Continue'); await d.settle();
const stats = () => d.ev(() => { const g = window.__game; const P = window.Phaser || null; return { tex: Object.keys(g.textures.list).length, worldKids: window.__world.children.list.length, uiPages: window.__world.ui.pages.length, layer: window.__world.ui.layer.list.length, heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0 }; });
console.log('start', await stats());
for (let i = 0; i < 30; i++) { await d.ev(() => { const w = window.__world; w.run(async () => { await w.narrate('Leak test line number something fairly long to wrap across the box.'); }); }); await d.settle(); }
console.log('after 30 dialogs', await stats());
for (let i = 0; i < 5; i++) { await d.ev(() => { window.__world.openMenu(); }); await sleep(300); await d.page.keyboard.press('x'); await sleep(300); await d.page.keyboard.press('Escape'); await sleep(300);}
await d.settle().catch(()=>{});
console.log('after menus', await stats());
await d.ev(() => { const w = window.__world; w.run(async () => { await w.battle('crab2'); }); });
await page.waitForFunction(() => window.__battle?.scene.isActive());
await sleep(800);
const bs = () => d.ev(() => ({ tex: Object.keys(window.__game.textures.list).length, kids: window.__battle.children.list.length, layer: window.__battle.ui.layer.list.length }));
console.log('battle start', await bs());
for (let i = 0; i < 40; i++) await d.ev(() => window.__battle.renderUI());
console.log('after 40 renderUI', await bs());
await d.fight(null);
console.log('after fight', await stats());
console.log(errors); await b.close();
