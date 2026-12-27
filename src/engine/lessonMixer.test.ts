import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildMixedLessonSteps,
  getExerciseCharacterKey,
  getPathLessonExercises,
} from './lessonMixer';
import type {
  EtsThemeId,
  ExerciseType,
  PathUnit,
  PolymorphicExercise,
  ToeicQuestion,
} from '../types/toeic';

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
  'translate-sentence',
  'fill-gap-tiles',
  'type-missing-word',
  'synonym-sprint',
];

describe('Interactive polymorphic exercises bank', () => {
  it('contains >= 470 unique exercises across 14 units (>= 32 per unit, all 12 types)', () => {
    const file = path.join(ROOT, 'public/data/interactive/exercises.json');
    expect(fs.existsSync(file)).toBe(true);
    const data = JSON.parse(fs.readFileSync(file, 'utf-8')) as {
      exercises: PolymorphicExercise[];
    };
    expect(Array.isArray(data.exercises)).toBe(true);
    expect(data.exercises.length).toBeGreaterThanOrEqual(470);

    const ids = data.exercises.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);

    const present = new Set(data.exercises.map((e) => e.exerciseType));
    for (const t of REQUIRED_TYPES) {
      expect(present.has(t)).toBe(true);
    }

    const byTheme = new Map<string, PolymorphicExercise[]>();
    for (const ex of data.exercises) {
      const list = byTheme.get(ex.unitId ?? ex.theme) ?? [];
      list.push(ex);
      byTheme.set(ex.unitId ?? ex.theme, list);
    }
    expect(byTheme.size).toBe(14);
    for (const [, items] of byTheme) {
      expect(items.length).toBeGreaterThanOrEqual(32);
      const themeTypes = new Set(items.map((x) => x.exerciseType));
      expect(themeTypes.size).toBeGreaterThanOrEqual(10);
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

    expect(steps[0].exerciseType).toBe('tap-what-you-hear');
    expect(steps[1].exerciseType).toBe('interactive-story');
    expect(steps[2].exerciseType).toBe('complete-conversation');
    expect(steps[3].exerciseType).toBe('spot-the-error');
  });
});

describe('getPathLessonExercises 56-lesson strict uniqueness (14 units x 4 levels, 8+ per lesson)', () => {
  it('returns >= 8 disjoint exercises, >= 6 types, no consecutive type/character repeats, 0% overlap', () => {
    const unit0 = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'public/data/interactive/unit-0-foundations.json'), 'utf-8'),
    ) as PathUnit;
    const pathUnitsRaw = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'public/data/toeic/path-units.json'), 'utf-8'),
    ) as { units: PathUnit[] };
    const exercisesRaw = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'public/data/interactive/exercises.json'), 'utf-8'),
    ) as { exercises: PolymorphicExercise[] };

    const allUnits: PathUnit[] = [unit0, ...pathUnitsRaw.units];
    expect(allUnits.length).toBe(14);

    const globalSeenIds = new Set<string>();
    let totalLessonsChecked = 0;
    let totalExercisesServed = 0;

    for (const unit of allUnits) {
      const unitId = unit.unitId ?? unit.theme;
      expect(unitId).toBe(unit.theme);
      expect(unit.nodes.length).toBe(4);

      const seenInUnit = new Set<string>();
      const openingTypes = new Set<ExerciseType | 'standard'>();

      for (let idx = 0; idx < unit.nodes.length; idx += 1) {
        const node = unit.nodes[idx];
        expect(node.index).toBe(idx);
        expect(node.unitId ?? node.theme).toBe(unitId);

        const steps = getPathLessonExercises(
          unitId,
          node.index,
          exercisesRaw.exercises,
          unit.nodes.length,
        );
        totalLessonsChecked += 1;
        totalExercisesServed += steps.length;
        openingTypes.add(steps[0].exerciseType);

        // 1. At least 8 exercises belonging strictly to the right unit
        expect(steps.length).toBeGreaterThanOrEqual(8);
        for (const step of steps) {
          expect(step.interactive).toBeDefined();
          const ex = step.interactive!;
          expect(ex.unitId ?? ex.theme).toBe(unitId);

          // 2. 0% overlap within unit and globally
          expect(seenInUnit.has(ex.id)).toBe(false);
          seenInUnit.add(ex.id);
          expect(globalSeenIds.has(ex.id)).toBe(false);
          globalSeenIds.add(ex.id);
        }

        // 3. At least 6 distinct exercise types per lesson
        const distinctTypes = new Set(steps.map((s) => s.exerciseType));
        expect(distinctTypes.size).toBeGreaterThanOrEqual(6);

        // 4. Never 2 identical exercise types or 2 identical characters in a row
        for (let i = 1; i < steps.length; i += 1) {
          expect(steps[i].exerciseType).not.toBe(steps[i - 1].exerciseType);
          const charCur = getExerciseCharacterKey(steps[i].interactive!);
          const charPrev = getExerciseCharacterKey(steps[i - 1].interactive!);
          expect(charCur).not.toBe(charPrev);
        }
      }

      // 5. Distinct opening types across levels 1..4 of a unit
      expect(openingTypes.size).toBeGreaterThanOrEqual(3);
    }

    expect(totalLessonsChecked).toBe(56);
    expect(totalExercisesServed).toBe(exercisesRaw.exercises.length);
    expect(globalSeenIds.size).toBe(exercisesRaw.exercises.length);
  });

  it('throws explicitly instead of falling back globally for unknown unitId or bad lessonIndex', () => {
    const exercisesRaw = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'public/data/interactive/exercises.json'), 'utf-8'),
    ) as { exercises: PolymorphicExercise[] };

    expect(() =>
      getPathLessonExercises('non-existent-unit' as EtsThemeId, 0, exercisesRaw.exercises, 4),
    ).toThrow(/No interactive exercises found/);

    expect(() =>
      getPathLessonExercises('offices', 4, exercisesRaw.exercises, 4),
    ).toThrow(/Invalid lessonIndex/);

    expect(() =>
      buildMixedLessonSteps([], exercisesRaw.exercises, {
        unitId: 'non-existent-unit' as EtsThemeId,
        lessonIndex: 0,
      }),
    ).toThrow(/No interactive exercises found/);
  });
});
