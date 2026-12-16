import React from 'react';

export const RunnerParallaxBg: React.FC = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
    {/* Sky Gradient */}
    <div className="absolute inset-0 bg-gradient-to-b from-[#0b1026] via-[#1e1b4b] to-[#311042]" />

    {/* Layer 1: Distant Stars & Mountains (Slow Parallax) */}
    <div className="absolute inset-x-0 bottom-14 h-44 w-[200%] flex animate-parallax-slow opacity-70">
      {[0, 1].map((i) => (
        <svg key={i} viewBox="0 0 600 180" preserveAspectRatio="none" className="w-1/2 h-full">
          <circle cx="60" cy="30" r="2" fill="#fff" />
          <circle cx="190" cy="22" r="2.5" fill="#bae6fd" />
          <circle cx="340" cy="40" r="2" fill="#fff" />
          <circle cx="510" cy="25" r="2" fill="#fde68a" />
          <path
            d="M0 180 L90 72 L180 140 L290 48 L410 145 L510 64 L600 180 Z"
            fill="#1e1b4b"
          />
          <path
            d="M0 180 L140 105 L240 160 L370 88 L490 158 L600 112 L600 180 Z"
            fill="#312e81"
            opacity="0.7"
          />
        </svg>
      ))}
    </div>

    {/* Layer 2: Moving Clouds (Mid Parallax) */}
    <div className="absolute inset-x-0 top-5 h-20 w-[200%] flex animate-parallax-mid opacity-30">
      {[0, 1].map((i) => (
        <svg key={i} viewBox="0 0 600 80" preserveAspectRatio="none" className="w-1/2 h-full">
          <rect x="40" y="20" width="95" height="22" rx="11" fill="#c4b5fd" />
          <rect x="260" y="10" width="120" height="24" rx="12" fill="#a5b4fc" />
          <rect x="460" y="28" width="85" height="18" rx="9" fill="#f0abfc" />
        </svg>
      ))}
    </div>

    {/* Layer 3: Neon Cyber Road (Fast Parallax) */}
    <div className="absolute bottom-0 inset-x-0 h-16 bg-slate-950 border-t-4 border-fuchsia-500/70 overflow-hidden">
      <div className="h-full w-[200%] flex items-center animate-parallax-fast">
        {[0, 1].map((i) => (
          <svg key={i} viewBox="0 0 600 50" preserveAspectRatio="none" className="w-1/2 h-full">
            {[20, 120, 220, 320, 420, 520].map((x) => (
              <rect key={x} x={x} y="20" width="52" height="8" rx="4" fill="#e879f9" opacity="0.6" />
            ))}
          </svg>
        ))}
      </div>
    </div>
  </div>
);

export const ShadowBeastSvg: React.FC<{ size?: number }> = ({ size = 96 }) => (
  <svg width={size} height={size} viewBox="0 0 110 110" fill="none" className="animate-zombie-walk drop-shadow-[0_0_20px_rgba(244,63,94,0.7)]">
    {/* Dark Smoke Aura */}
    <path
      d="M16 58 C6 42 18 22 36 22 C44 10 68 12 76 28 C94 26 102 48 92 68 L84 94 L66 84 L50 96 L34 84 L18 92 Z"
      fill="#18181b"
      stroke="#f43f5e"
      strokeWidth="3"
    />
    {/* Spiky Mane */}
    <path d="M26 28 L12 14 L38 20 Z M54 16 L60 4 L70 18 Z" fill="#be123c" />
    {/* Glowing Crimson Eyes */}
    <polygon points="58,42 74,47 62,53" fill="#fb7185" />
    <polygon points="82,42 76,48 88,51" fill="#fde047" />
    {/* Jagged Fangs */}
    <path d="M56 64 L64 74 L72 64 L80 74 L88 64" stroke="#ffffff" strokeWidth="3.5" strokeLinejoin="round" />
  </svg>
);

export const ObstacleSvg: React.FC<{ size?: number }> = ({ size = 68 }) => (
  <svg width={size} height={size} viewBox="0 0 76 80" fill="none" className="drop-shadow-[0_0_12px_rgba(251,191,36,0.7)]">
    {/* Base Pylon */}
    <rect x="10" y="64" width="56" height="14" rx="4" fill="#334155" stroke="#0f172a" strokeWidth="2.5" />
    {/* Spiked Energy Gate */}
    <polygon points="20,64 28,22 36,64" fill="#f59e0b" stroke="#0f172a" strokeWidth="2.5" />
    <polygon points="40,64 48,22 56,64" fill="#f59e0b" stroke="#0f172a" strokeWidth="2.5" />
    {/* Laser Crossbars */}
    <rect x="16" y="34" width="44" height="7" rx="3.5" fill="#f43f5e" />
    <rect x="14" y="48" width="48" height="7" rx="3.5" fill="#fde047" />
  </svg>
);
