import React, { useCallback, useEffect, useState } from 'react';
import {
  ensureUserStats,
  getGrammarBlitzHistory,
  recordGrammarBlitzAttempt,
  unlockUnitTheme,
  updateUserSettings,
} from './db/database';
import { getDueCards } from './engine/fsrs';
import { sfx } from './engine/sfx';
import {
  getDailyMixQuestions,
  getDrillQuestions,
  getPathLessonSteps,
  getPlacementTestQuestions,
  getQuestionsByIds,
  loadInteractiveExercises,
} from './services/contentLoader';
import {
  loadGrammarBlitzBank,
  pickAntiRepeatQuestions,
} from './services/grammarBlitzLoader';
import { isSpeakingMuted } from './engine/speechMatch';
import type { MixedLessonStep } from './engine/lessonMixer';
import { loadFoundationDeck } from './services/vocabLoader';
import { getStoryForUnit } from './services/storiesLoader';
import { ToeicStoryPlayer } from './components/stories/ToeicStoryPlayer';
import type {
  AppTab,
  EtsThemeId,
  GrammarBlitzBankId,
  GrammarTag,
  PathNode,
  PathUnit,
  SessionMode,
  ThemePreference,
  ToeicPart,
  ToeicQuestion,
  ToeicStory,
  UserStatsRecord,
} from './types/toeic';
import { BottomNav } from './components/ui/BottomNav';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { ExerciseRunner } from './components/exercise/ExerciseRunner';
import { PathPage } from './pages/PathPage';
import { CoursesPage } from './pages/CoursesPage';
import { VocabPage } from './pages/VocabPage';
import { PracticeHubPage } from './pages/PracticeHubPage';
import { ExamPage } from './pages/ExamPage';
import { StatsPage } from './pages/StatsPage';
import { SettingsPage } from './pages/SettingsPage';

interface ActiveSession {
  sessionKey: string;
  title: string;
  mode: SessionMode;
  questions: ToeicQuestion[];
  preloadedSteps?: MixedLessonStep[];
  nodeId?: string;
  isBossNode?: boolean;
  jumpToUnitTheme?: EtsThemeId;
  blitzSecondsPerQuestion?: number;
  preReadOverrideSeconds?: number;
  preReadHighlightMode?: boolean;
  keepExactQuestions?: boolean;
  disableHearts?: boolean;
  grammarBlitzBank?: GrammarBlitzBankId;
  grammarBlitzTimed?: boolean;
}

function applyThemePreference(pref: ThemePreference): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const shouldBeDark = pref === 'dark' || (pref === 'system' && prefersDark);
  root.classList.toggle('dark', shouldBeDark);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', shouldBeDark ? '#0E171D' : '#F7F9FB');
  }
  try {
    window.localStorage.setItem('toeic-theme', pref);
  } catch {
    // ignore storage errors
  }
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>('path');
  const [userStats, setUserStats] = useState<UserStatsRecord | null>(null);
  const [dueCount, setDueCount] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [examFocusMode, setExamFocusMode] = useState(false);
  const [vocabInitialUnit, setVocabInitialUnit] = useState<EtsThemeId | 'all'>('all');
  const [courseInitialChapterId, setCourseInitialChapterId] = useState<string | null>(null);
  const [pathFocusUnit, setPathFocusUnit] = useState<EtsThemeId | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [activeStory, setActiveStory] = useState<ToeicStory | null>(null);
  const [statsRefreshKey, setStatsRefreshKey] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const refreshStatsAndDue = useCallback(async () => {
    try {
      const [stats, due] = await Promise.all([
        ensureUserStats(),
        getDueCards(undefined, Date.now(), 200),
      ]);
      setUserStats(stats);
      setDueCount(due.length);
      applyThemePreference(stats.themePreference);
      sfx.setEnabled(stats.sfxEnabled);
      setStatsRefreshKey((k) => k + 1);
    } catch {
      // IndexedDB unavailable
    }
  }, []);

  useEffect(() => {
    void refreshStatsAndDue();
  }, [refreshStatsAndDue]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      if ((userStats?.themePreference ?? 'system') === 'system') {
        applyThemePreference('system');
      }
    };
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, [userStats?.themePreference]);

  useEffect(() => {
    sfx.setFocusMuted(examFocusMode);
  }, [examFocusMode]);

  const showTempNotice = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((prev) => (prev === message ? null : prev));
    }, 3400);
  }, []);

  const handleStartNode = useCallback(
    async (node: PathNode, unit: PathUnit) => {
      sfx.unlock();
      try {
        const skipSpeaking = isSpeakingMuted(userStats?.muteSpeakingUntil);
        const [preloadedSteps, questions] = await Promise.all([
          getPathLessonSteps(unit, node, skipSpeaking),
          getQuestionsByIds(node.questionIds),
        ]);
        if (preloadedSteps.length === 0) {
          showTempNotice('Aucun exercice trouvé pour cette leçon.');
          return;
        }
        const unitId = unit.unitId ?? unit.theme;
        setActiveSession({
          sessionKey: `path-${unitId}-${node.id}`,
          title: `${unit.titleFr} · ${node.title}`,
          mode: 'path',
          questions,
          preloadedSteps,
          nodeId: node.id,
          isBossNode: node.kind === 'boss',
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erreur de chargement de la leçon.';
        showTempNotice(msg);
      }
    },
    [showTempNotice, userStats?.muteSpeakingUntil],
  );

  const handleStartSpeakingChallenge = useCallback(async () => {
    sfx.unlock();
    const bank = await loadInteractiveExercises();
    const speaking = bank.filter((ex) => ex.exerciseType === 'tap-to-speak').slice(0, 5);
    if (speaking.length === 0) {
      showTempNotice('Aucun exercice de prononciation disponible.');
      return;
    }
    const preloadedSteps: MixedLessonStep[] = speaking.map((ex) => ({
      key: ex.id,
      exerciseType: ex.exerciseType,
      interactive: ex,
    }));
    setActiveSession({
      sessionKey: `drill-speaking-${Date.now()}`,
      title: 'Défi Prononciation (5 phrases)',
      mode: 'drill',
      questions: [],
      preloadedSteps,
    });
  }, [showTempNotice]);

  const handleJumpToUnit = useCallback(
    async (unit: PathUnit) => {
      sfx.unlock();
      const candidateIds = unit.nodes.flatMap((n) => n.questionIds).slice(0, 5);
      let questions = await getQuestionsByIds(candidateIds);
      if (questions.length < 3) {
        questions = await getDrillQuestions({ part: 5, limit: 5 });
      }
      if (questions.length === 0) {
        showTempNotice('Aucune question disponible pour ce test éclair.');
        return;
      }
      setActiveSession({
        sessionKey: `jump-${unit.theme}-${Date.now()}`,
        title: `Test éclair · ${unit.titleFr}`,
        mode: 'drill',
        questions: questions.slice(0, 5),
        jumpToUnitTheme: unit.theme,
      });
    },
    [showTempNotice],
  );

  const handleStartPartDrill = useCallback(
    async (part: ToeicPart) => {
      sfx.unlock();
      const questions = await getDrillQuestions({ part, limit: part === 7 ? 6 : 8 });
      if (questions.length === 0) {
        showTempNotice(`Aucune question disponible pour la Part ${part}.`);
        return;
      }
      setActiveSession({
        sessionKey: `drill-p${part}-${Date.now()}`,
        title: `Micro-drill · Part ${part}`,
        mode: 'drill',
        questions,
      });
    },
    [showTempNotice],
  );

  const handleStartDueReview = useCallback(
    async (questionIds: string[]) => {
      sfx.unlock();
      const questions = await getQuestionsByIds(questionIds);
      if (questions.length === 0) {
        showTempNotice('Aucune carte due à réviser.');
        return;
      }
      setActiveSession({
        sessionKey: `hub-due-${Date.now()}`,
        title: 'Révision FSRS',
        mode: 'hub',
        questions,
      });
    },
    [showTempNotice],
  );

  const handleStartLeechDrill = useCallback(
    async (questionIds: string[]) => {
      sfx.unlock();
      const questions = await getQuestionsByIds(questionIds);
      if (questions.length === 0) {
        showTempNotice('Aucun piège fréquent à traiter.');
        return;
      }
      setActiveSession({
        sessionKey: `hub-leech-${Date.now()}`,
        title: 'Pièges fréquents',
        mode: 'hub',
        questions,
      });
    },
    [showTempNotice],
  );

  const handleStartGrammarDrill = useCallback(
    async (tag: GrammarTag, labelFr: string) => {
      sfx.unlock();
      const questions = await getDrillQuestions({ grammarTag: tag, limit: 5 });
      if (questions.length === 0) {
        showTempNotice(`Aucune question disponible pour « ${labelFr} ».`);
        return;
      }
      setActiveSession({
        sessionKey: `hub-grammar-${tag}-${Date.now()}`,
        title: `Grammaire · ${labelFr}`,
        mode: 'hub',
        questions,
      });
    },
    [showTempNotice],
  );

  const handleStartDailyMix = useCallback(async () => {
    sfx.unlock();
    const questions = await getDailyMixQuestions(10);
    if (questions.length === 0) {
      showTempNotice('Aucune question disponible pour le Mix Quotidien.');
      return;
    }
    setActiveSession({
      sessionKey: `hub-mix-${Date.now()}`,
      title: 'Mix Quotidien (10 Q)',
      mode: 'hub',
      questions,
    });
  }, [showTempNotice]);

  const handleStartFoundationsBlitz = useCallback(async () => {
    sfx.unlock();
    const [ff, iv] = await Promise.all([
      loadFoundationDeck('false-friends'),
      loadFoundationDeck('irregular-verbs'),
    ]);
    const pool = [...ff.slice(0, 6), ...iv.slice(0, 6)];
    if (pool.length < 4) {
      showTempNotice('Deck Fondations indisponible.');
      return;
    }
    const questions: ToeicQuestion[] = pool.slice(0, 10).map((item, idx) => {
      const distractors = pool
        .filter((other) => other.id !== item.id)
        .slice(idx % 3, (idx % 3) + 3)
        .map((other) => other.translationFr);
      const choices = [item.translationFr, ...distractors];
      const shift = idx % choices.length;
      const rotated = [...choices.slice(shift), ...choices.slice(0, shift)];
      return {
        id: `blitz-${item.id}`,
        part: 5,
        theme: 'foundations',
        prompt: item.trapFr
          ? `Vrai sens de « ${item.word} » (piège : ${item.trapFr}) ?`
          : `Sens professionnel de « ${item.word} » ?`,
        choices: rotated,
        correctIndex: rotated.indexOf(item.translationFr),
        grammarTag: 'collocation',
        explanationFr: `${item.word} = ${item.translationFr}. Ex : ${item.exampleEn}`,
      };
    });
    setActiveSession({
      sessionKey: `drill-foundations-blitz-${Date.now()}`,
      title: 'Blitz Faux Amis & Verbes Irréguliers',
      mode: 'drill',
      questions,
    });
  }, [showTempNotice]);

  const handleStartBlitzPart5 = useCallback(async () => {
    sfx.unlock();
    const questions = await getDrillQuestions({ part: 5, limit: 10 });
    if (questions.length === 0) {
      showTempNotice('Aucune question Part 5 disponible.');
      return;
    }
    setActiveSession({
      sessionKey: `drill-blitz-p5-${Date.now()}`,
      title: 'Blitz Part 5 (20 s / Q)',
      mode: 'drill',
      questions,
      blitzSecondsPerQuestion: 20,
    });
  }, [showTempNotice]);

  const handleStartPreReadSim = useCallback(async () => {
    sfx.unlock();
    const questions = await getDrillQuestions({ part: 3, limit: 3 });
    if (questions.length === 0) {
      showTempNotice('Aucun dialogue Part 3 disponible.');
      return;
    }
    setActiveSession({
      sessionKey: `drill-preread-${Date.now()}`,
      title: 'Simulateur Pre-reading (8 s)',
      mode: 'drill',
      questions,
      preReadOverrideSeconds: 8,
      preReadHighlightMode: true,
    });
  }, [showTempNotice]);

  const handleStartPlacementTest = useCallback(async () => {
    sfx.unlock();
    const questions = await getPlacementTestQuestions();
    if (questions.length === 0) {
      showTempNotice('Impossible de lancer le test de placement.');
      return;
    }
    setSettingsOpen(false);
    setStatsOpen(false);
    setActiveSession({
      sessionKey: `hub-placement-${Date.now()}`,
      title: 'Test de placement (5 min)',
      mode: 'hub',
      questions,
    });
  }, [showTempNotice]);

  const handleExitSession = useCallback(() => {
    setActiveSession(null);
    void refreshStatsAndDue();
  }, [refreshStatsAndDue]);

  const handleSessionComplete = useCallback(
    async (summary: {
      correct: number;
      total: number;
      xpEarned: number;
      scorePct: number;
      heartsRemaining: number;
      passed: boolean;
    }) => {
      if (activeSession?.jumpToUnitTheme && summary.passed) {
        await unlockUnitTheme(activeSession.jumpToUnitTheme);
        showTempNotice('Unité débloquée ! Bravo pour ce test éclair.');
      }
      await refreshStatsAndDue();
    },
    [activeSession, refreshStatsAndDue, showTempNotice],
  );

  const handleThemeChange = useCallback((theme: ThemePreference) => {
    applyThemePreference(theme);
    setUserStats((prev) => (prev ? { ...prev, themePreference: theme } : prev));
  }, []);

  const handleSfxChange = useCallback((enabled: boolean) => {
    sfx.setEnabled(enabled);
    setUserStats((prev) => (prev ? { ...prev, sfxEnabled: enabled } : prev));
    void updateUserSettings({ sfxEnabled: enabled });
  }, []);

  const handleStartUnitStory = useCallback(
    async (unitId: string) => {
      sfx.unlock();
      const st = await getStoryForUnit(unitId);
      if (!st) {
        showTempNotice('Aucune Story trouvée pour cette unité.');
        return;
      }
      setActiveStory(st);
    },
    [showTempNotice],
  );

  const handleStartGrammarBlitz = useCallback(
    async (bank: GrammarBlitzBankId, timed: boolean) => {
      sfx.unlock();
      try {
        const [allQuestions, history] = await Promise.all([
          loadGrammarBlitzBank(bank),
          getGrammarBlitzHistory(bank),
        ]);
        const picked = pickAntiRepeatQuestions(allQuestions, history, 15);
        if (picked.length === 0) {
          showTempNotice('Aucune question disponible dans cette banque.');
          return;
        }
        const label = bank === 'tenses' ? 'Méga-Blitz Temps' : 'Méga-Blitz Connecteurs';
        setActiveSession({
          sessionKey: `grammar-blitz-${bank}-${Date.now()}`,
          title: `${label} (15 Q)`,
          mode: 'drill',
          questions: picked,
          keepExactQuestions: true,
          disableHearts: true,
          blitzSecondsPerQuestion: timed ? 20 : undefined,
          grammarBlitzBank: bank,
          grammarBlitzTimed: timed,
        });
      } catch (err) {
        showTempNotice(
          err instanceof Error ? err.message : 'Erreur de chargement du Méga-Blitz.',
        );
      }
    },
    [showTempNotice],
  );

  if (activeSession) {
    return (
      <div className="min-h-[100dvh] bg-white dark:bg-surface-dark">
        <ErrorBoundary
          resetKey={activeSession.sessionKey}
          onReset={handleExitSession}
          title="Oups, cette session a rencontré un souci"
        >
          <ExerciseRunner
            key={activeSession.sessionKey}
            title={activeSession.title}
            mode={activeSession.mode}
            questions={activeSession.questions}
            preloadedSteps={activeSession.preloadedSteps}
            nodeId={activeSession.nodeId}
            isBossNode={activeSession.isBossNode}
            shieldHeartsAvailable={userStats?.shieldHearts ?? 0}
            xpBoostUntil={userStats?.xpBoostUntil ?? null}
            estimatedScoreBefore={Math.min(
              980,
              450 + Math.round((Object.keys(userStats?.completedNodes ?? {}).length / 56) * 440),
            )}
            blitzSecondsPerQuestion={activeSession.blitzSecondsPerQuestion}
            preReadOverrideSeconds={activeSession.preReadOverrideSeconds}
            preReadHighlightMode={activeSession.preReadHighlightMode}
            keepExactQuestions={activeSession.keepExactQuestions}
            disableHearts={activeSession.disableHearts}
            onQuestionResult={
              activeSession.grammarBlitzBank
                ? (qId, isOk) => {
                    void recordGrammarBlitzAttempt(
                      activeSession.grammarBlitzBank!,
                      qId,
                      isOk,
                    );
                  }
                : undefined
            }
            onRestartNewSet={
              activeSession.grammarBlitzBank
                ? () => {
                    void handleStartGrammarBlitz(
                      activeSession.grammarBlitzBank!,
                      activeSession.grammarBlitzTimed ?? true,
                    );
                  }
                : undefined
            }
            onComplete={(summary) => void handleSessionComplete(summary)}
            onExit={handleExitSession}
          />
        </ErrorBoundary>
      </div>
    );
  }

  if (activeStory) {
    return (
      <ErrorBoundary
        resetKey={activeStory.id}
        onReset={() => {
          setActiveStory(null);
          void refreshStatsAndDue();
        }}
        title="Oups, cette Story a rencontré un souci"
      >
        <ToeicStoryPlayer
          story={activeStory}
          onComplete={() => {
            void refreshStatsAndDue();
          }}
          onExit={() => {
            setActiveStory(null);
            void refreshStatsAndDue();
          }}
        />
      </ErrorBoundary>
    );
  }

  if (settingsOpen) {
    return (
      <div className="min-h-[100dvh] w-full max-w-[430px] mx-auto overflow-x-clip bg-white dark:bg-[#131F24]">
        <SettingsPage
          onClose={() => {
            setSettingsOpen(false);
            void refreshStatsAndDue();
          }}
          onThemeChange={handleThemeChange}
          onSfxChange={handleSfxChange}
          onDataImported={() => void refreshStatsAndDue()}
          onStartPlacementTest={() => void handleStartPlacementTest()}
        />
      </div>
    );
  }

  if (statsOpen) {
    return (
      <div className="min-h-[100dvh] w-full max-w-[430px] mx-auto overflow-x-clip bg-white dark:bg-[#131F24]">
        <StatsPage
          onClose={() => setStatsOpen(false)}
          onStartGrammarDrill={(tag, label) => {
            setStatsOpen(false);
            void handleStartGrammarDrill(tag, label);
          }}
          onOpenSettings={() => {
            setStatsOpen(false);
            setSettingsOpen(true);
          }}
          refreshKey={statsRefreshKey}
        />
      </div>
    );
  }

  const hideBottomNav = activeTab === 'exam' && examFocusMode;

  return (
    <div className="min-h-[100dvh] w-full max-w-[430px] mx-auto overflow-x-clip bg-[#F7F9FB] text-[#1E293B] dark:bg-[#0E171D] dark:text-[#F4F8FB]">
      {notice && (
        <div
          role="status"
          className="fixed left-1/2 top-[max(0.75rem,env(safe-area-inset-top))] z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-2xl border-2 border-[#FF9600]/40 bg-white px-4 py-2.5 text-center text-xs font-extrabold text-[#C76C00] shadow-lg dark:bg-surface-dark-card dark:text-[#FFBF66]"
        >
          {notice}
        </div>
      )}

      {activeTab === 'path' && (
        <PathPage
          userStats={userStats}
          focusUnitTheme={pathFocusUnit}
          onClearFocusUnit={() => setPathFocusUnit(null)}
          onStartNode={(node, unit) => void handleStartNode(node, unit)}
          onJumpToUnit={(unit) => void handleJumpToUnit(unit)}
          onStartUnitStory={(unitId) => void handleStartUnitStory(unitId)}
          onOpenCourseChapter={(chId) => {
            setCourseInitialChapterId(chId);
            setActiveTab('courses');
          }}
          onStartPlacementTest={() => void handleStartPlacementTest()}
          onToggleSfx={() => handleSfxChange(!(userStats?.sfxEnabled ?? true))}
          onStatsChanged={() => void refreshStatsAndDue()}
          onOpenStats={() => setStatsOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {activeTab === 'courses' && (
        <CoursesPage
          userStats={userStats}
          initialChapterId={courseInitialChapterId}
          onClearInitialChapter={() => setCourseInitialChapterId(null)}
          onStartGrammarDrill={(tag, label) => void handleStartGrammarDrill(tag, label)}
          onStartGrammarBlitz={(bank, timed) => void handleStartGrammarBlitz(bank, timed)}
          onStartPartDrill={(part) => void handleStartPartDrill(part)}
          onOpenChapterVocab={(unitId) => {
            setVocabInitialUnit(unitId);
            setActiveTab('vocab');
          }}
          onOpenChapterPath={(unitId) => {
            setPathFocusUnit(unitId);
            setActiveTab('path');
          }}
          onStatsChanged={() => void refreshStatsAndDue()}
          onOpenStats={() => setStatsOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {activeTab === 'vocab' && (
        <VocabPage
          userStats={userStats}
          initialUnitId={vocabInitialUnit}
          onStatsChanged={() => void refreshStatsAndDue()}
          onOpenStats={() => setStatsOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {activeTab === 'hub' && (
        <PracticeHubPage
          userStats={userStats}
          onStartDueReview={(ids) => void handleStartDueReview(ids)}
          onStartDailyMix={() => void handleStartDailyMix()}
          onStartFoundationsBlitz={() => void handleStartFoundationsBlitz()}
          onStartBlitzPart5={() => void handleStartBlitzPart5()}
          onStartGrammarBlitz={(bank, timed) => void handleStartGrammarBlitz(bank, timed)}
          onStartPreReadSim={() => void handleStartPreReadSim()}
          onStartSpeakingChallenge={() => void handleStartSpeakingChallenge()}
          onStartStory={(st) => {
            sfx.unlock();
            setActiveStory(st);
          }}
          onStartLeechDrill={(ids) => void handleStartLeechDrill(ids)}
          onStartGrammarDrill={(tag, label) => void handleStartGrammarDrill(tag, label)}
          onStartPartDrill={(part) => void handleStartPartDrill(part)}
          onOpenStats={() => setStatsOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onRefreshDueCount={setDueCount}
        />
      )}

      {activeTab === 'exam' && (
        <ExamPage
          onFocusModeChange={setExamFocusMode}
          onExitExam={() => {
            setExamFocusMode(false);
            setStatsOpen(true);
            void refreshStatsAndDue();
          }}
        />
      )}

      {!hideBottomNav && (
        <BottomNav
          activeTab={activeTab}
          onSelect={(tab) => {
            sfx.unlock();
            setActiveTab(tab);
          }}
          dueCount={dueCount}
        />
      )}
    </div>
  );
};

export default App;
