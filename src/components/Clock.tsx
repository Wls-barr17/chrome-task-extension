import { useEffect, useState } from 'preact/hooks';
import { lang, t } from '../i18n';

function greeting(h: number) {
  if (h < 5) return t('greetNight');
  if (h < 12) return t('greetMorning');
  if (h < 19) return t('greetAfternoon');
  return t('greetEvening');
}

/** Reloj grande con saludo y fecha. Se actualiza al cambiar el minuto. */
export function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const d = new Date();
      setNow(d);
      timer = setTimeout(tick, 60_000 - d.getSeconds() * 1000 - d.getMilliseconds() + 20);
    };
    timer = setTimeout(tick, 60_000 - now.getSeconds() * 1000 - now.getMilliseconds() + 20);
    const onVis = () => document.visibilityState === 'visible' && setNow(new Date());
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);
  const locale = lang === 'es' ? 'es' : 'en';
  const time = now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  const date = now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <div class="clock" role="timer" aria-live="off">
      <div class="clock-time">{time}</div>
      <div class="clock-meta">
        <span class="clock-greet">{greeting(now.getHours())}</span>
        <span class="clock-date">{date}</span>
      </div>
    </div>
  );
}
