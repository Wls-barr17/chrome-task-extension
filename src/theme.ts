import { effect } from '@preact/signals';
import { t } from './i18n';
import { PALETTES } from './backgrounds/palettes';
import { settings } from './store';
import { applyTab } from './tabIcon';
import type { CustomTheme, FontName, ThemeName, ThemeSetting } from './types';

export const FONT_FAMILIES: Record<FontName, string> = {
  inter: "'Inter Variable', 'Inter', system-ui, sans-serif",
  roboto: "'Roboto', system-ui, sans-serif",
  poppins: "'Poppins', system-ui, sans-serif",
  jetbrains: "'JetBrains Mono', ui-monospace, monospace",
  merriweather: "'Merriweather', Georgia, serif",
  spacegrotesk: "'Space Grotesk', system-ui, sans-serif",
  nunito: "'Nunito', system-ui, sans-serif",
  orbitron: "'Orbitron', 'Space Grotesk', system-ui, sans-serif",
};

export const FONT_LABELS: Record<FontName, string> = {
  inter: 'Inter',
  roboto: 'Roboto',
  poppins: 'Poppins',
  jetbrains: 'JetBrains Mono',
  merriweather: 'Merriweather',
  spacegrotesk: 'Space Grotesk',
  nunito: 'Nunito',
  orbitron: 'Orbitron',
};

const darkQuery = () => matchMedia('(prefers-color-scheme: dark)');

export function resolveTheme(theme: ThemeSetting, prefersDark = darkQuery().matches): ThemeName {
  if (theme === 'system') return prefersDark ? 'dark' : 'light';
  return theme;
}

// ---------- color ----------

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste WCAG entre dos colores (1 a 21). */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** Texto blanco o casi negro, el que mejor se lea sobre el color dado. */
export function readableOn(hex: string): string {
  return contrast(hex, '#ffffff') >= contrast(hex, '#15151a') ? '#ffffff' : '#15151a';
}

/** Variables CSS completas a partir de los 4 colores del tema propio. */
export function customThemeVars(c: CustomTheme): Record<string, string> {
  const dark = c.base === 'dark';
  return {
    '--bg': c.bg,
    '--surface': c.surface,
    '--surface-2': `color-mix(in srgb, ${c.surface} 90%, ${c.text})`,
    '--text': c.text,
    '--text-muted': `color-mix(in srgb, ${c.text} 66%, ${c.surface})`,
    '--accent': c.accent,
    '--accent-text': readableOn(c.accent),
    '--border': `color-mix(in srgb, ${c.text} 16%, ${c.surface})`,
    '--hover': `color-mix(in srgb, ${c.text} 8%, transparent)`,
    '--focus': c.accent,
    '--danger': dark ? '#ff7a90' : '#c4314b',
    '--shadow': dark ? '0 1px 2px rgba(0,0,0,.4)' : '0 1px 2px rgba(0,0,0,.06), 0 2px 8px rgba(0,0,0,.05)',
    '--shadow-lg': dark ? '0 10px 40px rgba(0,0,0,.55)' : '0 10px 40px rgba(0,0,0,.18)',
    '--overlay': dark ? 'rgba(0,0,0,.55)' : 'rgba(20,20,24,.35)',
  };
}

/** Puntos de partida para el tema propio. */
export const THEME_PRESETS: { id: string; theme: CustomTheme }[] = [
  { id: 'matrix', theme: { base: 'dark', bg: '#050a07', surface: '#0d1711', text: '#d8f8e3', accent: '#21e07a' } },
  { id: 'ocean', theme: { base: 'dark', bg: '#06101f', surface: '#0e1b31', text: '#dbe8ff', accent: '#3d9bff' } },
  { id: 'crimson', theme: { base: 'dark', bg: '#0f0608', surface: '#1b0d10', text: '#f8dfe3', accent: '#ff3b5c' } },
  { id: 'honey', theme: { base: 'dark', bg: '#0f0c05', surface: '#1b170c', text: '#fbf1d3', accent: '#ffc61a' } },
  { id: 'paper', theme: { base: 'light', bg: '#f3f1ea', surface: '#ffffff', text: '#1d1d1b', accent: '#d6402b' } },
  { id: 'mint', theme: { base: 'light', bg: '#eaf6f0', surface: '#ffffff', text: '#12302a', accent: '#0f8f68' } },
];

const THEME_CODE_PREFIX = 'tessera-theme:';

export function themeToCode(c: CustomTheme): string {
  return THEME_CODE_PREFIX + JSON.stringify(c);
}

export function codeToTheme(code: string): CustomTheme | null {
  const s = code.trim();
  const json = s.startsWith(THEME_CODE_PREFIX) ? s.slice(THEME_CODE_PREFIX.length) : s;
  try {
    const v = JSON.parse(json);
    const hex = /^#[0-9a-f]{6}$/i;
    if (
      (v.base === 'light' || v.base === 'dark') &&
      [v.bg, v.surface, v.text, v.accent].every((x) => typeof x === 'string' && hex.test(x))
    ) {
      return { base: v.base, bg: v.bg, surface: v.surface, text: v.text, accent: v.accent };
    }
  } catch {}
  return null;
}

// ---------- aplicar ----------

let customKeys: string[] = [];

/** Mantiene <html> en sincronía con los ajustes: tema, fuente, densidad, ícono y título. */
export function bindAppearance() {
  const root = document.documentElement;
  const apply = () => {
    const s = settings.value;
    if (!s) return;
    const theme = resolveTheme(s.theme);
    root.dataset.theme = theme;
    root.dataset.font = s.font;
    root.dataset.density = s.density;
    root.dataset.shape = s.cellShape;
    root.dataset.bg = s.background;
    root.style.background = '';
    for (const k of customKeys) root.style.removeProperty(k);
    customKeys = [];
    let schemeDark = theme === 'dark';
    if (theme === 'custom') {
      const vars = customThemeVars(s.customTheme);
      for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
      customKeys = Object.keys(vars);
      schemeDark = s.customTheme.base === 'dark';
    }
    root.style.setProperty('--font', FONT_FAMILIES[s.font]);
    root.style.setProperty('--font-size', `${s.fontSize}px`);
    root.style.colorScheme = schemeDark ? 'dark' : 'light';
    applyTab(s.tabIcon, s.tabTitle, t('newTabTitle'));
    try {
      localStorage.setItem('tessera:theme', theme);
      localStorage.setItem('tessera:themeVars', theme === 'custom' ? (root.getAttribute('style') ?? '') : '');
      const scene = s.background !== 'none' && s.background !== 'image' && s.background !== 'personal';
      localStorage.setItem(
        'tessera:ground',
        scene ? PALETTES[s.bgPalette].ground : s.background === 'image' || s.background === 'personal' ? '#000' : '',
      );
    } catch {}
  };
  effect(apply);
  darkQuery().addEventListener('change', apply);
}
