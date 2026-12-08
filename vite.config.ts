import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { crx } from '@crxjs/vite-plugin';
import manifest from './manifest.config.ts';

export default defineConfig({
  plugins: [preact(), crx({ manifest })],
  build: {
    target: 'chrome104',
    sourcemap: false,
    rollupOptions: {
      input: { welcome: 'welcome.html', pitch: 'pitch.html' },
    },
  },
  server: { port: 5173, strictPort: true, hmr: { port: 5173 } },
});
