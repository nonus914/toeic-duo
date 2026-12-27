import { describe, it, expect } from 'vitest';
import {
  evaluateSpokenTranscript,
  isSpeakingMuted,
  normalizeSpokenText,
} from './speechMatch';

describe('speechMatch pronunciation evaluation', () => {
  it('normalizes punctuation, case and common English contractions', () => {
    expect(normalizeSpokenText("Don't forget! We'll finalize it.")).toEqual([
      'do',
      'not',
      'forget',
      'we',
      'will',
      'finalize',
      'it',
    ]);
    expect(normalizeSpokenText("I can't attend.")).toEqual(['i', 'cannot', 'attend']);
  });

  it('passes when at least 75% of target words are matched', () => {
    const target = 'We need to finalize the contract today.';
    const res = evaluateSpokenTranscript(target, 'We need to finalize the contract');
    expect(res.matchedCount).toBe(6);
    expect(res.totalCount).toBe(7);
    expect(res.passed).toBe(true);
    expect(res.wordStates[6].matched).toBe(false);
  });

  it('matches contractions spoken in expanded form', () => {
    const target = "We don't accept late invoices.";
    const res = evaluateSpokenTranscript(target, 'We do not accept late invoices');
    expect(res.passed).toBe(true);
    expect(res.ratio).toBe(1);
  });

  it('fails when fewer than 75% of words match', () => {
    const target = 'The quarterly report shows strong revenue growth.';
    const res = evaluateSpokenTranscript(target, 'The report');
    expect(res.passed).toBe(false);
  });

  it('checks muteSpeakingUntil timer correctly', () => {
    const now = 1_000_000;
    expect(isSpeakingMuted(null, now)).toBe(false);
    expect(isSpeakingMuted(now - 10, now)).toBe(false);
    expect(isSpeakingMuted(now + 60_000, now)).toBe(true);
  });
});
