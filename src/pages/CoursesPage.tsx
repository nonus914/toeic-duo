import React, { useState } from 'react';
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
import type { EtsThemeId, GrammarTag, ToeicPart, UserStatsRecord } from '../types/toeic';
import { markCourseChapterCompleted } from '../db/database';
import { sfx } from '../engine/sfx';
import { TopAppBar } from '../components/ui/TopAppBar';
import { MiloMascot } from '../components/ui/MiloMascot';
import { TapToTranslateText } from '../components/ui/TapToTranslateText';
import { ProgressBar } from '../components/ui/ProgressBar';

export interface CoursesPageProps {
  userStats: UserStatsRecord | null;
  onStartGrammarDrill: (tag: GrammarTag, labelFr: string) => void;
  onStartPartDrill: (part: ToeicPart) => void;
  onOpenChapterVocab: (unitId: EtsThemeId) => void;
  onOpenChapterPath: (unitId: EtsThemeId) => void;
  onStatsChanged?: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
}

export const CoursesPage: React.FC<CoursesPageProps> = ({
  userStats,
  onStartGrammarDrill,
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
  const [revealedExamples, setRevealedExamples] = useState<Record<number, boolean>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [justCompletedId, setJustCompletedId] = useState<string | null>(null);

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

  // Detailed chapter view (6 structured learning blocks)
  if (activeChapter) {
    const isRead = completedIds.has(activeChapter.id) || justCompletedId === activeChapter.id;
    const summary30s = activeChapter.summary30sFr ?? activeChapter.goalFr;
    const keywords = activeChapter.triggerKeywords ?? [];
    const miniQuiz = activeChapter.miniQuiz ?? [];

    return (
      <div className="mx-auto flex w-full max-w-md flex-col bg-white pb-28 dark:bg-[#131F24]">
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
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#E5E5E5] bg-white px-3 text-xs font-black text-[#777777] shadow-[0_3px_0_#E5E5E5] active:translate-y-[2px] active:shadow-none dark:border-[#2B3E47] dark:bg-[#1B2B33] dark:text-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Tous les chapitres
          </button>

          {/* 1. Résumé express (30 secondes + points TOEIC) */}
          <div
            className="rounded-2xl border-b-[5px] p-4 text-white space-y-2"
            style={{ backgroundColor: activeChapter.color, borderBottomColor: activeChapter.shadow }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                Chapitre {activeChapter.code} · Part {activeChapter.part}
              </span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-black text-[#3C3C3C] dark:bg-[#131F24] dark:text-[#F1F5F9]">
                {activeChapter.pointsGainFr}
              </span>
            </div>
            <h1 className="text-xl font-black leading-tight">{activeChapter.titleFr}</h1>
            <div className="rounded-xl bg-black/15 px-3 py-2 text-xs font-bold leading-snug text-white">
              <span className="font-black uppercase tracking-wider text-[10px] block mb-0.5">
                L’essentiel en 30 secondes
              </span>
              {summary30s}
            </div>
          </div>

          {/* 2. Explication structurée + Tableau comparatif + Mots-clés déclencheurs */}
          <section className="duo-card space-y-3 p-4 bg-white dark:bg-[#1B2B33]">
            <h2 className="text-sm font-black uppercase tracking-wide text-[#3C3C3C] dark:text-white">
              Comprendre la règle
            </h2>
            <p className="text-xs sm:text-sm font-bold leading-relaxed text-[#4B4B4B] dark:text-slate-200">
              {activeChapter.explanationFr}
            </p>

            {keywords.length > 0 && (
              <div className="space-y-1.5 rounded-xl bg-[#EAF7FF] p-3 border border-[#84D8FF]">
                <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#1899D6]">
                  <Zap className="h-3.5 w-3.5" />
                  Mots-clés déclencheurs (3 sec)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {keywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-lg border border-[#84D8FF] bg-white px-2 py-0.5 text-[11px] font-black text-[#1899D6] dark:border-[#1CB0F6]/50 dark:bg-[#1B2B32] dark:text-[#7DD3FC]"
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
                  className="overflow-hidden rounded-2xl border-2 border-[#E5E5E5] dark:border-slate-700"
                >
                  <div className="bg-[#F7F7F7] px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-[#777777] dark:bg-slate-800 dark:text-slate-300">
                    {row.label}
                  </div>
                  <div className="space-y-1.5 p-2.5">
                    <div className="flex items-start gap-2 rounded-xl bg-[#E8F9D4] px-2.5 py-1.5 text-xs font-bold text-[#2D6803]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#46A302]" />
                      <span>{row.correct}</span>
                    </div>
                    <div className="flex items-start gap-2 rounded-xl bg-[#FFDFE0] px-2.5 py-1.5 text-xs font-bold text-[#8F1D1D]">
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EA2B2B]" />
                      <span className="line-through">{row.trap}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Exemples concrets pro (audio + tap-to-translate) */}
          <section className="duo-card space-y-3 p-4 bg-white dark:bg-[#1B2B33]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black uppercase tracking-wide text-[#3C3C3C] dark:text-white">
                Exemples concrets pro
              </h2>
              <span className="text-[10px] font-black text-[#1899D6]">Tap-to-translate</span>
            </div>

            {activeChapter.interactiveExamples.map((ex, i) => {
              const isOpen = Boolean(revealedExamples[i]);
              return (
                <div
                  key={i}
                  className="rounded-2xl border-2 border-[#E5E5E5] bg-[#F8FAFC] p-3 space-y-2 dark:border-slate-700 dark:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs sm:text-sm font-black text-[#3C3C3C] dark:text-white leading-snug">
                      « <TapToTranslateText text={ex.en} /> »
                    </p>
                    <button
                      type="button"
                      onClick={() => speakExample(ex.en)}
                      aria-label="Écouter l'exemple"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6] active:scale-95"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-[11px] font-bold text-[#777777] dark:text-slate-400">
                    {ex.fr}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      sfx.play('tap');
                      setRevealedExamples((prev) => ({ ...prev, [i]: !prev[i] }));
                    }}
                    className="w-full rounded-xl border-2 border-[#84D8FF] bg-white px-3 py-2 text-left text-xs font-extrabold text-[#1899D6] dark:bg-slate-800"
                  >
                    {isOpen ? (
                      <span className="text-[#2D6803]">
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
          <div className="duo-card flex items-start gap-3 border-[#FFC800] bg-[#FFF8DC] p-3.5">
            <MiloMascot
              mood="thinking"
              size={64}
              interactive
              hintText={activeChapter.partMethodFr}
            />
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-1 text-[11px] font-black uppercase tracking-wider text-[#E07B00]">
                <Sparkles className="h-3.5 w-3.5" />
                L’astuce de Milo
              </div>
              <p className="text-xs font-bold leading-relaxed text-[#6E4900]">
                {activeChapter.miloTrapFr}
              </p>
            </div>
          </div>

          {/* 5. Mini-vérification interactive (2 questions éclair) */}
          {miniQuiz.length > 0 && (
            <section className="duo-card space-y-3.5 p-4 bg-white dark:bg-[#1B2B33]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-black uppercase tracking-wide text-[#3C3C3C] dark:text-white">
                  Mini-vérification éclair
                </h2>
                <span className="rounded-full bg-[#FFF3D6] px-2.5 py-0.5 text-[10px] font-black text-[#C76C00]">
                  {miniQuiz.length} Q
                </span>
              </div>

              {miniQuiz.map((q, qIdx) => {
                const picked = quizAnswers[qIdx];
                return (
                  <div key={qIdx} className="space-y-2 rounded-2xl border-2 border-[#E5E5E5] bg-[#FAFAFA] p-3">
                    <div className="text-xs sm:text-sm font-black text-[#3C3C3C]">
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
                            className={`min-h-[42px] w-full rounded-xl border-2 px-3 py-1.5 text-left text-xs font-black transition-colors ${
                              isCorrect
                                ? 'border-[#58CC02] bg-[#D7FFB8] text-[#2D6803]'
                                : isWrong
                                  ? 'border-[#FF4B4B] bg-[#FFDFE0] text-[#A51D1D]'
                                  : 'border-[#E5E5E5] bg-white text-[#3C3C3C] hover:border-[#84D8FF] dark:border-[#2B3E47] dark:bg-[#1B2B32] dark:text-[#F1F5F9]'
                            }`}
                          >
                            {choice}
                          </button>
                        );
                      })}
                    </div>
                    {picked !== undefined && (
                      <p className="text-[11px] font-bold text-[#555555]">{q.explanationFr}</p>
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
            className={`flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-b-[4px] px-4 text-xs font-black uppercase tracking-wider transition-transform ${
              isRead
                ? 'border-[#46A302] bg-[#E8F9D4] text-[#2D6803] cursor-default'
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
          <section className="duo-card space-y-2.5 p-4 bg-[#F7F7F7] dark:bg-[#1B2B33]">
            <h2 className="text-sm font-black uppercase tracking-wide text-[#3C3C3C] dark:text-white text-center">
              Passer à la pratique
            </h2>

            <button
              type="button"
              onClick={() => onOpenChapterVocab(activeChapter.unitId)}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-b-[4px] border-[#1899D6] bg-[#1CB0F6] px-4 text-xs font-black uppercase tracking-wider text-white transition-transform active:translate-y-[2px] active:border-b-2"
            >
              <BookOpen className="h-4 w-4" />
              Vocabulaire du chapitre
            </button>

            <button
              type="button"
              onClick={() => onStartGrammarDrill(activeChapter.grammarTag, activeChapter.titleFr)}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-b-[4px] border-[#46A302] bg-[#58CC02] px-4 text-xs font-black uppercase tracking-wider text-white transition-transform active:translate-y-[2px] active:border-b-2"
            >
              <Play className="h-4 w-4 fill-white" />
              Drill ciblé (5 Q)
            </button>

            <button
              type="button"
              onClick={() => onOpenChapterPath(activeChapter.unitId)}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-b-[4px] border-[#E07B00] bg-[#FF9600] px-4 text-xs font-black uppercase tracking-wider text-white transition-transform active:translate-y-[2px] active:border-b-2"
            >
              <Compass className="h-4 w-4" />
              Parcours associé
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
    <div className="mx-auto flex w-full max-w-md flex-col bg-white pb-28 dark:bg-[#131F24]">
      <TopAppBar
        userStats={userStats}
        onOpenStats={onOpenStats}
        onOpenSettings={onOpenSettings}
      />

      <main className="space-y-4 px-4 pt-4">
        <div className="duo-card flex items-center gap-3.5 border-[#84D8FF] bg-[#EAF7FF] p-4 dark:border-[#2B3E47] dark:bg-[#1B2B33]">
          <MiloMascot
            mood="thinking"
            size={76}
            interactive
            hintText="Lis un chapitre, réussis les 2 questions éclair et valide +15 XP !"
          />
          <div className="min-w-0">
            <h1 className="text-xl font-black tracking-tight text-[#3C3C3C] dark:text-white">
              Cours &amp; Chapitres
            </h1>
            <p className="mt-0.5 text-xs font-bold leading-snug text-[#555555] dark:text-slate-300">
              {completedIds.size}/14 chapitres lus · Mini-quiz &amp; exercices intégrés.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border-2 border-[#E5E5E5] bg-[#F7F7F7] p-1 dark:border-[#2B3E47] dark:bg-[#1B2B33]">
          <button
            type="button"
            onClick={() => setViewTab('chapters')}
            className={`min-h-[42px] rounded-xl text-xs font-black transition-all ${
              viewTab === 'chapters'
                ? 'border-2 border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]'
                : 'border-2 border-transparent text-[#777777]'
            }`}
          >
            14 Chapitres
          </button>
          <button
            type="button"
            onClick={() => setViewTab('methods')}
            className={`min-h-[42px] rounded-xl text-xs font-black transition-all ${
              viewTab === 'methods'
                ? 'border-2 border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]'
                : 'border-2 border-transparent text-[#777777]'
            }`}
          >
            Méthodes Parts 1–7
          </button>
        </div>

        {viewTab === 'chapters' ? (
          <div className="space-y-4">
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
                  className={`shrink-0 rounded-full border-2 px-3 py-1.5 text-xs font-black ${
                    sectionFilter === pill.id
                      ? 'border-[#1CB0F6] bg-[#DDF4FF] text-[#1899D6]'
                      : 'border-[#E5E5E5] bg-white text-[#777777] dark:border-[#2B3E47] dark:bg-[#1B2B32] dark:text-slate-300'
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
                    className="rounded-2xl border-b-[4px] px-4 py-3 text-white space-y-1.5"
                    style={{ backgroundColor: sec.color, borderBottomColor: sec.shadow }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-black leading-tight">{sec.titleFr}</h2>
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
                          className="duo-card flex w-full items-center gap-3 p-3.5 text-left bg-white dark:bg-[#1B2B33]"
                        >
                          <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-black text-white shadow-[0_3px_0_rgba(0,0,0,0.18)]"
                            style={{ backgroundColor: done ? '#58CC02' : ch.color }}
                          >
                            {done ? <Check className="h-5 w-5 stroke-[3]" /> : ch.code}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-black text-[#3C3C3C] dark:text-white">
                              {ch.titleFr}
                            </div>
                            <div className="truncate text-[11px] font-bold text-[#777777] dark:text-slate-400">
                              {ch.subtitleFr} · {ch.pointsGainFr}
                            </div>
                          </div>
                          <ChevronRight className="h-5 w-5 shrink-0 text-[#94A3B8]" />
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
              <article key={pm.part} className="duo-card overflow-hidden bg-white dark:bg-[#1B2B33]">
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
                  <p className="text-xs sm:text-sm font-bold leading-relaxed text-[#3C3C3C] dark:text-slate-100">
                    {pm.methodFr}
                  </p>
                  <div className="rounded-xl bg-[#DDF4FF] px-3 py-2 text-xs font-extrabold text-[#1899D6]">
                    Astuce : {pm.tipFr}
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartPartDrill(pm.part)}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border-b-[4px] px-4 text-xs font-black uppercase tracking-wider text-white transition-transform active:translate-y-[2px] active:border-b-2"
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
