import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { buildMixedLessonSteps } from './lessonMixer';
import type { ExerciseType, PolymorphicExercise, ToeicQuestion } from '../types/toeic';

const ROOT = path.resolve(__dirname, '../..');

const REQUIRED_TYPES: ExerciseType[] = [
  'tap-what-you-hear',
  'interactive-story',
  'complete-conversation',
  'spot-the-error',
  'match-pairs',
  'highlight-evidence',
  'reorder-blocks',
  'quick-true-false',
];

describe('Interactive polymorphic exercises bank', () => {
  it('contains >= 336 unique exercises across 14 units (>= 24 per unit, >= 5 types each)', () => {
    const file = path.join(ROOT, 'public/data/interactive/exercises.json');
    expect(fs.existsSync(file)).toBe(true);
    const data = JSON.parse(fs.readFileSync(file, 'utf-8')) as {
      exercises: PolymorphicExercise[];
    };
    expect(Array.isArray(data.exercises)).toBe(true);
    expect(data.exercises.length).toBeGreaterThanOrEqual(336);

    const ids = data.exercises.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);

    const present = new Set(data.exercises.map((e) => e.exerciseType));
    for (const t of REQUIRED_TYPES) {
      expect(present.has(t)).toBe(true);
    }

    const byTheme = new Map<string, PolymorphicExercise[]>();
    for (const ex of data.exercises) {
      const list = byTheme.get(ex.theme) ?? [];
      list.push(ex);
      byTheme.set(ex.theme, list);
    }
    expect(byTheme.size).toBe(14);
    for (const [, items] of byTheme) {
      expect(items.length).toBeGreaterThanOrEqual(24);
      const themeTypes = new Set(items.map((x) => x.exerciseType));
      expect(themeTypes.size).toBeGreaterThanOrEqual(5);
    }
  });
});

describe('buildMixedLessonSteps anti-boredom mixer', () => {
  it('returns 6-8 steps, >= 4 distinct exercise types, and never > 2 identical in a row', () => {
    const file = path.join(ROOT, 'public/data/interactive/exercises.json');
    const data = JSON.parse(fs.readFileSync(file, 'utf-8')) as {
      exercises: PolymorphicExercise[];
    };

    const dummyQuestions: ToeicQuestion[] = [
      {
        id: 'p1-q2',
        part: 1,
        theme: 'general-business',
        choices: ['A presenter is pointing at a whiteboard.', 'B', 'C', 'D'],
        correctIndex: 0,
        explanationFr: 'Expl',
        visualId: 'p1-meeting',
      },
      {
        id: 'p2-q8',
        part: 2,
        theme: 'general-business',
        prompt: 'When is the meeting?',
        choices: ['At noon.', 'No thanks.', 'In Paris.'],
        correctIndex: 0,
        explanationFr: 'Expl',
      },
    ];

    const steps = buildMixedLessonSteps(dummyQuestions, data.exercises, {
      nodeId: 'general-business-n1',
      targetCount: 7,
    });

    expect(steps.length).toBeGreaterThanOrEqual(6);
    expect(steps.length).toBeLessThanOrEqual(8);

    const distinct = new Set(steps.map((s) => s.exerciseType));
    expect(distinct.size).toBeGreaterThanOrEqual(4);

    for (let i = 2; i < steps.length; i += 1) {
      const triple =
        steps[i].exerciseType === steps[i - 1].exerciseType &&
        steps[i].exerciseType === steps[i - 2].exerciseType;
      expect(triple).toBe(false);
    }

    // Starter node opens with tap-what-you-hear, interactive-story, complete-conversation, spot-the-error
    expect(steps[0].exerciseType).toBe('tap-what-you-hear');
    expect(steps[1].exerciseType).toBe('interactive-story');
    expect(steps[2].exerciseType).toBe('complete-conversation');
    expect(steps[3].exerciseType).toBe('spot-the-error');
  });
});
