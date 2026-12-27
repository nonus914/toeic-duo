export const SPEAKING_MUTE_DURATION_MS = 15 * 60 * 1000;
export const SPEAKING_PASS_RATIO = 0.75;

const CONTRACTION_MAP: Record<string, string[]> = {
  "don't": ['do', 'not'],
  "doesn't": ['does', 'not'],
  "didn't": ['did', 'not'],
  "can't": ['cannot'],
  "cannot": ['cannot'],
  "won't": ['will', 'not'],
  "wouldn't": ['would', 'not'],
  "shouldn't": ['should', 'not'],
  "couldn't": ['could', 'not'],
  "isn't": ['is', 'not'],
  "aren't": ['are', 'not'],
  "wasn't": ['was', 'not'],
  "weren't": ['were', 'not'],
  "haven't": ['have', 'not'],
  "hasn't": ['has', 'not'],
  "hadn't": ['had', 'not'],
  "i'm": ['i', 'am'],
  "you're": ['you', 'are'],
  "we're": ['we', 'are'],
  "they're": ['they', 'are'],
  "he's": ['he', 'is'],
  "she's": ['she', 'is'],
  "it's": ['it', 'is'],
  "that's": ['that', 'is'],
  "there's": ['there', 'is'],
  "i'll": ['i', 'will'],
  "you'll": ['you', 'will'],
  "we'll": ['we', 'will'],
  "they'll": ['they', 'will'],
  "he'll": ['he', 'will'],
  "she'll": ['she', 'will'],
  "i've": ['i', 'have'],
  "you've": ['you', 'have'],
  "we've": ['we', 'have'],
  "they've": ['they', 'have'],
  "i'd": ['i', 'would'],
  "we'd": ['we', 'would'],
  "let's": ['let', 'us'],
};

/**
 * Normalizes English text for forgiving pronunciation matching:
 * lowercase, removes punctuation, normalizes curly apostrophes, and expands contractions.
 */
export function normalizeSpokenText(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/[\u2018\u2019`]/g, "'")
    .replace(/[^a-z0-9'\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return [];

  const out: string[] = [];
  for (const raw of cleaned.split(' ')) {
    const token = raw.replace(/^'+|'+$/g, '');
    if (!token) continue;
    const expanded = CONTRACTION_MAP[token];
    if (expanded) {
      out.push(...expanded);
    } else if (token === 'cant') {
      out.push('cannot');
    } else if (token === 'dont') {
      out.push('do', 'not');
    } else {
      out.push(token);
    }
  }
  return out;
}

export interface SpokenWordState {
  word: string;
  matched: boolean;
}

export interface SpokenEvaluation {
  wordStates: SpokenWordState[];
  matchedCount: number;
  totalCount: number;
  ratio: number;
  passed: boolean;
}

export function evaluateSpokenTranscript(
  targetSentence: string,
  spokenTranscript: string,
  passRatio = SPEAKING_PASS_RATIO,
): SpokenEvaluation {
  const displayWords = targetSentence.trim().split(/\s+/).filter(Boolean);
  const spokenTokens = normalizeSpokenText(spokenTranscript);

  // Build frequency bag of spoken tokens (plus treat "can not" as "cannot")
  const spokenCounts = new Map<string, number>();
  for (let i = 0; i < spokenTokens.length; i += 1) {
    const t = spokenTokens[i];
    spokenCounts.set(t, (spokenCounts.get(t) ?? 0) + 1);
    if (t === 'can' && spokenTokens[i + 1] === 'not') {
      spokenCounts.set('cannot', (spokenCounts.get('cannot') ?? 0) + 1);
    }
  }

  let matchedCount = 0;
  const wordStates: SpokenWordState[] = displayWords.map((word) => {
    const parts = normalizeSpokenText(word);
    if (parts.length === 0) return { word, matched: true };

    const allMatched = parts.every((p) => (spokenCounts.get(p) ?? 0) > 0);
    if (allMatched) {
      parts.forEach((p) => {
        const cur = spokenCounts.get(p) ?? 0;
        if (cur > 0) spokenCounts.set(p, cur - 1);
      });
      matchedCount += 1;
      return { word, matched: true };
    }

    return { word, matched: false };
  });

  const totalCount = displayWords.length;
  const ratio = totalCount > 0 ? matchedCount / totalCount : 0;

  return {
    wordStates,
    matchedCount,
    totalCount,
    ratio,
    passed: totalCount > 0 && ratio >= passRatio,
  };
}

export function isSpeakingMuted(
  muteSpeakingUntil: number | null | undefined,
  nowMs = Date.now(),
): boolean {
  return Boolean(muteSpeakingUntil && muteSpeakingUntil > nowMs);
}
