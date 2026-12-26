import React from 'react';
import { BarChart3, Settings, Zap } from 'lucide-react';
import type { UserStatsRecord } from '../../types/toeic';

export interface TopAppBarProps {
  userStats: UserStatsRecord | null;
  onOpenStats?: () => void;
  onOpenSettings?: () => void;
}

const ToeicFlagBadge: React.FC = () => (
  <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#E5E5E5] bg-white px-2 py-1 shadow-[0_2px_0_#E5E5E5] dark:border-[#2B3E47] dark:bg-[#1B2B33] dark:shadow-[0_2px_0_#0F191E]">
    <svg viewBox="0 0 28 20" className="h-3.5 w-5 rounded-[3px] shrink-0" aria-hidden="true">
      <rect width="28" height="20" fill="#1CB0F6" />
      <rect y="6.6" width="28" height="6.8" fill="#FFFFFF" />
      <rect y="13.4" width="28" height="6.6" fill="#FF4B4B" />
      <path d="M0 0h11v10.5H0z" fill="#1D4ED8" />
      <circle cx="5.5" cy="5.2" r="2.2" fill="#FFC800" />
    </svg>
    <span className="text-[11px] font-black tracking-tight text-[#3C3C3C] dark:text-white whitespace-nowrap">
      TOEIC 785+
    </span>
  </span>
);

export const TopAppBar: React.FC<TopAppBarProps> = ({
  userStats,
  onOpenStats,
  onOpenSettings,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-[#E5E5E5] bg-white px-3.5 py-2 pt-[max(0.55rem,env(safe-area-inset-top))] dark:border-[#2B3E47] dark:bg-[#131F24]">
      <div className="mx-auto flex max-w-md items-center justify-between gap-2">
        <ToeicFlagBadge />

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1 font-extrabold text-[#FF9600]" title="Série quotidienne">
            <img
              src="/assets/icons/streak-flame.svg"
              alt=""
              width={22}
              height={22}
              className="h-[22px] w-[22px] shrink-0 object-contain"
              draggable={false}
            />
            <span className="font-mono text-sm font-black">{userStats?.streakDays ?? 0}</span>
          </div>

          <div className="flex items-center gap-1 font-extrabold text-[#1CB0F6]" title="XP total">
            <Zap className="h-[18px] w-[18px] fill-[#1CB0F6]" />
            <span className="font-mono text-sm font-black">{userStats?.xpTotal ?? 0}</span>
          </div>

          {onOpenStats && (
            <button
              type="button"
              onClick={onOpenStats}
              aria-label="Ouvrir les statistiques"
              className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#E5E5E5] bg-white text-[#CE82FF] shadow-[0_2px_0_#E5E5E5] transition-transform active:translate-y-[2px] active:shadow-none dark:border-[#2B3E47] dark:bg-[#1B2B33] dark:shadow-[0_2px_0_#0F191E]"
            >
              <BarChart3 className="h-[18px] w-[18px]" />
            </button>
          )}

          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Ouvrir les réglages"
              className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#E5E5E5] bg-white text-[#777777] shadow-[0_2px_0_#E5E5E5] transition-transform active:translate-y-[2px] active:shadow-none dark:border-[#2B3E47] dark:bg-[#1B2B33] dark:text-slate-300 dark:shadow-[0_2px_0_#0F191E]"
            >
              <Settings className="h-[18px] w-[18px]" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
