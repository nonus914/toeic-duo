import { describe, it, expect } from 'vitest';
import {
  CTI_B2_TARGET,
  EXCELLENCE_C1_TARGET,
  READING_TOTAL_SECONDS,
  READING_PART5_SECONDS,
  READING_PART6_SECONDS,
  READING_PART7_SECONDS,
  listeningRawToScaled,
  readingRawToScaled,
  getListeningCefr,
  getReadingCefr,
  getTotalCefr,
  computeToeicScore,
  getReadingMilestoneInfo,
  formatMmSs,
} from './scoring';

describe('TOEIC Scoring Engine', () => {
  it('bounds raw-to-scaled scores to [5, 495] in steps of 5', () => {
    expect(listeningRawToScaled(0)).toBe(5);
    expect(listeningRawToScaled(100)).toBe(495);
    expect(readingRawToScaled(0)).toBe(5);
    expect(readingRawToScaled(100)).toBe(495);

    expect(listeningRawToScaled(-10)).toBe(5);
    expect(listeningRawToScaled(150)).toBe(495);
    expect(readingRawToScaled(Number.NaN)).toBe(5);

    for (let raw = 0; raw <= 100; raw++) {
      const l = listeningRawToScaled(raw);
      const r = readingRawToScaled(raw);
      expect(l).toBeGreaterThanOrEqual(5);
      expect(l).toBeLessThanOrEqual(495);
      expect(l % 5).toBe(0);
      expect(r).toBeGreaterThanOrEqual(5);
      expect(r).toBeLessThanOrEqual(495);
      expect(r % 5).toBe(0);
    }
  });

  it('is monotonically non-decreasing across 0..100 for Listening and Reading', () => {
    for (let raw = 1; raw <= 100; raw++) {
      expect(listeningRawToScaled(raw)).toBeGreaterThanOrEqual(listeningRawToScaled(raw - 1));
      expect(readingRawToScaled(raw)).toBeGreaterThanOrEqual(readingRawToScaled(raw - 1));
    }
  });

  it('maps CEFR levels accurately for Listening, Reading, and Total', () => {
    expect(getListeningCefr(105)).toBe('A1');
    expect(getListeningCefr(110)).toBe('A2');
    expect(getListeningCefr(275)).toBe('B1');
    expect(getListeningCefr(400)).toBe('B2');
    expect(getListeningCefr(455)).toBe('C1');
    expect(getListeningCefr(490)).toBe('C1+');

    expect(getReadingCefr(110)).toBe('A1');
    expect(getReadingCefr(115)).toBe('A2');
    expect(getReadingCefr(275)).toBe('B1');
    expect(getReadingCefr(385)).toBe('B2');
    expect(getReadingCefr(455)).toBe('C1');
    expect(getReadingCefr(485)).toBe('C1+');

    expect(getTotalCefr(220)).toBe('A1');
    expect(getTotalCefr(225)).toBe('A2');
    expect(getTotalCefr(550)).toBe('B1');
    expect(getTotalCefr(CTI_B2_TARGET)).toBe('B2');
    expect(getTotalCefr(EXCELLENCE_C1_TARGET)).toBe('C1');
    expect(getTotalCefr(970)).toBe('C1+');
  });

  it('computes full score breakdown including CTI B2 and C1 targets', () => {
    const min = computeToeicScore(0, 0);
    expect(min.totalScaled).toBe(10);
    expect(min.totalCefr).toBe('A1');
    expect(min.meetsCtiB2).toBe(false);
    expect(min.meetsCtiBalance).toBe(false);
    expect(min.pointsToCtiB2).toBe(775);

    const b2 = computeToeicScore(80, 80);
    expect(b2.listeningScaled).toBe(400);
    expect(b2.readingScaled).toBe(385);
    expect(b2.totalScaled).toBe(785);
    expect(b2.totalCefr).toBe('B2');
    expect(b2.meetsCtiB2).toBe(true);
    expect(b2.meetsCtiBalance).toBe(true);
    expect(b2.meetsC1Excellence).toBe(false);
    expect(b2.pointsToCtiB2).toBe(0);
    expect(b2.pointsToC1).toBe(160);

    const max = computeToeicScore(100, 100);
    expect(max.totalScaled).toBe(990);
    expect(max.totalCefr).toBe('C1+');
    expect(max.meetsC1Excellence).toBe(true);
    expect(max.pointsToC1).toBe(0);
  });

  it('tracks Reading 75-minute milestones (10m P5, 10m P6, 55m P7)', () => {
    expect(READING_PART5_SECONDS + READING_PART6_SECONDS + READING_PART7_SECONDS).toBe(
      READING_TOTAL_SECONDS
    );

    const p5 = getReadingMilestoneInfo(300);
    expect(p5.phase).toBe('part5');
    expect(p5.targetPart).toBe(5);
    expect(p5.remainingSeconds).toBe(4200);
    expect(p5.milestones.map((m) => m.status)).toEqual(['active', 'upcoming', 'upcoming']);

    const p6 = getReadingMilestoneInfo(600);
    expect(p6.phase).toBe('part6');
    expect(p6.targetPart).toBe(6);
    expect(p6.milestones.map((m) => m.status)).toEqual(['completed', 'active', 'upcoming']);

    const p7 = getReadingMilestoneInfo(1200);
    expect(p7.phase).toBe('part7');
    expect(p7.targetPart).toBe(7);
    expect(p7.milestones.map((m) => m.status)).toEqual(['completed', 'completed', 'active']);

    const done = getReadingMilestoneInfo(4500);
    expect(done.phase).toBe('done');
    expect(done.isOvertime).toBe(true);
    expect(done.remainingSeconds).toBe(0);
    expect(done.milestones.map((m) => m.status)).toEqual(['completed', 'completed', 'completed']);
  });

  it('formats mm:ss cleanly', () => {
    expect(formatMmSs(0)).toBe('00:00');
    expect(formatMmSs(65)).toBe('01:05');
    expect(formatMmSs(4500)).toBe('75:00');
    expect(formatMmSs(-5)).toBe('00:00');
  });
});
