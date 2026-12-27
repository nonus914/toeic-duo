import React, { useEffect, useState } from 'react';
import { BarChart3, Settings } from 'lucide-react';
import type { UserStatsRecord } from '../../types/toeic';
import { AppIcon } from './AppIcon';
import { haptics } from '../../engine/haptics';
import { getXpBoostRemainingMs } from '../../engine/chests';

export interface TopAppBarProps {
  userStats: UserStatsRecord | null;
  onOpenStats?: () => void;
  onOpenSettings?: () => void;
  onToggleSfx?: () => void;
}

function formatMmSs(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

const ToeicFlagBadge: React.FC = () => (
  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#E5E5E5] bg-white px-2 py-1 shadow-[0_2px_0_#E5E5E5] dark:border-[#2B3E47] dark:bg-[#1B2B33] dark:shadow-[0_2px_0_#0F191E]">
    <svg viewBox="0 0 28 20" className="h-3.5 w-5 rounded-[3px] shrink-0" aria-hidden="true">
      <rect width="28" height="20" fill="#1CB0F6" />
      <rect y="6.6" width="28" height="6.8" fill="#FFFFFF" />
      <rect y="13.4" width="28" height="6.6" fill="#FF4B4B" />
      <path d="M0 0h11v10.5H0z" fill="#1D4ED8" />
      <circle cx="5.5" cy="5.2" r="2.2" fill="#FFC800" />
    </svg>
    <span className="text-[11px] font-black tracking-tight text-[#3C3C3C] dark:text-white whitespace-nowrap">
      TOEIC
    </span>
  </span>
);

export const TopAppBar: React.FC<TopAppBarProps> = ({
  userStats,
  onOpenStats,
  onOpenSettings,
  onToggleSfx,
}) => {
  const sfxEnabled = userStats?.sfxEnabled ?? true;
  const [boostRemainingMs, setBoostRemainingMs] = useState(() =>
    getXpBoostRemainingMs(userStats),
  );

  useEffect(() => {
    setBoostRemainingMs(getXpBoostRemainingMs(userStats));
    if (!userStats?.xpBoostUntil || userStats.xpBoostUntil <= Date.now()) return undefined;
    const id = window.setInterval(() => {
      setBoostRemainingMs(getXpBoostRemainingMs(userStats));
    }, 1000);
    return () => window.clearInterval(id);
  }, [userStats]);

  return (
    <header className="sticky top-0 z-30 border-b-2 border-[#E5E5E5] bg-white px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] dark:border-[#2B3E47] dark:bg-[#131F24]">
      <div className="mx-auto flex w-full max-w-[430px] items-center justify-between gap-1.5 min-w-0">
        <div className="flex shrink-0 items-center gap-1.5">
          <ToeicFlagBadge />
          {boostRemainingMs > 0 && (
            <span
              data-testid="xp-boost-pill"
              className="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-[#FFC800] bg-[#FFF3D6] px-1.5 py-0.5 font-mono text-[10px] font-black text-[#C76C00]"
              title="Boost XP ×2 actif"
            >
              <AppIcon name="bolt" size={12} />
              ×2 {formatMmSs(boostRemainingMs)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-0.5 font-extrabold text-[#FF9600]" title="Série quotidienne">
            <AppIcon name="flame" size={20} />
            <span className="font-mono text-xs sm:text-sm font-black tabular-nums">
              {userStats?.streakDays ?? 0}
            </span>
          </div>

          <div className="flex items-center gap-0.5 font-extrabold text-[#1CB0F6]" title="XP total">
            <AppIcon name="bolt" size={18} />
            <span className="font-mono text-xs sm:text-sm font-black tabular-nums">
              {userStats?.xpTotal ?? 0}
            </span>
          </div>

          {onToggleSfx && (
            <button
              type="button"
              onClick={() => {
                haptics.tap();
                onToggleSfx();
              }}
              aria-label={sfxEnabled ? 'Couper le son' : 'Activer le son'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#E5E5E5] bg-white shadow-[0_2px_0_#E5E5E5] transition-transform active:translate-y-[2px] active:shadow-none dark:border-[#2B3E47] dark:bg-[#1B2B33]"
            >
              <AppIcon name={sfxEnabled ? 'unmute' : 'mute'} size={18} />
            </button>
          )}

          {onOpenStats && (
            <button
              type="button"
              onClick={() => {
                haptics.tap();
                onOpenStats();
              }}
              aria-label="Ouvrir les statistiques"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#E5E5E5] bg-white text-[#CE82FF] shadow-[0_2px_0_#E5E5E5] transition-transform active:translate-y-[2px] active:shadow-none dark:border-[#2B3E47] dark:bg-[#1B2B33]"
            >
              <BarChart3 className="h-[18px] w-[18px]" />
            </button>
          )}

          {onOpenSettings && (
            <button
              type="button"
              onClick={() => {
                haptics.tap();
                onOpenSettings();
              }}
              aria-label="Ouvrir les réglages"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#E5E5E5] bg-white text-[#777777] shadow-[0_2px_0_#E5E5E5] transition-transform active:translate-y-[2px] active:shadow-none dark:border-[#2B3E47] dark:bg-[#1B2B33] dark:text-slate-300"
            >
              <Settings className="h-[18px] w-[18px]" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
