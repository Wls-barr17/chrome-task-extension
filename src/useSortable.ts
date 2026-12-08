import { useEffect, useRef } from 'preact/hooks';
import type { RefObject } from 'preact';
import Sortable from 'sortablejs';

export interface SortMove {
  from: HTMLElement;
  to: HTMLElement;
  oldIndex: number;
  newIndex: number;
  item: HTMLElement;
}

/**
 * Conecta SortableJS a una lista que dibuja Preact.
 * SortableJS mueve el DOM; aquí se deshace ese movimiento y se avisa con onMove,
 * para que sea el estado el que vuelva a dibujar la lista en su nuevo orden.
 */
export function useSortable(
  ref: RefObject<HTMLElement>,
  opts: {
    enabled: boolean;
    group?: string;
    direction?: 'horizontal' | 'vertical';
    draggable: string;
    handle?: string;
    onMove: (m: SortMove) => void;
  },
) {
  const onMoveRef = useRef(opts.onMove);
  onMoveRef.current = opts.onMove;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const s = Sortable.create(el, {
      group: opts.group,
      direction: opts.direction,
      draggable: opts.draggable,
      handle: opts.handle,
      disabled: !opts.enabled,
      animation: 150,
      ghostClass: 'drag-ghost',
      chosenClass: 'drag-chosen',
      dragClass: 'drag-active',
      // Modo por eventos de mouse: igual en todos los navegadores y sin el arrastre nativo de enlaces.
      forceFallback: true,
      fallbackOnBody: true,
      fallbackTolerance: 4,
      onEnd(evt) {
        const { item, from, to } = evt;
        const oldIndex = evt.oldDraggableIndex ?? evt.oldIndex ?? -1;
        const newIndex = evt.newDraggableIndex ?? evt.newIndex ?? -1;
        if (oldIndex < 0 || newIndex < 0) return;
        if (from === to && oldIndex === newIndex) return;
        // Devolver el nodo a su lugar original; Preact lo moverá al re-dibujar.
        item.remove();
        const siblings = [...from.children].filter((c) => c.matches(opts.draggable));
        const ref = siblings[oldIndex] ?? siblings.at(-1)?.nextSibling ?? from.firstChild;
        from.insertBefore(item, ref);
        onMoveRef.current({ from, to, oldIndex, newIndex, item });
      },
    });
    return () => s.destroy();
  }, [ref, opts.group, opts.direction, opts.draggable, opts.handle]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    Sortable.get(el)?.option('disabled', !opts.enabled);
  }, [ref, opts.enabled]);
}
