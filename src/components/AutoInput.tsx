import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';

/** Input que toma el foco al aparecer (y opcionalmente selecciona su texto). */
export function AutoInput({ select, ...props }: JSX.InputHTMLAttributes<HTMLInputElement> & { select?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    if (select) el.select();
  }, []);
  return <input ref={ref} {...props} />;
}
