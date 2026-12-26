import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { COURSE_SECTIONS, ALL_CHAPTERS, PART_METHODS } from '../data/coursesData';
import { GRAMMAR_TAGS, type ToeicPart } from '../types/toeic';

const ROOT = path.resolve(__dirname, '../..');

describe('TSL 1.2 vocabulary bank & foundation decks', () => {
  it('contains all 1,250 TSL entries split into 50 packs of 25', () => {
    const file = path.join(ROOT, 'public/data/vocab/tsl_vocab.json');
    expect(fs.existsSync(file)).toBe(true);
    const data = JSON.parse(fs.readFileSync(file, 'utf-8'));
    expect(data.license).toBe('CC BY-SA 4.0');
    expect(data.items.length).toBe(1250);
    expect(data.items[0].packIndex).toBe(1);
    expect(data.items[1249].packIndex).toBe(50);

    for (const item of data.items.slice(0, 400)) {
      expect(typeof item.word).toBe('string');
      expect(item.translationFr.length).toBeGreaterThan(0);
      expect(item.exampleEn.length).toBeGreaterThan(5);
      expect(typeof item.unitId).toBe('string');
      expect(typeof item.frequencyRank).toBe('number');
    }
  });

  it('contains 50 false friends and 60 irregular verbs', () => {
    const ff = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'public/data/vocab/false_friends.json'), 'utf-8'),
    );
    const iv = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'public/data/vocab/irregular_verbs.json'), 'utf-8'),
    );
    expect(ff.items.length).toBe(50);
    expect(iv.items.length).toBe(60);
  });
});

describe('3 complete ETS mock exams (600 questions)', () => {
  it('validates exam_01, exam_02, and exam_03 part counts', () => {
    const expected = { 1: 6, 2: 25, 3: 39, 4: 30, 5: 30, 6: 16, 7: 54 };
    for (const n of [1, 2, 3]) {
      const file = path.join(ROOT, `public/data/exams/exam_0${n}.json`);
      expect(fs.existsSync(file)).toBe(true);
      const exam = JSON.parse(fs.readFileSync(file, 'utf-8'));
      const counts: Record<number, number> = {};
      for (const secKey of ['listening', 'reading'] as const) {
        const sec = exam[secKey];
        const all = [
          ...(sec.questions ?? []),
          ...(sec.groups ?? []).flatMap((g: { questions: unknown[] }) => g.questions),
        ];
        for (const q of all) {
          counts[q.part] = (counts[q.part] ?? 0) + 1;
        }
      }
      expect(counts).toEqual(expected);
    }
  });
});

describe('Part 1 visual alignment', () => {
  it('maps every Part 1 question to a dedicated ToeicVisual scene ID', () => {
    const validIds = new Set([
      'p1-office',
      'p1-meeting',
      'p1-warehouse',
      'p1-cafe',
      'p1-airport',
      'p1-construction',
    ]);
    const file = path.join(ROOT, 'public/data/toeic/exam-1-listening.json');
    const data = JSON.parse(fs.readFileSync(file, 'utf-8'));
    const p1 = (data.questions ?? []).filter((q: { part: number }) => q.part === 1);
    expect(p1.length).toBe(6);
    for (const q of p1) {
      expect(validIds.has(q.visualId)).toBe(true);
    }
  });
});

describe('Courses sections and chapters coverage', () => {
  it('covers 4 sections, 14 enriched chapters, all 12 grammar tags, and all 7 TOEIC parts', () => {
    expect(COURSE_SECTIONS.length).toBe(4);
    expect(ALL_CHAPTERS.length).toBe(14);

    for (const ch of ALL_CHAPTERS) {
      expect((ch.summary30sFr ?? '').length).toBeGreaterThan(15);
      expect((ch.triggerKeywords ?? []).length).toBeGreaterThanOrEqual(3);
      expect((ch.miniQuiz ?? []).length).toBe(2);
    }

    const coveredTags = new Set(ALL_CHAPTERS.map((c) => c.grammarTag));
    for (const tag of GRAMMAR_TAGS) {
      expect(coveredTags.has(tag.id)).toBe(true);
    }

    const coveredParts = new Set<ToeicPart>(PART_METHODS.map((p) => p.part));
    for (const p of [1, 2, 3, 4, 5, 6, 7] as ToeicPart[]) {
      expect(coveredParts.has(p)).toBe(true);
    }
  });
});

describe('Cloudflare Pages PWA assets', () => {
  it('has Milo 192/512 PNG icons and _redirects SPA rule', () => {
    expect(fs.existsSync(path.join(ROOT, 'public/icons/icon-192.png'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'public/icons/icon-512.png'))).toBe(true);
    const redirects = fs.readFileSync(path.join(ROOT, 'public/_redirects'), 'utf-8');
    expect(redirects).toContain('/* /index.html 200');
  });
});
