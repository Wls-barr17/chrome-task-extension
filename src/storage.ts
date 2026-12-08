/**
 * Persistencia en chrome.storage.local, con migraciones y copias de seguridad.
 * Regla de oro: un error al cargar nunca borra lo que había guardado.
 */
import { parseAppData } from './validate';
import { initialData } from './defaults';
import { SCHEMA_VERSION, type AppData } from './types';

import { CHANGED_FOLDERS_KEY, DATA_KEY, META_KEY, WRITER_KEY } from './keys';

export { CHANGED_FOLDERS_KEY, DATA_KEY, META_KEY, WRITER_KEY };
export const SAVE_DELAY_MS = 300;

export interface Meta {
  installedAt: number;
  ratePromptDismissed?: boolean;
}

export type LoadResult = {
  data: AppData;
  /** Es la primera vez (no había nada guardado). */
  firstRun: boolean;
  /** Aviso para mostrar: datos dañados que se respaldaron, o una migración. */
  warning?: { kind: 'corrupt'; backupKey: string; error: string } | { kind: 'migrated'; from: number; backupKey: string };
};

/** Id de esta pestaña, para ignorar nuestros propios cambios en onChanged. */
export const writerId = crypto.randomUUID();

const area = () => chrome.storage.local;

export async function loadData(): Promise<LoadResult> {
  const got = await area().get(DATA_KEY);
  const raw = got[DATA_KEY];
  if (raw === undefined) {
    const data = initialData();
    await area().set({ [DATA_KEY]: data, [WRITER_KEY]: writerId });
    return { data, firstRun: true };
  }
  const parsed = parseAppData(raw);
  if (!parsed.ok) {
    // Se guarda una copia intacta de lo dañado antes de seguir con datos nuevos.
    const backupKey = `tessera:corrupt-${Date.now()}`;
    await area().set({ [backupKey]: raw });
    const data = initialData();
    await area().set({ [DATA_KEY]: data, [WRITER_KEY]: writerId });
    return { data, firstRun: false, warning: { kind: 'corrupt', backupKey, error: parsed.error } };
  }
  if (parsed.migratedFrom !== undefined) {
    const backupKey = `tessera:pre-migration-v${parsed.migratedFrom}-${Date.now()}`;
    await area().set({ [backupKey]: raw });
    await area().set({ [DATA_KEY]: parsed.data, [WRITER_KEY]: writerId });
    return {
      data: parsed.data,
      firstRun: false,
      warning: { kind: 'migrated', from: parsed.migratedFrom, backupKey },
    };
  }
  return { data: parsed.data, firstRun: false };
}

export async function saveData(data: AppData): Promise<void> {
  await area().set({ [DATA_KEY]: data, [WRITER_KEY]: writerId });
}

/** Guarda con retraso para no escribir en cada tecla. */
export function createDebouncedSaver(save: (d: AppData) => Promise<void>, delay = SAVE_DELAY_MS) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: AppData | undefined;
  const flush = async () => {
    if (timer) clearTimeout(timer);
    timer = undefined;
    if (!pending) return;
    const d = pending;
    pending = undefined;
    await save(d);
  };
  const schedule = (d: AppData) => {
    pending = d;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void flush(), delay);
  };
  return { schedule, flush, hasPending: () => pending !== undefined };
}

/** Avisa cuando otra pestaña guardó datos nuevos. */
export function onExternalChange(cb: (data: AppData) => void): () => void {
  const listener = (changes: Record<string, chrome.storage.StorageChange>, areaName: string) => {
    if (areaName !== 'local' || !changes[DATA_KEY]) return;
    const writer = changes[WRITER_KEY]?.newValue;
    if (writer === writerId) return;
    const parsed = parseAppData(changes[DATA_KEY].newValue);
    if (parsed.ok) cb(parsed.data);
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}

export async function loadMeta(): Promise<Meta> {
  const got = await area().get(META_KEY);
  const meta = got[META_KEY] as Meta | undefined;
  if (meta && typeof meta.installedAt === 'number') return meta;
  const fresh: Meta = { installedAt: Date.now() };
  await area().set({ [META_KEY]: fresh });
  return fresh;
}

export async function saveMeta(meta: Meta) {
  await area().set({ [META_KEY]: meta });
}

export async function getChangedFolders(): Promise<string[]> {
  const got = await area().get(CHANGED_FOLDERS_KEY);
  const v = got[CHANGED_FOLDERS_KEY];
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
}

export async function clearChangedFolder(folderId: string) {
  const list = await getChangedFolders();
  await area().set({ [CHANGED_FOLDERS_KEY]: list.filter((f) => f !== folderId) });
}

export function backupFileName(date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `tessera-backup-${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}.json`;
}

export function exportJson(data: AppData): string {
  return JSON.stringify({ ...data, schemaVersion: SCHEMA_VERSION }, null, 2);
}
