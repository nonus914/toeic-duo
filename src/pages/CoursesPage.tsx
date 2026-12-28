import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Compass,
  Play,
  Sparkles,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  COURSE_SECTIONS,
  PART_METHODS,
  type CourseChapter,
} from '../data/coursesData';
import type { EtsThemeId, GrammarBlitzBankId, GrammarTag, ToeicPart, UserStatsRecord } from '../types/toeic';
import {
  CONNECTORS_MASTERCLASS_META,
  TENSES_MASTERCLASS_META,
} from '../data/masterclassesData';
import { MasterclassView } from '../components/courses/MasterclassView';
import { markCourseChapterCompleted } from '../db/database';
import { sfx } from '../engine/sfx';
import { TopAppBar } from '../components/ui/TopAppBar';
import { MiloMascot } from '../components/ui/MiloMascot';
import { TapToTranslateText } from '../components/ui/TapToTranslateText';
import { ProgressBar } from '../components/ui/ProgressBar';

export interface CoursesPageProps {
  userStats: UserStatsRecord | null;
  initialChapterId?: string | null;
  onClearInitialChapter?: () => void;
  onStartGrammarDrill: (tag: GrammarTag, labelFr: string) => void;
  onStartGrammarBlitz: (bank: GrammarBlitzBankId, timed: boolean) => void;
  onStartPartDrill: (part: ToeicPart) => void;
  onOpenChapterVocab: (unitId: EtsThemeId) => void;
  onOpenChapterPath: (unitId: EtsThemeId) => void;
  onStatsChanged?: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
}

export const CoursesPage: React.FC<CoursesPageProps> = ({
  userStats,
  initialChapterId,
  onClearInitialChapter,
  onStartGrammarDrill,
  onStartGrammarBlitz,
  onStartPartDrill,
  onOpenChapterVocab,
  onOpenChapterPath,
  onStatsChanged,
  onOpenStats,
  onOpenSettings,
}) => {
  const [viewTab, setViewTab] = useState<'chapters' | 'methods'>('chapters');
  const [sectionFilter, setSectionFilter] = useState<'all' | 'sec-0' | 'sec-1' | 'sec-2' | 'sec-3'>('all');
  const [activeChapter, setActiveChapter] = useState<CourseChapter | null>(null);
  const [activeMasterclass, setActiveMasterclass] = useState<GrammarBlitzBankId | null>(null);
  const [revealedExamples, setRevealedExamples] = useState<Record<number, boolean>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [justCompletedId, setJustCompletedId] = useState<string | null>(null);

  useEffect(() => {
    if (!initialChapterId) return;
    for (const sec of COURSE_SECTIONS) {
      const found = sec.chapters.find((ch) => ch.id === initialChapterId);
      if (found) {
        setActiveMasterclass(null);
        setActiveChapter(found);
        setRevealedExamples({});
        setQuizAnswers({});
        break;
      }
    }
    onClearInitialChapter?.();
  }, [initialChapterId, onClearInitialChapter]);

  const completedIds = new Set(userStats?.completedCourseIds ?? []);

  const speakExample = (text: string) => {
    sfx.play('tap');
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(text);
        utt.lang = 'en-US';
        utt.rate = 0.92;
        window.speechSynthesis.speak(utt);
      } catch {
        // ignore speech synthesis errors
      }
    }
  };

  const handleMarkRead = async (chapterId: string) => {
    sfx.play('celebrate');
    await markCourseChapterCompleted(chapterId);
    setJustCompletedId(chapterId);
    onStatsChanged?.();
  };

  if (activeMasterclass) {
    return (
      <MasterclassView
        bank={activeMasterclass}
        userStats={userStats}
        onBack={() => setActiveMasterclass(null)}
        onStartBlitz={onStartGrammarBlitz}
        onOpenStats={onOpenStats}
        onOpenSettings={onOpenSettings}
      />
    );
  }

  // Detailed chapter view (6 structured learning blocks)
  if (activeChapter) {
    const isRead = completedIds.has(activeChapter.id) || justCompletedId === activeChapter.id;
    const summary30s = activeChapter.summary30sFr ?? activeChapter.goalFr;
    const keywords = activeChapter.triggerKeywords ?? [];
    const miniQuiz = activeChapter.miniQuiz ?? [];

    return (
      <div className="mx-auto flex w-full max-w-[430px] flex-col bg-[#F7F9FB] pb-28 dark:bg-[#0E171D]">
        <TopAppBar
          userStats={userStats}
          onOpenStats={onOpenStats}
          onOpenSettings={onOpenSettings}
        />

        <main className="space-y-4 px-4 pt-3">
          <button
            type="button"
            onClick={() => {
              setActiveChapter(null);
              setRevealedExamples({});
              setQuizAnswers({});
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 border-b-[3px] border-b-slate-300 bg-white px-3 text-xs font-black text-slate-600 active:translate-y-[2px] active:border-b dark:border-white/[0.08] dark:border-b-[#0A1116] dark:bg-[#16232B] dark:text-[#F4F8FB]"
          >
            <ArrowLeft className="h-4 w-4" />
            Tous les chapitres
          </button>

          {/* 1. Résumé express (30 secondes + points TOEIC) */}
          <div
            className="space-y-2 rounded-2xl border-b-[5px] p-4 text-white"
            style={{ backgroundColor: activeChapter.color, borderBottomColor: activeChapter.shadow }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                Chapitre {activeChapter.code} · Part {activeChapter.part}
              </span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-black text-[#1E293B] dark:bg-[#0E171D] dark:text-[#F4F8FB]">
                {activeChapter.pointsGainFr}
              </span>
            </div>
            <h1 className="text-xl font-black leading-tight">{activeChapter.titleFr}</h1>
            <div className="rounded-xl bg-black/15 px-3 py-2 text-xs font-bold leading-snug text-white">
              <span className="mb-0.5 block text-[10px] font-black uppercase tracking-wider">
                L’essentiel en 30 secondes
              </span>
              {summary30s}
            </div>
          </div>

          {/* 2. Explication structurée + Tableau comparatif + Mots-clés déclencheurs */}
          <section className="duo-card space-y-3 p-4">
            <h2 className="text-sm font-black uppercase tracking-wide text-[#1E293B] dark:text-[#F4F8FB]">
              Comprendre la règle
            </h2>
            <p className="text-xs font-bold leading-relaxed text-[#475569] dark:text-slate-200 sm:text-sm">
              {activeChapter.explanationFr}
            </p>

            {keywords.length > 0 && (
              <div className="space-y-1.5 rounded-xl border border-sky-300 bg-sky-50 p-3 dark:border-sky-500/30 dark:bg-sky-950/35">
                <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-sky-700 dark:text-sky-300">
                  <Zap className="h-3.5 w-3.5" />
                  Mots-clés déclencheurs (3 sec)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {keywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-lg border border-sky-300 bg-white px-2 py-0.5 text-[11px] font-black text-sky-700 dark:border-sky-500/40 dark:bg-[#1F303B] dark:text-sky-200"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2 pt-1">
              {activeChapter.comparisonRows.map((row) => (
                <div
                  key={row.label}
                  className="overflow-hidden rounded-2xl border border-slate-200 dark:border-white/[0.08]"
                >
                  <div className="bg-slate-100 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-600 dark:bg-[#1F303B] dark:text-[#94A8B8]">
                    {row.label}
                  </div>
                  <div className="space-y-1.5 bg-white p-2.5 dark:bg-[#16232B]">
                    <div className="flex items-start gap-2 rounded-xl bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/35 dark:text-emerald-200">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#58CC02]" />
                      <span>{row.correct}</span>
                    </div>
                    <div className="flex items-start gap-2 rounded-xl bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-800 dark:bg-rose-950/35 dark:text-rose-200">
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF4B4B]" />
                      <span className="line-through">{row.trap}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Exemples concrets pro (audio + tap-to-translate) */}
          <section className="duo-card space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black uppercase tracking-wide text-[#1E293B] dark:text-[#F4F8FB]">
                Exemples concrets pro
              </h2>
              <span className="text-[10px] font-black text-[#1899D6] dark:text-[#38BDF8]">
                Tap-to-translate
              </span>
            </div>

            {activeChapter.interactiveExamples.map((ex, i) => {
              const isOpen = Boolean(revealedExamples[i]);
              return (
                <div
                  key={i}
                  className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-white/[0.08] dark:bg-[#1F303B]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-black leading-snug text-[#1E293B] dark:text-[#F4F8FB] sm:text-sm">
                      « <TapToTranslateText text={ex.en} /> »
                    </p>
                    <button
                      type="button"
                      onClick={() => speakExample(ex.en)}
                      aria-label="Écouter l'exemple"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-300 bg-sky-100 text-sky-700 active:scale-95 dark:border-sky-500/40 dark:bg-sky-950/50 dark:text-sky-300"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-[11px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                    {ex.fr}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      sfx.play('tap');
                      setRevealedExamples((prev) => ({ ...prev, [i]: !prev[i] }));
                    }}
                    className="w-full rounded-xl border border-sky-300 bg-white px-3 py-2 text-left text-xs font-extrabold text-sky-700 dark:border-sky-500/35 dark:bg-[#16232B] dark:text-sky-300"
                  >
                    {isOpen ? (
                      <span className="text-emerald-700 dark:text-emerald-300">
                        <strong className="uppercase">{ex.highlight} :</strong> {ex.ruleRevealFr}
                      </span>
                    ) : (
                      'Révéler la règle appliquée →'
                    )}
                  </button>
                </div>
              );
            })}
          </section>

          {/* 4. Encart « L'astuce de Milo » */}
          <div className="flex items-start gap-3 rounded-2xl border border-amber-400/60 border-b-[3px] border-b-amber-500/50 bg-amber-50 p-3.5 dark:border-amber-500/35 dark:bg-amber-950/35">
            <MiloMascot
              mood="thinking"
              size={64}
              interactive
              hintText={activeChapter.partMethodFr}
            />
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-1 text-[11px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                L’astuce de Milo
              </div>
              <p className="text-xs font-bold leading-relaxed text-amber-900 dark:text-amber-100">
                {activeChapter.miloTrapFr}
              </p>
            </div>
          </div>

          {/* 5. Mini-vérification interactive (2 questions éclair) */}
          {miniQuiz.length > 0 && (
            <section className="duo-card space-y-3.5 p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-black uppercase tracking-wide text-[#1E293B] dark:text-[#F4F8FB]">
                  Mini-vérification éclair
                </h2>
                <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-black text-amber-700 dark:text-amber-300">
                  {miniQuiz.length} Q
                </span>
              </div>

              {miniQuiz.map((q, qIdx) => {
                const picked = quizAnswers[qIdx];
                return (
                  <div
                    key={qIdx}
                    className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-white/[0.08] dark:bg-[#1F303B]"
                  >
                    <div className="text-xs font-black text-[#1E293B] dark:text-[#F4F8FB] sm:text-sm">
                      {qIdx + 1}. {q.question}
                    </div>
                    <div className="space-y-1.5">
                      {q.choices.map((choice, cIdx) => {
                        const isPicked = picked === cIdx;
                        const isCorrect = picked !== undefined && cIdx === q.correctIndex;
                        const isWrong = picked !== undefined && isPicked && cIdx !== q.correctIndex;
                        return (
                          <button
                            key={cIdx}
                            type="button"
                            disabled={picked !== undefined}
                            onClick={() => {
                              sfx.play(cIdx === q.correctIndex ? 'correct' : 'wrong');
                              setQuizAnswers((prev) => ({ ...prev, [qIdx]: cIdx }));
                            }}
                            className={`min-h-[42px] w-full rounded-xl border px-3 py-1.5 text-left text-xs font-black transition-colors ${
                              isCorrect
                                ? 'border-[#58CC02] bg-emerald-50 text-emerald-800 dark:bg-emerald-950/45 dark:text-emerald-200'
                                : isWrong
                                  ? 'border-[#FF4B4B] bg-rose-50 text-rose-800 dark:bg-rose-950/45 dark:text-rose-200'
                                  : 'border-slate-200 bg-white text-[#1E293B] hover:border-sky-400 dark:border-white/[0.08] dark:bg-[#16232B] dark:text-[#F4F8FB]'
                            }`}
                          >
                            {choice}
                          </button>
                        );
                      })}
                    </div>
                    {picked !== undefined && (
                      <p className="text-[11px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                        {q.explanationFr}
                      </p>
                    )}
                  </div>
                );
              })}
            </section>
          )}

          {/* Mark chapter as read (+15 XP) */}
          <button
            type="button"
            disabled={isRead}
            onClick={() => void handleMarkRead(activeChapter.id)}
            className={`flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-b-[4px] px-4 text-xs font-black uppercase tracking-wider transition-transform ${
              isRead
                ? 'cursor-default border-emerald-500/40 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'border-[#E07B00] bg-[#FFC800] text-[#4A3200] active:translate-y-[2px] active:border-b-2'
            }`}
          >
            {isRead ? (
              <>
                <Check className="h-4 w-4 stroke-[3]" />
                Chapitre lu · +15 XP validé
              </>
            ) : (
              'Marquer ce chapitre comme lu (+15 XP)'
            )}
          </button>

          {/* 6. Bloc « Passer à la pratique » (3 vrais boutons 3D) */}
          <section className="duo-card space-y-2.5 p-4">
            <h2 className="text-center text-sm font-black uppercase tracking-wide text-[#1E293B] dark:text-[#F4F8FB]">
              Passer à la pratique
            </h2>

            <button
              type="button"
              data-testid="course-open-path-btn"
              onClick={() => onOpenChapterPath(activeChapter.unitId)}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-b-[4px] border-[#E07B00] bg-[#FF9600] px-4 text-xs font-black uppercase tracking-wider text-white transition-transform active:translate-y-[2px] active:border-b-2"
            >
              <Compass className="h-4 w-4 shrink-0" />
              <span className="leading-tight">Pratiquer ce chapitre dans le Parcours</span>
            </button>

            <button
              type="button"
              onClick={() => onStartGrammarDrill(activeChapter.grammarTag, activeChapter.titleFr)}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-b-[4px] border-[#46A302] bg-[#58CC02] px-4 text-xs font-black uppercase tracking-wider text-white transition-transform active:translate-y-[2px] active:border-b-2"
            >
              <Play className="h-4 w-4 fill-white" />
              Drill ciblé (5 Q)
            </button>

            <button
              type="button"
              onClick={() => onOpenChapterVocab(activeChapter.unitId)}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-b-[4px] border-[#1899D6] bg-[#1CB0F6] px-4 text-xs font-black uppercase tracking-wider text-white transition-transform active:translate-y-[2px] active:border-b-2"
            >
              <BookOpen className="h-4 w-4" />
              Vocabulaire du chapitre
            </button>
          </section>
        </main>
      </div>
    );
  }

  // Table of Contents view (Sections & Chapters with completion progress bars)
  const visibleSections = COURSE_SECTIONS.filter(
    (s) => sectionFilter === 'all' || s.id === sectionFilter,
  );

  return (
    <div className="mx-auto flex w-full max-w-[430px] flex-col bg-[#F7F9FB] pb-28 dark:bg-[#0E171D]">
      <TopAppBar
        userStats={userStats}
        onOpenStats={onOpenStats}
        onOpenSettings={onOpenSettings}
      />

      <main className="space-y-4 px-4 pt-4">
        {/* Hero */}
        <div className="duo-card flex items-center gap-3.5 p-4">
          <MiloMascot
            mood="thinking"
            size={68}
            interactive
            hintText="Lis un chapitre, réussis les 2 questions éclair et valide +15 XP !"
          />
          <div className="min-w-0">
            <h1 className="text-xl font-black tracking-tight text-[#1E293B] dark:text-[#F4F8FB]">
              Cours &amp; Chapitres
            </h1>
            <p className="mt-0.5 text-xs font-bold leading-snug text-[#64748B] dark:text-[#94A8B8]">
              {completedIds.size}/14 chapitres lus · Mini-quiz &amp; exercices intégrés.
            </p>
          </div>
        </div>

        {/* 2 Masterclasses Phares */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A8B8]">
              Masterclasses Phares
            </h2>
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-black text-amber-700 dark:text-amber-300">
              200 Q ETS
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2.5">
            {[TENSES_MASTERCLASS_META, CONNECTORS_MASTERCLASS_META].map((mc) => (
              <motion.button
                key={mc.id}
                type="button"
                data-testid={`open-masterclass-${mc.id}`}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  sfx.play('tap');
                  setActiveMasterclass(mc.id);
                }}
                className="duo-card flex w-full items-center gap-3 p-3.5 text-left transition-transform active:translate-y-[2px]"
              >
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${mc.color}22`, color: mc.color }}
                >
                  <Zap className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div
                    className="text-[10px] font-black uppercase tracking-wider"
                    style={{ color: mc.color }}
                  >
                    {mc.badgeFr}
                  </div>
                  <div className="line-clamp-2 text-sm font-black leading-snug text-[#1E293B] dark:text-[#F4F8FB]">
                    {mc.titleFr}
                  </div>
                  <div className="line-clamp-2 text-[11px] font-bold leading-snug text-[#64748B] dark:text-[#94A8B8]">
                    {mc.subtitleFr}
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 dark:text-[#64748B]" />
              </motion.button>
            ))}
          </div>
        </section>

        {/* Segmented control: 14 Chapitres | Méthodes Parts 1-7 */}
        <div className="grid grid-cols-2 gap-1 rounded-2xl border border-slate-200 bg-slate-100 p-1 dark:border-white/[0.08] dark:bg-[#0E171D]">
          <button
            type="button"
            onClick={() => setViewTab('chapters')}
            className={`min-h-[42px] rounded-xl text-xs font-black transition-all ${
              viewTab === 'chapters'
                ? 'border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-white/10 dark:bg-[#1F303B] dark:text-white'
                : 'border border-transparent text-slate-500 dark:text-[#94A8B8]'
            }`}
          >
            14 Chapitres
          </button>
          <button
            type="button"
            onClick={() => setViewTab('methods')}
            className={`min-h-[42px] rounded-xl text-xs font-black transition-all ${
              viewTab === 'methods'
                ? 'border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-white/10 dark:bg-[#1F303B] dark:text-white'
                : 'border border-transparent text-slate-500 dark:text-[#94A8B8]'
            }`}
          >
            Méthodes Parts 1–7
          </button>
        </div>

        {viewTab === 'chapters' ? (
          <div className="space-y-4">
            {/* Section filter pills */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {[
                { id: 'all' as const, label: 'Toutes' },
                { id: 'sec-0' as const, label: 'Fondations' },
                { id: 'sec-1' as const, label: 'Section 1' },
                { id: 'sec-2' as const, label: 'Section 2' },
                { id: 'sec-3' as const, label: 'Section 3' },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setSectionFilter(pill.id)}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-black transition-colors ${
                    sectionFilter === pill.id
                      ? 'border-sky-400 bg-sky-500/15 text-sky-700 dark:border-sky-400/60 dark:text-sky-300'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-white/[0.08] dark:bg-[#16232B] dark:text-[#94A8B8]'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {visibleSections.map((sec) => {
              const secDone = sec.chapters.filter((c) => completedIds.has(c.id)).length;
              const secPct =
                sec.chapters.length > 0 ? Math.round((secDone / sec.chapters.length) * 100) : 0;

              return (
                <section key={sec.id} className="space-y-2.5">
                  <div
                    className="space-y-1.5 rounded-2xl border-b-[4px] px-4 py-3 text-white"
                    style={{ backgroundColor: sec.color, borderBottomColor: sec.shadow }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-sm font-black leading-snug">{sec.titleFr}</h2>
                      <span className="shrink-0 rounded-full bg-white/25 px-2 py-0.5 font-mono text-[10px] font-black">
                        {secDone}/{sec.chapters.length}
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-white/90">{sec.subtitleFr}</p>
                    <ProgressBar value={secPct} color="green" height="sm" />
                  </div>

                  <div className="space-y-2">
                    {sec.chapters.map((ch) => {
                      const done = completedIds.has(ch.id);
                      return (
                        <motion.button
                          key={ch.id}
                          type="button"
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            sfx.play('tap');
                            setActiveChapter(ch);
                            setRevealedExamples({});
                            setQuizAnswers({});
                          }}
                          className="duo-card flex w-full items-center gap-3 p-3.5 text-left"
                        >
                          <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-black text-white shadow-[0_3px_0_rgba(0,0,0,0.18)]"
                            style={{ backgroundColor: done ? '#58CC02' : ch.color }}
                          >
                            {done ? <Check className="h-5 w-5 stroke-[3]" /> : ch.code}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="line-clamp-2 text-sm font-black leading-snug text-[#1E293B] dark:text-[#F4F8FB]">
                              {ch.titleFr}
                            </div>
                            <div className="mt-0.5 line-clamp-2 text-[11px] font-bold leading-snug text-[#64748B] dark:text-[#94A8B8]">
                              {ch.subtitleFr} · {ch.pointsGainFr}
                            </div>
                          </div>
                          <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 dark:text-[#64748B]" />
                        </motion.button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3.5">
            {PART_METHODS.map((pm) => (
              <article key={pm.part} className="duo-card overflow-hidden">
                <div
                  className="flex items-center justify-between px-4 py-2.5 text-white"
                  style={{ backgroundColor: pm.color }}
                >
                  <h2 className="text-sm font-black">{pm.titleFr}</h2>
                  <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-[10px] font-black">
                    {pm.countLabel}
                  </span>
                </div>
                <div className="space-y-3 p-4">
                  <p className="text-xs font-bold leading-relaxed text-[#475569] dark:text-slate-200 sm:text-sm">
                    {pm.methodFr}
                  </p>
                  <div className="rounded-xl border border-sky-300/60 bg-sky-50 px-3 py-2 text-xs font-extrabold text-sky-700 dark:border-sky-500/30 dark:bg-sky-950/35 dark:text-sky-300">
                    Astuce : {pm.tipFr}
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartPartDrill(pm.part)}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border-b-[4px] px-4 text-xs font-black uppercase tracking-wider text-white transition-transform active:translate-y-[2px] active:border-b-2"
                    style={{ backgroundColor: pm.color, borderBottomColor: pm.shadow }}
                  >
                    <Play className="h-3.5 w-3.5 fill-white" />
                    S’entraîner sur la Part {pm.part}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
