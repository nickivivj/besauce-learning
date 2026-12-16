import { Folder, VocabSet, VocabWord } from '../types';

export interface BackupPayload {
  version: number;
  exportedAt: string;
  folders: Folder[];
  sets: VocabSet[];
  words: VocabWord[];
  profile: {
    streak: number;
    xp: number;
    coins: number;
    keys: number;
    inventory: string[];
    equippedSkinId: string;
    equippedPetId: string;
    equippedBadgeIds: string[];
    boosterCharges: number;
  };
}

export function validateBackupPayload(raw: unknown): BackupPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.folders) || !Array.isArray(obj.sets) || !Array.isArray(obj.words)) {
    return null;
  }
  return obj as unknown as BackupPayload;
}

export function downloadJSONBackup(payload: BackupPayload): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `besauce-vocab-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Real-time 1v1 Room Channel helper:
 * Uses BroadcastChannel API so 2 browser tabs can battle live with a 4-digit Room Code
 * immediately with zero backend setup.
 */
export interface RoomMessage {
  type: 'join' | 'ready' | 'start' | 'attack' | 'progress' | 'gameover';
  roomCode: string;
  senderId: string;
  senderName: string;
  payload?: Record<string, unknown>;
}

export function createRoomChannel(roomCode: string, onMessage: (msg: RoomMessage) => void) {
  if (typeof window === 'undefined' || !('BroadcastChannel' in window)) {
    return {
      send: (_msg: RoomMessage) => {},
      close: () => {},
    };
  }
  const channel = new BroadcastChannel(`besauce-arena-room-${roomCode}`);
  channel.onmessage = (event) => {
    if (event.data && event.data.roomCode === roomCode) {
      onMessage(event.data as RoomMessage);
    }
  };
  return {
    send: (msg: RoomMessage) => channel.postMessage(msg),
    close: () => channel.close(),
  };
}
