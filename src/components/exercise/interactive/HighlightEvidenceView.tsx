import React from 'react';
import { motion } from 'framer-motion';
import { Mail } from 'lucide-react';
import type { HighlightEvidenceExercise } from '../../../types/toeic';
import { MiloMascot } from '../../ui/MiloMascot';
import { TapToTranslateText } from '../../ui/TapToTranslateText';

export interface HighlightEvidenceViewProps {
  exercise: HighlightEvidenceExercise;
  selectedIndex: number | null;
  onSelect: (index: number) => void;
  revealed: boolean;
  disabled?: boolean;
}

export const HighlightEvidenceView: React.FC<HighlightEvidenceViewProps> = ({
  exercise,
  selectedIndex,
  onSelect,
  revealed,
  disabled = false,
}) => {
  const isOk = revealed && selectedIndex === exercise.correctSentenceIndex;

  return (
    <div className="space-y-4">
      <div className="text-xs font-black uppercase tracking-wider text-[#1899D6]">
        Trouve la preuve dans le texte · Part 7
      </div>

      {/* Milo scanning question */}
      <div className="flex items-start gap-3">
        <MiloMascot
          mood={revealed ? (isOk ? 'celebrate' : 'oops') : 'thinking'}
          size={58}
          interactive
          hintText="Scanne le texte pour repérer la date, le chiffre ou la paraphrase exacte !"
        />
        <div className="duo-card flex-1 p-3.5 text-sm font-black text-[#3C3C3C] dark:text-white bg-[#EAF7FF] border-[#84D8FF]">
          {exercise.questionFr}
        </div>
      </div>

      {/* Email / memo card with clickable sentences */}
      <div className="duo-card overflow-hidden bg-white dark:bg-[#1B2B33]">
        <div className="flex items-center gap-2 border-b-2 border-[#E5E5E5] bg-[#F8FAFC] px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-900">
          <Mail className="h-4 w-4 text-[#1CB0F6] shrink-0" />
          <div className="min-w-0">
            <div className="truncate text-xs font-black text-[#3C3C3C] dark:text-white">
              {exercise.docTitle}
            </div>
            <div className="text-[10px] font-bold uppercase text-[#777777]">
              {exercise.docType} · Touche la phrase preuve
            </div>
          </div>
        </div>

        <div className="space-y-2 p-3">
          {exercise.sentences.map((sentence, idx) => {
            const isSelected = selectedIndex === idx;
            const isCorrect = revealed && idx === exercise.correctSentenceIndex;
            const isWrong = revealed && isSelected && idx !== exercise.correctSentenceIndex;

            let cls =
              'border-[#E5E5E5] bg-white text-[#3C3C3C] hover:border-[#84D8FF]';
            if (isCorrect) {
              cls = 'border-[#58CC02] bg-[#D7FFB8] text-[#2D6803]';
            } else if (isWrong) {
              cls = 'border-[#FF4B4B] bg-[#FFDFE0] text-[#A51D1D]';
            } else if (isSelected) {
              cls = 'border-[#1CB0F6] bg-[#DDF4FF] text-[#1899D6]';
            }

            return (
              <motion.button
                key={idx}
                type="button"
                disabled={disabled || revealed}
                whileTap={!disabled && !revealed ? { scale: 0.99 } : undefined}
                onClick={() => onSelect(idx)}
                className={`w-full rounded-xl border-2 px-3 py-2.5 text-left text-xs sm:text-sm font-bold leading-relaxed transition-colors ${cls}`}
              >
                <TapToTranslateText text={sentence} glossary={exercise.glossary} />
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
