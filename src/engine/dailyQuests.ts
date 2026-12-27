import { db, getLocalDateKey, recordXpAndStreak, type ToeicMasterDB } from '../db/database';
import type { DailyQuestsRecord } from '../types/toeic';

export const DAILY_QUEST_ALL_BONUS_XP = 50;

export type QuestEvent = 'path-module' | 'tsl-vocab' | 'blitz-part5' | 'flawless-module';

export function createDailyQuests(dateKey: string, nowMs = Date.now()): DailyQuestsRecord {
  const dayNum = Number(dateKey.split('-')[2] ?? 1);
  const isBlitzDay = dayNum % 2 === 1;

  return {
    date: dateKey,
    quests: [
      {
        id: 'path-module',
        titleFr: 'Terminer 1 module du Parcours',
        target: 1,
        progress: 0,
        completed: false,
      },
      {
        id: 'tsl-vocab',
        titleFr: 'Réussir 15 mots TSL',
        target: 15,
        progress: 0,
        completed: false,
      },
      {
        id: 'blitz-or-flawless',
        titleFr: isBlitzDay
          ? 'Faire 1 Blitz Part 5'
          : 'Finir un module sans perdre de cœur',
        target: 1,
        progress: 0,
        completed: false,
      },
    ],
    allCompletedBonusClaimed: false,
    updatedAt: nowMs,
  };
}

export async function ensureDailyQuests(
  database: ToeicMasterDB = db,
  now: Date = new Date(),
): Promise<DailyQuestsRecord> {
  const today = getLocalDateKey(now);
  const existing = await database.dailyQuests.get(today);
  if (existing && existing.date === today) return existing;

  const fresh = createDailyQuests(today, now.getTime());
  await database.dailyQuests.put(fresh);
  return fresh;
}

export interface QuestProgressResult {
  record: DailyQuestsRecord;
  justCompletedQuest: boolean;
  justCompletedAll: boolean;
  bonusXp: number;
}

export async function recordQuestProgress(
  event: QuestEvent,
  delta = 1,
  database: ToeicMasterDB = db,
  now: Date = new Date(),
): Promise<QuestProgressResult> {
  const safeDelta = Math.max(0, Math.round(delta));
  const record = await ensureDailyQuests(database, now);
  if (safeDelta === 0) {
    return { record, justCompletedQuest: false, justCompletedAll: false, bonusXp: 0 };
  }

  let justCompletedQuest = false;
  const nextQuests = record.quests.map((q) => {
    const matches =
      (event === 'path-module' && q.id === 'path-module') ||
      (event === 'tsl-vocab' && q.id === 'tsl-vocab') ||
      ((event === 'blitz-part5' || event === 'flawless-module') && q.id === 'blitz-or-flawless');

    if (!matches || q.completed) return q;

    const nextProgress = Math.min(q.target, q.progress + safeDelta);
    const completed = nextProgress >= q.target;
    if (completed && !q.completed) {
      justCompletedQuest = true;
    }
    return {
      ...q,
      progress: nextProgress,
      completed,
    };
  });

  const allCompleted = nextQuests.every((q) => q.completed);
  let justCompletedAll = false;
  let bonusXp = 0;
  let allCompletedBonusClaimed = record.allCompletedBonusClaimed;

  if (allCompleted && !record.allCompletedBonusClaimed) {
    justCompletedAll = true;
    allCompletedBonusClaimed = true;
    bonusXp = DAILY_QUEST_ALL_BONUS_XP;
  }

  const updated: DailyQuestsRecord = {
    ...record,
    quests: nextQuests,
    allCompletedBonusClaimed,
    updatedAt: now.getTime(),
  };
  await database.dailyQuests.put(updated);

  if (bonusXp > 0) {
    await recordXpAndStreak(bonusXp, database, now, 0);
  }

  return {
    record: updated,
    justCompletedQuest,
    justCompletedAll,
    bonusXp,
  };
}
