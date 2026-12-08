import { describe, expect, it } from 'vitest';
import { codeToTheme, contrast, customThemeVars, readableOn, themeToCode, THEME_PRESETS } from '../../src/theme';
import { parseAppData } from '../../src/validate';
import { PALETTES } from '../../src/backgrounds/palettes';
import { BG_PALETTES, FONTS } from '../../src/types';
import { appData, sheetWith } from './helpers';

describe('tema propio', () => {
  it('contraste WCAG', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrast('#777777', '#777777')).toBeCloseTo(1, 5);
  });

  it('elige texto legible sobre el acento', () => {
    expect(readableOn('#ffc61a')).toBe('#15151a');
    expect(readableOn('#1240e0')).toBe('#ffffff');
  });

  it('todos los presets se leen bien', () => {
    for (const p of THEME_PRESETS) {
      expect(contrast(p.theme.text, p.theme.surface), p.id).toBeGreaterThanOrEqual(4.5);
      expect(contrast(p.theme.text, p.theme.bg), p.id).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('deriva todas las variables', () => {
    const v = customThemeVars(THEME_PRESETS[0].theme);
    for (const k of [
      '--bg',
      '--surface',
      '--surface-2',
      '--text',
      '--text-muted',
      '--accent',
      '--accent-text',
      '--border',
      '--hover',
      '--focus',
      '--danger',
    ]) {
      expect(v[k], k).toBeTruthy();
    }
  });

  it('código de tema: ida y vuelta, y rechaza basura', () => {
    const th = THEME_PRESETS[2].theme;
    expect(codeToTheme(themeToCode(th))).toEqual(th);
    expect(codeToTheme('tessera-theme:{"base":"dark"}')).toBeNull();
    expect(codeToTheme('<script>alert(1)</script>')).toBeNull();
    expect(codeToTheme('{"base":"dark","bg":"red;}","surface":"#000000","text":"#ffffff","accent":"#ffffff"}')).toBeNull();
  });
});

describe('ajustes nuevos', () => {
  it('datos de la versión anterior reciben valores por defecto', () => {
    const d = appData();
    const old = structuredClone(d) as unknown as { settings: Record<string, unknown> };
    for (const k of [
      'customTheme',
      'background',
      'bgPalette',
      'bgSpeed',
      'bgAnimate',
      'bgDim',
      'bgBlur',
      'tabIcon',
      'tabTitle',
      'showClock',
    ])
      delete old.settings[k];
    const r = parseAppData(old);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.settings).toMatchObject({
      background: 'none',
      bgPalette: 'green',
      bgSpeed: 1,
      tabIcon: { kind: 'default' },
      showClock: false,
    });
  });

  it('valores fuera de rango o peligrosos se corrigen', () => {
    const d = appData() as unknown as { settings: Record<string, unknown> };
    Object.assign(d.settings, {
      background: 'javascript',
      bgPalette: 'neón',
      bgSpeed: 99,
      bgDim: -5,
      bgBlur: 400,
      tabIcon: { kind: 'image', dataUrl: 'javascript:alert(1)' },
      tabTitle: 'x'.repeat(500),
      customTheme: { base: 'dark', bg: 'url(evil)', surface: '#111111', text: '#eeeeee', accent: '#00ff00' },
    });
    const r = parseAppData(d);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const s = r.data.settings;
    expect(s.background).toBe('none');
    expect(s.bgPalette).toBe('green');
    expect(s.bgSpeed).toBe(2);
    expect(s.bgDim).toBe(0);
    expect(s.bgBlur).toBe(20);
    expect(s.tabIcon).toEqual({ kind: 'default' });
    expect(s.tabTitle).toHaveLength(60);
    expect(s.customTheme.bg).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('efectos del wallpaper y letrero: límites y caracteres de control', () => {
    const d = appData() as unknown as { settings: Record<string, unknown> };
    Object.assign(d.settings, { bgPixel: 99, bgTilt: 'sí', bgSign: "Mac\u0000Laren\u001b's Pub de la esquina 123456" });
    const r = parseAppData(d);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.settings.bgPixel).toBe(16);
    expect(r.data.settings.bgTilt).toBe(false);
    expect(r.data.settings.bgSign).toBe("MacLaren's Pub de la esq");
  });

  it('8 fuentes y 6 paletas con colores válidos', () => {
    expect(FONTS).toHaveLength(8);
    for (const p of BG_PALETTES) {
      expect(PALETTES[p].ground).toMatch(/^#[0-9a-f]{6}$/i);
      for (const c of PALETTES[p].colors) expect(c).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});

describe('seguridad de datos importados', () => {
  it('descarta enlaces javascript:, data: y relativos de un respaldo', () => {
    const d = appData(sheetWith('S', [{ title: 'C', urls: ['https://a.com/', 'https://b.com/'] }])) as unknown as {
      sheets: { columns: { cells: { url: string }[] }[] }[];
    };
    const cells = d.sheets[0].columns[0].cells;
    const n = cells.length;
    cells.push({ ...cells[0], url: 'javascript:alert(document.cookie)' } as never);
    cells.push({ ...cells[0], url: 'JaVaScRiPt:alert(1)' } as never);
    cells.push({ ...cells[0], url: 'data:text/html,<script>alert(1)</script>' } as never);
    cells.push({ ...cells[0], url: '/relativa' } as never);
    const r = parseAppData(d);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.sheets[0].columns[0].cells).toHaveLength(n);
  });

  it('colores con url() o inyección CSS se descartan', () => {
    const d = appData(sheetWith('S', [{ title: 'C', urls: ['https://a.com/'] }])) as unknown as {
      sheets: { columns: { color?: string; cells: { bg?: string; icon: unknown }[] }[] }[];
    };
    const col = d.sheets[0].columns[0];
    col.color = 'red; background:url(https://evil.example/x)';
    col.cells[0].bg = 'url(https://evil.example/leak)';
    col.cells[0].icon = { kind: 'letter', color: 'red;}' };
    const r = parseAppData(d);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const c = r.data.sheets[0].columns[0];
    expect(c.color).toBeUndefined();
    expect(c.cells[0].bg).toBeUndefined();
    expect(c.cells[0].icon).toEqual({ kind: 'letter', color: '' });
  });

  it('el ícono de pestaña exige una data URL de imagen en base64 estricto', () => {
    const d = appData() as unknown as { settings: Record<string, unknown> };
    d.settings.tabIcon = { kind: 'image', dataUrl: 'data:image/png;base64,AAAA") , url("https://evil.example/' };
    const r = parseAppData(d);
    expect(r.ok && r.data.settings.tabIcon).toEqual({ kind: 'default' });
  });
});
