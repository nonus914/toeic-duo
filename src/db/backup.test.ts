import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  ToeicMasterDB,
  ensureUserStats,
  recordXpAndStreak,
  resetAllProgress,
  saveNodeCompletion,
} from './database';
import { exportDatabaseJson, importDatabaseJson } from './backup';

describe('Dexie JSON Backup (export/import)', () => {
  let sourceDb: ToeicMasterDB;
  let targetDb: ToeicMasterDB;

  beforeEach(() => {
    const suffix = `${Date.now()}-${Math.random()}`;
    sourceDb = new ToeicMasterDB(`backup-src-${suffix}`);
    targetDb = new ToeicMasterDB(`backup-dst-${suffix}`);
  });

  afterEach(async () => {
    await sourceDb.delete();
    await targetDb.delete();
  });

  it('exports and imports all 5 tables with lossless fidelity', async () => {
    await ensureUserStats(sourceDb);
    await recordXpAndStreak(120, sourceDb);
    await saveNodeCompletion('offices-n1', 88, sourceDb);

    await sourceDb.cards.put({
      questionId: 'p5-001',
      part: 5,
      theme: 'offices',
      grammarTag: 'tense',
      state: 'review',
      due: Date.now() + 86_400_000,
      stability: 3.5,
      difficulty: 4.2,
      elapsedDays: 1,
      scheduledDays: 4,
      learningSteps: 0,
      reps: 3,
      lapses: 1,
      isLeech: false,
      suspended: false,
    });

    await sourceDb.reviews.add({
      questionId: 'p5-001',
      part: 5,
      grammarTag: 'tense',
      theme: 'offices',
      mode: 'drill',
      selectedIndex: 2,
      correctIndex: 2,
      isCorrect: true,
      rating: 'good',
      responseTimeMs: 14000,
      usedHint: false,
      reviewedAt: Date.now(),
    });

    await sourceDb.sessions.add({
      mode: 'exam',
      status: 'completed',
      questionIds: ['p5-001'],
      answers: { 'p5-001': 2 },
      correctCount: 1,
      totalCount: 1,
      xpEarned: 50,
      listeningScore: 410,
      readingScore: 390,
      totalScore: 800,
      cefrLevel: 'B2',
      startedAt: Date.now() - 60_000,
      completedAt: Date.now(),
    });

    await sourceDb.explainCache.put({
      cacheKey: 'p5-001::2',
      questionId: 'p5-001',
      selectedIndex: 2,
      explanationMd: '**Bonne réponse !**',
      model: 'gemini-3.8-flash',
      source: 'api',
      createdAt: Date.now(),
    });

    const todayKey = new Date();
    const dateKey = `${todayKey.getFullYear()}-${String(todayKey.getMonth() + 1).padStart(2, '0')}-${String(todayKey.getDate()).padStart(2, '0')}`;

    await sourceDb.dailyActivity.put({
      date: dateKey,
      xpEarned: 120,
      questionsAnswered: 14,
      frozenUsed: false,
    });

    await sourceDb.dailyQuests.put({
      date: dateKey,
      quests: [
        {
          id: 'path-module',
          titleFr: 'Terminer 1 module du Parcours',
          target: 1,
          progress: 1,
          completed: true,
        },
      ],
      allCompletedBonusClaimed: false,
      updatedAt: Date.now(),
    });

    await sourceDb.vocabStatus.put({
      wordId: 'tsl-0001-mister',
      status: 'review',
      updatedAt: Date.now(),
    });

    await sourceDb.grammarBlitzHistory.put({
      questionId: 'mb-tense-001',
      bank: 'tenses',
      seenCount: 1,
      correctCount: 1,
      lastCorrect: true,
      lastSeenAt: Date.now(),
    });

    await sourceDb.vocabPlaylists.put({
      id: 'pl-test-1',
      name: 'Mots Part 7',
      color: '#1CB0F6',
      wordIds: ['tsl-0001-mister', 'tsl-0002-company'],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    const srcStats = await sourceDb.userStats.get('singleton');
    if (srcStats) {
      await sourceDb.userStats.put({
        ...srcStats,
        themePreference: 'dark',
        streakFreezes: 2,
        shieldHearts: 1,
        examDate: '2027-02-15',
        openedChests: { foundations: 'streak-freeze' },
      });
    }

    const json = await exportDatabaseJson(sourceDb);
    const parsed = JSON.parse(json) as { formatName?: string };
    expect(parsed.formatName).toBe('dexie');

    await importDatabaseJson(json, targetDb);

    expect(await targetDb.cards.count()).toBe(1);
    expect(await targetDb.reviews.count()).toBe(1);
    expect(await targetDb.sessions.count()).toBe(1);
    expect(await targetDb.explainCache.count()).toBe(1);
    expect(await targetDb.dailyActivity.count()).toBe(1);
    expect(await targetDb.dailyQuests.count()).toBe(1);
    expect(await targetDb.vocabStatus.count()).toBe(1);
    expect(await targetDb.grammarBlitzHistory.count()).toBe(1);
    expect(await targetDb.vocabPlaylists.count()).toBe(1);
    expect((await targetDb.vocabPlaylists.get('pl-test-1'))?.wordIds).toEqual([
      'tsl-0001-mister',
      'tsl-0002-company',
    ]);
    expect((await targetDb.vocabStatus.get('tsl-0001-mister'))?.status).toBe('review');
    expect((await targetDb.grammarBlitzHistory.get('mb-tense-001'))?.bank).toBe('tenses');

    const importedStats = await targetDb.userStats.get('singleton');
    expect(importedStats?.xpTotal).toBe(120);
    expect(importedStats?.completedNodes['offices-n1']).toBe(88);
    expect(importedStats?.themePreference).toBe('dark');
    expect(importedStats?.streakFreezes).toBe(2);
    expect(importedStats?.shieldHearts).toBe(1);
    expect(importedStats?.examDate).toBe('2027-02-15');
    expect(importedStats?.openedChests?.foundations).toBe('streak-freeze');

    const importedCache = await targetDb.explainCache.get('p5-001::2');
    expect(importedCache?.explanationMd).toBe('**Bonne réponse !**');
  });

  it('imports legacy backups without vocabPlaylists safely', async () => {
    await ensureUserStats(sourceDb);
    await sourceDb.vocabPlaylists.put({
      id: 'pl-old',
      name: 'Should be cleared',
      wordIds: ['a'],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    const json = await exportDatabaseJson(sourceDb);
    const parsed = JSON.parse(json) as {
      data: { tables: Array<{ name: string }>; data: Array<{ tableName: string }> };
    };
    parsed.data.tables = parsed.data.tables.filter((t) => t.name !== 'vocabPlaylists');
    parsed.data.data = parsed.data.data.filter((d) => d.tableName !== 'vocabPlaylists');

    await targetDb.vocabPlaylists.put({
      id: 'pl-stale',
      name: 'Stale',
      wordIds: ['b'],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    await importDatabaseJson(JSON.stringify(parsed), targetDb);
    expect(await targetDb.vocabPlaylists.count()).toBe(0);
  });

  it('rejects malformed or non-Dexie JSON backups', async () => {
    await expect(importDatabaseJson('not valid json', targetDb)).rejects.toThrow();
    await expect(importDatabaseJson('{"hello":"world"}', targetDb)).rejects.toThrow();
  });

  it('resetAllProgress clears all tables and resets userStats to zero', async () => {
    await ensureUserStats(sourceDb);
    await recordXpAndStreak(240, sourceDb);
    await saveNodeCompletion('foundations-n1', 90, sourceDb);
    await sourceDb.cards.put({
      questionId: 'p5-002',
      part: 5,
      theme: 'offices',
      grammarTag: 'tense',
      state: 'review',
      due: Date.now() + 86_400_000,
      stability: 2,
      difficulty: 5,
      elapsedDays: 1,
      scheduledDays: 2,
      learningSteps: 0,
      reps: 1,
      lapses: 0,
      isLeech: false,
      suspended: false,
    });
    await sourceDb.reviews.add({
      questionId: 'p5-002',
      part: 5,
      grammarTag: 'tense',
      theme: 'offices',
      mode: 'drill',
      selectedIndex: 0,
      correctIndex: 0,
      isCorrect: true,
      rating: 'good',
      responseTimeMs: 5000,
      usedHint: false,
      reviewedAt: Date.now(),
    });
    await sourceDb.sessions.add({
      mode: 'path',
      status: 'completed',
      questionIds: ['p5-002'],
      answers: { 'p5-002': 0 },
      correctCount: 1,
      totalCount: 1,
      xpEarned: 20,
      startedAt: Date.now() - 10_000,
      completedAt: Date.now(),
    });
    await sourceDb.explainCache.put({
      cacheKey: 'p5-002::0',
      questionId: 'p5-002',
      selectedIndex: 0,
      explanationMd: 'OK',
      model: 'gemini-3.8-flash',
      source: 'api',
      createdAt: Date.now(),
    });

    await sourceDb.vocabPlaylists.put({
      id: 'pl-reset',
      name: 'To Clear',
      wordIds: ['tsl-0001'],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    await resetAllProgress(sourceDb);

    expect(await sourceDb.cards.count()).toBe(0);
    expect(await sourceDb.reviews.count()).toBe(0);
    expect(await sourceDb.sessions.count()).toBe(0);
    expect(await sourceDb.explainCache.count()).toBe(0);
    expect(await sourceDb.vocabPlaylists.count()).toBe(0);
    const stats = await sourceDb.userStats.get('singleton');
    expect(stats?.xpTotal).toBe(0);
    expect(stats?.streakDays).toBe(0);
    expect(stats?.completedNodes).toEqual({});
  });
});
