/** Carga la extensión ya compilada (dist/) en Chromium. Ejecutar antes: npm run build. */
import { test as base, chromium, type BrowserContext, type Page } from '@playwright/test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dist = join(import.meta.dirname, '../../dist');

export const test = base.extend<{ context: BrowserContext; extensionId: string; board: Page }>({
  // eslint-disable-next-line no-empty-pattern
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'tessera-e2e-')), {
      channel: 'chromium',
      headless: !process.env.HEADED,
      locale: 'es-ES',
      args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`, '--lang=es'],
    });
    await use(context);
    await context.close();
  },
  extensionId: async ({ context }, use) => {
    let [sw] = context.serviceWorkers();
    if (!sw) sw = await context.waitForEvent('serviceworker');
    await use(sw.url().split('/')[2]);
  },
  board: async ({ context, extensionId }, use) => {
    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/newtab.html`);
    await page.locator('.empty-sheet').waitFor();
    // La extensión arranca vacía; las pruebas usan su propio tablero de 3 columnas.
    await page.evaluate(async () => {
      const id = () => crypto.randomUUID();
      const col = (title: string, urls: [string, string][]) => ({
        id: id(),
        title,
        width: 'normal',
        collapsed: false,
        cells: urls.map(([url, t]) => ({ id: id(), url, title: t, icon: { kind: 'favicon' } })),
      });
      const got = await chrome.storage.local.get('tessera:data');
      const d = got['tessera:data'] as { sheets: { columns: unknown[] }[] };
      d.sheets[0].columns = [
        col('Desarrollo', [
          ['https://github.com/', 'GitHub'],
          ['https://developer.mozilla.org/', 'MDN'],
          ['https://stackoverflow.com/', 'Stack Overflow'],
        ]),
        col('Diseño', [
          ['https://www.figma.com/', 'Figma'],
          ['https://dribbble.com/', 'Dribbble'],
          ['https://coolors.co/', 'Coolors'],
        ]),
        col('Noticias', [
          ['https://www.bbc.com/', 'BBC'],
          ['https://elpais.com/', 'El País'],
          ['https://news.ycombinator.com/', 'Hacker News'],
        ]),
      ];
      await chrome.storage.local.set({ 'tessera:data': d, 'tessera:writer': 'tests' });
    });
    await page.reload();
    await page.locator('.column').first().waitFor();
    await use(page);
  },
});

export const expect = test.expect;
