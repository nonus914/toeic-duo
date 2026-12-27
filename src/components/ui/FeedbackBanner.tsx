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
          <div className="mx-auto flex max-w-[430px] flex-col gap-3 px-4 pt-3.5 pb-3">
            {/* Scrollable body so the Continue button always stays visible on 375x667 */}
            <div className="max-h-[34dvh] overflow-y-auto pr-0.5">
              <div className="flex items-start gap-3">
                {!focusMode && (
                  <MiloMascot
                    mood={isCorrect ? (comboCount >= 3 ? 'celebrate' : 'happy') : 'oops'}
                    size={48}
                    animateIdle={false}
                  />
                )}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2">
                    {isCorrect ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#46A302] dark:text-[#78E028]" />
                    ) : (
                      <XCircle className="h-5 w-5 shrink-0 text-[#EA2B2B] dark:text-[#FF6B6B]" />
                    )}
                    <h3
                      className={`text-lg font-extrabold leading-tight ${
                        isCorrect
                          ? 'text-[#378202] dark:text-[#8BEA3E]'
                          : 'text-[#C82323] dark:text-[#FF7A7A]'
                      }`}
                    >
                      {resolvedTitle}
                    </h3>
                  </div>

                  {!isCorrect && correctAnswerLabel && (
                    <p className="text-sm font-extrabold text-[#A51D1D] dark:text-[#FFB3B3]">
                      Réponse attendue : {correctAnswerLabel}
                    </p>
                  )}

                  {englishSentence && (
                    <div
                      className={`rounded-xl border px-2.5 py-1.5 text-xs font-extrabold leading-snug ${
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
                      className={`flex items-start gap-1.5 text-xs font-bold leading-snug ${
                        isCorrect
                          ? 'text-[#2D6803] dark:text-[#C5F39E]'
                          : 'text-[#8F1D1D] dark:text-[#FFD1D1]'
                      }`}
                    >
                      <AppIcon name="book" size={14} className="mt-0.5 shrink-0" />
                      <span>
                        <strong className="font-black">FR · </strong>
                        {translationFr}
                      </span>
                    </div>
                  )}

                  {explanationShort && explanationShort !== translationFr && (
                    <p
                      className={`text-xs font-semibold leading-snug ${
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

            {/* Always-visible action buttons */}
            <div className="flex shrink-0 items-center gap-2">
              {onExplain && (
                <ChunkyButton
                  variant="ghost"
                  size="sm"
                  onClick={onExplain}
                  className="flex-1 bg-white/90 text-slate-700 dark:bg-surface-dark-card dark:text-slate-100"
                >
                  <Sparkles className="h-4 w-4 text-[#1CB0F6]" />
                  Explain
                </ChunkyButton>
              )}
              <ChunkyButton
                variant={isCorrect ? 'green' : 'red'}
                size="md"
                onClick={onContinue}
                className={onExplain ? 'flex-[1.5]' : 'w-full'}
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
