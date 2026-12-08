import { useRef, useState } from 'preact/hooks';
import * as A from '../actions';
import { freshCellsForColumn, titleFromBookmarks } from '../bookmarks';
import { t } from '../i18n';
import { clearChangedFolder } from '../storage';
import { data, editMode, update } from '../store';
import { ACCENT_COLORS, WIDTHS, type Column as ColumnT, type Sheet } from '../types';
import {
  changedFolders,
  confirmDialog,
  hoveredColumnId,
  openMenu,
  openMenuAt,
  pickEmoji,
  promptDialog,
  showToast,
  type MenuEntry,
} from '../ui';
import { parseUserUrl, titleFromUrl } from '../url';
import { useSortable } from '../useSortable';
import { AutoInput } from './AutoInput';
import { Cell } from './Cell';
import { undoToast } from './undoToast';

/** Crea una celda a partir de una URL; el título sale de los favoritos si existe. */
export async function addUrlToColumn(columnId: string, url: string) {
  const title = (await titleFromBookmarks(url)) ?? titleFromUrl(url);
  const id = update((d) => A.addCell(d, columnId, A.makeCell(url, title)), { undo: t('undoAddCell') });
  showToast(t('cellAdded', title));
  return id;
}

export async function resync(col: ColumnT) {
  const fresh = await freshCellsForColumn(col);
  if (!fresh) {
    showToast(t('resyncFolderMissing'), { kind: 'error' });
    return;
  }
  const res = update((d) => A.resyncColumn(d, col.id, fresh), { undo: t('undoResync') });
  if (col.sourceFolderId) {
    await clearChangedFolder(col.sourceFolderId);
    const next = new Set(changedFolders.value);
    next.delete(col.sourceFolderId);
    changedFolders.value = next;
  }
  showToast(t('resyncDone', res.added, res.removed));
}

function columnMenu(col: ColumnT, sheet: Sheet, anchor: HTMLElement | null): MenuEntry[] {
  const others = data.value?.sheets.filter((s) => s.id !== sheet.id) ?? [];
  const entries: MenuEntry[] = [
    {
      label: t('rename'),
      icon: '✏️',
      onSelect: async () => {
        const name = await promptDialog(t('renameColumn'), col.title, t('save'));
        if (name) update((d) => A.updateColumn(d, col.id, { title: name }));
      },
    },
    {
      label: t('chooseEmoji'),
      icon: '😀',
      onSelect: async () => {
        const e = await pickEmoji(anchor ?? document.body);
        if (e !== undefined) update((d) => A.updateColumn(d, col.id, { emoji: e ?? undefined }));
      },
    },
    { label: t('addLink'), icon: '＋', onSelect: () => document.getElementById(`add-${col.id}`)?.click() },
    'separator',
    {
      label: t('sortAZ'),
      icon: '↕',
      disabled: col.cells.length < 2,
      onSelect: () => update((d) => A.sortColumnAZ(d, col.id), { undo: t('undoSort') }),
    },
    {
      label: t('openAll', col.cells.length),
      icon: '↗',
      disabled: col.cells.length === 0,
      onSelect: async () => {
        if (col.cells.length > 10 && !(await confirmDialog(t('openAllConfirm', col.cells.length), t('openAllOk')))) return;
        col.cells.forEach((c) => chrome.tabs.create({ url: c.url, active: false }));
      },
    },
  ];
  if (col.sourceFolderId) {
    entries.push({ label: t('resync'), icon: '🔄', onSelect: () => void resync(col) });
  }
  entries.push(
    {
      label: col.collapsed ? t('expand') : t('collapse'),
      icon: col.collapsed ? '▸' : '▾',
      onSelect: () => update((d) => A.updateColumn(d, col.id, { collapsed: !col.collapsed })),
    },
    'separator',
    ...WIDTHS.map((w): MenuEntry => ({
      label: (col.width === w ? '✓ ' : '') + t(`width_${w}`),
      icon: '↔',
      onSelect: () => update((d) => A.updateColumn(d, col.id, { width: w })),
    })),
    'separator',
    {
      label: t('accentColor'),
      icon: '🎨',
      onSelect: () => anchor && openMenuAt(anchor, colorMenu(col)),
    },
  );
  if (others.length) {
    entries.push(
      'separator',
      ...others.map((s): MenuEntry => ({
        label: t('moveToSheet', `${s.emoji ? s.emoji + ' ' : ''}${s.name}`),
        icon: '→',
        onSelect: () => {
          update((d) => A.moveColumnToSheet(d, col.id, s.id), { undo: t('undoMoveColumn') });
          undoToast(t('columnMoved', col.title, s.name));
        },
      })),
    );
  }
  entries.push('separator', {
    label: t('deleteColumn'),
    icon: '🗑️',
    danger: true,
    onSelect: async () => {
      if (col.cells.length > 0 && !(await confirmDialog(t('deleteColumnConfirm', col.title, col.cells.length), t('delete')))) return;
      update((d) => A.deleteColumn(d, col.id), { undo: t('undoDeleteColumn', col.title) });
      undoToast(t('columnDeleted', col.title));
    },
  });
  return entries;
}

function colorMenu(col: ColumnT): MenuEntry[] {
  return [
    { label: t('noColor'), icon: '○', onSelect: () => update((d) => A.updateColumn(d, col.id, { color: undefined })) },
    ...ACCENT_COLORS.map((c, i): MenuEntry => ({
      label: (col.color === c ? '✓ ' : '') + t('colorN', i + 1),
      icon: '●',
      color: c,
      onSelect: () => update((d) => A.updateColumn(d, col.id, { color: c })),
    })),
  ];
}

export function Column({ col, sheet, colIndex }: { col: ColumnT; sheet: Sheet; colIndex: number }) {
  const listRef = useRef<HTMLUListElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [renaming, setRenaming] = useState(false);
  const edit = editMode.value;
  const stale = !!col.sourceFolderId && changedFolders.value.has(col.sourceFolderId);

  useSortable(listRef, {
    enabled: edit,
    group: 'cells',
    draggable: '.cell',
    onMove: ({ to, newIndex, item }) => {
      const cellId = item.dataset.cellId;
      const toCol = to.dataset.columnId;
      if (cellId && toCol) update((d) => A.moveCell(d, cellId, toCol, newIndex), { undo: t('undoMoveCell') });
    },
  });

  const submitAdd = async (e: Event) => {
    e.preventDefault();
    const url = parseUserUrl(draft);
    if (!url) {
      showToast(t('invalidUrl'), { kind: 'error' });
      return;
    }
    setDraft('');
    setAdding(false);
    await addUrlToColumn(col.id, url);
  };

  const style: Record<string, string> = {};
  if (col.color) style['--col-accent'] = col.color;

  return (
    <section
      class={`column width-${col.width}${col.collapsed ? ' collapsed' : ''}${col.color ? ' has-accent' : ''}`}
      data-column-id={col.id}
      style={style}
      aria-label={col.title}
      onMouseEnter={() => (hoveredColumnId.value = col.id)}
      onMouseLeave={() => hoveredColumnId.value === col.id && (hoveredColumnId.value = null)}
    >
      <header class="column-head" onContextMenu={(e) => openMenu(e, columnMenu(col, sheet, menuBtn.current))}>
        {edit && (
          <span class="drag-handle col-handle" title={t('dragToMove')} aria-hidden="true">
            ⠿
          </span>
        )}
        <button
          class="icon-btn collapse-btn"
          aria-expanded={!col.collapsed}
          aria-label={col.collapsed ? t('expand') : t('collapse')}
          title={col.collapsed ? t('expand') : t('collapse')}
          onClick={() => update((d) => A.updateColumn(d, col.id, { collapsed: !col.collapsed }))}
        >
          {col.collapsed ? '▸' : '▾'}
        </button>
        {col.emoji && (
          <button
            class="col-emoji"
            aria-label={t('chooseEmoji')}
            onClick={async (e) => {
              const v = await pickEmoji(e.currentTarget);
              if (v !== undefined) update((d) => A.updateColumn(d, col.id, { emoji: v ?? undefined }));
            }}
          >
            {col.emoji}
          </button>
        )}
        {renaming ? (
          <AutoInput
            select
            class="inline-input col-title-input"
            defaultValue={col.title}
            aria-label={t('renameColumn')}
            onBlur={(e) => {
              update((d) => A.updateColumn(d, col.id, { title: e.currentTarget.value }));
              setRenaming(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
              if (e.key === 'Escape') {
                e.currentTarget.value = col.title;
                e.currentTarget.blur();
              }
            }}
          />
        ) : (
          <h2 class="col-title" onDblClick={() => setRenaming(true)} title={t('dblClickRename')}>
            {col.title}
          </h2>
        )}
        <span class="col-count" aria-label={t('linksCount', col.cells.length)}>
          {col.cells.length}
        </span>
        {stale && (
          <button class="icon-btn stale-btn" title={t('folderChanged')} aria-label={t('folderChanged')} onClick={() => void resync(col)}>
            🔄
          </button>
        )}
        <button
          ref={menuBtn}
          class="icon-btn col-menu-btn"
          aria-label={t('columnMenu', col.title)}
          aria-haspopup="menu"
          title={t('columnMenuShort')}
          onClick={(e) => openMenuAt(e.currentTarget, columnMenu(col, sheet, e.currentTarget))}
        >
          ⋯
        </button>
      </header>
      <div class="column-body" hidden={col.collapsed}>
        <ul ref={listRef} class="cells" data-column-id={col.id}>
          {col.cells.map((c, i) => (
            <Cell key={c.id} cell={c} colIndex={colIndex} cellIndex={i} />
          ))}
        </ul>
        {col.cells.length === 0 && !adding && <p class="col-empty">{t('emptyColumn')}</p>}
        {adding ? (
          <form class="add-form" onSubmit={submitAdd}>
            <AutoInput
              class="inline-input"
              type="text"
              inputMode="url"
              placeholder={t('pasteUrl')}
              aria-label={t('pasteUrl')}
              value={draft}
              onInput={(e) => setDraft(e.currentTarget.value)}
              onKeyDown={(e) => e.key === 'Escape' && (setAdding(false), setDraft(''))}
              onBlur={() => !draft && setAdding(false)}
            />
          </form>
        ) : (
          <button id={`add-${col.id}`} class="add-link" onClick={() => setAdding(true)}>
            + {t('link')}
          </button>
        )}
      </div>
    </section>
  );
}
