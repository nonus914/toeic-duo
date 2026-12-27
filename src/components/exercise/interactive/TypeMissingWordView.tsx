import React, { useState } from 'react';
import type { TypeMissingWordExercise } from '../../../types/toeic';
import { AppIcon } from '../../ui/AppIcon';
import { TapToTranslateText } from '../../ui/TapToTranslateText';
import { sfx } from '../../../engine/sfx';
import { DuolingoQuestionStage } from '../DuolingoQuestionStage';

export interface TypeMissingWordViewProps {
  exercise: TypeMissingWordExercise;
  value: string;
  onChange: (val: string) => void;
  revealed: boolean;
  disabled?: boolean;
}

export function normalizeTypedWord(val: string): string {
  return val.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function isTypedWordCorrect(exercise: TypeMissingWordExercise, value: string): boolean {
  const norm = normalizeTypedWord(value);
  if (!norm) return false;
  const accepted = [exercise.missingWord, ...(exercise.acceptedAnswers ?? [])].map(
    normalizeTypedWord,
  );
  return accepted.includes(norm);
}

export const TypeMissingWordView: React.FC<TypeMissingWordViewProps> = ({
  exercise,
  value,
  onChange,
  revealed,
  disabled = false,
}) => {
  const [showHint, setShowHint] = useState(false);
  const isCorrect = revealed && isTypedWordCorrect(exercise, value);

  const parts = exercise.sentenceWithGap.split(/_{3,}/);
  const before = parts[0] ?? '';
  const after = parts.slice(1).join('_____');

  const maskedHint = `${exercise.missingWord.slice(0, 1)}${' _'.repeat(
    Math.max(1, exercise.missingWord.length - 1),
  )}`;

  return (
    <DuolingoQuestionStage
      title={exercise.promptFr || 'Écris le mot manquant'}
      characterId={exercise.characterId}
      accent={exercise.accent}
      seed={exercise.id}
      expression={revealed ? (isCorrect ? 'happy' : 'oops') : 'curious'}
      bubbleContent={
        <span className="leading-[2]">
          <TapToTranslateText text={before} glossary={exercise.glossary} />
          <span
            className={`mx-1 inline-flex min-w-[68px] items-center justify-center rounded-xl border-2 px-2 py-0.5 text-sm font-black ${
              revealed
                ? isCorrect
                  ? 'border-[#58CC02] bg-[#D7FFB8] text-[#2D6803]'
                  : 'border-[#FF4B4B] bg-[#FFDFE0] text-[#A51D1D]'
                : 'border-dashed border-[#84D8FF] bg-[#F2FAFF] text-[#1899D6]'
            }`}
          >
            {revealed ? exercise.missingWord : value.trim() || '_____'}
          </span>
          <TapToTranslateText text={after} glossary={exercise.glossary} />
        </span>
      }
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#E5E5E5] bg-[#F7F7F7] px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800/70">
          <div className="min-w-0 text-xs font-extrabold text-[#555555] dark:text-slate-200">
            Sens attendu : <span className="text-[#1899D6]">{exercise.hintFr}</span>
          </div>
          {!revealed && (
            <button
              type="button"
              onClick={() => {
                sfx.play('tap');
                setShowHint(true);
              }}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border-2 border-b-[3px] border-[#FFC800] bg-[#FFF8DC] px-2.5 text-[11px] font-black text-[#9A6500] active:translate-y-[1px] active:border-b-2"
            >
              <AppIcon name="sparkles" size={14} />
              Indice
            </button>
          )}
        </div>

        {showHint && !revealed && (
          <div className="rounded-xl border-2 border-[#FFC800]/60 bg-[#FFFDF2] px-3 py-2 text-center font-mono text-sm font-black tracking-wider text-[#9A6500]">
            {maskedHint}
          </div>
        )}

        <div>
          <label htmlFor={`type-word-${exercise.id}`} className="sr-only">
            Mot anglais manquant
          </label>
          <input
            id={`type-word-${exercise.id}`}
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled || revealed}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Tape le mot en anglais…"
            className={`min-h-[52px] w-full rounded-2xl border-2 px-4 py-3 text-[16px] font-extrabold outline-none transition-colors ${
              revealed
                ? isCorrect
                  ? 'border-[#58CC02] bg-[#D7FFB8] text-[#2D6803]'
                  : 'border-[#FF4B4B] bg-[#FFDFE0] text-[#A51D1D]'
                : 'border-[#E5E5E5] bg-white text-[#3C3C3C] focus:border-[#1CB0F6] dark:border-slate-600 dark:bg-[#1B2B33] dark:text-white'
            }`}
          />
        </div>
      </div>
    </DuolingoQuestionStage>
  );
};
