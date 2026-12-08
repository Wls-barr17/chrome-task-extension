/**
 * Capturas de 1280×800 para la ficha de la tienda (store-assets/).
 * Uso: npm run build && node scripts/screenshots.mjs [es|en]
 */
import { chromium } from '@playwright/test';
import { mkdtempSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const dist = join(root, 'dist');
// Nunca publicar ni fotografiar los fondos personales (carpeta personal/, solo local).
if (existsSync(join(dist, 'personal'))) {
  console.error('dist/ incluye personal/. Compila con: npm run build -- --mode public');
  process.exit(1);
}
const lang = process.argv[2] ?? 'es';
const out = join(root, 'store-assets', lang);
mkdirSync(out, { recursive: true });

const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'tessera-shots-')), {
  channel: 'chromium',
  headless: true,
  locale: lang,
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 1,
  args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`, `--lang=${lang}`],
});
let [sw] = ctx.serviceWorkers();
if (!sw) sw = await ctx.waitForEvent('serviceworker');
const id = sw.url().split('/')[2];
const page = await ctx.newPage();
await page.goto(`chrome-extension://${id}/newtab.html`);
await page.locator('.empty-sheet').waitFor();
await page.waitForTimeout(400);
await page.screenshot({ path: join(out, '0-first-run.png') });
console.log('✓ 0-first-run');

// Tablero de demostración con datos realistas.
const es = lang === 'es';
await page.evaluate(async (es) => {
  const cell = (url, title, icon) => ({ id: crypto.randomUUID(), url, title, icon: icon ?? { kind: 'letter', color: '' } });
  const L = (color) => ({ kind: 'letter', color });
  const E = (value) => ({ kind: 'emoji', value });
  const col = (title, emoji, color, cells, width = 'normal') => ({
    id: crypto.randomUUID(),
    title,
    emoji,
    color,
    width,
    collapsed: false,
    cells,
  });
  const s1 = crypto.randomUUID();
  const data = {
    schemaVersion: 1,
    settings: {
      theme: 'light',
      font: 'inter',
      fontSize: 15,
      density: 'comfy',
      cellShape: 'rect',
      showDomain: true,
      showIcons: true,
      showTitles: true,
      openInNewTab: false,
      activeSheetId: s1,
    },
    sheets: [
      {
        id: s1,
        name: es ? 'Trabajo' : 'Work',
        emoji: '💼',
        columns: [
          col(es ? 'Desarrollo' : 'Dev', '💻', '#3B6FE0', [
            cell('https://github.com/', 'GitHub', L('#24292f')),
            cell('https://vercel.com/', 'Vercel', L('#111111')),
            cell('https://developer.mozilla.org/', 'MDN Web Docs', L('#1b5ad6')),
            cell('https://stackoverflow.com/', 'Stack Overflow', L('#f48024')),
            cell('https://vite.dev/', 'Vite', L('#8b5cf6')),
            cell('https://www.typescriptlang.org/', 'TypeScript', L('#3178c6')),
          ]),
          col(es ? 'Diseño' : 'Design', '🎨', '#E08A6B', [
            cell('https://figma.com/', 'Figma', L('#a259ff')),
            cell('https://dribbble.com/', 'Dribbble', L('#ea4c89')),
            cell('https://coolors.co/', 'Coolors', L('#0066ff')),
            cell('https://fonts.google.com/', 'Google Fonts', L('#1a73e8')),
            cell('https://unsplash.com/', 'Unsplash', L('#111111')),
          ]),
          col(es ? 'Noticias' : 'News', '📰', '#2E9E6B', [
            cell('https://www.bbc.com/', 'BBC', L('#bb1919')),
            cell('https://elpais.com/', 'El País', L('#0a3a6b')),
            cell('https://news.ycombinator.com/', 'Hacker News', L('#ff6600')),
            cell('https://www.theverge.com/', 'The Verge', L('#5200ff')),
          ]),
          col(es ? 'Equipo' : 'Team', '👥', '#D9A441', [
            cell('https://calendar.google.com/', es ? 'Calendario' : 'Calendar', E('📅')),
            cell('https://mail.google.com/', es ? 'Correo' : 'Mail', E('✉️')),
            cell('https://slack.com/', 'Slack', L('#4a154b')),
            cell('https://notion.so/', 'Notion', L('#111111')),
            cell('https://linear.app/', 'Linear', L('#5e6ad2')),
          ]),
          col(es ? 'Aprender' : 'Learn', '📚', '#8B7CF6', [
            cell('https://web.dev/', 'web.dev', L('#1a73e8')),
            cell('https://css-tricks.com/', 'CSS-Tricks', L('#e2445c')),
            cell('https://javascript.info/', 'JavaScript.info', L('#dd9933')),
          ]),
          col(es ? 'Herramientas' : 'Tools', '🧰', '#2A9BB5', [
            cell('https://regex101.com/', 'Regex101', L('#2e7d32')),
            cell('https://caniuse.com/', 'Can I use', L('#c35b1b')),
            cell('https://bundlephobia.com/', 'Bundlephobia', L('#455a64')),
          ]),
        ],
      },
      { id: crypto.randomUUID(), name: es ? 'Estudio' : 'Study', emoji: '🎓', columns: [] },
      { id: crypto.randomUUID(), name: es ? 'Ocio' : 'Fun', emoji: '🎮', columns: [] },
    ],
  };
  // Letras sin color usan el del dominio.
  for (const s of data.sheets)
    for (const c of s.columns) for (const x of c.cells) if (x.icon.kind === 'letter' && !x.icon.color) x.icon = { kind: 'favicon' };
  await chrome.storage.local.set({ 'tessera:data': data, 'tessera:writer': 'shots' });
}, es);

async function shot(name, setup, wait = 300) {
  await page.reload();
  await page.locator('.column').first().waitFor();
  if (setup) await setup();
  await page.waitForTimeout(wait);
  await page.screenshot({ path: join(out, `${name}.png`) });
  console.log('✓', name);
}
const setTheme = (theme, extra = {}) =>
  page.evaluate(
    async ({ theme, extra }) => {
      const got = await chrome.storage.local.get('tessera:data');
      const d = got['tessera:data'];
      Object.assign(d.settings, { theme }, extra);
      await chrome.storage.local.set({ 'tessera:data': d, 'tessera:writer': 'shots' });
    },
    { theme, extra },
  );
const plain = { background: 'none', showClock: false };
const openSettings = async (tab) => {
  await page.locator('.topbar-actions .btn').nth(2).click();
  await page.locator('#panel-body').waitFor();
  if (tab) await page.locator(`#ptab-${tab}`).click();
};

await setTheme('light', plain);
await shot('1-light');
await setTheme('dark', { ...plain, font: 'roboto' });
await shot('2-dark');
await setTheme('dark', { background: 'synthwave', bgPalette: 'green', showClock: true, font: 'spacegrotesk' });
await shot('3-bg-synthwave', null, 1500);
await setTheme('dark', { background: 'globe', bgPalette: 'blue', showClock: true, font: 'inter' });
await shot('4-bg-globe', null, 1500);
await setTheme('dark', { background: 'cubes', bgPalette: 'red', showClock: false, cellShape: 'card' });
await shot('5-bg-cubes', null, 1500);
await setTheme('dark', { background: 'aurora', bgPalette: 'yellow', showClock: true, cellShape: 'rect', font: 'nunito' });
await shot('6-bg-aurora', null, 1500);
await setTheme('dark', { background: 'rain', bgPalette: 'yellow', showClock: true, cellShape: 'rect', font: 'inter', bgDim: 10 });
await shot('12-bg-rain', null, 2500);
await setTheme('dark', { background: 'sirens', bgPalette: 'blue', showClock: false, bgDim: 10 });
await shot('13-bg-sirens', null, 1500);
await setTheme('custom', {
  ...plain,
  font: 'spacegrotesk',
  customTheme: { base: 'dark', bg: '#0b0f0c', surface: '#141c17', text: '#e6f5ea', accent: '#2ee88a' },
});
await shot('7-custom-theme', () => openSettings());
// Fondo propio: un degradado generado aquí mismo hace de foto.
await page.evaluate(async () => {
  const c = new OffscreenCanvas(1600, 1000);
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 1600, 1000);
  g.addColorStop(0, '#ff7a45');
  g.addColorStop(0.5, '#c8326b');
  g.addColorStop(1, '#1d1a5c');
  x.fillStyle = g;
  x.fillRect(0, 0, 1600, 1000);
  x.fillStyle = 'rgba(255,255,255,.85)';
  x.beginPath();
  x.arc(1150, 640, 170, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = '#120f2e';
  x.beginPath();
  x.moveTo(0, 1000);
  for (let i = 0; i <= 16; i++) x.lineTo(i * 100, 760 - Math.abs(Math.sin(i * 1.7)) * 260);
  x.lineTo(1600, 1000);
  x.fill();
  const blob = await c.convertToBlob({ type: 'image/jpeg', quality: 0.85 });
  const url = await new Promise((r) => {
    const fr = new FileReader();
    fr.onload = () => r(fr.result);
    fr.readAsDataURL(blob);
  });
  await chrome.storage.local.set({ 'tessera:wallpaper': url });
});
await setTheme('dark', { background: 'image', showClock: true, bgDim: 15, font: 'inter' });
await shot('8-wallpaper', null, 600);
await setTheme('dark', { background: 'plexus', bgPalette: 'purple', showClock: false });
await shot('9-settings-backgrounds', () => openSettings('bg'), 1200);
await setTheme('light', { ...plain, tabTitle: es ? 'Mi tablero' : 'My board', tabIcon: { kind: 'emoji', value: '🚀' } });
await shot('10-settings-tab', () => openSettings('tab'));
await setTheme('light', { ...plain, tabTitle: '', tabIcon: { kind: 'default' } });
await shot('11-import', async () => {
  await page.evaluate(async (es) => {
    const [root] = await chrome.bookmarks.getTree();
    const bar = root.children[0];
    for (const [name, n] of [
      [es ? 'Trabajo' : 'Work', 4],
      [es ? 'Recetas' : 'Recipes', 6],
      [es ? 'Viajes' : 'Travel', 3],
    ]) {
      const f = await chrome.bookmarks.create({ parentId: bar.id, title: name });
      for (let i = 0; i < n; i++)
        await chrome.bookmarks.create({ parentId: f.id, title: `${name} ${i + 1}`, url: `https://example.com/${name}/${i}` });
    }
  }, es);
  await page.evaluate(() => (location.search = '?import=1'));
  await page.locator('.import-tree .tree-label').first().waitFor();
  await page.locator('.import-tree input[type=checkbox]').nth(3).check();
});

await setTheme('light', plain);
await shot('edit-mode', async () => {
  await page.keyboard.press('e');
  await page.locator('.cell-link').first().click({ button: 'right' });
});

await ctx.close();

// ---------- extra: bienvenida, modo edición e imagen promocional ----------
const ctx2 = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'tessera-shots2-')), {
  channel: 'chromium',
  headless: true,
  locale: lang,
  viewport: { width: 1280, height: 800 },
  args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`, `--lang=${lang}`],
});
let [sw2] = ctx2.serviceWorkers();
if (!sw2) sw2 = await ctx2.waitForEvent('serviceworker');
const id2 = sw2.url().split('/')[2];
const p2 = await ctx2.newPage();
await p2.goto(`chrome-extension://${id2}/welcome.html`);
await p2.locator('h1').waitFor();
await p2.waitForTimeout(1500);
await p2.screenshot({ path: join(out, 'welcome.png'), fullPage: true });
await p2.screenshot({ path: join(out, 'welcome-hero.png') });
console.log('✓ welcome');

const icon = (await import('node:fs')).readFileSync(join(root, 'store-assets', 'icon-128.png')).toString('base64');
const promo = await ctx2.newPage();
await promo.setViewportSize({ width: 440, height: 280 });
await promo.setContent(`<!doctype html><html><head><style>
@font-face{font-family:SG;font-weight:700;src:url(chrome-extension://${id2}/fonts/space-grotesk-latin-700-normal.woff2)}@font-face{font-family:Inter;src:url(chrome-extension://${id2}/fonts/inter-latin-wght-normal.woff2)}
body{margin:0;width:440px;height:280px;font-family:Inter,system-ui,sans-serif;background:#1240e0;color:#fff;display:flex;align-items:center;gap:22px;padding:0 34px;box-sizing:border-box}
h1{margin:0 0 8px;font:700 44px SG,Inter,sans-serif;letter-spacing:-1px} p{margin:0;font-size:17px;line-height:1.35;opacity:.95}
img{width:104px;height:104px;filter:drop-shadow(0 6px 16px rgba(0,0,0,.25))}
</style></head><body><img src="data:image/png;base64,${icon}"><div><h1>Tessera</h1><p>${
  es ? 'Tus favoritos en columnas.<br>Gratis, local y sin cuenta.' : 'Your bookmarks in columns.<br>Free, local, no account.'
}</p></div></body></html>`);
await promo.waitForTimeout(300);
await promo.screenshot({ path: join(out, 'promo-440x280.png') });
console.log('✓ promo-440x280');
await ctx2.close();
