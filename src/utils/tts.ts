import { TTSConfig } from '../types';

let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesLoaded = false;

export function preloadVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    cachedVoices = voices;
    voicesLoaded = true;
  }
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  preloadVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    preloadVoices();
  };
}

/**
 * Unlocks SpeechSynthesis on iOS / Safari / Mobile Chrome inside a direct user click gesture.
 */
export function unlockSpeechSynthesis(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    preloadVoices();
    window.speechSynthesis.cancel();
    const silent = new SpeechSynthesisUtterance(' ');
    silent.volume = 0;
    silent.rate = 2;
    window.speechSynthesis.speak(silent);
  } catch {
    // ignore
  }
}

function pickEnglishVoice(accent: 'en-US' | 'en-GB'): SpeechSynthesisVoice | null {
  const voices = preloadVoices();
  if (voices.length === 0) return null;

  const target = accent.toLowerCase();
  const preferred = voices.find(
    (v) =>
      v.lang.toLowerCase() === target &&
      (v.name.includes('Google') ||
        v.name.includes('Samantha') ||
        v.name.includes('Daniel') ||
        v.name.includes('Alex') ||
        v.localService)
  );
  if (preferred) return preferred;

  const exact = voices.find((v) => v.lang.toLowerCase() === target);
  if (exact) return exact;

  const altEnglish = voices.find(
    (v) =>
      v.lang.toLowerCase() === 'en-us' ||
      v.lang.toLowerCase() === 'en-gb' ||
      v.lang.toLowerCase().startsWith('en')
  );
  return altEnglish ?? null;
}

export function speakWord(
  text: string,
  config: Partial<TTSConfig> = {},
  callbacks?: { onStart?: () => void; onEnd?: () => void }
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    callbacks?.onEnd?.();
    return;
  }
  const trimmed = text.trim();
  if (!trimmed) {
    callbacks?.onEnd?.();
    return;
  }

  const accent = config.accent ?? 'en-US';
  const rate = config.rate ?? 1;

  const doSpeak = () => {
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(trimmed);
      utterance.lang = accent;
      utterance.rate = Math.min(1.5, Math.max(0.5, rate));
      utterance.pitch = 1;
      utterance.volume = 1;

      const voice = pickEnglishVoice(accent);
      if (voice) {
        utterance.voice = voice;
      }

      utterance.onstart = () => callbacks?.onStart?.();
      utterance.onend = () => callbacks?.onEnd?.();
      utterance.onerror = () => callbacks?.onEnd?.();

      // Chrome resume workaround if synthesis got paused
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      window.speechSynthesis.speak(utterance);
    } catch {
      callbacks?.onEnd?.();
    }
  };

  // If voices haven't loaded yet, wait briefly then speak regardless
  if (!voicesLoaded && window.speechSynthesis.getVoices().length === 0) {
    setTimeout(doSpeak, 90);
  } else {
    doSpeak();
  }
}

export function stopSpeaking(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // noop
  }
}
