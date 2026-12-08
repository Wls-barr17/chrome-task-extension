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
    await page.locator('.column').first().waitFor();
    await use(page);
  },
});

export const expect = test.expect;
