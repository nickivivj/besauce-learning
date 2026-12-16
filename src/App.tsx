import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  Gamepad2,
  Gift,
  GraduationCap,
  Flame,
  Coins,
  KeyRound,
  Moon,
  Sun,
  Volume2,
  VolumeX,
  LogOut,
  Settings,
  PanelLeftOpen,
  PanelLeftClose,
} from 'lucide-react';
import { useVocabStore } from './store/useVocabStore';
import { VocabManager } from './components/VocabManager';
import { GameArenaHub } from './components/GameArenaHub';
import { GachaVault } from './components/GachaVault';
import { TeacherCloudView } from './components/TeacherCloudView';
import { LoginScreen } from './components/LoginScreen';
import { ProfileSettingsModal } from './components/ProfileSettingsModal';
import { HeroSvg } from './components/game-art/HeroSprites';
import { preloadVoices } from './utils/tts';
import { playSfx } from './utils/sfx';

type TabId = 'vocab' | 'games' | 'gacha' | 'teacher';

const NAV_TABS: Array<{ id: TabId; label: string; shortLabel: string; icon: React.ReactNode }> = [
  { id: 'vocab', label: 'Kho Từ Vựng', shortLabel: 'Từ vựng', icon: <BookOpen className="w-5 h-5" /> },
  { id: 'games', label: 'Đấu Trường Game', shortLabel: 'Game', icon: <Gamepad2 className="w-5 h-5" /> },
  { id: 'gacha', label: 'Kho Báu & Hồ Sơ', shortLabel: 'Kho báu', icon: <Gift className="w-5 h-5" /> },
  { id: 'teacher', label: 'Bảng Giáo Viên', shortLabel: 'Giáo viên', icon: <GraduationCap className="w-5 h-5" /> },
];

export default function App() {
  const {
    currentUser,
    logoutUser,
    equippedSkinId,
    darkMode,
    toggleDarkMode,
    sfxEnabled,
    toggleSfx,
    streak,
    coins,
    keys,
    lastKeyNotificationTs,
  } = useVocabStore();

  const [activeTab, setActiveTab] = useState<TabId>('vocab');
  const [preselectedSetIds, setPreselectedSetIds] = useState<string[] | undefined>(undefined);
  const [showKeyBanner, setShowKeyBanner] = useState(false);
  const [railExpanded, setRailExpanded] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  useEffect(() => {
    preloadVoices();
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', darkMode);
    }
  }, [darkMode]);

  useEffect(() => {
    if (!lastKeyNotificationTs) return;
    if (Date.now() - lastKeyNotificationTs > 3000) return;
    setShowKeyBanner(true);
    playSfx('coin', sfxEnabled);
    const t = setTimeout(() => setShowKeyBanner(false), 3500);
    return () => clearTimeout(t);
  }, [lastKeyNotificationTs, sfxEnabled]);

  useEffect(() => {
    setActiveTab('vocab');
    setPreselectedSetIds(undefined);
    setProfileModalOpen(false);
  }, [currentUser?.username]);

  if (!currentUser) {
    return <LoginScreen />;
  }

  const handleLaunchGameWithSet = (setIds: string[]) => {
    playSfx('pop', sfxEnabled);
    setPreselectedSetIds(setIds);
    setActiveTab('games');
  };

  const switchTab = (tab: TabId) => {
    playSfx('pop', sfxEnabled);
    setActiveTab(tab);
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#F4F7FB] dark:bg-[#0B1020] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Golden Key Drop Toast */}
      <AnimatePresence>
        {showKeyBanner && (
          <motion.div
            initial={{ opacity: 0, y: -40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -30 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 text-slate-950 font-black text-sm shadow-2xl flex items-center gap-2.5 border-2 border-white border-b-4 border-b-amber-600"
          >
            <KeyRound className="w-5 h-5" />
            COMBO 5x! Nhận ngay +1 Chìa Khóa Vàng!
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Sticky Tactile Navbar */}
      <header className="sticky top-0 z-30 arcade-glass border-b-2 border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          {/* Brand + User Profile Pill (opens Profile & JSON Backup modal) */}
          <button
            onClick={() => {
              playSfx('pop', sfxEnabled);
              setProfileModalOpen(true);
            }}
            title="Hồ sơ & Sao lưu dữ liệu (.json)"
            className="flex items-center gap-2.5 shrink-0 min-h-[44px] pr-2.5 rounded-2xl hover:bg-slate-200/60 dark:hover:bg-slate-800/80 transition-colors"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 border-b-4 border-emerald-800 text-white flex items-center justify-center shadow-md overflow-hidden">
              <HeroSvg skinId={equippedSkinId} size={38} />
            </div>
            <div className="text-left hidden sm:block">
              <div className="font-display font-black text-sm leading-none tracking-tight flex items-center gap-1">
                <span>{currentUser.displayName}</span>
                <Settings className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                BeSauce VocabQuest
              </div>
            </div>
          </button>

          {/* Desktop 4-Tab Nav (>= 1024px) */}
          <nav className="hidden lg:flex items-center gap-1.5 bg-slate-200/70 dark:bg-slate-800/80 p-1.5 rounded-2xl">
            {NAV_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => switchTab(tab.id)}
                  className={`inline-flex items-center gap-2 min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 border-b-2 border-emerald-500 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Right HUD + Controls */}
          <div className="flex items-center gap-1.5">
            <div
              title="Chuỗi Streak"
              className="inline-flex items-center gap-1 min-h-[40px] px-2.5 rounded-xl bg-orange-500/15 text-orange-600 dark:text-orange-400 text-xs font-black border border-orange-500/20"
            >
              <Flame className="w-4 h-4 fill-current" />
              <span>{streak}</span>
            </div>

            <div
              title="Xu tích lũy"
              className="hidden sm:inline-flex items-center gap-1 min-h-[40px] px-2.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-black border border-amber-500/20"
            >
              <Coins className="w-4 h-4" />
              <span>{coins}</span>
            </div>

            <button
              onClick={() => switchTab('gacha')}
              title="Chìa khóa Gacha"
              className="inline-flex items-center gap-1 min-h-[40px] px-2.5 rounded-xl bg-yellow-400/25 hover:bg-yellow-400/35 text-yellow-800 dark:text-yellow-300 text-xs font-black border border-yellow-500/30 transition-colors"
            >
              <KeyRound className="w-4 h-4" />
              <span>{keys}</span>
            </button>

            <button
              onClick={toggleSfx}
              aria-label={sfxEnabled ? 'Tắt âm thanh SFX' : 'Bật âm thanh SFX'}
              title={sfxEnabled ? 'Tắt SFX' : 'Bật SFX'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-300/70 dark:hover:bg-slate-700 transition-colors"
            >
              {sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-rose-500" />}
            </button>

            <button
              onClick={() => {
                playSfx('pop', sfxEnabled);
                toggleDarkMode();
              }}
              aria-label={darkMode ? 'Chế độ sáng' : 'Chế độ tối'}
              title={darkMode ? 'Chế độ Sáng' : 'Chế độ Tối'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-300/70 dark:hover:bg-slate-700 transition-colors"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={() => {
                playSfx('pop', sfxEnabled);
                logoutUser();
              }}
              title="Đăng xuất"
              className="min-h-[44px] px-2.5 sm:px-3 flex items-center justify-center gap-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500 text-rose-600 dark:text-rose-400 hover:text-white text-xs font-extrabold transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden md:inline">Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>

      {/* Body Layout: Collapsible iPad Rail (768px - 1024px) + Main Content */}
      <div className="flex-1 flex w-full max-w-7xl mx-auto">
        <aside
          className={`hidden md:flex lg:hidden flex-col shrink-0 border-r-2 border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur py-4 px-2.5 gap-2 transition-all duration-200 ${
            railExpanded ? 'w-52' : 'w-[76px]'
          }`}
        >
          <button
            onClick={() => setRailExpanded((v) => !v)}
            title={railExpanded ? 'Thu gọn thanh điều hướng' : 'Mở rộng thanh điều hướng'}
            className="min-h-[44px] w-full flex items-center justify-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-xs mb-2"
          >
            {railExpanded ? <PanelLeftClose className="w-5 h-5" /> : <PanelLeftOpen className="w-5 h-5" />}
            {railExpanded && <span>Thu gọn</span>}
          </button>

          {NAV_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => switchTab(tab.id)}
                title={tab.label}
                className={`min-h-[48px] w-full flex items-center ${
                  railExpanded ? 'justify-start px-3.5 gap-3' : 'justify-center'
                } rounded-2xl text-xs font-extrabold transition-all ${
                  active
                    ? 'bg-emerald-500 text-white border-b-4 border-emerald-700 shadow-md'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {tab.icon}
                {railExpanded && <span className="truncate">{tab.label}</span>}
              </button>
            );
          })}
        </aside>

        <main key={currentUser.username} className="flex-1 min-w-0 px-3 sm:px-6 py-5 pb-24 md:pb-8">
          {activeTab === 'vocab' && (
            <VocabManager onLaunchGameWithSet={handleLaunchGameWithSet} />
          )}
          {activeTab === 'games' && (
            <GameArenaHub
              preselectedSetIds={preselectedSetIds}
              onClearPreselectedSets={() => setPreselectedSetIds(undefined)}
            />
          )}
          {activeTab === 'gacha' && <GachaVault />}
          {activeTab === 'teacher' && <TeacherCloudView />}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (< 768px) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 arcade-glass border-t-2 border-slate-200 dark:border-slate-800 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-4 gap-1">
        {NAV_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => switchTab(tab.id)}
              className={`min-h-[52px] flex flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-extrabold transition-all ${
                active
                  ? 'bg-emerald-500 text-white border-b-4 border-emerald-700 shadow'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {tab.icon}
              <span className="truncate">{tab.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Profile & Backup (.json) Modal */}
      <ProfileSettingsModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
      />
    </div>
  );
}
