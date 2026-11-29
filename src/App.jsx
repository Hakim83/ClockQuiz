import { createSignal, createEffect, onCleanup, Show } from 'solid-js';
import { AnalogClock, DigitalClock } from './Clocks.jsx';
import { isCorrect, sayEnglish, sayArabic } from './timeParser.js';
import { TEXT } from './i18n.js';
import { speechSupported, createSpeech, transcriptVariants } from './speech.js';

const NEXT_DELAY_MS = 3000; // wait after a correct answer before the next time
const MINUTE_STEP = 5; // minutes are multiples of 5; set to 1 for harder questions

function randomTime(prev) {
  let t;
  do {
    t = { h: Math.floor(Math.random() * 12), m: Math.floor(Math.random() * (60 / MINUTE_STEP)) * MINUTE_STEP };
  } while (prev && t.h === prev.h && t.m === prev.m);
  return t;
}

// localStorage can throw (private mode, sandboxed previews); never let that break the app
const load = (key, fallback) => {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
};
const save = (key, value) => {
  try { localStorage.setItem(key, value); } catch { /* ignore */ }
};

export default function App() {
  const [lang, setLang] = createSignal(load('clockquiz.lang', 'en'));
  const [mode, setMode] = createSignal(load('clockquiz.mode', 'analog'));
  const [time, setTime] = createSignal(randomTime());
  const [answer, setAnswer] = createSignal('');
  const [status, setStatus] = createSignal(null); // null | 'right' | 'wrong'
  const [score, setScore] = createSignal(0);
  let input;
  let timer;

  const t = () => TEXT[lang()];

  createEffect(() => {
    document.documentElement.lang = lang();
    document.documentElement.dir = lang() === 'ar' ? 'rtl' : 'ltr';
    document.title = t().title;
    save('clockquiz.lang', lang());
  });
  createEffect(() => save('clockquiz.mode', mode()));
  onCleanup(() => clearTimeout(timer));

  const nextTime = () => {
    clearTimeout(timer);
    speech.stop();
    setTime(randomTime(time()));
    setAnswer('');
    setStatus(null);
    input?.focus();
  };

  // Shared by the text box and the microphone.
  const checkAnswer = (text) => {
    if (status() === 'right' || !text.trim()) return;
    const { h, m } = time();
    if (transcriptVariants(text).some((v) => isCorrect(v, h, m))) {
      setStatus('right');
      setScore(score() + 1);
      timer = setTimeout(nextTime, NEXT_DELAY_MS);
    } else {
      setStatus('wrong');
    }
  };

  // The recogniser returns several guesses; if any of them is right, show that one.
  const speech = createSpeech((alts) => {
    if (status() === 'right') return;
    const { h, m } = time();
    const match = alts.find((a) => transcriptVariants(a).some((v) => isCorrect(v, h, m)));
    const heard = match ?? alts[0];
    setAnswer(heard);
    checkAnswer(heard);
  });

  const toggleMic = () => (speech.listening() ? speech.stop() : speech.start(lang()));

  const onSubmit = (e) => {
    e.preventDefault();
    checkAnswer(answer());
  };

  const onInput = (e) => {
    setAnswer(e.currentTarget.value);
    speech.clearError();
    if (status() === 'wrong') setStatus(null);
  };

  const spoken = () => (lang() === 'ar' ? sayArabic : sayEnglish)(time().h, time().m);

  return (
    <main class="app">
      <button
        class="lang-btn"
        type="button"
        aria-label={t().switchLang}
        title={t().switchLang}
        onClick={() => {
          speech.stop();
          setLang(lang() === 'en' ? 'ar' : 'en');
        }}
      >
        {t().langButton}
      </button>

      <div class="score" aria-label={t().score}>⭐ {score()}</div>

      <h1>{t().title}</h1>

      <div class="mode-toggle" role="group">
        <button type="button" aria-pressed={mode() === 'analog'} onClick={() => setMode('analog')}>
          🕒 {t().analog}
        </button>
        <button type="button" aria-pressed={mode() === 'digital'} onClick={() => setMode('digital')}>
          🔢 {t().digital}
        </button>
      </div>

      <div class="clock-box">
        <Show when={mode() === 'analog'} fallback={<DigitalClock h={time().h} m={time().m} />}>
          <AnalogClock h={time().h} m={time().m} />
        </Show>
      </div>

      <form class="answer" onSubmit={onSubmit}>
        <div class={`field ${status() ?? ''}`}>
          <input
            ref={input}
            type="text"
            dir="auto"
            value={answer()}
            onInput={onInput}
            placeholder={t().placeholder}
            aria-label={t().answerLabel}
            aria-invalid={status() === 'wrong'}
            autocomplete="off"
            autocapitalize="off"
            spellcheck={false}
            enterkeyhint="done"
            readOnly={status() === 'right'}
          />
          <Show when={speechSupported}>
            <button
              type="button"
              class={`mic ${speech.listening() ? 'on' : ''}`}
              aria-label={speech.listening() ? t().micStop : t().micStart}
              title={speech.listening() ? t().micStop : t().micStart}
              aria-pressed={speech.listening()}
              disabled={status() === 'right'}
              onClick={toggleMic}
            >
              🎤
            </button>
          </Show>
          <Show when={status()}>
            <span class="marker" aria-hidden="true">{status() === 'right' ? '✓' : '✗'}</span>
          </Show>
        </div>
        <div class="buttons">
          <button type="submit" class="primary" disabled={status() === 'right'}>
            {t().check}
          </button>
          <button type="button" class="secondary" onClick={nextTime}>
            {t().newTime}
          </button>
        </div>
      </form>

      <p class={`feedback ${status() ?? ''}`} role="status" aria-live="polite">
        <Show when={status() === 'right'}>
          {t().correct} 🎉 <span class="spoken">«{spoken()}»</span>
        </Show>
        <Show when={status() === 'wrong'}>{t().wrong}</Show>
        <Show when={!status() && speech.listening()}>{t().listening}</Show>
        <Show when={!status() && !speech.listening() && speech.error()}>
          <span class="mic-error">{t().micErrors[speech.error()]}</span>
        </Show>
      </p>
    </main>
  );
}
