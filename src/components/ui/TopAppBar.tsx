import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BarChart3, ChevronDown, Settings, X } from 'lucide-react';
import type { PathUnit, UserStatsRecord } from '../../types/toeic';
import {
  PATH_SECTIONS,
  computeSectionProgress,
  type PathSectionId,
} from '../../data/pathSections';
import { getDaysUntilExam } from '../../engine/examCountdown';
import { AppIcon } from './AppIcon';
import { haptics } from '../../engine/haptics';
import { getXpBoostRemainingMs } from '../../engine/chests';

export interface TopAppBarProps {
  userStats: UserStatsRecord | null;
  activeSectionId?: PathSectionId;
  sectionUnits?: PathUnit[];
  onSelectSection?: (sectionId: PathSectionId) => void;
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

export const TopAppBar: React.FC<TopAppBarProps> = ({
  userStats,
  activeSectionId = 'sec-0',
  sectionUnits = [],
  onSelectSection,
  onOpenStats,
  onOpenSettings,
  onToggleSfx,
}) => {
  const sfxEnabled = userStats?.sfxEnabled ?? true;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openPopover, setOpenPopover] = useState<'streak' | 'xp' | null>(null);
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

  const activeSection =
    PATH_SECTIONS.find((s) => s.id === activeSectionId) ?? PATH_SECTIONS[0];
  const completedNodes = userStats?.completedNodes ?? {};
  const completedCount = Object.keys(completedNodes).length;
  const estimatedScore = Math.min(990, 450 + Math.round((completedCount / 56) * 440));
  const daysLeft = getDaysUntilExam(userStats?.examDate);
  const freezes = userStats?.streakFreezes ?? 0;
  const shields = userStats?.shieldHearts ?? 0;

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-[#FFFFFF]/95 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur-md dark:border-white/[0.08] dark:bg-[#0E171D]/95">
      <div className="mx-auto flex w-full max-w-[430px] items-center justify-between gap-1.5 min-w-0">
        {/* Left: Interactive Section Selector (replaces fake flag) */}
        <button
          type="button"
          data-testid="section-selector-btn"
          onClick={() => {
            haptics.tap();
            setOpenPopover(null);
            setDrawerOpen(true);
          }}
          aria-expanded={drawerOpen}
          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] px-2.5 py-1 text-xs font-extrabold text-[#1E293B] transition-transform active:translate-y-[1px] dark:border-white/10 dark:bg-[#1F303B] dark:text-[#F4F8FB]"
        >
          <span
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md"
            style={{ backgroundColor: `${activeSection.color}22` }}
          >
            <AppIcon name="book" size={14} />
          </span>
          <span className="whitespace-nowrap tracking-tight">{activeSection.shortLabel}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#64748B] dark:text-[#94A8B8]" />
        </button>

        {/* Right: Max 4 crisp interactive controls */}
        <div className="flex items-center gap-1.5 min-w-0">
          {/* Streak button + popover */}
          <button
            type="button"
            data-testid="topbar-streak-btn"
            onClick={() => {
              haptics.tap();
              setOpenPopover((p) => (p === 'streak' ? null : 'streak'));
            }}
            aria-label="Voir la série et les gels"
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl border border-transparent px-2 py-1 font-extrabold text-[#FF9600] transition-colors hover:bg-[#FFF7ED] active:translate-y-[1px] dark:hover:bg-[#1F303B]"
          >
            <AppIcon name="flame" size={19} />
            <span className="font-mono text-xs font-black tabular-nums">
              {userStats?.streakDays ?? 0}
            </span>
          </button>

          {/* XP / Score button + popover */}
          <button
            type="button"
            data-testid="topbar-xp-btn"
            onClick={() => {
              haptics.tap();
              setOpenPopover((p) => (p === 'xp' ? null : 'xp'));
            }}
            aria-label="Voir XP et score estimé"
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl border border-transparent px-2 py-1 font-extrabold text-[#1CB0F6] transition-colors hover:bg-[#F0F9FF] active:translate-y-[1px] dark:hover:bg-[#1F303B]"
          >
            <AppIcon name="bolt" size={17} />
            <span className="font-mono text-xs font-black tabular-nums">
              {userStats?.xpTotal ?? 0}
            </span>
            {boostRemainingMs > 0 && (
              <span className="rounded bg-[#FFC800] px-1 py-0.5 font-mono text-[9px] font-black text-[#4A3200]">
                ×2
              </span>
            )}
          </button>

          {onToggleSfx && (
            <button
              type="button"
              onClick={() => {
                haptics.tap();
                onToggleSfx();
              }}
              aria-label={sfxEnabled ? 'Couper le son' : 'Activer le son'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] transition-transform active:translate-y-[1px] dark:border-white/10 dark:bg-[#16232B]"
            >
              <AppIcon name={sfxEnabled ? 'unmute' : 'mute'} size={17} />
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
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] text-[#64748B] transition-transform active:translate-y-[1px] dark:border-white/10 dark:bg-[#16232B] dark:text-[#94A8B8]"
            >
              <Settings className="h-[17px] w-[17px]" />
            </button>
          )}
        </div>
      </div>

      {/* Portaled mini-popovers for Streak & XP */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {openPopover && (
              <div
                className="fixed inset-0 z-[70]"
                onClick={() => setOpenPopover(null)}
              >
                <motion.div
                  data-testid={openPopover === 'streak' ? 'streak-popover' : 'xp-popover'}
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.96 }}
                  transition={{ duration: 0.16 }}
                  onClick={(e) => e.stopPropagation()}
                  className="fixed left-4 right-4 top-[max(3.75rem,calc(env(safe-area-inset-top)+3.25rem))] mx-auto w-auto max-w-[340px] rounded-2xl border border-[#E2E8F0] border-b-[3px] border-b-[#CBD5E1] bg-white p-4 shadow-xl dark:border-white/10 dark:border-b-[#0A1116] dark:bg-[#16232B]"
                >
                  {openPopover === 'streak' ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <AppIcon name="flame" size={24} />
                          <div>
                            <div className="text-sm font-black text-[#1E293B] dark:text-[#F4F8FB]">
                              Série : {userStats?.streakDays ?? 0} jour{(userStats?.streakDays ?? 0) > 1 ? 's' : ''}
                            </div>
                            <div className="text-[11px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                              Objectif du jour : {userStats?.xpToday ?? 0} / {userStats?.dailyGoalXp ?? 50} XP
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setOpenPopover(null)}
                          aria-label="Fermer"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] dark:text-[#94A8B8]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FB] p-2.5 dark:border-white/[0.08] dark:bg-[#1F303B]">
                          <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A8B8]">
                            <AppIcon name="shield" size={13} />
                            Gels de série
                          </div>
                          <div className="mt-0.5 font-mono text-base font-black text-[#1CB0F6]">
                            {freezes} gel{freezes > 1 ? 's' : ''}
                          </div>
                        </div>
                        <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FB] p-2.5 dark:border-white/[0.08] dark:bg-[#1F303B]">
                          <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A8B8]">
                            <AppIcon name="clock" size={13} />
                            Examen
                          </div>
                          <div className="mt-0.5 font-mono text-base font-black text-[#1E293B] dark:text-[#F4F8FB]">
                            {daysLeft !== null ? (daysLeft === 0 ? 'Jour J' : `J-${daysLeft}`) : 'Non défini'}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <AppIcon name="bolt" size={22} />
                          <div>
                            <div className="text-sm font-black text-[#1E293B] dark:text-[#F4F8FB]">
                              {userStats?.xpTotal ?? 0} XP total
                            </div>
                            <div className="text-[11px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                              Score TOEIC estimé : <strong className="font-mono text-[#1CB0F6]">{estimatedScore}/990</strong>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setOpenPopover(null)}
                          aria-label="Fermer"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] dark:text-[#94A8B8]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F7F9FB] px-2.5 py-1 text-[11px] font-extrabold text-[#1E293B] dark:border-white/[0.08] dark:bg-[#1F303B] dark:text-[#F4F8FB]">
                          <AppIcon name="heart" size={13} />
                          {shields} bouclier{shields > 1 ? 's' : ''}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F7F9FB] px-2.5 py-1 text-[11px] font-extrabold text-[#1E293B] dark:border-white/[0.08] dark:bg-[#1F303B] dark:text-[#F4F8FB]">
                          <AppIcon name="bolt" size={13} />
                          {boostRemainingMs > 0
                            ? `Boost ×2 · ${formatMmSs(boostRemainingMs)}`
                            : 'Boost ×2 inactif'}
                        </span>
                      </div>

                      {onOpenStats && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenPopover(null);
                            onOpenStats();
                          }}
                          className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#84D8FF] bg-[#EAF7FF] text-xs font-black text-[#0284C7] dark:border-[#1CB0F6]/40 dark:bg-[#1F303B] dark:text-[#7DD3FC]"
                        >
                          <BarChart3 className="h-4 w-4" />
                          Voir mes statistiques
                        </button>
                      )}
                    </div>
                  )}
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}

      {/* Portaled Section Selector Bottom Sheet / Drawer */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {drawerOpen && (
              <div
                className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55 backdrop-blur-[2px]"
                onClick={() => setDrawerOpen(false)}
              >
                <motion.div
                  data-testid="section-drawer"
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ type: 'spring', damping: 30, stiffness: 320 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-[430px] rounded-t-3xl border-t border-[#E2E8F0] bg-white p-4 pb-safe dark:border-white/10 dark:bg-[#16232B]"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A8B8]">
                        Programme TOEIC L&amp;R
                      </div>
                      <h2 className="text-lg font-black text-[#1E293B] dark:text-[#F4F8FB]">
                        Choisir une section
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDrawerOpen(false)}
                      aria-label="Fermer le sélecteur"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E8F0] text-[#64748B] dark:border-white/10 dark:bg-[#1F303B] dark:text-[#94A8B8]"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="space-y-2">
                    {PATH_SECTIONS.map((sec) => {
                      const prog = computeSectionProgress(sec.id, sectionUnits, completedNodes);
                      const isCurrent = sec.id === activeSectionId;
                      return (
                        <button
                          key={sec.id}
                          type="button"
                          data-testid={`section-drawer-item-${sec.id}`}
                          onClick={() => {
                            haptics.tap();
                            setDrawerOpen(false);
                            onSelectSection?.(sec.id);
                          }}
                          className={`flex w-full flex-col gap-2 rounded-2xl border p-3 text-left transition-transform active:scale-[0.98] ${
                            isCurrent
                              ? 'border-[#1CB0F6] bg-[#EAF7FF] dark:border-[#1CB0F6]/70 dark:bg-[#1F303B]'
                              : 'border-[#E2E8F0] bg-[#F7F9FB] dark:border-white/[0.08] dark:bg-[#0E171D]/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="rounded-lg px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shrink-0"
                                style={{ backgroundColor: sec.color }}
                              >
                                {sec.badge}
                              </span>
                              <span className="rounded-md border border-[#E2E8F0] bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#64748B] dark:border-white/10 dark:bg-[#16232B] dark:text-[#94A8B8]">
                                {sec.cefr}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] font-black text-[#64748B] dark:text-[#94A8B8]">
                              {prog.total > 0 ? `${prog.done}/${prog.total}` : '—'}
                            </span>
                          </div>
                          <div>
                            <div className="text-sm font-black text-[#1E293B] dark:text-[#F4F8FB]">
                              {sec.titleFr}
                            </div>
                            <div className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A8B8]">
                              {sec.subtitleFr}
                            </div>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-white/10">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{ width: `${prog.pct}%`, backgroundColor: sec.color }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </header>
  );
};
