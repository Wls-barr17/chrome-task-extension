/**
 * Pack opcional de fondos personales: HIMYM, Barney y Peralta.
 * Las imágenes NO están en el repo (tienen derechos de autor): este script las descarga
 * de sus fuentes originales a personal/, que git ignora, y las añade a personal/backgrounds.json.
 * Después: npm run build y recarga la extensión. Solo para uso personal.
 *
 * Uso: npm run backgrounds:sitcoms
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const dir = join(import.meta.dirname, '..', 'personal');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36';

const PACK = [
  {
    entry: {
      id: 'barney',
      name: 'Barney',
      image: 'barney.jpg',
      fit: 'contain',
      align: 0.5,
      background: 'auto',
      crop: { x: 0, y: 0.16, w: 1, h: 0.66 },
      pixel: 0,
      twinkle: false,
      fx: 'none',
    },
    url: 'https://favim.com/pd/p/orig/2019/02/04/wallpaper-himym-how-i-met-your-mother-Favim.com-6865323.jpg',
    referer: 'https://favim.com/image/6865323/',
  },
  {
    entry: { id: 'himym', name: 'HIMYM', image: 'himym.jpg', fit: 'cover', pixel: 0, twinkle: false, fx: 'none' },
    url: 'https://wallpapercat.com/w/full/c/3/e/744690-2560x1703-desktop-hd-how-i-met-your-mother-background-image.jpg',
    referer: 'https://wallpapercat.com/how-i-met-your-mother-wallpapers',
  },
  {
    entry: { id: 'peralta', name: 'Peralta', image: 'peralta.jpg', fit: 'cover', align: 0.62, pixel: 0, twinkle: false, fx: 'none' },
    url: 'https://images8.alphacoders.com/103/1035288.jpg',
    referer: 'https://wall.alphacoders.com/big.php?i=1035288',
  },
];

mkdirSync(dir, { recursive: true });
const listPath = join(dir, 'backgrounds.json');
let list = [];
if (existsSync(listPath)) {
  try {
    list = JSON.parse(readFileSync(listPath, 'utf8'));
  } catch {
    console.error('personal/backgrounds.json no es JSON válido; corrígelo o bórralo.');
    process.exit(1);
  }
}

const isImage = (buf) =>
  buf.length > 1000 &&
  ((buf[0] === 0xff && buf[1] === 0xd8) || buf.subarray(1, 4).toString() === 'PNG' || buf.subarray(8, 12).toString() === 'WEBP');

/** Descarga con fetch y, si el sitio lo bloquea, con curl (incluido en Windows, macOS y Linux). */
async function download(url, referer, file) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Referer: referer } });
    const buf = Buffer.from(await r.arrayBuffer());
    if (r.ok && isImage(buf)) return (writeFileSync(file, buf), true);
  } catch {
    /* probar con curl */
  }
  const c = spawnSync('curl', ['-sL', '--max-time', '120', '-A', UA, '-H', `Referer: ${referer}`, url], { maxBuffer: 64 << 20 });
  if (c.status === 0 && isImage(c.stdout)) return (writeFileSync(file, c.stdout), true);
  return false;
}

let ok = 0;
for (const { entry, url, referer } of PACK) {
  const file = join(dir, entry.image);
  if (!existsSync(file)) {
    if (!(await download(url, referer, file))) {
      console.warn(`✗ ${entry.name}: no se pudo descargar. Bájala a mano a personal/${entry.image} desde ${referer}`);
      continue;
    }
  }
  list = [...list.filter((b) => b.id !== entry.id), entry];
  ok++;
  console.log(`✓ ${entry.name}`);
}
writeFileSync(listPath, JSON.stringify(list, null, 2) + '\n');
console.log(`\n${ok}/${PACK.length} fondos listos en personal/. Ahora: npm run build y recarga la extensión.`);
