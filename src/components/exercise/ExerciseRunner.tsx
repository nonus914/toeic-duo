import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { X, Trophy, ArrowRight, Flame, Zap } from 'lucide-react';
import type {
  PolymorphicExercise,
  SessionMode,
  ToeicPassageGroup,
  ToeicQuestion,
} from '../../types/toeic';
import { getGroupForQuestion, loadInteractiveExercises } from '../../services/contentLoader';
import { buildMixedLessonSteps, type MixedLessonStep } from '../../engine/lessonMixer';
import { reviewQuestion } from '../../engine/fsrs';
import { PASS_THRESHOLD_PCT } from '../../engine/pathLock';
import { db, incrementDailyRoutine, recordXpAndStreak, saveNodeCompletion } from '../../db/database';
import { sfx } from '../../engine/sfx';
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
  blitzSecondsPerQuestion?: number;
  preReadOverrideSeconds?: number;
  preReadHighlightMode?: boolean;
  onComplete?: (summary: { correct: number; total: number; xpEarned: number; scorePct: number }) => void;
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
  blitzSecondsPerQuestion,
  preReadOverrideSeconds,
  preReadHighlightMode = false,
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
  const [displayXp, setDisplayXp] = useState(0);
  const [finished, setFinished] = useState(false);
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

        if (!blitzSecondsPerQuestion && (mode === 'path' || mode === 'drill') && questions.length >= 4) {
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
      setSteps(nextSteps);
      setStepIdx(0);
      setAnswers({});
      setInteractiveValues({});
      setInteractiveResults({});
      setTfAnswers({});
      setSubmitted(false);
      setCombo(0);
      setCorrectTotal(0);
      setXpEarned(0);
      setDisplayXp(0);
      setFinished(false);
      stepStartRef.current = Date.now();
      stepDurationsRef.current = [];
      setBlitzLeftMs(blitzSecondsPerQuestion ? blitzSecondsPerQuestion * 1000 : 0);
      setLoadingGroups(false);
    };
    void build();
    return () => {
      active = false;
    };
  }, [questions, preloadedSteps, mode, nodeId, blitzSecondsPerQuestion]);

  useEffect(() => {
    if (!finished) return;
    let current = 0;
    const step = Math.max(1, Math.ceil(xpEarned / 22));
    const interval = window.setInterval(() => {
      current += step;
      if (current >= xpEarned) {
        setDisplayXp(xpEarned);
        window.clearInterval(interval);
      } else {
        setDisplayXp(current);
      }
    }, 30);
    return () => window.clearInterval(interval);
  }, [finished, xpEarned]);

  const currentStep = steps[stepIdx];
  const progressPct =
    steps.length > 0 ? Math.round(((stepIdx + (finished ? 1 : 0)) / steps.length) * 100) : 0;

  const isAutoCompleteStep =
    currentStep?.kind === 'interactive' &&
    (currentStep.exercise.exerciseType === 'interactive-story' ||
      currentStep.exercise.exerciseType === 'match-pairs');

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

  const applyInteractiveResult = (
    stepKey: string,
    isOk: boolean,
    correctAnswerLabel?: string,
  ) => {
    const nextCombo = isOk ? combo + 1 : 0;
    const gainedXp = isOk ? (nextCombo >= 3 ? 15 : 10) : 2;
    setCombo(nextCombo);
    if (isOk) setCorrectTotal((c) => c + 1);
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
      applyInteractiveResult(currentStep.key, result.isCorrect, result.correctAnswerLabel);
      return;
    }

    if (currentStep.kind === 'tf') {
      const truth = currentStep.candidateIdx === currentStep.question.correctIndex;
      const isOk = tfAnswers[currentStep.key] === truth;
      const nextCombo = isOk ? combo + 1 : 0;
      const gainedXp = isOk ? (nextCombo >= 3 ? 15 : 10) : 2;
      setCombo(nextCombo);
      if (isOk) setCorrectTotal((c) => c + 1);
      setXpEarned((x) => x + gainedXp);
      setSubmitted(true);
      return;
    }

    const perQuestionMs = Math.round(elapsedMs / currentQuestions.length);
    let gainedCorrect = 0;
    let gainedXp = 0;
    let nextCombo = combo;

    for (const q of currentQuestions) {
      const sel = answers[q.id];
      const isOk = sel === q.correctIndex;
      if (isOk) {
        gainedCorrect += 1;
        nextCombo += 1;
        gainedXp += nextCombo >= 3 ? 15 : 10;
      } else {
        nextCombo = 0;
        gainedXp += 2;
      }
      try {
        await reviewQuestion(q, isOk, perQuestionMs, mode, false, sel);
      } catch {
        // Non-blocking
      }
    }

    setCombo(nextCombo);
    setCorrectTotal((c) => c + gainedCorrect);
    setXpEarned((x) => x + gainedXp);
    setSubmitted(true);
  };

  const handleContinue = async () => {
    if (stepIdx + 1 < steps.length) {
      setStepIdx((i) => i + 1);
      setSubmitted(false);
      stepStartRef.current = Date.now();
      if (blitzSecondsPerQuestion) {
        setBlitzLeftMs(blitzSecondsPerQuestion * 1000);
      }
      return;
    }

    setFinished(true);
    sfx.play('celebrate');
    const scorePct =
      steps.length > 0 ? Math.min(100, Math.round((correctTotal / steps.length) * 100)) : 0;

    try {
      void confetti({
        particleCount: scorePct >= PASS_THRESHOLD_PCT ? 95 : 40,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#58CC02', '#FFC800', '#1CB0F6', '#FF9600'],
        disableForReducedMotion: true,
      });
    } catch {
      // ignore in headless
    }

    try {
      await recordXpAndStreak(xpEarned);
      if (nodeId) {
        await saveNodeCompletion(nodeId, scorePct);
      }
      if (mode === 'path') {
        await incrementDailyRoutine('path', 1);
      } else if (mode === 'hub') {
        await incrementDailyRoutine('fsrs', Math.max(1, steps.length));
      }
      await db.sessions.add({
        mode,
        status: 'completed',
        title,
        questionIds: questions.map((q) => q.id),
        answers,
        correctCount: correctTotal,
        totalCount: steps.length,
        xpEarned,
        startedAt: stepStartRef.current,
        completedAt: Date.now(),
      });
    } catch {
      // Ignore persistence errors
    }

    onComplete?.({
      correct: correctTotal,
      total: steps.length,
      xpEarned,
      scorePct,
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

  if (finished) {
    const accuracy =
      steps.length > 0 ? Math.min(100, Math.round((correctTotal / steps.length) * 100)) : 0;
    const passed = accuracy >= PASS_THRESHOLD_PCT;
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center px-6 py-10 text-center max-w-md mx-auto space-y-6 bg-white dark:bg-[#131F24]">
        <MiloMascot mood={passed ? 'celebrate' : 'thinking'} size={130} />
        <div className="space-y-1">
          <h2 className="text-3xl font-black text-[#3C3C3C] dark:text-white">
            {passed ? 'Leçon réussie !' : 'Presque !'}
          </h2>
          <p className="text-sm font-bold text-[#777777] dark:text-slate-400">{title}</p>
          {nodeId && !passed && (
            <p className="mt-2 rounded-2xl border-2 border-[#FFC800] bg-[#FFF8DC] px-3 py-2 text-xs font-extrabold text-[#8A5A00]">
              Atteins {PASS_THRESHOLD_PCT} % pour débloquer la leçon suivante.
            </p>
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
              {correctTotal}/{steps.length}
            </div>
            <div className="text-[10px] font-black uppercase text-[#1899D6]/80">Score</div>
          </div>
          <div className="duo-card border-[#FFC800] bg-[#FFF3D6] p-3">
            <img
              src="/assets/icons/streak-flame.svg"
              alt=""
              className="w-5 h-5 mx-auto mb-1 animate-bounce"
            />
            <div className="font-mono text-xl font-black text-[#E07B00]">+{displayXp}</div>
            <div className="text-[10px] font-black uppercase text-[#E07B00]/80">XP</div>
          </div>
        </div>

        {blitzSecondsPerQuestion && avgStepSeconds && (
          <div className="rounded-full border-2 border-[#1CB0F6] bg-[#DDF4FF] px-4 py-1.5 font-mono text-xs font-black text-[#1899D6]">
            Temps moyen : {avgStepSeconds} s / Q
          </div>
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
          <div className="flex-1">
            <ProgressBar value={progressPct} color="green" height="md" />
          </div>
          {combo >= 2 && (
            <motion.div
              key={combo}
              initial={{ scale: 0.75 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 450, damping: 20 }}
              className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF3D6] border-2 border-[#FFC800] text-[#C76C00] font-black text-[11px] whitespace-nowrap"
            >
              {combo >= 3 && <MiloMascot mood="celebrate" size={24} />}
              {combo >= 5 ? (
                <Zap className="w-3.5 h-3.5 fill-[#FF9600]" />
              ) : (
                <Flame className="w-3.5 h-3.5 fill-[#FF9600]" />
              )}
              {combo}×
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
        <div className="fixed bottom-0 left-0 right-0 z-20 bg-white dark:bg-[#131F24] border-t-2 border-[#E5E5E5] dark:border-[#2B3E47] px-4 py-3 pb-safe">
          <div className="max-w-md mx-auto">
            <ChunkyButton
              variant={canCheck ? 'green' : 'ghost'}
              fullWidth
              size="lg"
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
        explanationShort={explanationText}
        onExplain={openExplain}
        onContinue={() => void handleContinue()}
        continueLabel={stepIdx + 1 < steps.length ? 'Continuer' : 'Terminer'}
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
