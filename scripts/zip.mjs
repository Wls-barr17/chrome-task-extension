/** Empaqueta el contenido de dist/ (no la carpeta) en release/tessera-<versión>.zip. */
import { readFileSync, readdirSync, statSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { zipSync } from 'fflate';

const root = join(import.meta.dirname, '..');
const dist = join(root, 'dist');
// Nunca publicar ni fotografiar los fondos personales (carpeta personal/, solo local).
if (existsSync(join(dist, 'personal'))) {
  console.error('dist/ incluye personal/. Compila con: npm run build -- --mode public');
  process.exit(1);
}
const { version } = JSON.parse(readFileSync(join(dist, 'manifest.json'), 'utf8'));

const files = {};
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (!name.endsWith('.map') && name !== '.vite' && !p.includes(`${sep}.vite${sep}`)) {
      files[relative(dist, p).split(sep).join('/')] = readFileSync(p);
    }
  }
};
walk(dist);

mkdirSync(join(root, 'release'), { recursive: true });
const out = join(root, 'release', `tessera-${version}.zip`);
writeFileSync(out, zipSync(files, { level: 9 }));
const kb = (statSync(out).size / 1024).toFixed(0);
console.log(`${out} (${Object.keys(files).length} archivos, ${kb} KB)`);
