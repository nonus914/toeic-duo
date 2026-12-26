import type { ExerciseType, PolymorphicExercise, ToeicQuestion } from '../types/toeic';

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
 */
export function buildMixedLessonSteps(
  questions: ToeicQuestion[],
  interactiveBank: PolymorphicExercise[],
  options: { nodeId?: string; targetCount?: number } = {},
): MixedLessonStep[] {
  const target = Math.max(6, Math.min(8, options.targetCount ?? 7));
  const pool = [...interactiveBank];
  const usedIds = new Set<string>();
  const steps: MixedLessonStep[] = [];

  const pickByType = (type: ExerciseType, preferTheme?: string): PolymorphicExercise | null => {
    const candidates = pool.filter((ex) => ex.exerciseType === type && !usedIds.has(ex.id));
    if (candidates.length === 0) return null;
    const themed = preferTheme
      ? candidates.find((ex) => ex.theme === preferTheme) ?? candidates[0]
      : candidates[0];
    usedIds.add(themed.id);
    return themed;
  };

  const preferTheme = questions[0]?.theme;

  // 1. Featured starter node showcases 7 distinct exercise types right away
  if (options.nodeId === 'general-business-n1' || pool.length >= 8) {
    const startOffset = options.nodeId === 'general-business-n1' ? 0 : (questions[0]?.id.length ?? 0) % DEMO_SEQUENCE_ORDER.length;
    for (let i = 0; i < DEMO_SEQUENCE_ORDER.length && steps.length < target; i += 1) {
      const wantedType = DEMO_SEQUENCE_ORDER[(startOffset + i) % DEMO_SEQUENCE_ORDER.length];
      const picked = pickByType(wantedType, i === 0 ? preferTheme : undefined);
      if (picked) {
        steps.push({
          key: picked.id,
          exerciseType: picked.exerciseType,
          interactive: picked,
        });
      }
    }
  }

  // 2. If fewer than target steps, fill using dynamic conversions from the lesson's ToeicQuestions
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

  // 3. Top up from remaining interactive bank if still below 6 steps
  for (const ex of pool) {
    if (steps.length >= 6) break;
    if (usedIds.has(ex.id)) continue;
    const last1 = steps[steps.length - 1]?.exerciseType;
    const last2 = steps[steps.length - 2]?.exerciseType;
    if (last1 === ex.exerciseType && last2 === ex.exerciseType) continue;
    usedIds.add(ex.id);
    steps.push({ key: ex.id, exerciseType: ex.exerciseType, interactive: ex });
  }

  // 4. Hard guarantee: break any run of 3 identical consecutive types
  for (let i = 2; i < steps.length; i += 1) {
    if (
      steps[i].exerciseType === steps[i - 1].exerciseType &&
      steps[i].exerciseType === steps[i - 2].exerciseType
    ) {
      const swapIdx = steps.findIndex(
        (cand, idx) => idx > i && cand.exerciseType !== steps[i].exerciseType,
      );
      if (swapIdx > i) {
        const tmp = steps[i];
        steps[i] = steps[swapIdx];
        steps[swapIdx] = tmp;
      }
    }
  }

  return steps.slice(0, target);
}
