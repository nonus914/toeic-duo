import React from 'react';
import { motion } from 'framer-motion';
import type { FillGapTilesExercise } from '../../../types/toeic';
import { TapToTranslateText } from '../../ui/TapToTranslateText';
import { sfx } from '../../../engine/sfx';
import { DuolingoQuestionStage } from '../DuolingoQuestionStage';

export interface FillGapTilesViewProps {
  exercise: FillGapTilesExercise;
  selectedIndex: number | null;
  onSelect: (index: number) => void;
  revealed: boolean;
  disabled?: boolean;
}

export const FillGapTilesView: React.FC<FillGapTilesViewProps> = ({
  exercise,
  selectedIndex,
  onSelect,
  revealed,
  disabled = false,
}) => {
  const isCorrectAnswer = revealed && selectedIndex === exercise.correctIndex;
  const parts = exercise.sentenceWithGap.split(/_{3,}/);
  const before = parts[0] ?? '';
  const after = parts.slice(1).join('_____');
  const shownWord =
    revealed && selectedIndex !== exercise.correctIndex
      ? exercise.choices[exercise.correctIndex]
      : selectedIndex !== null
        ? exercise.choices[selectedIndex]
        : null;

  return (
    <DuolingoQuestionStage
      title={exercise.promptFr || 'Complète la phrase'}
      characterId={exercise.characterId}
      accent={exercise.accent}
      seed={exercise.id}
      expression={revealed ? (isCorrectAnswer ? 'happy' : 'oops') : 'curious'}
      bubbleContent={
        <span className="leading-[2.1]">
          <TapToTranslateText text={before} glossary={exercise.glossary} />
          <motion.span
            key={shownWord ?? 'gap'}
            initial={{ scale: 0.9, opacity: 0.6 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 460, damping: 24 }}
            className={`mx-1 inline-flex min-w-[78px] items-center justify-center rounded-xl border-2 px-2.5 py-0.5 text-center text-sm font-black align-baseline ${
              revealed
                ? isCorrectAnswer
                  ? 'border-[#58CC02] bg-[#D7FFB8] text-[#2D6803]'
                  : 'border-[#58CC02] bg-[#E8F9D4] text-[#2D6803]'
                : shownWord
                  ? 'border-[#1CB0F6] bg-[#DDF4FF] text-[#1899D6]'
                  : 'border-dashed border-[#84D8FF] bg-[#F2FAFF] text-[#94A3B8]'
            }`}
          >
            {shownWord ?? '_____'}
          </motion.span>
          <TapToTranslateText text={after} glossary={exercise.glossary} />
        </span>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        {exercise.choices.map((choice, idx) => {
          const isSelected = selectedIndex === idx;
          const isCorrect = revealed && idx === exercise.correctIndex;
          const isWrong = revealed && isSelected && idx !== exercise.correctIndex;

          let cls =
            'border-[#E5E5E5] border-b-[#CFCFCF] bg-white text-[#3C3C3C] hover:border-[#84D8FF] dark:border-[#2B3E47] dark:border-b-[#0D161A] dark:bg-[#1B2B32] dark:text-[#F1F5F9]';
          if (isCorrect) {
            cls = 'border-[#58CC02] border-b-[#46A302] bg-[#D7FFB8] text-[#2D6803] dark:bg-[#1E3B1B] dark:text-[#8BEA3E]';
          } else if (isWrong) {
            cls = 'border-[#FF4B4B] border-b-[#EA2B2B] bg-[#FFDFE0] text-[#A51D1D] dark:bg-[#3A1E22] dark:text-[#FF8A8A]';
          } else if (isSelected) {
            cls = 'border-[#1CB0F6] border-b-[#1899D6] bg-[#DDF4FF] text-[#1899D6] dark:bg-[#133245] dark:text-[#7DD3FC]';
          }

          return (
            <motion.button
              key={idx}
              type="button"
              disabled={disabled || revealed}
              whileTap={!disabled && !revealed ? { scale: 0.97, y: 2 } : undefined}
              onClick={() => {
                if (disabled || revealed) return;
                sfx.playTileTap();
                onSelect(idx);
              }}
              className={`min-h-[56px] w-full rounded-2xl border-2 border-b-[4px] px-3 py-2.5 text-center text-sm font-black transition-colors active:translate-y-[2px] active:border-b-2 select-none break-words ${cls}`}
            >
              {choice}
            </motion.button>
          );
        })}
      </div>
    </DuolingoQuestionStage>
  );
};
