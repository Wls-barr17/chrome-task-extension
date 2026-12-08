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

export type ThemeName = 'light' | 'dark' | 'pastel' | 'custom';
export type ThemeSetting = ThemeName | 'system';
export type FontName = 'inter' | 'roboto' | 'poppins' | 'jetbrains' | 'merriweather' | 'spacegrotesk' | 'nunito' | 'orbitron';

/** Tema creado por el usuario. El resto de colores se derivan de estos. */
export interface CustomTheme {
  base: 'light' | 'dark';
  bg: string;
  surface: string;
  text: string;
  accent: string;
}

export type SceneName = 'synthwave' | 'warp' | 'globe' | 'waves' | 'cubes' | 'plexus' | 'aurora' | 'rain' | 'sirens';
/** 'personal' = una imagen de la carpeta personal/ (solo en el equipo de quien la compila). */
export type BackgroundKind = 'none' | SceneName | 'image' | 'personal';
export type BgPalette = 'green' | 'blue' | 'red' | 'yellow' | 'purple' | 'rainbow';

export type TabIcon = { kind: 'default' } | { kind: 'emoji'; value: string } | { kind: 'image'; dataUrl: string };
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
  customTheme: CustomTheme;
  background: BackgroundKind;
  bgPalette: BgPalette;
  /** Velocidad de la animación, de 0.25 a 2. */
  bgSpeed: number;
  bgAnimate: boolean;
  /** Oscurecer el fondo, 0 a 80 (%). */
  bgDim: number;
  /** Desenfoque del wallpaper propio, 0 a 20 px. */
  bgBlur: number;
  /** Tamaño de bloque del efecto pixel art para el wallpaper propio (0 = sin efecto). */
  bgPixel: number;
  /** El wallpaper se inclina en 3D siguiendo el puntero. */
  bgTilt: boolean;
  /** Texto del letrero de neón de la escena Lluvia (vacío = "PUB"). */
  bgSign: string;
  /** id del fondo personal elegido (ver src/personal.ts). */
  bgPersonal: string;
  tabIcon: TabIcon;
  /** Título de la pestaña; vacío = el predeterminado. */
  tabTitle: string;
  showClock: boolean;
}

export interface AppData {
  schemaVersion: typeof SCHEMA_VERSION;
  settings: Settings;
  /** Máximo 5. */
  sheets: Sheet[];
}

export const THEMES: ThemeSetting[] = ['light', 'dark', 'pastel', 'system', 'custom'];
export const FONTS: FontName[] = ['inter', 'roboto', 'poppins', 'jetbrains', 'merriweather', 'spacegrotesk', 'nunito', 'orbitron'];
export const SCENES: SceneName[] = ['synthwave', 'warp', 'globe', 'waves', 'cubes', 'plexus', 'aurora', 'rain', 'sirens'];
export const BACKGROUNDS: Exclude<BackgroundKind, 'personal'>[] = ['none', ...SCENES, 'image'];
export const BG_PALETTES: BgPalette[] = ['green', 'blue', 'red', 'yellow', 'purple', 'rainbow'];
export const DENSITIES: Density[] = ['compact', 'comfy', 'spacious'];
export const SHAPES: CellShape[] = ['rect', 'pill', 'card'];
export const WIDTHS: ColumnWidth[] = ['narrow', 'normal', 'wide'];
export const MIN_FONT_SIZE = 13;
export const MAX_FONT_SIZE = 18;

/** Paleta de acentos para columnas. Legibles en los tres temas. */
export const ACCENT_COLORS = ['#3B6FE0', '#8B7CF6', '#E08A6B', '#2E9E6B', '#D9A441', '#D9577A', '#2A9BB5', '#7A7F8C'];
