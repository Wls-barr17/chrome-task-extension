/**
 * Graba el video pitch (pitch.html) para el README:
 *   store-assets/<lang>/pitch.gif   960×540, se reproduce solo dentro del README
 *   store-assets/<lang>/pitch.mp4   1280×720, si hay ffmpeg (variable FFMPEG o ffmpeg en el PATH)
 * Uso: npm run pitch -- [en|es]
 */
import { chromium } from '@playwright/test';
import gifenc from 'gifenc';
import { PNG } from 'pngjs';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { GIFEncoder, quantize, applyPalette } = gifenc;
const root = join(import.meta.dirname, '..');
const dist = join(root, 'dist');
// Nunca publicar ni fotografiar los fondos personales (carpeta personal/, solo local).
if (existsSync(join(dist, 'personal'))) {
  console.error('dist/ incluye personal/. Compila con: npm run build -- --mode public');
  process.exit(1);
}
const lang = process.argv[2] ?? 'en';
const out = join(root, 'store-assets', lang);
mkdirSync(out, { recursive: true });

async function open(viewport, recordVideo) {
  const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'tessera-pitch-')), {
    channel: 'chromium',
    headless: true,
    locale: lang,
    viewport,
    deviceScaleFactor: 1,
    recordVideo,
    args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`, `--lang=${lang}`],
  });
  let [sw] = ctx.serviceWorkers();
  if (!sw) sw = await ctx.waitForEvent('serviceworker');
  const id = sw.url().split('/')[2];
  // La extensión abre su bienvenida al instalarse: se cierra para grabar solo el pitch.
  await new Promise((r) => setTimeout(r, 500));
  for (const p of ctx.pages()) await p.close();
  const page = await ctx.newPage();
  await page.goto(`chrome-extension://${id}/pitch.html`);
  return { ctx, page };
}
const done = (page) => page.evaluate(() => window.__pitchDone === true);

// ---------- 1. MP4 a 1280×720 (cuadros exactos + ffmpeg) ----------
const ffmpeg = process.env.FFMPEG || 'ffmpeg';
if (spawnSync(ffmpeg, ['-version']).status === 0) {
  const dir = mkdtempSync(join(tmpdir(), 'tessera-frames-'));
  const { ctx, page } = await open({ width: 1280, height: 720 });
  const list = [];
  const start = Date.now();
  let n = 0;
  let last = 0;
  while (!(await done(page)) && Date.now() - start < 120_000) {
    const t = Date.now() - start;
    const name = `f${String(n++).padStart(5, '0')}.jpg`;
    writeFileSync(join(dir, name), await page.screenshot({ type: 'jpeg', quality: 92, animations: 'allow' }));
    if (list.length) list.push(`duration ${((t - last) / 1000).toFixed(3)}`);
    list.push(`file '${name}'`);
    last = t;
  }
  const lastFile = list.at(-1);
  list.push('duration 1.5', lastFile); // con concat, el último cuadro debe repetirse para que dure
  await ctx.close();
  writeFileSync(join(dir, 'list.txt'), list.join(String.fromCharCode(10)));
  const mp4 = join(out, 'pitch.mp4');
  const r = spawnSync(
    ffmpeg,
    [
      '-y',
      '-loglevel',
      'error',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      'list.txt',
      '-vf',
      'fps=30,format=yuv420p',
      '-c:v',
      'libx264',
      '-crf',
      '22',
      '-preset',
      'slow',
      '-movflags',
      '+faststart',
      mp4,
    ],
    { cwd: dir },
  );
  rmSync(dir, { recursive: true, force: true });
  if (r.status === 0) console.log(`✓ ${mp4} (${n} cuadros)`);
  else console.log('✗ ffmpeg falló:', r.stderr?.toString());
} else {
  console.log('· MP4 omitido: no se encontró ffmpeg (define FFMPEG=/ruta/a/ffmpeg)');
}

// ---------- 2. GIF a 960×540 ----------
{
  const FRAME_MS = 100;
  const { ctx, page } = await open({ width: 960, height: 540 });
  const frames = [];
  const start = Date.now();
  while (!(await done(page)) && Date.now() - start < 120_000) {
    const t0 = Date.now();
    frames.push({ buf: await page.screenshot({ animations: 'allow' }), t: t0 - start });
    const left = FRAME_MS - (Date.now() - t0);
    if (left > 0) await page.waitForTimeout(left);
  }
  await ctx.close();

  const decoded = frames.map((f) => PNG.sync.read(f.buf));
  const { width, height } = decoded[0];
  const step = Math.ceil(decoded.length / 30);
  const samples = decoded.filter((_, i) => i % step === 0);
  const pool = new Uint8Array(samples.length * width * height * 4);
  samples.forEach((p, i) => pool.set(p.data, i * width * height * 4));
  const palette = quantize(pool, 255, { format: 'rgb565' });
  const TRANSPARENT = palette.length;
  palette.push([255, 0, 255]);
  const gif = GIFEncoder();
  let prev = null;
  decoded.forEach((p, i) => {
    const index = applyPalette(p.data, palette.slice(0, TRANSPARENT), 'rgb565');
    let frameIndex = index;
    if (prev) {
      // Solo los píxeles que cambian; el resto queda transparente y el GIF pesa mucho menos.
      frameIndex = new Uint8Array(index.length);
      for (let k = 0; k < index.length; k++) frameIndex[k] = index[k] === prev[k] ? TRANSPARENT : index[k];
    }
    const next = frames[i + 1]?.t ?? frames[i].t + 1500;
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
  const file = join(out, 'pitch.gif');
  writeFileSync(file, gif.bytes());
  console.log(
    `✓ ${file} (${frames.length} cuadros, ${(frames.at(-1).t / 1000).toFixed(1)} s, ${(gif.bytes().length / 1024 / 1024).toFixed(1)} MB)`,
  );
}
