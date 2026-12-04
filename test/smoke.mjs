import { launch, Driver, sleep } from './lib.mjs';
const url = process.argv[2] || 'http://localhost:5173/';
const { b, page, errors } = await launch({ url, viewport: { width: 844, height: 390 }, dpr: 2 });
const d = new Driver(page, { shots: 'test-output/shots' });
try {
  await d.shot('title');
  await d.tapLabel('title', 'New Game');
  await sleep(1500);
  await d.shot('prologue-start');
  await d.settle();
  await d.shot('prologue-free');
  await d.goto(7, 10);
  await d.shot('after-drake');
  await d.goto(7, 6);
  await d.settle();
  await sleep(500);
  console.log(await d.world());
  await d.shot('gym');
} catch (e) { console.log('ERR', e.message); await d.shot('error'); }
console.log('errors:', errors);
await b.close();
