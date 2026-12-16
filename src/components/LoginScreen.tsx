import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  LogIn,
  UserPlus,
  Eye,
  EyeOff,
  ArrowRight,
  Lock,
  User,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { useVocabStore } from '../store/useVocabStore';
import { authenticateUser, registerUser } from '../services/userStorage';
import { HeroSvg } from './game-art/HeroSprites';
import { GACHA_CATALOG } from '../data/sampleData';
import { playSfx, unlockAudioContext } from '../utils/sfx';
import { preloadVoices } from '../utils/tts';

const STARTER_AVATARS = GACHA_CATALOG.filter((i) => i.type === 'skin').slice(0, 4);

export const LoginScreen: React.FC = () => {
  const { setSessionUser, sfxEnabled } = useVocabStore();

  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [selectedSkin, setSelectedSkin] = useState('skin-scholar');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const switchTab = (next: 'login' | 'signup') => {
    playSfx('pop', sfxEnabled);
    setTab(next);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    unlockAudioContext();
    preloadVoices();
    setError('');
    setSubmitting(true);

    try {
      if (tab === 'login') {
        const res = await authenticateUser({ username, password });
        if (!res.ok) {
          playSfx('wrong', sfxEnabled);
          setError(res.error);
          return;
        }
        playSfx('start', sfxEnabled);
        setSessionUser(res.session);
      } else {
        const res = await registerUser({
          username,
          password,
          displayName,
          avatarSkinId: selectedSkin,
        });
        if (!res.ok) {
          playSfx('wrong', sfxEnabled);
          setError(res.error);
          return;
        }
        playSfx('levelup', sfxEnabled);
        setSessionUser(res.session);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh flex items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#064E3B] relative overflow-hidden">
      {/* Subtle Ambient Glow */}
      <div className="absolute -top-28 -left-28 w-96 h-96 rounded-full bg-emerald-500/20 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-28 -right-28 w-96 h-96 rounded-full bg-sky-500/20 blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="w-full max-w-md relative z-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-[2rem] border-2 border-white/40 dark:border-slate-700 border-b-[6px] border-b-slate-300 dark:border-b-slate-950 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
      >
        {/* Top Brand Header */}
        <div className="px-7 pt-7 pb-6 bg-gradient-to-br from-emerald-500 via-teal-600 to-sky-600 text-white text-center space-y-2.5">
          <div className="w-20 h-20 mx-auto rounded-3xl bg-white/15 backdrop-blur border-2 border-white/30 flex items-center justify-center shadow-lg">
            <HeroSvg skinId={tab === 'signup' ? selectedSkin : 'skin-scholar'} size={74} state="idle" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase tracking-wider mb-1">
              <Sparkles className="w-3 h-3" /> Gamified Vocabulary Arcade
            </div>
            <h1 className="text-2xl sm:text-3xl font-black font-display tracking-tight">
              BeSauce VocabQuest
            </h1>
            <p className="text-xs text-white/85 mt-0.5">
              Học từ vựng Tiếng Anh qua 11 Mini-Games & Rương Gacha
            </p>
          </div>
        </div>

        {/* Unified Auth Card Body */}
        <div className="p-6 sm:p-7 space-y-5">
          {/* 2 Standard Tabs: Đăng Nhập / Đăng Ký */}
          <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => switchTab('login')}
              className={`min-h-[44px] rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 transition-all ${
                tab === 'login'
                  ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <LogIn className="w-4 h-4" /> Đăng Nhập
            </button>
            <button
              type="button"
              onClick={() => switchTab('signup')}
              className={`min-h-[44px] rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 transition-all ${
                tab === 'signup'
                  ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <UserPlus className="w-4 h-4" /> Đăng Ký
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username */}
            <div>
              <label className="text-xs font-extrabold text-slate-600 dark:text-slate-300 block mb-1.5">
                Tên đăng nhập
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Nhập tên đăng nhập (vd: minhanh)"
                  className="w-full min-h-[48px] pl-10 pr-4 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-bold outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="text-xs font-extrabold text-slate-600 dark:text-slate-300 block mb-1.5">
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={tab === 'login' ? 'Nhập mật khẩu của bạn' : 'Tạo mật khẩu (tối thiểu 4 ký tự)'}
                  className="w-full min-h-[48px] pl-10 pr-12 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-bold outline-none focus:border-emerald-500 transition-colors"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Extra fields on Sign Up */}
            {tab === 'signup' && (
              <>
                <div>
                  <label className="text-xs font-extrabold text-slate-600 dark:text-slate-300 block mb-1.5">
                    Họ và tên <span className="font-normal text-slate-400">(tùy chọn)</span>
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="VD: Nguyễn Minh Anh"
                    className="w-full min-h-[48px] px-4 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-bold outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="text-xs font-extrabold text-slate-600 dark:text-slate-300 block mb-2">
                    Chọn nhân vật đại diện
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {STARTER_AVATARS.map((skin) => (
                      <button
                        type="button"
                        key={skin.id}
                        onClick={() => {
                          playSfx('pop', sfxEnabled);
                          setSelectedSkin(skin.id);
                        }}
                        className={`p-2 rounded-2xl border-2 flex flex-col items-center gap-1 transition-all ${
                          selectedSkin === skin.id
                            ? 'border-emerald-500 bg-emerald-500/10 scale-105 shadow-sm'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                        }`}
                      >
                        <HeroSvg skinId={skin.id} size={46} />
                        <span className="text-[10px] font-extrabold truncate w-full text-center">
                          {skin.name.split(' ')[0]}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Error Banner */}
            {error && (
              <div className="flex items-start gap-2 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 text-xs font-bold">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={submitting}
              className="btn-tactile-emerald w-full py-3.5 text-base"
            >
              {tab === 'login' ? 'Đăng Nhập' : 'Tạo Tài Khoản & Bắt Đầu'}
              <ArrowRight className="w-5 h-5" />
            </button>
          </form>

          {/* Subtle footer switch */}
          <div className="text-center text-xs text-slate-500 dark:text-slate-400">
            {tab === 'login' ? (
              <>
                Chưa có tài khoản?{' '}
                <button
                  type="button"
                  onClick={() => switchTab('signup')}
                  className="font-extrabold text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  Đăng ký ngay
                </button>
              </>
            ) : (
              <>
                Đã có tài khoản?{' '}
                <button
                  type="button"
                  onClick={() => switchTab('login')}
                  className="font-extrabold text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  Đăng nhập
                </button>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
