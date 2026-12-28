import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { X, Trophy, ArrowRight, RotateCcw } from 'lucide-react';
import type {
  PolymorphicExercise,
  SessionMode,
  ToeicPassageGroup,
  ToeicQuestion,
} from '../../types/toeic';
import { getGroupForQuestion, loadInteractiveExercises } from '../../services/contentLoader';
import { buildMixedLessonSteps, type MixedLessonStep } from '../../engine/lessonMixer';
import { reviewQuestion } from '../../engine/fsrs';
import { MAX_HEARTS } from '../../engine/pathLock';
import { applyXpBoost, consumeShieldHeart } from '../../engine/chests';
import { recordQuestProgress } from '../../engine/dailyQuests';
import { db, incrementDailyRoutine, recordXpAndStreak, saveNodeCompletion, updateUserSettings } from '../../db/database';
import { SPEAKING_MUTE_DURATION_MS } from '../../engine/speechMatch';
import { sfx } from '../../engine/sfx';
import { AppIcon } from '../ui/AppIcon';
import { ProgressBar } from '../ui/ProgressBar';
import { ChunkyButton } from '../ui/ChunkyButton';
import { FeedbackBanner } from '../ui/FeedbackBanner';
import { MiloMascot } from '../ui/MiloMascot';
import { ExplainSheet } from './ExplainSheet';
import {
  ExerciseRenderer,
  canCheckInteractiveExercise,
  evaluateInteractiveExercise,
  type InteractiveAnswerValue,
} from './ExerciseRenderer';
import { Part1View } from './parts/Part1View';
import { Part2View } from './parts/Part2View';
import { ListeningGroupView } from './parts/ListeningGroupView';
import { Part5View } from './parts/Part5View';
import { Part6View } from './parts/Part6View';
import { Part7View } from './parts/Part7View';
import { WordBankQuestionView } from './WordBankQuestionView';
import { QuickTrueFalseView } from './QuickTrueFalseView';

export interface ExerciseRunnerProps {
  title: string;
  mode: SessionMode;
  questions: ToeicQuestion[];
  preloadedSteps?: MixedLessonStep[];
  nodeId?: string;
  isBossNode?: boolean;
  shieldHeartsAvailable?: number;
  xpBoostUntil?: number | null;
  estimatedScoreBefore?: number;
  blitzSecondsPerQuestion?: number;
  preReadOverrideSeconds?: number;
  preReadHighlightMode?: boolean;
  keepExactQuestions?: boolean;
  disableHearts?: boolean;
  onQuestionResult?: (questionId: string, isCorrect: boolean) => void;
  onRestartNewSet?: () => void;
  restartLabel?: string;
  onComplete?: (summary: {
    correct: number;
    total: number;
    xpEarned: number;
    scorePct: number;
    heartsRemaining: number;
    passed: boolean;
  }) => void;
  onExit: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

type RunnerStep =
  | { kind: 'interactive'; key: string; exercise: PolymorphicExercise }
  | { kind: 'single'; key: string; question: ToeicQuestion; mechanic: 'standard' | 'wordbank' }
  | { kind: 'group'; key: string; group: ToeicPassageGroup; questions: ToeicQuestion[] }
  | { kind: 'tf'; key: string; question: ToeicQuestion; candidateIdx: number };

export const ExerciseRunner: React.FC<ExerciseRunnerProps> = ({
  title,
  mode,
  questions,
  preloadedSteps,
  nodeId,
  isBossNode = false,
  shieldHeartsAvailable = 0,
  xpBoostUntil = null,
  estimatedScoreBefore = 450,
  blitzSecondsPerQuestion,
  preReadOverrideSeconds,
  preReadHighlightMode = false,
  keepExactQuestions = false,
  disableHearts = false,
  onQuestionResult,
  onRestartNewSet,
  restartLabel = 'Relancer 15 nouvelles questions',
  onComplete,
  onExit,
}) => {
  const [steps, setSteps] = useState<RunnerStep[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [stepIdx, setStepIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [interactiveValues, setInteractiveValues] = useState<Record<string, InteractiveAnswerValue>>({});
  const [interactiveResults, setInteractiveResults] = useState<
    Record<string, { isCorrect: boolean; correctAnswerLabel?: string }>
  >({});
  const [tfAnswers, setTfAnswers] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [combo, setCombo] = useState(0);
  const [correctTotal, setCorrectTotal] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [finalXpEarned, setFinalXpEarned] = useState(0);
  const [xpBoosted, setXpBoosted] = useState(false);
  const [displayXp, setDisplayXp] = useState(0);
  const [scoreBeforeDisplay, setScoreBeforeDisplay] = useState(estimatedScoreBefore);
  const [scoreAfterDisplay, setScoreAfterDisplay] = useState(estimatedScoreBefore);
  const [scoreGain, setScoreGain] = useState(0);
  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [usedShield, setUsedShield] = useState(false);
  const [heartShakeKey, setHeartShakeKey] = useState(0);
  const [showBrokenHeart, setShowBrokenHeart] = useState(false);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [outOfHearts, setOutOfHearts] = useState(false);
  const [mistakeLog, setMistakeLog] = useState<Array<{ label: string; translationFr?: string }>>([]);
  const [missedSteps, setMissedSteps] = useState<RunnerStep[]>([]);
  const [revengeQueue, setRevengeQueue] = useState<RunnerStep[]>([]);
  const [revengeIntro, setRevengeIntro] = useState(false);
  const [inRevenge, setInRevenge] = useState(false);
  const [initialStepCount, setInitialStepCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const useHearts = mode !== 'exam' && !blitzSecondsPerQuestion && !disableHearts;
  const shieldConsumedRef = useRef(false);
  const revengeTimerRef = useRef<number | null>(null);
  const [explainOpen, setExplainOpen] = useState(false);
  const [explainTarget, setExplainTarget] = useState<{
    question: ToeicQuestion;
    selectedIndex: number;
    documents?: ToeicPassageGroup['documents'];
  } | null>(null);
  const stepStartRef = useRef<number>(Date.now());
  const stepDurationsRef = useRef<number[]>([]);
  const [blitzLeftMs, setBlitzLeftMs] = useState<number>(
    blitzSecondsPerQuestion ? blitzSecondsPerQuestion * 1000 : 0,
  );

  useEffect(() => {
    let active = true;
    const build = async () => {
      setLoadingGroups(true);
      const nextSteps: RunnerStep[] = [];

      // If the caller supplied disjoint preloaded steps (Path mode), use them directly
      // without ever bypassing to exam questions or falling back to global items.
      if (preloadedSteps && preloadedSteps.length > 0) {
        for (const m of preloadedSteps) {
          if (m.interactive) {
            nextSteps.push({
              kind: 'interactive',
              key: m.key,
              exercise: m.interactive,
            });
          } else if (m.question) {
            nextSteps.push({
              kind: 'single',
              key: m.key,
              question: m.question,
              mechanic: m.question.part === 5 ? 'wordbank' : 'standard',
            });
          }
        }
      }

      // Keep Part 3/4/6/7 long group passages intact with scrubbable audio player for drills
      const hasLongGroup = questions.some(
        (q) => q.part === 3 || q.part === 4 || q.part === 6 || q.part === 7,
      );

      if (
        nextSteps.length === 0 &&
        !keepExactQuestions &&
        (mode === 'path' || mode === 'drill') &&
        !hasLongGroup &&
        !blitzSecondsPerQuestion
      ) {
        const interactiveBank = await loadInteractiveExercises();
        if (interactiveBank.length >= 6) {
          const mixed = buildMixedLessonSteps(questions, interactiveBank, {
            nodeId,
            targetCount: 7,
          });
          for (const m of mixed) {
            if (m.interactive) {
              nextSteps.push({
                kind: 'interactive',
                key: m.key,
                exercise: m.interactive,
              });
            } else if (m.question) {
              nextSteps.push({
                kind: 'single',
                key: m.key,
                question: m.question,
                mechanic: m.question.part === 5 ? 'wordbank' : 'standard',
              });
            }
          }
        }
      }

      if (nextSteps.length === 0) {
        let p5Seen = 0;
        for (const q of questions) {
          if (q.part === 3 || q.part === 4 || q.part === 6 || q.part === 7) {
            const grp = await getGroupForQuestion(q.id);
            if (grp) {
              const last = nextSteps[nextSteps.length - 1];
              if (last && last.kind === 'group' && last.group.groupId === grp.groupId) {
                last.questions.push(q);
              } else {
                nextSteps.push({
                  kind: 'group',
                  key: grp.groupId,
                  group: grp,
                  questions: [q],
                });
              }
              continue;
            }
          }

          const useWordBank =
            !keepExactQuestions &&
            !blitzSecondsPerQuestion &&
            (mode === 'path' || mode === 'drill') &&
            q.part === 5 &&
            (q.prompt ?? '').includes('___') &&
            p5Seen % 2 === 1;
          if (q.part === 5) p5Seen += 1;

          nextSteps.push({
            kind: 'single',
            key: q.id,
            question: q,
            mechanic: useWordBank ? 'wordbank' : 'standard',
          });
        }

        if (
          !keepExactQuestions &&
          !blitzSecondsPerQuestion &&
          (mode === 'path' || mode === 'drill') &&
          questions.length >= 4
        ) {
          const tfCandidate = questions.find((q) => q.part === 5 && (q.prompt ?? '').includes('___'));
          if (tfCandidate) {
            const isTrueShown = tfCandidate.id.length % 2 === 0;
            const candidateIdx = isTrueShown
              ? tfCandidate.correctIndex
              : (tfCandidate.correctIndex + 1) % tfCandidate.choices.length;
            nextSteps.push({
              kind: 'tf',
              key: `tf-${tfCandidate.id}`,
              question: tfCandidate,
              candidateIdx,
            });
          }
        }
      }

      if (!active) return;
      const grantShield = useHearts && isBossNode && shieldHeartsAvailable > 0;
      const startHearts = grantShield ? MAX_HEARTS + 1 : MAX_HEARTS;
      setSteps(nextSteps);
      setInitialStepCount(nextSteps.length);
      setStepIdx(0);
      setAnswers({});
      setInteractiveValues({});
      setInteractiveResults({});
      setTfAnswers({});
      setSubmitted(false);
      setCombo(0);
      setCorrectTotal(0);
      setXpEarned(0);
      setFinalXpEarned(0);
      setXpBoosted(false);
      setDisplayXp(0);
      setHearts(startHearts);
      setUsedShield(grantShield);
      if (grantShield && !shieldConsumedRef.current) {
        shieldConsumedRef.current = true;
        void consumeShieldHeart();
      }
      setHeartShakeKey(0);
      setShowBrokenHeart(false);
      setOutOfHearts(false);
      setMistakeLog([]);
      setMissedSteps([]);
      setRevengeQueue([]);
      setRevengeIntro(false);
      setInRevenge(false);
      setFinished(false);
      stepStartRef.current = Date.now();
      stepDurationsRef.current = [];
      setBlitzLeftMs(blitzSecondsPerQuestion ? blitzSecondsPerQuestion * 1000 : 0);
      setLoadingGroups(false);
    };
    void build();
    return () => {
      active = false;
      if (revengeTimerRef.current) {
        window.clearTimeout(revengeTimerRef.current);
        revengeTimerRef.current = null;
      }
    };
  }, [questions, preloadedSteps, mode, nodeId, blitzSecondsPerQuestion, useHearts, isBossNode, shieldHeartsAvailable]);

  useEffect(() => {
    if (!finished) return;
    const targetXp = finalXpEarned > 0 ? finalXpEarned : xpEarned;
    let current = 0;
    const xpStep = Math.max(1, Math.ceil(targetXp / 22));
    const scoreStart = scoreBeforeDisplay;
    const scoreTarget = Math.min(990, scoreStart + scoreGain);
    let frame = 0;
    const totalFrames = 22;
    const interval = window.setInterval(() => {
      frame += 1;
      current += xpStep;
      if (current >= targetXp) {
        setDisplayXp(targetXp);
      } else {
        setDisplayXp(current);
      }
      const nextScore = Math.round(scoreStart + ((scoreTarget - scoreStart) * Math.min(frame, totalFrames)) / totalFrames);
      setScoreAfterDisplay(nextScore);
      if (current >= targetXp && frame >= totalFrames) {
        window.clearInterval(interval);
      }
    }, 30);
    return () => window.clearInterval(interval);
  }, [finished, finalXpEarned, xpEarned, scoreBeforeDisplay, scoreGain]);

  const activeList = inRevenge ? revengeQueue : steps;
  const currentStep = activeList[stepIdx];
  const progressPct =
    activeList.length > 0 ? Math.round(((stepIdx + (finished ? 1 : 0)) / activeList.length) * 100) : 0;

  const isAutoCompleteStep =
    currentStep?.kind === 'interactive' &&
    (currentStep.exercise.exerciseType === 'interactive-story' ||
      currentStep.exercise.exerciseType === 'match-pairs' ||
      currentStep.exercise.exerciseType === 'tap-to-speak');

  const currentQuestions = useMemo(() => {
    if (!currentStep) return [];
    if (currentStep.kind === 'interactive') return [];
    if (currentStep.kind === 'tf') return [currentStep.question];
    return currentStep.kind === 'single' ? [currentStep.question] : currentStep.questions;
  }, [currentStep]);

  const canCheck = useMemo(() => {
    if (!currentStep) return false;
    if (currentStep.kind === 'interactive') {
      return canCheckInteractiveExercise(
        currentStep.exercise,
        interactiveValues[currentStep.key] ?? null,
      );
    }
    if (currentStep.kind === 'tf') return tfAnswers[currentStep.key] !== undefined;
    return currentQuestions.length > 0 && currentQuestions.every((q) => answers[q.id] !== undefined);
  }, [currentStep, currentQuestions, answers, tfAnswers, interactiveValues]);

  const stepIsAllCorrect = useMemo(() => {
    if (!submitted || !currentStep) return false;
    if (currentStep.kind === 'interactive') {
      return Boolean(interactiveResults[currentStep.key]?.isCorrect);
    }
    if (currentStep.kind === 'tf') {
      const truth = currentStep.candidateIdx === currentStep.question.correctIndex;
      return tfAnswers[currentStep.key] === truth;
    }
    return currentQuestions.every((q) => answers[q.id] === q.correctIndex);
  }, [submitted, currentStep, currentQuestions, answers, tfAnswers, interactiveResults]);

  const handleSelect = (questionId: string, choiceIndex: number | null) => {
    if (submitted) return;
    setAnswers((prev) => {
      if (choiceIndex === null) {
        const next = { ...prev };
        delete next[questionId];
        return next;
      }
      return { ...prev, [questionId]: choiceIndex };
    });
  };

  const recordMissedStep = (step: RunnerStep) => {
    if (!useHearts || inRevenge) return;
    setMissedSteps((prev) => (prev.some((s) => s.key === step.key) ? prev : [...prev, step]));
  };

  const resetStepAnswer = (step: RunnerStep) => {
    setInteractiveValues((prev) => {
      const next = { ...prev };
      delete next[step.key];
      return next;
    });
    setInteractiveResults((prev) => {
      const next = { ...prev };
      delete next[step.key];
      return next;
    });
    setTfAnswers((prev) => {
      const next = { ...prev };
      delete next[step.key];
      return next;
    });
    if (step.kind === 'single') {
      setAnswers((prev) => {
        const next = { ...prev };
        delete next[step.question.id];
        return next;
      });
    } else if (step.kind === 'group') {
      setAnswers((prev) => {
        const next = { ...prev };
        for (const q of step.questions) delete next[q.id];
        return next;
      });
    }
  };

  const startRevengeRound = () => {
    if (revengeTimerRef.current) {
      window.clearTimeout(revengeTimerRef.current);
      revengeTimerRef.current = null;
    }
    const queue = [...missedSteps];
    for (const st of queue) resetStepAnswer(st);
    setRevengeQueue(queue);
    setRevengeIntro(false);
    setInRevenge(true);
    setStepIdx(0);
    setSubmitted(false);
    stepStartRef.current = Date.now();
  };

  const loseHeart = (mistakeLabel: string, translationFr?: string) => {
    if (!useHearts || inRevenge) return;
    sfx.playHeartBreak();
    setHearts((prev) => Math.max(0, prev - 1));
    setHeartShakeKey((k) => k + 1);
    setShowBrokenHeart(true);
    setMistakeLog((prev) => [...prev, { label: mistakeLabel, translationFr }]);
    window.setTimeout(() => setShowBrokenHeart(false), 750);
  };

  const handleRestartModule = () => {
    sfx.play('tap');
    setStepIdx(0);
    setAnswers({});
    setInteractiveValues({});
    setInteractiveResults({});
    setTfAnswers({});
    setSubmitted(false);
    setCombo(0);
    setCorrectTotal(0);
    setXpEarned(0);
    setFinalXpEarned(0);
    setXpBoosted(false);
    setDisplayXp(0);
    setHearts(usedShield ? MAX_HEARTS + 1 : MAX_HEARTS);
    setHeartShakeKey(0);
    setShowBrokenHeart(false);
    setOutOfHearts(false);
    setMistakeLog([]);
    setMissedSteps([]);
    setRevengeQueue([]);
    setRevengeIntro(false);
    setInRevenge(false);
    setFinished(false);
    stepStartRef.current = Date.now();
    stepDurationsRef.current = [];
  };

  const handleSkipSpeaking = (mute15Min: boolean) => {
    if (mute15Min) {
      void updateUserSettings({
        muteSpeakingUntil: Date.now() + SPEAKING_MUTE_DURATION_MS,
      });
    }
    sfx.play('tap');
    // Skip cleanly without losing any heart, combo, or logging a mistake
    if (stepIdx + 1 < activeList.length) {
      setStepIdx((i) => i + 1);
      setSubmitted(false);
      stepStartRef.current = Date.now();
    } else {
      void handleContinue();
    }
  };

  const applyInteractiveResult = (
    stepKey: string,
    isOk: boolean,
    correctAnswerLabel?: string,
    mistakeTranslationFr?: string,
  ) => {
    const nextCombo = isOk ? combo + 1 : 0;
    const gainedXp = inRevenge ? (isOk ? 5 : 0) : isOk ? (nextCombo >= 3 ? 15 : 10) : 2;
    setCombo(nextCombo);
    if (isOk) {
      if (!inRevenge) setCorrectTotal((c) => c + 1);
    } else {
      const targetStep = activeList.find((s) => s.key === stepKey);
      if (targetStep && !inRevenge) {
        recordMissedStep(targetStep);
      } else if (targetStep && inRevenge) {
        setRevengeQueue((prev) => [...prev, targetStep]);
      }
      loseHeart(correctAnswerLabel ?? title, mistakeTranslationFr);
    }
    setXpEarned((x) => x + gainedXp);
    setInteractiveResults((prev) => ({
      ...prev,
      [stepKey]: { isCorrect: isOk, correctAnswerLabel },
    }));
    setSubmitted(true);
  };

  const handleCheck = async () => {
    if (!canCheck || submitted || !currentStep) return;
    const elapsedMs = Math.max(500, Date.now() - stepStartRef.current);
    stepDurationsRef.current.push(elapsedMs);

    if (currentStep.kind === 'interactive') {
      const val = interactiveValues[currentStep.key] ?? null;
      const result = evaluateInteractiveExercise(currentStep.exercise, val);
      applyInteractiveResult(
        currentStep.key,
        result.isCorrect,
        result.correctAnswerLabel,
        currentStep.exercise.translationFr,
      );
      return;
    }

    if (currentStep.kind === 'tf') {
      const truth = currentStep.candidateIdx === currentStep.question.correctIndex;
      const isOk = tfAnswers[currentStep.key] === truth;
      const nextCombo = isOk ? combo + 1 : 0;
      const gainedXp = inRevenge ? (isOk ? 5 : 0) : isOk ? (nextCombo >= 3 ? 15 : 10) : 2;
      setCombo(nextCombo);
      if (isOk) {
        if (!inRevenge) setCorrectTotal((c) => c + 1);
      } else {
        if (!inRevenge) recordMissedStep(currentStep);
        else setRevengeQueue((prev) => [...prev, currentStep]);
        loseHeart(
          currentStep.question.choices[currentStep.question.correctIndex] ?? 'Vrai / Faux',
          currentStep.question.translationFr,
        );
      }
      setXpEarned((x) => x + gainedXp);
      setSubmitted(true);
      return;
    }

    const perQuestionMs = Math.round(elapsedMs / currentQuestions.length);
    let gainedCorrect = 0;
    let gainedXp = 0;
    let nextCombo = combo;
    let anyWrong = false;
    let firstWrongLabel = '';
    let firstWrongFr: string | undefined;

    for (const q of currentQuestions) {
      const sel = answers[q.id];
      const isOk = sel === q.correctIndex;
      if (isOk) {
        gainedCorrect += 1;
        nextCombo += 1;
        gainedXp += inRevenge ? 5 : nextCombo >= 3 ? 15 : 10;
      } else {
        nextCombo = 0;
        gainedXp += inRevenge ? 0 : 2;
        if (!anyWrong) {
          anyWrong = true;
          firstWrongLabel = q.choices[q.correctIndex] ?? 'Réponse incorrecte';
          firstWrongFr = q.translationFr;
        }
      }
      if (!inRevenge) {
        onQuestionResult?.(q.id, isOk);
        try {
          await reviewQuestion(q, isOk, perQuestionMs, mode, false, sel);
        } catch {
          // Non-blocking
        }
      }
    }

    if (anyWrong) {
      if (!inRevenge) recordMissedStep(currentStep);
      else setRevengeQueue((prev) => [...prev, currentStep]);
      loseHeart(firstWrongLabel, firstWrongFr);
    }

    setCombo(nextCombo);
    if (!inRevenge) setCorrectTotal((c) => c + gainedCorrect);
    setXpEarned((x) => x + gainedXp);
    setSubmitted(true);
  };

  const handleContinue = async () => {
    if (useHearts && !inRevenge && hearts <= 0) {
      setSubmitted(false);
      setOutOfHearts(true);
      return;
    }

    if (stepIdx + 1 < activeList.length) {
      const nextItem = activeList[stepIdx + 1];
      if (inRevenge && nextItem) {
        resetStepAnswer(nextItem);
      }
      setStepIdx((i) => i + 1);
      setSubmitted(false);
      stepStartRef.current = Date.now();
      if (blitzSecondsPerQuestion) {
        setBlitzLeftMs(blitzSecondsPerQuestion * 1000);
      }
      return;
    }

    // Trigger Revenge Round before victory screen when there were mistakes and hearts remain
    if (useHearts && !inRevenge && missedSteps.length > 0 && hearts >= 1) {
      setSubmitted(false);
      setRevengeIntro(true);
      revengeTimerRef.current = window.setTimeout(() => {
        startRevengeRound();
      }, 1400);
      return;
    }

    const totalBaseCount = initialStepCount > 0 ? initialStepCount : steps.length;
    const accuracy =
      totalBaseCount > 0 ? Math.min(100, Math.round((correctTotal / totalBaseCount) * 100)) : 0;
    const { finalXp, boosted } = applyXpBoost(xpEarned, xpBoostUntil);
    const estGain = Math.max(2, Math.round((correctTotal / Math.max(1, totalBaseCount)) * 12));
    setScoreBeforeDisplay(estimatedScoreBefore);
    setScoreAfterDisplay(estimatedScoreBefore);
    setScoreGain(estGain);
    setFinalXpEarned(finalXp);
    setXpBoosted(boosted);
    setInRevenge(false);
    setFinished(true);
    sfx.playLevelComplete();

    const passed = !useHearts || hearts >= 1;
    const isFlawless = useHearts && mistakeLog.length === 0;

    try {
      void confetti({
        particleCount: passed ? 95 : 40,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#58CC02', '#FFC800', '#1CB0F6', '#FF9600'],
        disableForReducedMotion: true,
      });
    } catch {
      // ignore in headless
    }

    try {
      await recordXpAndStreak(finalXp, db, new Date(), totalBaseCount);
      if (nodeId && passed) {
        await saveNodeCompletion(nodeId, Math.max(1, Math.min(MAX_HEARTS, hearts)));
      }
      if (mode === 'path' && passed) {
        await incrementDailyRoutine('path', 1);
        const qRes = await recordQuestProgress('path-module', 1);
        if (qRes.justCompletedQuest || qRes.justCompletedAll) sfx.playQuestComplete();
      } else if (mode === 'hub') {
        await incrementDailyRoutine('fsrs', Math.max(1, totalBaseCount));
      }
      if (blitzSecondsPerQuestion) {
        const qRes = await recordQuestProgress('blitz-part5', 1);
        if (qRes.justCompletedQuest || qRes.justCompletedAll) sfx.playQuestComplete();
      }
      if (isFlawless && (mode === 'path' || mode === 'drill')) {
        const qRes = await recordQuestProgress('flawless-module', 1);
        if (qRes.justCompletedQuest || qRes.justCompletedAll) sfx.playQuestComplete();
      }
      await db.sessions.add({
        mode,
        status: 'completed',
        title,
        questionIds: questions.map((q) => q.id),
        answers,
        correctCount: correctTotal,
        totalCount: totalBaseCount,
        xpEarned: finalXp,
        startedAt: stepStartRef.current,
        completedAt: Date.now(),
      });
    } catch {
      // Ignore persistence errors
    }

    onComplete?.({
      correct: correctTotal,
      total: totalBaseCount,
      xpEarned: finalXp,
      scorePct: accuracy,
      heartsRemaining: hearts,
      passed,
    });
  };

  const openExplain = () => {
    if (currentStep?.kind === 'interactive') {
      const ex = currentStep.exercise;
      setExplainTarget({
        question: {
          id: ex.id,
          part: ex.part,
          theme: ex.theme,
          prompt: ex.exerciseType,
          choices: [ex.explanationFr],
          correctIndex: 0,
          grammarTag: ex.grammarTag,
          explanationFr: ex.explanationFr,
        },
        selectedIndex: -1,
      });
      setExplainOpen(true);
      return;
    }
    const firstWrong =
      currentQuestions.find((q) => answers[q.id] !== q.correctIndex) ?? currentQuestions[0];
    if (!firstWrong) return;
    setExplainTarget({
      question: firstWrong,
      selectedIndex: answers[firstWrong.id] ?? -1,
      documents: currentStep?.kind === 'group' ? currentStep.group.documents : undefined,
    });
    setExplainOpen(true);
  };

  const avgStepSeconds =
    stepDurationsRef.current.length > 0
      ? (
          stepDurationsRef.current.reduce((sum, ms) => sum + ms, 0) /
          stepDurationsRef.current.length /
          1000
        ).toFixed(1)
      : null;

  useEffect(() => {
    if (!blitzSecondsPerQuestion || submitted || finished || loadingGroups || !currentStep) return;
    setBlitzLeftMs(blitzSecondsPerQuestion * 1000);
    const interval = window.setInterval(() => {
      setBlitzLeftMs((prev) => Math.max(0, prev - 100));
    }, 100);
    return () => window.clearInterval(interval);
  }, [blitzSecondsPerQuestion, stepIdx, submitted, finished, loadingGroups, currentStep]);

  useEffect(() => {
    if (!blitzSecondsPerQuestion || blitzLeftMs > 0 || submitted || finished || loadingGroups || !currentStep) {
      return;
    }
    if (canCheck) {
      void handleCheck();
    } else {
      stepDurationsRef.current.push(blitzSecondsPerQuestion * 1000);
      setCombo(0);
      setSubmitted(true);
      sfx.play('wrong');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blitzLeftMs, blitzSecondsPerQuestion, submitted, finished, loadingGroups, currentStep, canCheck]);

  if (loadingGroups) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-3 p-6 bg-white dark:bg-[#131F24]">
        <MiloMascot mood="thinking" size={88} />
        <p className="text-sm font-extrabold text-[#777777] dark:text-slate-300">
          Préparation de la session…
        </p>
      </div>
    );
  }

  if (outOfHearts) {
    return (
      <div
        data-testid="out-of-hearts-screen"
        className="min-h-dvh flex flex-col items-center justify-center px-6 py-10 text-center max-w-md mx-auto space-y-5 bg-white dark:bg-[#131F24]"
      >
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <AppIcon key={i} name="heart-broken" size={30} />
          ))}
        </div>
        <MiloMascot mood="oops" size={118} animateIdle={false} />
        <div className="space-y-1.5">
          <h2 className="text-3xl font-black text-[#3C3C3C] dark:text-white">
            Plus de cœurs !
          </h2>
          <p className="text-sm font-bold text-[#777777] dark:text-slate-300">
            Tu as utilisé tes 3 cœurs sur ce module. Repars tranquillement avec 3 cœurs neufs !
          </p>
        </div>

        {mistakeLog.length > 0 && (
          <div className="w-full rounded-2xl border-2 border-[#FFDFE0] bg-[#FFF5F5] p-3.5 text-left space-y-2 dark:border-[#EA2B2B]/50 dark:bg-[#2A191C]">
            <div className="text-[11px] font-black uppercase tracking-wide text-[#C82323]">
              À retenir ({mistakeLog.length})
            </div>
            <ul className="space-y-1.5">
              {mistakeLog.map((m, i) => (
                <li
                  key={i}
                  className="rounded-xl bg-white/85 px-3 py-2 text-xs font-bold text-[#3C3C3C] dark:bg-black/25 dark:text-slate-100"
                >
                  <div className="font-black text-[#A51D1D] dark:text-[#FF9E9E]">{m.label}</div>
                  {m.translationFr && (
                    <div className="mt-0.5 text-[11px] text-[#777777] dark:text-slate-300">
                      FR · {m.translationFr}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="w-full space-y-2.5 pt-1">
          <ChunkyButton variant="green" fullWidth size="lg" onClick={handleRestartModule}>
            <RotateCcw className="h-4 w-4" />
            Recommencer le module
          </ChunkyButton>
          <ChunkyButton variant="ghost" fullWidth size="md" onClick={onExit}>
            Retour au parcours
          </ChunkyButton>
        </div>
      </div>
    );
  }

  if (revengeIntro) {
    return (
      <div
        data-testid="revenge-intro-screen"
        className="min-h-dvh flex flex-col items-center justify-center px-6 py-10 text-center max-w-md mx-auto space-y-5 bg-white dark:bg-[#131F24]"
      >
        <MiloMascot mood="thinking" size={118} />
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#FFC800] bg-[#FFF8DC] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-[#C76C00]">
            <AppIcon name="flame" size={14} />
            Tour de revanche
          </div>
          <h2 className="text-2xl font-black text-[#3C3C3C] dark:text-white">
            Corrige tes {missedSteps.length} erreur{missedSteps.length > 1 ? 's' : ''} !
          </h2>
          <p className="text-sm font-bold text-[#777777] dark:text-slate-300">
            Aucun cœur ne sera retiré pendant la revanche.
          </p>
        </div>
        <ChunkyButton variant="orange" fullWidth size="lg" onClick={startRevengeRound}>
          C&apos;est parti
        </ChunkyButton>
      </div>
    );
  }

  if (finished) {
    const totalBaseCount = initialStepCount > 0 ? initialStepCount : steps.length;
    const accuracy =
      totalBaseCount > 0 ? Math.min(100, Math.round((correctTotal / totalBaseCount) * 100)) : 0;
    const passed = !useHearts || hearts >= 1;
    const isFlawless = useHearts && mistakeLog.length === 0;
    const estPct = Math.round((scoreAfterDisplay / 990) * 100);
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center px-6 py-10 text-center max-w-md mx-auto space-y-5 bg-white dark:bg-[#131F24]">
        <MiloMascot mood={passed ? 'celebrate' : 'thinking'} size={126} />
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {isFlawless && (
              <span
                data-testid="flawless-badge"
                className="inline-flex items-center gap-1 rounded-full border-2 border-[#E5A800] bg-[#FFC800] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-[#4A3200] shadow-[0_2px_0_#C99200]"
              >
                <AppIcon name="trophy" size={14} />
                Sans faute !
              </span>
            )}
            {xpBoosted && (
              <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#FF9600] bg-[#FFF3D6] px-2.5 py-1 text-[11px] font-black text-[#C76C00]">
                <AppIcon name="bolt" size={13} />
                Boost ×2
              </span>
            )}
          </div>
          <h2 className="text-3xl font-black text-[#3C3C3C] dark:text-white">
            Leçon réussie !
          </h2>
          <p className="text-sm font-bold text-[#777777] dark:text-slate-400">{title}</p>
          {useHearts && (
            <div className="mt-2 inline-flex items-center gap-1 rounded-full border-2 border-[#FFDFE0] bg-[#FFF5F5] px-3 py-1">
              {Array.from({ length: Math.max(MAX_HEARTS, hearts) }).map((_, i) => (
                <AppIcon
                  key={i}
                  name={i < hearts ? 'heart' : 'heart-broken'}
                  size={18}
                />
              ))}
              <span className="ml-1 font-mono text-xs font-black text-[#C82323]">
                {hearts}/{usedShield ? MAX_HEARTS + 1 : MAX_HEARTS}
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3 w-full">
          <div className="duo-card border-[#58CC02] bg-[#E8F9D4] p-3">
            <Trophy className="w-5 h-5 mx-auto text-[#46A302] mb-1" />
            <div className="font-mono text-xl font-black text-[#46A302]">{accuracy}%</div>
            <div className="text-[10px] font-black uppercase text-[#46A302]/80">Précision</div>
          </div>
          <div className="duo-card border-[#1CB0F6] bg-[#DDF4FF] p-3">
            <ArrowRight className="w-5 h-5 mx-auto text-[#1899D6] mb-1" />
            <div className="font-mono text-xl font-black text-[#1899D6]">
              {correctTotal}/{totalBaseCount}
            </div>
            <div className="text-[10px] font-black uppercase text-[#1899D6]/80">Score</div>
          </div>
          <div className="duo-card border-[#FFC800] bg-[#FFF3D6] p-3">
            <AppIcon name="flame" size={20} className="mx-auto mb-1 animate-bounce" />
            <div className="font-mono text-xl font-black text-[#E07B00]">+{displayXp}</div>
            <div className="text-[10px] font-black uppercase text-[#E07B00]/80">XP</div>
          </div>
        </div>

        {/* Live animated TOEIC Score /990 gauge */}
        <div className="duo-card w-full space-y-2 p-3.5 text-left">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black text-[#3C3C3C] dark:text-slate-100">
              Score TOEIC estimé
            </span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-sm font-black text-[#1899D6]">
                {scoreAfterDisplay}/990
              </span>
              {scoreGain > 0 && (
                <span className="rounded-full bg-[#E8F9D4] px-2 py-0.5 font-mono text-[10px] font-black text-[#46A302]">
                  +{scoreGain} pts
                </span>
              )}
            </div>
          </div>
          <ProgressBar value={estPct} color="blue" height="md" label="Score TOEIC estimé" />
        </div>

        {blitzSecondsPerQuestion && avgStepSeconds && (
          <div className="rounded-full border-2 border-[#1CB0F6] bg-[#DDF4FF] px-4 py-1.5 font-mono text-xs font-black text-[#1899D6]">
            Temps moyen : {avgStepSeconds} s / Q
          </div>
        )}

        {onRestartNewSet && (
          <ChunkyButton
            variant="blue"
            fullWidth
            size="md"
            data-testid="blitz-restart-new-set"
            onClick={onRestartNewSet}
          >
            {restartLabel}
          </ChunkyButton>
        )}

        <ChunkyButton variant="green" fullWidth size="lg" onClick={onExit}>
          Continuer
        </ChunkyButton>
      </div>
    );
  }

  if (!currentStep) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center p-6 text-center space-y-4 bg-white dark:bg-[#131F24]">
        <p className="text-sm font-bold text-slate-500">Aucune question disponible pour ce filtre.</p>
        <ChunkyButton variant="blue" onClick={onExit}>
          Retour
        </ChunkyButton>
      </div>
    );
  }

  const singleCorrectLabel =
    currentStep.kind === 'interactive'
      ? interactiveResults[currentStep.key]?.correctAnswerLabel
      : currentStep.kind === 'single'
        ? `${LETTERS[currentStep.question.correctIndex]} — ${currentStep.question.choices[currentStep.question.correctIndex]}`
        : currentStep.kind === 'tf'
          ? currentStep.candidateIdx === currentStep.question.correctIndex
            ? 'Vrai'
            : `Faux (réponse : ${currentStep.question.choices[currentStep.question.correctIndex]})`
          : undefined;

  const explanationText =
    currentStep.kind === 'interactive'
      ? currentStep.exercise.explanationFr
      : currentStep.kind === 'single' || currentStep.kind === 'tf'
        ? currentStep.question.explanationFr
        : undefined;

  let feedbackEnglishSentence: string | undefined;
  let feedbackTranslationFr: string | undefined;
  let feedbackGlossary: Record<string, string> | undefined;

  if (currentStep.kind === 'interactive') {
    const ex = currentStep.exercise;
    feedbackTranslationFr = ex.translationFr;
    switch (ex.exerciseType) {
      case 'tap-what-you-hear':
        feedbackEnglishSentence = ex.sentence;
        feedbackGlossary = ex.glossary;
        break;
      case 'translate-sentence':
        feedbackEnglishSentence =
          ex.direction === 'en-to-fr' ? ex.sourceSentence : ex.targetWords.join(' ');
        feedbackGlossary = ex.glossary;
        break;
      case 'fill-gap-tiles':
        feedbackEnglishSentence = ex.sentenceWithGap.replace(
          /_{3,}/g,
          ex.choices[ex.correctIndex] ?? '',
        );
        feedbackGlossary = ex.glossary;
        break;
      case 'type-missing-word':
        feedbackEnglishSentence = ex.sentenceWithGap.replace(/_{3,}/g, ex.missingWord);
        feedbackGlossary = ex.glossary;
        break;
      case 'synonym-sprint':
        feedbackEnglishSentence = `${ex.targetWord} = ${ex.choices[ex.correctIndex]?.word ?? ''}`;
        break;
      case 'reorder-blocks':
        feedbackEnglishSentence = ex.correctOrder.map((idx) => ex.blocks[idx]).join(' ');
        break;
      case 'spot-the-error': {
        const segs = [...ex.segments];
        segs[ex.errorIndex] = ex.correctedSegment;
        feedbackEnglishSentence = segs.join(' ');
        break;
      }
      case 'complete-conversation':
        feedbackEnglishSentence = `${ex.incomingText} — ${ex.choices[ex.correctIndex] ?? ''}`;
        feedbackGlossary = ex.glossary;
        break;
      case 'quick-true-false':
        feedbackEnglishSentence = ex.statement;
        feedbackTranslationFr = ex.translationFr ?? ex.statementFr;
        break;
      case 'highlight-evidence':
        feedbackEnglishSentence = ex.sentences[ex.correctSentenceIndex];
        feedbackGlossary = ex.glossary;
        break;
      case 'interactive-story':
        feedbackGlossary = ex.glossary;
        break;
      case 'match-pairs':
        break;
      case 'tap-to-speak':
        feedbackEnglishSentence = ex.sentence;
        feedbackGlossary = ex.glossary;
        break;
      case 'visual-match':
        feedbackEnglishSentence = ex.targetWord;
        feedbackGlossary = ex.glossary;
        break;
    }
  } else if (currentStep.kind === 'single') {
    const q = currentStep.question;
    const correctChoice = q.choices[q.correctIndex] ?? '';
    if (q.part === 5 && (q.prompt ?? '').includes('___')) {
      feedbackEnglishSentence = (q.prompt ?? '').replace(/_{3,}/g, correctChoice);
    } else if (q.part === 2) {
      feedbackEnglishSentence = `${q.prompt ?? ''} — ${correctChoice}`;
    } else {
      feedbackEnglishSentence = correctChoice;
    }
    feedbackTranslationFr = q.translationFr ?? q.explanationFr;
  } else if (currentStep.kind === 'tf') {
    const q = currentStep.question;
    const correctChoice = q.choices[q.correctIndex] ?? '';
    feedbackEnglishSentence =
      q.part === 5 && (q.prompt ?? '').includes('___')
        ? (q.prompt ?? '').replace(/_{3,}/g, correctChoice)
        : correctChoice;
    feedbackTranslationFr = q.translationFr ?? q.explanationFr;
  } else if (currentStep.kind === 'group') {
    const firstQ =
      currentStep.questions.find((q) => answers[q.id] !== q.correctIndex) ??
      currentStep.questions[0];
    if (firstQ) {
      feedbackEnglishSentence = firstQ.choices[firstQ.correctIndex];
      feedbackTranslationFr = firstQ.translationFr ?? firstQ.explanationFr;
    }
  }

  return (
    <div className="min-h-dvh flex flex-col bg-white dark:bg-[#131F24]">
      <header className="sticky top-0 z-20 bg-white dark:bg-[#131F24] border-b-2 border-[#E5E5E5] dark:border-[#2B3E47] px-4 py-3 pt-safe">
        <div className="max-w-md mx-auto flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            aria-label="Quitter la session"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[#777777] hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="relative flex-1 pt-0.5">
            {inRevenge && (
              <div className="pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#FFF3D6] px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-[#C76C00]">
                <AppIcon name="flame" size={11} />
                Revanche
              </div>
            )}
            {!inRevenge && combo >= 2 && (
              <motion.div
                key={combo}
                data-testid="combo-badge"
                initial={{ opacity: 0, y: 4, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                className={`pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wide ${
                  combo >= 3
                    ? 'bg-[#FFC800] text-[#4A3200] shadow-[0_2px_0_#D9A000]'
                    : 'bg-[#E8F9D4] text-[#46A302]'
                }`}
              >
                <AppIcon name="flame" size={11} />
                {combo} à la suite
              </motion.div>
            )}
            <ProgressBar
              value={progressPct}
              color={inRevenge ? 'orange' : 'green'}
              onFire={!inRevenge && combo >= 3}
              height="md"
            />
          </div>
          {useHearts && (
            <motion.div
              key={heartShakeKey}
              data-testid="hearts-counter"
              animate={
                heartShakeKey > 0
                  ? { x: [0, -5, 5, -3, 3, 0], scale: [1, 1.15, 1] }
                  : { x: 0, scale: 1 }
              }
              transition={{ duration: 0.42 }}
              className="flex shrink-0 items-center gap-1 rounded-full bg-[#FFF5F5] px-2.5 py-1 dark:bg-[#2E1A1D]"
              aria-label={`${hearts} cœurs restants`}
            >
              {hearts > MAX_HEARTS && <AppIcon name="shield" size={16} />}
              {showBrokenHeart ? (
                <svg
                  data-testid="heart-shatter-anim"
                  viewBox="0 0 32 32"
                  width={22}
                  height={22}
                  className="overflow-visible shrink-0"
                  aria-hidden="true"
                >
                  {/* Left shattered half */}
                  <motion.path
                    d="M16 26.5C16 26.5 4 19 4 11.2C4 7.5 7 5 10.2 5C12.5 5 14.5 6.3 15.6 8.2L14 13L17.2 17L14.5 22L16 26.5Z"
                    fill="#FF4B4B"
                    stroke="#EA2B2B"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                    initial={{ x: 0, rotate: 0, opacity: 1 }}
                    animate={
                      prefersReducedMotion
                        ? { x: -2, opacity: 0.7 }
                        : { x: -4.5, rotate: -14, y: 2, opacity: [1, 1, 0.55] }
                    }
                    transition={{ duration: 0.65, ease: 'easeOut' }}
                    style={{ originX: '14px', originY: '20px' }}
                  />
                  {/* Right shattered half */}
                  <motion.path
                    d="M16 26.5L14.5 22L17.2 17L14 13L15.6 8.2C16.8 6.3 18.8 5 21.8 5C25 5 28 7.5 28 11.2C28 19 16 26.5 16 26.5Z"
                    fill="#FF4B4B"
                    stroke="#EA2B2B"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                    initial={{ x: 0, rotate: 0, opacity: 1 }}
                    animate={
                      prefersReducedMotion
                        ? { x: 2, opacity: 0.7 }
                        : { x: 4.5, rotate: 14, y: 2, opacity: [1, 1, 0.55] }
                    }
                    transition={{ duration: 0.65, ease: 'easeOut' }}
                    style={{ originX: '18px', originY: '20px' }}
                  />
                  {/* Tiny burst shards */}
                  {!prefersReducedMotion && (
                    <>
                      <motion.circle
                        cx="16"
                        cy="8"
                        r="1.8"
                        fill="#FF7A7A"
                        initial={{ opacity: 1, y: 0, scale: 1 }}
                        animate={{ opacity: 0, y: -7, x: -3, scale: 0.4 }}
                        transition={{ duration: 0.55 }}
                      />
                      <motion.circle
                        cx="17"
                        cy="12"
                        r="1.6"
                        fill="#FFC800"
                        initial={{ opacity: 1, y: 0, scale: 1 }}
                        animate={{ opacity: 0, y: -5, x: 7, scale: 0.3 }}
                        transition={{ duration: 0.5 }}
                      />
                      <motion.circle
                        cx="15"
                        cy="22"
                        r="1.5"
                        fill="#FF4B4B"
                        initial={{ opacity: 1, y: 0, scale: 1 }}
                        animate={{ opacity: 0, y: 6, x: -6, scale: 0.3 }}
                        transition={{ duration: 0.6 }}
                      />
                    </>
                  )}
                </svg>
              ) : (
                <AppIcon name={hearts === 0 ? 'heart-broken' : 'heart'} size={22} />
              )}
              <span className="font-mono text-sm font-black text-[#EA2B2B] dark:text-[#FF7A7A]">
                {hearts}
              </span>
            </motion.div>
          )}
        </div>
        {blitzSecondsPerQuestion && (
          <div className="max-w-md mx-auto mt-2 flex items-center gap-2">
            <div className="flex-1 h-2 rounded-full bg-[#E5E5E5] dark:bg-slate-700 overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-100 ease-linear ${
                  blitzLeftMs <= 4000
                    ? 'bg-[#FF4B4B]'
                    : blitzLeftMs <= 7000
                      ? 'bg-[#FF9600]'
                      : 'bg-[#58CC02]'
                }`}
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, (blitzLeftMs / (blitzSecondsPerQuestion * 1000)) * 100),
                  )}%`,
                }}
              />
            </div>
            <span
              className={`font-mono text-xs font-black w-10 text-right ${
                blitzLeftMs <= 4000
                  ? 'text-[#FF4B4B]'
                  : blitzLeftMs <= 7000
                    ? 'text-[#E07B00]'
                    : 'text-[#46A302]'
              }`}
            >
              {(blitzLeftMs / 1000).toFixed(0)}s
            </span>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-md w-full mx-auto px-4 pt-4 pb-36">
        {currentStep.kind === 'interactive' && (
          <ExerciseRenderer
            exercise={currentStep.exercise}
            value={interactiveValues[currentStep.key] ?? null}
            onChange={(val) =>
              setInteractiveValues((prev) => ({ ...prev, [currentStep.key]: val }))
            }
            onAutoComplete={(isOk) => applyInteractiveResult(currentStep.key, isOk)}
            onSkipWithoutPenalty={handleSkipSpeaking}
            revealed={submitted}
            disabled={submitted}
          />
        )}

        {currentStep.kind === 'single' && currentStep.question.part === 1 && (
          <Part1View
            question={currentStep.question}
            selectedIndex={answers[currentStep.question.id] ?? null}
            onSelect={(idx) => handleSelect(currentStep.question.id, idx)}
            revealed={submitted}
            disabled={submitted}
          />
        )}

        {currentStep.kind === 'single' && currentStep.question.part === 2 && (
          <Part2View
            question={currentStep.question}
            selectedIndex={answers[currentStep.question.id] ?? null}
            onSelect={(idx) => handleSelect(currentStep.question.id, idx)}
            revealed={submitted}
            disabled={submitted}
          />
        )}

        {currentStep.kind === 'single' &&
          currentStep.question.part === 5 &&
          (currentStep.mechanic === 'wordbank' ? (
            <WordBankQuestionView
              question={currentStep.question}
              selectedIndex={answers[currentStep.question.id] ?? null}
              onSelect={(idx) => handleSelect(currentStep.question.id, idx)}
              revealed={submitted}
              disabled={submitted}
            />
          ) : (
            <Part5View
              question={currentStep.question}
              selectedIndex={answers[currentStep.question.id] ?? null}
              onSelect={(idx) => handleSelect(currentStep.question.id, idx)}
              revealed={submitted}
              disabled={submitted}
            />
          ))}

        {currentStep.kind === 'tf' && (
          <QuickTrueFalseView
            question={currentStep.question}
            candidateChoiceIdx={currentStep.candidateIdx}
            selectedBool={tfAnswers[currentStep.key] ?? null}
            onSelect={(val) => setTfAnswers((prev) => ({ ...prev, [currentStep.key]: val }))}
            revealed={submitted}
            disabled={submitted}
          />
        )}

        {currentStep.kind === 'group' &&
          (currentStep.group.part === 3 || currentStep.group.part === 4) && (
            <ListeningGroupView
              part={currentStep.group.part}
              groupId={currentStep.group.groupId}
              audio={currentStep.group.audio}
              visualId={currentStep.group.visualId}
              preReadSeconds={preReadOverrideSeconds ?? currentStep.group.preReadSeconds ?? 15}
              preReadHighlightMode={preReadHighlightMode}
              questions={currentStep.questions}
              answers={answers}
              onSelectAnswer={handleSelect}
              revealed={submitted}
              disabled={submitted}
            />
          )}

        {currentStep.kind === 'group' && currentStep.group.part === 6 && (
          <Part6View
            groupId={currentStep.group.groupId}
            documents={currentStep.group.documents}
            questions={currentStep.questions}
            answers={answers}
            onSelectAnswer={handleSelect}
            revealed={submitted}
            disabled={submitted}
          />
        )}

        {currentStep.kind === 'group' && currentStep.group.part === 7 && (
          <Part7View
            groupId={currentStep.group.groupId}
            documents={currentStep.group.documents}
            questions={currentStep.questions}
            answers={answers}
            onSelectAnswer={handleSelect}
            revealed={submitted}
            disabled={submitted}
          />
        )}
      </main>

      {!submitted && !isAutoCompleteStep && (
        <div className="fixed bottom-0 left-0 right-0 z-20 border-t-2 border-[#E5E5E5] bg-white pb-safe dark:border-[#2B3E47] dark:bg-[#131F24]">
          <div className="mx-auto w-full max-w-[430px] px-4 py-3">
            <ChunkyButton
              variant={canCheck ? 'green' : 'ghost'}
              fullWidth
              size="md"
              disabled={!canCheck}
              onClick={() => void handleCheck()}
            >
              Vérifier
            </ChunkyButton>
          </div>
        </div>
      )}

      <FeedbackBanner
        visible={submitted}
        isCorrect={stepIsAllCorrect}
        comboCount={combo}
        correctAnswerLabel={!stepIsAllCorrect ? singleCorrectLabel : undefined}
        englishSentence={feedbackEnglishSentence}
        translationFr={feedbackTranslationFr}
        glossary={feedbackGlossary}
        explanationShort={explanationText}
        onExplain={openExplain}
        onContinue={() => void handleContinue()}
        continueLabel={stepIdx + 1 < activeList.length ? 'Continuer' : 'Terminer'}
      />

      <ExplainSheet
        open={explainOpen}
        question={explainTarget?.question ?? null}
        selectedIndex={explainTarget?.selectedIndex ?? -1}
        documents={explainTarget?.documents}
        onClose={() => setExplainOpen(false)}
      />
    </div>
  );
};
