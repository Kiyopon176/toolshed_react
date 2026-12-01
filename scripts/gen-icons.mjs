// Generates the PWA PNG icons without native dependencies (tiny PNG encoder + zlib).
// Artwork: a white "shed" (roof + body + door) on a green rounded square.
import fs from 'node:fs';
import zlib from 'node:zlib';

const GREEN_TOP = [42, 140, 114];
const GREEN_BOTTOM = [24, 90, 74];
const ORANGE = [233, 130, 42];

function crc32(buf) {
  let c;
  const table = crc32.table || (crc32.table = Array.from({ length: 256 }, (_, n) => {
    c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  }));
  let crc = 0xffffffff;
  for (const b of buf) crc = table[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function encodePNG(size, pixel) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  const SS = 3; // supersampling for anti-aliasing
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const [pr, pg, pb, pa] = pixel((x + (sx + 0.5) / SS) / size, (y + (sy + 0.5) / SS) / size);
          r += pr * pa; g += pg * pa; b += pb * pa; a += pa;
        }
      }
      const o = y * (size * 4 + 1) + 1 + x * 4;
      raw[o] = a ? Math.round(r / a) : 0;
      raw[o + 1] = a ? Math.round(g / a) : 0;
      raw[o + 2] = a ? Math.round(b / a) : 0;
      raw[o + 3] = Math.round((a / (SS * SS)) * 255);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

function inRoundedRect(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = Math.min(Math.max(x, x0 + r), x1 - r);
  const cy = Math.min(Math.max(y, y0 + r), y1 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

/** Shed glyph in a unit box centred at 0.5,0.5 with given scale. */
function shed(x, y, s) {
  const u = (x - 0.5) / s + 0.5;
  const v = (y - 0.5) / s + 0.5;
  // roof triangle: apex (0.5,0.12), base y=0.46 from 0.08..0.92
  const roof = v >= 0.12 && v <= 0.46 && Math.abs(u - 0.5) <= ((v - 0.12) / 0.34) * 0.42;
  const body = u >= 0.18 && u <= 0.82 && v >= 0.44 && v <= 0.88;
  const door = u >= 0.42 && u <= 0.58 && v >= 0.62 && v <= 0.88;
  const window = u >= 0.25 && u <= 0.36 && v >= 0.54 && v <= 0.65;
  if (door) return 'door';
  if (window) return 'hole';
  if (roof || body) return 'shed';
  return null;
}

function artwork({ maskable }) {
  return (x, y) => {
    const bg = [...mix(GREEN_TOP, GREEN_BOTTOM, y), 1];
    if (maskable) {
      const part = shed(x, y, 0.56);
      if (part === 'shed') return [255, 255, 255, 1];
      if (part === 'door') return [...ORANGE, 1];
      return bg;
    }
    if (!inRoundedRect(x, y, 0.02, 0.02, 0.98, 0.98, 0.22)) return [0, 0, 0, 0];
    const part = shed(x, y, 0.7);
    if (part === 'shed') return [255, 255, 255, 1];
    if (part === 'door') return [...ORANGE, 1];
    return bg;
  };
}

fs.mkdirSync('public', { recursive: true });
const out = [
  ['pwa-64x64.png', 64, false],
  ['pwa-192x192.png', 192, false],
  ['pwa-512x512.png', 512, false],
  ['maskable-icon-512x512.png', 512, true],
  ['apple-touch-icon-180x180.png', 180, true],
];
for (const [name, size, maskable] of out) {
  fs.writeFileSync(`public/${name}`, encodePNG(size, artwork({ maskable })));
  console.log('wrote', name);
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a8c72"/><stop offset="1" stop-color="#185a4a"/></linearGradient></defs>
  <rect x="1" y="1" width="62" height="62" rx="14" fill="url(#g)"/>
  <path d="M32 10 L55 30 H9 Z" fill="#fff"/>
  <rect x="15" y="28.5" width="34" height="25" fill="#fff"/>
  <rect x="28" y="38" width="8" height="15.5" fill="#e9822a"/>
  <rect x="19" y="34" width="6" height="6" fill="#1f6f5c"/>
</svg>
`;
fs.writeFileSync('public/favicon.svg', svg);
fs.writeFileSync('public/logo.svg', svg);
console.log('wrote favicon.svg');
