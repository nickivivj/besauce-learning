import React from 'react';
import { playSfx } from '../../utils/sfx';
import { useVocabStore } from '../../store/useVocabStore';

export type TactileVariant = 'emerald' | 'sky' | 'amber' | 'rose' | 'violet' | 'slate';

interface TactileButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: TactileVariant;
  size?: 'sm' | 'md' | 'lg';
  silent?: boolean;
}

const VARIANT_CLASSES: Record<TactileVariant, string> = {
  emerald: 'btn-tactile-emerald',
  sky: 'btn-tactile-sky',
  amber: 'btn-tactile-amber',
  rose: 'btn-tactile-rose',
  violet: 'btn-tactile-violet',
  slate: 'btn-tactile-slate',
};

const SIZE_CLASSES = {
  sm: 'min-h-[40px] px-3.5 py-2 text-xs rounded-xl',
  md: 'min-h-[44px] px-5 py-2.5 text-sm rounded-2xl',
  lg: 'min-h-[52px] px-6 py-3.5 text-base rounded-2xl',
};

export const TactileButton: React.FC<TactileButtonProps> = ({
  variant = 'emerald',
  size = 'md',
  silent = false,
  className = '',
  onClick,
  children,
  ...rest
}) => {
  const sfxEnabled = useVocabStore((s) => s.sfxEnabled);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!silent) playSfx('pop', sfxEnabled);
    onClick?.(e);
  };

  return (
    <button
      onClick={handleClick}
      className={`${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};
