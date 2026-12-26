import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { CheckCircle2, Sparkles, XCircle } from 'lucide-react';
import { sfx } from '../../engine/sfx';
import { ChunkyButton } from './ChunkyButton';
import { MiloMascot } from './MiloMascot';

export interface FeedbackBannerProps {
  visible: boolean;
  isCorrect: boolean;
  title?: string;
  explanationShort?: string;
  correctAnswerLabel?: string;
  comboCount?: number;
  /** When true (Exam Focus mode), disables confetti, SFX and mascot */
  focusMode?: boolean;
  continueLabel?: string;
  onContinue: () => void;
  onExplain?: () => void;
}

export const FeedbackBanner: React.FC<FeedbackBannerProps> = ({
  visible,
  isCorrect,
  title,
  explanationShort,
  correctAnswerLabel,
  comboCount = 0,
  focusMode = false,
  continueLabel = 'Continuer',
  onContinue,
  onExplain,
}) => {
  const firedKeyRef = useRef<string>('');

  useEffect(() => {
    if (!visible) {
      firedKeyRef.current = '';
      return;
    }

    const key = `${isCorrect}-${comboCount}-${title ?? ''}-${correctAnswerLabel ?? ''}`;
    if (firedKeyRef.current === key) return;
    firedKeyRef.current = key;

    if (focusMode) return;

    if (isCorrect) {
      if (comboCount >= 3) {
        sfx.play('combo');
        try {
          void confetti({
            particleCount: Math.min(80, 30 + comboCount * 8),
            spread: 65,
            origin: { y: 0.78 },
            colors: ['#58CC02', '#FFC800', '#1CB0F6', '#FF9600'],
            disableForReducedMotion: true,
          });
        } catch {
          // Ignore confetti errors in headless/test environments
        }
      } else {
        sfx.play('correct');
      }
    } else {
      sfx.play('wrong');
    }
  }, [visible, isCorrect, comboCount, focusMode, title, correctAnswerLabel]);

  const resolvedTitle =
    title ?? (isCorrect ? (comboCount >= 3 ? `Série de ${comboCount} !` : 'Bien joué !') : 'Pas tout à fait');

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ y: '100%', opacity: 0.85 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ type: 'spring', stiffness: 360, damping: 32 }}
          className={`fixed bottom-0 left-0 right-0 z-50 border-t-2 pb-safe shadow-2xl ${
            isCorrect
              ? 'border-[#58CC02]/40 bg-[#D7FFB8] dark:border-[#46A302] dark:bg-[#193017]'
              : 'border-[#FF4B4B]/40 bg-[#FFDFE0] dark:border-[#EA2B2B] dark:bg-[#331B1E]'
          }`}
        >
          <div className="mx-auto flex max-w-md flex-col gap-3 px-4 py-4">
            <div className="flex items-start gap-3">
              {!focusMode && (
                <MiloMascot mood={isCorrect ? (comboCount >= 3 ? 'celebrate' : 'happy') : 'oops'} size={52} />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#46A302] dark:text-[#78E028]" />
                  ) : (
                    <XCircle className="h-5 w-5 shrink-0 text-[#EA2B2B] dark:text-[#FF6B6B]" />
                  )}
                  <h3
                    className={`text-lg font-extrabold leading-tight ${
                      isCorrect ? 'text-[#378202] dark:text-[#8BEA3E]' : 'text-[#C82323] dark:text-[#FF7A7A]'
                    }`}
                  >
                    {resolvedTitle}
                  </h3>
                </div>

                {!isCorrect && correctAnswerLabel && (
                  <p className="mt-1 text-sm font-bold text-[#A51D1D] dark:text-[#FFB3B3]">
                    Bonne réponse : {correctAnswerLabel}
                  </p>
                )}

                {explanationShort && (
                  <p
                    className={`mt-1 text-sm font-semibold leading-snug ${
                      isCorrect ? 'text-[#2D6803] dark:text-[#C5F39E]' : 'text-[#8F1D1D] dark:text-[#FFD1D1]'
                    }`}
                  >
                    {explanationShort}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {onExplain && (
                <ChunkyButton
                  variant="ghost"
                  size="sm"
                  onClick={onExplain}
                  className="flex-1 bg-white/90 text-slate-700 dark:bg-surface-dark-card dark:text-slate-100"
                >
                  <Sparkles className="h-4 w-4 text-[#1CB0F6]" />
                  Explain My Answer
                </ChunkyButton>
              )}
              <ChunkyButton
                variant={isCorrect ? 'green' : 'red'}
                size="md"
                onClick={onContinue}
                className={onExplain ? 'flex-[1.4]' : 'w-full'}
              >
                {continueLabel}
              </ChunkyButton>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
