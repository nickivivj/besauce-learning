import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Gauge, Flame, Flag, Keyboard, MousePointerClick, Timer } from 'lucide-react';
import { MiniGameProps, formatClockSec, normalizeAnswer, shuffleArray } from './types';
import { VocabWord } from '../types';
import { useVocabStore } from '../store/useVocabStore';
import { speakWord } from '../utils/tts';
import { playSfx } from '../utils/sfx';
import { HeroSvg } from '../components/game-art/HeroSprites';
import { ObstacleSvg, RunnerParallaxBg, ShadowBeastSvg } from '../components/game-art/RunnerArt';

export const EndlessRunnerGame: React.FC<MiniGameProps> = ({
  words,
  config,
  onRecordAnswer,
  onFinish,
}) => {
  const ttsConfig = useVocabStore((s) => s.ttsConfig);
  const sfxEnabled = useVocabStore((s) => s.sfxEnabled);
  const equippedSkinId = useVocabStore((s) => s.equippedSkinId);

  const [inputMode, setInputMode] = useState<'choice' | 'typing'>('choice');
  const [distance, setDistance] = useState(0);
  const [monsterGap, setMonsterGap] = useState(65); // 0 = caught!
  const [obstacleX, setObstacleX] = useState(96);
  const [heroJumping, setHeroJumping] = useState(false);
  const [heroStumbled, setHeroStumbled] = useState(false);
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [wrongWords, setWrongWords] = useState<VocabWord[]>([]);
  const [remainingSec, setRemainingSec] = useState<number>(config.durationSec);

  const startRef = useRef(Date.now());
  const finishedRef = useRef(false);
  const stateRef = useRef({ score, correctCount, totalCount, wrongWords, distance });
  stateRef.current = { score, correctCount, totalCount, wrongWords, distance };

  const diffMult = config.difficulty === 'easy' ? 0.78 : config.difficulty === 'hard' ? 1.32 : 1;

  const makePrompt = useCallback(() => {
    const target = words[Math.floor(Math.random() * words.length)];
    const distractors = shuffleArray(words.filter((w) => w.id !== target.id)).slice(0, 3);
    return {
      target,
      options: shuffleArray([target, ...distractors]),
    };
  }, [words]);

  const [prompt, setPrompt] = useState(() => makePrompt());

  const endRun = useCallback(
    (caught: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const s = stateRef.current;
      onFinish({
        gameId: 'endless-runner',
        score: s.score + Math.round(s.distance),
        accuracy: Math.round((s.correctCount / Math.max(1, s.totalCount)) * 100),
        durationMs: Date.now() - startRef.current,
        totalQuestions: s.totalCount,
        correctCount: s.correctCount,
        wrongWords: s.wrongWords,
        extraNote: caught
          ? `Quái thú Bóng Đêm đuổi kịp ở mốc ${Math.round(s.distance)}m!`
          : `Chạy thoát ngoạn mục qua chặng ${Math.round(s.distance)}m!`,
      });
    },
    [onFinish]
  );

  // Duration timer
  useEffect(() => {
    if (config.durationSec === 0) return;
    const interval = setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setTimeout(() => endRun(false), 150);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [config.durationSec, endRun]);

  const stumble = useCallback(
    (word: VocabWord) => {
      playSfx('hit', sfxEnabled);
      onRecordAnswer(word, false);
      setHeroStumbled(true);
      setTimeout(() => setHeroStumbled(false), 420);
      setTotalCount((t) => t + 1);
      setWrongWords((prev) => [...prev, word]);
      setObstacleX(98);
      setTyped('');
      setPrompt(makePrompt());
      setMonsterGap((gap) => {
        const next = Math.max(0, gap - 25);
        if (next <= 0) setTimeout(() => endRun(true), 250);
        return next;
      });
    },
    [endRun, makePrompt, onRecordAnswer, sfxEnabled]
  );

  useEffect(() => {
    const tick = setInterval(() => {
      if (finishedRef.current) return;
      setDistance((d) => d + 1.45 * diffMult);
      setObstacleX((x) => {
        const speed = (1.0 + Math.min(0.7, stateRef.current.distance / 520)) * diffMult;
        const nextX = x - speed;
        if (nextX <= 36) {
          const hitWord = prompt.target;
          setTimeout(() => stumble(hitWord), 0);
          return 98;
        }
        return nextX;
      });
    }, 75);
    return () => clearInterval(tick);
  }, [prompt.target, stumble, diffMult]);

  const handleSuccess = () => {
    playSfx('correct', sfxEnabled);
    speakWord(prompt.target.english, ttsConfig);
    onRecordAnswer(prompt.target, true);
    setHeroJumping(true);
    setTimeout(() => setHeroJumping(false), 480);
    setScore((s) => s + 135);
    setCorrectCount((c) => c + 1);
    setTotalCount((t) => t + 1);
    setMonsterGap((g) => Math.min(95, g + 10));
    setObstacleX(98);
    setTyped('');
    setPrompt(makePrompt());
  };

  const handleChoice = (opt: VocabWord) => {
    if (finishedRef.current) return;
    if (opt.id === prompt.target.id) handleSuccess();
    else stumble(prompt.target);
  };

  const monsterLeftPct = Math.max(6, 35 - monsterGap * 0.27);

  return (
    <div className="max-w-4xl mx-auto space-y-3">
      {/* Runner HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-white p-3.5 rounded-2xl border-2 border-fuchsia-500/50 border-b-4 border-b-fuchsia-950">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1.5 text-fuchsia-300 font-black text-sm">
            <Gauge className="w-5 h-5" /> {Math.round(distance)}m
          </div>
          <div className="flex items-center gap-2 text-xs font-extrabold">
            <span className="text-rose-400 hidden sm:inline">An toàn:</span>
            <div className="w-24 h-3 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
              <div
                className={`h-full transition-all ${monsterGap < 30 ? 'bg-rose-500 animate-pulse' : 'bg-emerald-400'}`}
                style={{ width: `${monsterGap}%` }}
              />
            </div>
          </div>
          {config.durationSec > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-800 text-sky-300 font-mono text-xs font-black">
              <Timer className="w-3.5 h-3.5" /> {formatClockSec(remainingSec)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setInputMode(inputMode === 'choice' ? 'typing' : 'choice')}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-xl bg-fuchsia-500/25 text-fuchsia-200 text-xs font-extrabold hover:bg-fuchsia-500/35"
          >
            {inputMode === 'choice' ? (
              <>
                <MousePointerClick className="w-4 h-4" /> Trắc nghiệm
              </>
            ) : (
              <>
                <Keyboard className="w-4 h-4" /> Gõ phím
              </>
            )}
          </button>
          <button
            onClick={() => endRun(false)}
            className="min-h-[40px] inline-flex items-center gap-1 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-extrabold"
          >
            <Flag className="w-3.5 h-3.5" /> Dừng
          </button>
        </div>
      </div>

      {/* Multi-Layer Parallax SVG Track (ZERO EMOJIS!) */}
      <div className="relative h-60 rounded-3xl overflow-hidden border-2 border-b-[6px] border-fuchsia-500/50 border-b-slate-950 shadow-2xl select-none">
        <RunnerParallaxBg />

        {/* Chasing Shadow Beast SVG */}
        <div
          style={{ left: `${monsterLeftPct}%` }}
          className="absolute bottom-11 -translate-x-1/2 z-10 transition-all duration-300"
        >
          <ShadowBeastSvg size={94} />
        </div>

        {/* Running / Jumping Hero SVG + Dust Particles */}
        <motion.div
          animate={
            heroJumping
              ? { y: [0, -88, 0], rotate: [0, 14, 0] }
              : heroStumbled
              ? { x: [-10, 10, -6, 0], rotate: -16 }
              : { y: 0 }
          }
          transition={{ duration: heroJumping ? 0.46 : 0.35 }}
          style={{ left: '36%' }}
          className="absolute bottom-10 -translate-x-1/2 z-20"
        >
          <HeroSvg
            skinId={equippedSkinId}
            size={88}
            state={heroJumping ? 'jump' : heroStumbled ? 'hurt' : 'run'}
          />
          {/* Dust Trail */}
          {!heroJumping && (
            <div className="absolute bottom-2 -left-4 flex gap-1 opacity-75">
              <span className="w-2.5 h-2.5 rounded-full bg-fuchsia-300/70 animate-ping" />
              <span className="w-2 h-2 rounded-full bg-sky-300/60" />
            </div>
          )}
        </motion.div>

        {/* Custom SVG Spiked Energy Gate Obstacle */}
        <div
          style={{ left: `${obstacleX}%` }}
          className="absolute bottom-11 -translate-x-1/2 flex flex-col items-center z-10"
        >
          <span className="px-2.5 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-black mb-0.5 shadow whitespace-nowrap">
            NHẢY QUA!
          </span>
          <ObstacleSvg size={64} />
        </div>

        <div className="absolute top-3 right-4 px-3 py-1 rounded-xl bg-black/45 backdrop-blur flex items-center gap-1.5 text-xs font-black text-amber-300 z-20">
          <Flame className="w-4 h-4 fill-current" /> {score}
        </div>
      </div>

      {/* Prompt Controller */}
      <div className="arcade-card p-5 sm:p-6 space-y-4">
        <div className="text-center">
          <div className="text-xs font-black uppercase tracking-wider text-fuchsia-500">
            {inputMode === 'choice'
              ? 'Chạm nghĩa đúng để nhảy vượt chướng ngại!'
              : 'Gõ nhanh từ Tiếng Anh để bật nhảy tăng tốc!'}
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white mt-1">
            {inputMode === 'choice' ? prompt.target.english : prompt.target.vietnamese}
          </div>
        </div>

        {inputMode === 'choice' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {prompt.options.map((opt) => (
              <button
                key={opt.id}
                onClick={() => handleChoice(opt)}
                className="btn-tactile-slate justify-start text-base min-h-[54px] hover:border-fuchsia-400"
              >
                {opt.vietnamese}
              </button>
            ))}
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (normalizeAnswer(typed) === normalizeAnswer(prompt.target.english)) {
                handleSuccess();
              } else {
                stumble(prompt.target);
              }
            }}
            className="flex gap-2.5"
          >
            <input
              type="text"
              value={typed}
              onFocus={(e) => {
                setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'end' }), 250);
              }}
              onChange={(e) => {
                const v = e.target.value;
                setTyped(v);
                if (normalizeAnswer(v) === normalizeAnswer(prompt.target.english)) {
                  handleSuccess();
                }
              }}
              placeholder="Gõ từ Tiếng Anh..."
              autoFocus
              className="flex-1 min-h-[52px] px-4 rounded-2xl border-2 border-fuchsia-500/50 bg-slate-50 dark:bg-slate-950 font-black text-lg outline-none"
            />
            <button type="submit" className="btn-tactile-violet px-6">
              Nhảy!
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
