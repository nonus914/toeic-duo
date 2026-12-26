import { describe, it, expect } from 'vitest';
import path from 'node:path';
// @ts-expect-error ESM validator script has no .d.ts declaration
import { validateToeicContent, ETS_THEMES } from '../../scripts/validate-toeic-content.mjs';

describe('TOEIC Content QA Validation', () => {
  it('passes all 7 official ETS content rules for public/data/toeic', () => {
    const dataDir = path.resolve(process.cwd(), 'public/data/toeic');
    const result = validateToeicContent(dataDir);

    if (!result.ok) {
      throw new Error(`TOEIC content validation failed:\n${result.errors.join('\n')}`);
    }

    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.stats.totalQuestions).toBeGreaterThanOrEqual(200);
    expect(result.stats.exam1Counts).toEqual({
      1: 6,
      2: 25,
      3: 39,
      4: 30,
      5: 30,
      6: 16,
      7: 54,
    });
    expect(result.stats.exam1GroupCounts).toEqual({
      3: 13,
      4: 10,
      6: 4,
    });
    expect(result.stats.p7SingleQuestions).toBe(29);
    expect(result.stats.p7MultiQuestions).toBe(25);
    expect(result.stats.pathThemesCovered).toBe(ETS_THEMES.length);
    expect(result.stats.pathNodesCount).toBeGreaterThanOrEqual(ETS_THEMES.length);
  });
});
