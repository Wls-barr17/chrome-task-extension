/** Menú contextual, confirmación, texto, selector de emoji y avisos. */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import { Modal } from './Modal';
import { EmojiPicker } from './EmojiPicker';
import { confirmState, contextMenu, dismissToast, emojiState, promptState, toasts, type MenuItem } from '../ui';

export function ContextMenu() {
  const menu = contextMenu.value;
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });

  useLayoutEffect(() => {
    if (!menu || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    setPos({
      x: Math.max(8, Math.min(menu.x, innerWidth - r.width - 8)),
      y: Math.max(8, Math.min(menu.y, innerHeight - r.height - 8)),
    });
    ref.current.querySelector<HTMLElement>('[role=menuitem]:not([disabled])')?.focus();
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      if (ref.current && e.target instanceof Node && ref.current.contains(e.target)) return;
      contextMenu.value = null;
    };
    addEventListener('mousedown', close, true);
    addEventListener('blur', close);
    addEventListener('resize', close);
    return () => {
      removeEventListener('mousedown', close, true);
      removeEventListener('blur', close);
      removeEventListener('resize', close);
    };
  }, [menu]);

  if (!menu) return null;

  const close = (restore = true) => {
    const back = menu.returnFocus;
    contextMenu.value = null;
    if (restore) back?.focus?.();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const items = [...(ref.current?.querySelectorAll<HTMLElement>('[role=menuitem]:not([disabled])') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(i + 1) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(i - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      close();
    }
  };

  const select = (item: MenuItem) => {
    close(false);
    item.onSelect();
  };

  return (
    <div
      ref={ref}
      class="context-menu"
      role="menu"
      style={{ left: pos.x || menu.x, top: pos.y || menu.y }}
      onKeyDown={onKeyDown}
      onContextMenu={(e) => e.preventDefault()}
    >
      {menu.items.map((item, i) =>
        item === 'separator' ? (
          <div key={'s' + i} class="menu-sep" role="separator" />
        ) : (
          <button
            key={item.label}
            role="menuitem"
            class={'menu-item' + (item.danger ? ' danger' : '')}
            disabled={item.disabled}
            onClick={() => select(item)}
          >
            <span class="menu-icon" aria-hidden="true" style={item.color ? { color: item.color } : undefined}>
              {item.icon ?? ''}
            </span>
            {item.label}
          </button>
        ),
      )}
    </div>
  );
}

export function ConfirmDialog() {
  const st = confirmState.value;
  if (!st) return null;
  const done = (v: boolean) => {
    confirmState.value = null;
    st.resolve(v);
  };
  return (
    <Modal
      title={t('confirmTitle')}
      onClose={() => done(false)}
      labelId="confirm-title"
      footer={
        <>
          <button class="btn" onClick={() => done(false)}>
            {t('cancel')}
          </button>
          <button class="btn btn-danger" onClick={() => done(true)} autofocus>
            {st.ok}
          </button>
        </>
      }
    >
      <p>{st.message}</p>
    </Modal>
  );
}

export function PromptDialog() {
  const st = promptState.value;
  if (!st) return null;
  // La key reinicia el estado interno con el valor inicial de cada diálogo.
  return <PromptBody key={st.title + st.value} st={st} />;
}

function PromptBody({ st }: { st: NonNullable<typeof promptState.value> }) {
  const [value, setValue] = useState(st.value);
  const done = (v: string | null) => {
    promptState.value = null;
    st.resolve(v);
  };
  return (
    <Modal
      title={st.title}
      onClose={() => done(null)}
      labelId="prompt-title"
      footer={
        <>
          <button class="btn" onClick={() => done(null)}>
            {t('cancel')}
          </button>
          <button class="btn btn-primary" type="submit" form="prompt-form" disabled={!value.trim()}>
            {st.ok}
          </button>
        </>
      }
    >
      <form
        id="prompt-form"
        onSubmit={(e) => {
          e.preventDefault();
          const v = (e.currentTarget.elements[0] as HTMLInputElement).value.trim();
          if (v) done(v);
        }}
      >
        <input
          class="input"
          value={value}
          autofocus
          aria-label={st.title}
          maxLength={80}
          onInput={(e) => setValue(e.currentTarget.value)}
          onFocus={(e) => e.currentTarget.select()}
        />
      </form>
    </Modal>
  );
}

export function EmojiPopover() {
  const st = emojiState.value;
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  function done(v: string | null | undefined) {
    if (!st) return;
    emojiState.value = null;
    st.resolve(v);
  }

  useLayoutEffect(() => {
    if (!st) return setPos(null);
    const w = 352;
    const h = 420;
    setPos({
      x: Math.max(8, Math.min(st.x, innerWidth - w - 8)),
      y: st.y + h > innerHeight - 8 ? Math.max(8, st.y - h - 40) : st.y,
    });
  }, [st]);

  useEffect(() => {
    if (!st) return;
    const prev = document.activeElement as HTMLElement | null;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !e.composedPath().includes(ref.current)) done(undefined);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        done(undefined);
      }
    };
    addEventListener('mousedown', onDown, true);
    addEventListener('keydown', onKey, true);
    return () => {
      removeEventListener('mousedown', onDown, true);
      removeEventListener('keydown', onKey, true);
      prev?.focus?.();
    };
  }, [st]);

  if (!st) return null;
  return (
    <div
      ref={ref}
      class="emoji-popover"
      role="dialog"
      aria-label={t('chooseEmoji')}
      style={pos ? { left: pos.x, top: pos.y } : { visibility: 'hidden' }}
    >
      <EmojiPicker onPick={(e) => done(e)} />
      {st.allowClear && (
        <button class="btn btn-small emoji-clear" onClick={() => done(null)}>
          {t('removeEmoji')}
        </button>
      )}
    </div>
  );
}

export function Toasts() {
  const list = toasts.value;
  return (
    <div class="toasts" role="status" aria-live="polite">
      {list.map((toast) => (
        <div key={toast.id} class={'toast' + (toast.kind === 'error' ? ' toast-error' : '')}>
          <span>{toast.message}</span>
          {toast.action && (
            <button
              class="toast-action"
              onClick={() => {
                toast.action?.run();
                dismissToast(toast.id);
              }}
            >
              {toast.action.label}
            </button>
          )}
          <button class="icon-btn toast-close" aria-label={t('close')} onClick={() => dismissToast(toast.id)}>
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
