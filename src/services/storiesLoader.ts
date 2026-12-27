import type { ToeicStory } from '../types/toeic';

let storiesCache: ToeicStory[] | null = null;

export async function loadToeicStories(): Promise<ToeicStory[]> {
  if (storiesCache) return storiesCache;
  const res = await fetch('/data/stories/toeic_stories.json');
  if (!res.ok) {
    throw new Error(`Impossible de charger les Stories TOEIC (HTTP ${res.status}).`);
  }
  const data = (await res.json()) as { stories?: ToeicStory[] };
  const list = Array.isArray(data.stories) ? data.stories : [];
  storiesCache = list;
  return list;
}

export async function getStoryForUnit(unitId: string): Promise<ToeicStory | null> {
  const list = await loadToeicStories();
  return list.find((s) => s.unitId === unitId) ?? null;
}
