/**
 * Acciones puras sobre el modelo. Cada una recibe un borrador (una copia de AppData)
 * y lo modifica. El store se encarga de copiar, guardar y deshacer.
 */
import { newId } from './ids';
import { normalizeUrl } from './url';
import { MAX_SHEETS, type AppData, type Cell, type Column, type Sheet } from './types';

export class LimitError extends Error {
  constructor() {
    super(`Máximo ${MAX_SHEETS} hojas`);
    this.name = 'LimitError';
  }
}

// ---------- búsqueda ----------

export function findSheet(d: AppData, sheetId: string): Sheet | undefined {
  return d.sheets.find((s) => s.id === sheetId);
}

export function activeSheet(d: AppData): Sheet {
  return findSheet(d, d.settings.activeSheetId) ?? d.sheets[0];
}

export function findColumn(d: AppData, columnId: string): { sheet: Sheet; column: Column; index: number } | undefined {
  for (const sheet of d.sheets) {
    const index = sheet.columns.findIndex((c) => c.id === columnId);
    if (index >= 0) return { sheet, column: sheet.columns[index], index };
  }
  return undefined;
}

export function findCell(d: AppData, cellId: string): { sheet: Sheet; column: Column; cell: Cell; index: number } | undefined {
  for (const sheet of d.sheets) {
    for (const column of sheet.columns) {
      const index = column.cells.findIndex((c) => c.id === cellId);
      if (index >= 0) return { sheet, column, cell: column.cells[index], index };
    }
  }
  return undefined;
}

function moveInArray<T>(arr: T[], from: number, to: number) {
  if (from < 0 || from >= arr.length) return;
  const [item] = arr.splice(from, 1);
  arr.splice(Math.max(0, Math.min(to, arr.length)), 0, item);
}

// ---------- hojas ----------

export function canAddSheet(d: AppData): boolean {
  return d.sheets.length < MAX_SHEETS;
}

export function addSheet(d: AppData, name: string, emoji?: string): string {
  if (!canAddSheet(d)) throw new LimitError();
  const sheet: Sheet = { id: newId(), name: name.trim() || 'Hoja', emoji, columns: [] };
  d.sheets.push(sheet);
  d.settings.activeSheetId = sheet.id;
  return sheet.id;
}

export function updateSheet(d: AppData, sheetId: string, patch: Partial<Pick<Sheet, 'name' | 'emoji'>>) {
  const s = findSheet(d, sheetId);
  if (!s) return;
  if (patch.name !== undefined) s.name = patch.name.trim() || s.name;
  if ('emoji' in patch) s.emoji = patch.emoji || undefined;
}

export function duplicateSheet(d: AppData, sheetId: string, copySuffix = ' (copia)'): string | undefined {
  if (!canAddSheet(d)) throw new LimitError();
  const idx = d.sheets.findIndex((s) => s.id === sheetId);
  if (idx < 0) return undefined;
  const src = d.sheets[idx];
  const copy: Sheet = {
    ...structuredClone(src),
    id: newId(),
    name: src.name + copySuffix,
  };
  for (const col of copy.columns) {
    col.id = newId();
    for (const cell of col.cells) cell.id = newId();
  }
  d.sheets.splice(idx + 1, 0, copy);
  d.settings.activeSheetId = copy.id;
  return copy.id;
}

export function moveSheet(d: AppData, from: number, to: number) {
  moveInArray(d.sheets, from, to);
}

export function deleteSheet(d: AppData, sheetId: string) {
  if (d.sheets.length <= 1) return;
  const idx = d.sheets.findIndex((s) => s.id === sheetId);
  if (idx < 0) return;
  d.sheets.splice(idx, 1);
  if (d.settings.activeSheetId === sheetId) {
    d.settings.activeSheetId = d.sheets[Math.max(0, idx - 1)].id;
  }
}

export function setActiveSheet(d: AppData, sheetId: string) {
  if (findSheet(d, sheetId)) d.settings.activeSheetId = sheetId;
}

// ---------- columnas ----------

export function makeColumn(title: string, extra: Partial<Column> = {}): Column {
  return {
    id: newId(),
    title,
    width: 'normal',
    collapsed: false,
    cells: [],
    ...extra,
  };
}

export function addColumn(d: AppData, sheetId: string, title: string, extra: Partial<Column> = {}): string | undefined {
  const s = findSheet(d, sheetId);
  if (!s) return undefined;
  const col = makeColumn(title.trim() || 'Columna', extra);
  s.columns.push(col);
  return col.id;
}

export function updateColumn(
  d: AppData,
  columnId: string,
  patch: Partial<Pick<Column, 'title' | 'emoji' | 'color' | 'width' | 'collapsed'>>,
) {
  const f = findColumn(d, columnId);
  if (!f) return;
  const c = f.column;
  if (patch.title !== undefined) c.title = patch.title.trim() || c.title;
  if ('emoji' in patch) c.emoji = patch.emoji || undefined;
  if ('color' in patch) c.color = patch.color || undefined;
  if (patch.width) c.width = patch.width;
  if (patch.collapsed !== undefined) c.collapsed = patch.collapsed;
}

export function deleteColumn(d: AppData, columnId: string) {
  const f = findColumn(d, columnId);
  if (f) f.sheet.columns.splice(f.index, 1);
}

export function moveColumn(d: AppData, sheetId: string, from: number, to: number) {
  const s = findSheet(d, sheetId);
  if (s) moveInArray(s.columns, from, to);
}

export function moveColumnToSheet(d: AppData, columnId: string, targetSheetId: string) {
  const f = findColumn(d, columnId);
  const target = findSheet(d, targetSheetId);
  if (!f || !target || f.sheet.id === target.id) return;
  f.sheet.columns.splice(f.index, 1);
  target.columns.push(f.column);
}

export function sortColumnAZ(d: AppData, columnId: string, locale = 'es') {
  const f = findColumn(d, columnId);
  if (!f) return;
  f.column.cells.sort((a, b) => a.title.localeCompare(b.title, locale, { sensitivity: 'base', numeric: true }));
}

// ---------- celdas ----------

export function makeCell(url: string, title: string, extra: Partial<Cell> = {}): Cell {
  return { id: newId(), title, url, icon: { kind: 'favicon' }, ...extra };
}

export function addCell(d: AppData, columnId: string, cell: Cell, index?: number): string | undefined {
  const f = findColumn(d, columnId);
  if (!f) return undefined;
  if (index === undefined) f.column.cells.push(cell);
  else f.column.cells.splice(index, 0, cell);
  return cell.id;
}

export function updateCell(d: AppData, cellId: string, patch: Partial<Omit<Cell, 'id'>>) {
  const f = findCell(d, cellId);
  if (!f) return;
  const c = f.cell;
  if (patch.title !== undefined) c.title = patch.title.trim() || c.title;
  if (patch.url !== undefined && patch.url.trim()) c.url = patch.url.trim();
  if (patch.icon) c.icon = patch.icon;
  if ('bg' in patch) c.bg = patch.bg || undefined;
}

export function deleteCell(d: AppData, cellId: string) {
  const f = findCell(d, cellId);
  if (f) f.column.cells.splice(f.index, 1);
}

export function duplicateCell(d: AppData, cellId: string): string | undefined {
  const f = findCell(d, cellId);
  if (!f) return undefined;
  const copy: Cell = { ...structuredClone(f.cell), id: newId() };
  delete copy.bookmarkId;
  f.column.cells.splice(f.index + 1, 0, copy);
  return copy.id;
}

export function moveCell(d: AppData, cellId: string, toColumnId: string, toIndex: number) {
  const f = findCell(d, cellId);
  const target = findColumn(d, toColumnId);
  if (!f || !target) return;
  f.column.cells.splice(f.index, 1);
  const i = Math.max(0, Math.min(toIndex, target.column.cells.length));
  target.column.cells.splice(i, 0, f.cell);
}

// ---------- importación ----------

/** URLs normalizadas presentes en una hoja. */
export function sheetUrlSet(sheet: Sheet): Set<string> {
  const set = new Set<string>();
  for (const col of sheet.columns) {
    for (const cell of col.cells) {
      const n = normalizeUrl(cell.url);
      if (n) set.add(n);
    }
  }
  return set;
}

/**
 * Agrega columnas importadas a una hoja, sin repetir URLs que ya estén en ella.
 * Las columnas que quedan vacías se descartan. Devuelve cuántas celdas se agregaron.
 */
export function addImportedColumns(d: AppData, sheetId: string, columns: Column[]): { columns: number; cells: number; skipped: number } {
  const sheet = findSheet(d, sheetId);
  if (!sheet) return { columns: 0, cells: 0, skipped: 0 };
  const seen = sheetUrlSet(sheet);
  let cells = 0;
  let skipped = 0;
  let added = 0;
  for (const col of columns) {
    const kept: Cell[] = [];
    for (const cell of col.cells) {
      const n = normalizeUrl(cell.url) ?? cell.url;
      if (seen.has(n)) {
        skipped++;
        continue;
      }
      seen.add(n);
      kept.push(cell);
    }
    if (kept.length === 0) continue;
    sheet.columns.push({ ...col, cells: kept });
    cells += kept.length;
    added++;
  }
  return { columns: added, cells, skipped };
}

/**
 * Resincroniza una columna con su carpeta: las celdas que vinieron de favoritos se
 * reemplazan por el contenido actual de la carpeta, conservando el ícono y el color
 * que el usuario les haya puesto. Las celdas agregadas a mano se mantienen al final.
 */
export function resyncColumn(d: AppData, columnId: string, fresh: Cell[]): { added: number; removed: number } {
  const f = findColumn(d, columnId);
  if (!f) return { added: 0, removed: 0 };
  const col = f.column;
  const oldByKey = new Map<string, Cell>();
  for (const c of col.cells) {
    if (!c.bookmarkId) continue;
    oldByKey.set('b:' + c.bookmarkId, c);
    const n = normalizeUrl(c.url);
    if (n) oldByKey.set('u:' + n, c);
  }
  const manual = col.cells.filter((c) => !c.bookmarkId);
  const manualUrls = new Set(manual.map((c) => normalizeUrl(c.url) ?? c.url));
  const next: Cell[] = [];
  let added = 0;
  const used = new Set<string>();
  for (const fc of fresh) {
    const n = normalizeUrl(fc.url) ?? fc.url;
    if (manualUrls.has(n)) continue;
    const prev = oldByKey.get('b:' + fc.bookmarkId) ?? oldByKey.get('u:' + n);
    if (prev && !used.has(prev.id)) {
      used.add(prev.id);
      next.push({ ...prev, title: fc.title, url: fc.url, bookmarkId: fc.bookmarkId });
    } else {
      next.push(fc);
      added++;
    }
  }
  const before = col.cells.length - manual.length;
  const removed = before - used.size;
  col.cells = [...next, ...manual];
  return { added, removed };
}
