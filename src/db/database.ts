import Dexie, { type EntityTable } from 'dexie';
import {
  ETS_THEMES,
  type CardRecord,
  type DailyActivityRecord,
  type DailyQuestsRecord,
  type EtsThemeId,
  type ExplainCacheRecord,
  type ReviewRecord,
  type SessionRecord,
  type UserStatsRecord,
} from '../types/toeic';

export class ToeicMasterDB extends Dexie {
  cards!: EntityTable<CardRecord, 'questionId'>;
  reviews!: EntityTable<ReviewRecord, 'id'>;
  sessions!: EntityTable<SessionRecord, 'id'>;
  explainCache!: EntityTable<ExplainCacheRecord, 'cacheKey'>;
  userStats!: EntityTable<UserStatsRecord, 'id'>;
  dailyActivity!: EntityTable<DailyActivityRecord, 'date'>;
  dailyQuests!: EntityTable<DailyQuestsRecord, 'date'>;

  constructor(name = 'ToeicMasterDB') {
    super(name);
    this.version(1).stores({
      cards: 'questionId, part, theme, grammarTag, due, isLeech, suspended',
      reviews: '++id, questionId, part, grammarTag, reviewedAt, mode',
      sessions: '++id, mode, status, startedAt, completedAt',
      explainCache: 'cacheKey, questionId, createdAt',
      userStats: 'id',
    });
    this.version(2).stores({
      cards: 'questionId, part, theme, grammarTag, due, isLeech, suspended',
      reviews: '++id, questionId, part, grammarTag, reviewedAt, mode',
      sessions: '++id, mode, status, startedAt, completedAt',
      explainCache: 'cacheKey, questionId, createdAt',
      userStats: 'id',
      dailyActivity: 'date',
      dailyQuests: 'date',
    });
  }
}

export const db = new ToeicMasterDB();

export const DEFAULT_DAILY_GOAL_XP = 50;

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function daysBetweenLocalDates(fromKey: string, toKey: string): number {
  const from = parseLocalDateKey(fromKey);
  const to = parseLocalDateKey(toKey);
  const diffMs = to.getTime() - from.getTime();
  return Math.round(diffMs / 86_400_000);
}

function getYesterdayDateKey(now: Date = new Date()): string {
  const prev = new Date(now);
  prev.setDate(prev.getDate() - 1);
  return getLocalDateKey(prev);
}

export function createDefaultUserStats(now: Date = new Date()): UserStatsRecord {
  const allThemes: EtsThemeId[] = ETS_THEMES.map((t) => t.id);
  return {
    id: 'singleton',
    xpTotal: 0,
    xpToday: 0,
    dailyGoalXp: DEFAULT_DAILY_GOAL_XP,
    streakDays: 0,
    lastActiveDate: getLocalDateKey(now),
    themePreference: 'light',
    sfxEnabled: true,
    apiToken: '',
    completedNodes: {},
    unlockedThemes: allThemes,
    streakFreezes: 0,
    xpBoostUntil: null,
    shieldHearts: 0,
    openedChests: {},
    examDate: null,
    lastFreezeToastDate: null,
    muteSpeakingUntil: null,
    storagePersisted: false,
    updatedAt: now.getTime(),
  };
}

export async function ensureUserStats(
  database: ToeicMasterDB = db,
  now: Date = new Date(),
): Promise<UserStatsRecord> {
  const existing = await database.userStats.get('singleton');
  const today = getLocalDateKey(now);

  if (!existing) {
    const initial = createDefaultUserStats(now);
    await database.userStats.put(initial);
    return initial;
  }

  // Roll daily XP counter and apply automatic Streak Freeze when a single day was missed
  if (existing.lastActiveDate !== today) {
    const yesterday = getYesterdayDateKey(now);
    const gap = daysBetweenLocalDates(existing.lastActiveDate, today);

    let nextStreak = existing.streakDays;
    let nextFreezes = existing.streakFreezes ?? 0;
    let nextLastActive = existing.lastActiveDate;
    let nextFreezeToastDate = existing.lastFreezeToastDate ?? null;

    if (gap === 2 && existing.streakDays > 0 && nextFreezes >= 1) {
      nextFreezes -= 1;
      nextLastActive = yesterday;
      nextFreezeToastDate = today;
      const prevAct = await database.dailyActivity.get(yesterday);
      await database.dailyActivity.put({
        date: yesterday,
        xpEarned: prevAct?.xpEarned ?? 0,
        questionsAnswered: prevAct?.questionsAnswered ?? 0,
        frozenUsed: true,
      });
    } else if (gap >= 2) {
      nextStreak = 0;
    }

    const updated: UserStatsRecord = {
      ...existing,
      xpToday: 0,
      streakDays: nextStreak,
      streakFreezes: nextFreezes,
      lastActiveDate: nextLastActive,
      lastFreezeToastDate: nextFreezeToastDate,
      updatedAt: now.getTime(),
    };
    await database.userStats.put(updated);
    return updated;
  }

  return existing;
}

export async function requestPersistentStorage(database: ToeicMasterDB = db): Promise<boolean> {
  let persisted = false;

  if (typeof navigator !== 'undefined' && navigator.storage) {
    try {
      if (typeof navigator.storage.persisted === 'function') {
        persisted = await navigator.storage.persisted();
      }
      if (!persisted && typeof navigator.storage.persist === 'function') {
        persisted = await navigator.storage.persist();
      }
    } catch {
      persisted = false;
    }
  }

  const stats = await ensureUserStats(database);
  await database.userStats.put({
    ...stats,
    storagePersisted: persisted,
    updatedAt: Date.now(),
  });

  return persisted;
}

export async function recordXpAndStreak(
  xpDelta: number,
  database: ToeicMasterDB = db,
  now: Date = new Date(),
  questionsDelta = 0,
): Promise<UserStatsRecord> {
  const today = getLocalDateKey(now);
  const yesterday = getYesterdayDateKey(now);
  const current = await ensureUserStats(database, now);

  const safeDelta = Math.max(0, Math.round(xpDelta));
  const safeQuestions = Math.max(0, Math.round(questionsDelta));
  let nextStreak = current.streakDays;
  let nextXpToday = current.xpToday;

  if (current.lastActiveDate !== today) {
    nextXpToday = 0;
    if (safeDelta > 0) {
      nextStreak = current.lastActiveDate === yesterday ? current.streakDays + 1 : 1;
    }
  } else if (safeDelta > 0 && current.streakDays === 0) {
    nextStreak = 1;
  }

  const updated: UserStatsRecord = {
    ...current,
    xpTotal: current.xpTotal + safeDelta,
    xpToday: nextXpToday + safeDelta,
    streakDays: nextStreak,
    lastActiveDate: safeDelta > 0 ? today : current.lastActiveDate,
    updatedAt: now.getTime(),
  };

  await database.userStats.put(updated);

  if (safeDelta > 0 || safeQuestions > 0) {
    const prevAct = await database.dailyActivity.get(today);
    await database.dailyActivity.put({
      date: today,
      xpEarned: (prevAct?.xpEarned ?? 0) + safeDelta,
      questionsAnswered: (prevAct?.questionsAnswered ?? 0) + safeQuestions,
      frozenUsed: prevAct?.frozenUsed,
    });
  }

  return updated;
}

export async function saveNodeCompletion(
  nodeId: string,
  scorePct: number,
  database: ToeicMasterDB = db
): Promise<UserStatsRecord> {
  const current = await ensureUserStats(database);
  const clamped = Math.max(0, Math.min(100, Math.round(scorePct)));
  const previousBest = current.completedNodes[nodeId] ?? -1;

  const updated: UserStatsRecord = {
    ...current,
    completedNodes: {
      ...current.completedNodes,
      [nodeId]: Math.max(previousBest, clamped),
    },
    updatedAt: Date.now(),
  };

  await database.userStats.put(updated);
  return updated;
}

export async function unlockUnitTheme(
  theme: EtsThemeId,
  database: ToeicMasterDB = db
): Promise<UserStatsRecord> {
  const current = await ensureUserStats(database);
  const existing = current.unlockedUnits ?? [];
  if (existing.includes(theme)) return current;

  const updated: UserStatsRecord = {
    ...current,
    unlockedUnits: [...existing, theme],
    updatedAt: Date.now(),
  };
  await database.userStats.put(updated);
  return updated;
}

export async function incrementDailyRoutine(
  kind: 'vocab' | 'path' | 'fsrs',
  delta = 1,
  database: ToeicMasterDB = db,
  now: Date = new Date()
): Promise<UserStatsRecord> {
  const today = getLocalDateKey(now);
  const current = await ensureUserStats(database);
  const existing =
    current.dailyRoutine && current.dailyRoutine.date === today
      ? current.dailyRoutine
      : {
          date: today,
          vocabReviewed: 0,
          pathLessonsCompleted: 0,
          fsrsReviewed: 0,
          bonusClaimed: false,
        };

  const next = {
    ...existing,
    vocabReviewed: existing.vocabReviewed + (kind === 'vocab' ? delta : 0),
    pathLessonsCompleted: existing.pathLessonsCompleted + (kind === 'path' ? delta : 0),
    fsrsReviewed: existing.fsrsReviewed + (kind === 'fsrs' ? delta : 0),
  };

  const allDone =
    next.vocabReviewed >= 10 && next.pathLessonsCompleted >= 1 && next.fsrsReviewed >= 5;
  let bonusXp = 0;
  if (allDone && !next.bonusClaimed) {
    next.bonusClaimed = true;
    bonusXp = 50;
  }

  const updated: UserStatsRecord = {
    ...current,
    dailyRoutine: next,
    updatedAt: now.getTime(),
  };
  await database.userStats.put(updated);

  if (bonusXp > 0) {
    return recordXpAndStreak(bonusXp, database, now);
  }
  return updated;
}

export async function markCourseChapterCompleted(
  chapterId: string,
  database: ToeicMasterDB = db,
  now: Date = new Date()
): Promise<UserStatsRecord> {
  const current = await ensureUserStats(database);
  const existing = current.completedCourseIds ?? [];
  if (existing.includes(chapterId)) return current;

  const updated: UserStatsRecord = {
    ...current,
    completedCourseIds: [...existing, chapterId],
    updatedAt: now.getTime(),
  };
  await database.userStats.put(updated);
  return recordXpAndStreak(15, database, now);
}

export async function markStoryCompleted(
  storyId: string,
  xpBonus = 25,
  database: ToeicMasterDB = db,
  now: Date = new Date()
): Promise<UserStatsRecord> {
  const current = await ensureUserStats(database);
  const existing = current.completedStoryIds ?? [];
  if (existing.includes(storyId)) return current;

  const updated: UserStatsRecord = {
    ...current,
    completedStoryIds: [...existing, storyId],
    updatedAt: now.getTime(),
  };
  await database.userStats.put(updated);
  return recordXpAndStreak(xpBonus, database, now);
}

export async function updateUserSettings(
  patch: Partial<
    Pick<
      UserStatsRecord,
      'themePreference' | 'sfxEnabled' | 'apiToken' | 'dailyGoalXp' | 'examDate' | 'lastFreezeToastDate' | 'muteSpeakingUntil'
    >
  >,
  database: ToeicMasterDB = db
): Promise<UserStatsRecord> {
  const current = await ensureUserStats(database);
  const updated: UserStatsRecord = {
    ...current,
    ...patch,
    updatedAt: Date.now(),
  };
  await database.userStats.put(updated);
  return updated;
}

export async function resetAllProgress(database: ToeicMasterDB = db): Promise<UserStatsRecord> {
  const fresh = createDefaultUserStats();
  await database.transaction(
    'rw',
    [
      database.cards,
      database.reviews,
      database.sessions,
      database.explainCache,
      database.userStats,
      database.dailyActivity,
      database.dailyQuests,
    ],
    async () => {
      await Promise.all([
        database.cards.clear(),
        database.reviews.clear(),
        database.sessions.clear(),
        database.explainCache.clear(),
        database.userStats.clear(),
        database.dailyActivity.clear(),
        database.dailyQuests.clear(),
      ]);
      await database.userStats.put(fresh);
    }
  );

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.clear();
    }
  } catch {
    // Ignore storage errors (e.g., private browsing or non-browser tests)
  }

  return fresh;
}
