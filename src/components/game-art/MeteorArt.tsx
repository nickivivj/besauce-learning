import React from 'react';

interface MeteorSvgProps {
  danger?: boolean;
  size?: number;
}

export const MeteorSvg: React.FC<MeteorSvgProps> = ({ danger = false, size = 54 }) => {
  const flameOuter = danger ? '#f43f5e' : '#f97316';
  const flameInner = danger ? '#fde047' : '#fef08a';

  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 64 80" fill="none" className="drop-shadow-[0_0_12px_rgba(249,115,22,0.75)]">
      {/* Fiery Trail Upwards */}
      <path
        d="M32 2 C22 18 14 28 16 44 C18 54 46 54 48 44 C50 28 42 18 32 2 Z"
        fill={flameOuter}
        opacity="0.88"
      />
      <path
        d="M32 14 C25 26 22 34 24 44 C26 50 38 50 40 44 C42 34 39 26 32 14 Z"
        fill={flameInner}
      />
      {/* Asteroid Rock Core */}
      <polygon
        points="32,32 48,40 50,58 38,70 22,68 14,54 18,38"
        fill="#334155"
        stroke={flameOuter}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Glowing Molten Cracks */}
      <path d="M24 44 L34 52 L42 46 M34 52 L31 62" stroke={flameInner} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="24" cy="56" r="3.5" fill="#1e293b" />
      <circle cx="40" cy="58" r="2.5" fill="#1e293b" />
    </svg>
  );
};

export const SpaceTurretSvg: React.FC<{ firing?: boolean }> = ({ firing = false }) => (
  <svg width="96" height="58" viewBox="0 0 96 58" fill="none">
    <path d="M12 56 L24 28 H72 L84 56 Z" fill="#1e293b" stroke="#38bdf8" strokeWidth="2.5" />
    <rect x="34" y="10" width="10" height="24" rx="4" fill="#38bdf8" stroke="#0f172a" strokeWidth="2" />
    <rect x="52" y="10" width="10" height="24" rx="4" fill="#38bdf8" stroke="#0f172a" strokeWidth="2" />
    <circle cx="48" cy="38" r="10" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="2" />
    {firing && (
      <>
        <circle cx="39" cy="8" r="7" fill="#fef08a" />
        <circle cx="57" cy="8" r="7" fill="#fef08a" />
      </>
    )}
  </svg>
);
