import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ToeicMasterDB } from '../db/database';
import {
  LEECH_THRESHOLD,
  FSRS_DESIRED_RETENTION,
  fsrsParams,
  mapOutcomeToRating,
  reviewQuestion,
  getDueCards,
  getLeechCards,
  getGrammarMastery,
  setCardSuspended,
} from './fsrs';
import type { ToeicQuestion } from '../types/toeic';

const sampleQuestion: ToeicQuestion = {
  id: 'p5-test-001',
  part: 5,
  theme: 'offices',
  prompt: 'Ms. Tanaka ____ the revised budget before the board meeting started.',
  choices: ['submit', 'submits', 'submitted', 'submitting'],
  correctIndex: 2,
  grammarTag: 'tense',
  explanationFr: 'Le contexte est au passé (before ... started), il faut donc le prétérit submitted.',
};

describe('FSRS-5 Scheduler (ts-fsrs@5.4.2)', () => {
  let testDb: ToeicMasterDB;

  beforeEach(() => {
    testDb = new ToeicMasterDB(`fsrs-test-${Date.now()}-${Math.random()}`);
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('configures desiredRetention = 0.90 with short-term learning steps', () => {
    expect(FSRS_DESIRED_RETENTION).toBe(0.9);
    expect(fsrsParams.request_retention).toBe(0.9);
    expect(fsrsParams.learning_steps).toEqual(['1m', '10m']);
    expect(fsrsParams.relearning_steps).toEqual(['10m']);
  });

  it('maps answer outcomes to FSRS ratings correctly', () => {
    expect(mapOutcomeToRating(false, 5000, false)).toBe('again');
    expect(mapOutcomeToRating(true, 40000, false)).toBe('hard');
    expect(mapOutcomeToRating(true, 10000, true)).toBe('hard');
    expect(mapOutcomeToRating(true, 6000, false)).toBe('easy');
    expect(mapOutcomeToRating(true, 20000, false)).toBe('good');
  });

  it('creates card and review records and schedules next due date', async () => {
    const t0 = new Date('2026-01-10T10:00:00Z');
    const result = await reviewQuestion(sampleQuestion, true, 15000, 'drill', false, 2, testDb, t0);

    expect(result.rating).toBe('good');
    expect(result.card.questionId).toBe(sampleQuestion.id);
    expect(result.card.reps).toBeGreaterThanOrEqual(1);
    expect(result.card.lapses).toBe(0);
    expect(result.card.isLeech).toBe(false);
    expect(result.card.due).toBeGreaterThan(t0.getTime());
    expect(result.review.id).toBeDefined();

    // Due cards before due date should be empty; at/after due date should include card
    const notYetDue = await getDueCards(testDb, t0.getTime());
    expect(notYetDue).toHaveLength(0);

    const dueLater = await getDueCards(testDb, result.card.due + 1000);
    expect(dueLater.map((c) => c.questionId)).toContain(sampleQuestion.id);
  });

  it('flags a card as leech once lapses reach LEECH_THRESHOLD', async () => {
    const base = new Date('2026-01-10T10:00:00Z').getTime();
    for (let i = 0; i < LEECH_THRESHOLD; i++) {
      await reviewQuestion(
        sampleQuestion,
        false,
        20000,
        'drill',
        false,
        0,
        testDb,
        new Date(base + i * 60_000)
      );
    }

    const leeches = await getLeechCards(testDb);
    expect(leeches).toHaveLength(1);
    expect(leeches[0].questionId).toBe(sampleQuestion.id);
    expect(leeches[0].isLeech).toBe(true);
    expect(leeches[0].lapses).toBeGreaterThanOrEqual(LEECH_THRESHOLD);

    // Suspending removes card from due and leech queues
    await setCardSuspended(sampleQuestion.id, true, testDb);
    expect(await getLeechCards(testDb)).toHaveLength(0);
    expect(await getDueCards(testDb, base + 10_000_000)).toHaveLength(0);
  });

  it('computes grammar mastery stats for all 12 official tags', async () => {
    const now = new Date('2026-01-10T12:00:00Z');
    await reviewQuestion(sampleQuestion, true, 10000, 'path', false, 2, testDb, now);
    await reviewQuestion(sampleQuestion, false, 18000, 'path', false, 0, testDb, now);

    const mastery = await getGrammarMastery(testDb, now.getTime() + 86_400_000);
    expect(mastery).toHaveLength(12);

    const tenseStat = mastery.find((m) => m.tag === 'tense');
    expect(tenseStat).toBeDefined();
    expect(tenseStat!.totalReviews).toBe(2);
    expect(tenseStat!.correctReviews).toBe(1);
    expect(tenseStat!.accuracyPct).toBe(50);
  });
});
