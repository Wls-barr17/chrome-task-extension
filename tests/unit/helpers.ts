import { makeCell, makeColumn } from '../../src/actions';
import { defaultSettings } from '../../src/defaults';
import { SCHEMA_VERSION, type AppData, type Sheet } from '../../src/types';

export function sheetWith(name: string, columns: { title: string; urls: string[] }[]): Sheet {
  return {
    id: crypto.randomUUID(),
    name,
    columns: columns.map((c) => makeColumn(c.title, { cells: c.urls.map((u, i) => makeCell(u, `${c.title} ${i}`)) })),
  };
}

export function appData(...sheets: Sheet[]): AppData {
  const list = sheets.length ? sheets : [sheetWith('Hoja 1', [])];
  return { schemaVersion: SCHEMA_VERSION, settings: defaultSettings(list[0].id), sheets: list };
}

export function bm(
  id: string,
  title: string,
  url?: string,
  children?: chrome.bookmarks.BookmarkTreeNode[],
): chrome.bookmarks.BookmarkTreeNode {
  return { id, title, url, children, syncing: false } as chrome.bookmarks.BookmarkTreeNode;
}
