import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  KeyRound,
  Coins,
  Flame,
  Sparkles,
  Rocket,
  Check,
  Lock,
  Award,
  ShoppingBag,
} from 'lucide-react';
import { useVocabStore } from '../store/useVocabStore';
import { GACHA_CATALOG } from '../data/sampleData';
import { CollectibleItem, CollectibleType, Rarity, getWordStatus } from '../types';
import { playSfx } from '../utils/sfx';
import { HeroSvg } from './game-art/HeroSprites';

const RARITY_STYLES: Record<Rarity, { label: string; border: string; badge: string }> = {
  common: {
    label: 'Thường',
    border: 'border-slate-300 dark:border-slate-700',
    badge: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  rare: {
    label: 'Hiếm',
    border: 'border-sky-400',
    badge: 'bg-sky-500/15 text-sky-600 dark:text-sky-300',
  },
  epic: {
    label: 'Sử Thi',
    border: 'border-purple-500',
    badge: 'bg-purple-500/15 text-purple-600 dark:text-purple-300',
  },
  legendary: {
    label: 'Huyền Thoại',
    border: 'border-amber-400 shadow-amber-500/20',
    badge: 'bg-amber-400 text-slate-950',
  },
};

export const GachaVault: React.FC = () => {
  const {
    currentUser,
    words,
    streak,
    xp,
    coins,
    keys,
    globalCombo,
    boosterCharges,
    activeBoosterGamesLeft,
    inventory,
    equippedSkinId,
    equippedPetId,
    equippedBadgeIds,
    sfxEnabled,
    openGachaChest,
    buyKeyWithCoins,
    activateBooster,
    equipSkin,
    equipPet,
    toggleEquipBadge,
  } = useVocabStore();

  const [isOpening, setIsOpening] = useState(false);
  const [dropResult, setDropResult] = useState<{
    item: CollectibleItem;
    isDuplicate: boolean;
    refundCoins: number;
  } | null>(null);
  const [vaultTab, setVaultTab] = useState<CollectibleType>('skin');

  const stats = useMemo(() => {
    const total = words.length;
    const mastered = words.filter((w) => getWordStatus(w) === 'mastered').length;
    const level = Math.floor(xp / 300) + 1;
    const levelProgress = Math.round(((xp % 300) / 300) * 100);
    return { total, mastered, level, levelProgress };
  }, [words, xp]);

  const equippedSkin = GACHA_CATALOG.find((i) => i.id === equippedSkinId) ?? GACHA_CATALOG[0];
  const equippedPet = GACHA_CATALOG.find((i) => i.id === equippedPetId);
  const equippedBadges = GACHA_CATALOG.filter((i) => equippedBadgeIds.includes(i.id));

  const handleOpenChest = () => {
    if (keys < 1 || isOpening) return;
    setIsOpening(true);
    setDropResult(null);

    setTimeout(() => {
      const res = openGachaChest();
      setIsOpening(false);
      if (res) {
        setDropResult(res);
        playSfx('chest', sfxEnabled);
        confetti({
          particleCount: res.item.rarity === 'legendary' ? 140 : 80,
          spread: 80,
          origin: { y: 0.55 },
        });
      }
    }, 850);
  };

  const tabItems = useMemo(
    () => GACHA_CATALOG.filter((item) => item.type === vaultTab),
    [vaultTab]
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Hero Profile Card with Custom SVG Hero */}
        <div className="lg:col-span-5 arcade-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`w-24 h-24 rounded-3xl bg-gradient-to-br ${equippedSkin.color} flex items-center justify-center shadow-lg relative shrink-0 border-b-4 border-black/25`}
            >
              <HeroSvg skinId={equippedSkinId} size={86} state="idle" />
              {equippedPet && (
                <span
                  title={equippedPet.viName}
                  className="absolute -bottom-2 -right-2 w-9 h-9 rounded-2xl bg-white dark:bg-slate-800 shadow-md flex items-center justify-center text-xl border-2 border-slate-200 dark:border-slate-700"
                >
                  {equippedPet.emoji}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  LEVEL {stats.level}
                </span>
                <span className="text-xs font-extrabold text-slate-400">{xp} XP</span>
              </div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white mt-0.5 truncate">
                {currentUser?.displayName || equippedSkin.viName}
              </h2>
              <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                {equippedSkin.viName}
              </div>
              <div className="mt-2 h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 to-sky-500"
                  style={{ width: `${stats.levelProgress}%` }}
                />
              </div>
              {equippedBadges.length > 0 && (
                <div className="flex flex-wrap items-center gap-1 mt-2">
                  {equippedBadges.map((b) => (
                    <span
                      key={b.id}
                      className="px-2 py-0.5 rounded-lg bg-amber-500/15 text-[11px] font-extrabold text-amber-700 dark:text-amber-300"
                    >
                      {b.emoji} {b.viName}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
            <div className="p-2.5 rounded-2xl bg-orange-500/10">
              <div className="text-lg font-black text-orange-600 dark:text-orange-400 flex items-center justify-center gap-1">
                <Flame className="w-4 h-4 fill-current" /> {streak}
              </div>
              <div className="text-[11px] font-bold text-slate-500">Streak</div>
            </div>
            <div className="p-2.5 rounded-2xl bg-emerald-500/10">
              <div className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                {stats.mastered}/{stats.total}
              </div>
              <div className="text-[11px] font-bold text-slate-500">Đã thuộc</div>
            </div>
            <div className="p-2.5 rounded-2xl bg-amber-500/10">
              <div className="text-lg font-black text-amber-600 dark:text-amber-400">
                {inventory.length}/{GACHA_CATALOG.length - 1}
              </div>
              <div className="text-[11px] font-bold text-slate-500">Sưu tầm</div>
            </div>
          </div>
        </div>

        {/* Gacha Treasure Chest Machine */}
        <div className="lg:col-span-7 rounded-[2rem] p-6 bg-gradient-to-br from-amber-500 via-orange-500 to-rose-600 text-white border-b-[6px] border-rose-900 shadow-xl relative overflow-hidden flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/20 text-[11px] font-black uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" /> Rương Kho Báu Gacha
              </span>
              <h2 className="text-2xl sm:text-3xl font-black font-display mt-1">
                Mở Rương Săn Skin SVG & Pet!
              </h2>
              <p className="text-xs sm:text-sm text-white/90 mt-0.5">
                5 câu đúng liên tiếp ở bất kỳ game nào = +1 Chìa Khóa Vàng ({globalCombo}/5).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="px-3.5 py-2 rounded-2xl bg-black/25 font-black text-sm flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-yellow-300" /> {keys}
              </div>
              <div className="px-3.5 py-2 rounded-2xl bg-black/25 font-black text-sm flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-amber-200" /> {coins}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-5 py-1">
            {/* Custom SVG Treasure Chest */}
            <motion.div
              animate={
                isOpening
                  ? { rotate: [-10, 10, -14, 14, -8, 8, 0], scale: [1, 1.15, 0.95, 1.2, 1] }
                  : { y: [0, -6, 0] }
              }
              transition={{ duration: isOpening ? 0.8 : 2.2, repeat: isOpening ? 0 : Infinity }}
              className="cursor-pointer select-none"
              onClick={handleOpenChest}
            >
              <svg width="118" height="104" viewBox="0 0 120 106" fill="none" className="drop-shadow-2xl">
                <ellipse cx="60" cy="96" rx="46" ry="8" fill="rgba(0,0,0,0.3)" />
                <rect x="14" y="42" width="92" height="50" rx="12" fill="#92400e" stroke="#451a03" strokeWidth="4" />
                <path d="M14 46 C14 18 106 18 106 46 Z" fill="#b45309" stroke="#451a03" strokeWidth="4" />
                <rect x="26" y="24" width="12" height="68" fill="#fbbf24" stroke="#451a03" strokeWidth="3" />
                <rect x="82" y="24" width="12" height="68" fill="#fbbf24" stroke="#451a03" strokeWidth="3" />
                <rect x="49" y="40" width="22" height="24" rx="6" fill="#fde047" stroke="#451a03" strokeWidth="3.5" />
                <circle cx="60" cy="51" r="4" fill="#451a03" />
              </svg>
            </motion.div>

            <div className="flex-1 w-full space-y-3">
              <button
                disabled={keys < 1 || isOpening}
                onClick={handleOpenChest}
                className="btn-tactile w-full py-4 bg-white text-orange-600 border-orange-200 hover:bg-amber-50 text-base shadow-xl"
              >
                <KeyRound className="w-5 h-5" />
                {isOpening
                  ? 'Đang mở rương...'
                  : keys > 0
                  ? 'Mở Rương Kho Báu (1 Chìa khóa)'
                  : 'Hết Chìa Khóa — Chơi game để kiếm!'}
              </button>

              <button
                disabled={coins < 100}
                onClick={() => {
                  if (buyKeyWithCoins()) playSfx('coin', sfxEnabled);
                }}
                className="w-full min-h-[44px] px-4 rounded-xl bg-black/25 hover:bg-black/35 disabled:opacity-40 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" /> Đổi 100 Xu lấy 1 Chìa Khóa Vàng
              </button>
            </div>
          </div>

          <AnimatePresence>
            {dropResult && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-4 rounded-2xl bg-white text-slate-900 shadow-2xl flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${dropResult.item.color} flex items-center justify-center text-3xl shadow shrink-0`}
                  >
                    {dropResult.item.type === 'skin' ? (
                      <HeroSvg skinId={dropResult.item.id} size={50} />
                    ) : (
                      dropResult.item.emoji
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          RARITY_STYLES[dropResult.item.rarity].badge
                        }`}
                      >
                        {RARITY_STYLES[dropResult.item.rarity].label}
                      </span>
                      {dropResult.isDuplicate && (
                        <span className="text-xs font-extrabold text-amber-600">
                          Đã có → Hoàn +{dropResult.refundCoins} Xu!
                        </span>
                      )}
                    </div>
                    <div className="font-black text-base">{dropResult.item.viName}</div>
                    <div className="text-xs text-slate-500">{dropResult.item.description}</div>
                  </div>
                </div>
                <button
                  onClick={() => setDropResult(null)}
                  className="btn-tactile-slate text-xs min-h-[40px] px-3.5"
                >
                  Tuyệt!
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Vault Inventory */}
      <div className="arcade-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-xl font-black font-display flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500" /> Kho Vật Phẩm Sưu Tầm
          </h3>

          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl">
            {(
              [
                ['skin', 'Skin Chiến Binh'],
                ['pet', 'Thú Cưng'],
                ['badge', 'Huy Hiệu'],
                ['booster', 'Thẻ Boost 2x'],
              ] as const
            ).map(([t, label]) => (
              <button
                key={t}
                onClick={() => {
                  playSfx('pop', sfxEnabled);
                  setVaultTab(t);
                }}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-extrabold transition-all ${
                  vaultTab === t
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tabItems.map((item) => {
            const rarity = RARITY_STYLES[item.rarity];
            const owned = item.type === 'booster' ? boosterCharges > 0 : inventory.includes(item.id);
            const isEquipped =
              (item.type === 'skin' && equippedSkinId === item.id) ||
              (item.type === 'pet' && equippedPetId === item.id) ||
              (item.type === 'badge' && equippedBadgeIds.includes(item.id));

            return (
              <div
                key={item.id}
                className={`rounded-2xl border-2 border-b-4 p-4 flex flex-col justify-between gap-3 transition-all ${
                  owned
                    ? `${rarity.border} bg-white dark:bg-slate-950/60 shadow-sm`
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/30 opacity-75'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center text-3xl shrink-0 ${
                      owned ? '' : 'grayscale opacity-50'
                    }`}
                  >
                    {item.type === 'skin' ? <HeroSvg skinId={item.id} size={58} /> : item.emoji}
                  </div>
                  <div className="min-w-0">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${rarity.badge}`}
                    >
                      {rarity.label}
                    </span>
                    <div className="font-black text-sm text-slate-900 dark:text-white mt-1">
                      {item.viName}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {item.description}
                    </p>
                  </div>
                </div>

                {item.type === 'booster' ? (
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                      Kho: {boosterCharges} • Đang dùng: {activeBoosterGamesLeft} ván
                    </span>
                    <button
                      disabled={boosterCharges < 1}
                      onClick={() => {
                        if (activateBooster()) playSfx('levelup', sfxEnabled);
                      }}
                      className="btn-tactile-emerald text-xs min-h-[40px] px-3.5"
                    >
                      <Rocket className="w-3.5 h-3.5" /> Kích hoạt
                    </button>
                  </div>
                ) : owned ? (
                  <button
                    onClick={() => {
                      if (item.type === 'skin') equipSkin(item.id);
                      if (item.type === 'pet') equipPet(item.id);
                      if (item.type === 'badge') toggleEquipBadge(item.id);
                      playSfx('pop', sfxEnabled);
                    }}
                    className={
                      isEquipped
                        ? 'btn-tactile-emerald w-full text-xs'
                        : 'btn-tactile-slate w-full text-xs'
                    }
                  >
                    {isEquipped ? (
                      <>
                        <Check className="w-4 h-4" /> Đang trang bị
                      </>
                    ) : (
                      'Trang bị ngay'
                    )}
                  </button>
                ) : (
                  <div className="min-h-[44px] w-full rounded-xl bg-slate-200/70 dark:bg-slate-800/70 text-slate-500 text-xs font-extrabold flex items-center justify-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    {item.unlockSource === 'boss' ? 'Hạ Boss hoặc mở Rương' : 'Mở Rương Gacha'}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
