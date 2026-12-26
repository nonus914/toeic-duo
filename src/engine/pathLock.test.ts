import { describe, expect, it } from 'vitest';
import { isNodeUnlocked, isUnitUnlocked, PASS_THRESHOLD_PCT } from './pathLock';
import type { PathUnit } from '../types/toeic';

const mockUnits: PathUnit[] = [
  {
    theme: 'general-business',
    title: 'General Business',
    titleFr: 'Affaires générales',
    color: '#58CC02',
    shadowColor: '#46A302',
    descriptionFr: '',
    nodes: [
      { id: 'u1-n1', theme: 'general-business', index: 0, title: 'N1', part: 5, kind: 'drill', questionIds: [] },
      { id: 'u1-n2', theme: 'general-business', index: 1, title: 'N2', part: 5, kind: 'drill', questionIds: [] },
    ],
  },
  {
    theme: 'offices',
    title: 'Offices',
    titleFr: 'Vie de bureau',
    color: '#1CB0F6',
    shadowColor: '#1899D6',
    descriptionFr: '',
    nodes: [
      { id: 'u2-n1', theme: 'offices', index: 0, title: 'N1', part: 5, kind: 'drill', questionIds: [] },
      { id: 'u2-n2', theme: 'offices', index: 1, title: 'N2', part: 5, kind: 'boss', questionIds: [] },
    ],
  },
];

describe('pathLock', () => {
  it('unlocks only the very first lesson by default', () => {
    expect(isNodeUnlocked(mockUnits, 'u1-n1', {})).toBe(true);
    expect(isNodeUnlocked(mockUnits, 'u1-n2', {})).toBe(false);
    expect(isNodeUnlocked(mockUnits, 'u2-n1', {})).toBe(false);
    expect(isUnitUnlocked(mockUnits, 0, {})).toBe(true);
    expect(isUnitUnlocked(mockUnits, 1, {})).toBe(false);
  });

  it('keeps next node locked if score is below 70%', () => {
    expect(isNodeUnlocked(mockUnits, 'u1-n2', { 'u1-n1': PASS_THRESHOLD_PCT - 1 })).toBe(false);
    expect(isNodeUnlocked(mockUnits, 'u1-n2', { 'u1-n1': PASS_THRESHOLD_PCT })).toBe(true);
  });

  it('unlocks next unit when last node of previous unit >= 70%', () => {
    expect(isUnitUnlocked(mockUnits, 1, { 'u1-n1': 100, 'u1-n2': 65 })).toBe(false);
    expect(isUnitUnlocked(mockUnits, 1, { 'u1-n1': 100, 'u1-n2': 70 })).toBe(true);
    expect(isNodeUnlocked(mockUnits, 'u2-n1', { 'u1-n1': 100, 'u1-n2': 70 })).toBe(true);
  });

  it('unlocks unit jump via unlockedUnits while still gating inner nodes', () => {
    expect(isUnitUnlocked(mockUnits, 1, {}, ['offices'])).toBe(true);
    expect(isNodeUnlocked(mockUnits, 'u2-n1', {}, ['offices'])).toBe(true);
    expect(isNodeUnlocked(mockUnits, 'u2-n2', {}, ['offices'])).toBe(false);
    expect(isNodeUnlocked(mockUnits, 'u2-n2', { 'u2-n1': 80 }, ['offices'])).toBe(true);
  });
});
