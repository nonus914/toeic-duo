import React, { useEffect, useMemo, useState } from 'react';
import {
  Flag,
  Grid,
  Headphones,
  BookOpen,
  Play,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import type {
  ToeicPart,
  ToeicPassageGroup,
  ToeicQuestion,
} from '../types/toeic';
import {
  loadExamByNumber,
  type ListeningExamPayload,
  type ReadingExamPayload,
} from '../services/contentLoader';
import {
  READING_TOTAL_SECONDS,
  computeToeicScore,
  type ToeicScoreBreakdown,
} from '../engine/scoring';
import { db } from '../db/database';
import { seedMissedQuestionsForReview } from '../engine/fsrs';
import { sharedAudioEngine } from '../engine/audioEngine';
import { ReadingMilestonesBar } from '../components/exam/ReadingMilestonesBar';
import { ExamReport, type PartResultRow } from '../components/exam/ExamReport';
import { Part1View } from '../components/exercise/parts/Part1View';
import { Part2View } from '../components/exercise/parts/Part2View';
import { ListeningGroupView } from '../components/exercise/parts/ListeningGroupView';
import { Part5View } from '../components/exercise/parts/Part5View';
import { Part6View } from '../components/exercise/parts/Part6View';
import { Part7View } from '../components/exercise/parts/Part7View';

type ExamPhase = 'intro' | 'listening' | 'transition' | 'reading' | 'report';

type ExamItem =
  | { kind: 'single'; key: string; part: ToeicPart; question: ToeicQuestion }
  | { kind: 'group'; key: string; part: ToeicPart; group: ToeicPassageGroup };

export interface ExamPageProps {
  onFocusModeChange?: (active: boolean) => void;
  onExitExam?: () => void;
}

export const ExamPage: React.FC<ExamPageProps> = ({ onFocusModeChange, onExitExam }) => {
  const [examNumber, setExamNumber] = useState<1 | 2 | 3>(1);
  const [phase, setPhase] = useState<ExamPhase>('intro');
  const [listening, setListening] = useState<ListeningExamPayload | null>(null);
  const [reading, setReading] = useState<ReadingExamPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [sessionId, setSessionId] = useState<number | null>(null);
  const [itemIdx, setItemIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [readingElapsed, setReadingElapsed] = useState(0);
  const [showGrid, setShowGrid] = useState(false);

  const [finalScore, setFinalScore] = useState<ToeicScoreBreakdown | null>(null);
  const [partResults, setPartResults] = useState<PartResultRow[]>([]);
  const [missedAdded, setMissedAdded] = useState(0);

  // Load selected exam JSON payload (1, 2 or 3 — 600 questions total)
  useEffect(() => {
    let active = true;
    setLoading(true);
    loadExamByNumber(examNumber)
      .then((bundle) => {
        if (!active) return;
        setListening(bundle.listening);
        setReading(bundle.reading);
        setLoadError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Erreur de chargement.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [examNumber]);

  // Notify App.tsx when entering/leaving strict Focus Mode
  useEffect(() => {
    const active = phase === 'listening' || phase === 'transition' || phase === 'reading';
    onFocusModeChange?.(active);
    return () => {
      onFocusModeChange?.(false);
    };
  }, [phase, onFocusModeChange]);

  const listeningItems = useMemo<ExamItem[]>(() => {
    if (!listening) return [];
    return [
      ...listening.part1.map((q) => ({ kind: 'single' as const, key: q.id, part: 1 as ToeicPart, question: q })),
      ...listening.part2.map((q) => ({ kind: 'single' as const, key: q.id, part: 2 as ToeicPart, question: q })),
      ...listening.part3.map((g) => ({ kind: 'group' as const, key: g.groupId, part: 3 as ToeicPart, group: g })),
      ...listening.part4.map((g) => ({ kind: 'group' as const, key: g.groupId, part: 4 as ToeicPart, group: g })),
    ];
  }, [listening]);

  const readingItems = useMemo<ExamItem[]>(() => {
    if (!reading) return [];
    return [
      ...reading.part5.map((q) => ({ kind: 'single' as const, key: q.id, part: 5 as ToeicPart, question: q })),
      ...reading.part6.map((g) => ({ kind: 'group' as const, key: g.groupId, part: 6 as ToeicPart, group: g })),
      ...reading.part7.map((g) => ({ kind: 'group' as const, key: g.groupId, part: 7 as ToeicPart, group: g })),
    ];
  }, [reading]);

  const allListeningQuestions = useMemo<ToeicQuestion[]>(() => {
    if (!listening) return [];
    return [
      ...listening.part1,
      ...listening.part2,
      ...listening.part3.flatMap((g) => g.questions),
      ...listening.part4.flatMap((g) => g.questions),
    ];
  }, [listening]);

  const allReadingQuestions = useMemo<ToeicQuestion[]>(() => {
    if (!reading) return [];
    return [
      ...reading.part5,
      ...reading.part6.flatMap((g) => g.questions),
      ...reading.part7.flatMap((g) => g.questions),
    ];
  }, [reading]);

  const allQuestions = useMemo(
    () => [...allListeningQuestions, ...allReadingQuestions],
    [allListeningQuestions, allReadingQuestions],
  );

  // Reading 75-minute countdown timer
  useEffect(() => {
    if (phase !== 'reading') return;
    const id = window.setInterval(() => {
      setReadingElapsed((prev) => {
        if (prev + 1 >= READING_TOTAL_SECONDS) {
          void finishExam();
          return READING_TOTAL_SECONDS;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Incremental persistence to Dexie sessions table
  useEffect(() => {
    if (!sessionId || (phase !== 'listening' && phase !== 'reading')) return;
    const correctSoFar = allQuestions.reduce(
      (sum, q) => sum + (answers[q.id] === q.correctIndex ? 1 : 0),
      0,
    );
    void db.sessions.update(sessionId, {
      answers,
      correctCount: correctSoFar,
    });
  }, [answers, sessionId, phase, allQuestions]);

  const startExam = async () => {
    sharedAudioEngine.unlock();
    setAnswers({});
    setFlaggedIds({});
    setItemIdx(0);
    setReadingElapsed(0);
    setFinalScore(null);
    setShowGrid(false);

    try {
      const id = await db.sessions.add({
        mode: 'exam',
        status: 'in_progress',
        title: 'Examen Blanc TOEIC #1 (200 Q)',
        questionIds: allQuestions.map((q) => q.id),
        answers: {},
        correctCount: 0,
        totalCount: allQuestions.length,
        xpEarned: 0,
        startedAt: Date.now(),
      });
      setSessionId(Number(id));
    } catch {
      setSessionId(null);
    }

    setPhase('listening');
  };

  const finishExam = async () => {
    sharedAudioEngine.stop();
    const lRaw = allListeningQuestions.reduce(
      (s, q) => s + (answers[q.id] === q.correctIndex ? 1 : 0),
      0,
    );
    const rRaw = allReadingQuestions.reduce(
      (s, q) => s + (answers[q.id] === q.correctIndex ? 1 : 0),
      0,
    );
    const breakdown = computeToeicScore(lRaw, rRaw);

    const byPart: PartResultRow[] = ([1, 2, 3, 4, 5, 6, 7] as ToeicPart[]).map((p) => {
      const pqs = allQuestions.filter((q) => q.part === p);
      return {
        part: p,
        correct: pqs.filter((q) => answers[q.id] === q.correctIndex).length,
        total: pqs.length,
      };
    });

    const missedQuestions = allQuestions.filter((q) => answers[q.id] !== q.correctIndex);
    let injected = 0;
    try {
      injected = await seedMissedQuestionsForReview(missedQuestions);
    } catch {
      injected = 0;
    }

    if (sessionId) {
      try {
        await db.sessions.update(sessionId, {
          status: 'completed',
          answers,
          correctCount: lRaw + rRaw,
          listeningScore: breakdown.listeningScaled,
          readingScore: breakdown.readingScaled,
          totalScore: breakdown.totalScaled,
          cefrLevel: breakdown.totalCefr === 'C1+' ? 'C1' : breakdown.totalCefr,
          completedAt: Date.now(),
        });
      } catch {
        // Ignore persistence errors
      }
    }

    setFinalScore(breakdown);
    setPartResults(byPart);
    setMissedAdded(injected);
    setPhase('report');
  };

  const handleSelect = (questionId: string, choiceIndex: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: choiceIndex }));
  };

  const toggleFlag = (key: string) => {
    setFlaggedIds((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeItems = phase === 'listening' ? listeningItems : readingItems;
  const activeItem = activeItems[itemIdx];

  if (loading) {
    return (
      <div className="p-8 text-center text-sm font-bold text-slate-500">
        Chargement de l’examen blanc…
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="p-8 text-center text-sm font-bold text-rose-600">{loadError}</div>
    );
  }

  if (phase === 'report' && finalScore) {
    return (
      <div className="min-h-dvh bg-[#F7F9FB] pb-safe dark:bg-[#0E171D]">
        <ExamReport
          score={finalScore}
          partResults={partResults}
          missedAddedToFsrs={missedAdded}
          onRetry={() => void startExam()}
          onExit={() => {
            setPhase('intro');
            onExitExam?.();
          }}
        />
      </div>
    );
  }

  if (phase === 'intro') {
    return (
      <div className="mx-auto max-w-[430px] space-y-5 bg-[#F7F9FB] px-4 py-6 pb-28 dark:bg-[#0E171D]">
        <header className="mt-1">
          <h1 className="text-2xl font-black tracking-tight text-[#1E293B] dark:text-[#F4F8FB]">
            Examen Blanc
          </h1>
          <p className="text-xs font-bold text-[#64748B] dark:text-[#94A8B8]">
            Conditions officielles · 200 questions · 2h00
          </p>
        </header>

        {/* Hero Duolingo card with strong emblem & /990 gauge */}
        <div className="duo-card flex flex-col items-center gap-4 p-6 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl border-b-[5px] border-[#E07B00] bg-[#FFC800]">
            <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
              <rect x="24" y="6" width="16" height="6" rx="3" fill="#B86B00" />
              <circle cx="32" cy="36" r="21" fill="#FFFFFF" stroke="#E07B00" strokeWidth="4" />
              <path d="M32 36V23M32 36l9 6" stroke="#FF4B4B" strokeWidth="5" strokeLinecap="round" />
              <circle cx="32" cy="36" r="3.5" fill="#E07B00" />
            </svg>
          </div>

          <div className="space-y-1">
            <h2 className="text-xl font-black text-[#1E293B] dark:text-[#F4F8FB]">
              Prêt pour le grand test ?
            </h2>
            <p className="text-sm font-bold text-[#64748B] dark:text-[#94A8B8]">
              Mode Focus : écoute unique, chrono 75 min et score estimé sur 990.
            </p>
          </div>

          {/* Estimation gauge /990 */}
          <div className="w-full space-y-2 rounded-2xl border border-slate-200 bg-slate-100 p-3.5 dark:border-white/[0.08] dark:bg-[#0E171D]">
            <div className="flex items-center justify-between text-xs font-black">
              <span className="text-[#64748B] dark:text-[#94A8B8]">Objectif sur 990</span>
              <span className="font-mono text-[#58CC02]">B2 785 · C1 945</span>
            </div>
            <div className="h-4 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#1F303B]">
              <div
                className="relative h-full rounded-full bg-[#58CC02]"
                style={{ width: '79%' }}
              >
                <span className="absolute left-2 right-2 top-[3px] h-[4px] rounded-full bg-[#7CE030]" />
              </div>
            </div>
          </div>

          {/* Exam selector: 3 complete mock exams (600 questions) */}
          <div
            data-testid="exam-selector"
            className="grid w-full grid-cols-3 gap-1.5 rounded-2xl border border-slate-200 bg-slate-100 p-1 dark:border-white/[0.08] dark:bg-[#0E171D]"
          >
            {([1, 2, 3] as const).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setExamNumber(num)}
                className={`min-h-[42px] rounded-xl text-xs font-black transition-all ${
                  examNumber === num
                    ? 'border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-white/10 dark:bg-[#1F303B] dark:text-white'
                    : 'border border-transparent text-slate-500 dark:text-[#94A8B8]'
                }`}
              >
                Exam {num}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void startExam()}
            className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#58CC02] text-base font-black uppercase tracking-wider text-white shadow-[0_5px_0_#46A302] transition-transform active:translate-y-[4px] active:shadow-[0_1px_0_#46A302]"
          >
            <Play className="h-5 w-5 fill-white" />
            Démarrer l’examen {examNumber}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="duo-card space-y-1.5 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
              <Headphones className="h-5 w-5" />
            </div>
            <div className="text-sm font-black text-[#1E293B] dark:text-[#F4F8FB]">Listening</div>
            <div className="text-xs font-bold text-[#64748B] dark:text-[#94A8B8]">
              100 Q · 45 min
            </div>
          </div>

          <div className="duo-card space-y-1.5 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="text-sm font-black text-[#1E293B] dark:text-[#F4F8FB]">Reading</div>
            <div className="text-xs font-bold text-[#64748B] dark:text-[#94A8B8]">
              100 Q · 75 min
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'transition') {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-[#F7F9FB] dark:bg-[#0E171D] px-6 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center">
          <BookOpen className="w-8 h-8 text-slate-800 dark:text-slate-100" />
        </div>
        <div className="space-y-1 max-w-sm">
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Section Listening terminée
          </h2>
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
            Vous allez maintenant passer à la section Reading (100 questions, 75 minutes avec jalons 10 / 10 / 55 min).
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setItemIdx(0);
            setPhase('reading');
          }}
          className="min-h-[52px] px-8 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-extrabold text-sm"
        >
          Commencer Reading (75 min)
        </button>
      </div>
    );
  }

  const isListening = phase === 'listening';

  return (
    <div className="min-h-dvh flex flex-col bg-[#F7F9FB] dark:bg-[#0E171D]">
      {/* Sober Focus Mode Header */}
      <header className="sticky top-0 z-20 bg-white dark:bg-[#16232B] border-b border-slate-200 dark:border-white/[0.08] px-4 py-3 pt-safe">
        <div className="max-w-lg mx-auto space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                {isListening ? 'Listening' : 'Reading'} • P{activeItem?.part}
              </span>
              <span className="font-mono text-xs font-bold text-slate-500">
                {itemIdx + 1}/{activeItems.length}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {!isListening && activeItem && (
                <>
                  <button
                    type="button"
                    onClick={() => toggleFlag(activeItem.key)}
                    aria-label="Marquer cette question"
                    className={`min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center border ${
                      flaggedIds[activeItem.key]
                        ? 'bg-amber-100 border-amber-400 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    <Flag className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGrid(true)}
                    aria-label="Grille de questions"
                    className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  >
                    <Grid className="w-4 h-4" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => void finishExam()}
                className="min-h-[36px] px-3 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-extrabold"
              >
                Terminer
              </button>
            </div>
          </div>

          {!isListening && <ReadingMilestonesBar elapsedSeconds={readingElapsed} />}
        </div>
      </header>

      {/* Main exam question area */}
      <main className="flex-1 max-w-lg w-full mx-auto px-4 pt-4 pb-28">
        {activeItem?.kind === 'single' && activeItem.question.part === 1 && (
          <Part1View
            question={activeItem.question}
            selectedIndex={answers[activeItem.question.id] ?? null}
            onSelect={(idx) => handleSelect(activeItem.question.id, idx)}
            revealed={false}
            examMode
          />
        )}
        {activeItem?.kind === 'single' && activeItem.question.part === 2 && (
          <Part2View
            question={activeItem.question}
            selectedIndex={answers[activeItem.question.id] ?? null}
            onSelect={(idx) => handleSelect(activeItem.question.id, idx)}
            revealed={false}
            examMode
          />
        )}
        {activeItem?.kind === 'group' &&
          (activeItem.group.part === 3 || activeItem.group.part === 4) && (
            <ListeningGroupView
              part={activeItem.group.part}
              groupId={activeItem.group.groupId}
              audio={activeItem.group.audio}
              visualId={activeItem.group.visualId}
              preReadSeconds={activeItem.group.preReadSeconds ?? 15}
              questions={activeItem.group.questions}
              answers={answers}
              onSelectAnswer={handleSelect}
              revealed={false}
              examMode
            />
          )}
        {activeItem?.kind === 'single' && activeItem.question.part === 5 && (
          <Part5View
            question={activeItem.question}
            selectedIndex={answers[activeItem.question.id] ?? null}
            onSelect={(idx) => {
              if (idx !== null) handleSelect(activeItem.question.id, idx);
            }}
            revealed={false}
            examMode
          />
        )}
        {activeItem?.kind === 'group' && activeItem.group.part === 6 && (
          <Part6View
            groupId={activeItem.group.groupId}
            documents={activeItem.group.documents}
            questions={activeItem.group.questions}
            answers={answers}
            onSelectAnswer={handleSelect}
            revealed={false}
            examMode
          />
        )}
        {activeItem?.kind === 'group' && activeItem.group.part === 7 && (
          <Part7View
            groupId={activeItem.group.groupId}
            documents={activeItem.group.documents}
            questions={activeItem.group.questions}
            answers={answers}
            onSelectAnswer={handleSelect}
            revealed={false}
            examMode
          />
        )}
      </main>

      {/* Bottom navigation bar (Listening has NO back button per ETS rules) */}
      <footer className="fixed bottom-0 left-0 right-0 z-20 bg-white dark:bg-[#16232B] border-t border-slate-200 dark:border-white/[0.08] px-4 py-3 pb-safe">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          {!isListening && (
            <button
              type="button"
              disabled={itemIdx === 0}
              onClick={() => setItemIdx((i) => Math.max(0, i - 1))}
              className="min-h-[48px] px-4 rounded-xl border-2 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-sm flex items-center gap-1 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
              Préc.
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (itemIdx + 1 < activeItems.length) {
                setItemIdx((i) => i + 1);
              } else if (isListening) {
                sharedAudioEngine.stop();
                setPhase('transition');
              } else {
                void finishExam();
              }
            }}
            className="flex-1 min-h-[48px] rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-extrabold text-sm flex items-center justify-center gap-1"
          >
            {itemIdx + 1 < activeItems.length
              ? 'Suivant'
              : isListening
                ? 'Passer au Reading'
                : 'Voir mon score'}
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </footer>

      {/* Reading Quick Navigation Grid Modal */}
      {showGrid && !isListening && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-end justify-center">
          <div className="w-full max-w-lg max-h-[75dvh] rounded-t-3xl bg-white dark:bg-[#16232B] p-4 pb-safe flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Navigation Reading ({readingItems.length} blocs)
              </h3>
              <button
                type="button"
                onClick={() => setShowGrid(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-6 gap-2 overflow-y-auto pb-2">
              {readingItems.map((it, idx) => {
                const answered =
                  it.kind === 'single'
                    ? answers[it.question.id] !== undefined
                    : it.group.questions.every((q) => answers[q.id] !== undefined);
                const flagged = Boolean(flaggedIds[it.key]);
                return (
                  <button
                    key={it.key}
                    type="button"
                    onClick={() => {
                      setItemIdx(idx);
                      setShowGrid(false);
                    }}
                    className={`min-h-[40px] rounded-lg font-mono text-xs font-extrabold border-2 ${
                      idx === itemIdx
                        ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900'
                        : flagged
                          ? 'border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'
                          : answered
                            ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200'
                            : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    P{it.part}:{idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
