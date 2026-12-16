import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, Volume2, Flame, ArrowLeftRight } from 'lucide-react';
import { MiniGameProps, shuffleArray } from './types';
import { VocabWord } from '../types';
import { useVocabStore } from '../store/useVocabStore';
import { speakWord } from '../utils/tts';
import { playSfx } from '../utils/sfx';

type DirectionMode = 'en-vi' | 'vi-en' | 'mixed';

interface Question {
  word: VocabWord;
  direction: 'en-vi' | 'vi-en';
  options: VocabWord[];
}

export const MultipleChoiceGame: React.FC<MiniGameProps> = ({
  words,
  config,
  onRecordAnswer,
  onFinish,
}) => {
  const ttsConfig = useVocabStore((s) => s.ttsConfig);
  const sfxEnabled = useVocabStore((s) => s.sfxEnabled);

  const questionTimeSec = config.difficulty === 'easy' ? 14 : config.difficulty === 'hard' ? 7 : 10;

  const [directionMode, setDirectionMode] = useState<DirectionMode>('en-vi');
  const [started, setStarted] = useState(false);
  const [qIndex, setQIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(questionTimeSec);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongWords, setWrongWords] = useState<VocabWord[]>([]);
  const startTimeRef = useRef(Date.now());

  const questions = useMemo<Question[]>(() => {
    const maxQ = config.durationSec === 300 ? 25 : config.durationSec === 180 ? 20 : 15;
    const pool = shuffleArray(words).slice(0, Math.min(words.length, maxQ));
    return pool.map((target) => {
      const distractors = shuffleArray(words.filter((w) => w.id !== target.id)).slice(0, 3);
      const dir: 'en-vi' | 'vi-en' =
        directionMode === 'mixed'
          ? Math.random() < 0.5
            ? 'en-vi'
            : 'vi-en'
          : directionMode;
      return {
        word: target,
        direction: dir,
        options: shuffleArray([target, ...distractors]),
      };
    });
  }, [words, directionMode, config.durationSec]);

  const currentQ = questions[qIndex];

  const advance = useCallback(
    (wasCorrect: boolean, word: VocabWord, bonusPoints: number) => {
      const nextCorrect = wasCorrect ? correctCount + 1 : correctCount;
      const nextWrong = wasCorrect ? wrongWords : [...wrongWords, word];
      const nextScore = score + bonusPoints;

      setCorrectCount(nextCorrect);
      setWrongWords(nextWrong);
      setScore(nextScore);
      setCombo(wasCorrect ? combo + 1 : 0);

      setTimeout(() => {
        if (qIndex + 1 >= questions.length) {
          onFinish({
            gameId: 'multiple-choice',
            score: nextScore,
            accuracy: Math.round((nextCorrect / questions.length) * 100),
            durationMs: Date.now() - startTimeRef.current,
            totalQuestions: questions.length,
            correctCount: nextCorrect,
            wrongWords: nextWrong,
          });
        } else {
          setQIndex((i) => i + 1);
          setSelectedId(null);
          setTimeLeft(questionTimeSec);
        }
      }, 720);
    },
    [combo, correctCount, onFinish, qIndex, questions.length, questionTimeSec, score, wrongWords]
  );

  useEffect(() => {
    if (started && currentQ && currentQ.direction === 'en-vi') {
      speakWord(currentQ.word.english, ttsConfig);
    }
  }, [started, currentQ, ttsConfig]);

  useEffect(() => {
    if (!started || selectedId !== null || !currentQ) return;
    if (timeLeft <= 0) {
      setSelectedId('__TIMEOUT__');
      playSfx('wrong', sfxEnabled);
      onRecordAnswer(currentQ.word, false);
      advance(false, currentQ.word, 0);
      return;
    }
    const timer = setTimeout(() => setTimeLeft((t) => +(t - 0.1).toFixed(1)), 100);
    return () => clearTimeout(timer);
  }, [started, selectedId, timeLeft, currentQ, sfxEnabled, onRecordAnswer, advance]);

  const handleChoose = (opt: VocabWord) => {
    if (selectedId !== null || !currentQ) return;
    setSelectedId(opt.id);
    const isCorrect = opt.id === currentQ.word.id;
    onRecordAnswer(currentQ.word, isCorrect);
    playSfx(isCorrect ? 'correct' : 'wrong', sfxEnabled);
    if (currentQ.direction === 'vi-en') {
      speakWord(currentQ.word.english, ttsConfig);
    }
    const bonus = isCorrect ? Math.round(100 + timeLeft * 12 + combo * 15) : 0;
    advance(isCorrect, currentQ.word, bonus);
  };

  if (!started) {
    return (
      <div className="max-w-xl mx-auto arcade-card p-7 text-center space-y-6">
        <div>
          <h2 className="text-2xl font-black font-display">Trắc Nghiệm 4 Đáp Án</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {questions.length} câu hỏi • {questionTimeSec} giây/câu • Trả lời nhanh nhận thưởng tốc độ!
          </p>
        </div>

        <div className="space-y-2 text-left">
          <label className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <ArrowLeftRight className="w-3.5 h-3.5" /> Chọn chiều kiểm tra
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                ['en-vi', 'EN → VI', 'Anh sang Việt'],
                ['vi-en', 'VI → EN', 'Việt sang Anh'],
                ['mixed', 'Trộn lẫn', 'Ngẫu nhiên'],
              ] as const
            ).map(([mode, title, sub]) => (
              <button
                key={mode}
                onClick={() => {
                  playSfx('pop', sfxEnabled);
                  setDirectionMode(mode);
                }}
                className={`min-h-[64px] p-3 rounded-2xl border-2 border-b-4 text-center transition-all ${
                  directionMode === mode
                    ? 'border-violet-500 border-b-violet-700 bg-violet-500/10'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="font-black text-sm">{title}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{sub}</div>
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={() => {
            playSfx('start', sfxEnabled);
            startTimeRef.current = Date.now();
            setStarted(true);
          }}
          className="btn-tactile-violet w-full py-4 text-base"
        >
          Bắt đầu thi ngay!
        </button>
      </div>
    );
  }

  if (!currentQ) return null;

  const timerPct = Math.max(0, (timeLeft / questionTimeSec) * 100);

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="arcade-card px-5 py-3.5 flex items-center justify-between">
        <div className="text-sm font-black">
          Câu {qIndex + 1} / {questions.length}
        </div>
        <div className="flex items-center gap-4">
          {combo >= 2 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-500/15 text-orange-600 dark:text-orange-400 text-xs font-black">
              <Flame className="w-3.5 h-3.5 fill-current" /> {combo}x
            </span>
          )}
          <span className="font-black text-violet-600 dark:text-violet-400">{score} điểm</span>
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs font-extrabold">
          <span className="flex items-center gap-1 text-slate-500">
            <Clock className="w-3.5 h-3.5" /> Thời gian còn lại
          </span>
          <span className={timeLeft <= 3 ? 'text-rose-500 animate-pulse' : 'text-slate-700 dark:text-slate-200'}>
            {Math.ceil(timeLeft)}s
          </span>
        </div>
        <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full transition-all duration-100 ${
              timeLeft <= 3 ? 'bg-rose-500' : 'bg-gradient-to-r from-violet-500 to-fuchsia-500'
            }`}
            style={{ width: `${timerPct}%` }}
          />
        </div>
      </div>

      <motion.div
        key={qIndex}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="arcade-card p-7 text-center"
      >
        <div className="text-xs font-extrabold uppercase tracking-widest text-violet-500 mb-2">
          {currentQ.direction === 'en-vi' ? 'Chọn nghĩa Tiếng Việt đúng' : 'Chọn từ Tiếng Anh đúng'}
        </div>
        <div className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
          {currentQ.direction === 'en-vi' ? currentQ.word.english : currentQ.word.vietnamese}
        </div>
        {currentQ.direction === 'en-vi' && (
          <button
            onClick={() => speakWord(currentQ.word.english, ttsConfig)}
            className="mt-4 min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 text-xs font-extrabold hover:bg-sky-500 hover:text-white transition-colors"
          >
            <Volume2 className="w-4 h-4" /> Phát âm lại
          </button>
        )}
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {currentQ.options.map((opt, idx) => {
          const isCorrectOption = opt.id === currentQ.word.id;
          const isChosen = selectedId === opt.id;
          let style =
            'border-slate-200 dark:border-slate-700 border-b-slate-300 dark:border-b-slate-950 bg-white dark:bg-slate-900 hover:border-violet-400';

          if (selectedId !== null) {
            if (isCorrectOption) {
              style = 'border-emerald-500 border-b-emerald-700 bg-emerald-500 text-white shadow-lg';
            } else if (isChosen) {
              style = 'border-rose-500 border-b-rose-700 bg-rose-500 text-white animate-shake';
            } else {
              style = 'border-slate-200 dark:border-slate-800 opacity-50';
            }
          }

          return (
            <button
              key={opt.id}
              disabled={selectedId !== null}
              onClick={() => handleChoose(opt)}
              className={`min-h-[60px] p-4 rounded-2xl border-2 border-b-4 text-left font-extrabold transition-all flex items-center gap-3 active:translate-y-0.5 ${style}`}
            >
              <span className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center text-xs font-black shrink-0">
                {String.fromCharCode(65 + idx)}
              </span>
              <span className="text-base">
                {currentQ.direction === 'en-vi' ? opt.vietnamese : opt.english}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
