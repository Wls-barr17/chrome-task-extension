import { newId } from './ids';
import { makeCell, makeColumn } from './actions';
import { SCHEMA_VERSION, type AppData, type CustomTheme, type Settings } from './types';

export const DEFAULT_CUSTOM_THEME: CustomTheme = { base: 'dark', bg: '#0b0f0c', surface: '#141c17', text: '#e6f5ea', accent: '#2ee88a' };
import { t } from './i18n';

export function defaultSettings(activeSheetId: string): Settings {
  return {
    theme: 'system',
    font: 'inter',
    fontSize: 15,
    density: 'comfy',
    cellShape: 'rect',
    showDomain: false,
    showIcons: true,
    showTitles: true,
    openInNewTab: false,
    activeSheetId,
    customTheme: { ...DEFAULT_CUSTOM_THEME },
    background: 'none',
    bgPalette: 'green',
    bgSpeed: 1,
    bgAnimate: true,
    bgDim: 20,
    bgBlur: 0,
    tabIcon: { kind: 'default' },
    tabTitle: '',
    showClock: false,
  };
}

/** Datos de la primera vez: una hoja de ejemplo con 3 columnas. */
export function seedData(): AppData {
  const sheetId = newId();
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: defaultSettings(sheetId),
    sheets: [
      {
        id: sheetId,
        name: t('seedSheetName'),
        emoji: '🏠',
        columns: [
          makeColumn(t('seedColDev'), {
            emoji: '💻',
            color: '#3B6FE0',
            cells: [
              makeCell('https://github.com/', 'GitHub'),
              makeCell('https://developer.mozilla.org/', 'MDN'),
              makeCell('https://stackoverflow.com/', 'Stack Overflow'),
            ],
          }),
          makeColumn(t('seedColDesign'), {
            emoji: '🎨',
            color: '#E08A6B',
            cells: [
              makeCell('https://www.figma.com/', 'Figma'),
              makeCell('https://dribbble.com/', 'Dribbble'),
              makeCell('https://coolors.co/', 'Coolors'),
            ],
          }),
          makeColumn(t('seedColNews'), {
            emoji: '📰',
            color: '#2E9E6B',
            cells: [
              makeCell('https://www.bbc.com/', 'BBC'),
              makeCell('https://elpais.com/', 'El País'),
              makeCell('https://news.ycombinator.com/', 'Hacker News'),
            ],
          }),
        ],
      },
    ],
  };
}
