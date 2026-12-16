import {
  Folder,
  GameId,
  SessionRecord,
  StudentProgressRecord,
  TTSConfig,
  VocabSet,
  VocabWord,
} from '../types';
import { SAMPLE_CLASSROOM_STUDENTS } from '../data/sampleData';

export const USERS_DB_KEY = 'vocab_users_db';
export const CURRENT_SESSION_KEY = 'vocab_current_session';
export const USER_DATA_PREFIX = 'vocab_data_';

export interface StoredUserRecord {
  username: string;
  displayName: string;
  passwordHash: string;
  avatarSkinId: string;
  createdAt: string;
}

export interface SessionUser {
  username: string;
  displayName: string;
  avatarSkinId: string;
  createdAt: string;
  cloudSynced: boolean;
}

export interface PersistedUserData {
  folders: Folder[];
  sets: VocabSet[];
  words: VocabWord[];
  darkMode: boolean;
  sfxEnabled: boolean;
  ttsConfig: TTSConfig;
  streak: number;
  lastStudyDate: string | null;
  xp: number;
  coins: number;
  keys: number;
  globalCombo: number;
  boosterCharges: number;
  activeBoosterGamesLeft: number;
  inventory: string[];
  equippedSkinId: string;
  equippedPetId: string;
  equippedBadgeIds: string[];
  personalBests: Partial<Record<GameId, number>>;
  recentSessions: SessionRecord[];
  classroomStudents: StudentProgressRecord[];
}

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 28);
}

export function getUserDataStorageKey(username: string): string {
  return `${USER_DATA_PREFIX}${normalizeUsername(username)}`;
}

/**
 * Hashes password using SubtleCrypto SHA-256 when available, with a deterministic
 * salted fallback for non-secure HTTP local origins so login works everywhere.
 */
export async function hashPassword(username: string, password: string): Promise<string> {
  const salted = `besauce_v2::${normalizeUsername(username)}::${password}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    try {
      const encoded = new TextEncoder().encode(salted);
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // fall through to deterministic hash
    }
  }
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < salted.length; i++) {
    const ch = salted.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export function getUsersDB(): Record<string, StoredUserRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(USERS_DB_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, StoredUserRecord>) : {};
  } catch {
    return {};
  }
}

function saveUsersDB(db: Record<string, StoredUserRecord>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(USERS_DB_KEY, JSON.stringify(db));
  } catch {
    // ignore storage quota errors
  }
}

export function getStoredSession(): SessionUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CURRENT_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionUser;
    return parsed && parsed.username ? parsed : null;
  } catch {
    return null;
  }
}

export function saveStoredSession(session: SessionUser | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!session) {
      window.localStorage.removeItem(CURRENT_SESSION_KEY);
    } else {
      window.localStorage.setItem(CURRENT_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore
  }
}

/**
 * Clean empty initial state for every brand-new user account:
 * 0 folders, 0 sets, 0 words, 0 streak, 0 XP, 0 coins, 0 keys.
 */
export function createEmptyUserData(avatarSkinId = 'skin-scholar'): PersistedUserData {
  const starterInventory = ['skin-scholar', 'pet-owl'];
  if (avatarSkinId && !starterInventory.includes(avatarSkinId)) {
    starterInventory.push(avatarSkinId);
  }
  return {
    folders: [],
    sets: [],
    words: [],
    darkMode: false,
    sfxEnabled: true,
    ttsConfig: { accent: 'en-US', rate: 1 },
    streak: 0,
    lastStudyDate: null,
    xp: 0,
    coins: 0,
    keys: 0,
    globalCombo: 0,
    boosterCharges: 0,
    activeBoosterGamesLeft: 0,
    inventory: starterInventory,
    equippedSkinId: avatarSkinId || 'skin-scholar',
    equippedPetId: 'pet-owl',
    equippedBadgeIds: [],
    personalBests: {},
    recentSessions: [],
    classroomStudents: SAMPLE_CLASSROOM_STUDENTS,
  };
}

export function loadUserData(username: string, avatarSkinId = 'skin-scholar'): PersistedUserData {
  const empty = createEmptyUserData(avatarSkinId);
  if (typeof window === 'undefined' || !username) return empty;
  try {
    const raw = window.localStorage.getItem(getUserDataStorageKey(username));
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<PersistedUserData>;
    return {
      ...empty,
      ...parsed,
      folders: Array.isArray(parsed.folders) ? parsed.folders : [],
      sets: Array.isArray(parsed.sets) ? parsed.sets : [],
      words: Array.isArray(parsed.words) ? parsed.words : [],
      ttsConfig: { ...empty.ttsConfig, ...(parsed.ttsConfig || {}) },
    };
  } catch {
    return empty;
  }
}

export function saveUserData(username: string, data: PersistedUserData): void {
  if (typeof window === 'undefined' || !username) return;
  try {
    window.localStorage.setItem(getUserDataStorageKey(username), JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

/* ------------------------------------------------------------------
 * Optional Silent Cloud Sync via Vite Environment Variables (.env)
 * ------------------------------------------------------------------ */
interface CloudEnv {
  provider: 'none' | 'firebase' | 'supabase';
  url: string;
  key: string;
}

function getCloudEnv(): CloudEnv {
  const env = import.meta.env as Record<string, string | undefined>;
  if (env.VITE_FIREBASE_DATABASE_URL && env.VITE_FIREBASE_API_KEY) {
    return {
      provider: 'firebase',
      url: env.VITE_FIREBASE_DATABASE_URL.replace(/\/+$/, ''),
      key: env.VITE_FIREBASE_API_KEY,
    };
  }
  if (env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY) {
    return {
      provider: 'supabase',
      url: env.VITE_SUPABASE_URL.replace(/\/+$/, ''),
      key: env.VITE_SUPABASE_ANON_KEY,
    };
  }
  return { provider: 'none', url: '', key: '' };
}

export function isCloudSyncEnabled(): boolean {
  return getCloudEnv().provider !== 'none';
}

export async function pushUserDataToCloud(username: string, data: PersistedUserData): Promise<void> {
  const cloud = getCloudEnv();
  if (cloud.provider === 'none') return;
  const norm = normalizeUsername(username);
  try {
    if (cloud.provider === 'firebase') {
      await fetch(
        `${cloud.url}/vocab_data/${encodeURIComponent(norm)}.json?auth=${encodeURIComponent(cloud.key)}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      );
    } else if (cloud.provider === 'supabase') {
      await fetch(`${cloud.url}/rest/v1/vocab_user_data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: cloud.key,
          Authorization: `Bearer ${cloud.key}`,
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify({ username: norm, payload: data, updated_at: new Date().toISOString() }),
      });
    }
  } catch {
    // Fail silently — localStorage always remains the authoritative offline cache
  }
}

export async function pullUserDataFromCloud(
  username: string
): Promise<Partial<PersistedUserData> | null> {
  const cloud = getCloudEnv();
  if (cloud.provider === 'none') return null;
  const norm = normalizeUsername(username);
  try {
    if (cloud.provider === 'firebase') {
      const res = await fetch(
        `${cloud.url}/vocab_data/${encodeURIComponent(norm)}.json?auth=${encodeURIComponent(cloud.key)}`
      );
      if (res.ok) {
        const json = await res.json();
        return json && typeof json === 'object' ? (json as Partial<PersistedUserData>) : null;
      }
    } else if (cloud.provider === 'supabase') {
      const res = await fetch(
        `${cloud.url}/rest/v1/vocab_user_data?username=eq.${encodeURIComponent(norm)}&select=payload`,
        {
          headers: { apikey: cloud.key, Authorization: `Bearer ${cloud.key}` },
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<{ payload?: Partial<PersistedUserData> }>;
        return rows[0]?.payload ?? null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export async function registerUser(params: {
  username: string;
  password: string;
  displayName?: string;
  avatarSkinId?: string;
}): Promise<{ ok: true; session: SessionUser } | { ok: false; error: string }> {
  const norm = normalizeUsername(params.username);
  if (norm.length < 3) {
    return { ok: false, error: 'Tên đăng nhập phải có ít nhất 3 ký tự (chữ cái hoặc số).' };
  }
  if (params.password.length < 4) {
    return { ok: false, error: 'Mật khẩu phải có ít nhất 4 ký tự.' };
  }

  const db = getUsersDB();
  if (db[norm]) {
    return {
      ok: false,
      error: `Tên đăng nhập "${norm}" đã được đăng ký. Vui lòng chọn tên khác hoặc chuyển sang Đăng Nhập.`,
    };
  }

  const passwordHash = await hashPassword(norm, params.password);
  const record: StoredUserRecord = {
    username: norm,
    displayName: params.displayName?.trim() || norm,
    passwordHash,
    avatarSkinId: params.avatarSkinId || 'skin-scholar',
    createdAt: new Date().toISOString(),
  };

  db[norm] = record;
  saveUsersDB(db);

  // Strictly initialize a clean empty workspace under vocab_data_<username>
  const cleanEmptyData = createEmptyUserData(record.avatarSkinId);
  saveUserData(norm, cleanEmptyData);
  void pushUserDataToCloud(norm, cleanEmptyData);

  const session: SessionUser = {
    username: record.username,
    displayName: record.displayName,
    avatarSkinId: record.avatarSkinId,
    createdAt: record.createdAt,
    cloudSynced: isCloudSyncEnabled(),
  };
  saveStoredSession(session);
  return { ok: true, session };
}

export async function authenticateUser(params: {
  username: string;
  password: string;
}): Promise<{ ok: true; session: SessionUser } | { ok: false; error: string }> {
  const norm = normalizeUsername(params.username);
  if (!norm || !params.password) {
    return { ok: false, error: 'Vui lòng nhập đầy đủ Tên đăng nhập và Mật khẩu.' };
  }

  const db = getUsersDB();
  const record = db[norm];
  if (!record) {
    return {
      ok: false,
      error: 'Tài khoản không tồn tại. Hãy chuyển sang tab Đăng Ký để tạo tài khoản mới!',
    };
  }

  const candidateHash = await hashPassword(norm, params.password);
  if (candidateHash !== record.passwordHash) {
    return { ok: false, error: 'Mật khẩu chưa chính xác. Vui lòng thử lại!' };
  }

  const session: SessionUser = {
    username: record.username,
    displayName: record.displayName,
    avatarSkinId: record.avatarSkinId,
    createdAt: record.createdAt,
    cloudSynced: isCloudSyncEnabled(),
  };
  saveStoredSession(session);
  return { ok: true, session };
}

export function updateUserAvatarInDB(username: string, avatarSkinId: string): void {
  const norm = normalizeUsername(username);
  const db = getUsersDB();
  if (db[norm]) {
    db[norm] = { ...db[norm], avatarSkinId };
    saveUsersDB(db);
  }
  const current = getStoredSession();
  if (current && current.username === norm) {
    saveStoredSession({ ...current, avatarSkinId });
  }
}
