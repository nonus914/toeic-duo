import { db, ensureUserStats, type ToeicMasterDB } from '../db/database';
import type {
  ExplainCacheRecord,
  ExplainResponse,
  ToeicDocument,
  ToeicQuestion,
} from '../types/toeic';

export interface ExplainOptions {
  documents?: ToeicDocument[];
  database?: ToeicMasterDB;
  fetchImpl?: typeof fetch;
  endpoint?: string;
}

export function buildExplainCacheKey(questionId: string, selectedIndex: number): string {
  return `${questionId}::${selectedIndex}`;
}

function buildOfflineFallback(question: ToeicQuestion, selectedIndex: number): ExplainResponse {
  const letters = ['A', 'B', 'C', 'D'];
  const correctLetter = letters[question.correctIndex] ?? String(question.correctIndex + 1);
  const selectedLetter = letters[selectedIndex] ?? String(selectedIndex + 1);
  const statusLine =
    selectedIndex === question.correctIndex
      ? `**Bonne réponse (${correctLetter}) !**`
      : `Tu as choisi **${selectedLetter}**, la bonne réponse est **${correctLetter}**.`;

  const explanationMd = `${statusLine}\n\n${question.explanationFr}`;

  return {
    explanationMd,
    model: 'offline-local',
    source: 'offline',
  };
}

function summarizeDocuments(documents?: ToeicDocument[]): string | undefined {
  if (!documents || documents.length === 0) return undefined;
  return documents
    .map((doc) => `[${doc.title}] ${doc.content.slice(0, 600)}`)
    .join('\n---\n');
}

export async function explainAnswer(
  question: ToeicQuestion,
  selectedIndex: number,
  options: ExplainOptions = {}
): Promise<ExplainResponse> {
  const database = options.database ?? db;
  const fetchImpl = options.fetchImpl ?? (typeof fetch !== 'undefined' ? fetch : undefined);
  const endpoint = options.endpoint ?? '/api/explain';
  const cacheKey = buildExplainCacheKey(question.id, selectedIndex);

  // 1. Check Dexie cache first
  try {
    const cached = await database.explainCache.get(cacheKey);
    if (cached && cached.explanationMd) {
      return {
        explanationMd: cached.explanationMd,
        model: cached.model,
        source: 'cache',
        cachedAt: cached.createdAt,
      };
    }
  } catch {
    // Ignore cache read failures and continue to network / offline fallback
  }

  // 2. If offline or fetch unavailable, return local explanation immediately
  if (!fetchImpl || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return buildOfflineFallback(question, selectedIndex);
  }

  // 3. Read optional API access token from userStats
  let apiToken = '';
  try {
    const stats = await ensureUserStats(database);
    apiToken = stats.apiToken?.trim() ?? '';
  } catch {
    apiToken = '';
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (apiToken) {
    headers['X-App-Token'] = apiToken;
  }

  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        questionId: question.id,
        part: question.part,
        theme: question.theme,
        prompt: question.prompt,
        choices: question.choices,
        correctIndex: question.correctIndex,
        selectedIndex,
        grammarTag: question.grammarTag,
        transcript: question.audio?.transcript,
        documentContext: summarizeDocuments(options.documents),
        fallbackExplanationFr: question.explanationFr,
      }),
    });

    if (!response.ok) {
      return buildOfflineFallback(question, selectedIndex);
    }

    const data = (await response.json()) as {
      explanationMd?: string;
      model?: string;
      source?: 'api' | 'offline';
    };

    const explanationMd = data.explanationMd?.trim();
    if (!explanationMd) {
      return buildOfflineFallback(question, selectedIndex);
    }

    const record: ExplainCacheRecord = {
      cacheKey,
      questionId: question.id,
      selectedIndex,
      explanationMd,
      model: data.model ?? 'gemini-3.8-flash',
      source: 'api',
      createdAt: Date.now(),
    };

    try {
      await database.explainCache.put(record);
    } catch {
      // Cache write failure should not block showing the explanation
    }

    return {
      explanationMd: record.explanationMd,
      model: record.model,
      source: 'api',
      cachedAt: record.createdAt,
    };
  } catch {
    return buildOfflineFallback(question, selectedIndex);
  }
}

export const explainService = {
  explainAnswer,
  buildExplainCacheKey,
};
