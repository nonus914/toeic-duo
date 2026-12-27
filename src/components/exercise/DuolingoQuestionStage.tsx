import React from 'react';
import { motion } from 'framer-motion';
import {
  CastCharacter,
  type CastExpression,
  type CastId,
  type ToeicAccent,
} from '../ui/CastCharacter';
import { DualSpeedAudioButtons } from '../ui/DualSpeedAudioButtons';
import { sfx } from '../../engine/sfx';

export interface StageAudioProps {
  text: string;
  audioUrl?: string;
  accent?: ToeicAccent;
  normalLabel?: string;
  slowLabel?: string;
  showSlow?: boolean;
  onSpeakingChange?: (speaking: boolean) => void;
}

export interface DuolingoQuestionStageProps {
  title: string;
  characterId?: CastId;
  speaker?: string;
  accent?: ToeicAccent;
  seed?: string;
  expression?: CastExpression;
  speaking?: boolean;
  bubbleContent: React.ReactNode;
  audioProps?: StageAudioProps;
  children: React.ReactNode;
}

export const DuolingoQuestionStage: React.FC<DuolingoQuestionStageProps> = ({
  title,
  characterId,
  speaker,
  accent,
  seed,
  expression = 'neutral',
  speaking = false,
  bubbleContent,
  audioProps,
  children,
}) => (
  <div className="space-y-4">
    <h1 className="text-xl font-black leading-tight text-[#3C3C3C] dark:text-white">
      {title}
    </h1>

    {/* Character bust anchored on horizontal baseline + speech bubble pointing left */}
    <div className="flex items-end gap-2.5 border-b-2 border-[#E5E5E5] pb-1 dark:border-slate-700">
      <div className="shrink-0 self-end">
        <CastCharacter
          characterId={characterId}
          speaker={speaker}
          accent={accent}
          seed={seed}
          variant="bust"
          size={92}
          expression={expression}
          speaking={speaking}
          showLabel={false}
          interactive
        />
      </div>

      <div className="relative mb-3 min-w-0 flex-1 rounded-2xl border-2 border-[#E5E5E5] bg-white px-3.5 py-3 shadow-[0_2px_0_#E5E5E5] dark:border-slate-700 dark:bg-[#1B2B33] dark:shadow-[0_2px_0_#0F172A]">
        {/* Left-pointing speech tail */}
        <span
          aria-hidden="true"
          className="absolute -left-[8px] bottom-4 h-3.5 w-3.5 rotate-45 border-b-2 border-l-2 border-[#E5E5E5] bg-white dark:border-slate-700 dark:bg-[#1B2B33]"
        />
        <div className="relative space-y-2.5">
          {audioProps && (
            <DualSpeedAudioButtons
              text={audioProps.text}
              audioUrl={audioProps.audioUrl}
              accent={audioProps.accent ?? accent ?? 'US'}
              normalLabel={audioProps.normalLabel ?? 'Écouter'}
              slowLabel={audioProps.slowLabel ?? '0.75x'}
              compact
              onSpeakingChange={audioProps.onSpeakingChange}
            />
          )}
          <div className="min-w-0 text-[15px] font-extrabold leading-snug text-[#3C3C3C] dark:text-white break-words">
            {bubbleContent}
          </div>
        </div>
      </div>
    </div>

    <div>{children}</div>
  </div>
);

export interface NotebookToken {
  id: string;
  label: string;
}

export interface NotebookWordBankProps {
  bank: NotebookToken[];
  selectedIds: string[];
  onAdd: (id: string) => void;
  onRemove: (id: string) => void;
  revealed: boolean;
  isCorrect?: boolean;
  disabled?: boolean;
  emptyHint?: string;
  accentColor?: 'blue' | 'purple';
}

/**
 * Duolingo-style notebook answer zone (3 crisp horizontal lines) +
 * word bank with persistent rounded grey ghost slots so nothing jumps.
 */
export const NotebookWordBank: React.FC<NotebookWordBankProps> = ({
  bank,
  selectedIds,
  onAdd,
  onRemove,
  revealed,
  isCorrect = false,
  disabled = false,
  emptyHint = 'Touche les mots ci-dessous',
  accentColor = 'blue',
}) => {
  const placedSet = new Set(selectedIds);
  const placedTokens = selectedIds
    .map((id) => bank.find((t) => t.id === id))
    .filter((t): t is NotebookToken => Boolean(t));

  const selectedTileClass =
    accentColor === 'purple'
      ? 'border-[#CE82FF] border-b-[#A560E8] bg-[#F5EBFF] text-[#6B21A8]'
      : 'border-[#1CB0F6] border-b-[#1899D6] bg-[#DDF4FF] text-[#1899D6]';

  return (
    <div className="space-y-4">
      {/* Answer zone with 3 crisp horizontal notebook lines */}
      <div
        data-testid="notebook-answer-zone"
        className={`relative min-h-[144px] rounded-2xl px-1 py-1 transition-colors ${
          revealed
            ? isCorrect
              ? 'border-2 border-[#58CC02] bg-[#E8F9D4] px-2.5 py-2'
              : 'border-2 border-[#FF4B4B] bg-[#FFDFE0] px-2.5 py-2'
            : ''
        }`}
        aria-label="Zone de réponse"
      >
        {/* 3 horizontal guide lines */}
        {!revealed && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 flex flex-col"
          >
            <div className="h-[48px] border-b-2 border-[#E5E5E5] dark:border-slate-700" />
            <div className="h-[48px] border-b-2 border-[#E5E5E5] dark:border-slate-700" />
            <div className="h-[48px] border-b-2 border-[#E5E5E5] dark:border-slate-700" />
          </div>
        )}

        <div className="relative z-10 flex min-h-[140px] flex-wrap content-start gap-2 pt-0.5">
          {placedTokens.length === 0 ? (
            <span className="m-auto px-2 text-center text-xs font-bold text-[#94A3B8]">
              {emptyHint}
            </span>
          ) : (
            placedTokens.map((tok) => (
              <motion.button
                key={tok.id}
                layoutId={tok.id}
                type="button"
                disabled={disabled || revealed}
                onClick={() => {
                  if (disabled || revealed) return;
                  sfx.play('tap');
                  onRemove(tok.id);
                }}
                transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                className={`min-h-[40px] rounded-2xl border-2 border-b-[4px] px-3 py-1.5 text-sm font-black active:translate-y-[2px] active:border-b-2 select-none ${selectedTileClass}`}
              >
                {tok.label}
              </motion.button>
            ))
          )}
        </div>
      </div>

      {/* Word bank with ghost slots */}
      <div
        data-testid="word-bank-grid"
        className="flex flex-wrap justify-center gap-2 pt-1"
      >
        {bank.map((tok) => {
          const isPlaced = placedSet.has(tok.id);
          return (
            <div key={tok.id} className="min-h-[44px]">
              {isPlaced ? (
                <div
                  data-testid="word-bank-ghost"
                  aria-hidden="true"
                  className="min-h-[44px] rounded-2xl border-2 border-[#E5E5E5] bg-[#E5E5E5] px-3.5 py-2 text-sm font-black text-transparent select-none dark:border-slate-700 dark:bg-slate-800"
                >
                  {tok.label}
                </div>
              ) : (
                <motion.button
                  layoutId={tok.id}
                  type="button"
                  disabled={disabled || revealed}
                  onClick={() => {
                    if (disabled || revealed) return;
                    sfx.play('tap');
                    onAdd(tok.id);
                  }}
                  transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                  className="min-h-[44px] rounded-2xl border-2 border-[#E5E5E5] border-b-[4px] border-b-[#CFCFCF] bg-white px-3.5 py-2 text-sm font-black text-[#3C3C3C] transition-colors hover:border-[#84D8FF] active:translate-y-[2px] active:border-b-2 select-none dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                >
                  {tok.label}
                </motion.button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
