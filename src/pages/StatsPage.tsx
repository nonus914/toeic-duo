import React, { useEffect, useState } from 'react';
import { ArrowLeft, Award, Calendar, Download, Flame, Settings, Target, TrendingUp, Zap } from 'lucide-react';
import { db, ensureUserStats } from '../db/database';
import { downloadBackup } from '../db/backup';
import { getGrammarMastery } from '../engine/fsrs';
import { getTotalCefr } from '../engine/scoring';
import { isNodeCompleted } from '../engine/pathLock';
import {
  buildLast30DaysGrid,
  getDaysUntilExam,
  getRecommendedDailyPace,
  type CalendarDayCell,
} from '../engine/examCountdown';
import type {
  GrammarMasteryStat,
  GrammarTag,
  PartAccuracyStat,
  SessionRecord,
  ToeicPart,
  UserStatsRecord,
} from '../types/toeic';
import { AppIcon } from '../components/ui/AppIcon';
import { ChunkyButton } from '../components/ui/ChunkyButton';
import { ProgressBar } from '../components/ui/ProgressBar';

export interface StatsPageProps {
  onOpenSettings: () => void;
  onStartGrammarDrill?: (tag: GrammarTag, labelFr: string) => void;
  onClose?: () => void;
  refreshKey?: number;
}

const ALL_PARTS: ToeicPart[] = [1, 2, 3, 4, 5, 6, 7];

const PART_NAMES: Record<ToeicPart, string> = {
  1: 'Photos',
  2: 'Q-R Audio',
  3: 'Dialogues',
  4: 'Exposés',
  5: 'Phrases',
  6: 'Textes',
  7: 'Lecture',
};

export const StatsPage: React.FC<StatsPageProps> = ({
  onOpenSettings,
  onStartGrammarDrill,
  onClose,
  refreshKey = 0,
}) => {
  const [stats, setStats] = useState<UserStatsRecord | null>(null);
  const [partStats, setPartStats] = useState<PartAccuracyStat[]>([]);
  const [topPriorities, setTopPriorities] = useState<GrammarMasteryStat[]>([]);
  const [recentSessions, setRecentSessions] = useState<SessionRecord[]>([]);
  const [calendarDays, setCalendarDays] = useState<CalendarDayCell[]>([]);
  const [selectedDay, setSelectedDay] = useState<CalendarDayCell | null>(null);
  const [globalAccuracy, setGlobalAccuracy] = useState<number>(0);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const [userStats, reviews, sessions, grammar, activities] = await Promise.all([
        ensureUserStats(),
        db.reviews.toArray(),
        db.sessions.orderBy('startedAt').reverse().limit(12).toArray(),
        getGrammarMastery(),
        db.dailyActivity.toArray(),
      ]);
      if (!active) return;
      setCalendarDays(buildLast30DaysGrid(activities));
      const sortedPriorities = [...grammar]
        .sort((a, b) => a.accuracyPct - b.accuracyPct)
        .slice(0, 3);
      setTopPriorities(sortedPriorities);

      const byPart: PartAccuracyStat[] = ALL_PARTS.map((part) => {
        const subset = reviews.filter((r) => r.part === part);
        const correct = subset.filter((r) => r.isCorrect).length;
        return {
          part,
          totalReviews: subset.length,
          correctReviews: correct,
          accuracyPct: subset.length > 0 ? Math.round((correct / subset.length) * 100) : 0,
        };
      });

      const totalRev = reviews.length;
      const totalOk = reviews.filter((r) => r.isCorrect).length;

      setStats(userStats);
      setPartStats(byPart);
      setGlobalAccuracy(totalRev > 0 ? Math.round((totalOk / totalRev) * 100) : 0);
      setRecentSessions(sessions);
    })();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const latestExam = recentSessions.find(
    (s) => s.mode === 'exam' && s.status === 'completed' && s.totalScore != null,
  );
  const estimatedScore =
    latestExam?.totalScore ?? (globalAccuracy > 0 ? Math.round(10 + (globalAccuracy / 100) * 980) : null);
  const dailyPct = stats
    ? Math.min(100, Math.round((stats.xpToday / Math.max(1, stats.dailyGoalXp)) * 100))
    : 0;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-5 bg-white px-4 pb-28 pt-safe dark:bg-[#131F24]">
      <header className="mt-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Retour"
              className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-[#E5E5E5] bg-white text-[#777777] shadow-[0_3px_0_#E5E5E5] active:translate-y-[2px] dark:border-[#2B3E47] dark:bg-[#1B2B32] dark:text-slate-200 dark:shadow-[0_3px_0_#0D161A]"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#3C3C3C] dark:text-white">
              Statistiques
            </h1>
            <p className="text-xs font-bold text-[#777777] dark:text-slate-400">
              Ton profil & ta progression TOEIC
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Ouvrir les réglages"
          className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#E5E5E5] bg-white text-[#777777] shadow-[0_3px_0_#E5E5E5] transition-transform active:translate-y-[2px] active:shadow-[0_1px_0_#E5E5E5] dark:border-[#2B3E47] dark:bg-[#1B2B33] dark:text-slate-200 dark:shadow-[0_3px_0_#0F191E]"
        >
          <Settings className="h-5 w-5" />
        </button>
      </header>

      {/* 2x2 Duolingo profile cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="duo-card flex items-center gap-3 p-4">
          <Flame className="h-8 w-8 shrink-0 fill-[#FF9600] text-[#FF9600]" />
          <div>
            <div className="font-mono text-xl font-black text-[#3C3C3C] dark:text-white">
              {stats?.streakDays ?? 0}
            </div>
            <div className="text-xs font-bold text-[#777777] dark:text-slate-400">Série</div>
          </div>
        </div>

        <div className="duo-card flex items-center gap-3 p-4">
          <Zap className="h-8 w-8 shrink-0 fill-[#1CB0F6] text-[#1CB0F6]" />
          <div>
            <div className="font-mono text-xl font-black text-[#3C3C3C] dark:text-white">
              {stats?.xpTotal ?? 0}
            </div>
            <div className="text-xs font-bold text-[#777777] dark:text-slate-400">XP total</div>
          </div>
        </div>

        <div className="duo-card flex items-center gap-3 p-4">
          <Award className="h-8 w-8 shrink-0 text-[#FFC800]" />
          <div>
            <div className="font-mono text-xl font-black text-[#3C3C3C] dark:text-white">
              {estimatedScore !== null ? `${estimatedScore}` : '—'}
            </div>
            <div className="text-xs font-bold text-[#777777] dark:text-slate-400">
              Score /990
            </div>
          </div>
        </div>

        <div className="duo-card flex items-center gap-3 p-4">
          <TrendingUp className="h-8 w-8 shrink-0 text-[#58CC02]" />
          <div>
            <div className="font-mono text-xl font-black text-[#3C3C3C] dark:text-white">
              {globalAccuracy}%
            </div>
            <div className="text-xs font-bold text-[#777777] dark:text-slate-400">Précision</div>
          </div>
        </div>
      </div>

      {/* L/R breakdown + 3 profitable priorities + 1-click backup reminder */}
      <section className="duo-card space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-black text-[#3C3C3C] dark:text-white">
            Tes 3 chantiers les plus rentables
          </h2>
          {estimatedScore !== null && (
            <span className="font-mono text-[10px] font-black text-[#1899D6]">
              L {latestExam?.listeningScore ?? Math.round(estimatedScore / 2)}/495 · R{' '}
              {latestExam?.readingScore ?? Math.round(estimatedScore / 2)}/495
            </span>
          )}
        </div>
        <div className="space-y-2">
          {topPriorities.map((item) => (
            <div
              key={item.tag}
              className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2"
            >
              <div className="min-w-0">
                <div className="truncate text-xs font-black text-[#3C3C3C]">{item.labelFr}</div>
                <div className="text-[10px] font-bold text-[#777777]">
                  {item.totalReviews > 0 ? `${item.accuracyPct}% réussite` : 'À lancer en priorité'}
                </div>
              </div>
              {onStartGrammarDrill && (
                <button
                  type="button"
                  onClick={() => onStartGrammarDrill(item.tag, item.shortFr)}
                  className="min-h-[36px] shrink-0 rounded-xl border-b-[3px] border-[#46A302] bg-[#58CC02] px-3 text-[11px] font-black text-white"
                >
                  Travailler
                </button>
              )}
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            void downloadBackup().then((name) => setBackupMsg(`Exporté : ${name}`));
          }}
          className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#84D8FF] bg-[#EAF7FF] px-3 text-xs font-black text-[#1899D6]"
        >
          <Download className="h-4 w-4" />
          Sauvegarder / Transférer (.json)
        </button>
        {backupMsg && <p className="text-center text-[11px] font-bold text-[#46A302]">{backupMsg}</p>}
      </section>

      {/* Exam Countdown J-XX card */}
      {(() => {
        const daysLeft = getDaysUntilExam(stats?.examDate);
        if (daysLeft === null) return null;
        const completedCount = Object.keys(stats?.completedNodes ?? {}).filter((id) =>
          isNodeCompleted(stats?.completedNodes ?? {}, id),
        ).length;
        const pace = getRecommendedDailyPace(daysLeft, completedCount, 56);
        return (
          <section
            data-testid="stats-countdown-card"
            className="duo-card flex items-center justify-between gap-3 border-[#1CB0F6] bg-[#EAF7FF] p-4 dark:border-[#1899D6] dark:bg-[#132C3A]"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#1899D6] dark:text-[#7ED6FF]">
                <Calendar className="h-4 w-4 shrink-0" />
                Objectif TOEIC
              </div>
              <div className="mt-0.5 text-sm font-black text-[#3C3C3C] dark:text-white">
                {pace.labelFr}
              </div>
              <div className="text-[11px] font-bold text-[#666666] dark:text-slate-300">
                {pace.remainingNodes} leçons restantes
              </div>
            </div>
            <div className="shrink-0 rounded-2xl bg-[#1CB0F6] px-3.5 py-2 text-center font-mono text-lg font-black text-white shadow-[0_3px_0_#1899D6]">
              {daysLeft === 0 ? 'J-0' : `J-${daysLeft}`}
            </div>
          </section>
        );
      })()}

      {/* 30-day activity calendar */}
      <section data-testid="stats-calendar-30d" className="duo-card space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AppIcon name="flame" size={18} />
            <h2 className="text-sm font-black text-[#3C3C3C] dark:text-white">
              Calendrier 30 jours
            </h2>
          </div>
          {selectedDay && (
            <span className="font-mono text-[10px] font-black text-[#1899D6]">
              {selectedDay.labelShort} ·{' '}
              {selectedDay.frozenUsed ? 'Gelé' : `${selectedDay.xpEarned} XP`}
            </span>
          )}
        </div>
        <div className="grid grid-cols-10 gap-1.5">
          {calendarDays.map((cell) => {
            const bgClass = cell.frozenUsed
              ? 'bg-[#84D8FF] border-[#1CB0F6]'
              : cell.intensity === 4
                ? 'bg-[#46A302] border-[#357E00]'
                : cell.intensity === 3
                  ? 'bg-[#58CC02] border-[#46A302]'
                  : cell.intensity === 2
                    ? 'bg-[#A5ED6E] border-[#7BD437]'
                    : cell.intensity === 1
                      ? 'bg-[#D7FFB8] border-[#A5ED6E]'
                      : 'bg-[#F0F0F0] border-[#E0E0E0] dark:bg-[#233239] dark:border-[#2B3E47]';
            return (
              <button
                key={cell.date}
                type="button"
                onClick={() => setSelectedDay(cell)}
                aria-label={`${cell.labelShort} : ${cell.frozenUsed ? 'protégé par un gel' : `${cell.xpEarned} XP`}`}
                className={`aspect-square w-full rounded-md border transition-transform active:scale-90 ${bgClass} ${
                  cell.isToday ? 'ring-2 ring-[#FFC800] ring-offset-1' : ''
                }`}
              />
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold text-[#777777]">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#84D8FF] border border-[#1CB0F6]" />
            Jour gelé
          </span>
          <div className="flex items-center gap-1">
            <span>Moins</span>
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#F0F0F0] border border-[#E0E0E0]" />
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#D7FFB8]" />
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#A5ED6E]" />
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#58CC02]" />
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#46A302]" />
            <span>Plus</span>
          </div>
        </div>
      </section>

      {/* Daily goal with glossy thick progress bar */}
      <section className="duo-card p-4">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-[#58CC02]" />
            <h2 className="text-base font-black text-[#3C3C3C] dark:text-white">
              Objectif du jour
            </h2>
          </div>
          <span className="font-mono text-xs font-black text-[#777777] dark:text-slate-300">
            {stats?.xpToday ?? 0} / {stats?.dailyGoalXp ?? 50} XP
          </span>
        </div>
        <ProgressBar
          value={dailyPct}
          color={dailyPct >= 100 ? 'gold' : 'green'}
          height="lg"
          label="Objectif quotidien"
        />
      </section>

      {/* Level badge when exam completed */}
      {latestExam?.totalScore != null && (
        <section className="duo-card flex items-center justify-between p-4">
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-[#777777]">
              Dernier Examen Blanc
            </div>
            <div className="font-mono text-2xl font-black text-[#3C3C3C] dark:text-white">
              {latestExam.totalScore} / 990
            </div>
          </div>
          <span className="rounded-2xl bg-[#58CC02] px-4 py-2 font-mono text-base font-black text-white shadow-[0_3px_0_#46A302]">
            {getTotalCefr(latestExam.totalScore)}
          </span>
        </section>
      )}

      {/* Accuracy by Part 1–7 */}
      <section className="duo-card p-4">
        <h2 className="mb-3.5 text-base font-black text-[#3C3C3C] dark:text-white">
          Précision par Part
        </h2>
        <div className="space-y-3.5">
          {partStats.map((item) => (
            <div key={item.part} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span className="text-[#3C3C3C] dark:text-slate-200">
                  Part {item.part} · {PART_NAMES[item.part]}
                </span>
                <span className="font-mono text-[#777777] dark:text-slate-400">
                  {item.totalReviews > 0 ? `${item.accuracyPct}%` : '—'}
                </span>
              </div>
              <ProgressBar
                value={item.accuracyPct}
                color={item.part <= 4 ? 'blue' : 'orange'}
                height="md"
                label={`Précision Part ${item.part}`}
              />
            </div>
          ))}
        </div>
      </section>

      <ChunkyButton variant="ghost" fullWidth onClick={onOpenSettings}>
        <Settings className="h-4 w-4" />
        Réglages & Thème sombre
      </ChunkyButton>
    </div>
  );
};
