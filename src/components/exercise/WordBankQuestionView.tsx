import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { ToeicQuestion } from '../../types/toeic';
import { MiloMascot } from '../ui/MiloMascot';

export interface WordBankQuestionViewProps {
  question: ToeicQuestion;
  selectedIndex: number | null;
  onSelect: (index: number | null) => void;
  revealed: boolean;
  disabled?: boolean;
}

export const WordBankQuestionView: React.FC<WordBankQuestionViewProps> = ({
  question,
  selectedIndex,
  onSelect,
  revealed,
  disabled = false,
}) => {
  const prompt = question.prompt ?? '';
  const parts = prompt.split(/_{3,}/g);
  const placedWord = revealed
    ? question.choices[question.correctIndex]
    : selectedIndex !== null
      ? question.choices[selectedIndex]
      : null;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-extrabold uppercase tracking-wider text-[#777777]">
          Banque de mots · Part 5
        </span>
        <span className="rounded-full bg-[#E8F9D4] px-2.5 py-0.5 text-[11px] font-black text-[#46A302]">
          Glisse le bon jeton
        </span>
      </div>

      {/* Milo + sentence slot */}
      <div className="flex items-start gap-3">
        <MiloMascot
          mood={revealed ? (selectedIndex === question.correctIndex ? 'celebrate' : 'oops') : 'speaking'}
          size={64}
          interactive
          hintText="Touche un jeton en bas pour le placer dans la phrase !"
        />
        <div className="duo-card relative flex-1 p-4 bg-white dark:bg-[#1B2B33]">
          <span
            className="absolute -left-[8px] top-6 h-3.5 w-3.5 rotate-45 border-b-2 border-l-2 border-[#E5E5E5] bg-white dark:border-[#2B3E47] dark:bg-[#1B2B33]"
            aria-hidden="true"
          />
          <p className="text-[15px] font-extrabold leading-relaxed text-[#3C3C3C] dark:text-slate-100">
            {parts[0]}
            <button
              type="button"
              disabled={disabled || revealed || selectedIndex === null}
              onClick={() => onSelect(null)}
              className={`inline-flex min-w-[88px] min-h-[34px] items-center justify-center mx-1 px-3 py-0.5 rounded-xl border-2 border-b-[3px] font-black align-middle transition-colors ${
                revealed
                  ? 'bg-[#D7FFB8] border-[#58CC02] text-[#2D6803]'
                  : placedWord
                    ? 'bg-[#DDF4FF] border-[#1CB0F6] text-[#1899D6]'
                    : 'bg-[#F0F0F0] border-dashed border-[#AFAFAF] text-transparent'
              }`}
            >
              <AnimatePresence mode="wait">
                <motion.span
                  key={placedWord ?? 'empty'}
                  initial={{ scale: 0.72, y: 14, opacity: 0 }}
                  animate={{ scale: 1, y: 0, opacity: 1 }}
                  exit={{ scale: 0.8, y: -8, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 22 }}
                >
                  {placedWord ?? '______'}
                </motion.span>
              </AnimatePresence>
            </button>
            {parts.slice(1).join('______')}
          </p>
        </div>
      </div>

      {/* Word bank chips */}
      <div className="duo-card bg-[#F7F7F7] dark:bg-[#1B2B33] p-4">
        <div className="mb-3 text-center text-xs font-extrabold text-[#777777] dark:text-slate-400">
          Choisis le mot manquant :
        </div>
        <div className="flex flex-wrap justify-center gap-2.5">
          {question.choices.map((word, idx) => {
            const isSelected = selectedIndex === idx;
            const isCorrect = revealed && idx === question.correctIndex;
            const isWrong = revealed && isSelected && idx !== question.correctIndex;

            let cls =
              'bg-white text-[#3C3C3C] border-[#E5E5E5] border-b-[#CFCFCF] hover:border-[#1CB0F6]';
            if (isCorrect) {
              cls = 'bg-[#D7FFB8] text-[#2D6803] border-[#58CC02] border-b-[#46A302]';
            } else if (isWrong) {
              cls = 'bg-[#FFDFE0] text-[#A51D1D] border-[#FF4B4B] border-b-[#EA2B2B]';
            } else if (isSelected) {
              cls = 'bg-[#E5E5E5] text-[#E5E5E5] border-[#D0D0D0] border-b-[#D0D0D0]';
            }

            return (
              <motion.button
                key={`${question.id}-tok-${idx}`}
                type="button"
                disabled={disabled || isSelected}
                whileTap={!disabled && !isSelected ? { scale: 0.93, y: 2 } : undefined}
                onClick={() => onSelect(idx)}
                className={`min-h-[46px] rounded-2xl border-2 border-b-[4px] px-4 py-2 text-sm font-black transition-colors ${cls}`}
              >
                {word}
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
