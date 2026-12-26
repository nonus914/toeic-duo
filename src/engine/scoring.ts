export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C1+';

export const CTI_B2_TARGET = 785;
export const CTI_B2_LISTENING = 400;
export const CTI_B2_READING = 385;
export const EXCELLENCE_C1_TARGET = 945;

export const READING_TOTAL_SECONDS = 4500; // 75 min
export const READING_PART5_SECONDS = 600; // 10 min
export const READING_PART6_SECONDS = 600; // 10 min
export const READING_PART7_SECONDS = 3300; // 55 min

export interface ReadingMilestoneInfo {
  phase: 'part5' | 'part6' | 'part7' | 'done';
  label: string;
  targetPart: 5 | 6 | 7;
  elapsedSeconds: number;
  remainingSeconds: number;
  totalSeconds: number;
  phaseElapsedSeconds: number;
  phaseDurationSeconds: number;
  phaseRemainingSeconds: number;
  overallProgress: number; // 0..1
  isOvertime: boolean;
  milestones: Array<{
    part: 5 | 6 | 7;
    label: string;
    durationMinutes: number;
    startSeconds: number;
    endSeconds: number;
    share: number; // 0..1
    status: 'completed' | 'active' | 'upcoming';
  }>;
}

export interface ToeicScoreBreakdown {
  listeningRaw: number;
  readingRaw: number;
  listeningScaled: number;
  readingScaled: number;
  totalScaled: number;
  listeningCefr: CefrLevel;
  readingCefr: CefrLevel;
  totalCefr: CefrLevel;
  meetsCtiB2: boolean;
  meetsCtiBalance: boolean;
  meetsC1Excellence: boolean;
  pointsToCtiB2: number;
  pointsToC1: number;
}

/**
 * Realistic monotonic ETS TOEIC Listening & Reading raw-to-scaled lookup anchors.
 * Listening tends to be slightly more generous at mid-high raw counts than Reading.
 */
const LISTENING_ANCHORS: ReadonlyArray<[number, number]> = [
  [0, 5],
  [5, 5],
  [10, 15],
  [15, 30],
  [20, 50],
  [25, 75],
  [30, 100],
  [35, 130],
  [40, 160],
  [45, 190],
  [50, 220],
  [55, 250],
  [60, 280],
  [65, 310],
  [70, 340],
  [75, 370],
  [80, 400],
  [85, 425],
  [90, 455],
  [95, 480],
  [100, 495],
];

const READING_ANCHORS: ReadonlyArray<[number, number]> = [
  [0, 5],
  [5, 5],
  [10, 10],
  [15, 25],
  [20, 45],
  [25, 65],
  [30, 90],
  [35, 115],
  [40, 145],
  [45, 175],
  [50, 205],
  [55, 235],
  [60, 265],
  [65, 295],
  [70, 325],
  [75, 355],
  [80, 385],
  [85, 415],
  [90, 445],
  [95, 475],
  [100, 495],
];

function clampRaw(raw: number): number {
  if (!Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

function roundToStep5(value: number): number {
  const clamped = Math.max(5, Math.min(495, value));
  return Math.round(clamped / 5) * 5;
}

function interpolateAnchors(raw: number, anchors: ReadonlyArray<[number, number]>): number {
  const r = clampRaw(raw);
  for (let i = 0; i < anchors.length - 1; i++) {
    const [r0, s0] = anchors[i];
    const [r1, s1] = anchors[i + 1];
    if (r >= r0 && r <= r1) {
      if (r1 === r0) return s0;
      const t = (r - r0) / (r1 - r0);
      return roundToStep5(s0 + t * (s1 - s0));
    }
  }
  return r >= 100 ? 495 : 5;
}

/** Convert raw Listening correct answers (0–100) to scaled TOEIC score (5–495, step 5). */
export function listeningRawToScaled(raw: number): number {
  return interpolateAnchors(raw, LISTENING_ANCHORS);
}

/** Convert raw Reading correct answers (0–100) to scaled TOEIC score (5–495, step 5). */
export function readingRawToScaled(raw: number): number {
  return interpolateAnchors(raw, READING_ANCHORS);
}

/**
 * CEFR mapping per section (Listening or Reading, 5–495) aligned with official ETS benchmarks.
 */
export function getListeningCefr(score: number): CefrLevel {
  if (score >= 490) return 'C1+';
  if (score >= 455) return 'C1';
  if (score >= 400) return 'B2';
  if (score >= 275) return 'B1';
  if (score >= 110) return 'A2';
  return 'A1';
}

export function getReadingCefr(score: number): CefrLevel {
  if (score >= 485) return 'C1+';
  if (score >= 455) return 'C1';
  if (score >= 385) return 'B2';
  if (score >= 275) return 'B1';
  if (score >= 115) return 'A2';
  return 'A1';
}

/**
 * CEFR mapping for combined TOEIC L&R total score (10–990).
 */
export function getTotalCefr(total: number): CefrLevel {
  if (total >= 970) return 'C1+';
  if (total >= 945) return 'C1';
  if (total >= 785) return 'B2';
  if (total >= 550) return 'B1';
  if (total >= 225) return 'A2';
  return 'A1';
}

/** Compute full Listening, Reading, Total scores, CEFR levels, and CTI/C1 target deltas. */
export function computeToeicScore(listeningRaw: number, readingRaw: number): ToeicScoreBreakdown {
  const lRaw = clampRaw(listeningRaw);
  const rRaw = clampRaw(readingRaw);
  const listeningScaled = listeningRawToScaled(lRaw);
  const readingScaled = readingRawToScaled(rRaw);
  const totalScaled = listeningScaled + readingScaled;

  return {
    listeningRaw: lRaw,
    readingRaw: rRaw,
    listeningScaled,
    readingScaled,
    totalScaled,
    listeningCefr: getListeningCefr(listeningScaled),
    readingCefr: getReadingCefr(readingScaled),
    totalCefr: getTotalCefr(totalScaled),
    meetsCtiB2: totalScaled >= CTI_B2_TARGET,
    meetsCtiBalance: listeningScaled >= CTI_B2_LISTENING && readingScaled >= CTI_B2_READING,
    meetsC1Excellence: totalScaled >= EXCELLENCE_C1_TARGET,
    pointsToCtiB2: Math.max(0, CTI_B2_TARGET - totalScaled),
    pointsToC1: Math.max(0, EXCELLENCE_C1_TARGET - totalScaled),
  };
}

/**
 * Reading 75-minute milestone helper:
 * - Part 5: 10 min (0–600s)
 * - Part 6: 10 min (600–1200s)
 * - Part 7: 55 min (1200–4500s)
 */
export function getReadingMilestoneInfo(elapsedSecondsInput: number): ReadingMilestoneInfo {
  const elapsedSeconds = Math.max(0, Math.floor(elapsedSecondsInput));
  const totalSeconds = READING_TOTAL_SECONDS;
  const remainingSeconds = Math.max(0, totalSeconds - elapsedSeconds);
  const p6Start = READING_PART5_SECONDS;
  const p7Start = READING_PART5_SECONDS + READING_PART6_SECONDS;

  let phase: ReadingMilestoneInfo['phase'] = 'part5';
  let label = 'Part 5 • 10 min';
  let targetPart: 5 | 6 | 7 = 5;
  let phaseElapsedSeconds = elapsedSeconds;
  let phaseDurationSeconds = READING_PART5_SECONDS;

  if (elapsedSeconds >= totalSeconds) {
    phase = 'done';
    label = 'Temps écoulé';
    targetPart = 7;
    phaseElapsedSeconds = READING_PART7_SECONDS;
    phaseDurationSeconds = READING_PART7_SECONDS;
  } else if (elapsedSeconds >= p7Start) {
    phase = 'part7';
    label = 'Part 7 • 55 min';
    targetPart = 7;
    phaseElapsedSeconds = elapsedSeconds - p7Start;
    phaseDurationSeconds = READING_PART7_SECONDS;
  } else if (elapsedSeconds >= p6Start) {
    phase = 'part6';
    label = 'Part 6 • 10 min';
    targetPart = 6;
    phaseElapsedSeconds = elapsedSeconds - p6Start;
    phaseDurationSeconds = READING_PART6_SECONDS;
  }

  return {
    phase,
    label,
    targetPart,
    elapsedSeconds,
    remainingSeconds,
    totalSeconds,
    phaseElapsedSeconds,
    phaseDurationSeconds,
    phaseRemainingSeconds: Math.max(0, phaseDurationSeconds - phaseElapsedSeconds),
    overallProgress: Math.min(1, elapsedSeconds / totalSeconds),
    isOvertime: elapsedSeconds >= totalSeconds,
    milestones: [
      {
        part: 5,
        label: 'P5',
        durationMinutes: 10,
        startSeconds: 0,
        endSeconds: p6Start,
        share: READING_PART5_SECONDS / totalSeconds,
        status: elapsedSeconds >= p6Start ? 'completed' : 'active',
      },
      {
        part: 6,
        label: 'P6',
        durationMinutes: 10,
        startSeconds: p6Start,
        endSeconds: p7Start,
        share: READING_PART6_SECONDS / totalSeconds,
        status:
          elapsedSeconds >= p7Start
            ? 'completed'
            : elapsedSeconds >= p6Start
              ? 'active'
              : 'upcoming',
      },
      {
        part: 7,
        label: 'P7',
        durationMinutes: 55,
        startSeconds: p7Start,
        endSeconds: totalSeconds,
        share: READING_PART7_SECONDS / totalSeconds,
        status:
          elapsedSeconds >= totalSeconds
            ? 'completed'
            : elapsedSeconds >= p7Start
              ? 'active'
              : 'upcoming',
      },
    ],
  };
}

export function formatMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
