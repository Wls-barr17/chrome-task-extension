/** Importar carpetas de favoritos como columnas y resincronizarlas. */
import { makeCell, makeColumn } from './actions';
import { titleFromUrl } from './url';
import type { Cell, Column } from './types';

export type BNode = chrome.bookmarks.BookmarkTreeNode;

export interface FolderInfo {
  id: string;
  title: string;
  depth: number;
  /** Enlaces directos dentro de la carpeta. */
  directLinks: number;
  /** Enlaces en la carpeta y todas sus subcarpetas. */
  totalLinks: number;
  children: FolderInfo[];
}

const isFolder = (n: BNode) => !n.url;

export async function getFolderTree(): Promise<FolderInfo[]> {
  const [root] = await chrome.bookmarks.getTree();
  return (root.children ?? []).filter(isFolder).map((n) => toFolderInfo(n, 0));
}

export function toFolderInfo(n: BNode, depth: number): FolderInfo {
  const children = (n.children ?? []).filter(isFolder).map((c) => toFolderInfo(c, depth + 1));
  const directLinks = (n.children ?? []).filter((c) => !!c.url).length;
  return {
    id: n.id,
    title: n.title,
    depth,
    directLinks,
    totalLinks: directLinks + children.reduce((s, c) => s + c.totalLinks, 0),
    children,
  };
}

function linkToCell(n: BNode): Cell {
  const url = n.url as string;
  return makeCell(url, n.title?.trim() || titleFromUrl(url), { bookmarkId: n.id });
}

/** Enlaces de una carpeta; con flatten, también los de sus subcarpetas. */
export function collectCells(node: BNode, flatten: boolean): Cell[] {
  const cells: Cell[] = [];
  const walk = (n: BNode) => {
    n.children?.forEach((c) => {
      if (c.url) {
        if (/^javascript:/i.test(c.url)) return; // bookmarklets no se importan
        cells.push(linkToCell(c));
      } else if (flatten) walk(c);
    });
  };
  walk(node);
  return cells;
}

/**
 * Convierte un nodo de carpeta en columnas.
 * flatten=true: una sola columna con todo. flatten=false: una columna por carpeta y subcarpeta.
 */
export function nodeToColumns(node: BNode, flatten: boolean, skipIds: Set<string> = new Set()): Column[] {
  if (flatten) {
    return [makeColumn(node.title || 'Favoritos', { sourceFolderId: node.id, sourceFlatten: true, cells: collectCells(node, true) })];
  }
  const out: Column[] = [];
  const walk = (n: BNode, prefix: string) => {
    const title = prefix ? `${prefix} / ${n.title}` : n.title || 'Favoritos';
    out.push(makeColumn(title, { sourceFolderId: n.id, sourceFlatten: false, cells: collectCells(n, false) }));
    n.children?.forEach((c) => {
      if (!c.url && !skipIds.has(c.id)) walk(c, title);
    });
  };
  walk(node, '');
  return out;
}

export async function folderToColumns(folderId: string, flatten: boolean, skipIds?: Set<string>): Promise<Column[]> {
  const [node] = await chrome.bookmarks.getSubTree(folderId);
  return nodeToColumns(node, flatten, skipIds);
}

/**
 * Columnas para las carpetas marcadas. Si se marca una carpeta y también una de sus
 * subcarpetas, la subcarpeta no se repite dentro de la de arriba.
 */
export async function importFolders(folderIds: string[], flatten: boolean): Promise<Column[]> {
  const selected = new Set(folderIds);
  const subtrees = await Promise.all(folderIds.map((id) => chrome.bookmarks.getSubTree(id).then((r) => r[0])));
  const out: Column[] = [];
  for (const node of subtrees) {
    if (!node) continue;
    const others = new Set([...selected].filter((id) => id !== node.id));
    if (flatten) {
      const pruned = prune(node, others);
      out.push(...nodeToColumns(pruned, true));
    } else {
      out.push(...nodeToColumns(node, false, others));
    }
  }
  return out;
}

/** Copia del árbol sin las subcarpetas indicadas. */
function prune(node: BNode, remove: Set<string>): BNode {
  return {
    ...node,
    children: node.children?.filter((c) => c.url || !remove.has(c.id)).map((c) => (c.url ? c : prune(c, remove))),
  };
}

/** Contenido actual de la carpeta de origen de una columna, o null si ya no existe. */
export async function freshCellsForColumn(col: Column): Promise<Cell[] | null> {
  if (!col.sourceFolderId) return null;
  try {
    const [node] = await chrome.bookmarks.getSubTree(col.sourceFolderId);
    return collectCells(node, col.sourceFlatten ?? true);
  } catch {
    return null;
  }
}

/** Busca el título de una URL entre los favoritos (sin pedir permisos extra). */
export async function titleFromBookmarks(url: string): Promise<string | null> {
  try {
    const found = await chrome.bookmarks.search({ url });
    return found.find((b) => b.title)?.title ?? null;
  } catch {
    return null;
  }
}
