import { db, getGrammarBlitzHistory, type ToeicMasterDB } from '../db/database';
import type {
  GrammarBlitzBankId,
  GrammarBlitzHistoryRecord,
  GrammarBlitzQuestion,
} from '../types/toeic';

interface RawGrammarBlitzBank {
  bankId: GrammarBlitzBankId;
  count: number;
  questions: GrammarBlitzQuestion[];
}

const bankCache = new Map<GrammarBlitzBankId, GrammarBlitzQuestion[]>();

function shuffleInPlace<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function loadGrammarBlitzBank(
  bank: GrammarBlitzBankId,
): Promise<GrammarBlitzQuestion[]> {
  const cached = bankCache.get(bank);
  if (cached) return cached;

  const res = await fetch(`/data/drills/${bank}_bank.json`);
  if (!res.ok) {
    throw new Error(`Impossible de charger la banque ${bank} (HTTP ${res.status}).`);
  }
  const payload = (await res.json()) as RawGrammarBlitzBank;
  const list = Array.isArray(payload.questions) ? payload.questions : [];
  bankCache.set(bank, list);
  return list;
}

export function clearGrammarBlitzCache(): void {
  bankCache.clear();
}

/**
 * Picks `count` questions prioritizing:
 * 1. Never-seen questions (shuffled)
 * 2. Questions whose last attempt was wrong (oldest seen first)
 * 3. Mastered questions (lowest seenCount, then oldest seen first)
 */
export function pickAntiRepeatQuestions(
  questions: GrammarBlitzQuestion[],
  history: GrammarBlitzHistoryRecord[],
  count = 15,
  rng: () => number = Math.random,
): GrammarBlitzQuestion[] {
  if (questions.length === 0 || count <= 0) return [];

  const historyMap = new Map<string, GrammarBlitzHistoryRecord>();
  for (const h of history) {
    historyMap.set(h.questionId, h);
  }

  const unseen: GrammarBlitzQuestion[] = [];
  const wrong: Array<{ q: GrammarBlitzQuestion; h: GrammarBlitzHistoryRecord }> = [];
  const mastered: Array<{ q: GrammarBlitzQuestion; h: GrammarBlitzHistoryRecord }> = [];

  for (const q of questions) {
    const h = historyMap.get(q.id);
    if (!h) {
      unseen.push(q);
    } else if (!h.lastCorrect) {
      wrong.push({ q, h });
    } else {
      mastered.push({ q, h });
    }
  }

  const shuffledUnseen = shuffleInPlace(unseen, rng);
  wrong.sort((a, b) => a.h.lastSeenAt - b.h.lastSeenAt);
  mastered.sort((a, b) => {
    if (a.h.seenCount !== b.h.seenCount) return a.h.seenCount - b.h.seenCount;
    return a.h.lastSeenAt - b.h.lastSeenAt;
  });

  const combined = [
    ...shuffledUnseen,
    ...wrong.map((item) => item.q),
    ...mastered.map((item) => item.q),
  ];

  return combined.slice(0, Math.min(count, questions.length));
}

export async function getGrammarBlitzProgress(
  bank: GrammarBlitzBankId,
  database: ToeicMasterDB = db,
): Promise<{ seen: number; mastered: number; total: number }> {
  const history = await getGrammarBlitzHistory(bank, database);
  const seen = history.length;
  const mastered = history.filter((h) => h.lastCorrect).length;
  return { seen, mastered, total: 100 };
}
