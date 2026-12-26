import React, { useEffect, useState } from 'react';
import { ArrowLeft, Award, Flame, Settings, Target, TrendingUp, Zap } from 'lucide-react';
import { db, ensureUserStats } from '../db/database';
import { getTotalCefr } from '../engine/scoring';
import type { PartAccuracyStat, SessionRecord, ToeicPart, UserStatsRecord } from '../types/toeic';
import { ChunkyButton } from '../components/ui/ChunkyButton';
import { ProgressBar } from '../components/ui/ProgressBar';

export interface StatsPageProps {
  onOpenSettings: () => void;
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

export const StatsPage: React.FC<StatsPageProps> = ({ onOpenSettings, onClose, refreshKey = 0 }) => {
  const [stats, setStats] = useState<UserStatsRecord | null>(null);
  const [partStats, setPartStats] = useState<PartAccuracyStat[]>([]);
  const [recentSessions, setRecentSessions] = useState<SessionRecord[]>([]);
  const [globalAccuracy, setGlobalAccuracy] = useState<number>(0);

  useEffect(() => {
    let active = true;
    (async () => {
      const [userStats, reviews, sessions] = await Promise.all([
        ensureUserStats(),
        db.reviews.toArray(),
        db.sessions.orderBy('startedAt').reverse().limit(12).toArray(),
      ]);
      if (!active) return;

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
              className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-[#E5E5E5] bg-white text-[#777777] shadow-[0_3px_0_#E5E5E5] active:translate-y-[2px]"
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
