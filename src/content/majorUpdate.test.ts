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

    const seenIds = new Set<string>();
    const seenWords = new Set<string>();
    for (const item of data.items) {
      expect(typeof item.word).toBe('string');
      expect(item.word.trim().length).toBeGreaterThan(0);
      expect(seenIds.has(item.id)).toBe(false);
      expect(seenWords.has(item.word.toLowerCase())).toBe(false);
      seenIds.add(item.id);
      seenWords.add(item.word.toLowerCase());
      expect(item.partOfSpeech).not.toBe('vocab');
      expect(item.translationFr.trim().length).toBeGreaterThan(0);
      expect(item.translationFr).not.toContain('TSL #');
      expect(item.exampleEn.trim().length).toBeGreaterThan(5);
      expect(item.exampleEn).not.toContain('Please review the term');
      expect(item.exampleFr.trim().length).toBeGreaterThan(5);
      expect(typeof item.unitId).toBe('string');
      expect(typeof item.cefrLevel).toBe('string');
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
  it('validates exam_01, exam_02, and exam_03 part counts and docType coverage', () => {
    const expected = { 1: 6, 2: 25, 3: 39, 4: 30, 5: 30, 6: 16, 7: 54 };
    const validDocTypes = new Set(['email', 'slack', 'invoice', 'boarding-pass', 'job-notice']);
    for (const n of [1, 2, 3]) {
      const file = path.join(ROOT, `public/data/exams/exam_0${n}.json`);
      expect(fs.existsSync(file)).toBe(true);
      const exam = JSON.parse(fs.readFileSync(file, 'utf-8'));
      const counts: Record<number, number> = {};
      const seenDocTypes = new Set<string>();
      for (const secKey of ['listening', 'reading'] as const) {
        const sec = exam[secKey];
        const all = [
          ...(sec.questions ?? []),
          ...(sec.groups ?? []).flatMap((g: { questions: unknown[] }) => g.questions),
        ];
        for (const q of all) {
          counts[q.part] = (counts[q.part] ?? 0) + 1;
        }
        for (const g of sec.groups ?? []) {
          if (g.part === 6 || g.part === 7) {
            for (const d of g.documents ?? []) {
              expect(validDocTypes.has(d.docType)).toBe(true);
              seenDocTypes.add(d.docType);
            }
          }
        }
      }
      expect(counts).toEqual(expected);
      expect(seenDocTypes.size).toBe(5);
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
  it('has Milo 192/512 PNG icons and omits _redirects to avoid error 100324 loop', () => {
    expect(fs.existsSync(path.join(ROOT, 'public/icons/icon-192.png'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'public/icons/icon-512.png'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'public/_redirects'))).toBe(false);
  });
});

describe('French translations & canonical character/voice QA', () => {
  it('ensures 100% of interactive exercises and exam questions have non-empty translationFr and strict voice mapping', () => {
    const speakerAccent: Record<string, string> = {
      Alex: 'US',
      Kenji: 'US',
      Claire: 'UK',
      Sofia: 'UK',
      Liam: 'CA',
      Maya: 'AU',
    };
    const allowedVoices: Record<string, string[]> = {
      US: ['en-US-AndrewNeural', 'en-US-ChristopherNeural', 'en-US-GuyNeural'],
      UK: ['en-GB-SoniaNeural', 'en-GB-LibbyNeural'],
      CA: ['en-CA-LiamNeural'],
      AU: ['en-AU-NatashaNeural'],
    };

    const exFile = path.join(ROOT, 'public/data/interactive/exercises.json');
    const exData = JSON.parse(fs.readFileSync(exFile, 'utf-8')) as {
      exercises: Array<Record<string, unknown>>;
    };
    expect(exData.exercises.length).toBeGreaterThanOrEqual(470);

    const charMeta: Record<string, { accent: string; voice: string }> = {
      'alex-us': { accent: 'US', voice: 'en-US-AndrewNeural' },
      'kenji-us': { accent: 'US', voice: 'en-US-ChristopherNeural' },
      'claire-uk': { accent: 'UK', voice: 'en-GB-SoniaNeural' },
      'sofia-uk': { accent: 'UK', voice: 'en-GB-LibbyNeural' },
      'liam-ca': { accent: 'CA', voice: 'en-CA-LiamNeural' },
      'maya-au': { accent: 'AU', voice: 'en-AU-NatashaNeural' },
    };

    for (const ex of exData.exercises) {
      expect(typeof ex.translationFr).toBe('string');
      expect((ex.translationFr as string).trim().length).toBeGreaterThan(2);

      if (typeof ex.characterId === 'string') {
        expect(charMeta[ex.characterId]).toBeDefined();
      }

      if (ex.exerciseType === 'complete-conversation') {
        const sp = String(ex.speaker ?? '');
        const acc = String(ex.accent ?? '');
        expect(speakerAccent[sp]).toBe(acc);
        expect(allowedVoices[acc]).toContain(String(ex.voice ?? ''));
      } else if (ex.exerciseType === 'tap-what-you-hear') {
        const acc = String(ex.accent ?? '');
        expect(allowedVoices[acc]).toContain(String(ex.voice ?? ''));
      } else if (ex.exerciseType === 'translate-sentence' && ex.direction === 'en-to-fr') {
        const charId = String(ex.characterId ?? '');
        if (charMeta[charId]) {
          expect(ex.accent).toBe(charMeta[charId].accent);
          expect(ex.voice).toBe(charMeta[charId].voice);
        }
      } else if (ex.exerciseType === 'interactive-story') {
        const bubbles = (ex.bubbles as Array<{ speaker: string; accent: string }>) ?? [];
        for (const b of bubbles) {
          if (speakerAccent[b.speaker]) {
            expect(b.accent).toBe(speakerAccent[b.speaker]);
          }
        }
      }
    }

    for (const n of [1, 2, 3]) {
      const file = path.join(ROOT, `public/data/exams/exam_0${n}.json`);
      const exam = JSON.parse(fs.readFileSync(file, 'utf-8')) as {
        listening: { questions?: Array<{ translationFr?: string }>; groups?: Array<{ questions: Array<{ translationFr?: string }> }> };
        reading: { questions?: Array<{ translationFr?: string }>; groups?: Array<{ questions: Array<{ translationFr?: string }> }> };
      };
      for (const sec of [exam.listening, exam.reading]) {
        const all = [
          ...(sec.questions ?? []),
          ...(sec.groups ?? []).flatMap((g) => g.questions),
        ];
        for (const q of all) {
          expect(typeof q.translationFr).toBe('string');
          expect((q.translationFr ?? '').trim().length).toBeGreaterThan(2);
        }
      }
    }
  });
});

describe('32 business illustrations, 28 visual-match exercises & 14 TOEIC stories', () => {
  it('verifies all 32 business SVG illustrations exist and are valid SVG', () => {
    const dir = path.join(ROOT, 'public/assets/illustrations');
    const expected = [
      'laptop', 'contract', 'meeting', 'calendar', 'badge', 'resume', 'briefcase', 'presentation',
      'airplane', 'suitcase', 'train', 'hotel', 'delivery-box', 'warehouse', 'map-pin', 'passport',
      'invoice', 'credit-card', 'chart-up', 'calculator', 'receipt', 'piggy-bank', 'shopping-bag', 'discount-tag',
      'coffee-cup', 'restaurant-menu', 'wrench', 'server', 'headphones-desk', 'megaphone', 'building', 'safety-helmet',
    ];
    expect(expected.length).toBe(32);
    for (const name of expected) {
      const f = path.join(dir, `${name}.svg`);
      expect(fs.existsSync(f)).toBe(true);
      const raw = fs.readFileSync(f, 'utf-8');
      expect(raw.startsWith('<svg')).toBe(true);
    }
  });

  it('verifies 28 unique visual-match exercises (2 per unit) with valid illustrations and audio', () => {
    const exData = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'public/data/interactive/exercises.json'), 'utf-8'),
    ) as { exercises: Array<Record<string, unknown>> };
    const vm = exData.exercises.filter((e) => e.exerciseType === 'visual-match');
    expect(vm.length).toBe(28);
    const byUnit: Record<string, number> = {};
    for (const ex of vm) {
      const u = String(ex.unitId ?? ex.theme);
      byUnit[u] = (byUnit[u] ?? 0) + 1;
      const choices = ex.choices as Array<{ label: string; illustration: string }>;
      expect(choices.length).toBe(4);
      for (const c of choices) {
        expect(
          fs.existsSync(path.join(ROOT, 'public/assets/illustrations', `${c.illustration}.svg`)),
        ).toBe(true);
      }
      expect(typeof ex.translationFr).toBe('string');
      expect((ex.translationFr as string).trim().length).toBeGreaterThan(2);
      const mp3 = path.join(ROOT, 'public', String(ex.audioUrl ?? '').replace(/^\//, ''));
      expect(fs.existsSync(mp3)).toBe(true);
    }
    expect(Object.keys(byUnit).length).toBe(14);
    for (const count of Object.values(byUnit)) {
      expect(count).toBe(2);
    }
  });

  it('verifies 14 TOEIC business stories with 6 voiced lines and 3 interleaved questions each', () => {
    const storiesData = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'public/data/stories/toeic_stories.json'), 'utf-8'),
    ) as {
      stories: Array<{
        id: string;
        unitId: string;
        cast: string[];
        illustration: string;
        lines: Array<{ id: string; speakerId: string; audioUrl: string; translationFr: string }>;
        questions: Array<{ choices: string[]; correctIndex: number; explanationFr: string }>;
      }>;
    };
    expect(storiesData.stories.length).toBe(14);
    const seenUnits = new Set<string>();
    for (const st of storiesData.stories) {
      expect(seenUnits.has(st.unitId)).toBe(false);
      seenUnits.add(st.unitId);
      expect(st.cast.length).toBe(2);
      expect(st.lines.length).toBe(6);
      expect(st.questions.length).toBe(3);
      expect(
        fs.existsSync(path.join(ROOT, 'public/assets/illustrations', `${st.illustration}.svg`)),
      ).toBe(true);
      for (const l of st.lines) {
        expect(st.cast).toContain(l.speakerId);
        expect(l.translationFr.trim().length).toBeGreaterThan(2);
        const mp3 = path.join(ROOT, 'public', l.audioUrl.replace(/^\//, ''));
        expect(fs.existsSync(mp3)).toBe(true);
      }
      for (const q of st.questions) {
        expect(q.choices.length).toBe(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(4);
      }
    }
  });
});
