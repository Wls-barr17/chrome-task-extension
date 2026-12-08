import { memo } from 'preact/compat';
import * as A from '../actions';
import { t } from '../i18n';
import { editMode, settings, update } from '../store';
import { editingCellId, faviconNonce, openMenu, openMenuAt, showToast, type MenuEntry } from '../ui';
import { hostnameOf } from '../url';
import { undoToast } from './undoToast';
import { CellIcon } from './CellIcon';
import type { Cell as CellT } from '../types';

export function cellMenu(cell: CellT): MenuEntry[] {
  return [
    { label: t('openNewTab'), icon: '↗', onSelect: () => chrome.tabs.create({ url: cell.url, active: false }) },
    'separator',
    { label: t('edit'), icon: '✏️', onSelect: () => (editingCellId.value = cell.id) },
    { label: t('changeIcon'), icon: '🖼️', onSelect: () => (editingCellId.value = cell.id) },
    {
      label: t('refreshIcon'),
      icon: '🔄',
      onSelect: () => {
        faviconNonce.value = { ...faviconNonce.value, [cell.id]: Date.now() };
      },
    },
    {
      label: t('duplicate'),
      icon: '⧉',
      onSelect: () => update((d) => A.duplicateCell(d, cell.id), { undo: t('undoDuplicateCell') }),
    },
    {
      label: t('copyUrl'),
      icon: '🔗',
      onSelect: () => navigator.clipboard.writeText(cell.url).then(() => showToast(t('urlCopied'))),
    },
    'separator',
    {
      label: t('delete'),
      icon: '🗑️',
      danger: true,
      onSelect: () => {
        update((d) => A.deleteCell(d, cell.id), { undo: t('undoDeleteCell', cell.title) });
        undoToast(t('cellDeleted', cell.title));
      },
    },
  ];
}

export const Cell = memo(function Cell({ cell, colIndex, cellIndex }: { cell: CellT; colIndex: number; cellIndex: number }) {
  const s = settings.value;
  if (!s) return null;
  const edit = editMode.value;
  const domain = hostnameOf(cell.url);
  const showTitle = s.showTitles || !s.showIcons;
  const label = cell.title || domain;
  return (
    <li class="cell" data-cell-id={cell.id} style={cell.bg ? { '--cell-bg': cell.bg } : undefined}>
      <a
        class="cell-link"
        href={cell.url}
        target={s.openInNewTab ? '_blank' : undefined}
        rel={s.openInNewTab ? 'noopener' : undefined}
        title={`${label}\n${cell.url}`}
        aria-label={showTitle ? undefined : label}
        data-col={colIndex}
        data-row={cellIndex}
        draggable={false}
        onClick={(e) => {
          if (edit) {
            e.preventDefault();
            editingCellId.value = cell.id;
          } else if (/^(chrome|edge|brave|file):/i.test(cell.url) && !e.ctrlKey && !e.metaKey && e.button === 0) {
            // Chrome no deja abrir estas URL con un enlace normal; se hace por la API.
            e.preventDefault();
            if (s.openInNewTab || e.shiftKey) chrome.tabs.create({ url: cell.url });
            else chrome.tabs.update({ url: cell.url });
          }
        }}
        onAuxClick={(e) => {
          if (e.button === 1 && /^(chrome|edge|brave|file):/i.test(cell.url)) {
            e.preventDefault();
            chrome.tabs.create({ url: cell.url, active: false });
          }
        }}
        onContextMenu={(e) => openMenu(e, cellMenu(cell))}
        onKeyDown={(e) => {
          if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
            e.preventDefault();
            openMenuAt(e.currentTarget, cellMenu(cell));
          } else if (e.key === 'F2' || (e.key === 'Enter' && edit)) {
            e.preventDefault();
            editingCellId.value = cell.id;
          }
        }}
      >
        {s.showIcons && <CellIcon cell={cell} />}
        {showTitle && (
          <span class="cell-text">
            <span class="cell-title">{label}</span>
            {s.showDomain && <span class="cell-domain">{domain}</span>}
          </span>
        )}
      </a>
      <button
        class="cell-edit icon-btn"
        tabIndex={-1}
        aria-label={t('editNamed', label)}
        title={t('edit')}
        onClick={() => (editingCellId.value = cell.id)}
      >
        ✏️
      </button>
    </li>
  );
});
