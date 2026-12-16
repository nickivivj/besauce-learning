import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useTransform, PanInfo } from 'framer-motion';
import { Check, X, Timer, Flame, Volume2, Flag } from 'lucide-react';
import { MiniGameProps, formatClockSec } from './types';
import { VocabWord } from '../types';
import { useVocabStore } from '../store/useVocabStore';
import { speakWord } from '../utils/tts';
import { playSfx } from '../utils/sfx';

interface SwipeCard {
  id: string;
  word: VocabWord;
  shownMeaning: string;
  isMatch: boolean;
}

function generateCard(words: VocabWord[]): SwipeCard {
  const word = words[Math.floor(Math.random() * words.length)];
  const isMatch = Math.random() < 0.5;
  let shownMeaning = word.vietnamese;
  if (!isMatch && words.length > 1) {
    const others = words.filter((w) => w.id !== word.id);
    shownMeaning = others[Math.floor(Math.random() * others.length)].vietnamese;
  }
  return {
    id: `${word.id}-${Date.now()}-${Math.random()}`,
    word,
    shownMeaning,
    isMatch,
  };
}

export const TinderSwipeGame: React.FC<MiniGameProps> = ({
  words,
  config,
  onRecordAnswer,
  onFinish,
}) => {
  const ttsConfig = useVocabStore((s) => s.ttsConfig);
  const sfxEnabled = useVocabStore((s) => s.sfxEnabled);

  const isEndless = config.durationSec === 0;
  const [card, setCard] = useState<SwipeCard>(() => generateCard(words));
  const [timeLeft, setTimeLeft] = useState<number>(config.durationSec || 60);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [wrongWords, setWrongWords] = useState<VocabWord[]>([]);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);

  const finishedRef = useRef(false);
  const startRef = useRef(Date.now());
  const stateRef = useRef({ score, correctCount, totalCount, wrongWords });
  stateRef.current = { score, correctCount, totalCount, wrongWords };

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-18, 18]);
  const rightOpacity = useTransform(x, [30, 120], [0, 1]);
  const leftOpacity = useTransform(x, [-120, -30], [1, 0]);

  const finishNow = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const s = stateRef.current;
    const accuracy = s.totalCount > 0 ? Math.round((s.correctCount / s.totalCount) * 100) : 0;
    onFinish({
      gameId: 'tinder',
      score: s.score,
      accuracy,
      durationMs: Date.now() - startRef.current,
      totalQuestions: s.totalCount,
      correctCount: s.correctCount,
      wrongWords: s.wrongWords,
      extraNote: `Hoàn thành ${s.totalCount} thẻ phản xạ siêu tốc!`,
    });
  }, [onFinish]);

  useEffect(() => {
    if (isEndless) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setTimeout(() => finishNow(), 150);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isEndless, finishNow]);

  const handleSwipe = useCallback(
    (swipedRight: boolean) => {
      if (finishedRef.current) return;
      const isUserRight = swipedRight === card.isMatch;
      onRecordAnswer(card.word, isUserRight);
      playSfx(isUserRight ? 'correct' : 'wrong', sfxEnabled);

      setTotalCount((t) => t + 1);
      if (isUserRight) {
        setCorrectCount((c) => c + 1);
        setCombo((c) => c + 1);
        setScore((sc) => sc + 80 + combo * 15);
        setFeedback('correct');
      } else {
        setCombo(0);
        setWrongWords((prev) => [...prev, card.word]);
        setFeedback('wrong');
      }

      x.set(0);
      setCard(generateCard(words));
      setTimeout(() => setFeedback(null), 240);
    },
    [card, combo, onRecordAnswer, sfxEnabled, words, x]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleSwipe(true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleSwipe(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSwipe]);

  const onDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x > 85) handleSwipe(true);
    else if (info.offset.x < -85) handleSwipe(false);
  };

  return (
    <div className="max-w-lg mx-auto space-y-5 select-none">
      {/* HUD */}
      <div className="arcade-card p-4 flex items-center justify-between gap-2">
        {isEndless ? (
          <span className="px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-black">
            VÔ TẬN
          </span>
        ) : (
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono text-base font-black ${
              timeLeft <= 10
                ? 'bg-rose-500 text-white animate-pulse'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
            }`}
          >
            <Timer className="w-4 h-4" /> {formatClockSec(timeLeft)}
          </div>
        )}

        <div className="flex items-center gap-3">
          {combo >= 2 && (
            <span className="inline-flex items-center gap-1 text-xs font-black text-orange-500">
              <Flame className="w-4 h-4 fill-current" /> {combo}x
            </span>
          )}
          <div className="text-right">
            <div className="text-lg font-black text-slate-900 dark:text-white">{score}</div>
            <div className="text-[11px] text-slate-400">
              Đúng {correctCount}/{totalCount}
            </div>
          </div>
          {isEndless && (
            <button onClick={finishNow} className="btn-tactile-slate text-xs min-h-[40px] px-3">
              <Flag className="w-3.5 h-3.5" /> Lưu
            </button>
          )}
        </div>
      </div>

      {/* Swipe Card Deck */}
      <div className="relative h-80 flex items-center justify-center">
        <div className="absolute inset-x-4 top-4 bottom-0 rounded-3xl bg-slate-200/70 dark:bg-slate-800/60 border border-slate-300/60 dark:border-slate-700 scale-95" />

        <motion.div
          key={card.id}
          style={{ x, rotate }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.85}
          onDragEnd={onDragEnd}
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className={`relative z-10 w-full h-full rounded-3xl bg-white dark:bg-slate-900 border-2 border-b-[6px] shadow-2xl p-7 flex flex-col items-center justify-center text-center cursor-grab active:cursor-grabbing ${
            feedback === 'correct'
              ? 'border-emerald-500'
              : feedback === 'wrong'
              ? 'border-rose-500'
              : 'border-slate-200 dark:border-slate-700'
          }`}
        >
          <motion.div
            style={{ opacity: rightOpacity }}
            className="absolute top-6 left-6 px-3 py-1 rounded-xl border-4 border-emerald-500 text-emerald-500 font-black text-xl -rotate-12 pointer-events-none"
          >
            ĐÚNG ✓
          </motion.div>
          <motion.div
            style={{ opacity: leftOpacity }}
            className="absolute top-6 right-6 px-3 py-1 rounded-xl border-4 border-rose-500 text-rose-500 font-black text-xl rotate-12 pointer-events-none"
          >
            SAI ✗
          </motion.div>

          <span className="text-xs font-extrabold uppercase tracking-widest text-slate-400 mb-3">
            Nghĩa này có khớp không?
          </span>

          <div className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
            {card.word.english}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              speakWord(card.word.english, ttsConfig);
            }}
            className="my-3 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 hover:bg-sky-500 hover:text-white transition-colors"
          >
            <Volume2 className="w-5 h-5" />
          </button>

          <div className="w-16 h-0.5 bg-slate-200 dark:bg-slate-700 my-1.5" />

          <div className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">
            {card.shownMeaning}
          </div>
        </motion.div>
      </div>

      {/* Tactile Left / Right Buttons */}
      <div className="grid grid-cols-2 gap-4">
        <button onClick={() => handleSwipe(false)} className="btn-tactile-rose py-4 flex-col gap-0.5">
          <span className="flex items-center gap-1.5 text-base">
            <X className="w-5 h-5" /> Sai nghĩa
          </span>
          <span className="text-[11px] opacity-85">Quẹt Trái / ←</span>
        </button>

        <button onClick={() => handleSwipe(true)} className="btn-tactile-emerald py-4 flex-col gap-0.5">
          <span className="flex items-center gap-1.5 text-base">
            <Check className="w-5 h-5" /> Đúng nghĩa
          </span>
          <span className="text-[11px] opacity-85">Quẹt Phải / →</span>
        </button>
      </div>
    </div>
  );
};
