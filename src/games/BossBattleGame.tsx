import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Sparkles, Clock, Swords } from 'lucide-react';
import { MiniGameProps, shuffleArray } from './types';
import { VocabWord } from '../types';
import { useVocabStore } from '../store/useVocabStore';
import { GACHA_CATALOG } from '../data/sampleData';
import { speakWord } from '../utils/tts';
import { playSfx } from '../utils/sfx';
import { HeroSvg } from '../components/game-art/HeroSprites';
import { BattleBackdropSvg, BossMonsterSvg, BossType } from '../components/game-art/BossArt';

interface BossDef {
  id: string;
  bossType: BossType;
  stageTheme: 'dungeon' | 'forest';
  name: string;
  title: string;
  maxHp: number;
  attackDmg: number;
  rewardSkinId: string;
  rewardSkinName: string;
  badgeColor: string;
}

const BOSSES: BossDef[] = [
  {
    id: 'boss-dragon',
    bossType: 'cyber-dragon',
    stageTheme: 'dungeon',
    name: 'Cyber Dragon',
    title: 'Hỏa Long Công Nghệ',
    maxHp: 300,
    attackDmg: 22,
    rewardSkinId: 'skin-dragon-slayer',
    rewardSkinName: 'Chiến Thần Diệt Rồng',
    badgeColor: 'from-red-600 to-amber-600',
  },
  {
    id: 'boss-golem',
    bossType: 'shadow-golem',
    stageTheme: 'forest',
    name: 'Shadow Golem',
    title: 'Khổng Lồ Hắc Ám',
    maxHp: 380,
    attackDmg: 25,
    rewardSkinId: 'skin-mecha',
    rewardSkinName: 'Chiến Giáp Mecha',
    badgeColor: 'from-purple-700 to-indigo-800',
  },
  {
    id: 'boss-sorcerer',
    bossType: 'void-sorcerer',
    stageTheme: 'dungeon',
    name: 'Void Sorcerer',
    title: 'Pháp Sư Hư Không',
    maxHp: 450,
    attackDmg: 30,
    rewardSkinId: 'skin-mage',
    rewardSkinName: 'Pháp Sư Ngôn Ngữ',
    badgeColor: 'from-cyan-700 to-violet-900',
  },
];

export const BossBattleGame: React.FC<MiniGameProps> = ({
  words,
  config,
  onRecordAnswer,
  onFinish,
}) => {
  const ttsConfig = useVocabStore((s) => s.ttsConfig);
  const sfxEnabled = useVocabStore((s) => s.sfxEnabled);
  const equippedSkinId = useVocabStore((s) => s.equippedSkinId);

  const heroSkin = useMemo(
    () => GACHA_CATALOG.find((i) => i.id === equippedSkinId) ?? GACHA_CATALOG[0],
    [equippedSkinId]
  );

  const turnDurationSec = config.difficulty === 'easy' ? 11 : config.difficulty === 'hard' ? 6 : 8;

  const [selectedBoss, setSelectedBoss] = useState<BossDef | null>(null);
  const [heroHp, setHeroHp] = useState(100);
  const [bossHp, setBossHp] = useState(300);
  const [turnTime, setTurnTime] = useState(turnDurationSec);
  const [battleLog, setBattleLog] = useState('Trả lời nhanh trong 4 giây đầu để tung CHÍ MẠNG (-150 CRIT!)');

  const [heroState, setHeroState] = useState<'idle' | 'attack' | 'hurt'>('idle');
  const [bossHitFlash, setBossHitFlash] = useState(false);
  const [bossAttacking, setBossAttacking] = useState(false);
  const [projectileDir, setProjectileDir] = useState<'to-boss' | 'to-hero' | null>(null);
  const [floatingText, setFloatingText] = useState<{
    text: string;
    side: 'hero' | 'boss';
    crit?: boolean;
  } | null>(null);

  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [wrongWords, setWrongWords] = useState<VocabWord[]>([]);
  const [locked, setLocked] = useState(false);

  const startRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const makeQuestion = useCallback(() => {
    const target = words[Math.floor(Math.random() * words.length)];
    const distractors = shuffleArray(words.filter((w) => w.id !== target.id)).slice(0, 3);
    return {
      target,
      options: shuffleArray([target, ...distractors]),
    };
  }, [words]);

  const [question, setQuestion] = useState(() => makeQuestion());

  const startBattle = (boss: BossDef) => {
    playSfx('start', sfxEnabled);
    setSelectedBoss(boss);
    setHeroHp(100);
    setBossHp(boss.maxHp);
    setTurnTime(turnDurationSec);
    setQuestion(makeQuestion());
    startRef.current = Date.now();
  };

  const triggerBossCounter = useCallback(
    (word: VocabWord, reason: string) => {
      if (!selectedBoss || finishedRef.current) return;
      setLocked(true);
      onRecordAnswer(word, false);
      playSfx('hit', sfxEnabled);

      setBossAttacking(true);
      setProjectileDir('to-hero');
      setTimeout(() => {
        setHeroState('hurt');
        setProjectileDir(null);
      }, 220);
      setTimeout(() => {
        setBossAttacking(false);
        setHeroState('idle');
      }, 520);

      const dmg = selectedBoss.attackDmg;
      setFloatingText({ text: `-${dmg} HP`, side: 'hero' });
      setBattleLog(`${reason} ${selectedBoss.name} phản công gây ${dmg} sát thương!`);

      const nextWrong = [...wrongWords, word];
      const nextTotal = totalCount + 1;
      setWrongWords(nextWrong);
      setTotalCount(nextTotal);

      setHeroHp((prev) => {
        const nextHp = Math.max(0, prev - dmg);
        if (nextHp <= 0) {
          finishedRef.current = true;
          setTimeout(() => {
            onFinish({
              gameId: 'boss-battle',
              score,
              accuracy: Math.round((correctCount / Math.max(1, nextTotal)) * 100),
              durationMs: Date.now() - startRef.current,
              totalQuestions: nextTotal,
              correctCount,
              wrongWords: nextWrong,
              extraNote: `${selectedBoss.name} đã thắng trận này — ôn lại từ sai và tái đấu!`,
            });
          }, 750);
        } else {
          setTimeout(() => {
            setFloatingText(null);
            setQuestion(makeQuestion());
            setTurnTime(turnDurationSec);
            setLocked(false);
          }, 820);
        }
        return nextHp;
      });
    },
    [correctCount, makeQuestion, onFinish, onRecordAnswer, score, selectedBoss, sfxEnabled, totalCount, turnDurationSec, wrongWords]
  );

  useEffect(() => {
    if (!selectedBoss || locked || finishedRef.current) return;
    if (turnTime <= 0) {
      triggerBossCounter(question.target, 'Hết giờ!');
      return;
    }
    const t = setTimeout(() => setTurnTime((v) => +(v - 0.1).toFixed(1)), 100);
    return () => clearTimeout(t);
  }, [selectedBoss, locked, turnTime, triggerBossCounter, question.target]);

  const handleAnswer = (opt: VocabWord) => {
    if (!selectedBoss || locked || finishedRef.current) return;
    if (opt.id !== question.target.id) {
      triggerBossCounter(question.target, `Sai (đúng: "${question.target.vietnamese}")!`);
      return;
    }

    setLocked(true);
    onRecordAnswer(question.target, true);
    speakWord(question.target.english, ttsConfig);

    const isCrit = turnTime >= turnDurationSec - 4;
    const dmg = isCrit ? 150 : 85;
    playSfx(isCrit ? 'slash' : 'correct', sfxEnabled);

    setHeroState('attack');
    setProjectileDir('to-boss');
    setTimeout(() => {
      setBossHitFlash(true);
      setProjectileDir(null);
    }, 180);
    setTimeout(() => {
      setBossHitFlash(false);
      setHeroState('idle');
    }, 480);

    setFloatingText({
      text: isCrit ? `-${dmg} CRIT!` : `-${dmg}`,
      side: 'boss',
      crit: isCrit,
    });
    setBattleLog(
      isCrit
        ? `CHÍ MẠNG! ${heroSkin.viName} tung tuyệt chiêu gây ${dmg} sát thương!`
        : `Chính xác! Tung đòn gây ${dmg} sát thương lên ${selectedBoss.name}.`
    );

    const nextScore = score + (isCrit ? 220 : 130);
    const nextCorrect = correctCount + 1;
    const nextTotal = totalCount + 1;
    setScore(nextScore);
    setCorrectCount(nextCorrect);
    setTotalCount(nextTotal);

    setBossHp((prev) => {
      const nextBossHp = Math.max(0, prev - dmg);
      if (nextBossHp <= 0) {
        finishedRef.current = true;
        playSfx('levelup', sfxEnabled);
        setTimeout(() => {
          onFinish({
            gameId: 'boss-battle',
            score: nextScore + 500,
            accuracy: Math.round((nextCorrect / Math.max(1, nextTotal)) * 100),
            durationMs: Date.now() - startRef.current,
            totalQuestions: nextTotal,
            correctCount: nextCorrect,
            wrongWords,
            bossDefeatedId: selectedBoss.rewardSkinId,
            extraNote: `CHIẾN THẮNG! Hạ gục ${selectedBoss.name} và mở khóa Skin ${selectedBoss.rewardSkinName}!`,
          });
        }, 850);
      } else {
        setTimeout(() => {
          setFloatingText(null);
          setQuestion(makeQuestion());
          setTurnTime(turnDurationSec);
          setLocked(false);
        }, 720);
      }
      return nextBossHp;
    });
  };

  if (!selectedBoss) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center space-y-1">
          <h2 className="text-3xl font-black font-display">Chọn Trùm Khiêu Chiến (RPG Boss)</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Hạ gục các Boss đồ họa SVG độc quyền để mở khóa Skin chiến binh!
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {BOSSES.map((b) => (
            <button
              key={b.id}
              onClick={() => startBattle(b)}
              className={`group rounded-3xl p-5 bg-gradient-to-br ${b.badgeColor} text-white border-2 border-white/20 border-b-[6px] border-b-black/45 text-left space-y-3 shadow-xl hover:-translate-y-1 transition-all flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-xl bg-black/30 text-xs font-black">
                  HP {b.maxHp}
                </span>
                <span className="text-xs font-bold text-white/80">ATK {b.attackDmg}</span>
              </div>

              <div className="flex justify-center py-2 group-hover:scale-105 transition-transform">
                <BossMonsterSvg type={b.bossType} size={130} />
              </div>

              <div>
                <div className="text-xl font-black font-display">{b.name}</div>
                <div className="text-xs text-white/85 font-semibold">{b.title}</div>
              </div>

              <div className="pt-2 border-t border-white/20 text-xs font-extrabold text-amber-200 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 shrink-0" /> Thưởng: {b.rewardSkinName}
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Segmented Boss HP bar (10 segments)
  const bossPct = (bossHp / selectedBoss.maxHp) * 100;

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {/* Illustrated RPG Arena Stage */}
      <div className="relative rounded-3xl p-5 sm:p-6 text-white shadow-2xl overflow-hidden border-2 border-b-[6px] border-purple-900/80 border-b-slate-950">
        <BattleBackdropSvg theme={selectedBoss.stageTheme} />

        {/* Segmented HP Bars */}
        <div className="grid grid-cols-2 gap-4 sm:gap-8 mb-4 relative z-10">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-black">
              <span className="flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-emerald-300" /> {heroSkin.viName}
              </span>
              <span>{heroHp}/100</span>
            </div>
            <div className="h-4 rounded-xl bg-black/50 p-0.5 border border-white/25 overflow-hidden">
              <div
                className="h-full rounded-lg bg-gradient-to-r from-emerald-400 to-lime-400 transition-all duration-300"
                style={{ width: `${heroHp}%` }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-black">
              <span className="truncate">{selectedBoss.name}</span>
              <span>
                {bossHp}/{selectedBoss.maxHp}
              </span>
            </div>
            <div className="relative h-4 rounded-xl bg-black/50 p-0.5 border border-white/25 overflow-hidden">
              <div
                className="h-full rounded-lg bg-gradient-to-r from-amber-400 via-orange-500 to-rose-600 transition-all duration-300"
                style={{ width: `${bossPct}%` }}
              />
              {/* Segment Dividers */}
              <div className="absolute inset-0 grid grid-cols-8 pointer-events-none">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="border-r last:border-r-0 border-black/35" />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* SVG Characters & Magic Projectile Stage */}
        <div className="relative flex items-end justify-between px-4 sm:px-10 py-3 min-h-[170px] z-10">
          {/* Hero Sprite (Left) */}
          <div className="relative">
            <motion.div
              animate={
                heroState === 'attack'
                  ? { x: [0, 95, 0], scale: [1, 1.12, 1] }
                  : heroState === 'hurt'
                  ? { x: [-14, 14, -8, 0] }
                  : { x: 0 }
              }
              transition={{ duration: 0.42 }}
            >
              <HeroSvg skinId={equippedSkinId} size={120} state={heroState} />
            </motion.div>
            <AnimatePresence>
              {floatingText?.side === 'hero' && (
                <motion.div
                  initial={{ opacity: 1, y: 0 }}
                  animate={{ opacity: 0, y: -55 }}
                  className="absolute -top-4 left-1/2 -translate-x-1/2 font-black text-2xl text-rose-400 drop-shadow whitespace-nowrap"
                >
                  {floatingText.text}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Flying Magic Projectile VFX */}
          <AnimatePresence>
            {projectileDir && (
              <motion.div
                key={projectileDir}
                initial={{ x: projectileDir === 'to-boss' ? -80 : 80, opacity: 0.9, scale: 0.8 }}
                animate={{ x: projectileDir === 'to-boss' ? 110 : -110, opacity: 1, scale: 1.3 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none"
              >
                <svg width="70" height="32" viewBox="0 0 70 32" fill="none">
                  <ellipse
                    cx="35"
                    cy="16"
                    rx="30"
                    ry="10"
                    fill={projectileDir === 'to-boss' ? '#38bdf8' : '#f43f5e'}
                    opacity="0.85"
                  />
                  <ellipse cx="35" cy="16" rx="16" ry="5" fill="#ffffff" />
                </svg>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Boss Sprite (Right) */}
          <div className="relative">
            <motion.div
              animate={
                bossAttacking
                  ? { x: [0, -85, 0], scale: [1, 1.15, 1] }
                  : bossHitFlash
                  ? { x: [14, -14, 10, 0] }
                  : { x: 0 }
              }
              transition={{ duration: 0.42 }}
            >
              <BossMonsterSvg
                type={selectedBoss.bossType}
                size={145}
                hitFlash={bossHitFlash}
                attacking={bossAttacking}
              />
            </motion.div>
            <AnimatePresence>
              {floatingText?.side === 'boss' && (
                <motion.div
                  initial={{ opacity: 1, y: 0, scale: 0.9 }}
                  animate={{ opacity: 0, y: -60, scale: 1.35 }}
                  className={`absolute -top-5 left-1/2 -translate-x-1/2 font-black text-2xl sm:text-3xl drop-shadow-[0_3px_6px_rgba(0,0,0,0.8)] whitespace-nowrap ${
                    floatingText.crit ? 'text-amber-300' : 'text-white'
                  }`}
                >
                  {floatingText.text}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="relative z-10 mt-2 px-4 py-2.5 rounded-xl bg-black/45 backdrop-blur text-center text-xs sm:text-sm font-extrabold text-amber-100 border border-white/10">
          {battleLog}
        </div>
      </div>

      {/* Turn Prompt & Tactile Options */}
      <div className="arcade-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black uppercase tracking-wider text-rose-500 flex items-center gap-1.5">
            <Swords className="w-4 h-4" /> Chọn nghĩa đúng để tung đòn:
          </span>
          <span
            className={`inline-flex items-center gap-1 text-sm font-black ${
              turnTime >= turnDurationSec - 4 ? 'text-amber-500' : 'text-rose-500'
            }`}
          >
            <Clock className="w-4 h-4" /> {turnTime.toFixed(1)}s{' '}
            {turnTime >= turnDurationSec - 4 && <span className="text-[10px]">(CRIT!)</span>}
          </span>
        </div>

        <div className="text-center text-3xl font-black text-slate-900 dark:text-white py-1">
          {question.target.english}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {question.options.map((opt) => (
            <button
              key={opt.id}
              disabled={locked}
              onClick={() => handleAnswer(opt)}
              className="btn-tactile-slate justify-start text-left text-base min-h-[56px] hover:border-rose-400"
            >
              {opt.vietnamese}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
