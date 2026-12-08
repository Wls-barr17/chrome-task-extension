/** Simulación mínima de las APIs chrome.* para las pruebas unitarias. */
import { beforeEach, vi } from 'vitest';

type Listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => void;

export const store: Record<string, unknown> = {};
const listeners = new Set<Listener>();
export let bookmarkTree: chrome.bookmarks.BookmarkTreeNode[] = [];

export function setBookmarkTree(tree: chrome.bookmarks.BookmarkTreeNode[]) {
  bookmarkTree = tree;
}

function findNode(id: string, nodes = bookmarkTree): chrome.bookmarks.BookmarkTreeNode | undefined {
  for (const n of nodes) {
    if (n.id === id) return n;
    const f = n.children && findNode(id, n.children);
    if (f) return f;
  }
  return undefined;
}

const chromeMock = {
  runtime: {
    id: 'test-extension-id',
    getURL: (p: string) => `chrome-extension://test-extension-id/${p.replace(/^\//, '')}`,
    getManifest: () => ({ version: '1.0.0' }),
  },
  i18n: { getUILanguage: () => 'es' },
  storage: {
    local: {
      get: vi.fn(async (key: string | string[]) => {
        const keys = Array.isArray(key) ? key : [key];
        const out: Record<string, unknown> = {};
        for (const k of keys) if (k in store) out[k] = structuredClone(store[k]);
        return out;
      }),
      set: vi.fn(async (items: Record<string, unknown>) => {
        const changes: Record<string, chrome.storage.StorageChange> = {};
        for (const [k, v] of Object.entries(items)) {
          changes[k] = { oldValue: store[k], newValue: structuredClone(v) };
          store[k] = structuredClone(v);
        }
        listeners.forEach((l) => l(changes, 'local'));
      }),
    },
    onChanged: {
      addListener: (l: Listener) => listeners.add(l),
      removeListener: (l: Listener) => listeners.delete(l),
    },
  },
  bookmarks: {
    getTree: vi.fn(async () => structuredClone(bookmarkTree)),
    getSubTree: vi.fn(async (id: string) => {
      const n = findNode(id);
      if (!n) throw new Error(`Can't find bookmark for id ${id}`);
      return [structuredClone(n)];
    }),
    search: vi.fn(async ({ url }: { url: string }) => {
      const out: chrome.bookmarks.BookmarkTreeNode[] = [];
      const walk = (ns: chrome.bookmarks.BookmarkTreeNode[]) =>
        ns.forEach((n) => {
          if (n.url === url) out.push(n);
          if (n.children) walk(n.children);
        });
      walk(bookmarkTree);
      return out;
    }),
  },
  tabs: { create: vi.fn(), update: vi.fn() },
};

(globalThis as unknown as { chrome: typeof chromeMock }).chrome = chromeMock;

beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
  bookmarkTree = [];
});
