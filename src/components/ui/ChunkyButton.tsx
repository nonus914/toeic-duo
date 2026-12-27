import React from 'react';

export type ChunkyVariant = 'green' | 'orange' | 'blue' | 'red' | 'ghost';

export interface ChunkyButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ChunkyVariant;
  fullWidth?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const VARIANT_CLASSES: Record<ChunkyVariant, string> = {
  green:
    'bg-[#58CC02] text-white shadow-[0_4px_0_#46A302] hover:bg-[#61DA04] active:shadow-none disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-[0_4px_0_#CBD5E1] dark:disabled:bg-slate-700 dark:disabled:text-slate-500 dark:disabled:shadow-[0_4px_0_#1E293B]',
  orange:
    'bg-[#FF9600] text-white shadow-[0_4px_0_#E07B00] hover:bg-[#FFA422] active:shadow-none disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-[0_4px_0_#CBD5E1] dark:disabled:bg-slate-700 dark:disabled:text-slate-500 dark:disabled:shadow-[0_4px_0_#1E293B]',
  blue:
    'bg-[#1CB0F6] text-white shadow-[0_4px_0_#1899D6] hover:bg-[#33BCFA] active:shadow-none disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-[0_4px_0_#CBD5E1] dark:disabled:bg-slate-700 dark:disabled:text-slate-500 dark:disabled:shadow-[0_4px_0_#1E293B]',
  red:
    'bg-[#FF4B4B] text-white shadow-[0_4px_0_#EA2B2B] hover:bg-[#FF6161] active:shadow-none disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-[0_4px_0_#CBD5E1] dark:disabled:bg-slate-700 dark:disabled:text-slate-500 dark:disabled:shadow-[0_4px_0_#1E293B]',
  ghost:
    'bg-white border-2 border-slate-200 text-slate-700 shadow-[0_4px_0_#CBD5E1] hover:bg-slate-50 active:shadow-none dark:bg-surface-dark-card dark:border-surface-dark-border dark:text-slate-100 dark:shadow-[0_4px_0_#0F172A] dark:hover:bg-[#22353f] disabled:opacity-50',
};

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'px-3.5 py-2 text-sm min-h-[44px]',
  md: 'px-5 h-[52px] text-base',
  lg: 'px-6 h-[56px] text-lg',
};

export const ChunkyButton = React.forwardRef<HTMLButtonElement, ChunkyButtonProps>(
  ({ variant = 'green', fullWidth = false, size = 'md', className = '', type = 'button', children, ...rest }, ref) => {
    const base =
      'inline-flex items-center justify-center gap-2 font-extrabold tracking-wide rounded-2xl active:translate-y-[3px] transition-transform select-none min-h-[44px] disabled:active:translate-y-0 disabled:cursor-not-allowed';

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
