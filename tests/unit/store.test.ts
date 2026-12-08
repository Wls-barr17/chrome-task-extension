import { describe, expect, it } from 'vitest';
import * as A from '../../src/actions';
import { __resetForTests, canUndo, data, undo, update } from '../../src/store';
import { appData, sheetWith } from './helpers';

describe('store', () => {
  it('update aplica sobre una copia y undo la revierte', () => {
    const initial = appData(sheetWith('A', [{ title: 'X', urls: ['https://a.com'] }]));
    __resetForTests(initial);
    const cellId = initial.sheets[0].columns[0].cells[0].id;
    update((d) => A.deleteCell(d, cellId), { undo: 'borrar' });
    expect(initial.sheets[0].columns[0].cells).toHaveLength(1); // el original no se toca
    expect(data.value?.sheets[0].columns[0].cells).toHaveLength(0);
    expect(canUndo()).toBe(true);
    expect(undo()).toBe(true);
    expect(data.value?.sheets[0].columns[0].cells).toHaveLength(1);
    expect(undo()).toBe(false);
  });

  it('deshacer conserva la hoja que se está viendo', () => {
    const d = appData(sheetWith('A', []), sheetWith('B', []));
    __resetForTests(d);
    update((x) => A.addColumn(x, x.sheets[0].id, 'Nueva'), { undo: 'crear' });
    update((x) => A.setActiveSheet(x, x.sheets[1].id));
    undo();
    expect(data.value?.sheets[0].columns).toHaveLength(0);
    expect(data.value?.settings.activeSheetId).toBe(d.sheets[1].id);
  });

  it('las acciones sin undo no se apilan', () => {
    __resetForTests(appData());
    update((x) => {
      x.settings.theme = 'dark';
    });
    expect(canUndo()).toBe(false);
  });
});

describe('store con chrome.storage', () => {
  it('init carga datos, setSetting guarda y flushSave escribe', async () => {
    const { init, setSetting, flushSave, firstRun, settings } = await import('../../src/store');
    const { DATA_KEY } = await import('../../src/storage');
    const { store } = await import('./setup');
    await init();
    expect(firstRun.value).toBe(true);
    setSetting('theme', 'pastel');
    expect(settings.value?.theme).toBe('pastel');
    await flushSave();
    expect((store[DATA_KEY] as { settings: { theme: string } }).settings.theme).toBe('pastel');
  });

  it('cambios de otra pestaña se aplican pero se queda la hoja visible', async () => {
    const { init } = await import('../../src/store');
    const { DATA_KEY, WRITER_KEY } = await import('../../src/storage');
    const d = appData(sheetWith('A', []), sheetWith('B', []));
    await chrome.storage.local.set({ [DATA_KEY]: d });
    await init();
    update((x) => A.setActiveSheet(x, d.sheets[1].id));
    const remote = structuredClone(d);
    remote.sheets[0].name = 'Renombrada en otra pestaña';
    remote.settings.activeSheetId = d.sheets[0].id;
    await chrome.storage.local.set({ [DATA_KEY]: remote, [WRITER_KEY]: 'otra' });
    expect(data.value?.sheets[0].name).toBe('Renombrada en otra pestaña');
    expect(data.value?.settings.activeSheetId).toBe(d.sheets[1].id);
  });

  it('replaceAll restaura un respaldo y se puede deshacer', async () => {
    const { replaceAll, undoLabel } = await import('../../src/store');
    const before = appData(sheetWith('Antes', []));
    __resetForTests(before);
    replaceAll(appData(sheetWith('Respaldo', []), sheetWith('Otra', [])), 'restaurar');
    expect(data.value?.sheets.map((s) => s.name)).toEqual(['Respaldo', 'Otra']);
    expect(undoLabel.value).toBe('restaurar');
    undo();
    expect(data.value?.sheets.map((s) => s.name)).toEqual(['Antes']);
  });

  it('update sin datos cargados falla con un mensaje claro', () => {
    __resetForTests(null);
    expect(() => update(() => {})).toThrow(/no cargados/);
  });

  it('el historial de deshacer tiene un límite', () => {
    __resetForTests(appData());
    for (let i = 0; i < 40; i++) update((x) => A.addColumn(x, x.sheets[0].id, `C${i}`), { undo: `c${i}` });
    let n = 0;
    while (undo()) n++;
    expect(n).toBe(30);
  });
});
