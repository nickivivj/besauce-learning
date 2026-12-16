import React from 'react';

export type BossType = 'cyber-dragon' | 'shadow-golem' | 'void-sorcerer';

interface BossMonsterSvgProps {
  type: BossType;
  size?: number;
  hitFlash?: boolean;
  attacking?: boolean;
}

export const BossMonsterSvg: React.FC<BossMonsterSvgProps> = ({
  type,
  size = 155,
  hitFlash = false,
  attacking = false,
}) => {
  const filterClass = hitFlash
    ? 'brightness-[4] contrast-200'
    : 'drop-shadow-[0_12px_20px_rgba(0,0,0,0.5)]';

  if (type === 'shadow-golem') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 160 160"
        fill="none"
        className={`transition-all duration-150 ${filterClass}`}
      >
        <ellipse cx="80" cy="148" rx="52" ry="9" fill="rgba(0,0,0,0.45)" />
        {/* Floating Obsidian Shoulders */}
        <polygon points="20,56 46,36 52,78 16,84" fill="#312e81" stroke="#0f172a" strokeWidth="3.5" />
        <polygon points="140,56 114,36 108,78 144,84" fill="#312e81" stroke="#0f172a" strokeWidth="3.5" />
        {/* Main Rock Torso */}
        <polygon points="48,44 112,44 122,116 80,134 38,116" fill="#1e1b4b" stroke="#0f172a" strokeWidth="4" />
        {/* Glowing Arcane Rune Core */}
        <polygon points="80,62 98,84 80,108 62,84" fill="#a855f7" stroke="#f0abfc" strokeWidth="3" />
        <circle cx="80" cy="84" r="9" fill="#ffffff" />
        {/* Cracked Head Crown */}
        <polygon points="56,22 80,10 104,22 98,50 62,50" fill="#334155" stroke="#0f172a" strokeWidth="3.5" />
        <rect x="64" y="30" width="32" height="10" rx="4" fill="#0f172a" />
        <circle cx="72" cy="35" r="4" fill="#f43f5e" />
        <circle cx="88" cy="35" r="4" fill="#f43f5e" />
        {/* Massive Fists */}
        <rect
          x={attacking ? '0' : '8'}
          y="92"
          width="32"
          height="32"
          rx="8"
          fill="#475569"
          stroke="#c084fc"
          strokeWidth="3"
        />
        <rect x="120" y="92" width="32" height="32" rx="8" fill="#475569" stroke="#c084fc" strokeWidth="3" />
      </svg>
    );
  }

  if (type === 'void-sorcerer') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 160 160"
        fill="none"
        className={`animate-float transition-all duration-150 ${filterClass}`}
      >
        {/* Arcane Levitation Ring */}
        <ellipse cx="80" cy="142" rx="48" ry="10" stroke="#38bdf8" strokeWidth="3" strokeDasharray="8 6" />
        {/* Orbiting Void Orbs */}
        <circle cx="24" cy="54" r="10" fill="#c084fc" stroke="#fff" strokeWidth="2.5" />
        <circle cx="136" cy="54" r="10" fill="#38bdf8" stroke="#fff" strokeWidth="2.5" />
        {/* Flowing Robe */}
        <path
          d="M52 54 L108 54 L126 134 L102 124 L80 138 L58 124 L34 134 Z"
          fill="#1e1b4b"
          stroke="#0f172a"
          strokeWidth="3.5"
        />
        <path d="M68 58 L92 58 L86 122 L74 122 Z" fill="#4c1d95" />
        {/* Hooded Lich Head */}
        <path d="M46 56 C46 18 114 18 114 56 L102 68 L58 68 Z" fill="#312e81" stroke="#0f172a" strokeWidth="3.5" />
        <ellipse cx="80" cy="48" rx="22" ry="18" fill="#090d1a" />
        {/* Piercing Cyan Eyes */}
        <polygon points="66,44 77,48 68,52" fill="#22d3ee" />
        <polygon points="94,44 83,48 92,52" fill="#22d3ee" />
        {/* Floating Crown Horns */}
        <path d="M60 22 L50 6 L72 18 Z" fill="#f59e0b" stroke="#0f172a" strokeWidth="2.5" />
        <path d="M100 22 L110 6 L88 18 Z" fill="#f59e0b" stroke="#0f172a" strokeWidth="2.5" />
      </svg>
    );
  }

  // Cyber Dragon (default)
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 160 160"
      fill="none"
      className={`transition-all duration-150 ${filterClass}`}
    >
      <ellipse cx="84" cy="148" rx="54" ry="8" fill="rgba(0,0,0,0.45)" />
      {/* Armored Cyber Wings */}
      <path
        d="M84 62 L152 16 L144 68 L156 96 L104 92 Z"
        fill="#991b1b"
        stroke="#0f172a"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M96 66 L142 32 L134 66 Z" fill="#f97316" opacity="0.65" />
      {/* Dragon Body & Tail */}
      <path
        d="M54 68 C54 44 108 44 114 80 C118 106 138 122 152 118 C134 140 94 140 76 132 C54 122 48 96 54 68 Z"
        fill="#dc2626"
        stroke="#0f172a"
        strokeWidth="3.5"
      />
      {/* Belly Plates & Cyber Core */}
      <path d="M64 82 H96 M62 96 H98 M66 110 H96" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" />
      <circle cx="80" cy="72" r="9" fill="#38bdf8" stroke="#0f172a" strokeWidth="2.5" />

      {/* Fierce Dragon Head Facing Left */}
      <g transform={attacking ? 'translate(-12, 2)' : undefined}>
        <path
          d="M22 46 L56 26 L88 34 L82 64 L36 68 L14 58 Z"
          fill="#ef4444"
          stroke="#0f172a"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Horns */}
        <path d="M68 28 L94 8 L82 34 Z" fill="#fbbf24" stroke="#0f172a" strokeWidth="2.5" />
        <path d="M54 28 L72 10 L66 32 Z" fill="#f59e0b" stroke="#0f172a" strokeWidth="2.5" />
        {/* Cyber Eye */}
        <polygon points="38,44 54,40 50,51" fill="#fef08a" stroke="#0f172a" strokeWidth="2" />
        {/* Fire Breath on Attack */}
        {attacking && (
          <path
            d="M16 58 L-8 46 L0 58 L-10 72 L16 64 Z"
            fill="#fb923c"
          />
        )}
      </g>
    </svg>
  );
};

export const BattleBackdropSvg: React.FC<{ theme: 'dungeon' | 'forest' }> = ({ theme }) => {
  if (theme === 'forest') {
    return (
      <svg
        viewBox="0 0 800 320"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <defs>
          <linearGradient id="forestSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="55%" stopColor="#1e1b4b" />
            <stop offset="100%" stopColor="#064e3b" />
          </linearGradient>
        </defs>
        <rect width="800" height="320" fill="url(#forestSky)" />
        {/* Glowing Full Moon */}
        <circle cx="400" cy="84" r="46" fill="#fef3c7" opacity="0.9" />
        <circle cx="400" cy="84" r="68" fill="#fde68a" opacity="0.16" />
        {/* Silhouette Pines */}
        <path d="M0 240 L55 120 L110 240 Z M80 240 L150 96 L220 240 Z M580 240 L650 100 L720 240 Z M680 240 L745 128 L810 240 Z" fill="#064e3b" opacity="0.7" />
        {/* Mystical Floor Platform */}
        <rect x="0" y="240" width="800" height="80" fill="#022c22" />
        <ellipse cx="220" cy="264" rx="95" ry="18" fill="#10b981" opacity="0.25" />
        <ellipse cx="590" cy="264" rx="115" ry="20" fill="#a855f7" opacity="0.28" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 800 320"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full pointer-events-none"
    >
      <defs>
        <linearGradient id="dungeonBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#14081e" />
          <stop offset="65%" stopColor="#3b0764" />
          <stop offset="100%" stopColor="#450a0a" />
        </linearGradient>
      </defs>
      <rect width="800" height="320" fill="url(#dungeonBg)" />
      {/* Stone Pillars */}
      <rect x="40" y="0" width="52" height="250" fill="#1e1b4b" opacity="0.6" />
      <rect x="708" y="0" width="52" height="250" fill="#1e1b4b" opacity="0.6" />
      {/* Wall Torches */}
      <circle cx="150" cy="110" r="24" fill="#f97316" opacity="0.22" />
      <path d="M146 116 L150 98 L154 116 Z" fill="#fbbf24" />
      <circle cx="650" cy="110" r="24" fill="#f97316" opacity="0.22" />
      <path d="M646 116 L650 98 L654 116 Z" fill="#fbbf24" />
      {/* Dungeon Floor & Lava Cracks */}
      <rect x="0" y="242" width="800" height="78" fill="#18181b" />
      <path d="M0 242 H800" stroke="#f97316" strokeWidth="3" opacity="0.55" />
      <ellipse cx="215" cy="268" rx="95" ry="18" fill="#38bdf8" opacity="0.22" />
      <ellipse cx="590" cy="268" rx="115" ry="20" fill="#ef4444" opacity="0.26" />
    </svg>
  );
};
