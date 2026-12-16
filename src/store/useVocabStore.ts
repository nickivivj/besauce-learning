import { create } from 'zustand';
import {
  CollectibleItem,
  GameSessionResult,
  PartOfSpeech,
  SessionRecord,
  TTSConfig,
  VocabWord,
} from '../types';
import {
  GACHA_CATALOG,
  INITIAL_FOLDERS,
  INITIAL_SETS,
  INITIAL_WORDS,
} from '../data/sampleData';
import { BackupPayload } from '../services/cloudSync';
import {
  PersistedUserData,
  SessionUser,
  createEmptyUserData,
  getStoredSession,
  loadUserData,
  pullUserDataFromCloud,
  pushUserDataToCloud,
  saveStoredSession,
  saveUserData,
  updateUserAvatarInDB,
} from '../services/userStorage';

const makeId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

export interface VocabStoreState extends PersistedUserData {
  // Unified Auth Session
  currentUser: SessionUser | null;
  lastKeyNotificationTs: number;

  // Auth Actions
  setSessionUser: (session: SessionUser) => void;
  logoutUser: () => void;

  // UI & Audio Actions
  toggleDarkMode: () => void;
  toggleSfx: () => void;
  setTTSConfig: (partial: Partial<TTSConfig>) => void;

  // Folders Actions
  addFolder: (name: string, color?: string, icon?: string) => string;
  renameFolder: (folderId: string, name: string) => void;
  deleteFolder: (folderId: string) => void;

  // Sets Actions
  addSet: (folderId: string, name: string, description?: string) => string;
  renameSet: (setId: string, name: string, description?: string) => void;
  deleteSet: (setId: string) => void;

  // Words Actions
  addWord: (data: {
    setId: string;
    english: string;
    vietnamese: string;
    partOfSpeech?: PartOfSpeech;
    example?: string;
  }) => void;
  bulkAddWords: (
    setId: string,
    entries: Array<{
      english: string;
      vietnamese: string;
      partOfSpeech?: PartOfSpeech;
      example?: string;
    }>
  ) => number;
  updateWord: (
    wordId: string,
    updates: Partial<Pick<VocabWord, 'english' | 'vietnamese' | 'partOfSpeech' | 'example'>>
  ) => void;
  deleteWord: (wordId: string) => void;
  toggleStarWord: (wordId: string) => void;
  starWords: (wordIds: string[]) => void;

  // SRS & Gamification Actions
  recordAnswer: (wordId: string, isCorrect: boolean) => { awardedKey: boolean };
  completeGameSession: (
    result: Omit<GameSessionResult, 'xpEarned' | 'coinsEarned' | 'keysEarned' | 'personalBest'>
  ) => GameSessionResult;
  unlockItem: (itemId: string) => boolean;
  openGachaChest: () => { item: CollectibleItem; isDuplicate: boolean; refundCoins: number } | null;
  buyKeyWithCoins: () => boolean;
  activateBooster: () => boolean;
  equipSkin: (skinId: string) => void;
  equipPet: (petId: string) => void;
  toggleEquipBadge: (badgeId: string) => void;

  // Backup & Optional Sample Loader Actions
  getBackupPayload: () => BackupPayload;
  importBackupPayload: (payload: BackupPayload) => void;
  loadSampleSets: () => void;
  resetDemoData: () => void;
}

function extractPersistable(s: VocabStoreState): PersistedUserData {
  return {
    folders: s.folders,
    sets: s.sets,
    words: s.words,
    darkMode: s.darkMode,
    sfxEnabled: s.sfxEnabled,
    ttsConfig: s.ttsConfig,
    streak: s.streak,
    lastStudyDate: s.lastStudyDate,
    xp: s.xp,
    coins: s.coins,
    keys: s.keys,
    globalCombo: s.globalCombo,
    boosterCharges: s.boosterCharges,
    activeBoosterGamesLeft: s.activeBoosterGamesLeft,
    inventory: s.inventory,
    equippedSkinId: s.equippedSkinId,
    equippedPetId: s.equippedPetId,
    equippedBadgeIds: s.equippedBadgeIds,
    personalBests: s.personalBests,
    recentSessions: s.recentSessions,
    classroomStudents: s.classroomStudents,
  };
}

function getInitialBoot(): { currentUser: SessionUser | null; data: PersistedUserData } {
  const session = getStoredSession();
  if (session) {
    return {
      currentUser: session,
      data: loadUserData(session.username, session.avatarSkinId),
    };
  }
  return {
    currentUser: null,
    data: createEmptyUserData(),
  };
}

const boot = getInitialBoot();

export const useVocabStore = create<VocabStoreState>((set, get) => ({
  ...boot.data,
  currentUser: boot.currentUser,
  lastKeyNotificationTs: 0,

  setSessionUser: (session) => {
    // 1. Flush any outgoing user's state first
    const prev = get();
    if (prev.currentUser && prev.currentUser.username !== session.username) {
      saveUserData(prev.currentUser.username, extractPersistable(prev));
    }

    // 2. Immediately reset in-memory state to clean slate before loading target user's isolated key
    const freshEmpty = createEmptyUserData(session.avatarSkinId);
    set({
      ...freshEmpty,
      currentUser: null,
      lastKeyNotificationTs: 0,
    });

    // 3. Load strictly from vocab_data_<username>
    saveStoredSession(session);
    const isolatedUserData = loadUserData(session.username, session.avatarSkinId);
    set({
      ...isolatedUserData,
      currentUser: session,
      lastKeyNotificationTs: 0,
    });

    // 4. Optional silent cloud hydration if Vite env vars are configured
    if (session.cloudSynced) {
      void pullUserDataFromCloud(session.username).then((remote) => {
        if (remote && get().currentUser?.username === session.username) {
          set((s) => ({
            ...s,
            ...remote,
            ttsConfig: { ...s.ttsConfig, ...(remote.ttsConfig || {}) },
          }));
        }
      });
    }
  },

  logoutUser: () => {
    const s = get();
    if (s.currentUser) {
      saveUserData(s.currentUser.username, extractPersistable(s));
    }
    saveStoredSession(null);
    // Completely clear in-memory store so zero data leaks into the next session
    set({
      ...createEmptyUserData(),
      currentUser: null,
      lastKeyNotificationTs: 0,
    });
  },

  toggleDarkMode: () => set((s) => ({ darkMode: !s.darkMode })),
  toggleSfx: () => set((s) => ({ sfxEnabled: !s.sfxEnabled })),
  setTTSConfig: (partial) => set((s) => ({ ttsConfig: { ...s.ttsConfig, ...partial } })),

  addFolder: (name, color = 'emerald', icon = '📁') => {
    const id = makeId('folder');
    set((s) => ({
      folders: [
        ...s.folders,
        { id, name: name.trim(), color, icon, createdAt: new Date().toISOString() },
      ],
    }));
    return id;
  },

  renameFolder: (folderId, name) =>
    set((s) => ({
      folders: s.folders.map((f) => (f.id === folderId ? { ...f, name: name.trim() } : f)),
    })),

  deleteFolder: (folderId) =>
    set((s) => {
      const removedSetIds = new Set(s.sets.filter((st) => st.folderId === folderId).map((st) => st.id));
      return {
        folders: s.folders.filter((f) => f.id !== folderId),
        sets: s.sets.filter((st) => st.folderId !== folderId),
        words: s.words.filter((w) => !removedSetIds.has(w.setId)),
      };
    }),

  addSet: (folderId, name, description = '') => {
    const id = makeId('set');
    set((s) => ({
      sets: [
        ...s.sets,
        {
          id,
          folderId,
          name: name.trim(),
          description: description.trim(),
          createdAt: new Date().toISOString(),
        },
      ],
    }));
    return id;
  },

  renameSet: (setId, name, description) =>
    set((s) => ({
      sets: s.sets.map((st) =>
        st.id === setId
          ? {
              ...st,
              name: name.trim(),
              description: description !== undefined ? description.trim() : st.description,
            }
          : st
      ),
    })),

  deleteSet: (setId) =>
    set((s) => ({
      sets: s.sets.filter((st) => st.id !== setId),
      words: s.words.filter((w) => w.setId !== setId),
    })),

  addWord: ({ setId, english, vietnamese, partOfSpeech = '', example = '' }) => {
    const trimmedEn = english.trim();
    const trimmedVi = vietnamese.trim();
    if (!trimmedEn || !trimmedVi) return;
    const newWord: VocabWord = {
      id: makeId('w'),
      setId,
      english: trimmedEn,
      vietnamese: trimmedVi,
      partOfSpeech,
      example: example.trim(),
      isStarred: false,
      correctCount: 0,
      wrongCount: 0,
      consecutiveCorrect: 0,
      lastReviewed: null,
      createdAt: new Date().toISOString(),
    };
    set((s) => ({ words: [newWord, ...s.words] }));
  },

  bulkAddWords: (setId, entries) => {
    const nowIso = new Date().toISOString();
    const valid = entries
      .map((e) => ({
        english: e.english.trim(),
        vietnamese: e.vietnamese.trim(),
        partOfSpeech: e.partOfSpeech ?? ('' as PartOfSpeech),
        example: (e.example ?? '').trim(),
      }))
      .filter((e) => e.english.length > 0 && e.vietnamese.length > 0);

    if (valid.length === 0) return 0;

    const created: VocabWord[] = valid.map((item, idx) => ({
      id: `${makeId('wb')}-${idx}`,
      setId,
      english: item.english,
      vietnamese: item.vietnamese,
      partOfSpeech: item.partOfSpeech,
      example: item.example,
      isStarred: false,
      correctCount: 0,
      wrongCount: 0,
      consecutiveCorrect: 0,
      lastReviewed: null,
      createdAt: nowIso,
    }));

    set((s) => ({ words: [...created, ...s.words] }));
    return created.length;
  },

  updateWord: (wordId, updates) =>
    set((s) => ({
      words: s.words.map((w) => (w.id === wordId ? { ...w, ...updates } : w)),
    })),

  deleteWord: (wordId) =>
    set((s) => ({
      words: s.words.filter((w) => w.id !== wordId),
    })),

  toggleStarWord: (wordId) =>
    set((s) => ({
      words: s.words.map((w) => (w.id === wordId ? { ...w, isStarred: !w.isStarred } : w)),
    })),

  starWords: (wordIds) => {
    const idSet = new Set(wordIds);
    set((s) => ({
      words: s.words.map((w) => (idSet.has(w.id) ? { ...w, isStarred: true } : w)),
    }));
  },

  recordAnswer: (wordId, isCorrect) => {
    let awardedKey = false;
    const today = getTodayDateString();
    const yesterday = getYesterdayDateString();
    const nowIso = new Date().toISOString();

    set((s) => {
      let nextStreak = s.streak;
      if (s.lastStudyDate !== today) {
        nextStreak = s.lastStudyDate === yesterday ? s.streak + 1 : 1;
      }

      let nextCombo = isCorrect ? s.globalCombo + 1 : 0;
      let nextKeys = s.keys;
      let nextKeyTs = s.lastKeyNotificationTs;
      if (nextCombo >= 5) {
        nextKeys += 1;
        nextCombo = 0;
        awardedKey = true;
        nextKeyTs = Date.now();
      }

      const updatedWords = s.words.map((w) => {
        if (w.id !== wordId) return w;
        if (isCorrect) {
          return {
            ...w,
            correctCount: w.correctCount + 1,
            consecutiveCorrect: w.consecutiveCorrect + 1,
            lastReviewed: nowIso,
          };
        } else {
          const resetConsecutive = w.consecutiveCorrect >= 3 ? 1 : 0;
          return {
            ...w,
            wrongCount: w.wrongCount + 1,
            consecutiveCorrect: resetConsecutive,
            lastReviewed: nowIso,
          };
        }
      });

      return {
        words: updatedWords,
        streak: nextStreak,
        lastStudyDate: today,
        globalCombo: nextCombo,
        keys: nextKeys,
        lastKeyNotificationTs: nextKeyTs,
      };
    });

    return { awardedKey };
  },

  completeGameSession: (rawResult) => {
    const state = get();
    const multiplier = state.activeBoosterGamesLeft > 0 ? 2 : 1;
    const finalScore = Math.round(rawResult.score * multiplier);
    const xpEarned = Math.max(
      15,
      Math.round((rawResult.correctCount * 15 + rawResult.accuracy * 0.5) * multiplier)
    );
    const coinsEarned = Math.max(
      10,
      Math.round((rawResult.correctCount * 5 + (rawResult.accuracy >= 80 ? 20 : 0)) * multiplier)
    );
    const bonusKeys = rawResult.accuracy === 100 && rawResult.totalQuestions >= 5 ? 1 : 0;

    const prevBest = state.personalBests[rawResult.gameId];
    let isPersonalBest = false;
    let nextBestValue = prevBest;

    if (rawResult.gameId === 'match') {
      if (prevBest === undefined || rawResult.durationMs < prevBest) {
        isPersonalBest = true;
        nextBestValue = rawResult.durationMs;
      }
    } else {
      if (prevBest === undefined || finalScore > prevBest) {
        isPersonalBest = true;
        nextBestValue = finalScore;
      }
    }

    const today = getTodayDateString();
    const yesterday = getYesterdayDateString();
    let nextStreak = state.streak;
    if (state.lastStudyDate !== today) {
      nextStreak = state.lastStudyDate === yesterday ? state.streak + 1 : 1;
    }

    const newRecord: SessionRecord = {
      id: makeId('sess'),
      gameId: rawResult.gameId,
      date: new Date().toISOString(),
      score: finalScore,
      accuracy: rawResult.accuracy,
      durationMs: rawResult.durationMs,
      wordsPracticed: rawResult.totalQuestions,
    };

    let nextInventory = state.inventory;
    if (rawResult.bossDefeatedId && !nextInventory.includes(rawResult.bossDefeatedId)) {
      nextInventory = [...nextInventory, rawResult.bossDefeatedId];
    }

    set((s) => ({
      xp: s.xp + xpEarned,
      coins: s.coins + coinsEarned,
      keys: s.keys + bonusKeys,
      streak: nextStreak,
      lastStudyDate: today,
      activeBoosterGamesLeft: Math.max(0, s.activeBoosterGamesLeft - 1),
      inventory: nextInventory,
      personalBests: {
        ...s.personalBests,
        [rawResult.gameId]: nextBestValue,
      },
      recentSessions: [newRecord, ...s.recentSessions].slice(0, 30),
    }));

    return {
      ...rawResult,
      score: finalScore,
      xpEarned,
      coinsEarned,
      keysEarned: bonusKeys,
      personalBest: isPersonalBest,
    };
  },

  unlockItem: (itemId) => {
    const state = get();
    if (state.inventory.includes(itemId)) return false;
    set((s) => ({ inventory: [...s.inventory, itemId] }));
    return true;
  },

  openGachaChest: () => {
    const state = get();
    if (state.keys < 1) return null;

    const pool = GACHA_CATALOG.filter((i) => i.unlockSource !== 'starter');
    const roll = Math.random();
    let targetRarity: CollectibleItem['rarity'] = 'common';
    if (roll > 0.88) targetRarity = 'legendary';
    else if (roll > 0.65) targetRarity = 'epic';
    else if (roll > 0.25) targetRarity = 'rare';
    else targetRarity = 'common';

    let candidates = pool.filter((i) => i.rarity === targetRarity);
    if (candidates.length === 0) candidates = pool;

    const unowned = candidates.filter((c) => !state.inventory.includes(c.id) || c.type === 'booster');
    const pickFrom = unowned.length > 0 && Math.random() < 0.78 ? unowned : candidates;
    const picked = pickFrom[Math.floor(Math.random() * pickFrom.length)];

    let isDuplicate = false;
    let refundCoins = 0;

    set((s) => {
      if (picked.type === 'booster') {
        return {
          keys: s.keys - 1,
          boosterCharges: s.boosterCharges + 1,
        };
      }
      if (s.inventory.includes(picked.id)) {
        isDuplicate = true;
        refundCoins = picked.rarity === 'legendary' ? 150 : picked.rarity === 'epic' ? 90 : 50;
        return {
          keys: s.keys - 1,
          coins: s.coins + refundCoins,
        };
      }
      return {
        keys: s.keys - 1,
        inventory: [...s.inventory, picked.id],
      };
    });

    return { item: picked, isDuplicate, refundCoins };
  },

  buyKeyWithCoins: () => {
    const state = get();
    if (state.coins < 100) return false;
    set((s) => ({ coins: s.coins - 100, keys: s.keys + 1 }));
    return true;
  },

  activateBooster: () => {
    const state = get();
    if (state.boosterCharges < 1) return false;
    set((s) => ({
      boosterCharges: s.boosterCharges - 1,
      activeBoosterGamesLeft: s.activeBoosterGamesLeft + 3,
    }));
    return true;
  },

  equipSkin: (skinId) =>
    set((s) => {
      if (!s.inventory.includes(skinId)) return s;
      if (s.currentUser) {
        updateUserAvatarInDB(s.currentUser.username, skinId);
        return {
          equippedSkinId: skinId,
          currentUser: { ...s.currentUser, avatarSkinId: skinId },
        };
      }
      return { equippedSkinId: skinId };
    }),

  equipPet: (petId) =>
    set((s) => (s.inventory.includes(petId) ? { equippedPetId: petId } : s)),

  toggleEquipBadge: (badgeId) =>
    set((s) => {
      if (!s.inventory.includes(badgeId)) return s;
      const exists = s.equippedBadgeIds.includes(badgeId);
      return {
        equippedBadgeIds: exists
          ? s.equippedBadgeIds.filter((b) => b !== badgeId)
          : [...s.equippedBadgeIds, badgeId].slice(-3),
      };
    }),

  getBackupPayload: () => {
    const s = get();
    return {
      version: 2,
      exportedAt: new Date().toISOString(),
      folders: s.folders,
      sets: s.sets,
      words: s.words,
      profile: {
        streak: s.streak,
        xp: s.xp,
        coins: s.coins,
        keys: s.keys,
        inventory: s.inventory,
        equippedSkinId: s.equippedSkinId,
        equippedPetId: s.equippedPetId,
        equippedBadgeIds: s.equippedBadgeIds,
        boosterCharges: s.boosterCharges,
      },
    };
  },

  importBackupPayload: (payload) =>
    set((s) => ({
      folders: payload.folders,
      sets: payload.sets,
      words: payload.words,
      streak: payload.profile?.streak ?? s.streak,
      xp: payload.profile?.xp ?? s.xp,
      coins: payload.profile?.coins ?? s.coins,
      keys: payload.profile?.keys ?? s.keys,
      inventory: payload.profile?.inventory ?? s.inventory,
      equippedSkinId: payload.profile?.equippedSkinId ?? s.equippedSkinId,
      equippedPetId: payload.profile?.equippedPetId ?? s.equippedPetId,
      equippedBadgeIds: payload.profile?.equippedBadgeIds ?? s.equippedBadgeIds,
      boosterCharges: payload.profile?.boosterCharges ?? s.boosterCharges,
    })),

  // Manual opt-in sample loader (only runs when user explicitly clicks "Nạp bộ từ mẫu")
  loadSampleSets: () =>
    set((s) => {
      const existingFolderIds = new Set(s.folders.map((f) => f.id));
      const existingSetIds = new Set(s.sets.map((st) => st.id));
      const existingWordIds = new Set(s.words.map((w) => w.id));

      const addedFolders = INITIAL_FOLDERS.filter((f) => !existingFolderIds.has(f.id)).map((f) => ({
        ...f,
      }));
      const addedSets = INITIAL_SETS.filter((st) => !existingSetIds.has(st.id)).map((st) => ({
        ...st,
      }));
      const addedWords = INITIAL_WORDS.filter((w) => !existingWordIds.has(w.id)).map((w) => ({
        ...w,
        // Keep sample words fresh (0 correct, unmastered) so new learners start fresh!
        correctCount: 0,
        wrongCount: 0,
        consecutiveCorrect: 0,
        lastReviewed: null,
        isStarred: false,
      }));

      return {
        folders: [...s.folders, ...addedFolders],
        sets: [...s.sets, ...addedSets],
        words: [...s.words, ...addedWords],
      };
    }),

  resetDemoData: () => {
    get().loadSampleSets();
  },
}));

// Auto-persist isolated user state strictly under vocab_data_<username>
let cloudPushTimer: ReturnType<typeof setTimeout> | null = null;
useVocabStore.subscribe((state) => {
  if (!state.currentUser) return;
  const data = extractPersistable(state);
  saveUserData(state.currentUser.username, data);
  if (state.currentUser.cloudSynced) {
    if (cloudPushTimer) clearTimeout(cloudPushTimer);
    const uname = state.currentUser.username;
    cloudPushTimer = setTimeout(() => {
      void pushUserDataToCloud(uname, data);
    }, 1200);
  }
});
