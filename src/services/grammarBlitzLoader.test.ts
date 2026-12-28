import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { pickAntiRepeatQuestions } from './grammarBlitzLoader';
import type { GrammarBlitzHistoryRecord, GrammarBlitzQuestion } from '../types/toeic';

const ROOT = path.resolve(__dirname, '../..');

function readBank(file: string): {
  bankId: string;
  count: number;
  questions: GrammarBlitzQuestion[];
} {
  const full = path.join(ROOT, 'public/data/drills', file);
  return JSON.parse(fs.readFileSync(full, 'utf-8'));
}

describe('Grammar Blitz Banks (200 ETS Part 5 questions)', () => {
  for (const file of ['tenses_bank.json', 'connectors_bank.json']) {
    it(`${file} has 100 unique, balanced, complete questions`, () => {
      const bank = readBank(file);
      expect(bank.count).toBe(100);
      expect(bank.questions).toHaveLength(100);

      const ids = new Set<string>();
      const prompts = new Set<string>();
      const dist = [0, 0, 0, 0];

      for (const q of bank.questions) {
        expect(ids.has(q.id)).toBe(false);
        ids.add(q.id);
        const normPrompt = (q.prompt ?? '').trim().toLowerCase();
        expect(prompts.has(normPrompt)).toBe(false);
        prompts.add(normPrompt);

        expect(q.part).toBe(5);
        expect(q.prompt).toContain('___');
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices.map((c) => c.trim().toLowerCase())).size).toBe(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThanOrEqual(3);
        dist[q.correctIndex] += 1;

        expect(q.translationFr.trim().length).toBeGreaterThan(10);
        expect(q.explanationFr.trim().length).toBeGreaterThan(10);
        expect(q.subTopic.trim().length).toBeGreaterThan(2);
      }

      for (const count of dist) {
        expect(count).toBeGreaterThanOrEqual(20);
        expect(count).toBeLessThanOrEqual(30);
      }
    });
  }

  it('pickAntiRepeatQuestions prioritizes unseen, then wrong, then mastered', () => {
    const bank = readBank('tenses_bank.json');
    const qs = bank.questions.slice(0, 30);

    const history: GrammarBlitzHistoryRecord[] = [];
    // Mark first 20 as mastered
    for (let i = 0; i < 20; i += 1) {
      history.push({
        questionId: qs[i].id,
        bank: 'tenses',
        seenCount: 2,
        correctCount: 2,
        lastCorrect: true,
        lastSeenAt: 1000 + i,
      });
    }
    // Mark 20..24 as wrong
    for (let i = 20; i < 25; i += 1) {
      history.push({
        questionId: qs[i].id,
        bank: 'tenses',
        seenCount: 1,
        correctCount: 0,
        lastCorrect: false,
        lastSeenAt: 2000 + i,
      });
    }
    // Leave 25..29 unseen (5 questions)

    const picked = pickAntiRepeatQuestions(qs, history, 15, () => 0.42);
    expect(picked).toHaveLength(15);

    const pickedIds = new Set(picked.map((q) => q.id));
    expect(pickedIds.size).toBe(15);

    // All 5 unseen MUST be picked first
    for (let i = 25; i < 30; i += 1) {
      expect(picked.slice(0, 5).map((q) => q.id)).toContain(qs[i].id);
    }
    // All 5 wrong MUST be picked next
    for (let i = 20; i < 25; i += 1) {
      expect(picked.slice(5, 10).map((q) => q.id)).toContain(qs[i].id);
    }
  });

  it('public/_redirects remains absent', () => {
    expect(fs.existsSync(path.join(ROOT, 'public/_redirects'))).toBe(false);
  });
});
