/** Estado de la interfaz que no se guarda: paneles abiertos, menús, avisos. */
import { signal } from '@preact/signals';

export const settingsOpen = signal(false);
export const importOpen = signal(false);
export const searchOpen = signal(false);
/** Celda en edición: id existente o null. */
export const editingCellId = signal<string | null>(null);
/** Columna sobre la que está el mouse, para pegar URLs. */
export const hoveredColumnId = signal<string | null>(null);
/** Carpetas de favoritos que cambiaron desde la última resincronización. */
export const changedFolders = signal<Set<string>>(new Set());
/** Contador para volver a pedir favicons de una celda ("refrescar ícono"). */
export const faviconNonce = signal<Record<string, number>>({});

// ---------- menú contextual ----------

export interface MenuItem {
  label: string;
  icon?: string;
  /** Color del ícono (muestras de color). */
  color?: string;
  danger?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}
export type MenuEntry = MenuItem | 'separator';

export const contextMenu = signal<{ x: number; y: number; items: MenuEntry[]; returnFocus?: HTMLElement | null } | null>(null);

export function openMenu(e: MouseEvent | { clientX: number; clientY: number }, items: MenuEntry[]) {
  if ('preventDefault' in e) e.preventDefault();
  contextMenu.value = {
    x: e.clientX,
    y: e.clientY,
    items,
    returnFocus: document.activeElement as HTMLElement | null,
  };
}

/** Abre el menú debajo de un botón (para el botón "⋯" y el teclado). */
export function openMenuAt(el: HTMLElement, items: MenuEntry[]) {
  const r = el.getBoundingClientRect();
  contextMenu.value = { x: r.left, y: r.bottom + 4, items, returnFocus: el };
}

// ---------- confirmación ----------

export const confirmState = signal<{ message: string; ok: string; resolve: (v: boolean) => void } | null>(null);

export function confirmDialog(message: string, ok: string): Promise<boolean> {
  return new Promise((resolve) => {
    confirmState.value = { message, ok, resolve };
  });
}

// ---------- texto (renombrar, nueva hoja, etc.) ----------

export const promptState = signal<{
  title: string;
  value: string;
  ok: string;
  resolve: (v: string | null) => void;
} | null>(null);

export function promptDialog(title: string, value: string, ok: string): Promise<string | null> {
  return new Promise((resolve) => {
    promptState.value = { title, value, ok, resolve };
  });
}

// ---------- selector de emoji ----------

export const emojiState = signal<{ x: number; y: number; allowClear: boolean; resolve: (v: string | null | undefined) => void } | null>(
  null,
);

/**
 * Abre el selector junto a un elemento.
 * Resuelve con el emoji, con null si se eligió "quitar", o undefined si se cerró.
 */
export function pickEmoji(anchor: HTMLElement, allowClear = true): Promise<string | null | undefined> {
  const r = anchor.getBoundingClientRect();
  return new Promise((resolve) => {
    emojiState.value = { x: r.left, y: r.bottom + 6, allowClear, resolve };
  });
}

// ---------- avisos ----------

export interface Toast {
  id: number;
  message: string;
  action?: { label: string; run: () => void };
  kind?: 'info' | 'error';
}
export const toasts = signal<Toast[]>([]);
let toastSeq = 0;

export function showToast(message: string, opts: Omit<Toast, 'id' | 'message'> & { ms?: number } = {}) {
  const id = ++toastSeq;
  toasts.value = [...toasts.value, { id, message, action: opts.action, kind: opts.kind }];
  setTimeout(() => dismissToast(id), opts.ms ?? (opts.action ? 6000 : 3500));
}

export function dismissToast(id: number) {
  toasts.value = toasts.value.filter((t) => t.id !== id);
}

/** true si el foco está en un campo de texto (para no robar atajos). */
export function isTyping(): boolean {
  const el = document.activeElement as HTMLElement | null;
  if (!el) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
  if (el.tagName === 'INPUT') {
    const type = (el as HTMLInputElement).type;
    return !['checkbox', 'radio', 'range', 'button', 'submit', 'color'].includes(type);
  }
  return el.tagName === 'EMOJI-PICKER';
}
