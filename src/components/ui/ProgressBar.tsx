import React from 'react';

export interface ProgressBarProps {
  /** Percentage from 0 to 100 */
  value: number;
  color?: 'green' | 'blue' | 'orange' | 'gold' | 'red' | 'purple';
  height?: 'sm' | 'md' | 'lg';
  className?: string;
  label?: string;
}

const COLOR_STYLES: Record<NonNullable<ProgressBarProps['color']>, { bg: string; shine: string }> = {
  green: { bg: 'bg-[#58CC02]', shine: 'bg-[#7CE030]' },
  blue: { bg: 'bg-[#1CB0F6]', shine: 'bg-[#52CAFF]' },
  orange: { bg: 'bg-[#FF9600]', shine: 'bg-[#FFB340]' },
  gold: { bg: 'bg-[#FFC800]', shine: 'bg-[#FFDE59]' },
  red: { bg: 'bg-[#FF4B4B]', shine: 'bg-[#FF7A7A]' },
  purple: { bg: 'bg-[#CE82FF]', shine: 'bg-[#DFACFF]' },
};

const HEIGHT_STYLES: Record<NonNullable<ProgressBarProps['height']>, string> = {
  sm: 'h-3',
  md: 'h-4',
  lg: 'h-5',
};

/**
 * Thick rounded Duolingo-style progress bar with glossy top highlight.
 */
export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  color = 'green',
  height = 'md',
  className = '',
  label,
}) => {
  const pct = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  const styles = COLOR_STYLES[color];

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className={`w-full overflow-hidden rounded-full bg-[#E5E5E5] dark:bg-[#2B3E47] ${HEIGHT_STYLES[height]} ${className}`}
    >
      <div
        className={`relative h-full rounded-full transition-all duration-300 ease-out ${styles.bg}`}
        style={{ width: pct > 0 ? `${Math.max(6, pct)}%` : '0%' }}
      >
        {pct > 0 && (
          <span
            className={`absolute left-1.5 right-1.5 top-[3px] h-[4px] rounded-full opacity-75 ${styles.shine}`}
          />
        )}
      </div>
    </div>
  );
};
