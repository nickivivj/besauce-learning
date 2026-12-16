import React, { useCallback, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, KeyRound, Rocket, Sparkles, Trophy, Play } from 'lucide-react';
import { GAMES_CATALOG } from '../data/sampleData';
import { GameGroup, GameLaunchConfig, GameMeta, GameSessionResult, VocabWord } from '../types';
import { useVocabStore } from '../store/useVocabStore';
import { StudyScopeModal } from './StudyScopeModal';
import { GameSummaryScreen } from './GameSummaryScreen';
import { DEFAULT_GAME_CONFIG, formatDurationMs, RawGameCompletion } from '../games/types';
import { playSfx } from '../utils/sfx';

// All 11 mini-games
import { FlashcardGame } from '../games/FlashcardGame';
import { MatchGame } from '../games/MatchGame';
import { MultipleChoiceGame } from '../games/MultipleChoiceGame';
import { TinderSwipeGame } from '../games/TinderSwipeGame';
import { SpellingGame } from '../games/SpellingGame';
import { CrosswordGame } from '../games/CrosswordGame';
import { WordRainGame } from '../games/WordRainGame';
import { ZombieDefenseGame } from '../games/ZombieDefenseGame';
import { BossBattleGame } from '../games/BossBattleGame';
import { EndlessRunnerGame } from '../games/EndlessRunnerGame';
import { Arena1v1Game } from '../games/Arena1v1Game';

interface GameArenaHubProps {
  preselectedSetIds?: string[];
  onClearPreselectedSets?: () => void;
}

const GROUP_LABELS: Record<GameGroup, { title: string; subtitle: string; accent: string }> = {
  classic: {
    title: 'Nhóm 1: Cổ điển & Ôn nhanh',
    subtitle: 'Lật thẻ 3D, Nối từ siêu tốc, Trắc nghiệm đếm ngược và Quẹt thẻ phản xạ',
    accent: 'from-sky-500 to-emerald-500',
  },
  spelling: {
    title: 'Nhóm 2: Chính tả & Luyện nghe',
    subtitle: 'Âm thanh chuẩn US/UK tối ưu Safari/Mobile & Ô chữ đan xen tự sinh',
    accent: 'from-amber-500 to-cyan-500',
  },
  arcade: {
    title: 'Nhóm 3: Hành động, Arcade & RPG (Custom SVG Art)',
    subtitle: 'Thiên thạch 5 làn chống đè chữ, Thủ thành Zombie, Đánh Trùm SVG & Chạy Parallax',
    accent: 'from-indigo-500 to-rose-500',
  },
  multiplayer: {
    title: 'Nhóm 4: Đấu trường Đối kháng 1v1 Chiến thuật',
    subtitle: 'Chọn 1 trong 4 Hệ Phái (Phá Hoại, Khiên, Tốc Biến, Sương Mù) — Bot AI / 2P / Online',
    accent: 'from-orange-500 to-red-600',
  },
};

export const GameArenaHub: React.FC<GameArenaHubProps> = ({
  preselectedSetIds,
  onClearPreselectedSets,
}) => {
  const {
    recordAnswer,
    completeGameSession,
    globalCombo,
    activeBoosterGamesLeft,
    personalBests,
    sfxEnabled,
  } = useVocabStore();

  const [pendingGame, setPendingGame] = useState<GameMeta | null>(null);
  const [activeGame, setActiveGame] = useState<GameMeta | null>(null);
  const [selectedWords, setSelectedWords] = useState<VocabWord[]>([]);
  const [launchConfig, setLaunchConfig] = useState<GameLaunchConfig>(DEFAULT_GAME_CONFIG);
  const [sessionKey, setSessionKey] = useState(0);
  const [summaryResult, setSummaryResult] = useState<GameSessionResult | null>(null);

  const handleStartGame = (game: GameMeta, words: VocabWord[], config: GameLaunchConfig) => {
    setPendingGame(null);
    onClearPreselectedSets?.();
    setSelectedWords(words);
    setLaunchConfig(config);
    setSummaryResult(null);
    setActiveGame(game);
    setSessionKey((k) => k + 1);
  };

  const handleRecordAnswer = useCallback(
    (word: VocabWord, isCorrect: boolean) => {
      recordAnswer(word.id, isCorrect);
    },
    [recordAnswer]
  );

  const handleFinish = useCallback(
    (raw: RawGameCompletion) => {
      const fullResult = completeGameSession(raw);
      setSummaryResult(fullResult);
    },
    [completeGameSession]
  );

  const handleReplay = () => {
    playSfx('start', sfxEnabled);
    setSummaryResult(null);
    setSessionKey((k) => k + 1);
  };

  const handleExitGame = () => {
    playSfx('pop', sfxEnabled);
    setActiveGame(null);
    setSummaryResult(null);
  };

  if (activeGame) {
    return (
      <div className="space-y-4">
        {/* Unified Tactile Game Wrapper Header */}
        <div className="arcade-card px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button onClick={handleExitGame} className="btn-tactile-slate text-xs min-h-[44px] px-3.5">
              <ArrowLeft className="w-4 h-4" /> Thoát
            </button>
            <div>
              <div className="font-black text-sm sm:text-base leading-tight">
                {activeGame.title}{' '}
                <span className="text-slate-400 font-semibold hidden sm:inline">
                  — {activeGame.viTitle}
                </span>
              </div>
              <div className="text-[11px] font-semibold text-slate-500">
                {selectedWords.length} từ •{' '}
                {launchConfig.durationSec === 0 ? 'Vô tận' : `${launchConfig.durationSec / 60} phút`} •{' '}
                {launchConfig.difficulty === 'easy'
                  ? 'Dễ'
                  : launchConfig.difficulty === 'medium'
                  ? 'Trung bình'
                  : 'Khó'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {activeBoosterGamesLeft > 0 && (
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-extrabold">
                <Rocket className="w-3.5 h-3.5" /> 2x ({activeBoosterGamesLeft})
              </span>
            )}

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40">
              <KeyRound className="w-4 h-4 text-amber-500" />
              <div className="flex items-center gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <span
                    key={i}
                    className={`w-2.5 h-2.5 rounded-full transition-all ${
                      i < globalCombo ? 'bg-amber-400 scale-110 shadow' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  />
                ))}
              </div>
              <span className="text-[11px] font-black text-amber-700 dark:text-amber-300">
                {globalCombo}/5
              </span>
            </div>
          </div>
        </div>

        {summaryResult ? (
          <GameSummaryScreen result={summaryResult} onReplay={handleReplay} onExit={handleExitGame} />
        ) : (
          <div key={sessionKey}>
            {activeGame.id === 'flashcard' && (
              <FlashcardGame words={selectedWords} config={launchConfig} onRecordAnswer={handleRecordAnswer} onFinish={handleFinish} />
            )}
            {activeGame.id === 'match' && (
              <MatchGame words={selectedWords} config={launchConfig} onRecordAnswer={handleRecordAnswer} onFinish={handleFinish} />
            )}
            {activeGame.id === 'multiple-choice' && (
              <MultipleChoiceGame words={selectedWords} config={launchConfig} onRecordAnswer={handleRecordAnswer} onFinish={handleFinish} />
            )}
            {activeGame.id === 'tinder' && (
              <TinderSwipeGame words={selectedWords} config={launchConfig} onRecordAnswer={handleRecordAnswer} onFinish={handleFinish} />
            )}
            {activeGame.id === 'spelling' && (
              <SpellingGame words={selectedWords} config={launchConfig} onRecordAnswer={handleRecordAnswer} onFinish={handleFinish} />
            )}
            {activeGame.id === 'crossword' && (
              <CrosswordGame words={selectedWords} config={launchConfig} onRecordAnswer={handleRecordAnswer} onFinish={handleFinish} />
            )}
            {activeGame.id === 'word-rain' && (
              <WordRainGame words={selectedWords} config={launchConfig} onRecordAnswer={handleRecordAnswer} onFinish={handleFinish} />
            )}
            {activeGame.id === 'zombie-defense' && (
              <ZombieDefenseGame words={selectedWords} config={launchConfig} onRecordAnswer={handleRecordAnswer} onFinish={handleFinish} />
            )}
            {activeGame.id === 'boss-battle' && (
              <BossBattleGame words={selectedWords} config={launchConfig} onRecordAnswer={handleRecordAnswer} onFinish={handleFinish} />
            )}
            {activeGame.id === 'endless-runner' && (
              <EndlessRunnerGame words={selectedWords} config={launchConfig} onRecordAnswer={handleRecordAnswer} onFinish={handleFinish} />
            )}
            {activeGame.id === 'arena-1v1' && (
              <Arena1v1Game words={selectedWords} config={launchConfig} onRecordAnswer={handleRecordAnswer} onFinish={handleFinish} />
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Tactile Hero Banner */}
      <div className="rounded-[2rem] p-6 sm:p-8 bg-gradient-to-br from-emerald-500 via-teal-600 to-indigo-700 text-white border-b-[6px] border-indigo-950/60 shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur text-xs font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> 11 Mini-Games • Tùy chỉnh Thời lượng & Độ khó
          </div>
          <h1 className="text-2xl sm:text-4xl font-black font-display tracking-tight">
            Đấu Trường Học Từ Vựng
          </h1>
          <p className="text-sm text-white/90 leading-relaxed">
            Gộp nhiều bộ từ cùng lúc, tùy chỉnh thời gian <strong>1p / 3p / 5p / Vô tận</strong> và độ khó. Cứ mỗi <strong>5 câu đúng liên tiếp</strong> tặng ngay <strong>+1 Chìa Khóa Vàng</strong>!
          </p>
        </div>

        {preselectedSetIds && preselectedSetIds.length > 0 && (
          <div className="px-4 py-3 rounded-2xl bg-amber-300 text-slate-950 border-b-4 border-amber-600 font-black text-xs shadow-lg">
            Đã chọn sẵn bộ từ — Chạm vào bất kỳ trò chơi nào bên dưới để vào trận!
          </div>
        )}
      </div>

      {/* Grouped Game Cards */}
      {(['classic', 'spelling', 'arcade', 'multiplayer'] as GameGroup[]).map((group) => {
        const meta = GROUP_LABELS[group];
        const games = GAMES_CATALOG.filter((g) => g.group === group);
        return (
          <section key={group} className="space-y-3.5">
            <div className="flex items-center gap-3">
              <div className={`w-2 h-8 rounded-full bg-gradient-to-b ${meta.accent}`} />
              <div>
                <h2 className="text-xl font-black font-display text-slate-900 dark:text-white">
                  {meta.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  {meta.subtitle}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {games.map((game) => {
                const best = personalBests[game.id];
                return (
                  <motion.button
                    key={game.id}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      playSfx('pop', sfxEnabled);
                      setPendingGame(game);
                    }}
                    className="group text-left arcade-card overflow-hidden hover:border-emerald-400 dark:hover:border-emerald-500 transition-all flex flex-col justify-between min-h-[240px]"
                  >
                    <div>
                      <div
                        className={`h-24 px-5 flex items-center justify-between bg-gradient-to-br ${game.gradient} text-white relative`}
                      >
                        <span className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center text-3xl shadow-inner group-hover:scale-110 transition-transform">
                          {game.icon}
                        </span>
                        <div className="flex flex-col items-end gap-1">
                          {game.badge && (
                            <span className="px-2.5 py-0.5 rounded-full bg-black/25 backdrop-blur text-[10px] font-black uppercase tracking-wider">
                              {game.badge}
                            </span>
                          )}
                          <span className="text-[11px] font-extrabold text-white/90">
                            ≥ {game.minWords} từ
                          </span>
                        </div>
                      </div>

                      <div className="p-4 space-y-1">
                        <div className="font-black text-base text-slate-900 dark:text-white">
                          {game.title}
                        </div>
                        <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                          {game.viTitle}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pt-0.5">
                          {game.description}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between bg-slate-50/60 dark:bg-slate-950/30">
                      {best !== undefined ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-600 dark:text-amber-400">
                          <Trophy className="w-3.5 h-3.5" />
                          {game.id === 'match' ? formatDurationMs(best) : `${best} đ`}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-semibold">Sẵn sàng chơi</span>
                      )}
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500/15 text-xs font-black text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                        Chơi <Play className="w-3.5 h-3.5 fill-current" />
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </section>
        );
      })}

      <StudyScopeModal
        game={pendingGame}
        initialSetIds={preselectedSetIds}
        onClose={() => setPendingGame(null)}
        onStart={handleStartGame}
      />
    </div>
  );
};
