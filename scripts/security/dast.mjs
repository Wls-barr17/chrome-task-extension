/**
 * Pruebas dinámicas de seguridad sobre dist/: tráfico de red, CSP efectiva, aislamiento
 * frente a páginas web, mensajería y contenido del almacenamiento.
 * Uso: npm run security
 */
import { chromium } from '@playwright/test';
import { mkdtempSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dist = join(import.meta.dirname, '../../dist');
const results = [];
const check = (name, ok, info = '') => {
  results.push([ok ? 'PASS' : 'FAIL', name, info]);
};

// Página "maliciosa" local que intenta abusar de la extensión.
const srv = createServer((q, r) => {
  r.setHeader('content-type', 'text/html');
  r.end('<!doctype html><title>evil</title><p>evil');
}).listen(0);
const port = srv.address().port;

const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'dast-')), {
  channel: 'chromium',
  headless: true,
  args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
});
let [sw] = ctx.serviceWorkers();
if (!sw) sw = await ctx.waitForEvent('serviceworker');
const id = sw.url().split('/')[2];
const ext = `chrome-extension://${id}`;

// 1) Tráfico: todo lo que piden las páginas de la extensión.
const external = [];
ctx.on('request', (req) => {
  const u = req.url();
  if (
    !u.startsWith('chrome-extension://') &&
    !u.startsWith('data:') &&
    !u.startsWith(`http://localhost:${port}`) &&
    !u.startsWith(`http://127.0.0.1:${port}`) &&
    !u.startsWith('chrome://') &&
    !u.startsWith('blob:') &&
    u !== 'about:blank'
  )
    external.push(u);
});
const p = await ctx.newPage();
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
await p.goto(`${ext}/welcome.html`);
await p.waitForTimeout(1500);
await p.goto(`${ext}/newtab.html`);
await p.locator('.empty-sheet').waitFor();
// Arranca vacía: se añade una columna con un enlace para recorrer todas las pantallas.
await p.evaluate(async () => {
  const g = await chrome.storage.local.get('tessera:data');
  const d = g['tessera:data'];
  d.sheets[0].columns = [
    {
      id: 'c1',
      title: 'C',
      width: 'normal',
      collapsed: false,
      cells: [{ id: 'a', title: 'GitHub', url: 'https://github.com/', icon: { kind: 'favicon' } }],
    },
  ];
  await chrome.storage.local.set({ 'tessera:data': d, 'tessera:writer': 'x' });
});
await p.reload();
await p.locator('.column').first().waitFor();
// Abrir ajustes, todas las pestañas, el selector de emoji y la búsqueda para cargar todo el código perezoso.
await p.locator('.topbar-actions .btn').nth(2).click();
for (const t of ['bg', 'tab', 'data', 'more', 'look']) {
  await p.locator(`#ptab-${t}`).click();
  await p.waitForTimeout(400);
}
await p.locator('#ptab-tab').click();
await p.locator('#panel-body .btn', { hasText: 'Emoji' }).click();
await p.locator('emoji-picker').waitFor();
await p.waitForTimeout(1200);
await p.keyboard.press('Escape');
await p.keyboard.press('Escape');
await p.keyboard.press('Control+k');
await p.waitForTimeout(300);
await p.keyboard.press('Escape');
await p.evaluate(async () => {
  const g = await chrome.storage.local.get('tessera:data');
  const d = g['tessera:data'];
  d.settings.background = 'plexus';
  await chrome.storage.local.set({ 'tessera:data': d, 'tessera:writer': 'x' });
});
await p.reload();
await p.locator('.column').first().waitFor();
await p.waitForTimeout(1200);
check('Sin peticiones de red a terceros desde las páginas de la extensión', external.length === 0, external.slice(0, 5).join(', '));
check('Sin errores de JavaScript en las páginas', errors.length === 0, errors.join(' | '));

// 2) CSP efectiva: eval e inline bloqueados en la página de la extensión.
// Nota: el código que inyecta DevTools (CDP) está exento de la CSP, así que se prueba
// con setTimeout(string) y el evento securitypolicyviolation, que sí refleja la política real.
const csp = await p.evaluate(
  () =>
    new Promise((r) => {
      const out = { violations: [] };
      document.addEventListener('securitypolicyviolation', (e) => out.violations.push(e.blockedURI));
      setTimeout('window.__t = 1', 0);
      window.__inl = false;
      const s = document.createElement('script');
      s.textContent = 'window.__inl = true';
      document.head.append(s);
      setTimeout(() => {
        out.eval = window.__t ? 'permitido' : 'bloqueado';
        out.inline = window.__inl ? 'permitido' : 'bloqueado';
        r(out);
      }, 200);
    }),
);
check(
  'CSP bloquea la evaluación dinámica de código (unsafe-eval)',
  csp.eval === 'bloqueado' && csp.violations.includes('eval'),
  csp.violations.join(','),
);
check('CSP bloquea <script> en línea', csp.inline === 'bloqueado');
const remote = await p.evaluate(
  () =>
    new Promise((r) => {
      const s = document.createElement('script');
      s.src = 'https://example.com/x.js';
      s.onload = () => r('cargado');
      s.onerror = () => r('bloqueado');
      document.head.append(s);
    }),
);
check('CSP bloquea scripts remotos', remote === 'bloqueado');

// 3) javascript: guardado a la fuerza en una celda no se ejecuta al hacer clic.
await p.evaluate(async () => {
  const g = await chrome.storage.local.get('tessera:data');
  const d = g['tessera:data'];
  const sheet = d.sheets.find((s) => s.id === d.settings.activeSheetId) ?? d.sheets[0];
  sheet.columns[0].cells.unshift({ id: 'evil', title: 'EVIL', url: 'javascript:window.__pwned=1', icon: { kind: 'favicon' } });
  d.settings.background = 'none';
  await chrome.storage.local.set({ 'tessera:data': d, 'tessera:writer': 'x' });
});
await p.reload();
await p.locator('.column').first().waitFor();
const evilCount = await p.locator('.cell', { hasText: 'EVIL' }).count();
check('Un enlace javascript: inyectado en el almacenamiento se descarta al cargar', evilCount === 0, `celdas EVIL visibles: ${evilCount}`);

// 4) Aislamiento: una web no puede cargar ni mensajear a la extensión.
const web = await ctx.newPage();
await web.goto(`http://127.0.0.1:${port}/`);
const iso = await web.evaluate(async (ext) => {
  const out = {};
  out.chromeRuntime =
    typeof chrome !== 'undefined' && chrome.runtime && typeof chrome.runtime.sendMessage === 'function' ? 'expuesto' : 'no';
  try {
    await fetch(`${ext}/newtab.html`);
    out.fetch = 'leído';
  } catch {
    out.fetch = 'bloqueado';
  }
  out.img = await new Promise((r) => {
    const i = new Image();
    i.onload = () => r('cargado');
    i.onerror = () => r('bloqueado');
    i.src = `${ext}/icons/128.png`;
  });
  out.iframe = await new Promise((r) => {
    const f = document.createElement('iframe');
    f.src = `${ext}/newtab.html`;
    f.onload = () => {
      try {
        r(f.contentDocument ? 'accesible' : 'bloqueado');
      } catch {
        r('bloqueado');
      }
    };
    document.body.append(f);
    setTimeout(() => r('bloqueado'), 3000);
  });
  out.storageLeak = Object.keys(localStorage).filter((k) => k.startsWith('tessera')).length;
  return out;
}, ext);
check('La web no puede leer archivos de la extensión (fetch)', iso.fetch === 'bloqueado');
check('La web no puede cargar recursos (sin web_accessible_resources, anti-fingerprinting)', iso.img === 'bloqueado');
check('La web no puede incrustar el tablero en un iframe', iso.iframe === 'bloqueado');
check('La web no ve los datos de la extensión en su localStorage', iso.storageLeak === 0);
// Intento de mensaje externo: sin externally_connectable no debe existir canal.
const msg = await web.evaluate(async (id) => {
  if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) return 'sin API';
  try {
    await chrome.runtime.sendMessage(id, { type: 'export' });
    return 'respondió';
  } catch (e) {
    return 'rechazado: ' + e.message;
  }
}, id);
check('Mensajes desde una web: no hay canal (sin externally_connectable ni onMessage)', msg !== 'respondió', msg);
// postMessage a la ventana del tablero no hace nada (no hay listener 'message').
const pm = await p.evaluate(
  () =>
    new Promise((r) => {
      window.postMessage({ type: 'import', data: 'x' }, '*');
      setTimeout(() => r(document.querySelectorAll('.modal').length), 300);
    }),
);
check('postMessage no dispara acciones en el tablero', pm === 0);

// 5) Almacenamiento: nada parecido a credenciales.
const stored = await p.evaluate(async () => JSON.stringify(await chrome.storage.local.get(null)) + JSON.stringify({ ...localStorage }));
check('No se guardan tokens, contraseñas ni claves', !/password|token|secret|api[_-]?key|authorization|cookie/i.test(stored));

await ctx.close();
srv.close();
for (const [s, n, i] of results) console.log(`${s}  ${n}${i ? '  [' + i + ']' : ''}`);
process.exit(results.some((r) => r[0] === 'FAIL') ? 1 : 0);
