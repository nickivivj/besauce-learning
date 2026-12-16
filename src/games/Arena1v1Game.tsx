import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot,
  Users,
  Wifi,
  Swords,
  Flame,
  Shield,
  Zap,
  CloudFog,
  Copy,
  Check,
  Trophy,
  Snowflake,
  Sparkles,
} from 'lucide-react';
import { MiniGameProps, shuffleArray } from './types';
import { VocabWord } from '../types';
import { useVocabStore } from '../store/useVocabStore';
import { speakWord } from '../utils/tts';
import { playSfx } from '../utils/sfx';
import { createRoomChannel, RoomMessage } from '../services/cloudSync';
import { HeroSvg } from '../components/game-art/HeroSprites';

type ArenaMode = 'bot' | 'local2p' | 'online';
type TraitId = 'saboteur' | 'guardian' | 'speedster' | 'illusionist';

interface TraitDef {
  id: TraitId;
  name: string;
  viName: string;
  desc: string;
  color: string;
  border: string;
  icon: React.ReactNode;
}

const TRAITS: TraitDef[] = [
  {
    id: 'saboteur',
    name: 'Saboteur',
    viName: 'Kẻ Phá Hoại',
    desc: 'Mỗi combo 3 từ đúng gửi khối Khóa/Xáo chữ (Scramble) làm rối chữ hoặc đóng băng đối thủ 2s!',
    color: 'from-rose-500 to-orange-600',
    border: 'border-rose-500',
    icon: <Flame className="w-5 h-5" />,
  },
  {
    id: 'guardian',
    name: 'Guardian',
    viName: 'Khiên Phép Thuật',
    desc: 'Khiên tự nạp mỗi 15 giây, tự động CHẶN và PHẢN ĐÒN rác ngược lại cho kẻ tấn công!',
    color: 'from-sky-500 to-blue-600',
    border: 'border-sky-500',
    icon: <Shield className="w-5 h-5" />,
  },
  {
    id: 'speedster',
    name: 'Speedster',
    viName: 'Tốc Biến',
    desc: 'Trả lời đúng dưới 2.5 giây kích hoạt OVERDRIVE (2x Công Kích) đẩy gấp đôi rác sang đối thủ!',
    color: 'from-amber-400 to-orange-500',
    border: 'border-amber-400',
    icon: <Zap className="w-5 h-5" />,
  },
  {
    id: 'illusionist',
    name: 'Illusionist',
    viName: 'Độc Dược Sương Mù',
    desc: 'Mỗi combo 2 từ tung Màn Sương Mù 4 giây che khuất bảng đối thủ, buộc phải chạm xua tan!',
    color: 'from-violet-500 to-purple-700',
    border: 'border-violet-500',
    icon: <CloudFog className="w-5 h-5" />,
  },
];

interface PlayerQ {
  target: VocabWord;
  options: VocabWord[];
  scrambled: boolean;
  shownAt: number;
}

interface FlyingProjectile {
  id: string;
  dir: 'p1-to-p2' | 'p2-to-p1';
  kind: 'normal' | 'overdrive' | 'scramble' | 'fog' | 'reflect';
}

const MAX_PRESSURE = 100; // 0 = P2 wins, 50 = Even, 100 = P1 wins!

function scrambleWord(word: string): string {
  if (word.length <= 3) return word;
  const chars = word.split('');
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export const Arena1v1Game: React.FC<MiniGameProps> = ({
  words,
  config,
  onRecordAnswer,
  onFinish,
}) => {
  const ttsConfig = useVocabStore((s) => s.ttsConfig);
  const sfxEnabled = useVocabStore((s) => s.sfxEnabled);
  const equippedSkinId = useVocabStore((s) => s.equippedSkinId);

  const [mode, setMode] = useState<ArenaMode | null>(null);
  const [p1Trait, setP1Trait] = useState<TraitId>('speedster');
  const [p2Trait, setP2Trait] = useState<TraitId>('guardian');

  // Online Room
  const [roomCode, setRoomCode] = useState(() => String(Math.floor(1000 + Math.random() * 9000)));
  const [joinInput, setJoinInput] = useState('');
  const [onlineReady, setOnlineReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const myIdRef = useRef(`p-${Math.random().toString(36).slice(2, 7)}`);
  const channelRef = useRef<ReturnType<typeof createRoomChannel> | null>(null);

  // Tug-of-war pressure (50 = neutral, 100 = P1 wins, 0 = P2 wins)
  const [pressure, setPressure] = useState(50);
  const [p1Score, setP1Score] = useState(0);
  const [p2Score, setP2Score] = useState(0);
  const [p1Combo, setP1Combo] = useState(0);
  const [p2Combo, setP2Combo] = useState(0);

  // Trait Active Effects
  const [p1ShieldReady, setP1ShieldReady] = useState(true);
  const [p2ShieldReady, setP2ShieldReady] = useState(true);
  const [p1FogSec, setP1FogSec] = useState(0);
  const [p2FogSec, setP2FogSec] = useState(0);
  const [p1Frozen, setP1Frozen] = useState(false);
  const [p2Frozen, setP2Frozen] = useState(false);
  const [projectiles, setProjectiles] = useState<FlyingProjectile[]>([]);

  const [correctCount, setCorrectCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [wrongWords, setWrongWords] = useState<VocabWord[]>([]);
  const [statusBanner, setStatusBanner] = useState('Chọn Hệ Phái và đẩy thanh áp lực áp đảo đối thủ!');
  const [podiumWinner, setPodiumWinner] = useState<'p1' | 'p2' | null>(null);

  const startRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const buildQ = useCallback(
    (scrambled = false): PlayerQ => {
      const target = words[Math.floor(Math.random() * words.length)];
      const distractors = shuffleArray(words.filter((w) => w.id !== target.id)).slice(0, 3);
      return {
        target,
        options: shuffleArray([target, ...distractors]),
        scrambled,
        shownAt: Date.now(),
      };
    },
    [words]
  );

  const [p1Q, setP1Q] = useState<PlayerQ>(() => buildQ(false));
  const [p2Q, setP2Q] = useState<PlayerQ>(() => buildQ(false));

  const launchProjectile = (
    dir: 'p1-to-p2' | 'p2-to-p1',
    kind: FlyingProjectile['kind']
  ) => {
    const id = `proj-${Date.now()}-${Math.random()}`;
    setProjectiles((prev) => [...prev, { id, dir, kind }]);
    setTimeout(() => {
      setProjectiles((prev) => prev.filter((p) => p.id !== id));
    }, 520);
  };

  const triggerMatchOver = useCallback(
    (winner: 'p1' | 'p2') => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setPodiumWinner(winner);
      playSfx(winner === 'p1' ? 'levelup' : 'wrong', sfxEnabled);
    },
    [sfxEnabled]
  );

  // Guardian Shield 15s recharge timer
  useEffect(() => {
    if (!mode || podiumWinner) return;
    if (p1Trait === 'guardian' && !p1ShieldReady) {
      const t = setTimeout(() => {
        setP1ShieldReady(true);
        playSfx('shield', sfxEnabled);
      }, 15000);
      return () => clearTimeout(t);
    }
  }, [mode, podiumWinner, p1Trait, p1ShieldReady, sfxEnabled]);

  useEffect(() => {
    if (!mode || podiumWinner) return;
    if (p2Trait === 'guardian' && !p2ShieldReady) {
      const t = setTimeout(() => setP2ShieldReady(true), 15000);
      return () => clearTimeout(t);
    }
  }, [mode, podiumWinner, p2Trait, p2ShieldReady]);

  // Fog 4s countdown ticker
  useEffect(() => {
    if (!mode || podiumWinner) return;
    const t = setInterval(() => {
      setP1FogSec((s) => Math.max(0, s - 1));
      setP2FogSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [mode, podiumWinner]);

  // Apply attack from attacker -> defender
  const applyAttack = useCallback(
    (
      attacker: 'p1' | 'p2',
      power: number,
      special: 'none' | 'scramble' | 'fog' | 'overdrive'
    ) => {
      const defender = attacker === 'p1' ? 'p2' : 'p1';
      const defenderTrait = defender === 'p1' ? p1Trait : p2Trait;
      const defenderShield = defender === 'p1' ? p1ShieldReady : p2ShieldReady;

      // Guardian Shield Blocks & Reflects!
      if (defenderTrait === 'guardian' && defenderShield) {
        playSfx('shield', sfxEnabled);
        if (defender === 'p1') setP1ShieldReady(false);
        else setP2ShieldReady(false);

        launchProjectile(defender === 'p1' ? 'p1-to-p2' : 'p2-to-p1', 'reflect');
        setStatusBanner(
          defender === 'p1'
            ? 'KHIÊN PHÉP THUẬT! Bạn chặn & phản đòn áp lực ngược về đối thủ!'
            : 'Đối thủ kích hoạt Khiên Phép Thuật phản đòn ngược lại!'
        );
        setPressure((prev) => {
          const delta = defender === 'p1' ? power : -power;
          const next = Math.max(0, Math.min(MAX_PRESSURE, prev + delta));
          if (next >= MAX_PRESSURE) triggerMatchOver('p1');
          if (next <= 0) triggerMatchOver('p2');
          return next;
        });
        return;
      }

      launchProjectile(
        attacker === 'p1' ? 'p1-to-p2' : 'p2-to-p1',
        special === 'none' ? 'normal' : special
      );

      // Apply special debuff
      if (special === 'fog') {
        playSfx('fog', sfxEnabled);
        if (defender === 'p1') setP1FogSec(4);
        else setP2FogSec(4);
      } else if (special === 'scramble') {
        playSfx('hit', sfxEnabled);
        if (defender === 'p1') {
          setP1Frozen(true);
          setP1Q((prev) => ({ ...prev, scrambled: true }));
          setTimeout(() => setP1Frozen(false), 2000);
        } else {
          setP2Frozen(true);
          setP2Q((prev) => ({ ...prev, scrambled: true }));
          setTimeout(() => setP2Frozen(false), 2000);
        }
      }

      setPressure((prev) => {
        const delta = attacker === 'p1' ? power : -power;
        const next = Math.max(0, Math.min(MAX_PRESSURE, prev + delta));
        if (next >= MAX_PRESSURE) triggerMatchOver('p1');
        if (next <= 0) triggerMatchOver('p2');
        return next;
      });
    },
    [p1ShieldReady, p1Trait, p2ShieldReady, p2Trait, sfxEnabled, triggerMatchOver]
  );

  // Bot AI Loop
  useEffect(() => {
    if (mode !== 'bot' || podiumWinner) return;
    const speedMs =
      config.difficulty === 'easy' ? 3900 : config.difficulty === 'hard' ? 1850 : 2750;
    const acc = config.difficulty === 'easy' ? 0.72 : config.difficulty === 'hard' ? 0.92 : 0.84;

    const timer = setInterval(() => {
      if (finishedRef.current || p2Frozen) return;
      if (Math.random() < acc) {
        setP2Score((s) => s + 110);
        const nextC = p2Combo + 1;
        setP2Combo(nextC);
        let special: 'none' | 'scramble' | 'fog' | 'overdrive' = 'none';
        let power = 10;
        if (p2Trait === 'saboteur' && nextC % 3 === 0) {
          special = 'scramble';
          setStatusBanner('Bot Kẻ Phá Hoại đóng băng & xáo chữ bạn trong 2 giây!');
        } else if (p2Trait === 'illusionist' && nextC % 2 === 0) {
          special = 'fog';
          setStatusBanner('Bot Độc Dược phủ Sương Mù 4 giây — chạm vào mây để xua tan!');
        } else if (p2Trait === 'speedster' && Math.random() < 0.35) {
          special = 'overdrive';
          power = 18;
          setStatusBanner('Bot Tốc Biến tung Overdrive 2x công kích!');
        } else {
          setStatusBanner('Bot AI vừa ghi điểm đẩy thanh áp lực về phía bạn!');
        }
        applyAttack('p2', power, special);
      } else {
        setP2Combo(0);
      }
    }, speedMs);

    return () => clearInterval(timer);
  }, [applyAttack, config.difficulty, mode, p2Combo, p2Frozen, p2Trait, podiumWinner]);

  // Online BroadcastChannel Sync
  useEffect(() => {
    if (mode !== 'online') return;
    const ch = createRoomChannel(roomCode, (msg: RoomMessage) => {
      if (msg.senderId === myIdRef.current) return;
      if (msg.type === 'join' || msg.type === 'ready') {
        setOnlineReady(true);
        setStatusBanner(`Đối thủ đã vào phòng #${roomCode}! Bắt đầu giao tranh!`);
        if (msg.type === 'join') {
          ch.send({ type: 'ready', roomCode, senderId: myIdRef.current, senderName: 'Host' });
        }
      } else if (msg.type === 'attack') {
        const power = Number(msg.payload?.power ?? 10);
        const special = (msg.payload?.special as 'none' | 'scramble' | 'fog' | 'overdrive') ?? 'none';
        setP2Score((s) => s + 120);
        applyAttack('p2', power, special);
      } else if (msg.type === 'gameover') {
        triggerMatchOver('p1');
      }
    });
    channelRef.current = ch;
    ch.send({ type: 'join', roomCode, senderId: myIdRef.current, senderName: 'Player' });
    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, [applyAttack, mode, roomCode, triggerMatchOver]);

  const handleP1Answer = useCallback(
    (opt: VocabWord) => {
      if (finishedRef.current || p1Frozen) return;
      const isRight = opt.id === p1Q.target.id;
      const elapsedSec = (Date.now() - p1Q.shownAt) / 1000;
      onRecordAnswer(p1Q.target, isRight);
      setTotalCount((t) => t + 1);

      if (isRight) {
        playSfx('correct', sfxEnabled);
        speakWord(p1Q.target.english, ttsConfig);
        setCorrectCount((c) => c + 1);
        const nextC = p1Combo + 1;
        setP1Combo(nextC);

        let power = 10;
        let special: 'none' | 'scramble' | 'fog' | 'overdrive' = 'none';

        if (p1Trait === 'speedster' && elapsedSec <= 2.5) {
          power = 20;
          special = 'overdrive';
          playSfx('laser', sfxEnabled);
          setStatusBanner(`OVERDRIVE (${elapsedSec.toFixed(1)}s)! Đẩy gấp đôi công kích 2x!`);
        } else if (p1Trait === 'saboteur' && nextC % 3 === 0) {
          power = 14;
          special = 'scramble';
          setStatusBanner('COMBO 3x KẺ PHÁ HOẠI! Đóng băng & xáo chữ đối thủ!');
        } else if (p1Trait === 'illusionist' && nextC % 2 === 0) {
          power = 12;
          special = 'fog';
          setStatusBanner('SƯƠNG MÙ ĐỘC DƯỢC! Phủ mây che bảng đối thủ 4 giây!');
        } else {
          setStatusBanner('Chính xác! Đẩy thanh áp lực mạnh sang phe đối thủ!');
        }

        setP1Score((s) => s + (special === 'overdrive' ? 220 : 120));
        if (mode === 'online') {
          channelRef.current?.send({
            type: 'attack',
            roomCode,
            senderId: myIdRef.current,
            senderName: 'Player',
            payload: { power, special },
          });
        }
        applyAttack('p1', power, special);
      } else {
        playSfx('wrong', sfxEnabled);
        setP1Combo(0);
        setWrongWords((prev) => [...prev, p1Q.target]);
        setPressure((prev) => {
          const next = Math.max(0, prev - 7);
          if (next <= 0) triggerMatchOver('p2');
          return next;
        });
      }
      setP1Q(buildQ(false));
    },
    [applyAttack, buildQ, mode, onRecordAnswer, p1Combo, p1Frozen, p1Q, p1Trait, roomCode, sfxEnabled, triggerMatchOver, ttsConfig]
  );

  const handleP2Answer = useCallback(
    (opt: VocabWord) => {
      if (finishedRef.current || mode !== 'local2p' || p2Frozen) return;
      const isRight = opt.id === p2Q.target.id;
      const elapsedSec = (Date.now() - p2Q.shownAt) / 1000;
      if (isRight) {
        playSfx('correct', sfxEnabled);
        const nextC = p2Combo + 1;
        setP2Combo(nextC);
        let power = 10;
        let special: 'none' | 'scramble' | 'fog' | 'overdrive' = 'none';
        if (p2Trait === 'speedster' && elapsedSec <= 2.5) {
          power = 20;
          special = 'overdrive';
        } else if (p2Trait === 'saboteur' && nextC % 3 === 0) {
          power = 14;
          special = 'scramble';
        } else if (p2Trait === 'illusionist' && nextC % 2 === 0) {
          power = 12;
          special = 'fog';
        }
        setP2Score((s) => s + 120);
        applyAttack('p2', power, special);
      } else {
        playSfx('wrong', sfxEnabled);
        setP2Combo(0);
      }
      setP2Q(buildQ(false));
    },
    [applyAttack, buildQ, mode, p2Combo, p2Frozen, p2Q, p2Trait, sfxEnabled]
  );

  // Keyboard bindings for 2P Split Screen (P1: 1-4, P2: 7-0)
  useEffect(() => {
    if (mode !== 'local2p' || podiumWinner) return;
    const onKey = (e: KeyboardEvent) => {
      const p1Map: Record<string, number> = { '1': 0, '2': 1, '3': 2, '4': 3 };
      const p2Map: Record<string, number> = { '7': 0, '8': 1, '9': 2, '0': 3 };
      if (e.key in p1Map && p1Q.options[p1Map[e.key]]) handleP1Answer(p1Q.options[p1Map[e.key]]);
      else if (e.key in p2Map && p2Q.options[p2Map[e.key]]) handleP2Answer(p2Q.options[p2Map[e.key]]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleP1Answer, handleP2Answer, mode, p1Q.options, p2Q.options, podiumWinner]);

  // Dramatic Victory / Defeat Podium Screen
  if (podiumWinner) {
    const isWin = podiumWinner === 'p1';
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`max-w-2xl mx-auto rounded-[2rem] p-8 text-center text-white border-b-[6px] shadow-2xl space-y-6 ${
          isWin
            ? 'bg-gradient-to-br from-emerald-500 via-teal-600 to-sky-700 border-emerald-900'
            : 'bg-gradient-to-br from-rose-600 via-red-700 to-slate-900 border-rose-950'
        }`}
      >
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/20 text-xs font-black uppercase tracking-widest">
          <Trophy className="w-4 h-4 text-amber-300" />
          {isWin ? 'VICTORY PODIUM' : 'DEFEAT — TÁI ĐẤU NGAY'}
        </div>

        <h2 className="text-4xl font-black font-display">
          {isWin ? 'CHIẾN THẮNG ÁP ĐẢO!' : 'ĐỐI THỦ ĐÃ CHIẾN THẮNG!'}
        </h2>

        {/* Animated Podium Pillars */}
        <div className="flex items-end justify-center gap-6 pt-4">
          <div className="flex flex-col items-center">
            <HeroSvg skinId={equippedSkinId} size={96} state={isWin ? 'jump' : 'hurt'} />
            <div
              className={`w-28 rounded-t-2xl font-black flex flex-col items-center justify-center border-t-4 border-white/40 ${
                isWin ? 'h-28 bg-amber-400 text-slate-950' : 'h-16 bg-slate-800/70 text-white'
              }`}
            >
              <span className="text-2xl">{isWin ? '#1' : '#2'}</span>
              <span className="text-xs">Bạn: {p1Score}</span>
            </div>
          </div>

          <div className="flex flex-col items-center">
            <HeroSvg skinId="skin-cyber-ninja" size={96} state={!isWin ? 'jump' : 'hurt'} />
            <div
              className={`w-28 rounded-t-2xl font-black flex flex-col items-center justify-center border-t-4 border-white/40 ${
                !isWin ? 'h-28 bg-amber-400 text-slate-950' : 'h-16 bg-slate-800/70 text-white'
              }`}
            >
              <span className="text-2xl">{!isWin ? '#1' : '#2'}</span>
              <span className="text-xs">Đối thủ: {p2Score}</span>
            </div>
          </div>
        </div>

        <button
          onClick={() =>
            onFinish({
              gameId: 'arena-1v1',
              score: p1Score + (isWin ? 500 : 100),
              accuracy: Math.round((correctCount / Math.max(1, totalCount)) * 100),
              durationMs: Date.now() - startRef.current,
              totalQuestions: Math.max(1, totalCount),
              correctCount,
              wrongWords,
              extraNote: isWin
                ? `Thắng Đấu Trường 1v1 (${p1Score} vs ${p2Score}) với hệ phái ${
                    TRAITS.find((t) => t.id === p1Trait)?.viName
                  }!`
                : `Thua sát nút (${p1Score} vs ${p2Score}) — thử đổi Hệ Phái để phản công!`,
            })
          }
          className="btn-tactile-amber px-8 py-4 text-base"
        >
          <Sparkles className="w-5 h-5" /> Nhận thưởng & Xem tổng kết
        </button>
      </motion.div>
    );
  }

  // Pre-Match Strategic Trait Selection & Mode Lobby
  if (!mode) {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="text-center space-y-1">
          <h2 className="text-3xl font-black font-display">Đấu Trường 1v1 Chiến Thuật</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Bước 1: Chọn Hệ Phái kỹ năng đặc biệt • Bước 2: Chọn chế độ đấu!
          </p>
        </div>

        {/* 4 Selectable Character Traits */}
        <div className="arcade-card p-5 space-y-3">
          <div className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            1. Chọn Hệ Phái Chiến Đấu (Character Trait)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {TRAITS.map((t) => {
              const selected = p1Trait === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    playSfx('pop', sfxEnabled);
                    setP1Trait(t.id);
                  }}
                  className={`p-4 rounded-2xl border-2 border-b-4 text-left transition-all flex flex-col gap-2 active:translate-y-0.5 ${
                    selected
                      ? `${t.border} bg-gradient-to-br ${t.color} text-white shadow-lg scale-[1.02]`
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        selected ? 'bg-white/20' : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {t.icon}
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-wider opacity-85">
                      {t.name}
                    </span>
                  </div>
                  <div className="font-black text-base">{t.viName}</div>
                  <p className={`text-xs leading-relaxed ${selected ? 'text-white/90' : 'text-slate-500 dark:text-slate-400'}`}>
                    {t.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3 Modes */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="arcade-card p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-orange-500/15 text-orange-500 flex items-center justify-center">
                <Bot className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black">Đấu với Bot AI Chiến Thuật</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bot AI tự chọn hệ phái ngẫu nhiên và giao tranh áp lực theo độ khó đã chọn!
              </p>
            </div>
            <button
              onClick={() => {
                playSfx('start', sfxEnabled);
                const otherTraits = TRAITS.filter((t) => t.id !== p1Trait);
                setP2Trait(otherTraits[Math.floor(Math.random() * otherTraits.length)].id);
                startRef.current = Date.now();
                setMode('bot');
              }}
              className="btn-tactile-rose w-full"
            >
              Đấu Bot ngay
            </button>
          </div>

          <div className="arcade-card p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-sky-500/15 text-sky-500 flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black">Chia đôi màn hình 2P</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                P1 dùng phím <strong>1-4</strong> (chạm), P2 dùng phím <strong>7-0</strong> (chạm).
              </p>
            </div>
            <button
              onClick={() => {
                playSfx('start', sfxEnabled);
                setP2Trait('illusionist');
                startRef.current = Date.now();
                setMode('local2p');
              }}
              className="btn-tactile-sky w-full"
            >
              Mở chia đôi 2P
            </button>
          </div>

          <div className="arcade-card p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                <Wifi className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black">Phòng Online Mã 4 Số</h3>
              <input
                value={joinInput}
                onChange={(e) => setJoinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder={`Nhập mã 4 số (hoặc tạo #${roomCode})`}
                className="w-full min-h-[44px] px-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono font-black text-center"
              />
            </div>
            <button
              onClick={() => {
                playSfx('start', sfxEnabled);
                if (joinInput.length === 4) setRoomCode(joinInput);
                startRef.current = Date.now();
                setMode('online');
              }}
              className="btn-tactile-emerald w-full"
            >
              {joinInput.length === 4 ? `Vào phòng #${joinInput}` : `Tạo phòng #${roomCode}`}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const p1TraitObj = TRAITS.find((t) => t.id === p1Trait)!;
  const p2TraitObj = TRAITS.find((t) => t.id === p2Trait)!;

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      {mode === 'online' && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-500/15 border-2 border-emerald-500/40 px-4 py-2.5 rounded-2xl">
          <div className="text-xs sm:text-sm font-extrabold text-emerald-700 dark:text-emerald-300">
            Phòng Online: <span className="font-mono text-base font-black">#{roomCode}</span>{' '}
            {onlineReady ? '• Đã kết nối đối thủ' : '• Đang chờ đối thủ nhập mã'}
          </div>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(roomCode);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
            className="btn-tactile-emerald text-xs min-h-[38px] px-3 py-1"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Đã copy' : 'Copy mã'}
          </button>
        </div>
      )}

      {/* Animated Tug-of-War Pressure Bar + Flying Projectiles */}
      <div className="arcade-card p-4 space-y-2.5 relative overflow-hidden">
        <div className="flex items-center justify-between text-xs font-black">
          <span className="text-sky-600 dark:text-sky-400 flex items-center gap-1.5">
            Bạn ({p1TraitObj.viName}) • {p1Score}đ
            {p1Trait === 'guardian' && p1ShieldReady && (
              <span className="px-2 py-0.5 rounded-full bg-sky-500 text-white text-[10px]">KHIÊN SẴN SÀNG</span>
            )}
          </span>
          <span className="text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
            {p2Trait === 'guardian' && p2ShieldReady && (
              <span className="px-2 py-0.5 rounded-full bg-sky-500 text-white text-[10px]">KHIÊN</span>
            )}
            {mode === 'local2p' ? 'P2' : 'Đối thủ'} ({p2TraitObj.viName}) • {p2Score}đ
          </span>
        </div>

        {/* Tug-of-war Track */}
        <div className="relative h-6 rounded-full bg-rose-500 overflow-hidden border-2 border-slate-900 shadow-inner">
          <motion.div
            animate={{ width: `${pressure}%` }}
            transition={{ type: 'spring', stiffness: 180, damping: 20 }}
            className="h-full bg-gradient-to-r from-sky-400 via-blue-500 to-cyan-400 relative"
          >
            <div className="absolute right-0 top-0 bottom-0 w-2 bg-white shadow-[0_0_12px_#fff]" />
          </motion.div>

          {/* Flying Projectile Indicators */}
          <AnimatePresence>
            {projectiles.map((proj) => (
              <motion.div
                key={proj.id}
                initial={{ left: proj.dir === 'p1-to-p2' ? '8%' : '92%', opacity: 1 }}
                animate={{ left: proj.dir === 'p1-to-p2' ? '92%' : '8%', opacity: 0.9 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20"
              >
                <span
                  className={`block w-4 h-4 rounded-full border-2 border-white shadow-lg ${
                    proj.kind === 'overdrive'
                      ? 'bg-amber-400 scale-125'
                      : proj.kind === 'fog'
                      ? 'bg-purple-500'
                      : proj.kind === 'reflect'
                      ? 'bg-cyan-300'
                      : 'bg-rose-500'
                  }`}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <div className="text-center text-xs font-extrabold text-amber-600 dark:text-amber-300 flex items-center justify-center gap-1.5">
          <Swords className="w-3.5 h-3.5 shrink-0" />
          {statusBanner}
        </div>
      </div>

      {/* Battle Boards */}
      <div className={`grid grid-cols-1 ${mode === 'local2p' ? 'md:grid-cols-2' : 'md:grid-cols-12'} gap-4`}>
        {/* PLAYER 1 BOARD */}
        <div
          className={`${
            mode === 'local2p' ? '' : 'md:col-span-8'
          } arcade-card p-5 space-y-4 relative overflow-hidden border-sky-500/60`}
        >
          {/* Illusionist Fog Overlay (Tap to Wipe!) */}
          <AnimatePresence>
            {p1FogSec > 0 && (
              <motion.button
                type="button"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => {
                  playSfx('fog', sfxEnabled);
                  setP1FogSec((s) => Math.max(0, s - 2));
                }}
                className="absolute inset-0 z-30 bg-purple-950/90 backdrop-blur-md flex flex-col items-center justify-center text-white p-6 text-center gap-2 cursor-pointer"
              >
                <CloudFog className="w-14 h-14 text-purple-300 animate-pulse" />
                <div className="text-xl font-black">SƯƠNG MÙ ĐỘC DƯỢC ({p1FogSec}s)!</div>
                <div className="text-xs font-bold text-purple-200 px-4 py-2 rounded-xl bg-white/15">
                  Chạm liên tục vào đây để xua tan màn sương!
                </div>
              </motion.button>
            )}
          </AnimatePresence>

          {/* Saboteur Freeze Overlay */}
          {p1Frozen && (
            <div className="absolute inset-0 z-20 bg-cyan-950/60 backdrop-blur-[2px] flex items-center justify-center text-cyan-200 font-black text-lg gap-2">
              <Snowflake className="w-7 h-7 animate-spin" /> ĐÓNG BĂNG 2s!
            </div>
          )}

          <div className="p-5 rounded-2xl bg-slate-100 dark:bg-slate-950 text-center">
            {p1Q.scrambled && (
              <div className="mb-1 text-[11px] font-black text-rose-500 uppercase">
                Bị xáo trộn chữ cái!
              </div>
            )}
            <div className="text-3xl font-black text-slate-900 dark:text-white tracking-wide">
              {p1Q.scrambled ? scrambleWord(p1Q.target.english) : p1Q.target.english}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {p1Q.options.map((opt, idx) => (
              <button
                key={opt.id}
                onClick={() => handleP1Answer(opt)}
                className="btn-tactile-slate justify-start text-left text-sm min-h-[54px] px-3.5"
              >
                <span className="w-7 h-7 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400 text-xs font-black flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <span className="truncate">{opt.vietnamese}</span>
              </button>
            ))}
          </div>
        </div>

        {/* PLAYER 2 / OPPONENT BOARD */}
        {mode === 'local2p' ? (
          <div className="arcade-card p-5 space-y-4 relative overflow-hidden border-rose-500/60">
            {p2FogSec > 0 && (
              <button
                type="button"
                onClick={() => setP2FogSec((s) => Math.max(0, s - 2))}
                className="absolute inset-0 z-30 bg-purple-950/90 backdrop-blur-md flex flex-col items-center justify-center text-white p-6 text-center gap-2"
              >
                <CloudFog className="w-14 h-14 text-purple-300 animate-pulse" />
                <div className="text-lg font-black">SƯƠNG MÙ ({p2FogSec}s) — CHẠM XUA TAN!</div>
              </button>
            )}
            {p2Frozen && (
              <div className="absolute inset-0 z-20 bg-cyan-950/60 flex items-center justify-center text-cyan-200 font-black gap-2">
                <Snowflake className="w-6 h-6 animate-spin" /> ĐÓNG BĂNG!
              </div>
            )}
            <div className="p-5 rounded-2xl bg-slate-100 dark:bg-slate-950 text-center">
              <div className="text-3xl font-black text-slate-900 dark:text-white">
                {p2Q.scrambled ? scrambleWord(p2Q.target.english) : p2Q.target.english}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {p2Q.options.map((opt, idx) => (
                <button
                  key={opt.id}
                  onClick={() => handleP2Answer(opt)}
                  className="btn-tactile-slate justify-start text-left text-sm min-h-[54px] px-3.5"
                >
                  <span className="w-7 h-7 rounded-lg bg-rose-500/15 text-rose-600 text-xs font-black flex items-center justify-center shrink-0">
                    {['7', '8', '9', '0'][idx]}
                  </span>
                  <span className="truncate">{opt.vietnamese}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="md:col-span-4 arcade-card p-5 flex flex-col items-center justify-center text-center gap-3 border-rose-500/40">
            <HeroSvg
              skinId="skin-cyber-ninja"
              size={112}
              state={p2Frozen ? 'hurt' : 'idle'}
            />
            <div>
              <div className="font-black text-base">
                {mode === 'bot' ? 'AI Chiến Thuật' : 'Đối thủ Online'}
              </div>
              <div className="text-xs font-extrabold text-rose-500">
                Hệ phái: {p2TraitObj.viName}
              </div>
              {p2FogSec > 0 && (
                <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-500 text-[11px] font-black">
                  Đang dính Sương Mù ({p2FogSec}s)
                </span>
              )}
              {p2Frozen && (
                <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-500 text-[11px] font-black">
                  Đang bị Đóng Băng!
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
