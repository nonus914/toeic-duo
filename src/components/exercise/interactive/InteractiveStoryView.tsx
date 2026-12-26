import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Volume2 } from 'lucide-react';
import type { InteractiveStoryExercise } from '../../../types/toeic';
import { CastCharacter } from '../../ui/CastCharacter';
import { TapToTranslateText } from '../../ui/TapToTranslateText';
import { sfx } from '../../../engine/sfx';

export interface InteractiveStoryViewProps {
  exercise: InteractiveStoryExercise;
  onCompleteStory: (allCorrect: boolean) => void;
  disabled?: boolean;
}

const ACCENT_LANG = {
  US: 'en-US',
  UK: 'en-GB',
  CA: 'en-CA',
  AU: 'en-AU',
} as const;

export const InteractiveStoryView: React.FC<InteractiveStoryViewProps> = ({
  exercise,
  onCompleteStory,
  disabled = false,
}) => {
  const [visibleCount, setVisibleCount] = useState(1);
  const [answeredQs, setAnsweredQs] = useState<Record<number, number>>({});
  const [wrongCount, setWrongCount] = useState(0);

  const lastBubbleIdx = visibleCount - 1;
  const activeQuestion = exercise.questions.find(
    (q) => q.afterBubbleIndex === lastBubbleIdx,
  );
  const activeQuestionAnswered =
    activeQuestion !== undefined && answeredQs[activeQuestion.afterBubbleIndex] !== undefined;
  const waitingForQuestion = activeQuestion !== undefined && !activeQuestionAnswered;
  const allBubblesShown = visibleCount >= exercise.bubbles.length;

  const speakBubble = (text: string, accent: 'US' | 'UK' | 'CA' | 'AU') => {
    sfx.play('tap');
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(text);
        utt.lang = ACCENT_LANG[accent];
        utt.rate = 0.94;
        window.speechSynthesis.speak(utt);
      } catch {
        // ignore speech synthesis errors
      }
    }
  };

  const handleSelectChoice = (afterIdx: number, choiceIdx: number, correctIdx: number) => {
    if (disabled || answeredQs[afterIdx] !== undefined) return;
    const isOk = choiceIdx === correctIdx;
    sfx.play(isOk ? 'correct' : 'wrong');
    if (!isOk) setWrongCount((w) => w + 1);
    setAnsweredQs((prev) => ({ ...prev, [afterIdx]: choiceIdx }));
  };

  const handleContinue = () => {
    if (waitingForQuestion) return;
    sfx.play('tap');
    if (!allBubblesShown) {
      const nextCount = visibleCount + 1;
      setVisibleCount(nextCount);
      const nextBubble = exercise.bubbles[nextCount - 1];
      if (nextBubble) speakBubble(nextBubble.text, nextBubble.accent);
      return;
    }
    onCompleteStory(wrongCount === 0);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-0.5">
        <div className="text-xs font-black uppercase tracking-wider text-[#1899D6]">
          Dialogue interactif
        </div>
        <h2 className="text-lg font-black text-[#3C3C3C] dark:text-white leading-tight">
          {exercise.titleFr}
        </h2>
        <p className="text-xs font-bold text-[#777777]">{exercise.contextFr}</p>
        <p className="text-[11px] font-extrabold text-[#1899D6]">
          Touche un mot souligné en pointillés pour voir sa traduction.
        </p>
      </div>

      {/* Story bubbles revealed one by one */}
      <div className="space-y-3">
        {exercise.bubbles.slice(0, visibleCount).map((bubble, idx) => {
          const isRight = bubble.side === 'right';
          const qHere = exercise.questions.find((q) => q.afterBubbleIndex === idx);
          const qSel = qHere ? answeredQs[qHere.afterBubbleIndex] : undefined;

          return (
            <React.Fragment key={idx}>
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className={`flex items-end gap-2.5 ${isRight ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <CastCharacter accent={bubble.accent} size={46} showLabel={false} />
                <div
                  className={`relative max-w-[78%] rounded-2xl border-2 border-[#E5E5E5] px-3.5 py-2.5 shadow-[0_3px_0_#E5E5E5] dark:border-slate-700 ${
                    isRight
                      ? 'bg-[#EAF7FF] border-[#84D8FF] text-[#3C3C3C]'
                      : 'bg-white dark:bg-[#1B2B33] text-[#3C3C3C] dark:text-white'
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#1899D6]">
                      {bubble.speaker} · {bubble.accent}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakBubble(bubble.text, bubble.accent)}
                      aria-label={`Écouter ${bubble.speaker}`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#DDF4FF] text-[#1899D6] active:scale-95"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="text-sm font-bold leading-snug">
                    <TapToTranslateText text={bubble.text} glossary={exercise.glossary} />
                  </div>
                </div>
              </motion.div>

              {/* Inline comprehension mini-question */}
              {qHere && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="duo-card space-y-2.5 border-[#FFC800] bg-[#FFF8DC] p-3.5"
                >
                  <div className="text-xs font-black text-[#7A5200]">{qHere.promptFr}</div>
                  <div className="space-y-2">
                    {qHere.choices.map((choice, cIdx) => {
                      const chosen = qSel === cIdx;
                      const isOk = qSel !== undefined && cIdx === qHere.correctIndex;
                      const isBad = qSel !== undefined && chosen && cIdx !== qHere.correctIndex;
                      return (
                        <button
                          key={cIdx}
                          type="button"
                          disabled={qSel !== undefined}
                          onClick={() => handleSelectChoice(qHere.afterBubbleIndex, cIdx, qHere.correctIndex)}
                          className={`min-h-[44px] w-full rounded-xl border-2 border-b-[3px] px-3 py-2 text-left text-xs font-black transition-colors ${
                            isOk
                              ? 'border-[#58CC02] bg-[#D7FFB8] text-[#2D6803]'
                              : isBad
                                ? 'border-[#FF4B4B] bg-[#FFDFE0] text-[#A51D1D]'
                                : 'border-[#E5E5E5] bg-white text-[#3C3C3C] hover:border-[#1CB0F6]'
                          }`}
                        >
                          {choice}
                        </button>
                      );
                    })}
                  </div>
                  {qSel !== undefined && (
                    <p className="text-[11px] font-bold text-[#6E4900]">{qHere.explanationFr}</p>
                  )}
                </motion.div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Continue button */}
      <button
        type="button"
        disabled={waitingForQuestion}
        onClick={handleContinue}
        className={`flex min-h-[50px] w-full items-center justify-center rounded-2xl border-b-[4px] px-4 text-sm font-black uppercase tracking-wider text-white transition-transform active:translate-y-[2px] active:border-b-2 ${
          waitingForQuestion
            ? 'bg-[#CBD5E1] border-[#94A3B8] cursor-not-allowed'
            : 'bg-[#58CC02] border-[#46A302]'
        }`}
      >
        {waitingForQuestion
          ? 'Réponds à la question'
          : allBubblesShown
            ? 'Terminer le dialogue'
            : 'Continuer'}
      </button>
    </div>
  );
};
