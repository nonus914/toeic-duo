import React, { useEffect, useState } from 'react';
import { Calendar, Clock, Highlighter, Plane, ReceiptText } from 'lucide-react';
import type { ToeicDocument, ToeicQuestion } from '../../../types/toeic';
import { CastCharacter, pickCastForQuestion } from '../../ui/CastCharacter';
import { MiloMascot } from '../../ui/MiloMascot';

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
      if (w.length >= 4 && !STOPWORDS.has(w)) {
        words.add(w);
      }
    }
  }
  return Array.from(words).slice(0, 10);
}

function renderHighlighted(text: string, keywords: string[], active: boolean): React.ReactNode {
  if (!active || keywords.length === 0) return text;
  const escaped = keywords.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    keywords.includes(part.toLowerCase()) ? (
      <mark key={idx} className="rounded bg-[#FFE066] px-0.5 font-extrabold text-[#3C3C3C]">
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    ),
  );
}

/** Structured data-driven Invoice renderer (parsed directly from doc.content). */
const InvoiceDocCard: React.FC<{
  doc: ToeicDocument;
  keywords: string[];
  highlight: boolean;
}> = ({ doc, keywords, highlight }) => {
  const lines = doc.content.split('\n').map((l) => l.trim()).filter(Boolean);
  let vendor = '';
  let invoiceNo = '';
  let date = '';
  let total = '';
  let terms = '';
  const items: Array<{ label: string; amount: string }> = [];

  for (const line of lines) {
    if (/^vendor:/i.test(line)) vendor = line.replace(/^vendor:\s*/i, '');
    else if (/^invoice\s*#?:/i.test(line)) invoiceNo = line.replace(/^invoice\s*#?:\s*/i, '');
    else if (/^date:/i.test(line)) date = line.replace(/^date:\s*/i, '');
    else if (/^total\s*due:/i.test(line)) total = line.replace(/^total\s*due:\s*/i, '');
    else if (/^payment\s*terms:/i.test(line)) terms = line.replace(/^payment\s*terms:\s*/i, '');
    else if (line.startsWith('-')) {
      const cleaned = line.replace(/^-\s*/, '');
      const colonIdx = cleaned.lastIndexOf(':');
      if (colonIdx > 0) {
        items.push({
          label: cleaned.slice(0, colonIdx).trim(),
          amount: cleaned.slice(colonIdx + 1).trim(),
        });
      } else {
        items.push({ label: cleaned, amount: '' });
      }
    }
  }

  if (items.length === 0) {
    return (
      <div className="text-sm font-semibold text-[#3C3C3C] dark:text-slate-100 whitespace-pre-line leading-relaxed">
        {renderHighlighted(doc.content, keywords, highlight)}
      </div>
    );
  }

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-2 rounded-xl bg-[#F8FAFC] p-3 border border-[#E5E5E5] dark:bg-slate-900 dark:border-slate-700">
        <div>
          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#1CB0F6]">
            <ReceiptText className="h-3.5 w-3.5" />
            Facture officielle
          </div>
          <div className="mt-0.5 text-sm font-black text-[#3C3C3C] dark:text-white">
            {renderHighlighted(vendor || doc.title, keywords, highlight)}
          </div>
        </div>
        <div className="text-right font-mono">
          {invoiceNo && <div className="font-black text-[#3C3C3C] dark:text-white">#{invoiceNo}</div>}
          {date && <div className="text-[11px] font-bold text-[#777777]">{date}</div>}
        </div>
      </div>

      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b-2 border-[#E5E5E5] text-left text-[10px] font-black uppercase text-[#777777]">
            <th className="py-1.5 pr-2">Description</th>
            <th className="py-1.5 pl-2 text-right">Montant</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => (
            <tr key={idx} className="border-b border-[#F0F0F0] dark:border-slate-700">
              <td className="py-2 pr-2 font-bold text-[#3C3C3C] dark:text-slate-100">
                {renderHighlighted(item.label, keywords, highlight)}
              </td>
              <td className="py-2 pl-2 text-right font-mono font-black text-[#3C3C3C] dark:text-white">
                {renderHighlighted(item.amount, keywords, highlight)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex items-center justify-between rounded-xl bg-[#E8F9D4] px-3 py-2 border border-[#58CC02]/40">
        <span className="text-[11px] font-black uppercase text-[#2D6803]">Total dû</span>
        <span className="font-mono text-base font-black text-[#2D6803]">
          {renderHighlighted(total, keywords, highlight)}
        </span>
      </div>

      {terms && (
        <div className="text-[11px] font-bold text-[#777777] dark:text-slate-400">
          Conditions : {renderHighlighted(terms, keywords, highlight)}
        </div>
      )}
    </div>
  );
};

/** Structured data-driven Schedule / Flight Itinerary renderer. */
const ScheduleDocCard: React.FC<{
  doc: ToeicDocument;
  keywords: string[];
  highlight: boolean;
}> = ({ doc, keywords, highlight }) => {
  const lines = doc.content.split('\n').map((l) => l.trim()).filter(Boolean);
  const isFlight = /flight|outbound|passenger/i.test(doc.content);

  if (isFlight) {
    return (
      <div className="space-y-2.5 text-xs">
        <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#1899D6]">
          <Plane className="h-3.5 w-3.5" />
          Itinéraire de vol
        </div>
        {lines.map((line, i) => {
          const isMeta = /^passenger:/i.test(line);
          return (
            <div
              key={i}
              className={`rounded-xl border p-2.5 ${
                isMeta
                  ? 'border-[#84D8FF] bg-[#EAF7FF] font-black text-[#1899D6]'
                  : 'border-[#E5E5E5] bg-[#F8FAFC] font-bold text-[#3C3C3C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
              }`}
            >
              {renderHighlighted(line, keywords, highlight)}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-2 text-xs">
      <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#E07B00]">
        <Calendar className="h-3.5 w-3.5" />
        Programme horaire
      </div>
      <div className="divide-y divide-[#E5E5E5] rounded-xl border-2 border-[#E5E5E5] overflow-hidden dark:divide-slate-700 dark:border-slate-700">
        {lines.map((line, i) => {
          const timeMatch = line.match(/^(\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}):\s*(.+)$/);
          if (timeMatch) {
            return (
              <div
                key={i}
                className="flex items-start gap-2.5 bg-white p-2.5 dark:bg-slate-900"
              >
                <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#FFF3D6] px-2 py-0.5 font-mono text-[10px] font-black text-[#C76C00]">
                  <Clock className="h-3 w-3" />
                  {timeMatch[1]}
                </span>
                <span className="font-bold text-[#3C3C3C] dark:text-slate-100 leading-snug">
                  {renderHighlighted(timeMatch[2], keywords, highlight)}
                </span>
              </div>
            );
          }
          return (
            <div
              key={i}
              className="bg-[#F8FAFC] px-3 py-2 text-xs font-black text-[#3C3C3C] dark:bg-slate-800 dark:text-white"
            >
              {renderHighlighted(line, keywords, highlight)}
            </div>
          );
        })}
      </div>
    </div>
  );
};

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

  useEffect(() => {
    setActiveDocIdx(0);
    setShowHighlights(false);
  }, [groupId]);

  const activeDoc = documents[activeDocIdx] ?? documents[0];
  const keywords = extractKeywords(questions);
  const docCountLabel =
    documents.length >= 3
      ? 'Triple passage'
      : documents.length === 2
        ? 'Double passage'
        : 'Lecture simple';

  const senderCast = pickCastForQuestion(activeDoc?.id ?? groupId, undefined, 1)[0];

  const renderDocumentBody = (doc: ToeicDocument) => {
    if (doc.type === 'invoice') {
      return <InvoiceDocCard doc={doc} keywords={keywords} highlight={showHighlights} />;
    }
    if (doc.type === 'schedule') {
      return <ScheduleDocCard doc={doc} keywords={keywords} highlight={showHighlights} />;
    }
    if (doc.type === 'chat') {
      const lines = doc.content.split('\n').filter((l) => l.trim().length > 0);
      const speakersSeen: string[] = [];
      return (
        <div className="space-y-2.5">
          {lines.map((line, i) => {
            const match = line.match(/^([^:]{2,28}):\s*(.+)$/);
            if (!match) {
              return (
                <div key={i} className="text-xs font-bold text-[#777777] text-center">
                  {renderHighlighted(line, keywords, showHighlights)}
                </div>
              );
            }
            const speaker = match[1].trim();
            const msg = match[2].trim();
            if (!speakersSeen.includes(speaker)) speakersSeen.push(speaker);
            const isRight = speakersSeen.indexOf(speaker) % 2 === 1;
            return (
              <div key={i} className={`flex flex-col ${isRight ? 'items-end' : 'items-start'}`}>
                <span className="text-[10px] font-black text-[#777777] mb-0.5 px-1">{speaker}</span>
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm font-semibold leading-snug ${
                    isRight
                      ? 'bg-[#1CB0F6] text-white rounded-br-sm'
                      : 'bg-[#F0F4F8] dark:bg-slate-700 text-[#3C3C3C] dark:text-slate-100 rounded-bl-sm'
                  }`}
                >
                  {renderHighlighted(msg, keywords, showHighlights)}
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    return (
      <div className="text-sm font-semibold text-[#3C3C3C] dark:text-slate-100 whitespace-pre-line leading-relaxed">
        {renderHighlighted(doc.content, keywords, showHighlights)}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-extrabold uppercase tracking-wider text-[#777777] dark:text-slate-400">
          Part 7 · {docCountLabel}
        </div>
        {revealed && (
          <button
            type="button"
            onClick={() => setShowHighlights((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black border transition-colors ${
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

      {/* Realistic data-driven document viewer */}
      {documents.length > 0 && (
        <div className="duo-card bg-white dark:bg-slate-800 overflow-hidden">
          {documents.length > 1 && (
            <div className="flex border-b-2 border-[#E5E5E5] dark:border-slate-700 bg-[#F7F7F7] dark:bg-slate-900/70 p-1 gap-1">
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
            <div>
              {activeDoc.type === 'email' || activeDoc.type === 'memo' ? (
                <div className="flex items-center gap-2.5 border-b-2 border-[#E5E5E5] bg-[#F8FAFC] px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-900/60">
                  {!examMode && (
                    <CastCharacter accent={senderCast.accent} size={34} showLabel={false} />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-black text-[#3C3C3C] dark:text-white">
                      {activeDoc.title}
                    </div>
                    <div className="text-[10px] font-bold uppercase text-[#1CB0F6]">
                      {activeDoc.type === 'email' ? 'E-mail professionnel' : 'Mémo interne'}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="border-b-2 border-[#E5E5E5] bg-[#F8FAFC] px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-900/60">
                  <div className="truncate text-xs font-black text-[#3C3C3C] dark:text-white">
                    {activeDoc.title}
                  </div>
                  <div className="text-[10px] font-bold uppercase text-[#777777]">
                    {activeDoc.type}
                  </div>
                </div>
              )}

              <div className="p-4 max-h-[320px] overflow-y-auto">
                {renderDocumentBody(activeDoc)}
              </div>

              {revealed && !examMode && keywords.length > 0 && (
                <div className="flex items-center gap-2.5 border-t-2 border-[#E5E5E5] bg-[#FFF8DC] px-3 py-2 dark:border-slate-700 dark:bg-amber-950/40">
                  <MiloMascot mood="thinking" size={34} />
                  <p className="text-[11px] font-extrabold text-[#7A5200] dark:text-amber-200 leading-snug">
                    Active « Indices » en haut pour surligner les paraphrases clés dans le texte.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Questions list */}
      <div className="space-y-3.5">
        {questions.map((q, qIdx) => {
          const selected = answers[q.id] ?? null;
          return (
            <div
              key={q.id}
              className="duo-card bg-white dark:bg-slate-800/70 p-3.5 space-y-2.5"
            >
              <div className="text-sm font-black text-[#3C3C3C] dark:text-slate-100 leading-snug">
                <span className="text-[#1CB0F6] mr-1.5">{qIdx + 1}.</span>
                {q.prompt}
              </div>
              <div className="grid grid-cols-1 gap-2">
                {q.choices.map((choiceText, idx) => {
                  const isSelected = selected === idx;
                  const isCorrect = revealed && idx === q.correctIndex;
                  const isWrongSelected = revealed && isSelected && idx !== q.correctIndex;

                  let style =
                    'bg-[#F8FAFC] dark:bg-slate-900 border-[#E5E5E5] dark:border-slate-700 text-[#3C3C3C] dark:text-slate-100 hover:border-[#1CB0F6]';
                  if (isCorrect) {
                    style =
                      'bg-[#D7FFB8] dark:bg-emerald-950/50 border-[#58CC02] text-[#2D6803] dark:text-emerald-200';
                  } else if (isWrongSelected) {
                    style =
                      'bg-[#FFDFE0] dark:bg-rose-950/50 border-[#FF4B4B] text-[#A51D1D] dark:text-rose-200';
                  } else if (isSelected) {
                    style =
                      'bg-[#DDF4FF] dark:bg-sky-950/50 border-[#1CB0F6] text-[#1899D6] dark:text-sky-100';
                  }

                  return (
                    <button
                      key={LETTERS[idx]}
                      type="button"
                      disabled={disabled}
                      onClick={() => onSelectAnswer(q.id, idx)}
                      className={`min-h-[44px] w-full px-3 py-2 rounded-xl border-2 border-b-[3px] text-left flex items-center gap-2.5 transition-colors ${style}`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${
                          isCorrect
                            ? 'bg-[#58CC02] text-white'
                            : isWrongSelected
                              ? 'bg-[#FF4B4B] text-white'
                              : isSelected
                                ? 'bg-[#1CB0F6] text-white'
                                : 'bg-[#E5E5E5] dark:bg-slate-700 text-[#555555] dark:text-slate-200'
                        }`}
                      >
                        {LETTERS[idx]}
                      </span>
                      <span className="text-xs sm:text-sm font-bold leading-snug">
                        {choiceText}
                      </span>
                    </button>
                  );
                })}
              </div>
              {revealed && (
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/70 rounded-xl p-2.5 border border-slate-200 dark:border-slate-700">
                  {q.explanationFr}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
