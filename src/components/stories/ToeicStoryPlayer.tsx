import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { CheckCircle2, Languages, Volume2, X, XCircle } from 'lucide-react';
import type { ToeicStory, ToeicStoryLine, ToeicStoryQuestion } from '../../types/toeic';
import { markStoryCompleted } from '../../db/database';
import { sfx } from '../../engine/sfx';
import { AppIcon } from '../ui/AppIcon';
import {
  BusinessIllustration,
  type BusinessIllustrationName,
} from '../ui/BusinessIllustration';
import { CastCharacter } from '../ui/CastCharacter';
import { ChunkyButton } from '../ui/ChunkyButton';
import { MiloMascot } from '../ui/MiloMascot';
import { ProgressBar } from '../ui/ProgressBar';
import { TapToTranslateText } from '../ui/TapToTranslateText';

export interface ToeicStoryPlayerProps {
  story: ToeicStory;
  onComplete: (storyId: string, xpEarned: number) => void;
  onExit: () => void;
}

type FeedStep =
  | { kind: 'line'; line: ToeicStoryLine; index: number }
  | { kind: 'question'; question: ToeicStoryQuestion; index: number };

const STORY_XP_REWARD = 25;

export const ToeicStoryPlayer: React.FC<ToeicStoryPlayerProps> = ({
  story,
  onComplete,
  onExit,
}) => {
  // Interleave lines and micro-questions cleanly
  const timeline = useMemo<FeedStep[]>(() => {
    const out: FeedStep[] = [];
    let qCounter = 0;
    story.lines.forEach((line, lIdx) => {
      out.push({ kind: 'line', line, index: lIdx });
      story.questions
        .filter((q) => q.afterLineIndex === lIdx)
        .forEach((q) => {
          out.push({ kind: 'question', question: q, index: qCounter });
          qCounter += 1;
        });
    });
    return out;
  }, [story]);

  const [revealedCount, setRevealedCount] = useState(1);
  const [playingLineId, setPlayingLineId] = useState<string | null>(null);
  const [showTranslations, setShowTranslations] = useState<Record<string, boolean>>({});
  const [qAnswers, setQAnswers] = useState<Record<number, number>>({});
  const [finished, setFinished] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const visibleSteps = timeline.slice(0, revealedCount);
  const lastStep = visibleSteps[visibleSteps.length - 1];
  const progressPct = Math.round((revealedCount / Math.max(1, timeline.length)) * 100);

  const waitingForQuestion =
    lastStep?.kind === 'question' && qAnswers[lastStep.index] === undefined;

  const playLineAudio = (line: ToeicStoryLine) => {
    if (!line.audioUrl) return;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    const audio = new Audio(line.audioUrl);
    audioRef.current = audio;
    setPlayingLineId(line.id);
    audio.onended = () => setPlayingLineId(null);
    audio.onpause = () => setPlayingLineId(null);
    audio.onerror = () => setPlayingLineId(null);
    void audio.play().catch(() => {
      setPlayingLineId(null);
    });
  };

  // Auto-play newly revealed line & smooth scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    if (lastStep?.kind === 'line') {
      playLineAudio(lastStep.line);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealedCount]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const handleAnswerQuestion = (qIndex: number, choiceIdx: number, question: ToeicStoryQuestion) => {
    if (qAnswers[qIndex] !== undefined) return;
    sfx.playTileTap();
    setQAnswers((prev) => ({ ...prev, [qIndex]: choiceIdx }));
    if (choiceIdx === question.correctIndex) {
      sfx.playCorrect(correctCount + 1);
      setCorrectCount((c) => c + 1);
    } else {
      sfx.playWrong();
    }
  };

  const handleContinue = async () => {
    if (waitingForQuestion) return;
    sfx.playTileTap();
    if (revealedCount < timeline.length) {
      setRevealedCount((c) => c + 1);
      return;
    }
    setFinished(true);
    sfx.playLevelComplete();
    try {
      void confetti({
        particleCount: 85,
        spread: 72,
        origin: { y: 0.65 },
        colors: ['#58CC02', '#FFC800', '#1CB0F6', '#FF9600'],
        disableForReducedMotion: true,
      });
    } catch {
      // ignore in headless
    }
    try {
      await markStoryCompleted(story.id, STORY_XP_REWARD);
    } catch {
      // ignore persistence error
    }
    onComplete(story.id, STORY_XP_REWARD);
  };

  if (finished) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-white px-6 py-10 text-center max-w-md mx-auto space-y-5 dark:bg-[#131F24]">
        <MiloMascot mood="celebrate" size={118} />
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#E5A800] bg-[#FFC800] px-3 py-1 text-[11px] font-black uppercase text-[#4A3200]">
            <AppIcon name="trophy" size={14} />
            Story terminée !
          </span>
          <h2 className="text-2xl font-black text-[#3C3C3C] dark:text-[#F1F5F9]">
            {story.titleFr}
          </h2>
          <p className="text-sm font-bold text-[#777777] dark:text-slate-400">
            {correctCount}/{story.questions.length} bonnes réponses · +{STORY_XP_REWARD} XP
          </p>
        </div>
        <div className="flex items-center justify-center gap-4">
          {story.cast.map((charId) => (
            <CastCharacter
              key={charId}
              characterId={charId}
              variant="avatar"
              size={64}
              expression="happy"
            />
          ))}
        </div>
        <ChunkyButton variant="green" fullWidth size="md" onClick={onExit}>
          Terminer
        </ChunkyButton>
      </div>
    );
  }

  return (
    <div
      data-testid="toeic-story-player"
      className="min-h-dvh flex flex-col bg-white dark:bg-[#131F24]"
    >
      {/* Header */}
      <header className="sticky top-0 z-20 border-b-2 border-[#E5E5E5] bg-white px-4 pb-2.5 pt-[max(0.75rem,env(safe-area-inset-top))] dark:border-[#2B3E47] dark:bg-[#131F24]">
        <div className="mx-auto flex w-full max-w-[430px] items-center gap-2.5">
          <button
            type="button"
            onClick={onExit}
            aria-label="Quitter la story"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#777777] hover:bg-slate-100 dark:hover:bg-[#1B2B32]"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="flex-1 min-w-0">
            <ProgressBar value={progressPct} color="blue" height="md" />
          </div>
          <BusinessIllustration
            name={story.illustration as BusinessIllustrationName}
            size={34}
          />
        </div>
      </header>

      {/* Title intro */}
      <main className="mx-auto w-full max-w-[430px] flex-1 space-y-3.5 px-4 pt-4 pb-28">
        <div className="space-y-1 text-center pb-2 border-b-2 border-[#E5E5E5] dark:border-[#2B3E47]">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#DDF4FF] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#1899D6] dark:bg-[#133245] dark:text-[#7DD3FC]">
            Story Pro · {story.cefrLevel}
          </span>
          <h1 className="text-lg font-black text-[#3C3C3C] dark:text-[#F1F5F9]">
            {story.titleFr}
          </h1>
          <p className="text-xs font-bold text-[#777777] dark:text-slate-400">
            {story.subtitleFr}
          </p>
        </div>

        {/* Progressive dialogue feed */}
        <AnimatePresence initial={false}>
          {visibleSteps.map((step) => {
            if (step.kind === 'line') {
              const { line } = step;
              const isLeft = line.side === 'left';
              const isPlaying = playingLineId === line.id;
              const frShown = Boolean(showTranslations[line.id]);

              return (
                <motion.div
                  key={line.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24 }}
                  className={`flex items-end gap-2 ${isLeft ? 'flex-row' : 'flex-row-reverse'}`}
                >
                  <div className="shrink-0">
                    <CastCharacter
                      characterId={line.speakerId}
                      accent={line.accent}
                      variant="avatar"
                      size={48}
                      speaking={isPlaying}
                      showLabel={false}
                      showAccentBadge
                      interactive
                    />
                  </div>
                  <div
                    className={`min-w-0 max-w-[78%] rounded-2xl border-2 px-3.5 py-2.5 shadow-[0_2px_0_rgba(0,0,0,0.06)] ${
                      isLeft
                        ? 'rounded-bl-sm border-[#E5E5E5] bg-white text-[#3C3C3C] dark:border-[#2B3E47] dark:bg-[#1B2B32] dark:text-[#F1F5F9]'
                        : 'rounded-br-sm border-[#84D8FF] bg-[#EAF7FF] text-[#1E3A5F] dark:border-[#1CB0F6]/50 dark:bg-[#133245] dark:text-[#E0F2FE]'
                    }`}
                  >
                    <div className="text-[14px] font-extrabold leading-snug break-words">
                      <TapToTranslateText text={line.text} glossary={story.glossary} />
                    </div>

                    {frShown && (
                      <p className="mt-1.5 border-t border-black/10 pt-1.5 text-[11px] font-bold text-[#666666] dark:border-white/10 dark:text-slate-300">
                        FR · {line.translationFr}
                      </p>
                    )}

                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => playLineAudio(line)}
                        aria-label="Réécouter la réplique"
                        className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#1CB0F6] px-2 text-[10px] font-black text-white active:scale-95"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        {isPlaying ? 'Lecture…' : 'Écouter'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setShowTranslations((prev) => ({ ...prev, [line.id]: !prev[line.id] }))
                        }
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#E5E5E5] bg-white/80 px-2 text-[10px] font-black text-[#666666] active:scale-95 dark:border-[#2B3E47] dark:bg-[#131F24] dark:text-slate-300"
                      >
                        <Languages className="h-3.5 w-3.5" />
                        {frShown ? 'Masquer FR' : 'FR'}
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            }

            // Inline interleaved micro-question
            const { question, index: qIdx } = step;
            const chosen = qAnswers[qIdx];
            const answered = chosen !== undefined;
            const isRight = answered && chosen === question.correctIndex;

            return (
              <motion.div
                key={`q-${qIdx}`}
                data-testid={`story-question-${qIdx}`}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.25 }}
                className="rounded-2xl border-2 border-[#CE82FF] bg-[#F8F0FF] p-3.5 space-y-2.5 dark:border-[#A560E8] dark:bg-[#231B2E]"
              >
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#CE82FF] px-2 py-0.5 text-[9px] font-black uppercase text-white">
                    {question.kind === 'missing-word'
                      ? 'Mot manquant'
                      : question.kind === 'next-line'
                        ? 'Suite logique'
                        : 'Question rapide'}
                  </span>
                </div>
                <p className="text-sm font-black text-[#3C3C3C] dark:text-[#F1F5F9]">
                  {question.promptFr}
                </p>

                <div className="space-y-2">
                  {question.choices.map((choice, cIdx) => {
                    const isPicked = chosen === cIdx;
                    const isCorrectChoice = answered && cIdx === question.correctIndex;
                    const isWrongChoice = answered && isPicked && cIdx !== question.correctIndex;

                    let cls =
                      'border-[#E5E5E5] border-b-[#CFCFCF] bg-white text-[#3C3C3C] dark:border-[#2B3E47] dark:bg-[#1B2B32] dark:text-[#F1F5F9]';
                    if (isCorrectChoice) {
                      cls =
                        'border-[#58CC02] border-b-[#46A302] bg-[#D7FFB8] text-[#2D6803] dark:bg-[#1E3B1B] dark:text-[#8BEA3E]';
                    } else if (isWrongChoice) {
                      cls =
                        'border-[#FF4B4B] border-b-[#EA2B2B] bg-[#FFDFE0] text-[#A51D1D] dark:bg-[#3A1E22] dark:text-[#FF8A8A]';
                    }

                    return (
                      <button
                        key={cIdx}
                        type="button"
                        disabled={answered}
                        onClick={() => handleAnswerQuestion(qIdx, cIdx, question)}
                        className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border-2 border-b-[4px] px-3 py-2 text-left text-xs font-black transition-transform active:translate-y-[2px] active:border-b-2 ${cls}`}
                      >
                        <span>{choice}</span>
                        {isCorrectChoice && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                        {isWrongChoice && <XCircle className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {answered && (
                  <div
                    className={`rounded-xl px-3 py-2 text-[11px] font-bold ${
                      isRight
                        ? 'bg-[#D7FFB8] text-[#2D6803] dark:bg-[#1E3B1B] dark:text-[#C5F39E]'
                        : 'bg-[#FFDFE0] text-[#8F1D1D] dark:bg-[#3A1E22] dark:text-[#FFD1D1]'
                    }`}
                  >
                    <strong>FR · </strong>
                    {question.translationFr} — {question.explanationFr}
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
        <div ref={bottomRef} />
      </main>

      {/* Fixed muscle-memory bottom CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-20 border-t-2 border-[#E5E5E5] bg-white pb-safe dark:border-[#2B3E47] dark:bg-[#131F24]">
        <div className="mx-auto w-full max-w-[430px] px-4 py-3">
          <ChunkyButton
            data-testid="story-continue-button"
            variant={waitingForQuestion ? 'ghost' : 'green'}
            fullWidth
            size="md"
            disabled={waitingForQuestion}
            onClick={() => void handleContinue()}
          >
            {revealedCount < timeline.length ? 'Continuer' : 'Terminer la Story'}
          </ChunkyButton>
        </div>
      </div>
    </div>
  );
};
