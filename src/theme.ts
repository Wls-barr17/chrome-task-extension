import { effect } from '@preact/signals';
import { settings } from './store';
import type { FontName, ThemeName, ThemeSetting } from './types';

export const FONT_FAMILIES: Record<FontName, string> = {
  inter: "'Inter Variable', 'Inter', system-ui, sans-serif",
  roboto: "'Roboto', system-ui, sans-serif",
  poppins: "'Poppins', system-ui, sans-serif",
  jetbrains: "'JetBrains Mono', ui-monospace, monospace",
  merriweather: "'Merriweather', Georgia, serif",
};

const darkQuery = () => matchMedia('(prefers-color-scheme: dark)');

export function resolveTheme(theme: ThemeSetting, prefersDark = darkQuery().matches): ThemeName {
  if (theme === 'system') return prefersDark ? 'dark' : 'light';
  return theme;
}

/** Mantiene los atributos de <html> en sincronía con los ajustes. */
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
    root.style.setProperty('--font', FONT_FAMILIES[s.font]);
    root.style.setProperty('--font-size', `${s.fontSize}px`);
    root.style.colorScheme = theme === 'dark' ? 'dark' : 'light';
    // Para que la próxima pestaña pinte el fondo correcto antes de cargar los datos.
    try {
      localStorage.setItem('migrid:theme', theme);
    } catch {
      /* sin localStorage */
    }
  };
  effect(apply);
  darkQuery().addEventListener('change', apply);
}
