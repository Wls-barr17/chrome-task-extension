/**
 * Prepara public/ antes de dev y build:
 *  - copia las 5 fuentes (.woff2, solo latino) a public/fonts
 *  - copia los datos de emojis a public/emoji (selector sin conexión)
 *  - genera public/_locales/<idioma>/messages.json desde src/i18n/messages.ts
 *  - genera los íconos PNG de 16, 32, 48 y 128 px
 */
import { copyFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
const nm = join(root, 'node_modules');

function copy(from, to) {
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
}

// ---------- fuentes ----------
const fonts = [
  ['@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', 'inter-latin-wght-normal.woff2'],
  ...['roboto', 'poppins', 'jetbrains-mono', 'merriweather', 'space-grotesk', 'nunito', 'orbitron'].flatMap((f) =>
    [400, 700].map((w) => [`@fontsource/${f}/files/${f}-latin-${w}-normal.woff2`, `${f}-latin-${w}-normal.woff2`]),
  ),
];
for (const [src, name] of fonts) copy(join(nm, src), join(pub, 'fonts', name));

// ---------- emojis ----------
copy(join(nm, 'emoji-picker-element-data/es/cldr/data.json'), join(pub, 'emoji/es.json'));
copy(join(nm, 'emoji-picker-element-data/en/emojibase/data.json'), join(pub, 'emoji/en.json'));

// ---------- _locales ----------
const { messages } = await import('../src/i18n/messages.ts');
for (const lang of ['es', 'en']) {
  const out = {};
  for (const [key, val] of Object.entries(messages)) {
    out[key] = { message: val[lang].replace(/\$(?!\d)/g, '$$$$') };
  }
  const dir = join(pub, '_locales', lang);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'messages.json'), JSON.stringify(out, null, 2) + '\n');
}

// ---------- íconos ----------
const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bits
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Distancia con signo a un rectángulo redondeado (negativa adentro). */
function roundRect(px, py, x, y, w, h, r) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const qx = Math.abs(px - cx) - (w / 2 - r);
  const qy = Math.abs(py - cy) - (h / 2 - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function drawIcon(size) {
  const ss = 4; // supermuestreo para bordes suaves
  const out = Buffer.alloc(size * size * 4);
  const a = [0x3b, 0x6f, 0xe0];
  const b = [0x8b, 0x7c, 0xf6];
  // En 16 px el margen es menor para que se lea.
  const pad = size <= 16 ? 0 : size * 0.06;
  const box = size - pad * 2;
  const gap = box * (size <= 16 ? 0.12 : 0.09);
  const inner = box * (size <= 16 ? 0.16 : 0.2);
  const tile = (box - inner * 2 - gap) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0,
        g = 0,
        bl = 0,
        al = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const px = x + (sx + 0.5) / ss;
          const py = y + (sy + 0.5) / ss;
          if (roundRect(px, py, pad, pad, box, box, box * 0.22) > 0) continue;
          const t = (px + py) / (2 * size);
          let c = a.map((v, i) => v + (b[i] - v) * t);
          for (let i = 0; i < 4; i++) {
            const tx = pad + inner + (i % 2) * (tile + gap);
            const ty = pad + inner + Math.floor(i / 2) * (tile + gap);
            if (roundRect(px, py, tx, ty, tile, tile, tile * 0.25) <= 0) {
              const alpha = i === 3 ? 0.55 : 0.95;
              c = c.map((v) => v + (255 - v) * alpha);
            }
          }
          r += c[0];
          g += c[1];
          bl += c[2];
          al += 255;
        }
      }
      const n = ss * ss;
      const o = (y * size + x) * 4;
      const cov = al / n;
      out[o] = cov ? Math.round(r / (al / 255)) : 0;
      out[o + 1] = cov ? Math.round(g / (al / 255)) : 0;
      out[o + 2] = cov ? Math.round(bl / (al / 255)) : 0;
      out[o + 3] = Math.round(cov);
    }
  }
  return encodePng(size, out);
}

mkdirSync(join(pub, 'icons'), { recursive: true });
for (const s of [16, 32, 48, 128]) {
  const file = join(pub, 'icons', `${s}.png`);
  if (!existsSync(file) || process.argv.includes('--icons')) writeFileSync(file, drawIcon(s));
}
// Imágenes grandes para la ficha de la tienda.
const storeDir = join(root, 'store-assets');
mkdirSync(storeDir, { recursive: true });
if (!existsSync(join(storeDir, 'icon-128.png')) || process.argv.includes('--icons')) {
  writeFileSync(join(storeDir, 'icon-128.png'), drawIcon(128));
  writeFileSync(join(storeDir, 'icon-512.png'), drawIcon(512));
}

console.log('public/ listo: fuentes, emojis, _locales e íconos.');
