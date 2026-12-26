import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import type { TapWhatYouHearExercise } from '../../../types/toeic';
import { CastCharacter } from '../../ui/CastCharacter';
import { DualSpeedAudioButtons } from '../../ui/DualSpeedAudioButtons';
import { TapToTranslateText } from '../../ui/TapToTranslateText';
import { sfx } from '../../../engine/sfx';

export interface TapWhatYouHearViewProps {
  exercise: TapWhatYouHearExercise;
  selectedTokens: string[];
  onChangeTokens: (tokens: string[]) => void;
  revealed: boolean;
  disabled?: boolean;
}

interface BankToken {
  id: string;
  word: string;
}

function deterministicShuffle<T>(arr: T[], seed: string): T[] {
  const copy = [...arr];
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let i = copy.length - 1; i > 0; i -= 1) {
    h = Math.imul(h ^ (i + 1), 16777619);
    const j = Math.abs(h) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const TapWhatYouHearView: React.FC<TapWhatYouHearViewProps> = ({
  exercise,
  selectedTokens,
  onChangeTokens,
  revealed,
  disabled = false,
}) => {
  const [speaking, setSpeaking] = useState(false);

  const bank = useMemo<BankToken[]>(() => {
    const raw: BankToken[] = [
      ...exercise.words.map((word, idx) => ({ id: `${exercise.id}-w-${idx}`, word })),
      ...exercise.distractors.map((word, idx) => ({ id: `${exercise.id}-d-${idx}`, word })),
    ];
    return deterministicShuffle(raw, exercise.id);
  }, [exercise.id, exercise.words, exercise.distractors]);

  const placedIds = new Set(selectedTokens);
  const placedTokens = selectedTokens
    .map((id) => bank.find((t) => t.id === id))
    .filter((t): t is BankToken => Boolean(t));

  const addToken = (id: string) => {
    if (disabled || revealed || placedIds.has(id)) return;
    sfx.play('tap');
    onChangeTokens([...selectedTokens, id]);
  };

  const removeToken = (id: string) => {
    if (disabled || revealed) return;
    sfx.play('tap');
    onChangeTokens(selectedTokens.filter((tokId) => tokId !== id));
  };

  const builtSentence = placedTokens.map((t) => t.word).join(' ').toLowerCase();
  const targetSentence = exercise.words.join(' ').toLowerCase();
  const isCorrect = revealed && builtSentence === targetSentence;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-black uppercase tracking-wider text-[#1899D6]">
          Appuie sur ce que tu entends
        </span>
        <span className="rounded-full bg-[#DDF4FF] px-2.5 py-0.5 text-[10px] font-black text-[#1899D6]">
          {exercise.accent}
        </span>
      </div>

      {/* Character + dual-speed audio buttons (1x + turtle 0.75x) */}
      <div className="duo-card flex items-center gap-3.5 p-4 bg-white dark:bg-[#1B2B33]">
        <CastCharacter accent={exercise.accent} size={64} speaking={speaking} showLabel={false} />
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="text-sm font-black text-[#3C3C3C] dark:text-white leading-tight">
            {exercise.promptFr}
          </div>
          <DualSpeedAudioButtons
            text={exercise.sentence}
            audioUrl={exercise.audioUrl}
            accent={exercise.accent}
            normalLabel="Normal"
            slowLabel="0.75x"
            compact
            onSpeakingChange={setSpeaking}
          />
        </div>
      </div>

      {/* Lined drop zone for selected tiles */}
      <div
        className={`min-h-[112px] rounded-2xl border-2 p-3 flex flex-wrap content-start gap-2 transition-colors ${
          revealed
            ? isCorrect
              ? 'border-[#58CC02] bg-[#E8F9D4]'
              : 'border-[#FF4B4B] bg-[#FFDFE0]'
            : 'border-[#E5E5E5] bg-white dark:bg-[#1B2B33] dark:border-slate-700'
        }`}
        style={{
          backgroundImage: revealed
            ? undefined
            : 'repeating-linear-gradient(to bottom, transparent 0, transparent 51px, #EFEFEF 51px, #EFEFEF 53px)',
        }}
        aria-label="Zone de réponse"
      >
        {placedTokens.length === 0 ? (
          <span className="m-auto text-xs font-bold text-[#94A3B8]">
            Touche les mots ci-dessous dans le bon ordre
          </span>
        ) : (
          placedTokens.map((tok) => (
            <motion.button
              key={tok.id}
              layoutId={tok.id}
              type="button"
              disabled={disabled || revealed}
              onClick={() => removeToken(tok.id)}
              transition={{ type: 'spring', stiffness: 460, damping: 28 }}
              className="min-h-[44px] rounded-2xl border-2 border-[#1CB0F6] border-b-[4px] border-b-[#1899D6] bg-[#DDF4FF] px-3.5 py-2 text-sm font-black text-[#1899D6] active:translate-y-[2px] active:border-b-2"
            >
              {tok.word}
            </motion.button>
          ))
        )}
      </div>

      {/* Shuffled word bank with 2-3 distractors */}
      <div className="rounded-2xl border-2 border-[#E5E5E5] bg-[#F7F7F7] p-3.5 dark:border-slate-700 dark:bg-slate-800/60">
        <div className="flex flex-wrap justify-center gap-2">
          {bank.map((tok) => {
            const isPlaced = placedIds.has(tok.id);
            return (
              <div key={tok.id} className="min-h-[44px]">
                {isPlaced ? (
                  <div className="min-h-[44px] rounded-2xl border-2 border-[#E5E5E5] bg-[#E5E5E5] px-3.5 py-2 text-sm font-black text-transparent select-none">
                    {tok.word}
                  </div>
                ) : (
                  <motion.button
                    layoutId={tok.id}
                    type="button"
                    disabled={disabled || revealed}
                    onClick={() => addToken(tok.id)}
                    transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                    className="min-h-[44px] rounded-2xl border-2 border-[#E5E5E5] border-b-[4px] border-b-[#CFCFCF] bg-white px-3.5 py-2 text-sm font-black text-[#3C3C3C] transition-colors hover:border-[#84D8FF] active:translate-y-[2px] active:border-b-2 dark:bg-slate-900 dark:text-white dark:border-slate-600"
                  >
                    {tok.word}
                  </motion.button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {revealed && (
        <div className="duo-card p-3 bg-[#F8FAFC] dark:bg-slate-900 space-y-1">
          <div className="text-xs font-black text-[#2D6803]">
            Phrase exacte :{' '}
            <TapToTranslateText text={exercise.sentence} glossary={exercise.glossary} />
          </div>
          <div className="text-xs font-bold text-[#777777]">{exercise.translationFr}</div>
        </div>
      )}
    </div>
  );
};
