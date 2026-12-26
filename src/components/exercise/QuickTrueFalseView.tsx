import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Timer, X } from 'lucide-react';
import type { ToeicQuestion } from '../../types/toeic';
import { MiloMascot } from '../ui/MiloMascot';

export interface QuickTrueFalseViewProps {
  question: ToeicQuestion;
  candidateChoiceIdx: number;
  selectedBool: boolean | null;
  onSelect: (val: boolean) => void;
  revealed: boolean;
  disabled?: boolean;
}

export const QuickTrueFalseView: React.FC<QuickTrueFalseViewProps> = ({
  question,
  candidateChoiceIdx,
  selectedBool,
  onSelect,
  revealed,
  disabled = false,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(12);
  const candidateWord = question.choices[candidateChoiceIdx] ?? question.choices[0];
  const filledSentence = (question.prompt ?? '').replace(/_{3,}/g, candidateWord);
  const truth = candidateChoiceIdx === question.correctIndex;

  useEffect(() => {
    setSecondsLeft(12);
  }, [question.id]);

  useEffect(() => {
    if (revealed || disabled) return;
    if (secondsLeft <= 0) {
      if (selectedBool === null) onSelect(!truth);
      return;
    }
    const t = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [secondsLeft, revealed, disabled, selectedBool, onSelect, truth]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-[#FFF3D6] px-3 py-1 text-xs font-black text-[#C76C00]">
          Défi éclair · Vrai ou Faux ?
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-xs font-black ${
            secondsLeft <= 4
              ? 'bg-[#FFDFE0] text-[#EA2B2B]'
              : 'bg-[#DDF4FF] text-[#1899D6]'
          }`}
        >
          <Timer className="h-3.5 w-3.5" />
          {secondsLeft}s
        </span>
      </div>

      <div className="flex items-center gap-3">
        <MiloMascot
          mood={revealed ? (selectedBool === truth ? 'celebrate' : 'oops') : 'thinking'}
          size={64}
          interactive
          hintText="Est-ce que cette phrase est grammaticalement correcte ?"
        />
        <div className="duo-card flex-1 p-4 bg-white dark:bg-[#1B2B33]">
          <div className="mb-1 text-[10px] font-black uppercase tracking-wider text-[#1CB0F6]">
            Cette phrase est-elle correcte ?
          </div>
          <p className="text-base font-extrabold leading-relaxed text-[#3C3C3C] dark:text-slate-100">
            « {filledSentence.replace(candidateWord, '')}
            <mark className="mx-0.5 rounded-lg bg-[#FFF3D6] px-1.5 py-0.5 font-black text-[#C76C00]">
              {candidateWord}
            </mark>
            »
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {[
          { val: true, label: 'Vrai', Icon: Check, color: '#58CC02', shadow: '#46A302' },
          { val: false, label: 'Faux', Icon: X, color: '#FF4B4B', shadow: '#EA2B2B' },
        ].map(({ val, label, Icon, color, shadow }) => {
          const isSelected = selectedBool === val;
          return (
            <motion.button
              key={label}
              type="button"
              disabled={disabled}
              whileTap={!disabled ? { scale: 0.95, y: 3 } : undefined}
              onClick={() => onSelect(val)}
              className="flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-b-[5px] font-black transition-all"
              style={{
                backgroundColor: isSelected ? color : '#FFFFFF',
                borderColor: isSelected ? color : '#E5E5E5',
                borderBottomColor: isSelected ? shadow : '#D0D0D0',
                color: isSelected ? '#FFFFFF' : '#3C3C3C',
              }}
            >
              <Icon className="h-6 w-6 stroke-[3]" />
              <span className="text-base">{label}</span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
