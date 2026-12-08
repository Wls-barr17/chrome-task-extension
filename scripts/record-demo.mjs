/**
 * Graba un ciclo completo de la demo animada de la página de bienvenida y lo guarda como GIF
 * para el README (store-assets/<lang>/demo.gif).
 * Uso: npm run build && node scripts/record-demo.mjs [en|es]
 */
import { chromium } from '@playwright/test';
import gifenc from 'gifenc';
import { PNG } from 'pngjs';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { GIFEncoder, quantize, applyPalette } = gifenc;
const root = join(import.meta.dirname, '..');
const dist = join(root, 'dist');
const lang = process.argv[2] ?? 'en';
const out = join(root, 'store-assets', lang);
mkdirSync(out, { recursive: true });

const FRAME_MS = 100;
const MAX_MS = 60_000;

const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'tessera-demo-')), {
  channel: 'chromium',
  headless: true,
  locale: lang,
  viewport: { width: 1320, height: 820 },
  deviceScaleFactor: 1,
  args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`, `--lang=${lang}`],
});
let [sw] = ctx.serviceWorkers();
if (!sw) sw = await ctx.waitForEvent('serviceworker');
const id = sw.url().split('/')[2];
const page = await ctx.newPage();
await page.goto(`chrome-extension://${id}/welcome.html`);
const demo = page.locator('.demo');
await demo.waitFor();
await demo.scrollIntoViewIfNeeded();

// Se graba desde el capítulo 1 hasta que la demo vuelve a empezar.
const chapter = () => page.locator('.chapter.on .chapter-n').textContent();
const frames = [];
const start = Date.now();
let sawLast = false;
for (;;) {
  const t0 = Date.now();
  frames.push({ buf: await demo.screenshot({ animations: 'allow' }), t: t0 - start });
  const ch = await chapter();
  if (ch === '6') sawLast = true;
  if ((sawLast && ch === '1') || t0 - start > MAX_MS) break;
  const left = FRAME_MS - (Date.now() - t0);
  if (left > 0) await page.waitForTimeout(left);
}
await ctx.close();
frames.pop(); // el último ya es el capítulo 1 otra vez
console.log(`${frames.length} cuadros en ${(frames.at(-1).t / 1000).toFixed(1)} s`);

// Paleta común (muestras repartidas por todo el ciclo) para que el diff entre cuadros sea exacto.
const decoded = frames.map((f) => PNG.sync.read(f.buf));
const { width, height } = decoded[0];
const samples = decoded.filter((_, i) => i % Math.ceil(decoded.length / 24) === 0);
const pool = new Uint8Array(samples.length * width * height * 4);
samples.forEach((p, i) => pool.set(p.data, i * width * height * 4));
const palette = quantize(pool, 255, { format: 'rgb565' });
const TRANSPARENT = palette.length; // índice extra para "sin cambios"
palette.push([255, 0, 255]);

const gif = GIFEncoder();
let prev = null;
decoded.forEach((p, i) => {
  const index = applyPalette(p.data, palette.slice(0, TRANSPARENT), 'rgb565');
  let frameIndex = index;
  if (prev) {
    // Solo se dibujan los píxeles que cambian: el resto queda transparente y el GIF pesa mucho menos.
    frameIndex = new Uint8Array(index.length);
    for (let k = 0; k < index.length; k++) frameIndex[k] = index[k] === prev[k] ? TRANSPARENT : index[k];
  }
  const next = frames[i + 1]?.t ?? frames[i].t + FRAME_MS;
  gif.writeFrame(frameIndex, width, height, {
    palette,
    delay: Math.max(20, next - frames[i].t),
    transparent: !!prev,
    transparentIndex: TRANSPARENT,
    dispose: 1,
    repeat: 0,
  });
  prev = index;
});
gif.finish();
const file = join(out, 'demo.gif');
writeFileSync(file, gif.bytes());
console.log(`✓ ${file} (${width}×${height}, ${(gif.bytes().length / 1024 / 1024).toFixed(1)} MB)`);
