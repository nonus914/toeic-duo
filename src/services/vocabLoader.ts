import type { EtsThemeId } from '../types/toeic';
import { VOCAB_BANK } from '../data/vocabData';

export interface TslVocabItem {
  id: string;
  word: string;
  en: string;
  partOfSpeech: string;
  pos: string;
  translationFr: string;
  fr: string;
  exampleEn: string;
  exampleFr: string;
  tipFr: string;
  trapFr?: string;
  sectionId: string;
  unitId: EtsThemeId;
  theme: EtsThemeId;
  frequencyRank: number;
  cefrLevel?: string;
  packIndex?: number;
  packLabel?: string;
  audioUrl?: string;
}

export type VocabDeckId = 'tsl' | 'false-friends' | 'irregular-verbs';

export interface TslVocabBundle {
  source: string;
  license: string;
  url: string;
  totalAvailable: number;
  count: number;
  audioPregenerated: number;
  items: TslVocabItem[];
}

interface RawTslPayload {
  source: string;
  license: string;
  url: string;
  totalAvailable: number;
  count: number;
  audioPregenerated?: number;
  items: Array<{
    id: string;
    word: string;
    partOfSpeech: string;
    translationFr: string;
    exampleEn: string;
    exampleFr: string;
    tipFr?: string;
    trapFr?: string;
    sectionId: string;
    unitId: EtsThemeId;
    frequencyRank: number;
    cefrLevel?: string;
    packIndex?: number;
    packLabel?: string;
    audioUrl?: string;
  }>;
}

let cachedBundle: TslVocabBundle | null = null;
let loadingPromise: Promise<TslVocabBundle> | null = null;

function buildFallbackBundle(): TslVocabBundle {
  const items: TslVocabItem[] = VOCAB_BANK.map((v, idx) => ({
    id: v.id,
    word: v.en,
    en: v.en,
    partOfSpeech: v.pos,
    pos: v.pos,
    translationFr: v.fr,
    fr: v.fr,
    exampleEn: v.exampleEn,
    exampleFr: v.fr,
    tipFr: v.tipFr,
    sectionId: 'sec-1',
    unitId: v.theme,
    theme: v.theme,
    frequencyRank: idx + 1,
  }));
  return {
    source: 'TOEIC Master Fallback',
    license: 'CC BY-SA 4.0',
    url: 'https://www.newgeneralservicelist.com/',
    totalAvailable: 1250,
    count: items.length,
    audioPregenerated: 0,
    items,
  };
}

export async function loadTslVocab(): Promise<TslVocabBundle> {
  if (cachedBundle) return cachedBundle;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    try {
      const res = await fetch('/data/vocab/tsl_vocab.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = (await res.json()) as RawTslPayload;
      const items: TslVocabItem[] = raw.items.map((item) => ({
        id: item.id,
        word: item.word,
        en: item.word,
        partOfSpeech: item.partOfSpeech,
        pos: item.partOfSpeech,
        translationFr: item.translationFr,
        fr: item.translationFr,
        exampleEn: item.exampleEn,
        exampleFr: item.exampleFr,
        tipFr: item.tipFr ?? `Mot TSL haute fréquence (#${item.frequencyRank}).`,
        sectionId: item.sectionId,
        unitId: item.unitId,
        theme: item.unitId,
        frequencyRank: item.frequencyRank,
        cefrLevel: item.cefrLevel,
        packIndex: item.packIndex,
        packLabel: item.packLabel,
        trapFr: item.trapFr,
        audioUrl: item.audioUrl,
      }));
      cachedBundle = {
        source: raw.source,
        license: raw.license,
        url: raw.url,
        totalAvailable: raw.totalAvailable,
        count: raw.count,
        audioPregenerated: raw.audioPregenerated ?? 0,
        items,
      };
      return cachedBundle;
    } catch {
      cachedBundle = buildFallbackBundle();
      return cachedBundle;
    }
  })();

  try {
    return await loadingPromise;
  } finally {
    loadingPromise = null;
  }
}

export async function loadFoundationDeck(
  deck: 'false-friends' | 'irregular-verbs',
): Promise<TslVocabItem[]> {
  const file = deck === 'false-friends' ? 'false_friends.json' : 'irregular_verbs.json';
  try {
    const res = await fetch(`/data/vocab/${file}`);
    if (!res.ok) return [];
    const raw = (await res.json()) as {
      items: Array<{
        id: string;
        word: string;
        partOfSpeech: string;
        translationFr: string;
        exampleEn: string;
        exampleFr: string;
        tipFr?: string;
        trapFr?: string;
        sectionId: string;
        unitId: EtsThemeId;
        frequencyRank: number;
        cefrLevel?: string;
      }>;
    };
    return (raw.items ?? []).map((item) => ({
      id: item.id,
      word: item.word,
      en: item.word,
      partOfSpeech: item.partOfSpeech,
      pos: item.partOfSpeech,
      translationFr: item.translationFr,
      fr: item.translationFr,
      exampleEn: item.exampleEn,
      exampleFr: item.exampleFr,
      tipFr: item.tipFr ?? '',
      trapFr: item.trapFr,
      sectionId: item.sectionId,
      unitId: item.unitId,
      theme: item.unitId,
      frequencyRank: item.frequencyRank,
      cefrLevel: item.cefrLevel ?? 'A2/B1',
    }));
  } catch {
    return [];
  }
}

export function clearTslVocabCache(): void {
  cachedBundle = null;
  loadingPromise = null;
}
