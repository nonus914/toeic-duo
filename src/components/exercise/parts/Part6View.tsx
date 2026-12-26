import React, { useState } from 'react';
import { EyeOff } from 'lucide-react';
import { GRAMMAR_TAGS, type ToeicDocument, type ToeicQuestion } from '../../../types/toeic';
import { MiloMascot } from '../../ui/MiloMascot';
import { DocumentRenderer } from '../../visuals/documents/DocumentRenderer';
import { useEliminatedChoices } from '../../../hooks/useEliminatedChoices';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export interface Part6ViewProps {
  groupId: string;
  documents?: ToeicDocument[];
  questions: ToeicQuestion[];
  answers: Record<string, number>;
  onSelectAnswer: (questionId: string, choiceIndex: number) => void;
  revealed: boolean;
  disabled?: boolean;
  examMode?: boolean;
}

export const Part6View: React.FC<Part6ViewProps> = ({
  documents = [],
  questions,
  answers,
  onSelectAnswer,
  revealed,
  disabled = false,
  examMode = false,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const { isEliminated, toggleEliminated, startLongPress, cancelLongPress } =
    useEliminatedChoices(questions[0]?.id ?? 'p6');
  const activeQ = questions[activeIdx] ?? questions[0];
  const doc = documents[0];

  if (!activeQ) return null;

  const renderPassageWithBlanks = (content: string) => {
    const tokens = content.split(/(\[\d+\])/g);
    return tokens.map((tok, i) => {
      const match = tok.match(/^\[(\d+)\]$/);
      if (!match) return <span key={i}>{tok}</span>;
      const blankNum = Number(match[1]);
      const qIdx = questions.findIndex((_, idx) => idx + 1 === blankNum);
      const q = qIdx >= 0 ? questions[qIdx] : undefined;
      if (!q) return <span key={i}>{tok}</span>;

      const selected = answers[q.id];
      const isFocused = qIdx === activeIdx;
      const isCorrect = revealed && selected === q.correctIndex;
      const isWrong = revealed && selected !== undefined && selected !== q.correctIndex;

      let pillClass =
        'bg-slate-100 dark:bg-slate-700 border-slate-300 dark:border-slate-500 text-slate-800 dark:text-slate-100';
      if (isCorrect) {
        pillClass = 'bg-emerald-100 dark:bg-emerald-900/60 border-[#58CC02] text-emerald-800 dark:text-emerald-200';
      } else if (isWrong) {
        pillClass = 'bg-rose-100 dark:bg-rose-900/60 border-[#FF4B4B] text-rose-800 dark:text-rose-200';
      } else if (isFocused) {
        pillClass = 'bg-sky-100 dark:bg-sky-900/60 border-[#1CB0F6] text-sky-900 dark:text-sky-100 ring-2 ring-[#1CB0F6]/40';
      } else if (selected !== undefined) {
        pillClass = 'bg-sky-50 dark:bg-sky-950/40 border-[#1CB0F6] text-sky-800 dark:text-sky-200';
      }

      const display =
        revealed && selected === undefined
          ? `[${blankNum}]`
          : revealed
            ? `(${blankNum}) ${q.choices[q.correctIndex]}`
            : selected !== undefined
              ? `(${blankNum}) ${LETTERS[selected]}`
              : `[ ${blankNum} ]`;

      return (
        <button
          key={i}
          type="button"
          onClick={() => setActiveIdx(qIdx)}
          className={`inline-block mx-1 my-0.5 px-2.5 py-0.5 rounded-lg border-2 font-extrabold text-xs sm:text-sm align-baseline transition-colors ${pillClass}`}
        >
          {display}
        </button>
      );
    });
  };

  const tagMeta = activeQ.grammarTag
    ? GRAMMAR_TAGS.find((t) => t.id === activeQ.grammarTag)
    : undefined;
  const selected = answers[activeQ.id] ?? null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Part 6 • Text Completion
        </div>
        <div className="flex gap-1.5">
          {questions.map((q, idx) => {
            const answered = answers[q.id] !== undefined;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`w-8 h-8 rounded-xl text-xs font-extrabold border-2 transition-colors ${
                  idx === activeIdx
                    ? 'bg-[#1CB0F6] border-[#1899D6] text-white'
                    : answered
                      ? 'bg-sky-50 dark:bg-sky-950/40 border-[#1CB0F6]/50 text-[#1CB0F6]'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Document card */}
      {doc && <DocumentRenderer doc={doc} renderText={renderPassageWithBlanks} />}

      {/* Active blank options */}
      <div className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
            Blanc [{activeIdx + 1}]{activeQ.prompt ? ` — ${activeQ.prompt}` : ''}
          </div>
          {revealed && tagMeta && (
            <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 text-[11px] font-extrabold">
              {tagMeta.shortFr}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2">
          {activeQ.choices.map((choiceText, idx) => {
            const isSelected = selected === idx;
            const isCorrect = revealed && idx === activeQ.correctIndex;
            const isWrongSelected = revealed && isSelected && idx !== activeQ.correctIndex;

            let style =
              'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-[#1CB0F6]';
            if (isCorrect) {
              style =
                'bg-emerald-50 dark:bg-emerald-950/50 border-[#58CC02] text-emerald-800 dark:text-emerald-200';
            } else if (isWrongSelected) {
              style =
                'bg-rose-50 dark:bg-rose-950/50 border-[#FF4B4B] text-rose-800 dark:text-rose-200';
            } else if (isSelected) {
              style =
                'bg-sky-50 dark:bg-sky-950/50 border-[#1CB0F6] text-sky-900 dark:text-sky-100';
            }

            const barred = isEliminated(activeQ.id, idx) && !revealed;
            return (
              <div key={LETTERS[idx]} className="flex items-stretch gap-1.5 min-w-0">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectAnswer(activeQ.id, idx)}
                  onPointerDown={() => startLongPress(activeQ.id, idx)}
                  onPointerUp={cancelLongPress}
                  onPointerLeave={cancelLongPress}
                  className={`min-h-[48px] flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border-2 text-left flex items-start gap-2.5 transition-colors ${style} ${
                    barred ? 'opacity-45 line-through' : ''
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-extrabold text-xs shrink-0 mt-0.5 ${
                      isCorrect
                        ? 'bg-[#58CC02] text-white'
                        : isWrongSelected
                          ? 'bg-[#FF4B4B] text-white'
                          : isSelected
                            ? 'bg-[#1CB0F6] text-white'
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {LETTERS[idx]}
                  </span>
                  <span className="text-sm font-semibold leading-snug break-words min-w-0">
                    {choiceText}
                  </span>
                </button>
                {!revealed && (
                  <button
                    type="button"
                    aria-label={`Éliminer choix ${LETTERS[idx]}`}
                    onClick={() => toggleEliminated(activeQ.id, idx)}
                    className={`flex min-h-[48px] w-9 shrink-0 items-center justify-center rounded-xl border-2 ${
                      barred
                        ? 'border-[#FF4B4B] bg-[#FFDFE0] text-[#EA2B2B]'
                        : 'border-[#E5E5E5] bg-white text-[#94A3B8]'
                    }`}
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {revealed && (
          <div className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200 bg-[#FFF8DC] dark:bg-slate-900 rounded-xl p-2.5 border border-[#FFC800] dark:border-slate-700">
            {!examMode && <MiloMascot mood="thinking" size={34} />}
            <p className="font-bold leading-relaxed">{activeQ.explanationFr}</p>
          </div>
        )}
      </div>
    </div>
  );
};
