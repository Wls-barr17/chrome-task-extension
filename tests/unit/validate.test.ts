import { describe, expect, it } from 'vitest';
import { migrate, parseAppData } from '../../src/validate';
import { exportJson } from '../../src/storage';
import { SCHEMA_VERSION } from '../../src/types';
import { appData, sheetWith } from './helpers';
import v1 from './fixtures/backup-v1.json';

describe('parseAppData', () => {
  it('acepta un respaldo exportado sin perder nada', () => {
    const d = appData(sheetWith('A', [{ title: 'X', urls: ['https://a.com', 'https://b.com'] }]), sheetWith('B', []));
    d.sheets[0].columns[0].cells[0].icon = { kind: 'letter', color: '#123456' };
    const r = parseAppData(JSON.parse(exportJson(d)));
    expect(r.ok && r.data).toEqual(d);
  });

  it('carga el archivo de ejemplo de la versión 1', () => {
    const r = parseAppData(v1);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.sheets).toHaveLength(2);
    expect(r.data.sheets[0].columns[0].cells).toHaveLength(3);
    expect(r.data.settings.theme).toBe('dark');
  });

  it('rechaza más de 5 hojas', () => {
    const d = appData(...Array.from({ length: 6 }, (_, i) => sheetWith(`H${i}`, [])));
    const r = parseAppData(d);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/5/);
  });

  it('rechaza datos sin hojas, no-objetos y versiones del futuro', () => {
    expect(parseAppData({ schemaVersion: 1, sheets: [] }).ok).toBe(false);
    expect(parseAppData('hola').ok).toBe(false);
    expect(parseAppData(null).ok).toBe(false);
    expect(parseAppData({ schemaVersion: SCHEMA_VERSION + 1, sheets: [{}] }).ok).toBe(false);
  });

  it('rechaza una celda sin URL indicando dónde', () => {
    const r = parseAppData({ schemaVersion: 1, sheets: [{ name: 'A', columns: [{ title: 'X', cells: [{ title: 'sin url' }] }] }] });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('sheets[0].columns[0].cells[0]');
  });

  it('completa ajustes que faltan y corrige valores fuera de rango', () => {
    const r = parseAppData({ schemaVersion: 1, settings: { theme: 'neón', fontSize: 40 }, sheets: [{ name: 'A', columns: [] }] });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.settings.theme).toBe('system');
    expect(r.data.settings.fontSize).toBe(18);
    expect(r.data.settings.activeSheetId).toBe(r.data.sheets[0].id);
  });

  it('regenera ids repetidos', () => {
    const r = parseAppData({
      schemaVersion: 1,
      sheets: [{ id: 'x', name: 'A', columns: [{ id: 'x', title: 'C', cells: [{ id: 'x', url: 'https://a.com' }] }] }],
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const ids = [r.data.sheets[0].id, r.data.sheets[0].columns[0].id, r.data.sheets[0].columns[0].cells[0].id];
    expect(new Set(ids).size).toBe(3);
  });
});

describe('migrate', () => {
  it('aplica las migraciones en orden', () => {
    const calls: number[] = [];
    const migrations = {
      1: (d: Record<string, unknown>) => (calls.push(1), { ...d, a: 1 }),
      2: (d: Record<string, unknown>) => (calls.push(2), { ...d, b: (d.a as number) + 1 }),
    };
    const { data, from } = migrate({ schemaVersion: 1 }, 3, migrations);
    expect(calls).toEqual([1, 2]);
    expect(from).toBe(1);
    expect(data).toEqual({ schemaVersion: 3, a: 1, b: 2 });
  });

  it('falla si falta una migración', () => {
    expect(() => migrate({ schemaVersion: 1 }, 2, {})).toThrow(/v1 a v2/);
  });
});
