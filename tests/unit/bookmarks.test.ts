import { describe, expect, it } from 'vitest';
import { freshCellsForColumn, getFolderTree, importFolders, titleFromBookmarks } from '../../src/bookmarks';
import { makeColumn } from '../../src/actions';
import { bm } from './helpers';
import { setBookmarkTree } from './setup';

function sampleTree() {
  return [
    bm('0', '', undefined, [
      bm('1', 'Barra de favoritos', undefined, [
        bm('10', 'Dev', undefined, [
          bm('100', 'GitHub', 'https://github.com/'),
          bm('101', '', 'https://developer.mozilla.org/'),
          bm('11', 'Docs', undefined, [bm('110', 'Vite', 'https://vite.dev/'), bm('111', 'JS', 'javascript:alert(1)')]),
        ]),
        bm('20', 'Noticias', undefined, [bm('200', 'BBC', 'https://bbc.com/')]),
      ]),
      bm('2', 'Otros favoritos', undefined, []),
    ]),
  ];
}

describe('importar favoritos', () => {
  it('lista solo carpetas con su número de enlaces', async () => {
    setBookmarkTree(sampleTree());
    const tree = await getFolderTree();
    expect(tree.map((f) => f.title)).toEqual(['Barra de favoritos', 'Otros favoritos']);
    const dev = tree[0].children[0];
    expect(dev).toMatchObject({ title: 'Dev', directLinks: 2, totalLinks: 4 });
  });

  it('aplanar: una columna con todos los enlaces, sin bookmarklets, título desde el dominio si falta', async () => {
    setBookmarkTree(sampleTree());
    const cols = await importFolders(['10'], true);
    expect(cols).toHaveLength(1);
    expect(cols[0]).toMatchObject({ title: 'Dev', sourceFolderId: '10', sourceFlatten: true });
    expect(cols[0].cells.map((c) => c.title)).toEqual(['GitHub', 'Mozilla', 'Vite']);
    expect(cols[0].cells[0].bookmarkId).toBe('100');
  });

  it('separadas: una columna por carpeta y subcarpeta', async () => {
    setBookmarkTree(sampleTree());
    const cols = await importFolders(['10'], false);
    expect(cols.map((c) => c.title)).toEqual(['Dev', 'Dev / Docs']);
    expect(cols[1].cells.map((c) => c.url)).toEqual(['https://vite.dev/']);
  });

  it('si se marcan la carpeta y una subcarpeta, la subcarpeta no se repite', async () => {
    setBookmarkTree(sampleTree());
    const cols = await importFolders(['10', '11'], true);
    expect(cols.map((c) => c.title)).toEqual(['Dev', 'Docs']);
    expect(cols[0].cells.map((c) => c.title)).toEqual(['GitHub', 'Mozilla']);
  });

  it('resincronizar lee el contenido actual de la carpeta', async () => {
    setBookmarkTree(sampleTree());
    const fresh = await freshCellsForColumn(makeColumn('Noticias', { sourceFolderId: '20', sourceFlatten: true }));
    expect(fresh?.map((c) => c.url)).toEqual(['https://bbc.com/']);
    expect(await freshCellsForColumn(makeColumn('Borrada', { sourceFolderId: '999' }))).toBeNull();
  });

  it('busca el título de una URL en los favoritos', async () => {
    setBookmarkTree(sampleTree());
    expect(await titleFromBookmarks('https://github.com/')).toBe('GitHub');
    expect(await titleFromBookmarks('https://nada.com/')).toBeNull();
  });

  it('un árbol grande (600 favoritos, 4 niveles, 10 carpetas) importa en menos de 1 s', async () => {
    let id = 1000;
    const level = (depth: number, name: string): chrome.bookmarks.BookmarkTreeNode =>
      bm(String(id++), name, undefined, [
        ...Array.from({ length: 15 }, (_, i) => bm(String(id++), `${name}-${i}`, `https://site${id}.com/p/${i}`)),
        ...(depth < 4 ? [level(depth + 1, `${name}.${depth}`)] : []),
      ]);
    const folders = Array.from({ length: 10 }, (_, i) => level(1, `F${i}`));
    setBookmarkTree([bm('0', '', undefined, [bm('1', 'Barra', undefined, folders)])]);
    const t0 = performance.now();
    const cols = await importFolders(
      folders.map((f) => f.id),
      true,
    );
    const ms = performance.now() - t0;
    expect(cols).toHaveLength(10);
    expect(cols.reduce((n, c) => n + c.cells.length, 0)).toBe(600);
    expect(ms).toBeLessThan(1000);
  });
});
