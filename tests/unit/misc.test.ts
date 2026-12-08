import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeUrl, parseUserUrl, titleFromUrl, initialOf } from '../../src/url';
import { messages } from '../../src/i18n/messages';
import { t } from '../../src/i18n';
import { searchCells } from '../../src/components/QuickSearch';
import { appData, sheetWith } from './helpers';
import { resolveTheme } from '../../src/theme';

describe('url', () => {
  it('normaliza para detectar duplicados', () => {
    expect(normalizeUrl('http://www.GitHub.com/')).toBe(normalizeUrl('https://github.com'));
    expect(normalizeUrl('https://a.com/x/?utm_source=z&b=2&a=1')).toBe('https://a.com/x?a=1&b=2');
    expect(normalizeUrl('https://a.com/x')).not.toBe(normalizeUrl('https://a.com/y'));
    expect(normalizeUrl('no es url')).toBeNull();
  });

  it('interpreta lo que se pega', () => {
    expect(parseUserUrl('github.com')).toBe('https://github.com/');
    expect(parseUserUrl('  https://a.com/x  ')).toBe('https://a.com/x');
    expect(parseUserUrl('http://localhost:3000')).toBe('http://localhost:3000/');
    expect(parseUserUrl('chrome://settings')).toBe('chrome://settings');
    expect(parseUserUrl('hola mundo')).toBeNull();
    expect(parseUserUrl('palabra')).toBeNull();
    expect(parseUserUrl('javascript:alert(1)')).toBeNull();
  });

  it('título e inicial desde la URL', () => {
    expect(titleFromUrl('https://www.github.com/x')).toBe('Github');
    expect(titleFromUrl('https://docs.google.com/')).toBe('Google');
    expect(initialOf('', 'https://figma.com')).toBe('F');
    expect(initialOf('ñandú', 'https://x.com')).toBe('Ñ');
  });
});

describe('buscador', () => {
  it('busca en todas las hojas, sin acentos y con todas las palabras', () => {
    const d = appData(
      sheetWith('A', [{ title: 'Noticias', urls: ['https://elpais.com/'] }]),
      sheetWith('B', [{ title: 'Dev', urls: ['https://github.com/', 'https://gitlab.com/'] }]),
    );
    d.sheets[0].columns[0].cells[0].title = 'El País';
    d.sheets[1].columns[0].cells[0].title = 'GitHub';
    d.sheets[1].columns[0].cells[1].title = 'GitLab';
    expect(searchCells(d, 'pais').map((h) => h.cell.title)).toEqual(['El País']);
    expect(searchCells(d, 'git').map((h) => h.cell.title)).toEqual(['GitHub', 'GitLab']);
    expect(searchCells(d, 'git hub').map((h) => h.cell.title)).toEqual(['GitHub']);
    expect(searchCells(d, 'git')[0].sheetName).toBe('B');
    expect(searchCells(d, '   ')).toEqual([]);
  });
});

describe('i18n', () => {
  it('todas las claves usadas en el código existen en español e inglés', () => {
    const files: string[] = [];
    const walk = (dir: string) =>
      readdirSync(dir).forEach((f: string) => {
        const p = join(dir, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.tsx?$/.test(f)) files.push(p);
      });
    walk(join(import.meta.dirname, '../../src'));
    const used = new Set<string>();
    const dynamic: RegExp[] = [];
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/\bt\(\s*'([\w]+)'/g)) used.add(m[1]);
      for (const m of src.matchAll(/\bt\(\s*`([\w]+)\$\{/g)) dynamic.push(new RegExp(`^${m[1]}`));
    }
    const keys = Object.keys(messages);
    for (const k of used) expect(keys, `falta la clave ${k}`).toContain(k);
    for (const re of dynamic)
      expect(
        keys.some((k) => re.test(k)),
        `faltan claves ${re}`,
      ).toBe(true);
    for (const [k, v] of Object.entries(messages)) {
      expect(v.es, `es vacío: ${k}`).toBeTruthy();
      expect(v.en, `en vacío: ${k}`).toBeTruthy();
    }
  });

  it('sustituye $1, $2', () => {
    expect(t('importDone', 2, 10, 1)).toBe('2 columnas y 10 enlaces importados (1 repetidos omitidos)');
  });

  it('la descripción cabe en la tienda (132 caracteres) y el nombre en 75', () => {
    for (const l of ['es', 'en'] as const) {
      expect(messages.appDesc[l].length).toBeLessThanOrEqual(132);
      expect(messages.appName[l].length).toBeLessThanOrEqual(75);
    }
  });
});

it('tema "Seguir el sistema"', () => {
  expect(resolveTheme('system', true)).toBe('dark');
  expect(resolveTheme('system', false)).toBe('light');
  expect(resolveTheme('pastel', true)).toBe('pastel');
});
