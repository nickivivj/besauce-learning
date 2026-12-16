import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Download,
  Upload,
  LogOut,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Flame,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { useVocabStore } from '../store/useVocabStore';
import { downloadJSONBackup, validateBackupPayload } from '../services/cloudSync';
import { HeroSvg } from './game-art/HeroSprites';
import { getWordStatus } from '../types';
import { playSfx } from '../utils/sfx';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({ isOpen, onClose }) => {
  const {
    currentUser,
    equippedSkinId,
    words,
    streak,
    xp,
    sfxEnabled,
    getBackupPayload,
    importBackupPayload,
    resetDemoData,
    logoutUser,
  } = useVocabStore();

  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!currentUser) return null;

  const masteredCount = words.filter((w) => getWordStatus(w) === 'mastered').length;

  const handleExport = () => {
    playSfx('pop', sfxEnabled);
    const payload = getBackupPayload();
    downloadJSONBackup(payload);
    setNotice({
      type: 'ok',
      text: `Đã tải xuống file sao lưu JSON (${payload.words.length} từ vựng).`,
    });
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const valid = validateBackupPayload(parsed);
        if (!valid) {
          playSfx('wrong', sfxEnabled);
          setNotice({ type: 'err', text: 'File JSON không đúng định dạng sao lưu.' });
          return;
        }
        importBackupPayload(valid);
        playSfx('levelup', sfxEnabled);
        setNotice({
          type: 'ok',
          text: `Đã khôi phục thành công ${valid.words.length} từ vựng!`,
        });
      } catch {
        playSfx('wrong', sfxEnabled);
        setNotice({ type: 'err', text: 'Không thể đọc file JSON. Vui lòng thử lại.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-[2rem] border-2 border-slate-200 dark:border-slate-700 border-b-[6px] border-b-slate-300 dark:border-b-slate-950 shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center shadow">
                  <HeroSvg skinId={equippedSkinId} size={52} />
                </div>
                <div>
                  <h2 className="text-lg font-black font-display leading-tight">
                    {currentUser.displayName}
                  </h2>
                  <div className="text-xs text-white/85 font-semibold">@{currentUser.username}</div>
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
            <div className="p-6 space-y-5">
              {/* Quick Stats */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-2xl bg-orange-500/10">
                  <div className="text-base font-black text-orange-600 dark:text-orange-400 flex items-center justify-center gap-1">
                    <Flame className="w-4 h-4 fill-current" /> {streak}
                  </div>
                  <div className="text-[11px] font-bold text-slate-500">Streak</div>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-500/10">
                  <div className="text-base font-black text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1">
                    <BookOpen className="w-4 h-4" /> {masteredCount}/{words.length}
                  </div>
                  <div className="text-[11px] font-bold text-slate-500">Đã thuộc</div>
                </div>
                <div className="p-3 rounded-2xl bg-violet-500/10">
                  <div className="text-base font-black text-violet-600 dark:text-violet-400 flex items-center justify-center gap-1">
                    <Sparkles className="w-4 h-4" /> {xp}
                  </div>
                  <div className="text-[11px] font-bold text-slate-500">XP</div>
                </div>
              </div>

              {notice && (
                <div
                  className={`p-3 rounded-2xl text-xs font-bold flex items-center gap-2 ${
                    notice.type === 'ok'
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                      : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                  }`}
                >
                  {notice.type === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{notice.text}</span>
                </div>
              )}

              {/* Backup Utility Section */}
              <div className="space-y-2.5">
                <div className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Sao lưu & Khôi phục dữ liệu (.json)
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button onClick={handleExport} className="btn-tactile-sky text-xs">
                    <Download className="w-4 h-4" /> Export (.json)
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="btn-tactile-slate text-xs"
                  >
                    <Upload className="w-4 h-4" /> Import (.json)
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImport}
                    className="hidden"
                  />
                </div>

                <button
                  onClick={() => {
                    if (window.confirm('Khôi phục lại 2 bộ từ vựng mẫu ban đầu?')) {
                      resetDemoData();
                      setNotice({ type: 'ok', text: 'Đã khôi phục 2 bộ từ mẫu ban đầu!' });
                    }
                  }}
                  className="w-full min-h-[40px] rounded-xl text-xs font-bold text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Khôi phục 2 bộ từ mẫu
                </button>
              </div>

              {/* Logout Button */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  onClick={() => {
                    playSfx('pop', sfxEnabled);
                    onClose();
                    logoutUser();
                  }}
                  className="btn-tactile-rose w-full text-sm"
                >
                  <LogOut className="w-4 h-4" /> Đăng xuất
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
