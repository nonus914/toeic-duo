import { describe, it, expect } from 'vitest';
import { getComboPitchFactor, sfx } from './sfx';

describe('SFX combo pitch progression', () => {
  it('returns 1.0x for combo <= 1', () => {
    expect(getComboPitchFactor(0)).toBeCloseTo(1, 5);
    expect(getComboPitchFactor(1)).toBeCloseTo(1, 5);
  });

  it('transposes up by +1 semitone per consecutive correct answer', () => {
    expect(getComboPitchFactor(2)).toBeCloseTo(Math.pow(2, 1 / 12), 5);
    expect(getComboPitchFactor(3)).toBeCloseTo(Math.pow(2, 2 / 12), 5);
    expect(getComboPitchFactor(4)).toBeCloseTo(Math.pow(2, 3 / 12), 5);
  });

  it('caps transposition at +7 semitones', () => {
    const capped = Math.pow(2, 7 / 12);
    expect(getComboPitchFactor(8)).toBeCloseTo(capped, 5);
    expect(getComboPitchFactor(20)).toBeCloseTo(capped, 5);
  });

  it('exposes playTileTap and playHeartBreak safely in headless environments', () => {
    expect(typeof sfx.playTileTap).toBe('function');
    expect(typeof sfx.playHeartBreak).toBe('function');
    expect(() => sfx.playTileTap()).not.toThrow();
    expect(() => sfx.playHeartBreak()).not.toThrow();
  });
});
