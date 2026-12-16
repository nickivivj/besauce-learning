import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, ShieldAlert, Flag, Timer } from 'lucide-react';
import { MiniGameProps, formatClockSec, normalizeAnswer } from './types';
import { VocabWord } from '../types';
import { useVocabStore } from '../store/useVocabStore';
import { speakWord } from '../utils/tts';
import { playSfx } from '../utils/sfx';
import { MeteorSvg, SpaceTurretSvg } from '../components/game-art/MeteorArt';
import { ExplosionVfxSvg } from '../components/game-art/ZombieArt';

const ARENA_HEIGHT_PX = 420;
const LANE_X_PERCENTS = [11, 30.5, 50, 69.5, 89]; // 5 strictly separated vertical lanes
const MIN_LANE_CLEARANCE_PX = 140; // Never spawn in a lane until previous meteor falls >= 140px!

interface Meteor {
  id: string;
  word: VocabWord;
  lane: number; // 0..4
  yPx: number; // pixel Y position inside 420px sky
  speedPx: number; // pixels per 50ms tick
}

interface LaserShot {
  id: string;
  targetX: number; // %
  targetY: number; // %
}

interface Explosion {
  id: string;
  x: number; // %
  yPx: number;
}

export const WordRainGame: React.FC<MiniGameProps> = ({
  words,
  config,
  onRecordAnswer,
  onFinish,
}) => {
  const ttsConfig = useVocabStore((s) => s.ttsConfig);
  const sfxEnabled = useVocabStore((s) => s.sfxEnabled);

  // 5-Second Ready Countdown before ANY meteor spawns!
  const [countdown, setCountdown] = useState<number>(5); // 5..1, then 0 = START flash, -1 = playing
  const [meteors, setMeteors] = useState<Meteor[]>([]);
  const [lasers, setLasers] = useState<LaserShot[]>([]);
  const [explosions, setExplosions] = useState<Explosion[]>([]);
  const [turretFiring, setTurretFiring] = useState(false);

  const [input, setInput] = useState('');
  const [hp, setHp] = useState(5);
  const [score, setScore] = useState(0);
  const [destroyed, setDestroyed] = useState(0);
  const [missed, setMissed] = useState(0);
  const [wrongWords, setWrongWords] = useState<VocabWord[]>([]);
  const [wave, setWave] = useState(1);
  const [flashHit, setFlashHit] = useState(false);
  const [remainingSec, setRemainingSec] = useState<number>(config.durationSec);

  const inputRef = useRef<HTMLInputElement>(null);
  const startRef = useRef(Date.now());
  const finishedRef = useRef(false);
  const stateRef = useRef({ score, destroyed, missed, wrongWords, hp, wave });
  stateRef.current = { score, destroyed, missed, wrongWords, hp, wave };

  const diffMult = config.difficulty === 'easy' ? 0.78 : config.difficulty === 'hard' ? 1.3 : 1;

  const endGame = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const s = stateRef.current;
    const total = Math.max(1, s.destroyed + s.missed);
    onFinish({
      gameId: 'word-rain',
      score: s.score,
      accuracy: Math.round((s.destroyed / total) * 100),
      durationMs: Date.now() - startRef.current,
      totalQuestions: s.destroyed + s.missed,
      correctCount: s.destroyed,
      wrongWords: s.wrongWords,
      extraNote: `Phá hủy ${s.destroyed} thiên thạch đến Wave ${s.wave}!`,
    });
  }, [onFinish]);

  // 5 -> 4 -> 3 -> 2 -> 1 -> START! Countdown Effect
  useEffect(() => {
    inputRef.current?.focus();
    if (countdown < 0) return;

    if (countdown > 0) {
      playSfx('countdown', sfxEnabled);
      const t = setTimeout(() => setCountdown((c) => c - 1), 900);
      return () => clearTimeout(t);
    }
    if (countdown === 0) {
      playSfx('start', sfxEnabled);
      startRef.current = Date.now();
      const t = setTimeout(() => {
        setCountdown(-1);
        inputRef.current?.focus();
      }, 650);
      return () => clearTimeout(t);
    }
  }, [countdown, sfxEnabled]);

  const isPlaying = countdown === -1;

  // Game Duration Countdown Timer (when durationSec > 0)
  useEffect(() => {
    if (!isPlaying || config.durationSec === 0) return;
    const interval = setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setTimeout(() => endGame(), 150);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isPlaying, config.durationSec, endGame]);

  // Non-Overlapping 5-Lane Spawner (strict >= 140px lane clearance!)
  useEffect(() => {
    if (!isPlaying) return;

    const trySpawn = () => {
      if (finishedRef.current) return;
      setMeteors((prev) => {
        if (prev.length >= 6) return prev;

        // Find lanes where EVERY existing meteor in that lane has fallen >= 140px
        const safeLanes: number[] = [];
        for (let lane = 0; lane < 5; lane++) {
          const laneMeteors = prev.filter((m) => m.lane === lane);
          const hasCloseTop = laneMeteors.some((m) => m.yPx < MIN_LANE_CLEARANCE_PX);
          if (!hasCloseTop) {
            safeLanes.push(lane);
          }
        }
        if (safeLanes.length === 0) return prev;

        const chosenLane = safeLanes[Math.floor(Math.random() * safeLanes.length)];
        // Avoid duplicating an English word currently on screen if possible
        const onScreenIds = new Set(prev.map((m) => m.word.id));
        const pool = words.filter((w) => !onScreenIds.has(w.id));
        const pickedWord = (pool.length > 0 ? pool : words)[
          Math.floor(Math.random() * (pool.length > 0 ? pool.length : words.length))
        ];

        const currentWave = stateRef.current.wave;
        const speedPx = (1.55 + currentWave * 0.35 + Math.random() * 0.45) * diffMult;

        return [
          ...prev,
          {
            id: `m-${Date.now()}-${Math.random()}`,
            word: pickedWord,
            lane: chosenLane,
            yPx: 24,
            speedPx,
          },
        ];
      });
    };

    trySpawn();
    const spawnMs = Math.max(950, Math.round((2350 - (wave - 1) * 200) / diffMult));
    const interval = setInterval(trySpawn, spawnMs);
    return () => clearInterval(interval);
  }, [isPlaying, words, wave, diffMult]);

  // Falling Physics Loop
  useEffect(() => {
    if (!isPlaying) return;
    const tick = setInterval(() => {
      if (finishedRef.current) return;
      setMeteors((prev) => {
        const survivors: Meteor[] = [];
        const hitBase: Meteor[] = [];

        for (const m of prev) {
          const nextY = m.yPx + m.speedPx;
          if (nextY >= ARENA_HEIGHT_PX - 54) {
            hitBase.push(m);
          } else {
            survivors.push({ ...m, yPx: nextY });
          }
        }

        if (hitBase.length > 0) {
          setTimeout(() => {
            if (finishedRef.current) return;
            playSfx('hit', sfxEnabled);
            setFlashHit(true);
            setTimeout(() => setFlashHit(false), 300);
            hitBase.forEach((m) => onRecordAnswer(m.word, false));
            setMissed((ms) => ms + hitBase.length);
            setWrongWords((ww) => [...ww, ...hitBase.map((m) => m.word)]);
            setHp((prevHp) => {
              const nextHp = prevHp - hitBase.length;
              if (nextHp <= 0) {
                setTimeout(() => endGame(), 200);
                return 0;
              }
              return nextHp;
            });
          }, 0);
        }
        return survivors;
      });
    }, 50);

    return () => clearInterval(tick);
  }, [isPlaying, endGame, onRecordAnswer, sfxEnabled]);

  const tryDestroy = useCallback(
    (typedValue: string, clearIfNoMatch = false) => {
      if (!isPlaying) return;
      const norm = normalizeAnswer(typedValue);
      if (!norm) return;

      const matches = meteors
        .filter((m) => normalizeAnswer(m.word.english) === norm)
        .sort((a, b) => b.yPx - a.yPx);

      if (matches.length > 0) {
        const target = matches[0];
        const targetX = LANE_X_PERCENTS[target.lane];
        const targetYPct = (target.yPx / ARENA_HEIGHT_PX) * 100;

        playSfx('laser', sfxEnabled);
        speakWord(target.word.english, ttsConfig);
        onRecordAnswer(target.word, true);

        setTurretFiring(true);
        setTimeout(() => setTurretFiring(false), 200);

        const fxId = `fx-${Date.now()}`;
        setLasers((prev) => [...prev, { id: fxId, targetX, targetY: targetYPct }]);
        setExplosions((prev) => [...prev, { id: fxId, x: targetX, yPx: target.yPx }]);
        setTimeout(() => {
          setLasers((prev) => prev.filter((l) => l.id !== fxId));
          setExplosions((prev) => prev.filter((e) => e.id !== fxId));
        }, 320);

        setMeteors((prev) => prev.filter((m) => m.id !== target.id));
        setInput('');
        setScore((s) => s + 100 + wave * 25);
        setDestroyed((d) => {
          const nextD = d + 1;
          if (nextD % 5 === 0) setWave((w) => w + 1);
          return nextD;
        });
      } else if (clearIfNoMatch) {
        playSfx('wrong', sfxEnabled);
        setInput('');
      }
    },
    [isPlaying, meteors, onRecordAnswer, sfxEnabled, ttsConfig, wave]
  );

  return (
    <div className="max-w-4xl mx-auto space-y-3">
      {/* Arcade HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-white px-4 py-3 rounded-2xl border-2 border-indigo-500/50 border-b-4 border-b-indigo-900 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <Heart
                key={i}
                className={`w-5 h-5 transition-all ${
                  i < hp ? 'text-rose-500 fill-rose-500' : 'text-slate-700'
                }`}
              />
            ))}
          </div>
          <span className="px-2.5 py-1 rounded-xl bg-indigo-500/25 text-indigo-300 text-xs font-black">
            WAVE {wave}
          </span>
          {config.durationSec > 0 && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-mono text-xs font-black ${
                remainingSec <= 15 ? 'bg-rose-500 text-white animate-pulse' : 'bg-slate-800 text-sky-300'
              }`}
            >
              <Timer className="w-3.5 h-3.5" /> {formatClockSec(remainingSec)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="text-xl font-black text-amber-400 font-mono">{score}</div>
          <button
            onClick={endGame}
            className="min-h-[40px] inline-flex items-center gap-1 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-extrabold text-slate-200"
          >
            <Flag className="w-3.5 h-3.5" /> Lưu & Dừng
          </button>
        </div>
      </div>

      {/* Deep Space 5-Lane Arena */}
      <div
        style={{ height: `${ARENA_HEIGHT_PX}px` }}
        className={`relative rounded-3xl overflow-hidden border-2 border-b-4 transition-colors select-none bg-gradient-to-b from-[#060919] via-[#13153a] to-[#0f172a] ${
          flashHit
            ? 'border-rose-500 shadow-[inset_0_0_55px_rgba(244,63,94,0.65)]'
            : 'border-indigo-500/50 border-b-indigo-950'
        }`}
      >
        {/* Starfield & Subtle 5-Lane Guides */}
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:26px_26px] pointer-events-none" />
        <div className="absolute inset-0 grid grid-cols-5 pointer-events-none">
          {[0, 1, 2, 3, 4].map((lane) => (
            <div key={lane} className="border-r last:border-r-0 border-indigo-400/10" />
          ))}
        </div>

        {/* 5-4-3-2-1-START! Countdown Overlay */}
        <AnimatePresence>
          {countdown >= 0 && (
            <motion.div
              key="countdown-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-40 bg-slate-950/75 backdrop-blur-sm flex flex-col items-center justify-center text-center p-4"
            >
              <div className="text-xs font-extrabold uppercase tracking-widest text-sky-300 mb-2">
                Đặt tay lên bàn phím — Sẵn sàng bắn Laser!
              </div>
              <motion.div
                key={countdown}
                initial={{ scale: 1.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.5, opacity: 0 }}
                transition={{ duration: 0.35 }}
                className={`font-display font-black drop-shadow-[0_0_30px_rgba(56,189,248,0.8)] ${
                  countdown === 0 ? 'text-6xl sm:text-7xl text-emerald-400' : 'text-8xl text-amber-400'
                }`}
              >
                {countdown === 0 ? 'START!' : countdown}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Laser Beams SVG Overlay */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-20">
          {lasers.map((l) => (
            <g key={l.id}>
              <line
                x1="50%"
                y1="91%"
                x2={`${l.targetX}%`}
                y2={`${l.targetY}%`}
                stroke="#38bdf8"
                strokeWidth="7"
                strokeLinecap="round"
                opacity="0.5"
              />
              <line
                x1="50%"
                y1="91%"
                x2={`${l.targetX}%`}
                y2={`${l.targetY}%`}
                stroke="#e0f2fe"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </g>
          ))}
        </svg>

        {/* SVG Explosions */}
        <AnimatePresence>
          {explosions.map((ex) => (
            <motion.div
              key={ex.id}
              initial={{ scale: 0.4, opacity: 1 }}
              animate={{ scale: 1.5, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              style={{ left: `${ex.x}%`, top: `${ex.yPx}px` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none"
            >
              <ExplosionVfxSvg size={82} color="#fb923c" />
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Custom SVG Falling Meteors (Guaranteed Non-Overlapping across 5 Lanes) */}
        <AnimatePresence>
          {meteors.map((m) => {
            const isDanger = m.yPx > ARENA_HEIGHT_PX * 0.65;
            return (
              <motion.div
                key={m.id}
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 1.4, opacity: 0 }}
                style={{
                  left: `${LANE_X_PERCENTS[m.lane]}%`,
                  top: `${m.yPx}px`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center"
              >
                <MeteorSvg danger={isDanger} size={46} />
                <div
                  className={`-mt-2 px-2.5 py-1 rounded-xl font-extrabold text-xs sm:text-sm max-w-[130px] text-center leading-tight shadow-xl border-2 ${
                    isDanger
                      ? 'bg-rose-600 border-rose-300 text-white animate-pulse'
                      : 'bg-slate-900/95 border-sky-400/70 text-white'
                  }`}
                >
                  {m.word.vietnamese}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Custom SVG Laser Turret Base */}
        <div className="absolute bottom-0 inset-x-0 h-14 bg-gradient-to-t from-sky-500/25 to-transparent border-t border-sky-400/35 flex items-end justify-center pb-0.5 pointer-events-none">
          <SpaceTurretSvg firing={turretFiring} />
        </div>
      </div>

      {/* Virtual-Keyboard Friendly Typing Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          tryDestroy(input, true);
        }}
        className="flex gap-2.5 sticky bottom-2 z-20"
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onFocus={(e) => {
            setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'end' }), 250);
          }}
          onChange={(e) => {
            const val = e.target.value;
            setInput(val);
            if (
              isPlaying &&
              meteors.some((m) => normalizeAnswer(m.word.english) === normalizeAnswer(val))
            ) {
              tryDestroy(val, false);
            }
          }}
          placeholder="Gõ từ Tiếng Anh để bắn hạ thiên thạch..."
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className="flex-1 min-h-[52px] px-4 py-3 rounded-2xl border-2 border-indigo-500/60 bg-white dark:bg-slate-900 text-base sm:text-lg font-black tracking-wide outline-none focus:border-sky-400 shadow-lg"
        />
        <button type="submit" className="btn-tactile-sky px-6 text-base">
          Bắn!
        </button>
      </form>

      {hp <= 2 && isPlaying && (
        <div className="flex items-center justify-center gap-2 text-xs font-extrabold text-rose-500">
          <ShieldAlert className="w-4 h-4" /> Cảnh báo: Lá chắn căn cứ sắp vỡ!
        </div>
      )}
    </div>
  );
};
