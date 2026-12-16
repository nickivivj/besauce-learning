import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Star,
  AlertCircle,
  Play,
  CheckSquare,
  Square,
  Filter,
  Sparkles,
  Rocket,
  FolderOpen,
  Timer,
  Gauge,
} from 'lucide-react';
import {
  GameDifficulty,
  GameDurationSec,
  GameId,
  GameLaunchConfig,
  GameMeta,
  StudyScopeFilter,
  VocabWord,
  getWordStatus,
} from '../types';
import { useVocabStore } from '../store/useVocabStore';
import { playSfx, unlockAudioContext } from '../utils/sfx';
import { unlockSpeechSynthesis } from '../utils/tts';

interface StudyScopeModalProps {
  game: GameMeta | null;
  initialSetIds?: string[];
  onClose: () => void;
  onStart: (game: GameMeta, selectedWords: VocabWord[], config: GameLaunchConfig) => void;
}

const VIRTUAL_STARRED_ID = '__VIRTUAL_STARRED__';

const TIMED_GAMES: Set<GameId> = new Set([
  'match',
  'multiple-choice',
  'tinder',
  'word-rain',
  'zombie-defense',
  'endless-runner',
  'arena-1v1',
]);

export const StudyScopeModal: React.FC<StudyScopeModalProps> = ({
  game,
  initialSetIds,
  onClose,
  onStart,
}) => {
  const folders = useVocabStore((s) => s.folders);
  const sets = useVocabStore((s) => s.sets);
  const words = useVocabStore((s) => s.words);
  const boosterCharges = useVocabStore((s) => s.boosterCharges);
  const activeBoosterGamesLeft = useVocabStore((s) => s.activeBoosterGamesLeft);
  const activateBooster = useVocabStore((s) => s.activateBooster);
  const sfxEnabled = useVocabStore((s) => s.sfxEnabled);

  const [selectedSetIds, setSelectedSetIds] = useState<string[]>([]);
  const [scopeFilter, setScopeFilter] = useState<StudyScopeFilter>('all');
  const [durationSec, setDurationSec] = useState<GameDurationSec>(60);
  const [difficulty, setDifficulty] = useState<GameDifficulty>('medium');

  useEffect(() => {
    if (!game) return;
    if (initialSetIds && initialSetIds.length > 0) {
      setSelectedSetIds(initialSetIds);
    } else {
      setSelectedSetIds(sets.map((s) => s.id));
    }
    setScopeFilter('all');
    // Sensible default duration per game
    setDurationSec(game.id === 'word-rain' || game.id === 'zombie-defense' ? 180 : 60);
    setDifficulty('medium');
  }, [game, initialSetIds, sets]);

  const starredWords = useMemo(() => words.filter((w) => w.isStarred), [words]);

  const toggleSet = (id: string) => {
    playSfx('pop', sfxEnabled);
    setSelectedSetIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const mergedWords = useMemo(() => {
    const idMap = new Map<string, VocabWord>();
    const includeVirtualStarred = selectedSetIds.includes(VIRTUAL_STARRED_ID);

    words.forEach((w) => {
      const inSelectedSet = selectedSetIds.includes(w.setId);
      const inVirtualStarred = includeVirtualStarred && w.isStarred;
      if (!inSelectedSet && !inVirtualStarred) return;

      if (scopeFilter === 'starred' && !w.isStarred) return;
      if (scopeFilter === 'unmastered' && getWordStatus(w) === 'mastered') return;

      idMap.set(w.id, w);
    });

    return Array.from(idMap.values());
  }, [words, selectedSetIds, scopeFilter]);

  const isEnoughWords = game ? mergedWords.length >= game.minWords : false;
  const showTimerConfig = game ? TIMED_GAMES.has(game.id) : false;

  const handleLaunch = () => {
    if (!game || !isEnoughWords) return;
    unlockAudioContext();
    unlockSpeechSynthesis();
    playSfx('start', sfxEnabled);
    onStart(game, mergedWords, { durationSec, difficulty });
  };

  return (
    <AnimatePresence>
      {game && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 14 }}
            className="w-full max-w-2xl max-h-[92dvh] flex flex-col bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border-2 border-slate-200 dark:border-slate-700 border-b-[6px] border-b-slate-300 dark:border-b-slate-950 overflow-hidden"
          >
            {/* Top Banner */}
            <div className={`px-6 py-5 bg-gradient-to-r ${game.gradient} text-white flex items-center justify-between`}>
              <div className="flex items-center gap-3.5">
                <span className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center text-2xl shadow-inner">
                  {game.icon}
                </span>
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-white/85">
                    Thiết Lập Phạm Vi & Thời Lượng Chơi
                  </div>
                  <h2 className="text-xl font-black font-display">
                    {game.title} — {game.viTitle}
                  </h2>
                </div>
              </div>
              <button
                onClick={onClose}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl bg-white/15 hover:bg-white/25 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
              {/* Game Duration & Difficulty Selector (for Timed / Arcade games) */}
              {showTimerConfig && (
                <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-50 to-indigo-50 dark:from-slate-800/80 dark:to-indigo-950/40 border-2 border-sky-200/80 dark:border-indigo-800/60 space-y-3.5">
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-sky-700 dark:text-sky-300 mb-2 flex items-center gap-1.5">
                      <Timer className="w-4 h-4" /> Thời lượng trận đấu
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          [60, '1 Phút'],
                          [180, '3 Phút'],
                          [300, '5 Phút'],
                          [0, 'Vô Tận'],
                        ] as const
                      ).map(([sec, label]) => (
                        <button
                          type="button"
                          key={sec}
                          onClick={() => {
                            playSfx('pop', sfxEnabled);
                            setDurationSec(sec);
                          }}
                          className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-extrabold border-2 border-b-4 transition-all active:translate-y-0.5 ${
                            durationSec === sec
                              ? 'bg-sky-500 text-white border-sky-600 border-b-sky-800 shadow-md'
                              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 border-b-slate-300 dark:border-b-slate-950'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 mb-2 flex items-center gap-1.5">
                      <Gauge className="w-4 h-4" /> Độ khó (Tốc độ & Áp lực)
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          ['easy', 'Dễ', 'bg-emerald-500 border-emerald-600 border-b-emerald-800'],
                          ['medium', 'Trung Bình', 'bg-amber-400 text-slate-950 border-amber-500 border-b-amber-700'],
                          ['hard', 'Khó', 'bg-rose-500 border-rose-600 border-b-rose-800'],
                        ] as const
                      ).map(([diff, label, activeCls]) => (
                        <button
                          type="button"
                          key={diff}
                          onClick={() => {
                            playSfx('pop', sfxEnabled);
                            setDifficulty(diff);
                          }}
                          className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-extrabold border-2 border-b-4 transition-all active:translate-y-0.5 ${
                            difficulty === diff
                              ? `${activeCls} text-white shadow-md`
                              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 border-b-slate-300 dark:border-b-slate-950'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Set Selector Header */}
              <div className="flex items-center justify-between">
                <span className="text-sm font-black text-slate-800 dark:text-slate-100">
                  1. Chọn một hoặc nhiều bộ từ vựng
                </span>
                <div className="flex items-center gap-2 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setSelectedSetIds(sets.map((s) => s.id))}
                    className="min-h-[36px] px-3 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25"
                  >
                    Chọn tất cả
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSetIds([])}
                    className="min-h-[36px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                  >
                    Bỏ chọn
                  </button>
                </div>
              </div>

              {/* Virtual Starred Set */}
              <button
                type="button"
                onClick={() => toggleSet(VIRTUAL_STARRED_ID)}
                className={`w-full min-h-[56px] flex items-center justify-between p-3.5 rounded-2xl border-2 border-b-4 text-left transition-all ${
                  selectedSetIds.includes(VIRTUAL_STARRED_ID)
                    ? 'border-amber-400 border-b-amber-600 bg-amber-50 dark:bg-amber-950/35'
                    : 'border-slate-200 dark:border-slate-800 border-b-slate-300 dark:border-b-slate-950 hover:border-amber-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  {selectedSetIds.includes(VIRTUAL_STARRED_ID) ? (
                    <CheckSquare className="w-5 h-5 text-amber-500 shrink-0" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-400 shrink-0" />
                  )}
                  <div>
                    <div className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                      Từ khó hay quên (Starred Words)
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Tự động gộp toàn bộ từ có gắn sao ★ từ mọi bộ từ
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-black bg-amber-400 text-slate-950">
                  {starredWords.length} từ
                </span>
              </button>

              {/* Folders & Sets */}
              <div className="space-y-3">
                {folders.map((folder) => {
                  const folderSets = sets.filter((s) => s.folderId === folder.id);
                  if (folderSets.length === 0) return null;
                  return (
                    <div
                      key={folder.id}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 bg-slate-50/80 dark:bg-slate-950/50"
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                        <FolderOpen className="w-3.5 h-3.5" />
                        <span>
                          {folder.icon} {folder.name}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {folderSets.map((vocabSet) => {
                          const setWordCount = words.filter((w) => w.setId === vocabSet.id).length;
                          const checked = selectedSetIds.includes(vocabSet.id);
                          return (
                            <button
                              type="button"
                              key={vocabSet.id}
                              onClick={() => toggleSet(vocabSet.id)}
                              className={`min-h-[48px] flex items-center justify-between p-3 rounded-xl border-2 text-left transition-all ${
                                checked
                                  ? 'border-emerald-500 bg-emerald-500/10 dark:bg-emerald-500/15'
                                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {checked ? (
                                  <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0" />
                                ) : (
                                  <Square className="w-4 h-4 text-slate-400 shrink-0" />
                                )}
                                <span className="font-bold text-sm truncate text-slate-800 dark:text-slate-100">
                                  {vocabSet.name}
                                </span>
                              </div>
                              <span className="text-xs font-extrabold text-slate-500 ml-2 shrink-0">
                                {setWordCount} từ
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Filter */}
              <div>
                <div className="text-sm font-black text-slate-800 dark:text-slate-100 mb-2.5 flex items-center gap-1.5">
                  <Filter className="w-4 h-4 text-sky-500" />
                  2. Bộ lọc từ vựng trong phạm vi đã chọn
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      ['all', 'Tất cả từ', 'Ôn toàn bộ các từ đã chọn'],
                      ['starred', 'Chỉ từ gắn sao (★)', 'Tập trung từ khó hay quên'],
                      ['unmastered', 'Chưa thuộc (SRS)', 'Chỉ Mới học & Đang nhớ'],
                    ] as const
                  ).map(([key, label, desc]) => (
                    <button
                      type="button"
                      key={key}
                      onClick={() => {
                        playSfx('pop', sfxEnabled);
                        setScopeFilter(key);
                      }}
                      className={`min-h-[52px] p-3 rounded-xl border-2 text-left transition-all ${
                        scopeFilter === key
                          ? 'border-sky-500 bg-sky-500/10'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="font-extrabold text-xs text-slate-900 dark:text-white">{label}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 2x Booster */}
              {(boosterCharges > 0 || activeBoosterGamesLeft > 0) && (
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 border-2 border-emerald-500/30">
                  <div className="flex items-center gap-2.5">
                    <Rocket className="w-5 h-5 text-emerald-500 shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                        {activeBoosterGamesLeft > 0
                          ? `Đang kích hoạt 2x Điểm & XP (còn ${activeBoosterGamesLeft} ván)`
                          : `Bạn có ${boosterCharges} thẻ Nhân đôi điểm (2x)`}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Nhân đôi điểm số, XP và Xu nhận được!
                      </div>
                    </div>
                  </div>
                  {activeBoosterGamesLeft === 0 && boosterCharges > 0 && (
                    <button
                      type="button"
                      onClick={() => activateBooster()}
                      className="btn-tactile-emerald text-xs min-h-[40px] px-3.5 py-1.5"
                    >
                      Dùng ngay
                    </button>
                  )}
                </div>
              )}

              {/* Min words validation */}
              {!isEnoughWords && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <strong>Chưa đủ số từ tối thiểu!</strong> Trò chơi <strong>{game.title}</strong> cần ít nhất{' '}
                    <strong>{game.minWords} từ</strong> (hiện có <strong>{mergedWords.length} từ</strong>).
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-500" />
                <span className="text-sm text-slate-600 dark:text-slate-300">
                  Tổng từ đã gộp:{' '}
                  <strong className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                    {mergedWords.length}
                  </strong>{' '}
                  <span className="text-xs text-slate-400">(tối thiểu {game.minWords})</span>
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <button onClick={onClose} className="btn-tactile-slate text-sm">
                  Đóng
                </button>
                <button
                  disabled={!isEnoughWords}
                  onClick={handleLaunch}
                  className="btn-tactile-emerald text-sm px-6"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Bắt đầu chơi
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
