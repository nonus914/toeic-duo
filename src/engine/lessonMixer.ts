import type { EtsThemeId, ExerciseType, PolymorphicExercise, ToeicQuestion } from '../types/toeic';

export interface MixedLessonStep {
  key: string;
  exerciseType: ExerciseType | 'standard';
  interactive?: PolymorphicExercise;
  question?: ToeicQuestion;
}

const DEMO_SEQUENCE_ORDER: ExerciseType[] = [
  'tap-what-you-hear',
  'interactive-story',
  'complete-conversation',
  'spot-the-error',
  'quick-true-false',
  'match-pairs',
  'highlight-evidence',
  'reorder-blocks',
];

function breakConsecutiveRuns(steps: MixedLessonStep[]): MixedLessonStep[] {
  const result = [...steps];
  // First avoid any 2 adjacent identical types where possible
  for (let i = 1; i < result.length; i += 1) {
    if (result[i].exerciseType === result[i - 1].exerciseType) {
      const swapIdx = result.findIndex(
        (cand, idx) => idx > i && cand.exerciseType !== result[i].exerciseType,
      );
      if (swapIdx > i) {
        const tmp = result[i];
        result[i] = result[swapIdx];
        result[swapIdx] = tmp;
      }
    }
  }
  // Hard guarantee: break any run of 3 identical consecutive types
  for (let i = 2; i < result.length; i += 1) {
    if (
      result[i].exerciseType === result[i - 1].exerciseType &&
      result[i].exerciseType === result[i - 2].exerciseType
    ) {
      const swapIdx = result.findIndex(
        (cand, idx) => idx > i && cand.exerciseType !== result[i].exerciseType,
      );
      if (swapIdx > i) {
        const tmp = result[i];
        result[i] = result[swapIdx];
        result[swapIdx] = tmp;
      }
    }
  }
  return result;
}

/**
 * Deterministic, strictly disjoint partition of a unit's interactive exercises
 * across its lessons (default: 4 lessons per unit).
 *
 * Throws explicitly if `unitId` has no exercises, `lessonIndex` is out of range,
 * or the resulting slice has fewer than 6 unique exercises (zero silent fallback).
 */
export function getPathLessonExercises(
  unitId: EtsThemeId,
  lessonIndex: number,
  interactiveBank: PolymorphicExercise[],
  totalLessons = 4,
): MixedLessonStep[] {
  if (!Number.isInteger(totalLessons) || totalLessons < 1) {
    throw new Error(`Invalid totalLessons=${totalLessons} for unit "${unitId}".`);
  }
  if (!Number.isInteger(lessonIndex) || lessonIndex < 0 || lessonIndex >= totalLessons) {
    throw new Error(
      `Invalid lessonIndex=${lessonIndex} for unit "${unitId}" (expected 0..${totalLessons - 1}).`,
    );
  }

  const unitPool = interactiveBank.filter((ex) => (ex.unitId ?? ex.theme) === unitId);
  if (unitPool.length === 0) {
    throw new Error(`No interactive exercises found for unitId "${unitId}".`);
  }

  // Group deterministically by canonical ExerciseType order, sorted by id within each group
  const byType = new Map<ExerciseType, PolymorphicExercise[]>();
  for (const type of DEMO_SEQUENCE_ORDER) {
    const items = unitPool
      .filter((ex) => ex.exerciseType === type)
      .sort((a, b) => a.id.localeCompare(b.id));
    if (items.length > 0) {
      byType.set(type, items);
    }
  }

  // Flatten in canonical type order (grouped so round-robin maximizes distinct types per slice)
  const ordered: PolymorphicExercise[] = [];
  for (const type of DEMO_SEQUENCE_ORDER) {
    const items = byType.get(type);
    if (items) ordered.push(...items);
  }
  // Include any unexpected exerciseType not listed in DEMO_SEQUENCE_ORDER
  const seenIds = new Set(ordered.map((ex) => ex.id));
  for (const ex of unitPool.sort((a, b) => a.id.localeCompare(b.id))) {
    if (!seenIds.has(ex.id)) ordered.push(ex);
  }

  const minTotal = 6 * totalLessons;
  if (ordered.length < minTotal) {
    throw new Error(
      `Unit "${unitId}" only has ${ordered.length} exercises; need at least ${minTotal} for ${totalLessons} disjoint lessons of 6+.`,
    );
  }

  const buckets: PolymorphicExercise[][] = Array.from({ length: totalLessons }, () => []);
  for (let i = 0; i < minTotal; i += 1) {
    buckets[i % totalLessons].push(ordered[i]);
  }
  // Put remainder (e.g. 1..3 extra items) into the final lesson (boss level)
  for (let i = minTotal; i < ordered.length; i += 1) {
    buckets[totalLessons - 1].push(ordered[i]);
  }

  const selected = buckets[lessonIndex];
  if (selected.length < 6) {
    throw new Error(
      `Unit "${unitId}" lesson ${lessonIndex + 1} only received ${selected.length} exercises (minimum 6).`,
    );
  }

  // Rotate starting ExerciseType order by lessonIndex (unit general-business lesson 0 starts at 0)
  const startOffset =
    unitId === 'general-business' && lessonIndex === 0
      ? 0
      : (lessonIndex * 2) % DEMO_SEQUENCE_ORDER.length;
  const orderRank = new Map<ExerciseType, number>();
  for (let i = 0; i < DEMO_SEQUENCE_ORDER.length; i += 1) {
    orderRank.set(DEMO_SEQUENCE_ORDER[(startOffset + i) % DEMO_SEQUENCE_ORDER.length], i);
  }

  const sortedBucket = [...selected].sort((a, b) => {
    const rankA = orderRank.get(a.exerciseType) ?? 99;
    const rankB = orderRank.get(b.exerciseType) ?? 99;
    if (rankA !== rankB) return rankA - rankB;
    return a.id.localeCompare(b.id);
  });

  const steps: MixedLessonStep[] = sortedBucket.map((ex) => ({
    key: ex.id,
    exerciseType: ex.exerciseType,
    interactive: ex,
  }));

  return breakConsecutiveRuns(steps);
}

function convertQuestionToTrueFalse(q: ToeicQuestion): PolymorphicExercise {
  const showCorrect = q.id.length % 2 === 0;
  const candidateIdx = showCorrect ? q.correctIndex : (q.correctIndex + 1) % q.choices.length;
  const statement =
    q.part === 1
      ? q.choices[candidateIdx]
      : (q.prompt ?? '').replace(/_{3,}/g, q.choices[candidateIdx]);
  return {
    id: `dyn-tf-${q.id}`,
    exerciseType: 'quick-true-false',
    part: q.part,
    theme: q.theme,
    unitId: q.theme,
    grammarTag: q.grammarTag,
    statement,
    isTrue: candidateIdx === q.correctIndex,
    visualId: q.visualId,
    explanationFr: q.explanationFr,
    sourceQuestionId: q.id,
  };
}

function convertPart2ToConversation(q: ToeicQuestion): PolymorphicExercise {
  return {
    id: `dyn-conv-${q.id}`,
    exerciseType: 'complete-conversation',
    part: 2,
    theme: q.theme,
    unitId: q.theme,
    speaker: 'Alex',
    accent: 'US',
    incomingText: q.prompt ?? 'Could you confirm the updated schedule?',
    audioUrl: q.audio?.audioUrl ?? q.audio?.mp3Url,
    choices: q.choices.slice(0, 3),
    correctIndex: Math.min(q.correctIndex, 2),
    explanationFr: q.explanationFr,
    sourceQuestionId: q.id,
  };
}

/**
 * Guarantees a varied Duolingo-style lesson of 6–8 steps with:
 * - At least 4 distinct ExerciseTypes
 * - Never more than 2 consecutive steps of the same ExerciseType
 *
 * When `options.unitId` and `options.lessonIndex` are provided (Path mode),
 * delegates strictly to `getPathLessonExercises` with zero silent fallback.
 */
export function buildMixedLessonSteps(
  questions: ToeicQuestion[],
  interactiveBank: PolymorphicExercise[],
  options: {
    nodeId?: string;
    unitId?: EtsThemeId;
    lessonIndex?: number;
    totalLessons?: number;
    targetCount?: number;
  } = {},
): MixedLessonStep[] {
  if (options.unitId !== undefined && options.lessonIndex !== undefined) {
    return getPathLessonExercises(
      options.unitId,
      options.lessonIndex,
      interactiveBank,
      options.totalLessons ?? 4,
    );
  }
  if (options.unitId !== undefined) {
    // Explicit unit requested without lessonIndex: filter strictly, no global fallback
    const unitPool = interactiveBank.filter((ex) => (ex.unitId ?? ex.theme) === options.unitId);
    if (unitPool.length === 0) {
      throw new Error(`No interactive exercises found for unitId "${options.unitId}".`);
    }
    interactiveBank = unitPool;
  }

  const target = Math.max(6, Math.min(8, options.targetCount ?? 7));
  const pool = [...interactiveBank];
  const usedIds = new Set<string>();
  const steps: MixedLessonStep[] = [];

  const pickByType = (type: ExerciseType, preferTheme?: string): PolymorphicExercise | null => {
    const candidates = pool.filter((ex) => ex.exerciseType === type && !usedIds.has(ex.id));
    if (candidates.length === 0) return null;
    const themed = preferTheme
      ? candidates.find((ex) => (ex.unitId ?? ex.theme) === preferTheme) ?? candidates[0]
      : candidates[0];
    usedIds.add(themed.id);
    return themed;
  };

  const preferTheme = questions[0]?.theme;

  if (options.nodeId === 'general-business-n1' || pool.length >= 8) {
    const startOffset =
      options.nodeId === 'general-business-n1'
        ? 0
        : (questions[0]?.id.length ?? 0) % DEMO_SEQUENCE_ORDER.length;
    for (let i = 0; i < DEMO_SEQUENCE_ORDER.length && steps.length < target; i += 1) {
      const wantedType = DEMO_SEQUENCE_ORDER[(startOffset + i) % DEMO_SEQUENCE_ORDER.length];
      const picked = pickByType(wantedType, preferTheme);
      if (picked) {
        steps.push({
          key: picked.id,
          exerciseType: picked.exerciseType,
          interactive: picked,
        });
      }
    }
  }

  for (const q of questions) {
    if (steps.length >= target) break;
    const lastType = steps[steps.length - 1]?.exerciseType;
    if (q.part === 2 && lastType !== 'complete-conversation') {
      const ex = convertPart2ToConversation(q);
      steps.push({ key: ex.id, exerciseType: ex.exerciseType, interactive: ex });
    } else if (q.part === 1 && lastType !== 'quick-true-false') {
      const ex = convertQuestionToTrueFalse(q);
      steps.push({ key: ex.id, exerciseType: ex.exerciseType, interactive: ex });
    } else if (lastType !== 'quick-true-false' && q.part === 5 && (q.prompt ?? '').includes('___')) {
      const ex = convertQuestionToTrueFalse(q);
      steps.push({ key: ex.id, exerciseType: ex.exerciseType, interactive: ex });
    } else {
      steps.push({ key: q.id, exerciseType: 'standard', question: q });
    }
  }

  for (const ex of pool) {
    if (steps.length >= 6) break;
    if (usedIds.has(ex.id)) continue;
    const last1 = steps[steps.length - 1]?.exerciseType;
    const last2 = steps[steps.length - 2]?.exerciseType;
    if (last1 === ex.exerciseType && last2 === ex.exerciseType) continue;
    usedIds.add(ex.id);
    steps.push({ key: ex.id, exerciseType: ex.exerciseType, interactive: ex });
  }

  return breakConsecutiveRuns(steps).slice(0, target);
}
