import { useEffect, useRef } from 'preact/hooks';
import { lang } from '../i18n';

/**
 * Selector de emojis (emoji-picker-element). Los datos van empaquetados en
 * /emoji/<idioma>.json, así que funciona sin conexión. Se carga bajo demanda.
 */
export function EmojiPicker({ onPick }: { onPick: (emoji: string) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  useEffect(() => {
    let picker: HTMLElement | null = null;
    let cancelled = false;
    (async () => {
      const [{ Picker }, i18n] = await Promise.all([
        import('emoji-picker-element'),
        lang === 'es' ? import('emoji-picker-element/i18n/es.js').then((m) => m.default) : Promise.resolve(undefined),
      ]);
      if (cancelled || !host.current) return;
      const p = new Picker({
        dataSource: chrome.runtime.getURL(`emoji/${lang}.json`),
        locale: lang,
        ...(i18n ? { i18n } : {}),
      });
      p.addEventListener('emoji-click', (e) => {
        const unicode = (e as unknown as CustomEvent<{ unicode?: string }>).detail.unicode;
        if (unicode) onPickRef.current(unicode);
      });
      host.current.appendChild(p);
      picker = p;
      requestAnimationFrame(() => {
        const search = p.shadowRoot?.querySelector<HTMLInputElement>('input[type=search], #search');
        search?.focus();
      });
    })();
    return () => {
      cancelled = true;
      picker?.remove();
    };
  }, []);

  return <div ref={host} class="emoji-host" />;
}
