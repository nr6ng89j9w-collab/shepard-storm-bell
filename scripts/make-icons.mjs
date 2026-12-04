// Generates the app icons (a pixel-art storm bell) as PNGs with no dependencies.
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
const art = [
  '................',
  '.......MM.......',
  '......GGGG......',
  '.....GGGGGG.....',
  '....GGgGGGGG....',
  '....GgGGGGGG....',
  '....GgGGGGPG....',
  '...GGgGGGGGGG...',
  '...GGgGGGGGGG...',
  '..GGGGGGGGGGGG..',
  '..DDDDDDDDDDDD..',
  '.......DD.......',
  '................',
  '..s..s....s..s..',
  '................',
  '................',
];
const C = { '.': [14, 18, 48], M: [106, 106, 116], G: [200, 150, 62], g: [240, 200, 110], D: [122, 84, 32], P: [255, 242, 192], s: [255, 215, 106] };
const crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } let x = 0xffffffff; for (const v of b) x = t[(x ^ v) & 255] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
function png(size) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  const s = size / 16;
  for (let y = 0; y < size; y++) { raw[y * (size * 3 + 1)] = 0; for (let x = 0; x < size; x++) { const ch = art[Math.floor(y / s)][Math.floor(x / s)]; const [r, g, b] = C[ch]; const o = y * (size * 3 + 1) + 1 + x * 3; raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; } }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
mkdirSync('public/icons', { recursive: true });
for (const n of [180, 192, 512]) writeFileSync(`public/icons/icon-${n}.png`, png(n));
console.log('icons written');
