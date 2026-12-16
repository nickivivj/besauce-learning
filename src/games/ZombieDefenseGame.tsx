import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Zap, Bomb, Flame, Flag, Timer } from 'lucide-react';
import { MiniGameProps, formatClockSec, normalizeAnswer } from './types';
import { VocabWord } from '../types';
import { useVocabStore } from '../store/useVocabStore';
import { speakWord } from '../utils/tts';
import { playSfx } from '../utils/sfx';
import {
  CastleTurretSvg,
  ExplosionVfxSvg,
  ZombieSvg,
  ZombieVariant,
} from '../components/game-art/ZombieArt';

interface ZombieEntity {
  id: string;
  word: VocabWord;
  lane: 0 | 1 | 2;
  x: number; // % from left (starts 93 -> wall at 15)
  speed: number;
  variant: ZombieVariant;
  hp: number;
  maxHp: number;
  hitFlash?: boolean;
}

interface ShotBeam {
  id: string;
  targetX: number;
  targetY: number;
}

interface ExplosionFx {
  id: string;
  x: number;
  lane: number;
  color: string;
}

const LANE_Y_PCT = [18, 50, 82];

export const ZombieDefenseGame: React.FC<MiniGameProps> = ({
  words,
  config,
  onRecordAnswer,
  onFinish,
}) => {
  const ttsConfig = useVocabStore((s) => s.ttsConfig);
  const sfxEnabled = useVocabStore((s) => s.sfxEnabled);

  const [zombies, setZombies] = useState<ZombieEntity[]>([]);
  const [beams, setBeams] = useState<ShotBeam[]>([]);
  const [explosions, setExplosions] = useState<ExplosionFx[]>([]);
  const [aimAngle, setAimAngle] = useState(0);
  const [cannonFiring, setCannonFiring] = useState(false);
  const [screenShake, setScreenShake] = useState(false);

  const [input, setInput] = useState('');
  const [castleHp, setCastleHp] = useState(100);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [laserCharges, setLaserCharges] = useState(0);
  const [bombCharges, setBombCharges] = useState(0);
  const [activeLaserLane, setActiveLaserLane] = useState<number | null>(null);
  const [bombFlash, setBombFlash] = useState(false);
  const [killed, setKilled] = useState(0);
  const [breached, setBreached] = useState(0);
  const [wrongWords, setWrongWords] = useState<VocabWord[]>([]);
  const [remainingSec, setRemainingSec] = useState<number>(config.durationSec);

  const inputRef = useRef<HTMLInputElement>(null);
  const startRef = useRef(Date.now());
  const finishedRef = useRef(false);
  const stateRef = useRef({ score, killed, breached, wrongWords });
  stateRef.current = { score, killed, breached, wrongWords };

  const diffMult = config.difficulty === 'easy' ? 0.78 : config.difficulty === 'hard' ? 1.32 : 1;

  const endGame = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const s = stateRef.current;
    const total = Math.max(1, s.killed + s.breached);
    onFinish({
      gameId: 'zombie-defense',
      score: s.score,
      accuracy: Math.round((s.killed / total) * 100),
      durationMs: Date.now() - startRef.current,
      totalQuestions: s.killed + s.breached,
      correctCount: s.killed,
      wrongWords: s.wrongWords,
      extraNote: `Phòng thủ thành công và tiêu diệt ${s.killed} Zombie!`,
    });
  }, [onFinish]);

  // Duration timer
  useEffect(() => {
    if (config.durationSec === 0) return;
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
  }, [config.durationSec, endGame]);

  // Non-overlapping lane spawner for 3 SVG Zombie variants
  useEffect(() => {
    inputRef.current?.focus();

    const spawn = () => {
      if (finishedRef.current) return;
      setZombies((prev) => {
        if (prev.length >= 6) return prev;
        // Pick a lane whose rightmost zombie has moved left enough (>= 22% clearance) so banners never overlap
        const safeLanes = ([0, 1, 2] as const).filter((lane) => {
          const laneZ = prev.filter((z) => z.lane === lane);
          return !laneZ.some((z) => z.x > 70);
        });
        if (safeLanes.length === 0) return prev;

        const lane = safeLanes[Math.floor(Math.random() * safeLanes.length)];
        const activeIds = new Set(prev.map((z) => z.word.id));
        const pool = words.filter((w) => !activeIds.has(w.id));
        const picked = (pool.length > 0 ? pool : words)[
          Math.floor(Math.random() * (pool.length > 0 ? pool.length : words.length))
        ];

        const roll = Math.random();
        const variant: ZombieVariant = roll > 0.72 ? 'brute' : roll > 0.42 ? 'imp' : 'walker';
        const baseSpeed = variant === 'imp' ? 0.56 : variant === 'brute' ? 0.3 : 0.42;
        const maxHp = variant === 'brute' ? 2 : 1;

        return [
          ...prev,
          {
            id: `z-${Date.now()}-${Math.random()}`,
            word: picked,
            lane,
            x: 92,
            speed: (baseSpeed + Math.min(0.28, stateRef.current.killed * 0.01)) * diffMult,
            variant,
            hp: maxHp,
            maxHp,
          },
        ];
      });
    };

    spawn();
    const interval = setInterval(spawn, Math.max(1200, Math.round(2200 / diffMult)));
    return () => clearInterval(interval);
  }, [words, diffMult]);

  // Movement Loop + Auto-aim turret toward closest zombie
  useEffect(() => {
    const tick = setInterval(() => {
      if (finishedRef.current) return;
      setZombies((prev) => {
        const alive: ZombieEntity[] = [];
        const hitWall: ZombieEntity[] = [];
        for (const z of prev) {
          const nextX = z.x - z.speed;
          if (nextX <= 15) {
            hitWall.push(z);
          } else {
            alive.push({ ...z, x: nextX });
          }
        }

        if (alive.length > 0) {
          const closest = [...alive].sort((a, b) => a.x - b.x)[0];
          const angle = closest.lane === 0 ? -20 : closest.lane === 2 ? 20 : 0;
          setTimeout(() => setAimAngle(angle), 0);
        }

        if (hitWall.length > 0) {
          setTimeout(() => {
            if (finishedRef.current) return;
            playSfx('hit', sfxEnabled);
            setScreenShake(true);
            setTimeout(() => setScreenShake(false), 380);
            hitWall.forEach((z) => onRecordAnswer(z.word, false));
            setCombo(0);
            setBreached((b) => b + hitWall.length);
            setWrongWords((ww) => [...ww, ...hitWall.map((z) => z.word)]);
            setCastleHp((hp) => {
              const nextHp = Math.max(0, hp - hitWall.length * 20);
              if (nextHp <= 0) setTimeout(() => endGame(), 250);
              return nextHp;
            });
          }, 0);
        }
        return alive;
      });
    }, 65);
    return () => clearInterval(tick);
  }, [endGame, onRecordAnswer, sfxEnabled]);

  const shootZombie = useCallback(
    (typed: string) => {
      const norm = normalizeAnswer(typed);
      if (!norm) return;
      const matches = zombies
        .filter((z) => normalizeAnswer(z.word.english) === norm)
        .sort((a, b) => a.x - b.x);

      if (matches.length > 0) {
        const target = matches[0];
        playSfx('laser', sfxEnabled);
        speakWord(target.word.english, ttsConfig);
        onRecordAnswer(target.word, true);

        const targetAngle = target.lane === 0 ? -22 : target.lane === 2 ? 22 : 0;
        setAimAngle(targetAngle);
        setCannonFiring(true);
        setTimeout(() => setCannonFiring(false), 180);

        const fxId = `beam-${Date.now()}`;
        setBeams((prev) => [...prev, { id: fxId, targetX: target.x, targetY: LANE_Y_PCT[target.lane] }]);
        setExplosions((prev) => [
          ...prev,
          { id: fxId, x: target.x, lane: target.lane, color: '#38bdf8' },
        ]);
        setTimeout(() => {
          setBeams((prev) => prev.filter((b) => b.id !== fxId));
          setExplosions((prev) => prev.filter((e) => e.id !== fxId));
        }, 280);

        // Armored Brute takes 2 hits (and switches to a new word on 2nd bar!)
        if (target.hp > 1) {
          const nextWord = words[Math.floor(Math.random() * words.length)];
          setZombies((prev) =>
            prev.map((z) =>
              z.id === target.id
                ? { ...z, hp: z.hp - 1, word: nextWord, x: Math.min(88, z.x + 8), hitFlash: true }
                : z
            )
          );
          setTimeout(() => {
            setZombies((prev) => prev.map((z) => (z.id === target.id ? { ...z, hitFlash: false } : z)));
          }, 220);
        } else {
          setZombies((prev) => prev.filter((z) => z.id !== target.id));
          setKilled((k) => k + 1);
        }

        setInput('');
        setCombo((prevC) => {
          const nextC = prevC + 1;
          if (nextC > 0 && nextC % 5 === 0) {
            setLaserCharges((l) => l + 1);
            playSfx('levelup', sfxEnabled);
          }
          if (nextC > 0 && nextC % 10 === 0) {
            setBombCharges((b) => b + 1);
            playSfx('levelup', sfxEnabled);
          }
          return nextC;
        });
        setScore((s) => s + 115 + combo * 15);
      }
    },
    [combo, onRecordAnswer, sfxEnabled, ttsConfig, words, zombies]
  );

  const fireLaneLaser = () => {
    if (laserCharges <= 0 || zombies.length === 0) return;
    const urgent = [...zombies].sort((a, b) => a.x - b.x)[0];
    const lane = urgent.lane;
    playSfx('laser', sfxEnabled);
    setLaserCharges((l) => l - 1);
    setActiveLaserLane(lane);
    setScreenShake(true);
    setTimeout(() => {
      setActiveLaserLane(null);
      setScreenShake(false);
    }, 450);

    const cleared = zombies.filter((z) => z.lane === lane);
    cleared.forEach((z) => onRecordAnswer(z.word, true));
    setZombies((prev) => prev.filter((z) => z.lane !== lane));
    setKilled((k) => k + cleared.length);
    setScore((s) => s + cleared.length * 150);
    inputRef.current?.focus();
  };

  const dropAreaBomb = () => {
    if (bombCharges <= 0) return;
    playSfx('bomb', sfxEnabled);
    setBombCharges((b) => b - 1);
    setBombFlash(true);
    setScreenShake(true);
    setTimeout(() => {
      setBombFlash(false);
      setScreenShake(false);
    }, 520);

    zombies.forEach((z) => onRecordAnswer(z.word, true));
    setKilled((k) => k + zombies.length);
    setScore((s) => s + zombies.length * 170);
    setZombies([]);
    inputRef.current?.focus();
  };

  return (
    <div className="max-w-5xl mx-auto space-y-3">
      {/* Fortress & Combo HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-white p-3.5 rounded-2xl border-2 border-emerald-500/50 border-b-4 border-b-emerald-950 shadow-lg">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-sky-400" />
            <div className="w-24 sm:w-28 h-3.5 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
              <div
                className={`h-full transition-all ${castleHp <= 40 ? 'bg-rose-500' : 'bg-emerald-400'}`}
                style={{ width: `${castleHp}%` }}
              />
            </div>
            <span className="text-xs font-black">{castleHp}%</span>
          </div>

          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-orange-500/20 text-orange-300 text-xs font-black">
            <Flame className="w-3.5 h-3.5 fill-current" /> {combo}x
          </span>

          {config.durationSec > 0 && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-mono text-xs font-black ${
                remainingSec <= 15 ? 'bg-rose-500 animate-pulse' : 'bg-slate-800 text-sky-300'
              }`}
            >
              <Timer className="w-3.5 h-3.5" /> {formatClockSec(remainingSec)}
            </span>
          )}
        </div>

        {/* Combo Power-Up Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={laserCharges <= 0}
            onClick={fireLaneLaser}
            className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-black border-b-4 transition-all ${
              laserCharges > 0
                ? 'bg-cyan-400 text-slate-950 border-cyan-700 shadow-lg shadow-cyan-500/30 animate-pulse active:translate-y-0.5'
                : 'bg-slate-800 text-slate-500 border-slate-950 cursor-not-allowed'
            }`}
          >
            <Zap className="w-4 h-4" /> Laser 5x ({laserCharges})
          </button>

          <button
            type="button"
            disabled={bombCharges <= 0}
            onClick={dropAreaBomb}
            className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-black border-b-4 transition-all ${
              bombCharges > 0
                ? 'bg-rose-500 text-white border-rose-800 shadow-lg shadow-rose-500/30 animate-bounce active:translate-y-0.5'
                : 'bg-slate-800 text-slate-500 border-slate-950 cursor-not-allowed'
            }`}
          >
            <Bomb className="w-4 h-4" /> Bom 10x ({bombCharges})
          </button>

          <button
            type="button"
            onClick={endGame}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
            title="Lưu & Dừng"
          >
            <Flag className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Custom SVG 3-Lane Fortress Battlefield (ZERO EMOJIS!) */}
      <div
        className={`relative rounded-3xl overflow-hidden border-2 border-b-4 border-emerald-600/60 border-b-slate-950 bg-gradient-to-r from-[#0f172a] via-[#0c2920] to-[#09121a] shadow-2xl transition-all ${
          screenShake ? 'animate-shake' : ''
        } ${bombFlash ? 'brightness-150' : ''}`}
      >
        {/* Left Custom SVG Castle Turret & Energy Shield */}
        <div className="absolute left-0 top-0 bottom-0 z-20 pointer-events-none">
          <CastleTurretSvg aimAngle={aimAngle} firing={cannonFiring} hpPercent={castleHp} />
        </div>

        {/* SVG Laser Shot Beams */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-30">
          {beams.map((b) => (
            <g key={b.id}>
              <line
                x1="84"
                y1="50%"
                x2={`${b.targetX}%`}
                y2={`${b.targetY}%`}
                stroke="#22d3ee"
                strokeWidth="7"
                strokeLinecap="round"
                opacity="0.55"
              />
              <line
                x1="84"
                y1="50%"
                x2={`${b.targetX}%`}
                y2={`${b.targetY}%`}
                stroke="#ffffff"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </g>
          ))}
        </svg>

        {/* Area Bomb Shockwave Overlay */}
        {bombFlash && (
          <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none bg-amber-400/20">
            <ExplosionVfxSvg size={220} color="#f97316" />
          </div>
        )}

        {/* 3 Distinct Lanes */}
        {[0, 1, 2].map((laneIdx) => (
          <div
            key={laneIdx}
            className="relative h-28 sm:h-32 border-b last:border-b-0 border-emerald-400/15 flex items-center"
          >
            {/* 5x Combo Lane Laser */}
            {activeLaserLane === laneIdx && (
              <div className="absolute left-20 right-0 h-10 bg-gradient-to-r from-cyan-400 via-white to-cyan-300 opacity-95 shadow-[0_0_35px_#22d3ee] z-30" />
            )}

            {/* Hit Explosions in this lane */}
            <AnimatePresence>
              {explosions
                .filter((e) => e.lane === laneIdx)
                .map((e) => (
                  <motion.div
                    key={e.id}
                    initial={{ scale: 0.4, opacity: 1 }}
                    animate={{ scale: 1.4, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    style={{ left: `${e.x}%` }}
                    className="absolute -translate-x-1/2 z-30 pointer-events-none"
                  >
                    <ExplosionVfxSvg size={72} color={e.color} />
                  </motion.div>
                ))}
            </AnimatePresence>

            {/* Custom SVG Zombies */}
            <AnimatePresence>
              {zombies
                .filter((z) => z.lane === laneIdx)
                .map((z) => (
                  <motion.div
                    key={z.id}
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.35 }}
                    style={{ left: `${z.x}%` }}
                    className="absolute -translate-x-1/2 z-10 flex flex-col items-center select-none"
                  >
                    {/* High-Contrast Speech Banner */}
                    <div
                      className={`px-2.5 py-1 rounded-xl text-xs font-black whitespace-nowrap mb-0.5 shadow-lg border-2 ${
                        z.x < 32
                          ? 'bg-rose-600 text-white border-rose-200 animate-pulse'
                          : z.variant === 'brute'
                          ? 'bg-amber-950/95 text-amber-200 border-amber-400'
                          : 'bg-slate-950/95 text-lime-300 border-lime-400/80'
                      }`}
                    >
                      {z.word.vietnamese}
                    </div>
                    {/* Individual Zombie HP Bar */}
                    <div className="w-12 h-1.5 rounded-full bg-slate-800 overflow-hidden mb-0.5 border border-black/60">
                      <div
                        className={`h-full ${z.variant === 'brute' ? 'bg-amber-400' : 'bg-lime-400'}`}
                        style={{ width: `${(z.hp / z.maxHp) * 100}%` }}
                      />
                    </div>
                    <ZombieSvg variant={z.variant} size={64} hit={z.hitFlash} />
                  </motion.div>
                ))}
            </AnimatePresence>
          </div>
        ))}
      </div>

      {/* Virtual-Keyboard Safe Typing Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          shootZombie(input);
          setInput('');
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
            const v = e.target.value;
            setInput(v);
            if (zombies.some((z) => normalizeAnswer(z.word.english) === normalizeAnswer(v))) {
              shootZombie(v);
            }
          }}
          placeholder="Gõ từ Tiếng Anh để bắn hạ Zombie (Brute giáp dày cần 2 phát!)..."
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className="flex-1 min-h-[52px] px-4 py-3 rounded-2xl border-2 border-emerald-500/60 bg-white dark:bg-slate-900 text-base sm:text-lg font-black outline-none focus:border-lime-400 shadow-lg"
        />
        <button type="submit" className="btn-tactile-emerald px-6 text-base">
          Bắn!
        </button>
      </form>
    </div>
  );
};
