import {
  State,
  Rating,
  createEmptyCard,
  fsrs,
  generatorParameters,
  type Card,
  type Grade,
} from 'ts-fsrs';
import { db, type ToeicMasterDB } from '../db/database';
import {
  GRAMMAR_TAGS,
  type CardRecord,
  type FsrsCardState,
  type GrammarMasteryStat,
  type PartAccuracyStat,
  type ReviewRating,
  type ReviewRecord,
  type SessionMode,
  type ToeicPart,
  type ToeicQuestion,
} from '../types/toeic';

export const FSRS_DESIRED_RETENTION = 0.9;
export const LEECH_THRESHOLD = 4;
export const FAST_RESPONSE_THRESHOLD_MS = 12_000;
export const SLOW_RESPONSE_THRESHOLD_MS = 35_000;

export const fsrsParams = generatorParameters({
  request_retention: FSRS_DESIRED_RETENTION,
  enable_fuzz: false,
  enable_short_term: true,
  learning_steps: ['1m', '10m'],
  relearning_steps: ['10m'],
});

export const fsrsScheduler = fsrs(fsrsParams);

function stateToString(state: State): FsrsCardState {
  switch (state) {
    case State.Learning:
      return 'learning';
    case State.Review:
      return 'review';
    case State.Relearning:
      return 'relearning';
    case State.New:
    default:
      return 'new';
  }
}

function stringToState(state: FsrsCardState): State {
  switch (state) {
    case 'learning':
      return State.Learning;
    case 'review':
      return State.Review;
    case 'relearning':
      return State.Relearning;
    case 'new':
    default:
      return State.New;
  }
}

function ratingToGrade(rating: ReviewRating): Grade {
  switch (rating) {
    case 'again':
      return Rating.Again;
    case 'hard':
      return Rating.Hard;
    case 'easy':
      return Rating.Easy;
    case 'good':
    default:
      return Rating.Good;
  }
}

export function mapOutcomeToRating(
  isCorrect: boolean,
  responseTimeMs: number,
  usedHint = false
): ReviewRating {
  if (!isCorrect) {
    return 'again';
  }
  if (usedHint || responseTimeMs >= SLOW_RESPONSE_THRESHOLD_MS) {
    return 'hard';
  }
  if (responseTimeMs > 0 && responseTimeMs <= FAST_RESPONSE_THRESHOLD_MS) {
    return 'easy';
  }
  return 'good';
}

function toFsrsCard(record: CardRecord | undefined, now: Date): Card {
  if (!record) {
    return createEmptyCard(now);
  }

  return {
    due: new Date(record.due),
    stability: record.stability,
    difficulty: record.difficulty,
    elapsed_days: record.elapsedDays,
    scheduled_days: record.scheduledDays,
    learning_steps: record.learningSteps,
    reps: record.reps,
    lapses: record.lapses,
    state: stringToState(record.state),
    last_review: record.lastReview ? new Date(record.lastReview) : undefined,
  };
}

function fromFsrsCard(
  question: ToeicQuestion,
  nextCard: Card,
  previous: CardRecord | undefined,
  isCorrect: boolean
): CardRecord {
  const previousLapses = previous?.lapses ?? 0;
  // Ensure every missed review increments lapses cleanly when coming from a learned/reviewed card
  // and also track total consecutive/cumulative struggles so leech detection works reliably.
  const nextLapses = Math.max(nextCard.lapses, !isCorrect ? previousLapses + 1 : previousLapses);
  const isLeech = nextLapses >= LEECH_THRESHOLD || Boolean(previous?.isLeech && !isCorrect);

  return {
    questionId: question.id,
    part: question.part,
    theme: question.theme,
    grammarTag: question.grammarTag,
    state: stateToString(nextCard.state),
    due: nextCard.due.getTime(),
    stability: nextCard.stability,
    difficulty: nextCard.difficulty,
    elapsedDays: nextCard.elapsed_days,
    scheduledDays: nextCard.scheduled_days,
    learningSteps: nextCard.learning_steps,
    reps: nextCard.reps,
    lapses: nextLapses,
    lastReview: nextCard.last_review ? nextCard.last_review.getTime() : undefined,
    isLeech,
    suspended: previous?.suspended ?? false,
    fsrsData: {
      due: nextCard.due.toISOString(),
      stability: nextCard.stability,
      difficulty: nextCard.difficulty,
      state: nextCard.state,
      reps: nextCard.reps,
      lapses: nextLapses,
      learning_steps: nextCard.learning_steps,
    },
  };
}

export interface ReviewQuestionResult {
  card: CardRecord;
  review: ReviewRecord;
  rating: ReviewRating;
}

export async function reviewQuestion(
  question: ToeicQuestion,
  isCorrect: boolean,
  responseTimeMs: number,
  mode: SessionMode,
  usedHint = false,
  selectedIndex?: number,
  database: ToeicMasterDB = db,
  now: Date = new Date()
): Promise<ReviewQuestionResult> {
  const rating = mapOutcomeToRating(isCorrect, responseTimeMs, usedHint);
  const grade = ratingToGrade(rating);

  const existing = await database.cards.get(question.id);
  const fsrsInput = toFsrsCard(existing, now);
  const scheduled = fsrsScheduler.next(fsrsInput, now, grade);
  const updatedCard = fromFsrsCard(question, scheduled.card, existing, isCorrect);

  const reviewRecord: ReviewRecord = {
    questionId: question.id,
    part: question.part,
    grammarTag: question.grammarTag,
    theme: question.theme,
    mode,
    selectedIndex: selectedIndex ?? (isCorrect ? question.correctIndex : -1),
    correctIndex: question.correctIndex,
    isCorrect,
    rating,
    responseTimeMs: Math.max(0, Math.round(responseTimeMs)),
    usedHint,
    reviewedAt: now.getTime(),
  };

  await database.transaction('rw', database.cards, database.reviews, async () => {
    await database.cards.put(updatedCard);
    const id = await database.reviews.add(reviewRecord);
    reviewRecord.id = id;
  });

  return {
    card: updatedCard,
    review: reviewRecord,
    rating,
  };
}

export async function getDueCards(
  database: ToeicMasterDB = db,
  nowMs: number = Date.now(),
  limit = 50
): Promise<CardRecord[]> {
  const due = await database.cards
    .where('due')
    .belowOrEqual(nowMs)
    .toArray();

  return due
    .filter((card) => !card.suspended)
    .sort((a, b) => a.due - b.due)
    .slice(0, limit);
}

export async function getLeechCards(
  database: ToeicMasterDB = db
): Promise<CardRecord[]> {
  const allCards = await database.cards.toArray();
  return allCards
    .filter((card) => card.isLeech && !card.suspended)
    .sort((a, b) => b.lapses - a.lapses || a.due - b.due);
}

export async function getGrammarMastery(
  database: ToeicMasterDB = db,
  nowMs: number = Date.now()
): Promise<GrammarMasteryStat[]> {
  const [reviews, cards] = await Promise.all([
    database.reviews.toArray(),
    database.cards.toArray(),
  ]);

  return GRAMMAR_TAGS.map((meta) => {
    const tagReviews = reviews.filter((r) => r.grammarTag === meta.id);
    const correctReviews = tagReviews.filter((r) => r.isCorrect).length;
    const totalReviews = tagReviews.length;
    const accuracyPct =
      totalReviews > 0 ? Math.round((correctReviews / totalReviews) * 100) : 0;

    const tagCards = cards.filter((c) => c.grammarTag === meta.id && !c.suspended);
    const dueCount = tagCards.filter((c) => c.due <= nowMs).length;
    const leechCount = tagCards.filter((c) => c.isLeech).length;

    return {
      tag: meta.id,
      labelFr: meta.labelFr,
      shortFr: meta.shortFr,
      totalReviews,
      correctReviews,
      accuracyPct,
      dueCount,
      leechCount,
    };
  });
}

export async function getPartAccuracyStats(
  database: ToeicMasterDB = db
): Promise<PartAccuracyStat[]> {
  const reviews = await database.reviews.toArray();
  const buckets = new Map<ToeicPart, { total: number; correct: number }>();
  for (const part of [1, 2, 3, 4, 5, 6, 7] as ToeicPart[]) {
    buckets.set(part, { total: 0, correct: 0 });
  }
  for (const r of reviews) {
    const b = buckets.get(r.part);
    if (!b) continue;
    b.total += 1;
    if (r.isCorrect) b.correct += 1;
  }
  return ([1, 2, 3, 4, 5, 6, 7] as ToeicPart[]).map((part) => {
    const b = buckets.get(part)!;
    return {
      part,
      totalReviews: b.total,
      correctReviews: b.correct,
      accuracyPct: b.total > 0 ? Math.round((b.correct / b.total) * 100) : 0,
    };
  });
}

export async function setCardSuspended(
  questionId: string,
  suspended: boolean,
  database: ToeicMasterDB = db
): Promise<CardRecord | undefined> {
  const existing = await database.cards.get(questionId);
  if (!existing) return undefined;
  const updated: CardRecord = { ...existing, suspended };
  await database.cards.put(updated);
  return updated;
}

export async function seedMissedQuestionsForReview(
  questions: ToeicQuestion[],
  mode: SessionMode = 'exam',
  database: ToeicMasterDB = db,
  now: Date = new Date()
): Promise<number> {
  let seeded = 0;
  for (const question of questions) {
    await reviewQuestion(question, false, SLOW_RESPONSE_THRESHOLD_MS, mode, false, -1, database, now);
    seeded += 1;
  }
  return seeded;
}
