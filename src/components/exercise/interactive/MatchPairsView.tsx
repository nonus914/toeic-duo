import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import type { MatchPairsExercise } from '../../../types/toeic';
import { sfx } from '../../../engine/sfx';
import { MiloMascot } from '../../ui/MiloMascot';

export interface MatchPairsViewProps {
  exercise: MatchPairsExercise;
  onCompletePairs: (perfect: boolean) => void;
  disabled?: boolean;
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

export const MatchPairsView: React.FC<MatchPairsViewProps> = ({
  exercise,
  onCompletePairs,
  disabled = false,
}) => {
  const leftList = useMemo(
    () => deterministicShuffle(exercise.pairs, `${exercise.id}-L`),
    [exercise.id, exercise.pairs],
  );
  const rightList = useMemo(
    () => deterministicShuffle(exercise.pairs, `${exercise.id}-R`),
    [exercise.id, exercise.pairs],
  );

  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<Set<string>>(new Set());
  const [wrongPair, setWrongPair] = useState<{ left: string; right: string } | null>(null);
  const [mistakes, setMistakes] = useState(0);

  const evaluatePair = (lId: string, rId: string) => {
    if (lId === rId) {
      sfx.play('correct');
      const next = new Set(matchedIds);
      next.add(lId);
      setMatchedIds(next);
      setSelectedLeft(null);
      setSelectedRight(null);
      if (next.size === exercise.pairs.length) {
        window.setTimeout(() => onCompletePairs(mistakes === 0), 320);
      }
    } else {
      sfx.play('wrong');
      setMistakes((m) => m + 1);
      setWrongPair({ left: lId, right: rId });
      window.setTimeout(() => {
        setWrongPair(null);
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 420);
    }
  };

  const tapLeft = (id: string) => {
    if (disabled || matchedIds.has(id) || wrongPair) return;
    sfx.playTileTap();
    setSelectedLeft(id);
    if (selectedRight) evaluatePair(id, selectedRight);
  };

  const tapRight = (id: string) => {
    if (disabled || matchedIds.has(id) || wrongPair) return;
    sfx.playTileTap();
    setSelectedRight(id);
    if (selectedLeft) evaluatePair(selectedLeft, id);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-black uppercase tracking-wider text-[#46A302]">
          Associe les paires
        </span>
        <span className="rounded-full bg-[#E8F9D4] px-2.5 py-0.5 font-mono text-[11px] font-black text-[#46A302]">
          {matchedIds.size}/{exercise.pairs.length}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <MiloMascot
          mood={wrongPair ? 'oops' : matchedIds.size === exercise.pairs.length ? 'celebrate' : 'idle'}
          size={52}
          interactive
          hintText="Touche une tuile à gauche puis son équivalent à droite !"
        />
        <p className="text-sm font-black text-[#3C3C3C] dark:text-white leading-snug">
          {exercise.promptFr}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="space-y-2.5">
          {leftList.map((pair) => {
            const isMatched = matchedIds.has(pair.id);
            const isSelected = selectedLeft === pair.id;
            const isWrong = wrongPair?.left === pair.id;
            return (
              <motion.button
                key={`L-${pair.id}`}
                type="button"
                disabled={isMatched || disabled}
                onClick={() => tapLeft(pair.id)}
                animate={isWrong ? { x: [0, -6, 6, -4, 0] } : { x: 0 }}
                transition={{ duration: 0.24 }}
                className={`min-h-[54px] w-full rounded-2xl border-2 border-b-[4px] px-3 py-2 text-center text-xs sm:text-sm font-black transition-colors active:translate-y-[2px] active:border-b-2 ${
                  isMatched
                    ? 'border-[#58CC02]/40 bg-[#D7FFB8] text-[#2D6803] opacity-55 dark:bg-[#1E3B1B] dark:text-[#8BEA3E]'
                    : isWrong
                      ? 'border-[#FF4B4B] bg-[#FFDFE0] text-[#EA2B2B] dark:bg-[#3A1E22] dark:text-[#FF8A8A]'
                      : isSelected
                        ? 'border-[#1CB0F6] border-b-[#1899D6] bg-[#DDF4FF] text-[#1899D6] dark:bg-[#133245] dark:text-[#7DD3FC]'
                        : 'border-[#E5E5E5] border-b-[#CFCFCF] bg-white text-[#3C3C3C] dark:border-[#2B3E47] dark:border-b-[#0D161A] dark:bg-[#1B2B32] dark:text-[#F1F5F9]'
                }`}
              >
                {pair.left}
              </motion.button>
            );
          })}
        </div>

        <div className="space-y-2.5">
          {rightList.map((pair) => {
            const isMatched = matchedIds.has(pair.id);
            const isSelected = selectedRight === pair.id;
            const isWrong = wrongPair?.right === pair.id;
            return (
              <motion.button
                key={`R-${pair.id}`}
                type="button"
                disabled={isMatched || disabled}
                onClick={() => tapRight(pair.id)}
                animate={isWrong ? { x: [0, -6, 6, -4, 0] } : { x: 0 }}
                transition={{ duration: 0.24 }}
                className={`min-h-[54px] w-full rounded-2xl border-2 border-b-[4px] px-3 py-2 text-center text-xs sm:text-sm font-black transition-colors active:translate-y-[2px] active:border-b-2 ${
                  isMatched
                    ? 'border-[#58CC02]/40 bg-[#D7FFB8] text-[#2D6803] opacity-55 dark:bg-[#1E3B1B] dark:text-[#8BEA3E]'
                    : isWrong
                      ? 'border-[#FF4B4B] bg-[#FFDFE0] text-[#EA2B2B] dark:bg-[#3A1E22] dark:text-[#FF8A8A]'
                      : isSelected
                        ? 'border-[#1CB0F6] border-b-[#1899D6] bg-[#DDF4FF] text-[#1899D6] dark:bg-[#133245] dark:text-[#7DD3FC]'
                        : 'border-[#E5E5E5] border-b-[#CFCFCF] bg-white text-[#3C3C3C] dark:border-[#2B3E47] dark:border-b-[#0D161A] dark:bg-[#1B2B32] dark:text-[#F1F5F9]'
                }`}
              >
                {pair.right}
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
