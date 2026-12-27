import React, { useState } from 'react';
import { motion } from 'framer-motion';
import type { CompleteConversationExercise } from '../../../types/toeic';
import { TapToTranslateText } from '../../ui/TapToTranslateText';
import { sfx } from '../../../engine/sfx';
import { DuolingoQuestionStage } from '../DuolingoQuestionStage';

export interface CompleteConversationViewProps {
  exercise: CompleteConversationExercise;
  selectedIndex: number | null;
  onSelect: (index: number) => void;
  revealed: boolean;
  disabled?: boolean;
}

export const CompleteConversationView: React.FC<CompleteConversationViewProps> = ({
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
      title="Complète la conversation"
      characterId={exercise.characterId}
      speaker={exercise.speaker}
      accent={exercise.accent}
      seed={exercise.id}
      expression={revealed ? (isCorrectAnswer ? 'happy' : 'oops') : 'neutral'}
      speaking={speaking}
      audioProps={{
        text: exercise.incomingText,
        audioUrl: exercise.audioUrl,
        accent: exercise.accent,
        normalLabel: 'Écouter',
        slowLabel: '0.75x',
        onSpeakingChange: setSpeaking,
      }}
      bubbleContent={
        <TapToTranslateText text={exercise.incomingText} glossary={exercise.glossary} />
      }
    >
      <div className="space-y-2.5">
        {exercise.choices.map((reply, idx) => {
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
              whileTap={!disabled && !revealed ? { scale: 0.985, y: 2 } : undefined}
              onClick={() => {
                sfx.playTileTap();
                onSelect(idx);
              }}
              className={`min-h-[52px] w-full rounded-2xl border-2 border-b-[4px] px-4 py-3 text-left text-sm font-extrabold transition-colors active:translate-y-[2px] active:border-b-2 select-none ${cls}`}
            >
              {reply}
            </motion.button>
          );
        })}
      </div>
    </DuolingoQuestionStage>
  );
};
