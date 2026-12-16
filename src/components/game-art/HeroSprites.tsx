import React from 'react';

interface HeroSvgProps {
  skinId?: string;
  size?: number;
  state?: 'idle' | 'attack' | 'run' | 'jump' | 'hurt';
  className?: string;
}

const SKIN_PALETTES: Record<
  string,
  {
    primary: string;
    secondary: string;
    accent: string;
    visor: string;
    weapon: 'sword' | 'katana' | 'staff' | 'blaster' | 'greatsword' | 'cannon';
  }
> = {
  'skin-scholar': {
    primary: '#38bdf8',
    secondary: '#1d4ed8',
    accent: '#fbbf24',
    visor: '#e0f2fe',
    weapon: 'sword',
  },
  'skin-cyber-ninja': {
    primary: '#312e81',
    secondary: '#1e1b4b',
    accent: '#22d3ee',
    visor: '#67e8f9',
    weapon: 'katana',
  },
  'skin-mage': {
    primary: '#9333ea',
    secondary: '#581c87',
    accent: '#f472b6',
    visor: '#fde047',
    weapon: 'staff',
  },
  'skin-astronaut': {
    primary: '#e2e8f0',
    secondary: '#475569',
    accent: '#38bdf8',
    visor: '#f59e0b',
    weapon: 'blaster',
  },
  'skin-dragon-slayer': {
    primary: '#dc2626',
    secondary: '#7f1d1d',
    accent: '#fbbf24',
    visor: '#fef08a',
    weapon: 'greatsword',
  },
  'skin-mecha': {
    primary: '#10b981',
    secondary: '#065f46',
    accent: '#34d399',
    visor: '#a7f3d0',
    weapon: 'cannon',
  },
};

export const HeroSvg: React.FC<HeroSvgProps> = ({
  skinId = 'skin-scholar',
  size = 110,
  state = 'idle',
  className = '',
}) => {
  const p = SKIN_PALETTES[skinId] ?? SKIN_PALETTES['skin-scholar'];
  const animClass =
    state === 'idle'
      ? 'animate-hero-breathe'
      : state === 'run'
      ? 'animate-zombie-walk'
      : '';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${animClass} ${state === 'hurt' ? 'brightness-200' : ''} ${className}`}
    >
      {/* Ground Shadow */}
      <ellipse cx="56" cy="110" rx="30" ry="6" fill="rgba(15,23,42,0.35)" />

      {/* Cape / Thruster Back Layer */}
      {skinId === 'skin-astronaut' ? (
        <g>
          <rect x="22" y="48" width="16" height="30" rx="6" fill="#64748b" stroke="#0f172a" strokeWidth="2.5" />
          <path d="M26 78 L23 94 L30 86 L34 95 L35 78 Z" fill="#38bdf8" opacity="0.85" />
        </g>
      ) : (
        <path
          d="M36 52 C20 62 16 82 22 96 L44 86 Z"
          fill={p.secondary}
          stroke="#0f172a"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}

      {/* Legs */}
      <rect
        x="40"
        y="80"
        width="12"
        height="24"
        rx="6"
        fill={p.secondary}
        stroke="#0f172a"
        strokeWidth="2.5"
        transform={state === 'run' ? 'rotate(14 46 82)' : state === 'jump' ? 'rotate(-20 46 82)' : undefined}
      />
      <rect
        x="58"
        y="80"
        width="12"
        height="24"
        rx="6"
        fill={p.primary}
        stroke="#0f172a"
        strokeWidth="2.5"
        transform={state === 'run' ? 'rotate(-18 64 82)' : state === 'jump' ? 'rotate(24 64 82)' : undefined}
      />

      {/* Torso Armor */}
      <rect
        x="35"
        y="48"
        width="40"
        height="36"
        rx="12"
        fill={p.primary}
        stroke="#0f172a"
        strokeWidth="3"
      />
      {/* Chest Core / Emblem */}
      <polygon
        points="55,56 63,65 55,74 47,65"
        fill={p.accent}
        stroke="#0f172a"
        strokeWidth="2"
      />

      {/* Head / Helmet */}
      <g>
        {skinId === 'skin-mage' && (
          <path
            d="M30 28 L55 4 L80 28 Z"
            fill={p.secondary}
            stroke="#0f172a"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
        {skinId === 'skin-dragon-slayer' && (
          <>
            <path d="M34 26 L20 10 L38 18 Z" fill={p.accent} stroke="#0f172a" strokeWidth="2.5" />
            <path d="M76 26 L90 10 L72 18 Z" fill={p.accent} stroke="#0f172a" strokeWidth="2.5" />
          </>
        )}
        {skinId === 'skin-scholar' && (
          <path d="M48 16 C52 4 64 4 66 18 Z" fill={p.accent} stroke="#0f172a" strokeWidth="2.5" />
        )}
        {skinId === 'skin-mecha' && (
          <>
            <line x1="55" y1="16" x2="55" y2="5" stroke={p.accent} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="55" cy="5" r="3.5" fill="#fef08a" />
          </>
        )}

        <rect
          x="33"
          y="16"
          width="44"
          height="35"
          rx="14"
          fill={p.primary}
          stroke="#0f172a"
          strokeWidth="3"
        />
        {/* Visor / Face */}
        <rect
          x="41"
          y="25"
          width="32"
          height="16"
          rx="7"
          fill="#0f172a"
        />
        {/* Glowing Eyes */}
        <ellipse cx="51" cy="33" rx="3.5" ry="4" fill={p.visor} />
        <ellipse cx="64" cy="33" rx="3.5" ry="4" fill={p.visor} />
        {/* Visor shine */}
        <path d="M45 28 L55 28" stroke="rgba(255,255,255,0.5)" strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* Weapon Arm (swings forward on attack) */}
      <g
        transform={
          state === 'attack'
            ? 'rotate(38 74 62) translate(8, -4)'
            : 'rotate(-8 74 62)'
        }
      >
        <rect x="69" y="54" width="16" height="11" rx="5.5" fill={p.secondary} stroke="#0f172a" strokeWidth="2.5" />

        {p.weapon === 'staff' ? (
          <g>
            <line x1="84" y1="22" x2="84" y2="88" stroke="#78350f" strokeWidth="5" strokeLinecap="round" />
            <circle cx="84" cy="18" r="9" fill={p.accent} stroke="#0f172a" strokeWidth="2.5" />
            <circle cx="84" cy="18" r="4" fill="#fff" opacity="0.85" />
          </g>
        ) : p.weapon === 'blaster' || p.weapon === 'cannon' ? (
          <g>
            <rect x="78" y="48" width="28" height="14" rx="4" fill="#334155" stroke="#0f172a" strokeWidth="2.5" />
            <rect x="102" y="51" width="8" height="8" rx="2" fill={p.accent} />
          </g>
        ) : (
          <g>
            {/* Sword / Katana / Greatsword */}
            <path
              d={
                p.weapon === 'greatsword'
                  ? 'M82 58 L108 14 L114 22 L90 62 Z'
                  : 'M82 58 L108 20 L111 24 L87 60 Z'
              }
              fill={p.weapon === 'greatsword' ? '#fb923c' : p.weapon === 'katana' ? '#22d3ee' : '#e2e8f0'}
              stroke="#0f172a"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <rect x="77" y="55" width="14" height="5" rx="2" fill={p.accent} stroke="#0f172a" strokeWidth="2" />
          </g>
        )}
      </g>

      {/* Attack Slash Arc VFX */}
      {state === 'attack' && (
        <path
          d="M92 14 C116 32 118 68 94 92"
          stroke={p.accent}
          strokeWidth="6"
          strokeLinecap="round"
          opacity="0.9"
        />
      )}
    </svg>
  );
};
