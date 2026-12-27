import type {
  EtsThemeId,
  GrammarTag,
  PathNode,
  PathUnit,
  PolymorphicExercise,
  ToeicPart,
  ToeicPassageGroup,
  ToeicQuestion,
} from '../types/toeic';
import { getPathLessonExercises, type MixedLessonStep } from '../engine/lessonMixer';

export interface ListeningExamPayload {
  examId: string;
  title: string;
  section: 'listening';
  totalQuestions: number;
  part1: ToeicQuestion[];
  part2: ToeicQuestion[];
  part3: ToeicPassageGroup[];
  part4: ToeicPassageGroup[];
}

export interface ReadingExamPayload {
  examId: string;
  title: string;
  section: 'reading';
  totalQuestions: number;
  part5: ToeicQuestion[];
  part6: ToeicPassageGroup[];
  part7: ToeicPassageGroup[];
}

export interface LoadedContentBundle {
  listening: ListeningExamPayload;
  reading: ReadingExamPayload;
  pathUnits: PathUnit[];
  questionsById: Map<string, ToeicQuestion>;
  groupsByQuestionId: Map<string, ToeicPassageGroup>;
  allQuestions: ToeicQuestion[];
}

let cachedBundle: LoadedContentBundle | null = null;
let loadingPromise: Promise<LoadedContentBundle> | null = null;

const STARTER_UNIT_FILES = [
  'unit-offices.json',
  'unit-personnel.json',
  'unit-travel.json',
] as const;

interface StarterUnitPayload {
  questions?: ToeicQuestion[];
  groups?: ToeicPassageGroup[];
}

function indexQuestions(
  listening: ListeningExamPayload,
  reading: ReadingExamPayload,
  starterUnits: StarterUnitPayload[] = [],
): {
  questionsById: Map<string, ToeicQuestion>;
  groupsByQuestionId: Map<string, ToeicPassageGroup>;
  allQuestions: ToeicQuestion[];
} {
  const questionsById = new Map<string, ToeicQuestion>();
  const groupsByQuestionId = new Map<string, ToeicPassageGroup>();
  const allQuestions: ToeicQuestion[] = [];

  const addSingle = (q: ToeicQuestion) => {
    if (questionsById.has(q.id)) return;
    questionsById.set(q.id, q);
    allQuestions.push(q);
  };

  const addGroup = (g: ToeicPassageGroup) => {
    for (const q of g.questions) {
      if (questionsById.has(q.id)) continue;
      questionsById.set(q.id, q);
      groupsByQuestionId.set(q.id, g);
      allQuestions.push(q);
    }
  };

  listening.part1.forEach(addSingle);
  listening.part2.forEach(addSingle);
  listening.part3.forEach(addGroup);
  listening.part4.forEach(addGroup);
  reading.part5.forEach(addSingle);
  reading.part6.forEach(addGroup);
  reading.part7.forEach(addGroup);

  for (const unit of starterUnits) {
    if (Array.isArray(unit.questions)) {
      unit.questions.forEach(addSingle);
    }
    if (Array.isArray(unit.groups)) {
      unit.groups.forEach(addGroup);
    }
  }

  return { questionsById, groupsByQuestionId, allQuestions };
}

function normalizeListening(raw: Record<string, unknown>): ListeningExamPayload {
  if (Array.isArray(raw.part1)) {
    return raw as unknown as ListeningExamPayload;
  }
  const questions = (Array.isArray(raw.questions) ? raw.questions : []) as ToeicQuestion[];
  const groups = (Array.isArray(raw.groups) ? raw.groups : []) as ToeicPassageGroup[];
  return {
    examId: String(raw.examId ?? 'exam-1'),
    title: String(raw.title ?? 'TOEIC Listening Test 1 (100 Q)'),
    section: 'listening',
    totalQuestions: Number(raw.totalQuestions ?? 100),
    part1: questions.filter((q) => q.part === 1),
    part2: questions.filter((q) => q.part === 2),
    part3: groups.filter((g) => g.part === 3),
    part4: groups.filter((g) => g.part === 4),
  };
}

function normalizeReading(raw: Record<string, unknown>): ReadingExamPayload {
  if (Array.isArray(raw.part5)) {
    return raw as unknown as ReadingExamPayload;
  }
  const questions = (Array.isArray(raw.questions) ? raw.questions : []) as ToeicQuestion[];
  const groups = (Array.isArray(raw.groups) ? raw.groups : []) as ToeicPassageGroup[];
  return {
    examId: String(raw.examId ?? 'exam-1'),
    title: String(raw.title ?? 'TOEIC Reading Test 1 (100 Q)'),
    section: 'reading',
    totalQuestions: Number(raw.totalQuestions ?? 100),
    part5: questions.filter((q) => q.part === 5),
    part6: groups.filter((g) => g.part === 6),
    part7: groups.filter((g) => g.part === 7),
  };
}

export async function loadAllContent(): Promise<LoadedContentBundle> {
  if (cachedBundle) return cachedBundle;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    const [listeningRes, readingRes, pathRes, unit0Res] = await Promise.all([
      fetch('/data/toeic/exam-1-listening.json'),
      fetch('/data/toeic/exam-1-reading.json'),
      fetch('/data/toeic/path-units.json'),
      fetch('/data/interactive/unit-0-foundations.json').catch(() => null),
    ]);

    if (!listeningRes.ok || !readingRes.ok || !pathRes.ok) {
      throw new Error('Impossible de charger les données TOEIC locales.');
    }

    const listening = normalizeListening((await listeningRes.json()) as Record<string, unknown>);
    const reading = normalizeReading((await readingRes.json()) as Record<string, unknown>);
    const pathData = (await pathRes.json()) as { units: PathUnit[] } | PathUnit[];
    const baseUnits = Array.isArray(pathData) ? pathData : pathData.units;
    const cefrTiers: Array<'A2/B1' | 'B1/B2' | 'B2/C1'> = [
      'A2/B1', 'A2/B1', 'A2/B1', 'A2/B1',
      'B1/B2', 'B1/B2', 'B1/B2', 'B1/B2', 'B1/B2',
      'B2/C1', 'B2/C1', 'B2/C1', 'B2/C1',
    ];
    const annotatedUnits: PathUnit[] = baseUnits.map((u, idx) => ({
      ...u,
      cefrTier: u.cefrTier ?? cefrTiers[idx] ?? 'B1/B2',
    }));
    let pathUnits: PathUnit[] = annotatedUnits;
    if (unit0Res && unit0Res.ok) {
      try {
        const unit0 = (await unit0Res.json()) as PathUnit;
        if (unit0 && Array.isArray(unit0.nodes)) {
          pathUnits = [unit0, ...annotatedUnits];
        }
      } catch {
        // Ignore malformed unit-0 fallback
      }
    }

    const starterResults = await Promise.allSettled(
      STARTER_UNIT_FILES.map(async (file) => {
        const res = await fetch(`/data/toeic/${file}`);
        if (!res.ok) return null;
        return (await res.json()) as StarterUnitPayload;
      }),
    );

    const starterUnits: StarterUnitPayload[] = [];
    for (const result of starterResults) {
      if (result.status === 'fulfilled' && result.value) {
        starterUnits.push(result.value);
      }
    }

    // Also index Exam 2 & Exam 3 (total 600+ questions available for drills & daily mix)
    const extraExamResults = await Promise.allSettled(
      [2, 3].map(async (n) => {
        const res = await fetch(`/data/exams/exam_0${n}.json`);
        if (!res.ok) return null;
        return (await res.json()) as {
          listening?: Record<string, unknown>;
          reading?: Record<string, unknown>;
        };
      }),
    );
    for (const result of extraExamResults) {
      if (result.status === 'fulfilled' && result.value) {
        const exL = result.value.listening ? normalizeListening(result.value.listening) : null;
        const exR = result.value.reading ? normalizeReading(result.value.reading) : null;
        if (exL) {
          starterUnits.push({
            questions: [...exL.part1, ...exL.part2],
            groups: [...exL.part3, ...exL.part4],
          });
        }
        if (exR) {
          starterUnits.push({
            questions: [...exR.part5],
            groups: [...exR.part6, ...exR.part7],
          });
        }
      }
    }

    const indexed = indexQuestions(listening, reading, starterUnits);
    cachedBundle = {
      listening,
      reading,
      pathUnits,
      ...indexed,
    };
    return cachedBundle;
  })();

  try {
    return await loadingPromise;
  } finally {
    loadingPromise = null;
  }
}

export async function loadPathUnits(): Promise<PathUnit[]> {
  const bundle = await loadAllContent();
  return bundle.pathUnits;
}

export async function loadListeningExam(): Promise<ListeningExamPayload> {
  const bundle = await loadAllContent();
  return bundle.listening;
}

export async function loadReadingExam(): Promise<ReadingExamPayload> {
  const bundle = await loadAllContent();
  return bundle.reading;
}

export async function getQuestionsByIds(ids: string[]): Promise<ToeicQuestion[]> {
  const bundle = await loadAllContent();
  const result: ToeicQuestion[] = [];
  for (const id of ids) {
    const q = bundle.questionsById.get(id);
    if (q) result.push(q);
  }
  return result;
}

export async function getGroupForQuestion(
  questionId: string,
): Promise<ToeicPassageGroup | undefined> {
  const bundle = await loadAllContent();
  return bundle.groupsByQuestionId.get(questionId);
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function getDrillQuestions(options: {
  part?: ToeicPart;
  theme?: EtsThemeId;
  grammarTag?: GrammarTag;
  limit?: number;
}): Promise<ToeicQuestion[]> {
  const bundle = await loadAllContent();
  const limit = options.limit ?? 10;

  let pool = bundle.allQuestions;
  if (options.part !== undefined) {
    pool = pool.filter((q) => q.part === options.part);
  }
  if (options.theme !== undefined) {
    pool = pool.filter((q) => q.theme === options.theme);
  }
  if (options.grammarTag !== undefined) {
    pool = pool.filter((q) => q.grammarTag === options.grammarTag);
  }

  return shuffleArray(pool).slice(0, limit);
}

export async function getPartQuestionCounts(): Promise<Record<ToeicPart, number>> {
  const bundle = await loadAllContent();
  const counts: Record<ToeicPart, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
  for (const q of bundle.allQuestions) {
    counts[q.part] = (counts[q.part] ?? 0) + 1;
  }
  return counts;
}

export async function getDailyMixQuestions(limit = 10): Promise<ToeicQuestion[]> {
  const bundle = await loadAllContent();
  const singles = bundle.allQuestions.filter((q) => q.part === 1 || q.part === 2 || q.part === 5);
  return shuffleArray(singles.length >= limit ? singles : bundle.allQuestions).slice(0, limit);
}

/** 12-question express placement test covering Parts 1, 2, 5, 6 & 7. */
export async function getPlacementTestQuestions(): Promise<ToeicQuestion[]> {
  const bundle = await loadAllContent();
  const pick = (part: ToeicPart, n: number) =>
    shuffleArray(bundle.allQuestions.filter((q) => q.part === part)).slice(0, n);
  return [...pick(1, 2), ...pick(2, 3), ...pick(5, 4), ...pick(6, 1), ...pick(7, 2)].slice(0, 12);
}

export async function loadExamByNumber(examNumber: 1 | 2 | 3): Promise<{
  title: string;
  listening: ListeningExamPayload;
  reading: ReadingExamPayload;
}> {
  try {
    const res = await fetch(`/data/exams/exam_0${examNumber}.json`);
    if (res.ok) {
      const raw = (await res.json()) as {
        title: string;
        listening: Record<string, unknown>;
        reading: Record<string, unknown>;
      };
      return {
        title: raw.title,
        listening: normalizeListening(raw.listening),
        reading: normalizeReading(raw.reading),
      };
    }
  } catch {
    // Fallback to Exam 1 bundle
  }
  const bundle = await loadAllContent();
  return {
    title: `Examen Blanc ${examNumber}`,
    listening: bundle.listening,
    reading: bundle.reading,
  };
}

let cachedInteractive: PolymorphicExercise[] | null = null;

export async function loadInteractiveExercises(): Promise<PolymorphicExercise[]> {
  if (cachedInteractive) return cachedInteractive;
  try {
    const res = await fetch('/data/interactive/exercises.json');
    if (!res.ok) return [];
    const raw = (await res.json()) as { exercises?: PolymorphicExercise[] };
    cachedInteractive = Array.isArray(raw.exercises) ? raw.exercises : [];
    return cachedInteractive;
  } catch {
    return [];
  }
}

export async function getPathLessonSteps(
  unit: PathUnit,
  node: PathNode,
  skipSpeaking = false,
): Promise<MixedLessonStep[]> {
  const interactiveBank = await loadInteractiveExercises();
  const unitId = unit.unitId ?? unit.theme;
  return getPathLessonExercises(unitId, node.index, interactiveBank, unit.nodes.length, skipSpeaking);
}

/** Clear in-memory cache (useful in unit tests). */
export function clearContentCache(): void {
  cachedBundle = null;
  loadingPromise = null;
  cachedInteractive = null;
}
