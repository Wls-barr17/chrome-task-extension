import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DATA_KEY,
  WRITER_KEY,
  backupFileName,
  createDebouncedSaver,
  loadData,
  onExternalChange,
  saveData,
  writerId,
} from '../../src/storage';
import { appData, sheetWith } from './helpers';
import { store } from './setup';

describe('loadData', () => {
  it('la primera vez crea una hoja vacía, sin enlaces de ejemplo', async () => {
    const r = await loadData();
    expect(r.firstRun).toBe(true);
    expect(r.data.sheets).toHaveLength(1);
    expect(r.data.sheets).toHaveLength(1);
    expect(r.data.sheets[0].columns).toHaveLength(0); // sin enlaces de ejemplo
    expect(store[DATA_KEY]).toEqual(r.data);
  });

  it('carga lo guardado', async () => {
    const d = appData(sheetWith('Mía', [{ title: 'X', urls: ['https://a.com'] }]));
    store[DATA_KEY] = d;
    const r = await loadData();
    expect(r.firstRun).toBe(false);
    expect(r.data).toEqual(d);
    expect(r.warning).toBeUndefined();
  });

  it('si los datos están dañados guarda una copia intacta y avisa', async () => {
    const broken = { schemaVersion: 1, sheets: 'esto no es una lista' };
    store[DATA_KEY] = broken;
    const r = await loadData();
    expect(r.warning?.kind).toBe('corrupt');
    const key = r.warning && 'backupKey' in r.warning ? r.warning.backupKey : '';
    expect(key).toMatch(/^tessera:corrupt-/);
    expect(store[key]).toEqual(broken);
  });
});

describe('guardado con retraso', () => {
  afterEach(() => vi.useRealTimers());

  it('agrupa cambios seguidos en una sola escritura a los 300 ms', async () => {
    vi.useFakeTimers();
    const save = vi.fn(async () => {});
    const s = createDebouncedSaver(save, 300);
    const a = appData();
    s.schedule(a);
    s.schedule(a);
    s.schedule(a);
    await vi.advanceTimersByTimeAsync(299);
    expect(save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('flush guarda de inmediato lo pendiente', async () => {
    const save = vi.fn(async () => {});
    const s = createDebouncedSaver(save, 10_000);
    s.schedule(appData());
    expect(s.hasPending()).toBe(true);
    await s.flush();
    expect(save).toHaveBeenCalledTimes(1);
    expect(s.hasPending()).toBe(false);
  });
});

describe('varias pestañas', () => {
  it('avisa de cambios de otra pestaña e ignora los propios', async () => {
    const cb = vi.fn();
    const off = onExternalChange(cb);
    await saveData(appData());
    expect(cb).not.toHaveBeenCalled();
    await chrome.storage.local.set({ [DATA_KEY]: appData(sheetWith('Otra', [])), [WRITER_KEY]: 'otra-pestaña' });
    expect(cb).toHaveBeenCalledTimes(1);
    expect(cb.mock.calls[0][0].sheets[0].name).toBe('Otra');
    off();
    expect(writerId).toBeTruthy();
  });
});

it('nombre del archivo de respaldo', () => {
  expect(backupFileName(new Date(2026, 0, 5))).toBe('tessera-backup-2026-01-05.json');
});
