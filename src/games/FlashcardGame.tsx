import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Volume2, RotateCw, Check, X, Repeat } from 'lucide-react';
import { MiniGameProps, shuffleArray } from './types';
import { VocabWord } from '../types';
import { useVocabStore } from '../store/useVocabStore';
import { speakWord } from '../utils/tts';
import { playSfx } from '../utils/sfx';

export const FlashcardGame: React.FC<MiniGameProps> = ({ words, onRecordAnswer, onFinish }) => {
  const ttsConfig = useVocabStore((s) => s.ttsConfig);
  const sfxEnabled = useVocabStore((s) => s.sfxEnabled);

  const [queue, setQueue] = useState<VocabWord[]>(() => shuffleArray(words));
  const [index, setIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [loopUnlearned, setLoopUnlearned] = useState(true);
  const [knownCount, setKnownCount] = useState(0);
  const [wrongWords, setWrongWords] = useState<VocabWord[]>([]);
  const [totalAttempts, setTotalAttempts] = useState(0);
  const startTimeRef = useRef(Date.now());

  const currentWord = queue[index];

  useEffect(() => {
    if (currentWord) {
      speakWord(currentWord.english, ttsConfig);
    }
  }, [currentWord, ttsConfig]);

  const handleGrade = useCallback(
    (knewIt: boolean) => {
      if (!currentWord) return;
      onRecordAnswer(currentWord, knewIt);
      playSfx(knewIt ? 'correct' : 'wrong', sfxEnabled);

      const nextAttempts = totalAttempts + 1;
      const nextKnown = knewIt ? knownCount + 1 : knownCount;
      const nextWrong = knewIt ? wrongWords : [...wrongWords, currentWord];

      setTotalAttempts(nextAttempts);
      setKnownCount(nextKnown);
      setWrongWords(nextWrong);
      setIsFlipped(false);

      const nextQueue = !knewIt && loopUnlearned ? [...queue, currentWord] : queue;
      if (index + 1 >= nextQueue.length) {
        const accuracy = nextAttempts > 0 ? Math.round((nextKnown / nextAttempts) * 100) : 100;
        onFinish({
          gameId: 'flashcard',
          score: nextKnown * 100,
          accuracy,
          durationMs: Date.now() - startTimeRef.current,
          totalQuestions: nextAttempts,
          correctCount: nextKnown,
          wrongWords: nextWrong,
        });
      } else {
        setQueue(nextQueue);
        setIndex(index + 1);
      }
    },
    [currentWord, index, knownCount, loopUnlearned, onFinish, onRecordAnswer, queue, sfxEnabled, totalAttempts, wrongWords]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        playSfx('flip', sfxEnabled);
        setIsFlipped((v) => !v);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleGrade(true);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleGrade(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleGrade, sfxEnabled]);

  if (!currentWord) return null;

  const remaining = queue.length - index;
  const progressPct = Math.round((index / queue.length) * 100);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Controls & Progress */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
          Thẻ {index + 1} / {queue.length}{' '}
          <span className="text-xs font-normal text-slate-400">(Còn {remaining})</span>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={loopUnlearned}
            onChange={(e) => setLoopUnlearned(e.target.checked)}
            className="rounded text-emerald-500 focus:ring-emerald-500"
          />
          <Repeat className="w-3.5 h-3.5 text-emerald-500" />
          Lặp lại từ chưa thuộc đến khi 100%
        </label>
      </div>

      <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-sky-500 to-blue-600 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* 3D Flip Card */}
      <div
        className="perspective-1000 w-full h-80 sm:h-96 cursor-pointer select-none"
        onClick={() => {
          playSfx('flip', sfxEnabled);
          setIsFlipped((v) => !v);
        }}
      >
        <motion.div
          animate={{ rotateY: isFlipped ? 180 : 0 }}
          transition={{ duration: 0.45, type: 'spring', stiffness: 220, damping: 22 }}
          className="relative w-full h-full preserve-3d"
        >
          {/* FRONT: English + TTS */}
          <div className="absolute inset-0 backface-hidden rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 shadow-xl p-8 flex flex-col items-center justify-center text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-sky-500 mb-4">
              Mặt trước • Tiếng Anh
            </span>
            <h2 className="text-4xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {currentWord.english}
            </h2>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                speakWord(currentWord.english, ttsConfig);
              }}
              className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-sky-500/10 text-sky-600 dark:text-sky-400 hover:bg-sky-500 hover:text-white font-bold text-sm transition-colors"
            >
              <Volume2 className="w-5 h-5" />
              Nghe phát âm ({ttsConfig.accent === 'en-US' ? 'US' : 'UK'})
            </button>
            <div className="mt-8 text-xs text-slate-400 flex items-center gap-1.5">
              <RotateCw className="w-3.5 h-3.5" /> Nhấn thẻ hoặc phím <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">Space</kbd> để lật
            </div>
          </div>

          {/* BACK: Vietnamese + POS + Example */}
          <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-gradient-to-br from-emerald-50 to-sky-50 dark:from-slate-900 dark:to-emerald-950/40 border-2 border-emerald-400/60 shadow-xl p-8 flex flex-col items-center justify-center text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-3">
              Mặt sau • Nghĩa Tiếng Việt
            </span>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-emerald-700 dark:text-emerald-300">
              {currentWord.vietnamese}
            </h3>
            {currentWord.partOfSpeech && (
              <span className="mt-3 px-3 py-1 rounded-full text-xs font-bold bg-sky-500/15 text-sky-700 dark:text-sky-300">
                {currentWord.partOfSpeech}
              </span>
            )}
            {currentWord.example && (
              <p className="mt-5 text-sm italic text-slate-600 dark:text-slate-300 max-w-md bg-white/70 dark:bg-slate-950/50 px-4 py-3 rounded-2xl">
                "{currentWord.example}"
              </p>
            )}
          </div>
        </motion.div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-4">
        <button
          onClick={() => handleGrade(false)}
          className="flex flex-col items-center justify-center gap-1 py-4 px-5 rounded-2xl bg-rose-500/10 hover:bg-rose-500 text-rose-600 dark:text-rose-400 hover:text-white border-2 border-rose-500/30 font-bold transition-all"
        >
          <div className="flex items-center gap-2 text-base">
            <X className="w-5 h-5" /> Chưa thuộc
          </div>
          <span className="text-[11px] opacity-75">Phím mũi tên Trái (←)</span>
        </button>

        <button
          onClick={() => handleGrade(true)}
          className="flex flex-col items-center justify-center gap-1 py-4 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/25 font-bold transition-all"
        >
          <div className="flex items-center gap-2 text-base">
            <Check className="w-5 h-5" /> Đã thuộc
          </div>
          <span className="text-[11px] opacity-85">Phím mũi tên Phải (→)</span>
        </button>
      </div>
    </div>
  );
};
