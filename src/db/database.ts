import Dexie, { type EntityTable } from 'dexie';
import {
  ETS_THEMES,
  type CardRecord,
  type DailyActivityRecord,
  type DailyQuestsRecord,
  type EtsThemeId,
  type ExplainCacheRecord,
  type GrammarBlitzBankId,
  type GrammarBlitzHistoryRecord,
  type ReviewRecord,
  type SessionRecord,
  type UserStatsRecord,
  type VocabPlaylistRecord,
  type VocabStatus,
  type VocabStatusRecord,
} from '../types/toeic';

export class ToeicMasterDB extends Dexie {
  cards!: EntityTable<CardRecord, 'questionId'>;
  reviews!: EntityTable<ReviewRecord, 'id'>;
  sessions!: EntityTable<SessionRecord, 'id'>;
  explainCache!: EntityTable<ExplainCacheRecord, 'cacheKey'>;
  userStats!: EntityTable<UserStatsRecord, 'id'>;
  dailyActivity!: EntityTable<DailyActivityRecord, 'date'>;
  dailyQuests!: EntityTable<DailyQuestsRecord, 'date'>;
  vocabStatus!: EntityTable<VocabStatusRecord, 'wordId'>;
  grammarBlitzHistory!: EntityTable<GrammarBlitzHistoryRecord, 'questionId'>;
  vocabPlaylists!: EntityTable<VocabPlaylistRecord, 'id'>;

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
    this.version(3).stores({
      cards: 'questionId, part, theme, grammarTag, due, isLeech, suspended',
      reviews: '++id, questionId, part, grammarTag, reviewedAt, mode',
      sessions: '++id, mode, status, startedAt, completedAt',
      explainCache: 'cacheKey, questionId, createdAt',
      userStats: 'id',
      dailyActivity: 'date',
      dailyQuests: 'date',
      vocabStatus: 'wordId, status, updatedAt',
      grammarBlitzHistory: 'questionId, bank, lastSeenAt, lastCorrect',
    });
    this.version(4).stores({
      cards: 'questionId, part, theme, grammarTag, due, isLeech, suspended',
      reviews: '++id, questionId, part, grammarTag, reviewedAt, mode',
      sessions: '++id, mode, status, startedAt, completedAt',
      explainCache: 'cacheKey, questionId, createdAt',
      userStats: 'id',
      dailyActivity: 'date',
      dailyQuests: 'date',
      vocabStatus: 'wordId, status, updatedAt',
      grammarBlitzHistory: 'questionId, bank, lastSeenAt, lastCorrect',
      vocabPlaylists: 'id, name, createdAt, updatedAt',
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
  if (!key || typeof key !== 'string') {
    return new Date();
  }
  const parts = key.split('-').map(Number);
  const y = parts[0];
  const m = parts[1];
  const d = parts[2];
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) {
    return new Date();
  }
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

  // Normalize legacy v1/partial records so newer fields always have safe defaults
  const defaults = createDefaultUserStats(now);
  const normalized: UserStatsRecord = {
    ...defaults,
    ...existing,
    id: 'singleton',
    xpTotal: Number.isFinite(existing.xpTotal) ? existing.xpTotal : defaults.xpTotal,
    xpToday: Number.isFinite(existing.xpToday) ? existing.xpToday : defaults.xpToday,
    dailyGoalXp: Number.isFinite(existing.dailyGoalXp)
      ? existing.dailyGoalXp
      : defaults.dailyGoalXp,
    streakDays: Number.isFinite(existing.streakDays) ? existing.streakDays : defaults.streakDays,
    lastActiveDate:
      typeof existing.lastActiveDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(existing.lastActiveDate)
        ? existing.lastActiveDate
        : today,
    themePreference: existing.themePreference ?? defaults.themePreference,
    sfxEnabled: typeof existing.sfxEnabled === 'boolean' ? existing.sfxEnabled : defaults.sfxEnabled,
    completedNodes:
      existing.completedNodes && typeof existing.completedNodes === 'object'
        ? existing.completedNodes
        : {},
    unlockedThemes: Array.isArray(existing.unlockedThemes)
      ? existing.unlockedThemes
      : defaults.unlockedThemes,
    unlockedUnits: Array.isArray(existing.unlockedUnits) ? existing.unlockedUnits : [],
    completedCourseIds: Array.isArray(existing.completedCourseIds)
      ? existing.completedCourseIds
      : [],
    completedStoryIds: Array.isArray(existing.completedStoryIds) ? existing.completedStoryIds : [],
    openedChests:
      existing.openedChests && typeof existing.openedChests === 'object'
        ? existing.openedChests
        : {},
    streakFreezes: Number.isFinite(existing.streakFreezes) ? existing.streakFreezes : 0,
    shieldHearts: Number.isFinite(existing.shieldHearts) ? existing.shieldHearts : 0,
    xpBoostUntil: existing.xpBoostUntil ?? null,
    examDate: existing.examDate ?? null,
    lastFreezeToastDate: existing.lastFreezeToastDate ?? null,
    muteSpeakingUntil: existing.muteSpeakingUntil ?? null,
  };

  // Roll daily XP counter and apply automatic Streak Freeze when a single day was missed
  if (normalized.lastActiveDate !== today) {
    const yesterday = getYesterdayDateKey(now);
    const gap = daysBetweenLocalDates(normalized.lastActiveDate, today);

    let nextStreak = normalized.streakDays;
    let nextFreezes = normalized.streakFreezes ?? 0;
    let nextLastActive = normalized.lastActiveDate;
    let nextFreezeToastDate = normalized.lastFreezeToastDate ?? null;

    if (gap === 2 && normalized.streakDays > 0 && nextFreezes >= 1) {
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
      ...normalized,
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

  return normalized;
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

export async function getVocabStatusMap(
  database: ToeicMasterDB = db,
): Promise<Record<string, VocabStatus>> {
  const rows = await database.vocabStatus.toArray();
  const map: Record<string, VocabStatus> = {};
  for (const row of rows) {
    map[row.wordId] = row.status;
  }
  return map;
}

export async function setVocabStatus(
  wordId: string,
  status: VocabStatus,
  database: ToeicMasterDB = db,
): Promise<void> {
  await database.vocabStatus.put({
    wordId,
    status,
    updatedAt: Date.now(),
  });
}

export async function getGrammarBlitzHistory(
  bank: GrammarBlitzBankId,
  database: ToeicMasterDB = db,
): Promise<GrammarBlitzHistoryRecord[]> {
  return database.grammarBlitzHistory.where('bank').equals(bank).toArray();
}

export async function recordGrammarBlitzAttempt(
  bank: GrammarBlitzBankId,
  questionId: string,
  isCorrect: boolean,
  database: ToeicMasterDB = db,
): Promise<void> {
  const existing = await database.grammarBlitzHistory.get(questionId);
  await database.grammarBlitzHistory.put({
    questionId,
    bank,
    seenCount: (existing?.seenCount ?? 0) + 1,
    correctCount: (existing?.correctCount ?? 0) + (isCorrect ? 1 : 0),
    lastCorrect: isCorrect,
    lastSeenAt: Date.now(),
  });
}

export async function getVocabPlaylists(
  database: ToeicMasterDB = db,
): Promise<VocabPlaylistRecord[]> {
  const rows = await database.vocabPlaylists.toArray();
  return rows.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function createPlaylist(
  name: string,
  wordIds: string[] = [],
  color?: string,
  database: ToeicMasterDB = db,
): Promise<VocabPlaylistRecord> {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error('Le nom de la playlist ne peut pas être vide.');
  }
  const now = Date.now();
  const uniqueIds = Array.from(new Set(wordIds.filter(Boolean)));
  const record: VocabPlaylistRecord = {
    id: `pl-${now}-${Math.random().toString(36).slice(2, 7)}`,
    name: trimmed,
    color: color ?? '#1CB0F6',
    wordIds: uniqueIds,
    createdAt: now,
    updatedAt: now,
  };
  await database.vocabPlaylists.put(record);
  return record;
}

export async function renamePlaylist(
  id: string,
  name: string,
  color?: string,
  database: ToeicMasterDB = db,
): Promise<VocabPlaylistRecord | null> {
  const existing = await database.vocabPlaylists.get(id);
  if (!existing) return null;
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error('Le nom de la playlist ne peut pas être vide.');
  }
  const updated: VocabPlaylistRecord = {
    ...existing,
    name: trimmed,
    color: color ?? existing.color,
    updatedAt: Date.now(),
  };
  await database.vocabPlaylists.put(updated);
  return updated;
}

export async function deletePlaylist(
  id: string,
  database: ToeicMasterDB = db,
): Promise<void> {
  await database.vocabPlaylists.delete(id);
}

export async function toggleWordInPlaylist(
  playlistId: string,
  wordId: string,
  database: ToeicMasterDB = db,
): Promise<{ added: boolean; playlist: VocabPlaylistRecord | null }> {
  const existing = await database.vocabPlaylists.get(playlistId);
  if (!existing) return { added: false, playlist: null };
  const hasWord = existing.wordIds.includes(wordId);
  const nextWordIds = hasWord
    ? existing.wordIds.filter((w) => w !== wordId)
    : [...existing.wordIds, wordId];
  const updated: VocabPlaylistRecord = {
    ...existing,
    wordIds: nextWordIds,
    updatedAt: Date.now(),
  };
  await database.vocabPlaylists.put(updated);
  return { added: !hasWord, playlist: updated };
}

export async function addWordsToPlaylist(
  playlistId: string,
  wordIds: string[],
  database: ToeicMasterDB = db,
): Promise<VocabPlaylistRecord | null> {
  const existing = await database.vocabPlaylists.get(playlistId);
  if (!existing) return null;
  const nextWordIds = Array.from(new Set([...existing.wordIds, ...wordIds.filter(Boolean)]));
  const updated: VocabPlaylistRecord = {
    ...existing,
    wordIds: nextWordIds,
    updatedAt: Date.now(),
  };
  await database.vocabPlaylists.put(updated);
  return updated;
}

export async function removeWordFromPlaylist(
  playlistId: string,
  wordId: string,
  database: ToeicMasterDB = db,
): Promise<VocabPlaylistRecord | null> {
  const existing = await database.vocabPlaylists.get(playlistId);
  if (!existing) return null;
  const updated: VocabPlaylistRecord = {
    ...existing,
    wordIds: existing.wordIds.filter((w) => w !== wordId),
    updatedAt: Date.now(),
  };
  await database.vocabPlaylists.put(updated);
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
      database.vocabStatus,
      database.grammarBlitzHistory,
      database.vocabPlaylists,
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
        database.vocabStatus.clear(),
        database.grammarBlitzHistory.clear(),
        database.vocabPlaylists.clear(),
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
