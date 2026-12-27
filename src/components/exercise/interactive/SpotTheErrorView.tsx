import React from 'react';
import { motion } from 'framer-motion';
import type { SpotTheErrorExercise } from '../../../types/toeic';
import { sfx } from '../../../engine/sfx';
import { MiloMascot } from '../../ui/MiloMascot';

export interface SpotTheErrorViewProps {
  exercise: SpotTheErrorExercise;
  selectedIndex: number | null;
  onSelect: (index: number) => void;
  revealed: boolean;
  disabled?: boolean;
}

export const SpotTheErrorView: React.FC<SpotTheErrorViewProps> = ({
  exercise,
  selectedIndex,
  onSelect,
  revealed,
  disabled = false,
}) => {
  const isOk = revealed && selectedIndex === exercise.errorIndex;

  return (
    <div className="space-y-4">
      <div className="text-xs font-black uppercase tracking-wider text-[#E07B00]">
        Trouve l’erreur · Part 5
      </div>

      <div className="flex items-center gap-3">
        <MiloMascot
          mood={revealed ? (isOk ? 'celebrate' : 'oops') : 'thinking'}
          size={60}
          interactive
          hintText="Un seul des 4 morceaux contient une faute de grammaire !"
        />
        <div className="duo-card flex-1 p-3.5 text-sm font-black text-[#3C3C3C] dark:text-white bg-white dark:bg-[#1B2B33]">
          {exercise.promptFr}
        </div>
      </div>

      {/* 4 clickable sentence segments */}
      <div className="duo-card bg-[#F8FAFC] p-4 space-y-2.5 dark:bg-[#1B2B33]">
        <div className="flex flex-wrap gap-2">
          {exercise.segments.map((seg, idx) => {
            const isSelected = selectedIndex === idx;
            const isErrorSeg = idx === exercise.errorIndex;
            const showFixed = revealed && isErrorSeg;
            const isWrongPick = revealed && isSelected && !isErrorSeg;

            let cls =
              'border-[#E5E5E5] border-b-[#CFCFCF] bg-white text-[#3C3C3C] hover:border-[#FF9600] dark:border-[#2B3E47] dark:border-b-[#0D161A] dark:bg-[#131F24] dark:text-[#F1F5F9]';
            if (showFixed) {
              cls = 'border-[#58CC02] border-b-[#46A302] bg-[#D7FFB8] text-[#2D6803] dark:bg-[#1E3B1B] dark:text-[#8BEA3E]';
            } else if (isWrongPick) {
              cls = 'border-[#FF4B4B] border-b-[#EA2B2B] bg-[#FFDFE0] text-[#A51D1D] dark:bg-[#3A1E22] dark:text-[#FF8A8A]';
            } else if (isSelected) {
              cls = 'border-[#FF9600] border-b-[#E07B00] bg-[#FFF3D6] text-[#C76C00] dark:bg-[#3A2B14] dark:text-[#FFC857]';
            }

            return (
              <motion.button
                key={idx}
                type="button"
                disabled={disabled || revealed}
                whileTap={!disabled && !revealed ? { scale: 0.96, y: 2 } : undefined}
                animate={showFixed ? { scale: [1, 1.07, 1] } : undefined}
                transition={{ duration: 0.28 }}
                onClick={() => {
                  sfx.playTileTap();
                  onSelect(idx);
                }}
                className={`min-h-[48px] rounded-2xl border-2 border-b-[4px] px-3.5 py-2.5 text-left text-sm font-black transition-colors active:translate-y-[2px] active:border-b-2 ${cls}`}
              >
                {showFixed ? (
                  <span className="inline-flex flex-wrap items-center gap-1.5">
                    <span className="line-through opacity-60">{seg}</span>
                    <span className="rounded-lg bg-[#58CC02] px-2 py-0.5 text-white">
                      {exercise.correctedSegment}
                    </span>
                  </span>
                ) : (
                  seg
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
