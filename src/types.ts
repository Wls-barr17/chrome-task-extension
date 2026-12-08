export const SCHEMA_VERSION = 1 as const;
export const MAX_SHEETS = 5;

export type IconSpec = { kind: 'favicon' } | { kind: 'emoji'; value: string } | { kind: 'letter'; color: string };

export interface Cell {
  id: string;
  title: string;
  url: string;
  icon: IconSpec;
  /** Color de fondo opcional. */
  bg?: string;
  /** Id del favorito de origen, si la celda vino de una importación. */
  bookmarkId?: string;
}

export type ColumnWidth = 'narrow' | 'normal' | 'wide';

export interface Column {
  id: string;
  title: string;
  emoji?: string;
  /** Color de acento de la columna. */
  color?: string;
  width: ColumnWidth;
  collapsed: boolean;
  /** Carpeta de favoritos de origen, para resincronizar. */
  sourceFolderId?: string;
  /** Si al importar se aplanaron las subcarpetas dentro de esta columna. */
  sourceFlatten?: boolean;
  cells: Cell[];
}

export interface Sheet {
  id: string;
  name: string;
  emoji?: string;
  columns: Column[];
}

export type ThemeName = 'light' | 'dark' | 'pastel';
export type ThemeSetting = ThemeName | 'system';
export type FontName = 'inter' | 'roboto' | 'poppins' | 'jetbrains' | 'merriweather';
export type Density = 'compact' | 'comfy' | 'spacious';
export type CellShape = 'rect' | 'pill' | 'card';

export interface Settings {
  theme: ThemeSetting;
  font: FontName;
  /** Tamaño base en px, de 13 a 18. */
  fontSize: number;
  density: Density;
  cellShape: CellShape;
  showDomain: boolean;
  showIcons: boolean;
  showTitles: boolean;
  openInNewTab: boolean;
  activeSheetId: string;
}

export interface AppData {
  schemaVersion: typeof SCHEMA_VERSION;
  settings: Settings;
  /** Máximo 5. */
  sheets: Sheet[];
}

export const THEMES: ThemeSetting[] = ['light', 'dark', 'pastel', 'system'];
export const FONTS: FontName[] = ['inter', 'roboto', 'poppins', 'jetbrains', 'merriweather'];
export const DENSITIES: Density[] = ['compact', 'comfy', 'spacious'];
export const SHAPES: CellShape[] = ['rect', 'pill', 'card'];
export const WIDTHS: ColumnWidth[] = ['narrow', 'normal', 'wide'];
export const MIN_FONT_SIZE = 13;
export const MAX_FONT_SIZE = 18;

/** Paleta de acentos para columnas. Legibles en los tres temas. */
export const ACCENT_COLORS = ['#3B6FE0', '#8B7CF6', '#E08A6B', '#2E9E6B', '#D9A441', '#D9577A', '#2A9BB5', '#7A7F8C'];
