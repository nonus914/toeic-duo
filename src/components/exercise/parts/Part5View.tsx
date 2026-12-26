import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { EyeOff } from 'lucide-react';
import { GRAMMAR_TAGS, type ToeicQuestion } from '../../../types/toeic';
import { MiloMascot } from '../../ui/MiloMascot';
import { useEliminatedChoices } from '../../../hooks/useEliminatedChoices';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export interface Part5ViewProps {
  question: ToeicQuestion;
  selectedIndex: number | null;
  onSelect: (index: number | null) => void;
  revealed: boolean;
  disabled?: boolean;
  examMode?: boolean;
}

export const Part5View: React.FC<Part5ViewProps> = ({
  question,
  selectedIndex,
  onSelect,
  revealed,
  disabled = false,
  examMode = false,
}) => {
  const prompt = question.prompt ?? '';
  const { isEliminated, toggleEliminated, startLongPress, cancelLongPress } =
    useEliminatedChoices(question.id);
  const parts = prompt.split(/_{3,}/g);
  const tagMeta = question.grammarTag
    ? GRAMMAR_TAGS.find((t) => t.id === question.grammarTag)
    : undefined;

  const blankValue = revealed
    ? question.choices[question.correctIndex]
    : selectedIndex !== null
      ? question.choices[selectedIndex]
      : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-extrabold uppercase tracking-wider text-[#777777] dark:text-slate-400">
          Part 5 · Phrase à compléter
        </div>
        {revealed && tagMeta && (
          <span className="px-2.5 py-1 rounded-full bg-[#FFF3D6] text-[#C76C00] border border-[#FFC800]/50 text-[11px] font-black">
            {tagMeta.shortFr}
          </span>
        )}
      </div>

      {/* Milo + Speech bubble with interactive animated blank */}
      <div className="flex items-start gap-3">
        {!examMode && (
          <MiloMascot
            mood={
              revealed
                ? selectedIndex === question.correctIndex
                  ? 'celebrate'
                  : 'oops'
                : selectedIndex !== null
                  ? 'happy'
                  : 'speaking'
            }
            size={64}
            interactive
            hintText={
              tagMeta
                ? `Indice : regarde la règle « ${tagMeta.shortFr} ».`
                : 'Regarde les mots juste avant et juste après le trou !'
            }
          />
        )}

        <div className="duo-card relative flex-1 p-4 bg-white dark:bg-[#1B2B33]">
          {!examMode && (
            <span
              className="absolute -left-[8px] top-6 h-3.5 w-3.5 rotate-45 border-b-2 border-l-2 border-[#E5E5E5] bg-white dark:border-[#2B3E47] dark:bg-[#1B2B33]"
              aria-hidden="true"
            />
          )}
          <p className="text-[15px] sm:text-base font-extrabold text-[#3C3C3C] dark:text-slate-100 leading-relaxed">
            {parts.length > 1 ? (
              <>
                {parts[0]}
                <button
                  type="button"
                  disabled={disabled || revealed || selectedIndex === null}
                  onClick={() => onSelect(null)}
                  title={selectedIndex !== null && !revealed ? 'Toucher pour retirer le mot' : undefined}
                  className={`inline-flex min-w-[78px] items-center justify-center mx-1 px-3 py-0.5 rounded-xl border-2 border-b-[3px] font-black align-baseline transition-colors ${
                    revealed
                      ? 'bg-[#D7FFB8] border-[#58CC02] text-[#2D6803]'
                      : selectedIndex !== null
                        ? 'bg-[#DDF4FF] border-[#1CB0F6] text-[#1899D6] cursor-pointer'
                        : 'bg-[#F0F0F0] dark:bg-slate-700 border-[#CBD5E1] text-[#94A3B8]'
                  }`}
                >
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={blankValue ?? 'empty'}
                      initial={{ y: 12, scale: 0.78, opacity: 0 }}
                      animate={{ y: 0, scale: 1, opacity: 1 }}
                      exit={{ y: -8, scale: 0.85, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                    >
                      {blankValue ?? '______'}
                    </motion.span>
                  </AnimatePresence>
                </button>
                {parts.slice(1).join('______')}
              </>
            ) : (
              prompt
            )}
          </p>
        </div>
      </div>

      {/* 4 chunky 3D answer choices */}
      <div className="grid grid-cols-1 gap-2.5">
        {question.choices.map((choiceText, idx) => {
          const isSelected = selectedIndex === idx;
          const isCorrect = revealed && idx === question.correctIndex;
          const isWrongSelected = revealed && isSelected && idx !== question.correctIndex;

          let style =
            'bg-white dark:bg-slate-800 border-[#E5E5E5] dark:border-slate-700 text-[#3C3C3C] dark:text-slate-100 hover:border-[#1CB0F6]';
          if (isCorrect) {
            style =
              'bg-[#D7FFB8] dark:bg-emerald-950/50 border-[#58CC02] text-[#2D6803] dark:text-emerald-200';
          } else if (isWrongSelected) {
            style =
              'bg-[#FFDFE0] dark:bg-rose-950/50 border-[#FF4B4B] text-[#A51D1D] dark:text-rose-200';
          } else if (isSelected) {
            style =
              'bg-[#DDF4FF] dark:bg-sky-950/50 border-[#1CB0F6] text-[#1899D6] dark:text-sky-100 scale-[0.99]';
          }

          const barred = isEliminated(question.id, idx) && !revealed;
          return (
            <div key={LETTERS[idx]} className="flex items-stretch gap-1.5 min-w-0">
              <motion.button
                type="button"
                disabled={disabled}
                whileTap={!disabled ? { scale: 0.97, y: 2 } : undefined}
                onClick={() => onSelect(idx)}
                onPointerDown={() => startLongPress(question.id, idx)}
                onPointerUp={cancelLongPress}
                onPointerLeave={cancelLongPress}
                className={`min-h-[54px] flex-1 min-w-0 px-4 py-3 rounded-2xl border-2 border-b-4 text-left flex items-center gap-3 transition-colors ${style} ${
                  barred ? 'opacity-45 line-through' : ''
                }`}
              >
                <span
                  className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm shrink-0 ${
                    isCorrect
                      ? 'bg-[#58CC02] text-white'
                      : isWrongSelected
                        ? 'bg-[#FF4B4B] text-white'
                        : isSelected
                          ? 'bg-[#1CB0F6] text-white'
                          : 'bg-[#F0F0F0] dark:bg-slate-700 text-[#777777] dark:text-slate-200'
                  }`}
                >
                  {LETTERS[idx]}
                </span>
                <span className="text-sm sm:text-base font-extrabold break-words min-w-0">
                  {choiceText}
                </span>
              </motion.button>
              {!revealed && (
                <button
                  type="button"
                  aria-label={`Éliminer choix ${LETTERS[idx]}`}
                  onClick={() => toggleEliminated(question.id, idx)}
                  className={`flex min-h-[54px] w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-b-4 ${
                    barred
                      ? 'border-[#FF4B4B] bg-[#FFDFE0] text-[#EA2B2B]'
                      : 'border-[#E5E5E5] bg-white text-[#94A3B8]'
                  }`}
                >
                  <EyeOff className="h-4 w-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {revealed && !examMode && tagMeta && (
        <div className="flex items-center gap-2.5 rounded-2xl border-2 border-[#FFC800] bg-[#FFF8DC] px-3 py-2 text-xs font-extrabold text-[#7A5200]">
          <MiloMascot mood="thinking" size={34} />
          <span>
            <strong className="text-[#E07B00]">Milo pointe :</strong> règle « {tagMeta.labelFr} ».
          </span>
        </div>
      )}
    </div>
  );
};
