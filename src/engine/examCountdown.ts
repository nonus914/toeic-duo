import { daysBetweenLocalDates, getLocalDateKey } from '../db/database';
import type { DailyActivityRecord } from '../types/toeic';

export function getDaysUntilExam(
  examDate: string | null | undefined,
  now: Date = new Date(),
): number | null {
  if (!examDate || !/^\d{4}-\d{2}-\d{2}$/.test(examDate)) return null;
  const todayKey = getLocalDateKey(now);
  const diff = daysBetweenLocalDates(todayKey, examDate);
  return diff >= 0 ? diff : null;
}

export interface DailyPaceRecommendation {
  lessonsPerDay: number;
  remainingNodes: number;
  labelFr: string;
}

export function getRecommendedDailyPace(
  daysLeft: number,
  completedNodesCount: number,
  totalNodes = 56,
): DailyPaceRecommendation {
  const remainingNodes = Math.max(0, totalNodes - completedNodesCount);
  if (remainingNodes === 0) {
    return {
      lessonsPerDay: 0,
      remainingNodes: 0,
      labelFr: 'Parcours terminé — place aux examens blancs !',
    };
  }
  const safeDays = Math.max(1, daysLeft);
  const lessonsPerDay = Math.max(1, Math.ceil(remainingNodes / safeDays));
  const labelFr =
    lessonsPerDay === 1
      ? '1 leçon / jour conseillée'
      : `${lessonsPerDay} leçons / jour conseillées`;
  return { lessonsPerDay, remainingNodes, labelFr };
}

export interface CalendarDayCell {
  date: string;
  labelShort: string;
  xpEarned: number;
  questionsAnswered: number;
  frozenUsed: boolean;
  intensity: 0 | 1 | 2 | 3 | 4;
  isToday: boolean;
}

export function buildLast30DaysGrid(
  activities: DailyActivityRecord[],
  now: Date = new Date(),
): CalendarDayCell[] {
  const map = new Map<string, DailyActivityRecord>();
  for (const act of activities) {
    map.set(act.date, act);
  }

  const todayKey = getLocalDateKey(now);
  const cells: CalendarDayCell[] = [];

  for (let offset = 29; offset >= 0; offset -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const key = getLocalDateKey(d);
    const act = map.get(key);
    const xp = act?.xpEarned ?? 0;
    const questions = act?.questionsAnswered ?? 0;
    const frozenUsed = Boolean(act?.frozenUsed);

    let intensity: 0 | 1 | 2 | 3 | 4 = 0;
    if (xp >= 100) intensity = 4;
    else if (xp >= 50) intensity = 3;
    else if (xp >= 20) intensity = 2;
    else if (xp > 0) intensity = 1;

    const labelShort = `${d.getDate()}/${d.getMonth() + 1}`;
    cells.push({
      date: key,
      labelShort,
      xpEarned: xp,
      questionsAnswered: questions,
      frozenUsed,
      intensity,
      isToday: key === todayKey,
    });
  }

  return cells;
}
