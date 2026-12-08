/**
 * Video pitch de Tessera (pitch.html): portada, la demo con subtítulos por paso y cierre.
 * No se enlaza desde la extensión; scripts/record-demo.mjs lo graba como GIF y video para el README.
 * Al terminar pone window.__pitchDone = true.
 */
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import './styles/fonts.css';
import './styles/welcome.css';
import './styles/pitch.css';
import { lang, t } from './i18n';
import { Demo } from './welcome/Demo';

document.documentElement.lang = lang;

type Phase = 'intro' | 'demo' | 'outro';
const STEPS = 6;

function Pitch() {
  const [phase, setPhase] = useState<Phase>('intro');
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setTimeout(() => setPhase('demo'), 3400);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (phase !== 'outro') return;
    const id = setTimeout(() => ((window as unknown as { __pitchDone: boolean }).__pitchDone = true), 4200);
    return () => clearTimeout(id);
  }, [phase]);

  const n = (step + 1) as 1 | 2 | 3 | 4 | 5 | 6;
  return (
    <div class={'pitch phase-' + phase}>
      {phase === 'intro' && (
        <section class="p-card p-intro">
          <img src="/icons/128.png" width={88} height={88} alt="" />
          <h1>{t('pitchTitle')}</h1>
          <p>{t('pitchSub')}</p>
        </section>
      )}

      {phase === 'demo' && (
        <section class="p-demo">
          <div class="p-caption" key={step}>
            <span class="p-brand">
              <img src="/icons/48.png" width={26} height={26} alt="" />
              Tessera
            </span>
            <span class="p-num">
              {t('pitchStep')} {n} / {STEPS}
            </span>
            <h2>{t(`lpDemo${n}`)}</h2>
            <p>{t(`pitchD${n}`)}</p>
            <div class="p-progress">
              {Array.from({ length: STEPS }, (_, i) => (
                <i key={i} class={i < step ? 'done' : i === step ? 'now' : ''} />
              ))}
            </div>
          </div>
          <div class="p-stage">
            <Demo bare once onStep={setStep} onDone={() => setPhase('outro')} />
          </div>
        </section>
      )}

      {phase === 'outro' && (
        <section class="p-card p-outro">
          <img src="/icons/128.png" width={88} height={88} alt="" />
          <h1>{t('pitchOutro1')}</h1>
          <p>{t('pitchOutro2')}</p>
          <code>github.com/Wls-barr17/chrome-task-extension</code>
        </section>
      )}
    </div>
  );
}

render(<Pitch />, document.getElementById('pitch')!);
