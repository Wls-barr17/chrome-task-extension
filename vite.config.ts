import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { crx } from '@crxjs/vite-plugin';
import manifest from './manifest.config.ts';

const PERSONAL_DIR = join(import.meta.dirname, 'personal');

/**
 * Copia los fondos personales (carpeta personal/, ignorada por git) a dist/personal/.
 * No se usa en `--mode public`, que es la build de la tienda, capturas y pruebas.
 */
function personalBackgrounds(): Plugin {
  return {
    name: 'tessera-personal',
    apply: 'build',
    generateBundle() {
      const list = JSON.parse(readFileSync(join(PERSONAL_DIR, 'backgrounds.json'), 'utf8')) as { image?: unknown }[];
      const files = new Set(['backgrounds.json']);
      for (const b of list) if (typeof b.image === 'string' && /^[\w.-]+$/.test(b.image)) files.add(b.image);
      for (const f of files) {
        const p = join(PERSONAL_DIR, f);
        if (existsSync(p)) this.emitFile({ type: 'asset', fileName: `personal/${f}`, source: readFileSync(p) });
        else this.warn(`personal/${f} no existe`);
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  const personal = mode !== 'public' && mode !== 'test' && existsSync(join(PERSONAL_DIR, 'backgrounds.json'));
  return {
    plugins: [preact(), crx({ manifest }), ...(personal ? [personalBackgrounds()] : [])],
    define: { __TESSERA_PERSONAL__: JSON.stringify(personal) },
    build: {
      target: 'chrome104',
      sourcemap: false,
      rollupOptions: {
        input: { welcome: 'welcome.html', pitch: 'pitch.html' },
      },
    },
    server: { port: 5173, strictPort: true, hmr: { port: 5173 } },
  };
});
