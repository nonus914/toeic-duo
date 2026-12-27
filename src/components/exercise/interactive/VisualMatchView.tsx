import React, { useState } from 'react';
import { motion } from 'framer-motion';
import type { VisualMatchExercise } from '../../../types/toeic';
import { sfx } from '../../../engine/sfx';
import {
  BusinessIllustration,
  type BusinessIllustrationName,
} from '../../ui/BusinessIllustration';
import { TapToTranslateText } from '../../ui/TapToTranslateText';
import { DuolingoQuestionStage } from '../DuolingoQuestionStage';

export interface VisualMatchViewProps {
  exercise: VisualMatchExercise;
  selectedIndex: number | null;
  onSelect: (index: number) => void;
  revealed: boolean;
  disabled?: boolean;
}

export const VisualMatchView: React.FC<VisualMatchViewProps> = ({
  exercise,
  selectedIndex,
  onSelect,
  revealed,
  disabled = false,
}) => {
  const [speaking, setSpeaking] = useState(false);
  const isCorrectAnswer = revealed && selectedIndex === exercise.correctIndex;

  return (
    <DuolingoQuestionStage
      title={exercise.promptFr || 'Choisis la bonne illustration'}
      characterId={exercise.characterId}
      accent={exercise.accent}
      seed={exercise.id}
      expression={revealed ? (isCorrectAnswer ? 'happy' : 'oops') : 'curious'}
      speaking={speaking}
      audioProps={{
        text: exercise.targetWord,
        audioUrl: exercise.audioUrl,
        accent: exercise.accent,
        normalLabel: 'Écouter',
        slowLabel: '0.75x',
        onSpeakingChange: setSpeaking,
      }}
      bubbleContent={
        <div className="inline-flex items-center rounded-xl bg-[#DDF4FF] px-3 py-1 text-base font-black text-[#1899D6] dark:bg-[#133245] dark:text-[#7DD3FC]">
          <TapToTranslateText text={exercise.targetWord} glossary={exercise.glossary} />
        </div>
      }
    >
      <div
        data-testid="visual-match-grid"
        className="grid grid-cols-2 gap-3"
      >
        {exercise.choices.map((choice, idx) => {
          const isSelected = selectedIndex === idx;
          const isCorrect = revealed && idx === exercise.correctIndex;
          const isWrong = revealed && isSelected && idx !== exercise.correctIndex;

          let cls =
            'border-[#E5E5E5] border-b-[#CFCFCF] bg-white text-[#3C3C3C] hover:border-[#84D8FF] dark:border-[#2B3E47] dark:border-b-[#0D161A] dark:bg-[#1B2B32] dark:text-[#F1F5F9]';
          if (isCorrect) {
            cls =
              'border-[#58CC02] border-b-[#46A302] bg-[#D7FFB8] text-[#2D6803] dark:bg-[#1E3B1B] dark:text-[#8BEA3E]';
          } else if (isWrong) {
            cls =
              'border-[#FF4B4B] border-b-[#EA2B2B] bg-[#FFDFE0] text-[#A51D1D] dark:bg-[#3A1E22] dark:text-[#FF8A8A]';
          } else if (isSelected) {
            cls =
              'border-[#1CB0F6] border-b-[#1899D6] bg-[#DDF4FF] text-[#1899D6] dark:bg-[#133245] dark:text-[#7DD3FC]';
          }

          return (
            <motion.button
              key={`${exercise.id}-vm-${idx}`}
              type="button"
              data-testid={`visual-match-card-${idx}`}
              disabled={disabled || revealed}
              whileTap={!disabled && !revealed ? { scale: 0.97, y: 2 } : undefined}
              onClick={() => {
                if (disabled || revealed) return;
                sfx.playTileTap();
                onSelect(idx);
              }}
              className={`flex min-h-[126px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-b-[4px] p-3 text-center transition-colors active:translate-y-[2px] active:border-b-2 select-none ${cls}`}
            >
              <BusinessIllustration
                name={choice.illustration as BusinessIllustrationName}
                size={60}
                alt={choice.label}
              />
              <span className="text-xs font-black leading-tight break-words">
                {choice.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </DuolingoQuestionStage>
  );
};
