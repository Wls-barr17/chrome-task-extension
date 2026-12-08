import { defineManifest } from '@crxjs/vite-plugin';
import pkg from './package.json' with { type: 'json' };

export default defineManifest({
  manifest_version: 3,
  name: '__MSG_appName__',
  short_name: '__MSG_appShortName__',
  description: '__MSG_appDesc__',
  version: pkg.version,
  default_locale: 'en',
  chrome_url_overrides: { newtab: 'newtab.html' },
  background: { service_worker: 'src/background.ts', type: 'module' },
  permissions: ['bookmarks', 'storage', 'favicon'],
  icons: { 16: 'icons/16.png', 32: 'icons/32.png', 48: 'icons/48.png', 128: 'icons/128.png' },
  minimum_chrome_version: '104',
  // Más estricta que la de MV3 por defecto: sin plugins, sin <base>, sin formularios externos y sin incrustarse en otras páginas.
  content_security_policy: {
    extension_pages: "script-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  },
});
