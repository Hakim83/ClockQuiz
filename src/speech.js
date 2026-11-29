import { createSignal, onCleanup } from 'solid-js';
export { transcriptVariants } from './timeParser.js';

// Browser speech-to-text (Web Speech API). Works in Chrome, Edge, Android and Safari on iOS;
// not in Firefox, where the mic button is hidden. Needs HTTPS (GitHub Pages) or localhost.
const Recognition =
  typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

export const speechSupported = !!Recognition;

const SPEECH_LANG = { en: 'en-US', ar: 'ar-EG' };

// onResult(alternatives: string[]) is called once per utterance with the recogniser's guesses, best first.
export function createSpeech(onResult) {
  const [listening, setListening] = createSignal(false);
  const [error, setError] = createSignal(null); // 'denied' | 'nothing' | 'failed' | null
  let current = null;

  const stop = () => {
    const r = current;
    current = null; // events from a stopped recogniser are ignored
    setListening(false);
    r?.abort();
  };

  const start = (lang) => {
    if (!Recognition) return;
    stop();
    setError(null);
    const rec = new Recognition();
    current = rec;
    rec.lang = SPEECH_LANG[lang] ?? 'en-US';
    rec.interimResults = false;
    rec.continuous = false;
    rec.maxAlternatives = 5;
    let heard = false;
    rec.onresult = (e) => {
      if (rec !== current) return;
      const result = e.results[e.results.length - 1];
      const alts = Array.from(result, (a) => a.transcript.trim()).filter(Boolean);
      if (alts.length) {
        heard = true;
        onResult(alts);
      }
    };
    rec.onerror = (e) => {
      if (rec !== current) return;
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setError('denied');
      else if (e.error === 'no-speech') setError('nothing');
      else if (e.error !== 'aborted') setError('failed');
    };
    rec.onend = () => {
      if (rec !== current) return;
      current = null;
      setListening(false);
      if (!heard && !error()) setError('nothing');
    };
    try {
      rec.start();
      setListening(true);
    } catch {
      current = null;
      setError('failed');
    }
  };

  onCleanup(stop);
  return { listening, error, start, stop, clearError: () => setError(null) };
}
