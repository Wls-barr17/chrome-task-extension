import { describe, expect, it } from 'vitest';
import * as A from '../../src/actions';
import { MAX_SHEETS } from '../../src/types';
import { appData, sheetWith } from './helpers';

describe('hojas', () => {
  it('respeta el límite de 5 hojas en el estado', () => {
    const d = appData();
    for (let i = 1; i < MAX_SHEETS; i++) A.addSheet(d, `H${i}`);
    expect(d.sheets).toHaveLength(MAX_SHEETS);
    expect(A.canAddSheet(d)).toBe(false);
    expect(() => A.addSheet(d, 'sobra')).toThrow(A.LimitError);
    expect(() => A.duplicateSheet(d, d.sheets[0].id)).toThrow(A.LimitError);
  });

  it('nueva hoja queda activa', () => {
    const d = appData();
    const id = A.addSheet(d, 'Trabajo', '💼');
    expect(d.settings.activeSheetId).toBe(id);
    expect(A.findSheet(d, id)?.emoji).toBe('💼');
  });

  it('duplicar crea ids nuevos en columnas y celdas', () => {
    const d = appData(sheetWith('A', [{ title: 'Dev', urls: ['https://a.com', 'https://b.com'] }]));
    const copyId = A.duplicateSheet(d, d.sheets[0].id, ' (copia)')!;
    const [orig, copy] = d.sheets;
    expect(copy.id).toBe(copyId);
    expect(copy.name).toBe('A (copia)');
    expect(copy.columns[0].id).not.toBe(orig.columns[0].id);
    expect(copy.columns[0].cells[0].id).not.toBe(orig.columns[0].cells[0].id);
    expect(copy.columns[0].cells.map((c) => c.url)).toEqual(orig.columns[0].cells.map((c) => c.url));
  });

  it('no borra la última hoja y mueve la activa al borrar', () => {
    const d = appData(sheetWith('A', []), sheetWith('B', []));
    A.setActiveSheet(d, d.sheets[1].id);
    A.deleteSheet(d, d.sheets[1].id);
    expect(d.sheets).toHaveLength(1);
    expect(d.settings.activeSheetId).toBe(d.sheets[0].id);
    A.deleteSheet(d, d.sheets[0].id);
    expect(d.sheets).toHaveLength(1);
  });

  it('reordena hojas', () => {
    const d = appData(sheetWith('A', []), sheetWith('B', []), sheetWith('C', []));
    A.moveSheet(d, 0, 2);
    expect(d.sheets.map((s) => s.name)).toEqual(['B', 'C', 'A']);
  });
});

describe('columnas', () => {
  it('agrega, renombra, mueve y borra', () => {
    const d = appData();
    const sid = d.sheets[0].id;
    const a = A.addColumn(d, sid, 'A')!;
    A.addColumn(d, sid, 'B');
    A.updateColumn(d, a, { title: 'Alfa', emoji: '🅰️', width: 'wide', collapsed: true });
    expect(d.sheets[0].columns[0]).toMatchObject({ title: 'Alfa', emoji: '🅰️', width: 'wide', collapsed: true });
    A.moveColumn(d, sid, 0, 1);
    expect(d.sheets[0].columns.map((c) => c.title)).toEqual(['B', 'Alfa']);
    A.deleteColumn(d, a);
    expect(d.sheets[0].columns.map((c) => c.title)).toEqual(['B']);
  });

  it('un título vacío no borra el nombre', () => {
    const d = appData(sheetWith('A', [{ title: 'Dev', urls: [] }]));
    A.updateColumn(d, d.sheets[0].columns[0].id, { title: '   ' });
    expect(d.sheets[0].columns[0].title).toBe('Dev');
  });

  it('mueve una columna a otra hoja', () => {
    const d = appData(sheetWith('A', [{ title: 'Dev', urls: ['https://a.com'] }]), sheetWith('B', []));
    A.moveColumnToSheet(d, d.sheets[0].columns[0].id, d.sheets[1].id);
    expect(d.sheets[0].columns).toHaveLength(0);
    expect(d.sheets[1].columns[0].title).toBe('Dev');
  });

  it('ordena A-Z sin importar mayúsculas ni números', () => {
    const d = appData(sheetWith('A', [{ title: 'X', urls: ['https://a.com', 'https://b.com', 'https://c.com'] }]));
    const col = d.sheets[0].columns[0];
    col.cells[0].title = 'zeta';
    col.cells[1].title = 'Item 10';
    col.cells[2].title = 'item 2';
    A.sortColumnAZ(d, col.id);
    expect(col.cells.map((c) => c.title)).toEqual(['item 2', 'Item 10', 'zeta']);
  });
});

describe('celdas', () => {
  it('mueve una celda entre columnas', () => {
    const d = appData(
      sheetWith('A', [
        { title: 'X', urls: ['https://1.com', 'https://2.com'] },
        { title: 'Y', urls: ['https://3.com'] },
      ]),
    );
    const [x, y] = d.sheets[0].columns;
    const moving = x.cells[0].id;
    A.moveCell(d, moving, y.id, 1);
    expect(x.cells.map((c) => c.url)).toEqual(['https://2.com']);
    expect(y.cells.map((c) => c.url)).toEqual(['https://3.com', 'https://1.com']);
  });

  it('mueve dentro de la misma columna', () => {
    const d = appData(sheetWith('A', [{ title: 'X', urls: ['https://1.com', 'https://2.com', 'https://3.com'] }]));
    const x = d.sheets[0].columns[0];
    A.moveCell(d, x.cells[0].id, x.id, 2);
    expect(x.cells.map((c) => c.url)).toEqual(['https://2.com', 'https://3.com', 'https://1.com']);
  });

  it('edita, duplica y borra', () => {
    const d = appData(sheetWith('A', [{ title: 'X', urls: ['https://1.com'] }]));
    const id = d.sheets[0].columns[0].cells[0].id;
    A.updateCell(d, id, { title: 'Uno', icon: { kind: 'emoji', value: '1️⃣' }, bg: '#fff' });
    const dup = A.duplicateCell(d, id)!;
    const cells = d.sheets[0].columns[0].cells;
    expect(cells).toHaveLength(2);
    expect(cells[1]).toMatchObject({ id: dup, title: 'Uno', icon: { kind: 'emoji', value: '1️⃣' } });
    A.deleteCell(d, id);
    expect(cells.map((c) => c.id)).toEqual([dup]);
  });
});

describe('importación', () => {
  it('no repite URLs ya presentes (normalizadas) y descarta columnas vacías', () => {
    const d = appData(sheetWith('A', [{ title: 'X', urls: ['https://www.github.com/'] }]));
    const cols = [
      A.makeColumn('Nueva', { cells: [A.makeCell('http://github.com', 'GH'), A.makeCell('https://mdn.io', 'MDN')] }),
      A.makeColumn('Vacía', { cells: [A.makeCell('https://mdn.io/', 'MDN otra vez')] }),
    ];
    const r = A.addImportedColumns(d, d.sheets[0].id, cols);
    expect(r).toEqual({ columns: 1, cells: 1, skipped: 2 });
    expect(d.sheets[0].columns.map((c) => c.title)).toEqual(['X', 'Nueva']);
  });

  it('resincroniza conservando ícono y celdas manuales', () => {
    const d = appData();
    const col = A.makeColumn('Dev', {
      sourceFolderId: 'f1',
      cells: [
        A.makeCell('https://a.com', 'A', { bookmarkId: 'b1', icon: { kind: 'emoji', value: '🅰️' } }),
        A.makeCell('https://b.com', 'B', { bookmarkId: 'b2' }),
        A.makeCell('https://manual.com', 'Manual'),
      ],
    });
    d.sheets[0].columns.push(col);
    const fresh = [A.makeCell('https://a.com', 'A nuevo', { bookmarkId: 'b1' }), A.makeCell('https://c.com', 'C', { bookmarkId: 'b3' })];
    const r = A.resyncColumn(d, col.id, fresh);
    expect(r).toEqual({ added: 1, removed: 1 });
    const cells = d.sheets[0].columns[0].cells;
    expect(cells.map((c) => c.title)).toEqual(['A nuevo', 'C', 'Manual']);
    expect(cells[0].icon).toEqual({ kind: 'emoji', value: '🅰️' });
  });
});
