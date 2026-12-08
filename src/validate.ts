/**
 * Validación y migración de datos guardados o importados desde un JSON.
 * Nunca lanza: devuelve ok=false con un motivo.
 */
import {
  BACKGROUNDS,
  BG_PALETTES,
  DENSITIES,
  FONTS,
  MAX_FONT_SIZE,
  MAX_SHEETS,
  MIN_FONT_SIZE,
  SCHEMA_VERSION,
  SHAPES,
  THEMES,
  WIDTHS,
  type AppData,
  type CustomTheme,
  type TabIcon,
  type Cell,
  type Column,
  type IconSpec,
  type Settings,
  type Sheet,
} from './types';
import { defaultSettings } from './defaults';
import { isCssColor, isImageDataUrl, isSafeUrl } from './url';

export type Migration = (data: Record<string, unknown>) => Record<string, unknown>;

/**
 * migrations[n] lleva los datos de la versión n a la n+1.
 * Al cambiar la estructura: subir SCHEMA_VERSION y agregar aquí la función.
 */
export const MIGRATIONS: Record<number, Migration> = {};

export type ParseResult = { ok: true; data: AppData; migratedFrom?: number } | { ok: false; error: string };

export function migrate(
  raw: Record<string, unknown>,
  target: number = SCHEMA_VERSION,
  migrations: Record<number, Migration> = MIGRATIONS,
): { data: Record<string, unknown>; from: number } {
  const from = typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 1;
  let data = raw;
  for (let v = from; v < target; v++) {
    const m = migrations[v];
    if (!m) throw new Error(`Falta la migración de v${v} a v${v + 1}`);
    data = { ...m(data), schemaVersion: v + 1 };
  }
  return { data, from };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const optStr = (v: unknown) => (isStr(v) && v ? v : undefined);

function parseIcon(v: unknown): IconSpec {
  if (isObj(v)) {
    if (v.kind === 'emoji' && isStr(v.value) && v.value) return { kind: 'emoji', value: v.value };
    if (v.kind === 'letter' && isStr(v.color)) return { kind: 'letter', color: isCssColor(v.color) ? v.color : '' };
  }
  return { kind: 'favicon' };
}

function parseCell(v: unknown, path: string): Cell {
  if (!isObj(v)) throw new Error(`${path}: no es un objeto`);
  if (!isStr(v.url) || !v.url) throw new Error(`${path}: falta la URL`);
  return {
    id: isStr(v.id) && v.id ? v.id : crypto.randomUUID(),
    title: isStr(v.title) ? v.title : v.url,
    url: v.url,
    icon: parseIcon(v.icon),
    bg: isStr(v.bg) && isCssColor(v.bg) ? v.bg : undefined,
    bookmarkId: optStr(v.bookmarkId),
  };
}

function parseColumn(v: unknown, path: string): Column {
  if (!isObj(v)) throw new Error(`${path}: no es un objeto`);
  if (!Array.isArray(v.cells)) throw new Error(`${path}: falta la lista de celdas`);
  return {
    id: isStr(v.id) && v.id ? v.id : crypto.randomUUID(),
    title: isStr(v.title) ? v.title : '',
    emoji: optStr(v.emoji),
    color: isStr(v.color) && isCssColor(v.color) ? v.color : undefined,
    width: WIDTHS.includes(v.width as never) ? (v.width as Column['width']) : 'normal',
    collapsed: v.collapsed === true,
    sourceFolderId: optStr(v.sourceFolderId),
    sourceFlatten: typeof v.sourceFlatten === 'boolean' ? v.sourceFlatten : undefined,
    // Enlaces con protocolos peligrosos (javascript:, data:…) se descartan en silencio.
    cells: v.cells.map((c, i) => parseCell(c, `${path}.cells[${i}]`)).filter((c) => isSafeUrl(c.url)),
  };
}

function parseSheet(v: unknown, path: string): Sheet {
  if (!isObj(v)) throw new Error(`${path}: no es un objeto`);
  if (!Array.isArray(v.columns)) throw new Error(`${path}: falta la lista de columnas`);
  return {
    id: isStr(v.id) && v.id ? v.id : crypto.randomUUID(),
    name: isStr(v.name) && v.name ? v.name : 'Hoja',
    emoji: optStr(v.emoji),
    columns: v.columns.map((c, i) => parseColumn(c, `${path}.columns[${i}]`)),
  };
}

function pick<T>(v: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}

const HEX = /^#[0-9a-f]{6}$/i;
const clamp = (v: unknown, min: number, max: number, fb: number) =>
  typeof v === 'number' && isFinite(v) ? Math.min(max, Math.max(min, v)) : fb;

export function parseCustomTheme(v: unknown, fb: CustomTheme): CustomTheme {
  if (!isObj(v)) return { ...fb };
  const c = (x: unknown, d: string) => (isStr(x) && HEX.test(x) ? x.toLowerCase() : d);
  return {
    base: v.base === 'light' ? 'light' : v.base === 'dark' ? 'dark' : fb.base,
    bg: c(v.bg, fb.bg),
    surface: c(v.surface, fb.surface),
    text: c(v.text, fb.text),
    accent: c(v.accent, fb.accent),
  };
}

function parseTabIcon(v: unknown): TabIcon {
  if (isObj(v)) {
    if (v.kind === 'emoji' && isStr(v.value) && v.value) return { kind: 'emoji', value: v.value };
    if (v.kind === 'image' && isStr(v.dataUrl) && v.dataUrl.length < 200_000 && isImageDataUrl(v.dataUrl))
      return { kind: 'image', dataUrl: v.dataUrl };
  }
  return { kind: 'default' };
}

function parseSettings(v: unknown, sheets: Sheet[]): Settings {
  const d = defaultSettings(sheets[0].id);
  if (!isObj(v)) return d;
  const bool = (x: unknown, fb: boolean) => (typeof x === 'boolean' ? x : fb);
  const size = typeof v.fontSize === 'number' ? Math.round(v.fontSize) : d.fontSize;
  const active = isStr(v.activeSheetId) && sheets.some((s) => s.id === v.activeSheetId) ? v.activeSheetId : sheets[0].id;
  return {
    theme: pick(v.theme, THEMES, d.theme),
    font: pick(v.font, FONTS, d.font),
    fontSize: Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, size)),
    density: pick(v.density, DENSITIES, d.density),
    cellShape: pick(v.cellShape, SHAPES, d.cellShape),
    showDomain: bool(v.showDomain, d.showDomain),
    showIcons: bool(v.showIcons, d.showIcons),
    showTitles: bool(v.showTitles, d.showTitles),
    openInNewTab: bool(v.openInNewTab, d.openInNewTab),
    activeSheetId: active,
    customTheme: parseCustomTheme(v.customTheme, d.customTheme),
    background: pick<Settings['background']>(v.background, [...BACKGROUNDS, 'personal'], d.background),
    bgPalette: pick(v.bgPalette, BG_PALETTES, d.bgPalette),
    bgSpeed: clamp(v.bgSpeed, 0.25, 2, d.bgSpeed),
    bgAnimate: bool(v.bgAnimate, d.bgAnimate),
    bgDim: Math.round(clamp(v.bgDim, 0, 80, d.bgDim)),
    bgBlur: Math.round(clamp(v.bgBlur, 0, 20, d.bgBlur)),
    bgPersonal: isStr(v.bgPersonal) && /^[a-z0-9-]{1,40}$/.test(v.bgPersonal) ? v.bgPersonal : d.bgPersonal,
    bgPixel: Math.round(clamp(v.bgPixel, 0, 16, d.bgPixel)),
    bgTilt: v.bgTilt === true,
    // eslint-disable-next-line no-control-regex
    bgSign: isStr(v.bgSign) ? v.bgSign.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 24) : d.bgSign,
    tabIcon: parseTabIcon(v.tabIcon),
    tabTitle: isStr(v.tabTitle) ? v.tabTitle.slice(0, 60) : '',
    showClock: bool(v.showClock, d.showClock),
  };
}

/** Valida datos en crudo (de storage o de un archivo), migrándolos si hace falta. */
export function parseAppData(raw: unknown): ParseResult {
  try {
    if (!isObj(raw)) return { ok: false, error: 'El contenido no es un objeto JSON' };
    if (typeof raw.schemaVersion === 'number' && raw.schemaVersion > SCHEMA_VERSION) {
      return { ok: false, error: `Versión de datos ${raw.schemaVersion} más nueva que la de la extensión (${SCHEMA_VERSION})` };
    }
    const { data, from } = migrate(raw);
    if (!Array.isArray(data.sheets)) return { ok: false, error: 'Falta la lista de hojas' };
    if (data.sheets.length === 0) return { ok: false, error: 'No hay ninguna hoja' };
    if (data.sheets.length > MAX_SHEETS) return { ok: false, error: `Hay ${data.sheets.length} hojas; el máximo es ${MAX_SHEETS}` };
    const sheets = data.sheets.map((s, i) => parseSheet(s, `sheets[${i}]`));
    dedupeIds(sheets);
    return {
      ok: true,
      data: { schemaVersion: SCHEMA_VERSION, settings: parseSettings(data.settings, sheets), sheets },
      migratedFrom: from < SCHEMA_VERSION ? from : undefined,
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/** Si un JSON editado a mano repite ids, se regeneran para que nada choque. */
function dedupeIds(sheets: Sheet[]) {
  const seen = new Set<string>();
  const fix = (o: { id: string }) => {
    if (seen.has(o.id)) o.id = crypto.randomUUID();
    seen.add(o.id);
  };
  for (const s of sheets) {
    fix(s);
    for (const c of s.columns) {
      fix(c);
      c.cells.forEach(fix);
    }
  }
}
