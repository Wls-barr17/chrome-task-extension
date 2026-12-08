import { useRef, useState } from 'preact/hooks';
import * as A from '../actions';
import { t } from '../i18n';
import { data, editMode, update } from '../store';
import { MAX_SHEETS, type Sheet } from '../types';
import { confirmDialog, openMenu, openMenuAt, pickEmoji, promptDialog, type MenuEntry } from '../ui';
import { useSortable } from '../useSortable';
import { AutoInput } from './AutoInput';
import { undoToast } from './undoToast';

export async function createSheet() {
  const d = data.value;
  if (!d || !A.canAddSheet(d)) return;
  const name = await promptDialog(t('newSheet'), t('sheetN', d.sheets.length + 1), t('create'));
  if (name) update((x) => A.addSheet(x, name));
}

function sheetMenu(sheet: Sheet, anchor: HTMLElement, startRename: () => void): MenuEntry[] {
  const d = data.value;
  const count = d?.sheets.length ?? 0;
  return [
    { label: t('rename'), icon: '✏️', onSelect: startRename },
    {
      label: t('chooseEmoji'),
      icon: '😀',
      onSelect: async () => {
        const e = await pickEmoji(anchor);
        if (e !== undefined) update((x) => A.updateSheet(x, sheet.id, { emoji: e ?? undefined }));
      },
    },
    {
      label: t('duplicate'),
      icon: '⧉',
      disabled: count >= MAX_SHEETS,
      onSelect: () => update((x) => A.duplicateSheet(x, sheet.id, t('copySuffix')), { undo: t('undoDuplicateSheet') }),
    },
    'separator',
    {
      label: t('deleteSheet'),
      icon: '🗑️',
      danger: true,
      disabled: count <= 1,
      onSelect: async () => {
        const n = sheet.columns.length;
        if (!(await confirmDialog(t('deleteSheetConfirm', sheet.name, n), t('delete')))) return;
        update((x) => A.deleteSheet(x, sheet.id), { undo: t('undoDeleteSheet', sheet.name) });
        undoToast(t('sheetDeleted', sheet.name));
      },
    },
  ];
}

export function SheetTabs() {
  const d = data.value;
  const ref = useRef<HTMLDivElement>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const edit = editMode.value;

  useSortable(ref, {
    enabled: edit,
    direction: 'horizontal',
    draggable: '.sheet-tab',
    onMove: ({ oldIndex, newIndex }) => update((x) => A.moveSheet(x, oldIndex, newIndex)),
  });

  if (!d) return null;
  const active = d.settings.activeSheetId;
  const full = d.sheets.length >= MAX_SHEETS;

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const tabs = [...(ref.current?.querySelectorAll<HTMLElement>('[role=tab]') ?? [])];
    const i = tabs.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    e.preventDefault();
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    next.focus();
    next.click();
  };

  return (
    <nav class="sheet-bar" aria-label={t('sheets')}>
      <div ref={ref} class="sheet-tabs" role="tablist" aria-label={t('sheets')} onKeyDown={onKeyDown}>
        {d.sheets.map((s, i) => {
          const selected = s.id === active;
          const startRename = () => setRenaming(s.id);
          return (
            <div key={s.id} class={'sheet-tab' + (selected ? ' active' : '')}>
              {renaming === s.id ? (
                <AutoInput
                  select
                  class="inline-input sheet-input"
                  defaultValue={s.name}
                  aria-label={t('renameSheet')}
                  maxLength={40}
                  onBlur={(e) => {
                    update((x) => A.updateSheet(x, s.id, { name: e.currentTarget.value }));
                    setRenaming(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur();
                    if (e.key === 'Escape') {
                      e.currentTarget.value = s.name;
                      e.currentTarget.blur();
                    }
                  }}
                />
              ) : (
                <button
                  role="tab"
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  class="sheet-btn"
                  title={i < 5 ? `${s.name} (Alt+${i + 1})` : s.name}
                  onClick={() => !selected && update((x) => A.setActiveSheet(x, s.id))}
                  onDblClick={startRename}
                  onContextMenu={(e) => openMenu(e, sheetMenu(s, e.currentTarget as HTMLElement, startRename))}
                  onKeyDown={(e) => {
                    if (e.key === 'F2') startRename();
                    if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
                      e.preventDefault();
                      openMenuAt(e.currentTarget, sheetMenu(s, e.currentTarget, startRename));
                    }
                  }}
                >
                  {s.emoji && (
                    <span class="sheet-emoji" aria-hidden="true">
                      {s.emoji}
                    </span>
                  )}
                  <span class="sheet-name">{s.name}</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
      <button
        class="icon-btn add-sheet"
        disabled={full}
        aria-label={full ? t('sheetLimit', MAX_SHEETS) : t('newSheet')}
        title={full ? t('sheetLimit', MAX_SHEETS) : t('newSheet')}
        onClick={() => void createSheet()}
      >
        ＋
      </button>
      {full && <span class="sheet-limit-note">{t('sheetLimitShort', MAX_SHEETS)}</span>}
    </nav>
  );
}
