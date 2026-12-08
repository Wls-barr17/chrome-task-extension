/**
 * Estado central. La interfaz solo lee estas señales y llama a estas funciones;
 * nunca habla directo con chrome.*.
 */
import { computed, signal } from '@preact/signals';
import * as A from './actions';
import { createDebouncedSaver, loadData, onExternalChange, saveData, type LoadResult } from './storage';
import type { AppData, Settings } from './types';

export const data = signal<AppData | null>(null);
export const loadWarning = signal<LoadResult['warning']>(undefined);
export const firstRun = signal(false);
export const editMode = signal(false);

export const sheet = computed(() => (data.value ? A.activeSheet(data.value) : null));
export const settings = computed(() => data.value?.settings ?? null);

const UNDO_LIMIT = 30;
const undoStack: { data: AppData; label: string }[] = [];
export const undoLabel = signal<string | null>(null);

const saver = createDebouncedSaver(saveData);

export async function init() {
  const res = await loadData();
  data.value = res.data;
  firstRun.value = res.firstRun;
  loadWarning.value = res.warning;
  onExternalChange((incoming) => {
    // Otra pestaña guardó: tomamos sus datos pero conservamos la hoja que se ve aquí.
    const current = data.value;
    const keepActive = current && incoming.sheets.some((s) => s.id === current.settings.activeSheetId);
    data.value = keepActive ? { ...incoming, settings: { ...incoming.settings, activeSheetId: current.settings.activeSheetId } } : incoming;
  });
  const flush = () => void saver.flush();
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
}

export interface UpdateOptions {
  /** Si se da, la acción se puede deshacer con Ctrl+Z y se muestra este texto. */
  undo?: string;
}

/** Aplica una acción sobre una copia del estado y la guarda con retraso. */
export function update<R>(fn: (draft: AppData) => R, opts: UpdateOptions = {}): R {
  const current = data.value;
  if (!current) throw new Error('Datos no cargados');
  const draft = structuredClone(current);
  const result = fn(draft);
  if (opts.undo) {
    undoStack.push({ data: current, label: opts.undo });
    if (undoStack.length > UNDO_LIMIT) undoStack.shift();
    undoLabel.value = opts.undo;
  }
  data.value = draft;
  saver.schedule(draft);
  return result;
}

export function undo(): boolean {
  const prev = undoStack.pop();
  if (!prev || !data.value) return false;
  // Se conserva la hoja activa si todavía existe.
  const active = data.value.settings.activeSheetId;
  const restored = prev.data.sheets.some((s) => s.id === active)
    ? { ...prev.data, settings: { ...prev.data.settings, activeSheetId: active } }
    : prev.data;
  data.value = restored;
  saver.schedule(restored);
  undoLabel.value = undoStack.at(-1)?.label ?? null;
  return true;
}

export function canUndo() {
  return undoStack.length > 0;
}

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  update((d) => {
    d.settings[key] = value;
  });
}

/** Reemplaza todo (importar un respaldo JSON). Se puede deshacer. */
export function replaceAll(next: AppData, label: string) {
  update(
    (d) => {
      d.schemaVersion = next.schemaVersion;
      d.settings = next.settings;
      d.sheets = next.sheets;
    },
    { undo: label },
  );
}

export function flushSave() {
  return saver.flush();
}

// Solo para pruebas.
export function __resetForTests(d: AppData | null) {
  data.value = d;
  undoStack.length = 0;
  undoLabel.value = null;
}
