import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { expect, test } from './fixtures';

test('al instalar abre la página de bienvenida', async ({ context, extensionId }) => {
  const welcome = context.pages().find((p) => p.url().includes('welcome.html')) ?? (await context.waitForEvent('page'));
  await expect(welcome).toHaveURL(new RegExp(`${extensionId}/welcome.html`));
  await expect(welcome.locator('h1')).toBeVisible();
});

test('primera vez: tablero vacío, sin enlaces de ejemplo, con opción de importar', async ({ context, extensionId }) => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/newtab.html`);
  await expect(page.locator('.empty-sheet')).toBeVisible();
  await expect(page.locator('.column')).toHaveCount(0);
  await expect(page.locator('.cell')).toHaveCount(0);
  await expect(page.locator('.empty-sheet .btn-primary')).toBeVisible();
});

test('crear columna, agregar enlace, editarlo y deshacer un borrado', async ({ board }) => {
  await board.locator('.add-column').click();
  await board.locator('#prompt-form input').fill('Pruebas');
  await board.keyboard.press('Enter');
  await expect(board.locator('.backdrop')).toHaveCount(0);
  const col = board.locator('.column', { hasText: 'Pruebas' });
  await expect(col).toBeVisible();

  await col.locator('.add-link').click();
  await col.locator('.add-form input').fill('example.org');
  await board.keyboard.press('Enter');
  await expect(col.locator('.cell')).toHaveCount(1);
  await expect(col.locator('.cell-title')).toHaveText('Example');

  await col.locator('.cell-link').click({ button: 'right' });
  await board.getByRole('menuitem', { name: /Editar/ }).click();
  await board.locator('#cell-form input').first().fill('Ejemplo');
  await board.getByRole('button', { name: 'Guardar' }).click();
  await expect(col.locator('.cell-title')).toHaveText('Ejemplo');

  await col.locator('.cell-link').click({ button: 'right' });
  await board.getByRole('menuitem', { name: /Borrar/ }).click();
  await expect(col.locator('.cell')).toHaveCount(0);
  await board.keyboard.press('Control+z');
  await expect(col.locator('.cell')).toHaveCount(1);
});

test('los cambios persisten al recargar', async ({ board }) => {
  await board.locator('.column').first().locator('.col-menu-btn').click();
  await board.getByRole('menuitem', { name: /Ancho: ancha/ }).click();
  await expect(board.locator('.column').first()).toHaveClass(/width-wide/);
  await board.waitForTimeout(500); // guardado con retraso de 300 ms
  await board.reload();
  await expect(board.locator('.column').first()).toHaveClass(/width-wide/);
});

test('hojas: límite de 5, Alt+número y renombrar', async ({ board }) => {
  for (let i = 2; i <= 5; i++) {
    await board.locator('.add-sheet').click();
    await board.keyboard.press('Enter');
    await expect(board.locator('.backdrop')).toHaveCount(0);
  }
  await expect(board.locator('.sheet-tab')).toHaveCount(5);
  await expect(board.locator('.add-sheet')).toBeDisabled();
  await expect(board.locator('.sheet-limit-note')).toBeVisible();

  await board.keyboard.press('Alt+1');
  await expect(board.locator('.sheet-tab').first()).toHaveClass(/active/);
  await expect(board.locator('.column')).toHaveCount(3);

  await board.locator('.sheet-btn').first().dblclick();
  await board.locator('.sheet-input').fill('Casa');
  await board.keyboard.press('Enter');
  await expect(board.locator('.sheet-btn').first()).toContainText('Casa');
});

test('tema, fuente y densidad cambian al instante y persisten', async ({ board }) => {
  await board.getByRole('button', { name: /Ajustes/ }).click();
  await board.locator('.theme-card', { hasText: 'Oscuro' }).click();
  await board.locator('.font-opt', { hasText: 'JetBrains Mono' }).click();
  await board.locator('.seg-opt', { hasText: 'Compacta' }).click();
  const html = board.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(html).toHaveAttribute('data-font', 'jetbrains');
  await expect(html).toHaveAttribute('data-density', 'compact');
  const bg = await board.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe('rgb(28, 29, 33)');
  await board.waitForTimeout(500);
  await board.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(html).toHaveAttribute('data-font', 'jetbrains');
});

test('importar carpetas de favoritos como columnas', async ({ board }) => {
  await board.evaluate(async () => {
    const [root] = await chrome.bookmarks.getTree();
    const bar = root.children![0];
    const folder = await chrome.bookmarks.create({ parentId: bar.id, title: 'Herramientas' });
    await chrome.bookmarks.create({ parentId: folder.id, title: 'Vite', url: 'https://vite.dev/' });
    await chrome.bookmarks.create({ parentId: folder.id, title: 'GitHub repetido', url: 'https://github.com/' });
    const sub = await chrome.bookmarks.create({ parentId: folder.id, title: 'Sub' });
    await chrome.bookmarks.create({ parentId: sub.id, title: 'Preact', url: 'https://preactjs.com/' });
  });
  await board.evaluate(() => (location.search = '?import=1'));
  const modal = board.getByRole('dialog', { name: 'Importar favoritos' });
  await modal.locator('.tree-label', { hasText: 'Herramientas' }).locator('input').check();
  await modal.getByRole('button', { name: 'Importar', exact: true }).click();
  const col = board.locator('.column', { hasText: 'Herramientas' });
  await expect(col).toBeVisible();
  // GitHub ya estaba en el tablero: no se repite.
  await expect(col.locator('.cell-title')).toHaveText(['Vite', 'Preact']);
  await expect(board.locator('.toast')).toContainText('1 repetidos');
});

test('buscador Ctrl+K encuentra enlaces de todas las hojas', async ({ board }) => {
  await board.keyboard.press('Control+k');
  await board.locator('.search-input').fill('hub');
  await expect(board.locator('.search-hit').first()).toContainText('GitHub');
  await board.keyboard.press('Escape');
  await expect(board.locator('.search-box')).toHaveCount(0);
});

test('exportar y restaurar respaldo JSON', async ({ board }) => {
  await board.getByRole('button', { name: /Ajustes/ }).click();
  await board.getByRole('tab', { name: 'Datos' }).click();
  const [download] = await Promise.all([board.waitForEvent('download'), board.getByRole('button', { name: /Exportar respaldo/ }).click()]);
  expect(download.suggestedFilename()).toMatch(/^tessera-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const json = JSON.parse(readFileSync((await download.path())!, 'utf8'));
  expect(json.schemaVersion).toBe(1);
  expect(json.sheets[0].columns).toHaveLength(3);

  json.sheets[0].name = 'Restaurada';
  await board
    .locator('input[type=file]')
    .setInputFiles({ name: 'r.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(json)) });
  await expect(board.locator('.sheet-btn').first()).toContainText('Restaurada');

  await board
    .locator('input[type=file]')
    .setInputFiles({ name: 'mal.json', mimeType: 'application/json', buffer: Buffer.from('{"sheets": []}') });
  await expect(board.locator('.toast-error')).toBeVisible();
  await expect(board.locator('.sheet-btn').first()).toContainText('Restaurada');
});

test('modo edición: arrastrar una celda a otra columna', async ({ board }) => {
  await board.keyboard.press('e');
  await expect(board.locator('.app')).toHaveClass(/editing/);
  const first = board.locator('.column').nth(0);
  const second = board.locator('.column').nth(1);
  const title = await first.locator('.cell-title').first().textContent();
  const from = (await first.locator('.cell').first().boundingBox())!;
  const to = (await second.locator('.cell').last().boundingBox())!;
  await board.mouse.move(from.x + 20, from.y + from.height / 2);
  await board.mouse.down();
  // Como una persona: primero un pequeño tirón para que Sortable empiece el arrastre, luego el viaje y una pausa antes de soltar.
  await board.mouse.move(from.x + 30, from.y + from.height / 2 + 6, { steps: 4 });
  await board.waitForTimeout(150);
  await board.mouse.move(to.x + 20, to.y + to.height * 0.8, { steps: 25 });
  await board.waitForTimeout(200);
  await board.mouse.up();
  await expect(second.locator('.cell-title', { hasText: title! })).toHaveCount(1);
  await expect(first.locator('.cell')).toHaveCount(2);
});

test('pegar una URL sobre una columna crea la celda', async ({ board }) => {
  const col = board.locator('.column').nth(2);
  await col.hover();
  await board.evaluate(() => {
    const dt = new DataTransfer();
    dt.setData('text/plain', 'https://wikipedia.org/');
    document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true }));
  });
  await expect(col.locator('.cell-title', { hasText: 'Wikipedia' })).toBeVisible();
});

test('datos dañados: se respaldan y se avisa, sin borrar la copia', async ({ board }) => {
  await board.evaluate(() => chrome.storage.local.set({ 'tessera:data': { schemaVersion: 1, sheets: 'roto' } }));
  await board.reload();
  await expect(board.locator('.toast-error')).toBeVisible();
  const keys = await board.evaluate(async () => Object.keys(await chrome.storage.local.get(null)));
  expect(keys.some((k) => k.startsWith('tessera:corrupt-'))).toBe(true);
});

test('la nueva pestaña pinta rápido', async ({ board }) => {
  await board.reload();
  await board.locator('.column').first().waitFor();
  const ms = await board.evaluate(() => performance.getEntriesByName('tessera:rendered')[0]?.startTime ?? -1);
  console.log(`tablero dibujado en ${ms.toFixed(0)} ms`);
  expect(ms).toBeGreaterThan(0);
  expect(ms).toBeLessThan(400); // la meta es 150 ms en un equipo normal; aquí hay margen para CI
});

const stored = (page: import('@playwright/test').Page) =>
  page.evaluate(
    async () => ((await chrome.storage.local.get('tessera:data'))['tessera:data'] as { settings: Record<string, unknown> }).settings,
  );

test('fondo 3D: escena y paleta se aplican y persisten', async ({ board }) => {
  await board.getByRole('button', { name: /Ajustes/ }).click();
  await board.getByRole('tab', { name: 'Fondo' }).click();
  await board.locator('.bg-opt', { hasText: 'Planeta' }).click();
  await board.locator('.palette-opt[title="Azul"]').click();
  await expect(board.locator('.bg-layer canvas')).toBeVisible();
  await expect(board.locator('html')).toHaveAttribute('data-bg', 'globe');
  await expect.poll(async () => (await stored(board)).bgPalette).toBe('blue');
  await board.waitForTimeout(500);
  await board.reload();
  await expect(board.locator('.bg-layer canvas')).toBeVisible();
  await expect(board.locator('.app')).toHaveClass(/has-bg/);
});

test('wallpaper propio: subir una imagen y rechazar un archivo falso', async ({ board }) => {
  await board.getByRole('button', { name: /Ajustes/ }).click();
  await board.getByRole('tab', { name: 'Fondo' }).click();
  await board
    .locator('#panel-body input[type=file]')
    .first()
    .setInputFiles(join(import.meta.dirname, '../../dist/icons/128.png'));
  await expect(board.locator('.bg-image')).toBeVisible();
  await expect.poll(async () => (await stored(board)).background).toBe('image');
  const saved = await board.evaluate(async () => (await chrome.storage.local.get('tessera:wallpaper'))['tessera:wallpaper']);
  expect(saved).toMatch(/^data:image\//);
  // Un archivo que no es imagen se rechaza.
  await board
    .locator('#panel-body input[type=file]')
    .first()
    .setInputFiles({ name: 'x.png', mimeType: 'text/html', buffer: Buffer.from('<script>alert(1)</script>') });
  await expect(board.locator('.bg-image')).toBeVisible();
});

test('tema propio: preset y color de acento', async ({ board }) => {
  await board.getByRole('button', { name: /Ajustes/ }).click();
  await board.locator('.theme-card', { hasText: 'Propio' }).click();
  await board.getByRole('button', { name: 'Océano' }).click();
  await board.waitForTimeout(500);
  await expect(board.locator('html')).toHaveAttribute('data-theme', 'custom');
  const accent = await board.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim());
  expect(accent).not.toBe('');
  await board.reload();
  await expect(board.locator('html')).toHaveAttribute('data-theme', 'custom');
});

test('pestaña: título propio y emoji como ícono', async ({ board }) => {
  await board.getByRole('button', { name: /Ajustes/ }).click();
  await board.getByRole('tab', { name: 'Pestaña' }).click();
  await board.getByLabel('Título').fill('Mi tablero');
  await expect(board).toHaveTitle('Mi tablero');
  await board.waitForTimeout(500);
  await board.reload();
  await expect(board).toHaveTitle('Mi tablero');
  const icon = await board.locator('link[rel~="icon"]').getAttribute('href');
  expect(icon).toBeTruthy();
});
