import React from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { Check, X } from 'lucide-react';
import type { QuickTrueFalseExercise } from '../../../types/toeic';
import { haptics } from '../../../engine/haptics';
import { ToeicVisual } from '../../visuals/ToeicVisual';
import { DualSpeedAudioButtons } from '../../ui/DualSpeedAudioButtons';
import { MiloMascot } from '../../ui/MiloMascot';

export interface QuickTrueFalseInteractiveViewProps {
  exercise: QuickTrueFalseExercise;
  selectedBool: boolean | null;
  onSelect: (val: boolean) => void;
  revealed: boolean;
  disabled?: boolean;
}

export const QuickTrueFalseInteractiveView: React.FC<QuickTrueFalseInteractiveViewProps> = ({
  exercise,
  selectedBool,
  onSelect,
  revealed,
  disabled = false,
}) => {
  const isOk = revealed && selectedBool === exercise.isTrue;
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-150, 0, 150], [-8, 0, 8]);
  const trueOpacity = useTransform(x, [25, 85], [0, 1]);
  const falseOpacity = useTransform(x, [-85, -25], [1, 0]);
  const canDrag = !disabled && !revealed;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-black uppercase tracking-wider text-[#E07B00]">
          Vrai ou Faux éclair · Part {exercise.part}
        </span>
        <span className="rounded-full bg-[#FFF3D6] px-2.5 py-0.5 text-[10px] font-black text-[#C76C00]">
          Déjoue le piège
        </span>
      </div>

      {exercise.visualId ? (
        <ToeicVisual visualId={exercise.visualId} revealed={revealed} />
      ) : (
        <div className="duo-card flex items-center justify-center p-4 bg-white dark:bg-[#1B2B33]">
          <DualSpeedAudioButtons
            text={exercise.statement}
            audioUrl={exercise.audioUrl}
            accent={exercise.accent ?? 'US'}
            normalLabel="Écouter"
            slowLabel="0.75x"
          />
        </div>
      )}

      <div className="overflow-x-hidden py-1">
        <motion.div
          key={exercise.id}
          data-testid="tf-swipe-card"
          style={{ x, rotate }}
          drag={canDrag ? 'x' : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.8}
          onDragEnd={(_, info) => {
            if (!canDrag) return;
            if (info.offset.x > 85) {
              haptics.tap();
              onSelect(true);
            } else if (info.offset.x < -85) {
              haptics.tap();
              onSelect(false);
            }
          }}
          className="relative flex items-center gap-3 select-none touch-pan-y"
        >
          <motion.span
            style={{ opacity: trueOpacity }}
            className="pointer-events-none absolute right-2 top-1 z-20 -rotate-12 rounded-xl border-[3px] border-[#58CC02] bg-white/95 px-2.5 py-0.5 text-xs font-black uppercase text-[#46A302]"
          >
            VRAI
          </motion.span>
          <motion.span
            style={{ opacity: falseOpacity }}
            className="pointer-events-none absolute left-16 top-1 z-20 rotate-12 rounded-xl border-[3px] border-[#FF4B4B] bg-white/95 px-2.5 py-0.5 text-xs font-black uppercase text-[#C82323]"
          >
            FAUX
          </motion.span>
          <MiloMascot
            mood={revealed ? (isOk ? 'celebrate' : 'oops') : 'thinking'}
            size={56}
            interactive
            hintText="Vérifie l’action exacte (passif vs actif) et le nombre d’éléments visibles !"
          />
          <div className="duo-card flex-1 p-3.5 bg-white dark:bg-[#1B2B33] space-y-1">
            <div className="text-[10px] font-black uppercase tracking-wider text-[#1899D6]">
              Vrai ou faux ?
            </div>
            <p className="text-sm font-black text-[#3C3C3C] dark:text-white leading-snug">
              « {exercise.statement} »
            </p>
            {revealed && exercise.statementFr && (
              <p className="text-[11px] font-bold text-[#777777]">{exercise.statementFr}</p>
            )}
          </div>
        </motion.div>
        {canDrag && (
          <p className="mt-1 text-center text-[10px] font-bold text-[#94A3B8]">
            Glisse la carte à gauche (Faux) ou à droite (Vrai)
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {[
          { val: true, label: 'VRAI', Icon: Check, color: '#58CC02', shadow: '#46A302' },
          { val: false, label: 'FAUX', Icon: X, color: '#FF4B4B', shadow: '#EA2B2B' },
        ].map(({ val, label, Icon, color, shadow }) => {
          const isSelected = selectedBool === val;
          const isRightAnswer = revealed && val === exercise.isTrue;
          const isWrongPick = revealed && isSelected && val !== exercise.isTrue;

          let bg = '#FFFFFF';
          let border = '#E5E5E5';
          let borderBottom = '#CFCFCF';
          let txt = '#3C3C3C';

          if (isRightAnswer || (isSelected && !revealed)) {
            bg = color;
            border = color;
            borderBottom = shadow;
            txt = '#FFFFFF';
          } else if (isWrongPick) {
            bg = '#FFDFE0';
            border = '#FF4B4B';
            borderBottom = '#EA2B2B';
            txt = '#A51D1D';
          }

          return (
            <motion.button
              key={label}
              type="button"
              disabled={disabled || revealed}
              whileTap={!disabled && !revealed ? { scale: 0.95, y: 2 } : undefined}
              onClick={() => onSelect(val)}
              className="flex min-h-[76px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-b-[5px] font-black transition-all"
              style={{ backgroundColor: bg, borderColor: border, borderBottomColor: borderBottom, color: txt }}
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
