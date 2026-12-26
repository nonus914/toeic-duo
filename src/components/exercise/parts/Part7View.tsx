import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, EyeOff, Highlighter } from 'lucide-react';
import type { ToeicDocument, ToeicQuestion } from '../../../types/toeic';
import { DocumentRenderer } from '../../visuals/documents/DocumentRenderer';
import { MiloMascot } from '../../ui/MiloMascot';
import { useEliminatedChoices } from '../../../hooks/useEliminatedChoices';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export interface Part7ViewProps {
  groupId: string;
  documents?: ToeicDocument[];
  questions: ToeicQuestion[];
  answers: Record<string, number>;
  onSelectAnswer: (questionId: string, choiceIndex: number) => void;
  revealed: boolean;
  disabled?: boolean;
  examMode?: boolean;
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'will', 'are', 'was',
  'were', 'not', 'but', 'you', 'your', 'our', 'has', 'had', 'been', 'into', 'about',
  'more', 'less', 'than', 'very', 'just', 'can', 'could', 'would', 'should', 'they',
  'their', 'there', 'what', 'when', 'where', 'which', 'who', 'all', 'any', 'some',
  'les', 'des', 'une', 'est', 'pour', 'dans', 'par', 'sur', 'avec', 'plus', 'qui', 'que',
]);

function extractKeywords(questions: ToeicQuestion[]): string[] {
  const words = new Set<string>();
  for (const q of questions) {
    const correct = q.choices[q.correctIndex] ?? '';
    for (const raw of correct.split(/[^a-zA-Z0-9]+/)) {
      const w = raw.toLowerCase();
      if (w.length >= 4 && !STOPWORDS.has(w)) words.add(w);
    }
  }
  return Array.from(words).slice(0, 10);
}

function renderHighlighted(text: string, keywords: string[], active: boolean): React.ReactNode {
  if (!active || keywords.length === 0) return text;
  const escaped = keywords.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  return text.split(regex).map((part, idx) =>
    keywords.includes(part.toLowerCase()) ? (
      <mark key={idx} className="rounded bg-[#FFE066] px-0.5 font-extrabold text-[#3C3C3C]">
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    ),
  );
}

export const Part7View: React.FC<Part7ViewProps> = ({
  groupId,
  documents = [],
  questions,
  answers,
  onSelectAnswer,
  revealed,
  disabled = false,
  examMode = false,
}) => {
  const [activeDocIdx, setActiveDocIdx] = useState(0);
  const [showHighlights, setShowHighlights] = useState(false);
  const [questionsExpanded, setQuestionsExpanded] = useState(true);
  const { isEliminated, toggleEliminated, startLongPress, cancelLongPress } =
    useEliminatedChoices(groupId);

  useEffect(() => {
    setActiveDocIdx(0);
    setShowHighlights(false);
    setQuestionsExpanded(true);
  }, [groupId]);

  const activeDoc = documents[activeDocIdx] ?? documents[0];
  const keywords = extractKeywords(questions);
  const docCountLabel =
    documents.length >= 3
      ? 'Triple passage'
      : documents.length === 2
        ? 'Double passage'
        : 'Lecture simple';

  return (
    <div className="space-y-3 min-w-0 max-w-full">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="truncate text-xs font-extrabold uppercase tracking-wider text-[#777777] dark:text-slate-400">
          Part 7 · {docCountLabel}
        </div>
        {revealed && (
          <button
            type="button"
            onClick={() => setShowHighlights((v) => !v)}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black border transition-colors ${
              showHighlights
                ? 'bg-[#FFE066] border-[#E5A800] text-[#4A3200]'
                : 'bg-white border-[#E5E5E5] text-[#777777]'
            }`}
          >
            <Highlighter className="h-3.5 w-3.5" />
            Indices
          </button>
        )}
      </div>

      {/* Multi-passage sticky compact tabs */}
      {documents.length > 0 && (
        <div className="space-y-2 min-w-0 max-w-full">
          {documents.length > 1 && (
            <div className="sticky top-[52px] z-10 flex gap-1 rounded-2xl border-2 border-[#E5E5E5] bg-[#F7F7F7] p-1 dark:border-slate-700 dark:bg-slate-900">
              {documents.map((doc, idx) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setActiveDocIdx(idx)}
                  className={`flex-1 min-h-[38px] rounded-xl text-xs font-black transition-colors ${
                    idx === activeDocIdx
                      ? 'bg-white dark:bg-slate-800 text-[#1CB0F6] border-2 border-[#84D8FF]'
                      : 'text-[#777777] dark:text-slate-400'
                  }`}
                >
                  Doc {idx + 1}
                </button>
              ))}
            </div>
          )}

          {activeDoc && (
            <div className="max-h-[360px] overflow-y-auto overflow-x-hidden rounded-2xl">
              <DocumentRenderer
                doc={activeDoc}
                renderText={(txt) => renderHighlighted(txt, keywords, showHighlights)}
              />
            </div>
          )}

          {revealed && !examMode && keywords.length > 0 && (
            <div className="flex items-center gap-2 rounded-2xl border-2 border-[#FFC800] bg-[#FFF8DC] px-3 py-2">
              <MiloMascot mood="thinking" size={32} />
              <p className="text-[11px] font-extrabold text-[#7A5200] leading-snug">
                Active « Indices » pour surligner les paraphrases clés.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Collapsible bottom questions drawer */}
      <div className="space-y-2.5 min-w-0 max-w-full">
        <button
          type="button"
          onClick={() => setQuestionsExpanded((v) => !v)}
          className="flex min-h-[42px] w-full items-center justify-between rounded-2xl border-2 border-[#E5E5E5] bg-[#F7F7F7] px-3.5 text-xs font-black uppercase tracking-wider text-[#3C3C3C] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          <span>Questions ({questions.length})</span>
          {questionsExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {questionsExpanded && (
          <div className="space-y-3">
            {questions.map((q, qIdx) => {
              const selected = answers[q.id] ?? null;
              return (
                <div key={q.id} className="duo-card bg-white dark:bg-slate-800/70 p-3 space-y-2">
                  <div className="text-sm font-black text-[#3C3C3C] dark:text-slate-100 leading-snug break-words">
                    <span className="text-[#1CB0F6] mr-1.5">{qIdx + 1}.</span>
                    {q.prompt}
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {q.choices.map((choiceText, idx) => {
                      const isSelected = selected === idx;
                      const isCorrect = revealed && idx === q.correctIndex;
                      const isWrongSelected = revealed && isSelected && idx !== q.correctIndex;
                      const barred = isEliminated(q.id, idx) && !revealed;

                      let style =
                        'bg-[#F8FAFC] dark:bg-slate-900 border-[#E5E5E5] dark:border-slate-700 text-[#3C3C3C] dark:text-slate-100';
                      if (isCorrect) {
                        style = 'bg-[#D7FFB8] border-[#58CC02] text-[#2D6803]';
                      } else if (isWrongSelected) {
                        style = 'bg-[#FFDFE0] border-[#FF4B4B] text-[#A51D1D]';
                      } else if (isSelected) {
                        style = 'bg-[#DDF4FF] border-[#1CB0F6] text-[#1899D6]';
                      }

                      return (
                        <div key={LETTERS[idx]} className="flex items-stretch gap-1.5 min-w-0">
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => onSelectAnswer(q.id, idx)}
                            onPointerDown={() => startLongPress(q.id, idx)}
                            onPointerUp={cancelLongPress}
                            onPointerLeave={cancelLongPress}
                            className={`min-h-[44px] flex-1 min-w-0 px-3 py-2 rounded-xl border-2 border-b-[3px] text-left flex items-center gap-2 transition-all ${style} ${
                              barred ? 'opacity-45 line-through' : ''
                            }`}
                          >
                            <span
                              className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${
                                isCorrect
                                  ? 'bg-[#58CC02] text-white'
                                  : isWrongSelected
                                    ? 'bg-[#FF4B4B] text-white'
                                    : isSelected
                                      ? 'bg-[#1CB0F6] text-white'
                                      : 'bg-[#E5E5E5] text-[#555555]'
                              }`}
                            >
                              {LETTERS[idx]}
                            </span>
                            <span className="text-xs sm:text-sm font-bold leading-snug break-words min-w-0">
                              {choiceText}
                            </span>
                          </button>
                          {!revealed && (
                            <button
                              type="button"
                              aria-label={`Éliminer choix ${LETTERS[idx]}`}
                              onClick={() => toggleEliminated(q.id, idx)}
                              className={`flex min-h-[44px] w-9 shrink-0 items-center justify-center rounded-xl border-2 ${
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
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/70 rounded-xl p-2.5 border border-slate-200 dark:border-slate-700 break-words">
                      {q.explanationFr}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
