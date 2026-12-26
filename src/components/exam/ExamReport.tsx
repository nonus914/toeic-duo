import React from 'react';
import { Award, CheckCircle2, RotateCcw, ArrowLeft } from 'lucide-react';
import type { ToeicPart } from '../../types/toeic';
import {
  CTI_B2_TARGET,
  EXCELLENCE_C1_TARGET,
  type ToeicScoreBreakdown,
} from '../../engine/scoring';

export interface PartResultRow {
  part: ToeicPart;
  correct: number;
  total: number;
}

export interface ExamReportProps {
  score: ToeicScoreBreakdown;
  partResults: PartResultRow[];
  missedAddedToFsrs: number;
  onRetry: () => void;
  onExit: () => void;
}

const PART_NAMES: Record<ToeicPart, string> = {
  1: 'Photographs',
  2: 'Question-Response',
  3: 'Conversations',
  4: 'Short Talks',
  5: 'Incomplete Sentences',
  6: 'Text Completion',
  7: 'Reading Comprehension',
};

export const ExamReport: React.FC<ExamReportProps> = ({
  score,
  partResults,
  missedAddedToFsrs,
  onRetry,
  onExit,
}) => {
  const ctiPct = Math.min(100, Math.round((score.totalScaled / CTI_B2_TARGET) * 100));
  const c1Pct = Math.min(100, Math.round((score.totalScaled / EXCELLENCE_C1_TARGET) * 100));

  return (
    <div className="max-w-lg mx-auto px-4 py-6 space-y-5">
      <div className="text-center space-y-1">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold uppercase tracking-wider">
          <Award className="w-3.5 h-3.5" />
          Résultat Examen Blanc
        </div>
        <div className="font-mono text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight pt-1">
          {score.totalScaled}
          <span className="text-xl text-slate-400 font-bold"> / 990</span>
        </div>
        <div className="text-sm font-bold text-slate-600 dark:text-slate-300">
          Niveau CECRL global :{' '}
          <span className="px-2 py-0.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-mono">
            {score.totalCefr}
          </span>
        </div>
      </div>

      {/* Listening & Reading cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 text-center space-y-1">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Listening
          </div>
          <div className="font-mono text-3xl font-extrabold text-slate-900 dark:text-white">
            {score.listeningScaled}
          </div>
          <div className="text-[11px] font-bold text-slate-500">
            {score.listeningRaw}/100 • CECRL {score.listeningCefr}
          </div>
        </div>

        <div className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 text-center space-y-1">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Reading
          </div>
          <div className="font-mono text-3xl font-extrabold text-slate-900 dark:text-white">
            {score.readingScaled}
          </div>
          <div className="text-[11px] font-bold text-slate-500">
            {score.readingRaw}/100 • CECRL {score.readingCefr}
          </div>
        </div>
      </div>

      {/* Target thresholds */}
      <div className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-3">
        <div className="space-y-1">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-slate-700 dark:text-slate-200">
              Seuil CTI B2 Ingénieur ({CTI_B2_TARGET} pts)
            </span>
            <span className="font-mono text-slate-600 dark:text-slate-300">
              {score.meetsCtiB2 ? 'Atteint' : `-${score.pointsToCtiB2} pts`}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className={`h-full transition-all ${score.meetsCtiB2 ? 'bg-emerald-500' : 'bg-sky-500'}`}
              style={{ width: `${ctiPct}%` }}
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-slate-700 dark:text-slate-200">
              Cible Excellence C1 ({EXCELLENCE_C1_TARGET} pts)
            </span>
            <span className="font-mono text-slate-600 dark:text-slate-300">
              {score.meetsC1Excellence ? 'Atteint' : `-${score.pointsToC1} pts`}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className={`h-full transition-all ${score.meetsC1Excellence ? 'bg-emerald-500' : 'bg-amber-500'}`}
              style={{ width: `${c1Pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Per-part breakdown */}
      <div className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-2.5">
        <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
          Détail par Part
        </div>
        <div className="space-y-2">
          {partResults.map((row) => {
            const pct = row.total > 0 ? Math.round((row.correct / row.total) * 100) : 0;
            return (
              <div key={row.part} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-700 dark:text-slate-200">
                    P{row.part} • {PART_NAMES[row.part]}
                  </span>
                  <span className="font-mono text-slate-600 dark:text-slate-300">
                    {row.correct}/{row.total} ({pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className={`h-full ${pct >= 80 ? 'bg-emerald-500' : pct >= 60 ? 'bg-sky-500' : 'bg-amber-500'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* FSRS injection notice */}
      {missedAddedToFsrs > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3 flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>
            {missedAddedToFsrs} question{missedAddedToFsrs > 1 ? 's' : ''} manquée
            {missedAddedToFsrs > 1 ? 's' : ''} ajoutée{missedAddedToFsrs > 1 ? 's' : ''} à votre
            file de révision FSRS-7.
          </span>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3 pt-1">
        <button
          type="button"
          onClick={onExit}
          className="flex-1 min-h-[48px] rounded-2xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-extrabold text-sm flex items-center justify-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour
        </button>
        <button
          type="button"
          onClick={onRetry}
          className="flex-1 min-h-[48px] rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-extrabold text-sm flex items-center justify-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          Recommencer
        </button>
      </div>
    </div>
  );
};
