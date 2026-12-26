import React from 'react';

export type ChunkyVariant = 'green' | 'orange' | 'blue' | 'red' | 'ghost';

export interface ChunkyButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ChunkyVariant;
  fullWidth?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const VARIANT_CLASSES: Record<ChunkyVariant, string> = {
  green:
    'bg-[#58CC02] border-[#46A302] text-white hover:bg-[#61DA04] disabled:bg-slate-200 disabled:border-slate-300 disabled:text-slate-400 dark:disabled:bg-slate-700 dark:disabled:border-slate-800 dark:disabled:text-slate-500',
  orange:
    'bg-[#FF9600] border-[#E07B00] text-white hover:bg-[#FFA422] disabled:bg-slate-200 disabled:border-slate-300 disabled:text-slate-400 dark:disabled:bg-slate-700 dark:disabled:border-slate-800 dark:disabled:text-slate-500',
  blue:
    'bg-[#1CB0F6] border-[#1899D6] text-white hover:bg-[#33BCFA] disabled:bg-slate-200 disabled:border-slate-300 disabled:text-slate-400 dark:disabled:bg-slate-700 dark:disabled:border-slate-800 dark:disabled:text-slate-500',
  red:
    'bg-[#FF4B4B] border-[#EA2B2B] text-white hover:bg-[#FF6161] disabled:bg-slate-200 disabled:border-slate-300 disabled:text-slate-400 dark:disabled:bg-slate-700 dark:disabled:border-slate-800 dark:disabled:text-slate-500',
  ghost:
    'bg-white border-2 border-b-4 border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-surface-dark-card dark:border-surface-dark-border dark:text-slate-100 dark:hover:bg-[#22353f] disabled:opacity-50',
};

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'px-3.5 py-2 text-sm',
  md: 'px-5 py-3 text-base',
  lg: 'px-6 py-3.5 text-lg',
};

export const ChunkyButton = React.forwardRef<HTMLButtonElement, ChunkyButtonProps>(
  ({ variant = 'green', fullWidth = false, size = 'md', className = '', type = 'button', children, ...rest }, ref) => {
    const base =
      'inline-flex items-center justify-center gap-2 font-extrabold tracking-wide rounded-2xl border-b-4 active:border-b-0 active:translate-y-1 transition-transform select-none min-h-[44px] disabled:active:translate-y-0 disabled:active:border-b-4 disabled:cursor-not-allowed';

    return (
      <button
        ref={ref}
        type={type}
        className={`${base} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
        {...rest}
      >
        {children}
      </button>
    );
  },
);

ChunkyButton.displayName = 'ChunkyButton';
