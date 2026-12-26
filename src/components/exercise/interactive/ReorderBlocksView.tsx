import React from 'react';
import { motion } from 'framer-motion';
import type { ReorderBlocksExercise } from '../../../types/toeic';
import { MiloMascot } from '../../ui/MiloMascot';
import { sfx } from '../../../engine/sfx';

export interface ReorderBlocksViewProps {
  exercise: ReorderBlocksExercise;
  selectedOrder: number[];
  onChangeOrder: (order: number[]) => void;
  revealed: boolean;
  disabled?: boolean;
}

export const ReorderBlocksView: React.FC<ReorderBlocksViewProps> = ({
  exercise,
  selectedOrder,
  onChangeOrder,
  revealed,
  disabled = false,
}) => {
  const placedSet = new Set(selectedOrder);
  const isCorrect =
    revealed &&
    selectedOrder.length === exercise.correctOrder.length &&
    selectedOrder.every((val, idx) => val === exercise.correctOrder[idx]);

  const addBlock = (idx: number) => {
    if (disabled || revealed || placedSet.has(idx)) return;
    sfx.play('tap');
    onChangeOrder([...selectedOrder, idx]);
  };

  const removeBlock = (idx: number) => {
    if (disabled || revealed) return;
    sfx.play('tap');
    onChangeOrder(selectedOrder.filter((i) => i !== idx));
  };

  return (
    <div className="space-y-4">
      <div className="text-xs font-black uppercase tracking-wider text-[#A560E8]">
        Remets dans l’ordre · Part {exercise.part}
      </div>

      <div className="flex items-center gap-3">
        <MiloMascot
          mood={revealed ? (isCorrect ? 'celebrate' : 'oops') : 'speaking'}
          size={56}
          interactive
          hintText="Pense à l’ordre anglais : Sujet → Verbe → Objet → Temps !"
        />
        <div className="duo-card flex-1 p-3.5 text-sm font-black text-[#3C3C3C] dark:text-white bg-white dark:bg-[#1B2B33]">
          {exercise.promptFr}
        </div>
      </div>

      {/* Answer drop area */}
      <div
        className={`min-h-[116px] rounded-2xl border-2 p-3 flex flex-wrap content-start gap-2 transition-colors ${
          revealed
            ? isCorrect
              ? 'border-[#58CC02] bg-[#E8F9D4]'
              : 'border-[#FF4B4B] bg-[#FFDFE0]'
            : 'border-dashed border-[#84D8FF] bg-white dark:bg-[#1B2B33]'
        }`}
      >
        {selectedOrder.length === 0 ? (
          <span className="m-auto text-xs font-bold text-[#94A3B8]">
            Clique sur les blocs dans l’ordre
          </span>
        ) : (
          selectedOrder.map((blockIdx) => (
            <motion.button
              key={`placed-${blockIdx}`}
              layoutId={`ord-${exercise.id}-${blockIdx}`}
              type="button"
              disabled={disabled || revealed}
              onClick={() => removeBlock(blockIdx)}
              transition={{ type: 'spring', stiffness: 450, damping: 28 }}
              className="min-h-[44px] rounded-2xl border-2 border-[#CE82FF] border-b-[4px] border-b-[#A560E8] bg-[#F5EBFF] px-3.5 py-2 text-xs sm:text-sm font-black text-[#6B21A8]"
            >
              {exercise.blocks[blockIdx]}
            </motion.button>
          ))
        )}
      </div>

      {/* Available blocks */}
      <div className="rounded-2xl border-2 border-[#E5E5E5] bg-[#F7F7F7] p-3.5 dark:border-slate-700 dark:bg-slate-800/60">
        <div className="flex flex-wrap justify-center gap-2">
          {exercise.blocks.map((text, blockIdx) => {
            const isPlaced = placedSet.has(blockIdx);
            return isPlaced ? (
              <div
                key={`bank-${blockIdx}`}
                className="min-h-[44px] rounded-2xl border-2 border-[#E5E5E5] bg-[#E5E5E5] px-3.5 py-2 text-xs sm:text-sm font-black text-transparent select-none"
              >
                {text}
              </div>
            ) : (
              <motion.button
                key={`bank-${blockIdx}`}
                layoutId={`ord-${exercise.id}-${blockIdx}`}
                type="button"
                disabled={disabled || revealed}
                onClick={() => addBlock(blockIdx)}
                transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                className="min-h-[44px] rounded-2xl border-2 border-[#E5E5E5] border-b-[4px] border-b-[#CFCFCF] bg-white px-3.5 py-2 text-xs sm:text-sm font-black text-[#3C3C3C] hover:border-[#CE82FF] active:translate-y-[2px] active:border-b-2 dark:bg-slate-900 dark:text-white"
              >
                {text}
              </motion.button>
            );
          })}
        </div>
      </div>

      {revealed && (
        <div className="duo-card p-3 bg-[#F8FAFC] dark:bg-slate-900 space-y-1">
          <div className="text-xs font-black text-[#2D6803]">
            Ordre correct : {exercise.correctOrder.map((i) => exercise.blocks[i]).join(' ')}
          </div>
          <div className="text-xs font-bold text-[#777777]">{exercise.translationFr}</div>
        </div>
      )}
    </div>
  );
};
