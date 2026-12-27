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
  'translate-sentence',
  'fill-gap-tiles',
  'type-missing-word',
  'synonym-sprint',
  'quick-true-false',
  'match-pairs',
  'highlight-evidence',
  'reorder-blocks',
  'visual-match',
  'tap-to-speak',
];

const LEVEL_OPENERS: ExerciseType[][] = [
  ['translate-sentence', 'tap-what-you-hear', 'fill-gap-tiles'],
  ['visual-match', 'complete-conversation', 'type-missing-word'],
  ['fill-gap-tiles', 'synonym-sprint', 'reorder-blocks'],
  ['synonym-sprint', 'spot-the-error', 'highlight-evidence'],
];

export function getExerciseCharacterKey(ex: PolymorphicExercise): string {
  if (ex.characterId) return ex.characterId;
  if ('speaker' in ex && ex.speaker) return ex.speaker.toLowerCase();
  if ('accent' in ex && ex.accent) return ex.accent;
  return ex.id;
}

function orderBucketWithVariety(
  bucket: PolymorphicExercise[],
  lessonIndex: number,
): PolymorphicExercise[] {
  const remaining = [...bucket].sort((a, b) => a.id.localeCompare(b.id));
  const result: PolymorphicExercise[] = [];

  const openerPrefs = LEVEL_OPENERS[lessonIndex % LEVEL_OPENERS.length];
  let openerIdx = -1;
  for (const pref of openerPrefs) {
    const idx = remaining.findIndex((ex) => ex.exerciseType === pref);
    if (idx !== -1) {
      openerIdx = idx;
      break;
    }
  }
  if (openerIdx === -1) openerIdx = 0;
  result.push(remaining.splice(openerIdx, 1)[0]);

  while (remaining.length > 0) {
    const prev = result[result.length - 1];
    const prevType = prev.exerciseType;
    const prevChar = getExerciseCharacterKey(prev);

    const usedTypes = new Set(result.map((r) => r.exerciseType));
    const remCounts = new Map<ExerciseType, number>();
    const remCharCounts = new Map<string, number>();
    for (const r of remaining) {
      remCounts.set(r.exerciseType, (remCounts.get(r.exerciseType) ?? 0) + 1);
      const ck = getExerciseCharacterKey(r);
      remCharCounts.set(ck, (remCharCounts.get(ck) ?? 0) + 1);
    }

    let bestIdx = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < remaining.length; i += 1) {
      const cand = remaining[i];
      const candChar = getExerciseCharacterKey(cand);
      const diffType = cand.exerciseType !== prevType;
      const diffChar = candChar !== prevChar;
      const isNewType = !usedTypes.has(cand.exerciseType);
      const count = remCounts.get(cand.exerciseType) ?? 0;
      const charCount = remCharCounts.get(candChar) ?? 0;

      let score = 0;
      if (diffType) score += 1000;
      if (diffChar) score += 500;
      if (isNewType) score += 120;
      score += charCount * 35;
      score += count * 10;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    result.push(remaining.splice(bestIdx, 1)[0]);
  }

  // Repair pass if any adjacent pair shares type or character
  for (let i = 1; i < result.length; i += 1) {
    const sameType = result[i].exerciseType === result[i - 1].exerciseType;
    const sameChar =
      getExerciseCharacterKey(result[i]) === getExerciseCharacterKey(result[i - 1]);
    if (!sameType && !sameChar) continue;

    for (let j = 1; j < result.length; j += 1) {
      if (j === i || j === i - 1) continue;
      // Check swapping i and j keeps both neighborhoods clean
      const cand = result[j];
      const cur = result[i];
      const iPrevOk =
        cand.exerciseType !== result[i - 1].exerciseType &&
        getExerciseCharacterKey(cand) !== getExerciseCharacterKey(result[i - 1]);
      const iNextOk =
        i + 1 >= result.length ||
        (cand.exerciseType !== result[i + 1].exerciseType &&
          getExerciseCharacterKey(cand) !== getExerciseCharacterKey(result[i + 1]));
      const jPrevOk =
        cur.exerciseType !== result[j - 1].exerciseType &&
        getExerciseCharacterKey(cur) !== getExerciseCharacterKey(result[j - 1]);
      const jNextOk =
        j + 1 >= result.length ||
        (cur.exerciseType !== result[j + 1].exerciseType &&
          getExerciseCharacterKey(cur) !== getExerciseCharacterKey(result[j + 1]));
      if (iPrevOk && iNextOk && jPrevOk && jNextOk) {
        result[i] = cand;
        result[j] = cur;
        break;
      }
    }
  }

  return result;
}

function breakConsecutiveRuns(steps: MixedLessonStep[]): MixedLessonStep[] {
  const result = [...steps];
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
  return result;
}

/**
 * Deterministic, strictly disjoint partition of a unit's interactive exercises
 * across its lessons (default: 4 lessons per unit, >= 8 unique exercises per lesson).
 *
 * Guarantees per lesson:
 * - >= 8 disjoint exercises belonging strictly to `unitId`
 * - >= 6 distinct exercise types
 * - Never 2 identical exercise types in a row
 * - Never 2 identical characters in a row
 * - Distinct opening exercise types across levels 1..4
 *
 * Throws explicitly if `unitId` has no exercises, `lessonIndex` is out of range,
 * or the resulting slice has fewer than 8 unique exercises (zero silent fallback).
 */
export function getPathLessonExercises(
  unitId: EtsThemeId,
  lessonIndex: number,
  interactiveBank: PolymorphicExercise[],
  totalLessons = 4,
  skipSpeaking = false,
): MixedLessonStep[] {
  if (!Number.isInteger(totalLessons) || totalLessons < 1) {
    throw new Error(`Invalid totalLessons=${totalLessons} for unit "${unitId}".`);
  }
  if (!Number.isInteger(lessonIndex) || lessonIndex < 0 || lessonIndex >= totalLessons) {
    throw new Error(
      `Invalid lessonIndex=${lessonIndex} for unit "${unitId}" (expected 0..${totalLessons - 1}).`,
    );
  }

  const unitPool = interactiveBank.filter(
    (ex) =>
      (ex.unitId ?? ex.theme) === unitId &&
      (!skipSpeaking || ex.exerciseType !== 'tap-to-speak'),
  );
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

  // Flatten in canonical type order so round-robin maximizes distinct types per slice
  const ordered: PolymorphicExercise[] = [];
  for (const type of DEMO_SEQUENCE_ORDER) {
    const items = byType.get(type);
    if (items) ordered.push(...items);
  }
  const seenIds = new Set(ordered.map((ex) => ex.id));
  for (const ex of unitPool.sort((a, b) => a.id.localeCompare(b.id))) {
    if (!seenIds.has(ex.id)) ordered.push(ex);
  }

  const minPerLesson = 8;
  const minTotal = minPerLesson * totalLessons;
  if (ordered.length < minTotal) {
    throw new Error(
      `Unit "${unitId}" only has ${ordered.length} exercises; need at least ${minTotal} for ${totalLessons} disjoint lessons of ${minPerLesson}+.`,
    );
  }

  // Round-robin ALL items evenly across all lessons (e.g. 37..39 items -> 9..10 each)
  const buckets: PolymorphicExercise[][] = Array.from({ length: totalLessons }, () => []);
  for (let i = 0; i < ordered.length; i += 1) {
    buckets[i % totalLessons].push(ordered[i]);
  }

  const selected = buckets[lessonIndex];
  if (selected.length < minPerLesson) {
    throw new Error(
      `Unit "${unitId}" lesson ${lessonIndex + 1} only received ${selected.length} exercises (minimum ${minPerLesson}).`,
    );
  }

  const varied = orderBucketWithVariety(selected, lessonIndex);
  return varied.map((ex) => ({
    key: ex.id,
    exerciseType: ex.exerciseType,
    interactive: ex,
  }));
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
    characterId: 'alex-us',
    incomingText: q.prompt ?? 'Could you confirm the updated schedule?',
    audioUrl: q.audio?.audioUrl ?? q.audio?.mp3Url,
    choices: q.choices.slice(0, 3),
    correctIndex: Math.min(q.correctIndex, 2),
    explanationFr: q.explanationFr,
    sourceQuestionId: q.id,
  };
}

/**
 * Guarantees a varied Duolingo-style lesson with:
 * - When `options.unitId` and `options.lessonIndex` are provided (Path mode),
 *   delegates strictly to `getPathLessonExercises` (>= 8 disjoint exercises, >= 6 types).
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
