import { newId } from './ids';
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
    bgPixel: 0,
    bgTilt: false,
    bgSign: '',
    bgPersonal: '',
    tabIcon: { kind: 'default' },
    tabTitle: '',
    showClock: false,
  };
}

/** Datos de la primera vez: una hoja vacía, lista para importar favoritos o crear columnas. */
export function initialData(): AppData {
  const sheetId = newId();
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: defaultSettings(sheetId),
    sheets: [{ id: sheetId, name: t('seedSheetName'), emoji: '🏠', columns: [] }],
  };
}
