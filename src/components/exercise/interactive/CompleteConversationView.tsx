import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { CompleteConversationExercise } from '../../../types/toeic';
import { CastCharacter } from '../../ui/CastCharacter';
import { DualSpeedAudioButtons } from '../../ui/DualSpeedAudioButtons';
import { TapToTranslateText } from '../../ui/TapToTranslateText';
import { MiloMascot } from '../../ui/MiloMascot';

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

  const chosenReply =
    revealed && selectedIndex !== exercise.correctIndex
      ? exercise.choices[exercise.correctIndex]
      : selectedIndex !== null
        ? exercise.choices[selectedIndex]
        : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-black uppercase tracking-wider text-[#1899D6]">
          Complète la conversation · Part 2
        </span>
        <span className="rounded-full bg-[#DDF4FF] px-2.5 py-0.5 text-[10px] font-black text-[#1899D6]">
          {exercise.accent}
        </span>
      </div>

      {/* Incoming audio bubble with tap-to-translate + 1x/0.75x turtle button */}
      <div className="flex items-start gap-3">
        <CastCharacter accent={exercise.accent} size={58} speaking={speaking} showLabel={false} />
        <div className="duo-card flex-1 space-y-2.5 p-3.5 bg-white dark:bg-[#1B2B33]">
          <div className="text-[10px] font-black uppercase tracking-wider text-[#1899D6]">
            {exercise.speaker} · {exercise.accent}
          </div>
          <div className="text-sm sm:text-[15px] font-extrabold text-[#3C3C3C] dark:text-white leading-snug">
            <TapToTranslateText text={exercise.incomingText} glossary={exercise.glossary} />
          </div>
          <DualSpeedAudioButtons
            text={exercise.incomingText}
            audioUrl={exercise.audioUrl}
            accent={exercise.accent}
            normalLabel="Écouter"
            slowLabel="0.75x"
            compact
            onSpeakingChange={setSpeaking}
          />
        </div>
      </div>

      {/* Empty/filled reply bubble */}
      <div className="flex items-end justify-end gap-2.5">
        <div
          className={`min-h-[54px] max-w-[82%] flex-1 rounded-2xl border-2 px-4 py-3 text-sm font-black transition-colors ${
            revealed
              ? selectedIndex === exercise.correctIndex
                ? 'border-[#58CC02] bg-[#D7FFB8] text-[#2D6803]'
                : 'border-[#58CC02] bg-[#E8F9D4] text-[#2D6803]'
              : chosenReply
                ? 'border-[#1CB0F6] bg-[#DDF4FF] text-[#1899D6]'
                : 'border-dashed border-[#CBD5E1] bg-[#F8FAFC] text-[#94A3B8]'
          }`}
        >
          <AnimatePresence mode="wait">
            <motion.span
              key={chosenReply ?? 'empty'}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className="block"
            >
              {chosenReply ?? 'Choisis ta réponse ci-dessous…'}
            </motion.span>
          </AnimatePresence>
        </div>
        <MiloMascot
          mood={
            revealed
              ? selectedIndex === exercise.correctIndex
                ? 'celebrate'
                : 'oops'
              : selectedIndex !== null
                ? 'happy'
                : 'idle'
          }
          size={48}
          interactive
          hintText="Regarde le 1er mot (Who, Where, When, Why, Didn’t…) !"
        />
      </div>

      {/* 3 tactile reply cards */}
      <div className="space-y-2.5">
        {exercise.choices.map((reply, idx) => {
          const isSelected = selectedIndex === idx;
          const isCorrect = revealed && idx === exercise.correctIndex;
          const isWrong = revealed && isSelected && idx !== exercise.correctIndex;

          let cls =
            'border-[#E5E5E5] border-b-[#CFCFCF] bg-white text-[#3C3C3C] hover:border-[#84D8FF]';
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
              whileTap={!disabled && !revealed ? { scale: 0.98, y: 2 } : undefined}
              onClick={() => onSelect(idx)}
              className={`min-h-[52px] w-full rounded-2xl border-2 border-b-[4px] px-4 py-3 text-left text-sm font-extrabold transition-colors ${cls}`}
            >
              {reply}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
