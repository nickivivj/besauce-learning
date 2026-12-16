import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Trophy,
  Clock,
  Target,
  Sparkles,
  KeyRound,
  Coins,
  Star,
  Volume2,
  RotateCcw,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import { GameSessionResult } from '../types';
import { useVocabStore } from '../store/useVocabStore';
import { speakWord } from '../utils/tts';
import { formatDurationMs } from '../games/types';
import { GACHA_CATALOG, GAMES_CATALOG } from '../data/sampleData';

interface GameSummaryScreenProps {
  result: GameSessionResult;
  onReplay: () => void;
  onExit: () => void;
}

export const GameSummaryScreen: React.FC<GameSummaryScreenProps> = ({
  result,
  onReplay,
  onExit,
}) => {
  const starWords = useVocabStore((s) => s.starWords);
  const toggleStarWord = useVocabStore((s) => s.toggleStarWord);
  const allWords = useVocabStore((s) => s.words);
  const ttsConfig = useVocabStore((s) => s.ttsConfig);
  const [starredAllDone, setStarredAllDone] = useState(false);

  const gameMeta = GAMES_CATALOG.find((g) => g.id === result.gameId);
  const unlockedSkin = result.bossDefeatedId
    ? GACHA_CATALOG.find((i) => i.id === result.bossDefeatedId)
    : null;

  // Deduplicate wrong words
  const uniqueWrongWords = Array.from(
    new Map(result.wrongWords.map((w) => [w.id, w])).values()
  );

  useEffect(() => {
    if (result.accuracy >= 60) {
      confetti({
        particleCount: result.accuracy === 100 ? 130 : 70,
        spread: 75,
        origin: { y: 0.6 },
      });
    }
  }, [result.accuracy]);

  const handleStarAllMissed = () => {
    starWords(uniqueWrongWords.map((w) => w.id));
    setStarredAllDone(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-3xl mx-auto space-y-6 py-4"
    >
      {/* Hero Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xl">
        <div className={`px-6 py-8 bg-gradient-to-r ${gameMeta?.gradient ?? 'from-emerald-500 to-teal-600'} text-white text-center relative`}>
          {result.personalBest && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-extrabold uppercase tracking-wider mb-3 shadow">
              🏆 Kỷ lục cá nhân mới!
            </span>
          )}
          <div className="text-5xl mb-2">{result.accuracy >= 80 ? '🎉' : result.accuracy >= 50 ? '👏' : '💪'}</div>
          <h2 className="text-3xl font-extrabold font-display">
            Hoàn thành {gameMeta?.title}!
          </h2>
          <p className="text-sm text-white/85 mt-1">
            {result.extraNote ||
              (result.accuracy === 100
                ? 'Tuyệt đỉnh! Không sai một từ nào — thưởng nóng +1 Chìa khóa Vàng!'
                : 'Dữ liệu SRS của từng từ đã được tự động cập nhật.')}
          </p>
        </div>

        {/* Metrics Grid */}
        <div className="p-6 grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 text-center">
            <Trophy className="w-5 h-5 text-amber-500 mx-auto mb-1" />
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {result.score.toLocaleString()}
            </div>
            <div className="text-xs font-semibold text-slate-500">Điểm số</div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 text-center">
            <Target className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {result.accuracy}%
            </div>
            <div className="text-xs font-semibold text-slate-500">
              Độ chính xác ({result.correctCount}/{result.totalQuestions})
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 text-center">
            <Clock className="w-5 h-5 text-sky-500 mx-auto mb-1" />
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {formatDurationMs(result.durationMs)}
            </div>
            <div className="text-xs font-semibold text-slate-500">Thời gian</div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 text-center">
            <Sparkles className="w-5 h-5 text-violet-500 mx-auto mb-1" />
            <div className="text-2xl font-extrabold text-violet-600 dark:text-violet-400">
              +{result.xpEarned}
            </div>
            <div className="text-xs font-semibold text-slate-500">XP nhận được</div>
          </div>
        </div>

        {/* Rewards strip */}
        <div className="px-6 pb-6 flex flex-wrap items-center justify-center gap-3">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300 text-sm font-bold">
            <Coins className="w-4 h-4" /> +{result.coinsEarned} Xu
          </div>
          {result.keysEarned > 0 && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-yellow-500/15 text-yellow-700 dark:text-yellow-300 text-sm font-bold">
              <KeyRound className="w-4 h-4" /> +{result.keysEarned} Chìa khóa Vàng (Thưởng 100%)
            </div>
          )}
          {unlockedSkin && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-fuchsia-500/15 to-amber-500/15 border border-amber-400/40 text-amber-700 dark:text-amber-300 text-sm font-bold">
              <span className="text-xl">{unlockedSkin.emoji}</span>
              Mở khóa Skin Boss: {unlockedSkin.viName}!
            </div>
          )}
        </div>
      </div>

      {/* Review Mistakes List */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Xem lại từ làm sai ({uniqueWrongWords.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Những từ này đã được tự động chuyển về trạng thái "Đang nhớ" để bạn ôn lại.
            </p>
          </div>
          {uniqueWrongWords.length > 0 && (
            <button
              onClick={handleStarAllMissed}
              disabled={starredAllDone}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-500 text-slate-950 disabled:bg-emerald-500 disabled:text-white shadow transition-all"
            >
              {starredAllDone ? (
                <>
                  <CheckCircle2 className="w-4 h-4" /> Đã gắn sao tất cả!
                </>
              ) : (
                <>
                  <Star className="w-4 h-4 fill-current" /> Gắn sao tất cả từ sai (★)
                </>
              )}
            </button>
          )}
        </div>

        {uniqueWrongWords.length === 0 ? (
          <div className="p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-center text-emerald-700 dark:text-emerald-300 font-semibold text-sm">
            🌟 Xuất sắc! Bạn không mắc lỗi sai nào trong lượt chơi này.
          </div>
        ) : (
          <div className="space-y-2.5">
            {uniqueWrongWords.map((w) => {
              const liveWord = allWords.find((item) => item.id === w.id) ?? w;
              return (
                <div
                  key={w.id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200/80 dark:border-rose-900/50"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-slate-900 dark:text-white">
                        {w.english}
                      </span>
                      {w.partOfSpeech && (
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-800 text-slate-500">
                          {w.partOfSpeech}
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-medium text-rose-700 dark:text-rose-300">
                      {w.vietnamese}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => speakWord(w.english, ttsConfig)}
                      className="p-2 rounded-xl bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-400 hover:bg-sky-500 hover:text-white transition-colors"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => toggleStarWord(w.id)}
                      className={`p-2 rounded-xl transition-colors ${
                        liveWord.isStarred
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-white dark:bg-slate-800 text-slate-400 hover:text-amber-500'
                      }`}
                    >
                      <Star className={`w-4 h-4 ${liveWord.isStarred ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-center gap-3">
        <button
          onClick={onExit}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Về Đấu Trường
        </button>
        <button
          onClick={onReplay}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25 hover:brightness-110 transition-all"
        >
          <RotateCcw className="w-4 h-4" />
          Chơi lại ngay
        </button>
      </div>
    </motion.div>
  );
};
