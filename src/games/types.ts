import { GameLaunchConfig, GameSessionResult, VocabWord } from '../types';

export type RawGameCompletion = Omit<
  GameSessionResult,
  'xpEarned' | 'coinsEarned' | 'keysEarned' | 'personalBest'
>;

export interface MiniGameProps {
  words: VocabWord[];
  config: GameLaunchConfig;
  onRecordAnswer: (word: VocabWord, isCorrect: boolean) => void;
  onFinish: (result: RawGameCompletion) => void;
}

export const DEFAULT_GAME_CONFIG: GameLaunchConfig = {
  durationSec: 60,
  difficulty: 'medium',
};

export function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function formatDurationMs(ms: number): string {
  const totalSec = ms / 1000;
  if (totalSec < 60) {
    return `${totalSec.toFixed(2)}s`;
  }
  const mins = Math.floor(totalSec / 60);
  const secs = (totalSec % 60).toFixed(1).padStart(4, '0');
  return `${mins}m ${secs}s`;
}

export function formatClockSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.max(0, Math.floor(sec % 60));
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function normalizeAnswer(str: string): string {
  return str.trim().toLowerCase().replace(/\s+/g, ' ');
}
