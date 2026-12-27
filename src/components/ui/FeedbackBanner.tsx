import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { CheckCircle2, Sparkles, XCircle } from 'lucide-react';
import { sfx } from '../../engine/sfx';
import { AppIcon } from './AppIcon';
import { ChunkyButton } from './ChunkyButton';
import { MiloMascot } from './MiloMascot';
import { TapToTranslateText } from './TapToTranslateText';

export interface FeedbackBannerProps {
  visible: boolean;
  isCorrect: boolean;
  title?: string;
  explanationShort?: string;
  correctAnswerLabel?: string;
  englishSentence?: string;
  translationFr?: string;
  glossary?: Record<string, string>;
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
  englishSentence,
  translationFr,
  glossary,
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

    const key = `${isCorrect}-${comboCount}-${title ?? ''}-${correctAnswerLabel ?? ''}-${translationFr ?? ''}`;
    if (firedKeyRef.current === key) return;
    firedKeyRef.current = key;

    if (focusMode) return;

    if (isCorrect) {
      sfx.playCorrect(Math.max(1, comboCount));
      if (comboCount >= 3) {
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
      }
    } else {
      sfx.playWrong();
    }
  }, [visible, isCorrect, comboCount, focusMode, title, correctAnswerLabel, translationFr]);

  const resolvedTitle =
    title ?? (isCorrect ? (comboCount >= 3 ? `Série de ${comboCount} !` : 'Bien joué !') : 'Pas tout à fait');

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          data-testid="feedback-banner"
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
          <div className="mx-auto flex w-full max-w-[430px] flex-col gap-2 px-4 py-3">
            {/* Compact scrollable body so total banner stays <= ~210px on 375x667 */}
            <div className="max-h-[104px] overflow-y-auto pr-0.5">
              <div className="flex items-start gap-2.5">
                {!focusMode && (
                  <MiloMascot
                    mood={isCorrect ? (comboCount >= 3 ? 'celebrate' : 'happy') : 'oops'}
                    size={36}
                    animateIdle={false}
                  />
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      {isCorrect ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#46A302] dark:text-[#78E028]" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-[#EA2B2B] dark:text-[#FF6B6B]" />
                      )}
                      <h3
                        className={`truncate text-base font-extrabold leading-tight ${
                          isCorrect
                            ? 'text-[#378202] dark:text-[#8BEA3E]'
                            : 'text-[#C82323] dark:text-[#FF7A7A]'
                        }`}
                      >
                        {resolvedTitle}
                      </h3>
                    </div>

                    {onExplain && (
                      <button
                        type="button"
                        data-testid="explain-pill-button"
                        onClick={onExplain}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full border-2 bg-white/90 px-2.5 py-0.5 text-[11px] font-black transition-transform active:scale-95 dark:bg-surface-dark-card dark:text-slate-100 ${
                          isCorrect
                            ? 'border-[#58CC02]/40 text-[#378202]'
                            : 'border-[#FF4B4B]/40 text-[#C82323]'
                        }`}
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#1CB0F6]" />
                        Expliquer
                      </button>
                    )}
                  </div>

                  {!isCorrect && correctAnswerLabel && (
                    <p className="text-xs font-extrabold leading-snug text-[#A51D1D] dark:text-[#FFB3B3]">
                      Réponse attendue : {correctAnswerLabel}
                    </p>
                  )}

                  {englishSentence && (
                    <div
                      className={`rounded-lg border px-2 py-1 text-xs font-extrabold leading-snug ${
                        isCorrect
                          ? 'border-[#58CC02]/35 bg-white/65 text-[#235202] dark:bg-black/20 dark:text-[#DCFFC0]'
                          : 'border-[#FF4B4B]/30 bg-white/65 text-[#7A1818] dark:bg-black/20 dark:text-[#FFD6D6]'
                      }`}
                    >
                      {glossary ? (
                        <TapToTranslateText text={englishSentence} glossary={glossary} />
                      ) : (
                        englishSentence
                      )}
                    </div>
                  )}

                  {translationFr && (
                    <div
                      data-testid="feedback-translation-fr"
                      className={`flex items-start gap-1.5 text-[11px] font-bold leading-snug ${
                        isCorrect
                          ? 'text-[#2D6803] dark:text-[#C5F39E]'
                          : 'text-[#8F1D1D] dark:text-[#FFD1D1]'
                      }`}
                    >
                      <AppIcon name="book" size={13} className="mt-0.5 shrink-0" />
                      <span>
                        <strong className="font-black">FR · </strong>
                        {translationFr}
                      </span>
                    </div>
                  )}

                  {explanationShort && explanationShort !== translationFr && (
                    <p
                      className={`text-[11px] font-semibold leading-snug ${
                        isCorrect
                          ? 'text-[#2D6803]/90 dark:text-[#C5F39E]/90'
                          : 'text-[#8F1D1D]/90 dark:text-[#FFD1D1]/90'
                      }`}
                    >
                      {explanationShort}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Muscle-memory CTA: ALWAYS fullWidth, size="md", exact same rect as VÉRIFIER */}
            <ChunkyButton
              variant={isCorrect ? 'green' : 'red'}
              fullWidth
              size="md"
              onClick={onContinue}
            >
              {continueLabel}
            </ChunkyButton>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
