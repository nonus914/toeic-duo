import React from 'react';
import type { AppTab } from '../../types/toeic';
import { sfx } from '../../engine/sfx';

export interface BottomNavProps {
  activeTab: AppTab;
  onSelect: (tab: AppTab) => void;
  dueCount?: number;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  iconSrc: string;
}> = [
  { id: 'path', label: 'Parcours', iconSrc: '/assets/icons/nav-path.svg' },
  { id: 'courses', label: 'Cours', iconSrc: '/assets/icons/nav-courses.svg' },
  { id: 'vocab', label: 'Vocab', iconSrc: '/assets/icons/nav-vocab.svg' },
  { id: 'hub', label: 'Révision', iconSrc: '/assets/icons/nav-review.svg' },
  { id: 'exam', label: 'Examen', iconSrc: '/assets/icons/nav-exam.svg' },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelect, dueCount = 0 }) => {
  return (
    <nav
      aria-label="Navigation principale"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#E2E8F0] bg-white/95 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#0E171D]/95"
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 12px)' }}
    >
      <div className="mx-auto grid h-[64px] w-full max-w-[430px] grid-cols-5 items-center gap-1 px-1.5 pt-1">
        {NAV_ITEMS.map(({ id, label, iconSrc }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                sfx.playTileTap();
                onSelect(id);
              }}
              aria-current={active ? 'page' : undefined}
              aria-label={label}
              className={`relative flex h-[54px] flex-col items-center justify-center gap-0.5 rounded-2xl border px-0.5 transition-transform active:translate-y-[2px] active:scale-[0.97] ${
                active
                  ? 'border-[#84D8FF] bg-[#EAF7FF] text-[#0284C7] dark:border-[#1CB0F6]/50 dark:bg-[#1F303B] dark:text-[#7DD3FC]'
                  : 'border-transparent text-[#64748B] hover:bg-[#F1F5F9] dark:text-[#94A8B8] dark:hover:bg-white/5'
              }`}
            >
              <img
                src={iconSrc}
                alt=""
                width={26}
                height={26}
                className="h-[26px] w-[26px] shrink-0 object-contain"
                draggable={false}
              />
              <span className="text-[10px] font-black leading-none tracking-tight">{label}</span>
              {id === 'hub' && dueCount > 0 && (
                <span className="absolute right-1.5 top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full border-2 border-white bg-[#FF4B4B] px-1 text-[9px] font-black text-white dark:border-[#131F24]">
                  {dueCount > 99 ? '99+' : dueCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
