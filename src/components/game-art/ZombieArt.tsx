import React from 'react';

export type ZombieVariant = 'walker' | 'brute' | 'imp';

interface ZombieSvgProps {
  variant: ZombieVariant;
  size?: number;
  hit?: boolean;
}

export const ZombieSvg: React.FC<ZombieSvgProps> = ({ variant, size = 72, hit = false }) => {
  if (variant === 'brute') {
    // Armored Heavy Brute
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        className={`animate-zombie-walk ${hit ? 'brightness-200' : ''}`}
      >
        <ellipse cx="50" cy="92" rx="28" ry="6" fill="rgba(0,0,0,0.45)" />
        {/* Heavy Legs */}
        <rect x="30" y="68" width="15" height="22" rx="5" fill="#334155" stroke="#0f172a" strokeWidth="3" />
        <rect x="55" y="68" width="15" height="22" rx="5" fill="#1e293b" stroke="#0f172a" strokeWidth="3" />
        {/* Hulking Armor Body */}
        <rect x="20" y="34" width="60" height="40" rx="12" fill="#475569" stroke="#0f172a" strokeWidth="3" />
        {/* Spiked Shoulder Pauldron */}
        <path d="M16 42 L6 30 L24 34 Z" fill="#94a3b8" stroke="#0f172a" strokeWidth="2.5" />
        <path d="M84 42 L94 30 L76 34 Z" fill="#94a3b8" stroke="#0f172a" strokeWidth="2.5" />
        {/* Glowing Core */}
        <rect x="40" y="48" width="20" height="12" rx="4" fill="#f97316" stroke="#0f172a" strokeWidth="2" />
        {/* Horned Iron Helmet */}
        <rect x="28" y="14" width="44" height="28" rx="10" fill="#64748b" stroke="#0f172a" strokeWidth="3" />
        <rect x="34" y="23" width="28" height="10" rx="4" fill="#0f172a" />
        <circle cx="42" cy="28" r="3.5" fill="#facc15" />
        <circle cx="54" cy="28" r="3.5" fill="#facc15" />
        {/* Reaching Gauntlet */}
        <rect x="8" y="46" width="20" height="12" rx="5" fill="#4d7c0f" stroke="#0f172a" strokeWidth="2.5" />
      </svg>
    );
  }

  if (variant === 'imp') {
    // Fast Winged Imp
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        className={`animate-float ${hit ? 'brightness-200' : ''}`}
      >
        <ellipse cx="50" cy="90" rx="18" ry="4" fill="rgba(0,0,0,0.35)" />
        {/* Bat Wings */}
        <path d="M55 44 L88 22 L84 46 L94 56 L62 56 Z" fill="#7e22ce" stroke="#0f172a" strokeWidth="2.5" />
        <path d="M46 44 L76 26 L72 48 Z" fill="#a855f7" opacity="0.6" />
        {/* Agile Body */}
        <ellipse cx="48" cy="54" rx="18" ry="20" fill="#9333ea" stroke="#0f172a" strokeWidth="3" />
        {/* Head & Horns */}
        <path d="M36 26 L26 10 L44 20 Z" fill="#f43f5e" stroke="#0f172a" strokeWidth="2.5" />
        <path d="M56 24 L66 10 L62 28 Z" fill="#f43f5e" stroke="#0f172a" strokeWidth="2.5" />
        <circle cx="46" cy="34" r="16" fill="#a855f7" stroke="#0f172a" strokeWidth="3" />
        {/* Menacing Eyes & Fang Grin */}
        <polygon points="35,31 44,34 37,37" fill="#fef08a" />
        <polygon points="51,31 46,34 53,37" fill="#fef08a" />
        <path d="M36 42 Q44 47 52 41" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
        {/* Speed Streaks */}
        <line x1="78" y1="68" x2="96" y2="68" stroke="#e879f9" strokeWidth="3" strokeLinecap="round" />
        <line x1="72" y1="76" x2="92" y2="76" stroke="#e879f9" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  // Walker Zombie (default)
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      className={`animate-zombie-walk ${hit ? 'brightness-200' : ''}`}
    >
      <ellipse cx="50" cy="92" rx="22" ry="5" fill="rgba(0,0,0,0.4)" />
      {/* Legs */}
      <rect x="37" y="68" width="11" height="22" rx="4" fill="#3f6212" stroke="#0f172a" strokeWidth="2.5" />
      <rect x="52" y="68" width="11" height="22" rx="4" fill="#365314" stroke="#0f172a" strokeWidth="2.5" />
      {/* Tattered Jacket */}
      <path
        d="M32 42 H66 L70 72 L58 68 L50 74 L40 68 L30 72 Z"
        fill="#475569"
        stroke="#0f172a"
        strokeWidth="2.5"
      />
      {/* Outstretched Zombie Arms pointing Left toward Castle */}
      <rect x="10" y="45" width="28" height="9" rx="4.5" fill="#84cc16" stroke="#0f172a" strokeWidth="2.5" />
      <rect x="16" y="54" width="24" height="8" rx="4" fill="#65a30d" stroke="#0f172a" strokeWidth="2.5" />
      {/* Head */}
      <rect x="32" y="16" width="34" height="30" rx="11" fill="#84cc16" stroke="#0f172a" strokeWidth="3" />
      {/* Stitch scar */}
      <path d="M48 20 L58 24 M51 19 L49 23 M55 21 L53 25" stroke="#1a2e05" strokeWidth="2" strokeLinecap="round" />
      {/* Glowing Toxic Eyes */}
      <circle cx="41" cy="31" r="4" fill="#0f172a" />
      <circle cx="40" cy="31" r="2" fill="#fde047" />
      <circle cx="53" cy="31" r="3.5" fill="#0f172a" />
      <circle cx="52" cy="31" r="1.8" fill="#fde047" />
      {/* Open Mouth */}
      <rect x="38" y="38" width="14" height="5" rx="2" fill="#1e293b" />
      <rect x="40" y="38" width="3" height="2.5" fill="#f8fafc" />
      <rect x="46" y="38" width="3" height="2.5" fill="#f8fafc" />
    </svg>
  );
};

interface CastleTurretSvgProps {
  aimAngle?: number; // degrees (-25 to +25)
  firing?: boolean;
  hpPercent?: number;
}

export const CastleTurretSvg: React.FC<CastleTurretSvgProps> = ({
  aimAngle = 0,
  firing = false,
  hpPercent = 100,
}) => {
  const shieldColor = hpPercent <= 35 ? '#f43f5e' : '#38bdf8';

  return (
    <svg width="116" height="320" viewBox="0 0 116 320" fill="none" className="h-full w-auto select-none">
      {/* Energy Shield Arc */}
      <path
        d="M84 12 C112 75 112 245 84 308"
        stroke={shieldColor}
        strokeWidth="5"
        strokeDasharray="10 6"
        opacity={hpPercent > 0 ? 0.85 : 0.15}
      />
      <path
        d="M80 18 C105 78 105 242 80 302"
        stroke={shieldColor}
        strokeWidth="12"
        opacity="0.16"
      />

      {/* Fortress Stone Base */}
      <rect x="0" y="8" width="76" height="304" fill="#1e293b" stroke="#0f172a" strokeWidth="3" />
      {/* Stone Brick Pattern */}
      <rect x="6" y="24" width="28" height="18" rx="3" fill="#334155" />
      <rect x="40" y="24" width="28" height="18" rx="3" fill="#334155" />
      <rect x="14" y="52" width="32" height="18" rx="3" fill="#334155" />
      <rect x="6" y="246" width="30" height="18" rx="3" fill="#334155" />
      <rect x="42" y="246" width="26" height="18" rx="3" fill="#334155" />
      <rect x="16" y="274" width="34" height="18" rx="3" fill="#334155" />

      {/* Crenellations / Battlements */}
      <rect x="68" y="16" width="14" height="36" rx="4" fill="#475569" stroke="#0f172a" strokeWidth="2.5" />
      <rect x="68" y="80" width="14" height="36" rx="4" fill="#475569" stroke="#0f172a" strokeWidth="2.5" />
      <rect x="68" y="204" width="14" height="36" rx="4" fill="#475569" stroke="#0f172a" strokeWidth="2.5" />
      <rect x="68" y="268" width="14" height="36" rx="4" fill="#475569" stroke="#0f172a" strokeWidth="2.5" />

      {/* Rotating Sci-Fi Plasma Cannon Mount */}
      <g transform={`rotate(${aimAngle} 46 160)`}>
        <circle cx="46" cy="160" r="24" fill="#0f172a" stroke="#38bdf8" strokeWidth="3" />
        <rect x="46" y="148" width="46" height="24" rx="6" fill="#475569" stroke="#0f172a" strokeWidth="3" />
        <rect x="52" y="154" width="34" height="12" rx="3" fill="#22d3ee" />
        <circle cx="46" cy="160" r="10" fill="#38bdf8" />
        {firing && (
          <polygon
            points="92,160 114,142 106,160 114,178"
            fill="#fde047"
          />
        )}
      </g>
    </svg>
  );
};

export const ExplosionVfxSvg: React.FC<{ size?: number; color?: string }> = ({
  size = 90,
  color = '#fbbf24',
}) => (
  <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
    <polygon
      points="50,4 61,32 92,24 72,49 95,72 64,68 54,96 40,69 10,76 28,50 8,26 38,32"
      fill={color}
      stroke="#fff"
      strokeWidth="3"
    />
    <circle cx="50" cy="50" r="18" fill="#ffffff" opacity="0.9" />
  </svg>
);
