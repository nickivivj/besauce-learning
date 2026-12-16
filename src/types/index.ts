export type PartOfSpeech = 'noun' | 'verb' | 'adj' | 'adv' | 'phrase' | '';

export type WordStatus = 'new' | 'learning' | 'mastered';

export interface VocabWord {
  id: string;
  setId: string;
  english: string;
  vietnamese: string;
  partOfSpeech: PartOfSpeech;
  example: string;
  isStarred: boolean;
  correctCount: number;
  wrongCount: number;
  consecutiveCorrect: number;
  lastReviewed: string | null;
  createdAt: string;
}

export interface VocabSet {
  id: string;
  folderId: string;
  name: string;
  description: string;
  createdAt: string;
}

export interface Folder {
  id: string;
  name: string;
  color: string;
  icon: string;
  createdAt: string;
}

export interface TTSConfig {
  accent: 'en-US' | 'en-GB';
  rate: number; // 0.6 to 1.3
}

export type StudyScopeFilter = 'all' | 'starred' | 'unmastered';

export type GameDurationSec = 60 | 180 | 300 | 0; // 0 = Endless
export type GameDifficulty = 'easy' | 'medium' | 'hard';

export interface GameLaunchConfig {
  durationSec: GameDurationSec;
  difficulty: GameDifficulty;
}

export type GameId =
  | 'flashcard'
  | 'match'
  | 'multiple-choice'
  | 'tinder'
  | 'spelling'
  | 'crossword'
  | 'word-rain'
  | 'zombie-defense'
  | 'boss-battle'
  | 'endless-runner'
  | 'arena-1v1';

export type GameGroup = 'classic' | 'spelling' | 'arcade' | 'multiplayer';

export interface GameMeta {
  id: GameId;
  title: string;
  viTitle: string;
  description: string;
  group: GameGroup;
  minWords: number;
  icon: string;
  gradient: string;
  badge?: string;
  supportsTimer?: boolean;
}

export interface WordOutcome {
  wordId: string;
  correct: boolean;
}

export interface GameSessionResult {
  gameId: GameId;
  score: number;
  accuracy: number; // 0 - 100
  durationMs: number;
  totalQuestions: number;
  correctCount: number;
  wrongWords: VocabWord[];
  xpEarned: number;
  coinsEarned: number;
  keysEarned: number;
  personalBest?: boolean;
  bossDefeatedId?: string;
  extraNote?: string;
}

export interface SessionRecord {
  id: string;
  gameId: GameId;
  date: string;
  score: number;
  accuracy: number;
  durationMs: number;
  wordsPracticed: number;
}

export type CollectibleType = 'badge' | 'booster' | 'skin' | 'pet';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface CollectibleItem {
  id: string;
  type: CollectibleType;
  name: string;
  viName: string;
  description: string;
  emoji: string;
  rarity: Rarity;
  color: string;
  unlockSource?: 'gacha' | 'boss' | 'starter';
}

export interface StudentProgressRecord {
  id: string;
  name: string;
  email: string;
  avatar: string;
  streak: number;
  totalWords: number;
  masteredWords: number;
  learningWords: number;
  accuracy: number;
  xp: number;
  lastActive: string;
  weakWords: string[];
}

export function getWordStatus(
  word: Pick<VocabWord, 'correctCount' | 'consecutiveCorrect'>
): WordStatus {
  if (word.consecutiveCorrect >= 3) return 'mastered';
  if (word.consecutiveCorrect >= 1 || word.correctCount > 0) return 'learning';
  return 'new';
}
