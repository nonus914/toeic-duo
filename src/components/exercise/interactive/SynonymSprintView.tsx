import React from 'react';
import { motion } from 'framer-motion';
import type { SynonymSprintExercise } from '../../../types/toeic';
import { AppIcon, type AppIconName } from '../../ui/AppIcon';
import { sfx } from '../../../engine/sfx';
import { DuolingoQuestionStage } from '../DuolingoQuestionStage';

export interface SynonymSprintViewProps {
  exercise: SynonymSprintExercise;
  selectedIndex: number | null;
  onSelect: (index: number) => void;
  revealed: boolean;
  disabled?: boolean;
}

const DEFAULT_ICONS: AppIconName[] = ['target', 'sparkles', 'bolt', 'flag'];

const VALID_ICON_NAMES = new Set<string>([
  'flame',
  'bolt',
  'target',
  'book',
  'check',
  'cross',
  'turtle',
  'speaker',
  'trophy',
  'lock',
  'headphones',
  'clock',
  'flag',
  'shield',
  'sparkles',
  'download',
  'upload',
  'mute',
  'unmute',
  'heart',
  'heart-broken',
]);

export const SynonymSprintView: React.FC<SynonymSprintViewProps> = ({
  exercise,
  selectedIndex,
  onSelect,
  revealed,
  disabled = false,
}) => {
  const isCorrectAnswer = revealed && selectedIndex === exercise.correctIndex;
  const isOddOneOut = exercise.mode === 'odd-one-out';

  return (
    <DuolingoQuestionStage
      title={exercise.promptFr || (isOddOneOut ? 'Chasse l’intrus' : 'Trouve le synonyme')}
      characterId={exercise.characterId}
      accent={exercise.accent}
      seed={exercise.id}
      expression={revealed ? (isCorrectAnswer ? 'happy' : 'oops') : 'neutral'}
      bubbleContent={
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-xl bg-[#FFF3D6] px-3 py-1 text-base font-black text-[#C76C00]">
            <span>{exercise.targetWord}</span>
          </div>
          {exercise.contextSentence && (
            <p className="text-xs font-bold leading-snug text-[#777777] dark:text-slate-300">
              « {exercise.contextSentence} »
            </p>
          )}
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        {exercise.choices.map((choice, idx) => {
          const isSelected = selectedIndex === idx;
          const isCorrect = revealed && idx === exercise.correctIndex;
          const isWrong = revealed && isSelected && idx !== exercise.correctIndex;
          const iconName: AppIconName =
            choice.icon && VALID_ICON_NAMES.has(choice.icon)
              ? (choice.icon as AppIconName)
              : DEFAULT_ICONS[idx % DEFAULT_ICONS.length];

          let cls =
            'border-[#E5E5E5] border-b-[#CFCFCF] bg-white text-[#3C3C3C] hover:border-[#84D8FF] dark:bg-[#1B2B33] dark:text-white dark:border-slate-700';
          if (isCorrect) {
            cls = 'border-[#58CC02] border-b-[#46A302] bg-[#D7FFB8] text-[#2D6803]';
          } else if (isWrong) {
            cls = 'border-[#FF4B4B] border-b-[#EA2B2B] bg-[#FFDFE0] text-[#A51D1D]';
          } else if (isSelected) {
            cls = 'border-[#1CB0F6] border-b-[#1899D6] bg-[#DDF4FF] text-[#1899D6]';
          }

          return (
            <motion.button
              key={idx}
              type="button"
              disabled={disabled || revealed}
              whileTap={!disabled && !revealed ? { scale: 0.97, y: 2 } : undefined}
              onClick={() => {
                if (disabled || revealed) return;
                sfx.play('tap');
                onSelect(idx);
              }}
              className={`flex min-h-[82px] w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-b-[4px] px-3 py-3 text-center transition-colors select-none ${cls}`}
            >
              <AppIcon name={iconName} size={24} />
              <span className="text-sm font-black leading-tight break-words">{choice.word}</span>
              {revealed && choice.hintFr && (
                <span className="text-[10px] font-bold opacity-80 leading-tight">
                  {choice.hintFr}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
    </DuolingoQuestionStage>
  );
};
