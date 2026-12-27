import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  ToeicMasterDB,
  ensureUserStats,
  getLocalDateKey,
  recordXpAndStreak,
} from '../db/database';
import {
  DAILY_QUEST_ALL_BONUS_XP,
  ensureDailyQuests,
  recordQuestProgress,
} from './dailyQuests';
import {
  applyXpBoost,
  claimUnitChest,
  consumeShieldHeart,
  getChestRewardForUnit,
  isUnitChestUnlocked,
} from './chests';
import {
  buildLast30DaysGrid,
  getDaysUntilExam,
  getRecommendedDailyPace,
} from './examCountdown';
import type { PathUnit } from '../types/toeic';

describe('Daily quests, chests, streak freeze & countdown', () => {
  let testDb: ToeicMasterDB;

  beforeEach(() => {
    testDb = new ToeicMasterDB(`loop-test-${Date.now()}-${Math.random()}`);
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('resets daily quests automatically at local midnight', async () => {
    const day1 = new Date(2026, 11, 26, 14, 0, 0);
    const day2 = new Date(2026, 11, 27, 8, 0, 0);

    await ensureDailyQuests(testDb, day1);
    const progressed = await recordQuestProgress('tsl-vocab', 10, testDb, day1);
    expect(progressed.record.quests.find((q) => q.id === 'tsl-vocab')?.progress).toBe(10);

    const nextDay = await ensureDailyQuests(testDb, day2);
    expect(nextDay.date).toBe(getLocalDateKey(day2));
    expect(nextDay.quests.find((q) => q.id === 'tsl-vocab')?.progress).toBe(0);
    expect(nextDay.allCompletedBonusClaimed).toBe(false);
  });

  it('awards +50 XP bonus exactly once when all 3 quests are completed', async () => {
    const now = new Date(2026, 11, 27, 10, 0, 0);
    await ensureUserStats(testDb, now);

    const r1 = await recordQuestProgress('path-module', 1, testDb, now);
    expect(r1.justCompletedQuest).toBe(true);
    expect(r1.justCompletedAll).toBe(false);

    const r2 = await recordQuestProgress('tsl-vocab', 15, testDb, now);
    expect(r2.justCompletedQuest).toBe(true);
    expect(r2.justCompletedAll).toBe(false);

    const r3 = await recordQuestProgress('blitz-part5', 1, testDb, now);
    expect(r3.justCompletedAll).toBe(true);
    expect(r3.bonusXp).toBe(DAILY_QUEST_ALL_BONUS_XP);

    const statsAfter = await testDb.userStats.get('singleton');
    expect(statsAfter?.xpTotal).toBe(DAILY_QUEST_ALL_BONUS_XP);

    const r4 = await recordQuestProgress('flawless-module', 1, testDb, now);
    expect(r4.justCompletedAll).toBe(false);
    expect(r4.bonusXp).toBe(0);
  });

  it('rotates chest rewards and persists inventory bonuses', async () => {
    expect(getChestRewardForUnit(0)).toBe('streak-freeze');
    expect(getChestRewardForUnit(1)).toBe('xp-boost');
    expect(getChestRewardForUnit(2)).toBe('shield-heart');
    expect(getChestRewardForUnit(3)).toBe('streak-freeze');

    const now = new Date(2026, 11, 27, 12, 0, 0);
    await ensureUserStats(testDb, now);

    const c0 = await claimUnitChest('foundations', 0, testDb, now);
    expect(c0.reward).toBe('streak-freeze');
    expect(c0.stats.streakFreezes).toBe(1);

    const dup = await claimUnitChest('foundations', 0, testDb, now);
    expect(dup.alreadyOpened).toBe(true);
    expect(dup.stats.streakFreezes).toBe(1);

    const c1 = await claimUnitChest('general-business', 1, testDb, now);
    expect(c1.reward).toBe('xp-boost');
    expect(applyXpBoost(20, c1.stats.xpBoostUntil, now.getTime())).toEqual({
      finalXp: 40,
      boosted: true,
    });

    const c2 = await claimUnitChest('offices', 2, testDb, now);
    expect(c2.reward).toBe('shield-heart');
    expect(c2.stats.shieldHearts).toBe(1);
    expect(await consumeShieldHeart(testDb)).toBe(true);
    expect(await consumeShieldHeart(testDb)).toBe(false);
  });

  it('checks chest unlock only when all 4 unit nodes are completed', () => {
    const mockUnit: PathUnit = {
      theme: 'offices',
      title: 'Offices',
      titleFr: 'Bureau',
      color: '#1CB0F6',
      shadowColor: '#1899D6',
      descriptionFr: '',
      nodes: [
        { id: 'u1-n1', theme: 'offices', index: 1, title: 'N1', part: 5, kind: 'drill', questionIds: [] },
        { id: 'u1-n2', theme: 'offices', index: 2, title: 'N2', part: 5, kind: 'drill', questionIds: [] },
        { id: 'u1-n3', theme: 'offices', index: 3, title: 'N3', part: 5, kind: 'drill', questionIds: [] },
        { id: 'u1-n4', theme: 'offices', index: 4, title: 'N4', part: 5, kind: 'boss', questionIds: [] },
      ],
    };

    expect(isUnitChestUnlocked(mockUnit, { 'u1-n1': 3, 'u1-n2': 2, 'u1-n3': 1 })).toBe(false);
    expect(
      isUnitChestUnlocked(mockUnit, { 'u1-n1': 3, 'u1-n2': 2, 'u1-n3': 1, 'u1-n4': 2 }),
    ).toBe(true);
  });

  it('automatically consumes a streak freeze when exactly 1 day is missed', async () => {
    const day1 = new Date(2026, 11, 20, 18, 0, 0);
    const day3 = new Date(2026, 11, 22, 9, 0, 0);

    await ensureUserStats(testDb, day1);
    await recordXpAndStreak(30, testDb, day1, 8);
    await claimUnitChest('foundations', 0, testDb, day1); // +1 freeze

    const afterMiss = await ensureUserStats(testDb, day3);
    expect(afterMiss.streakDays).toBe(1);
    expect(afterMiss.streakFreezes).toBe(0);
    expect(afterMiss.lastFreezeToastDate).toBe(getLocalDateKey(day3));

    const frozenDay = await testDb.dailyActivity.get('2026-12-21');
    expect(frozenDay?.frozenUsed).toBe(true);
  });

  it('computes exam countdown, pace recommendation & 30-day activity grid', () => {
    const now = new Date(2026, 11, 27, 10, 0, 0);
    expect(getDaysUntilExam('2027-01-06', now)).toBe(10);
    expect(getDaysUntilExam('2026-12-20', now)).toBeNull();

    const pace = getRecommendedDailyPace(10, 16, 56);
    expect(pace.remainingNodes).toBe(40);
    expect(pace.lessonsPerDay).toBe(4);

    const grid = buildLast30DaysGrid(
      [
        { date: '2026-12-27', xpEarned: 110, questionsAnswered: 16 },
        { date: '2026-12-26', xpEarned: 0, questionsAnswered: 0, frozenUsed: true },
      ],
      now,
    );
    expect(grid).toHaveLength(30);
    expect(grid[29].isToday).toBe(true);
    expect(grid[29].intensity).toBe(4);
    expect(grid[28].frozenUsed).toBe(true);
  });
});
