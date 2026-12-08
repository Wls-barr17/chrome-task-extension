import { useRef } from 'preact/hooks';
import * as A from '../actions';
import { t } from '../i18n';
import { editMode, update } from '../store';
import type { Sheet } from '../types';
import { importOpen, promptDialog } from '../ui';
import { useSortable } from '../useSortable';
import { Column } from './Column';

export async function createColumn(sheetId: string) {
  const name = await promptDialog(t('newColumn'), '', t('create'));
  if (name) update((d) => A.addColumn(d, sheetId, name));
}

/** Flechas entre celdas: arriba/abajo en la columna, izquierda/derecha entre columnas. */
function onGridKeyDown(e: KeyboardEvent) {
  if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  const el = document.activeElement as HTMLElement | null;
  if (!el?.classList.contains('cell-link')) return;
  const col = Number(el.dataset.col);
  const row = Number(el.dataset.row);
  const grid = e.currentTarget as HTMLElement;
  const columns = [...grid.querySelectorAll<HTMLElement>('.cells')];
  const linksIn = (c: number) => [...(columns[c]?.querySelectorAll<HTMLElement>('.cell-link') ?? [])];
  let target: HTMLElement | undefined;
  if (e.key === 'ArrowDown') target = linksIn(col)[row + 1];
  else if (e.key === 'ArrowUp') target = linksIn(col)[row - 1];
  else if (e.key === 'Home') target = linksIn(col)[0];
  else if (e.key === 'End') target = linksIn(col).at(-1);
  else {
    const step = e.key === 'ArrowRight' ? 1 : -1;
    for (let c = col + step; c >= 0 && c < columns.length; c += step) {
      const links = linksIn(c);
      if (links.length && columns[c].offsetParent !== null) {
        target = links[Math.min(row, links.length - 1)];
        break;
      }
    }
  }
  if (target) {
    e.preventDefault();
    target.focus();
  }
}

export function Grid({ sheet }: { sheet: Sheet }) {
  return sheet.columns.length === 0 ? <EmptySheet sheet={sheet} /> : <Columns sheet={sheet} />;
}

function EmptySheet({ sheet }: { sheet: Sheet }) {
  return (
    <div class="empty-sheet">
      <p class="empty-title">{t('emptySheetTitle')}</p>
      <p class="empty-sub">{t('emptySheetSub')}</p>
      <div class="empty-actions">
        <button class="btn btn-primary" onClick={() => (importOpen.value = true)}>
          ⭐ {t('importBookmarks')}
        </button>
        <button class="btn" onClick={() => void createColumn(sheet.id)}>
          ＋ {t('createColumn')}
        </button>
      </div>
    </div>
  );
}

function Columns({ sheet }: { sheet: Sheet }) {
  const ref = useRef<HTMLDivElement>(null);
  const edit = editMode.value;

  useSortable(ref, {
    enabled: edit,
    group: 'columns',
    draggable: '.column',
    handle: '.col-handle',
    onMove: ({ oldIndex, newIndex }) => update((d) => A.moveColumn(d, sheet.id, oldIndex, newIndex), { undo: t('undoMoveColumn') }),
  });

  return (
    <div ref={ref} class="grid" onKeyDown={onGridKeyDown}>
      {sheet.columns.map((c, i) => (
        <Column key={c.id} col={c} sheet={sheet} colIndex={i} />
      ))}
      <button class="add-column" onClick={() => void createColumn(sheet.id)}>
        ＋ {t('column')}
      </button>
    </div>
  );
}
