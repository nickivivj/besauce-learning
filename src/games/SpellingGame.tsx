import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Volume2, Eye, EyeOff, ArrowRight, CheckCircle2, XCircle, Headphones, Play } from 'lucide-react';
import { MiniGameProps, normalizeAnswer, shuffleArray } from './types';
import { VocabWord } from '../types';
import { useVocabStore } from '../store/useVocabStore';
import { preloadVoices, speakWord, unlockSpeechSynthesis } from '../utils/tts';
import { playSfx, unlockAudioContext } from '../utils/sfx';

export const SpellingGame: React.FC<MiniGameProps> = ({ words, onRecordAnswer, onFinish }) => {
  const ttsConfig = useVocabStore((s) => s.ttsConfig);
  const setTTSConfig = useVocabStore((s) => s.setTTSConfig);
  const sfxEnabled = useVocabStore((s) => s.sfxEnabled);

  const deck = useMemo(() => shuffleArray(words).slice(0, Math.min(words.length, 15)), [words]);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [showViHint, setShowViHint] = useState(true);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongWords, setWrongWords] = useState<VocabWord[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const startRef = useRef(Date.now());

  const currentWord = deck[index];

  useEffect(() => {
    preloadVoices();
  }, []);

  const triggerSpeak = useCallback(
    (wordText: string, rateOverride?: number) => {
      speakWord(
        wordText,
        { accent: ttsConfig.accent, rate: rateOverride ?? ttsConfig.rate },
        {
          onStart: () => setIsSpeaking(true),
          onEnd: () => setIsSpeaking(false),
        }
      );
    },
    [ttsConfig.accent, ttsConfig.rate]
  );

  // Auto-speak when moving to next word after audio is unlocked
  useEffect(() => {
    if (audioUnlocked && currentWord) {
      const t = setTimeout(() => {
        triggerSpeak(currentWord.english);
        inputRef.current?.focus();
      }, 120);
      return () => clearTimeout(t);
    }
  }, [audioUnlocked, index, currentWord, triggerSpeak]);

  const handleStartListening = () => {
    unlockAudioContext();
    unlockSpeechSynthesis();
    preloadVoices();
    playSfx('start', sfxEnabled);
    startRef.current = Date.now();
    setAudioUnlocked(true);
    if (currentWord) {
      // Speak directly inside this user click gesture to guarantee iOS/Safari playback!
      triggerSpeak(currentWord.english);
    }
  };

  const goNext = (justGotCorrect = false) => {
    const finalCorrect = justGotCorrect ? correctCount + 1 : correctCount;
    const finalScore = justGotCorrect ? score + 120 : score;

    if (index + 1 >= deck.length) {
      onFinish({
        gameId: 'spelling',
        score: finalScore,
        accuracy: Math.round((finalCorrect / deck.length) * 100),
        durationMs: Date.now() - startRef.current,
        totalQuestions: deck.length,
        correctCount: finalCorrect,
        wrongWords,
      });
    } else {
      setIndex((i) => i + 1);
      setInput('');
      setStatus('idle');
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentWord) return;

    if (status !== 'idle') {
      goNext(false);
      return;
    }

    const isCorrect = normalizeAnswer(input) === normalizeAnswer(currentWord.english);
    onRecordAnswer(currentWord, isCorrect);
    playSfx(isCorrect ? 'correct' : 'wrong', sfxEnabled);

    if (isCorrect) {
      setStatus('correct');
      setScore((s) => s + 120);
      setCorrectCount((c) => c + 1);
      setTimeout(() => goNext(true), 650);
    } else {
      setStatus('wrong');
      setWrongWords((prev) => [...prev, currentWord]);
    }
  };

  if (!currentWord) return null;

  // Step 0: User-Gesture Audio Unlock Screen (fixes Safari / iOS / Android silent TTS!)
  if (!audioUnlocked) {
    return (
      <div className="max-w-xl mx-auto arcade-card p-8 text-center space-y-6">
        <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-b from-amber-400 to-orange-500 border-b-4 border-orange-700 text-white flex items-center justify-center shadow-xl">
          <Headphones className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black font-display">
            Nghe & Chép Chính Tả
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {deck.length} từ vựng đã sẵn sàng. Nhấn nút bên dưới để kích hoạt loa phát âm bản xứ (hỗ trợ tối ưu iOS, iPadOS & Safari).
          </p>
        </div>

        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setTTSConfig({ accent: 'en-US' })}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-extrabold border-2 transition-all ${
              ttsConfig.accent === 'en-US'
                ? 'border-sky-500 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-500'
            }`}
          >
            Giọng Mỹ (en-US)
          </button>
          <button
            type="button"
            onClick={() => setTTSConfig({ accent: 'en-GB' })}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-extrabold border-2 transition-all ${
              ttsConfig.accent === 'en-GB'
                ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-500'
            }`}
          >
            Giọng Anh (en-GB)
          </button>
        </div>

        <button
          type="button"
          onClick={handleStartListening}
          className="btn-tactile-amber w-full py-4 text-base"
        >
          <Play className="w-5 h-5 fill-current" />
          Bắt đầu nghe (Start Listening)
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-5">
      {/* Progress & Controls */}
      <div className="arcade-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-black">
          Từ {index + 1} / {deck.length}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTTSConfig({ accent: ttsConfig.accent === 'en-US' ? 'en-GB' : 'en-US' })}
            className="min-h-[40px] px-3 rounded-xl bg-sky-500/10 text-sky-700 dark:text-sky-300 text-xs font-extrabold"
          >
            {ttsConfig.accent === 'en-US' ? 'US' : 'UK'}
          </button>
          <button
            type="button"
            onClick={() => setShowViHint((v) => !v)}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-extrabold px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
          >
            {showViHint ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            {showViHint ? 'Ẩn gợi ý' : 'Hiện gợi ý'}
          </button>
        </div>
      </div>

      {/* Main Card */}
      <div className="arcade-card p-6 sm:p-8 text-center space-y-5">
        {/* Pulsing Sound-Wave Replay Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => triggerSpeak(currentWord.english, 1)}
            className={`btn-tactile-amber px-6 py-4 text-base relative ${
              isSpeaking ? 'ring-4 ring-amber-400/50' : ''
            }`}
          >
            <Volume2 className="w-5 h-5" />
            <span>Nghe lại</span>
            {/* Animated Sound Wave Bars */}
            <span className="flex items-end gap-0.5 h-4 ml-1">
              {[0, 1, 2, 3].map((bar) => (
                <span
                  key={bar}
                  style={{ animationDelay: `${bar * 0.14}s` }}
                  className={`w-1 rounded-full bg-slate-950 ${
                    isSpeaking ? 'h-full animate-sound-bar' : 'h-1.5 opacity-60'
                  }`}
                />
              ))}
            </span>
          </motion.button>

          <button
            type="button"
            onClick={() => triggerSpeak(currentWord.english, 0.7)}
            className="btn-tactile-slate px-4 py-4 text-sm"
          >
            Nghe chậm 0.7x
          </button>
        </div>

        {/* Vietnamese Hint */}
        {showViHint ? (
          <div className="pt-1">
            <div className="text-[11px] uppercase font-extrabold tracking-wider text-slate-400">
              Nghĩa Tiếng Việt
            </div>
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {currentWord.vietnamese}
            </div>
            {currentWord.partOfSpeech && (
              <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-500/15 text-sky-600 dark:text-sky-300">
                {currentWord.partOfSpeech}
              </span>
            )}
          </div>
        ) : (
          <div className="text-xs text-slate-400 italic">
            Chế độ luyện nghe thuần túy — lắng nghe kỹ và gõ chính xác!
          </div>
        )}

        {/* Spelling Input Form (virtual-keyboard safe) */}
        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onFocus={(e) => {
              setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 250);
            }}
            onChange={(e) => status === 'idle' && setInput(e.target.value)}
            placeholder="Gõ chính tả Tiếng Anh..."
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            className={`w-full min-h-[56px] px-5 py-3.5 rounded-2xl border-2 text-center text-xl sm:text-2xl font-black tracking-wide outline-none transition-all ${
              status === 'correct'
                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                : status === 'wrong'
                ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 animate-shake'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:border-amber-500'
            }`}
          />

          {status === 'correct' && (
            <div className="inline-flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-extrabold text-sm">
              <CheckCircle2 className="w-5 h-5" /> Chính xác tuyệt đối!
            </div>
          )}

          {status === 'wrong' && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-300 dark:border-rose-800 space-y-1">
              <div className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-bold text-xs">
                <XCircle className="w-4 h-4" /> Đáp án đúng là:
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-white tracking-wider">
                {currentWord.english}
              </div>
            </div>
          )}

          <button type="submit" className="btn-tactile-emerald w-full py-4 text-base">
            {status === 'idle' ? (
              'Kiểm tra chính tả (Enter)'
            ) : (
              <>
                Từ tiếp theo <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
