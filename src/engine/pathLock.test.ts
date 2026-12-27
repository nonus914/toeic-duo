import { describe, expect, it } from 'vitest';
import {
  isNodeCompleted,
  isNodeUnlocked,
  isUnitUnlocked,
  MAX_HEARTS,
  MIN_HEARTS_TO_PASS,
} from './pathLock';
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

describe('pathLock (3-hearts rule)', () => {
  it('uses 3 max hearts and requires at least 1 remaining heart to pass', () => {
    expect(MAX_HEARTS).toBe(3);
    expect(MIN_HEARTS_TO_PASS).toBe(1);
    expect(isNodeCompleted({}, 'u1-n1')).toBe(false);
    expect(isNodeCompleted({ 'u1-n1': 0 }, 'u1-n1')).toBe(false);
    expect(isNodeCompleted({ 'u1-n1': 1 }, 'u1-n1')).toBe(true);
    expect(isNodeCompleted({ 'u1-n1': 3 }, 'u1-n1')).toBe(true);
  });

  it('unlocks only the very first lesson by default', () => {
    expect(isNodeUnlocked(mockUnits, 'u1-n1', {})).toBe(true);
    expect(isNodeUnlocked(mockUnits, 'u1-n2', {})).toBe(false);
    expect(isNodeUnlocked(mockUnits, 'u2-n1', {})).toBe(false);
    expect(isUnitUnlocked(mockUnits, 0, {})).toBe(true);
    expect(isUnitUnlocked(mockUnits, 1, {})).toBe(false);
  });

  it('unlocks next node when previous node is finished with >= 1 heart (not 0)', () => {
    expect(isNodeUnlocked(mockUnits, 'u1-n2', { 'u1-n1': 0 })).toBe(false);
    expect(isNodeUnlocked(mockUnits, 'u1-n2', { 'u1-n1': 1 })).toBe(true);
    expect(isNodeUnlocked(mockUnits, 'u1-n2', { 'u1-n1': 2 })).toBe(true);
  });

  it('unlocks next unit when last node of previous unit is passed with >= 1 heart', () => {
    expect(isUnitUnlocked(mockUnits, 1, { 'u1-n1': 3, 'u1-n2': 0 })).toBe(false);
    expect(isUnitUnlocked(mockUnits, 1, { 'u1-n1': 3, 'u1-n2': 1 })).toBe(true);
    expect(isNodeUnlocked(mockUnits, 'u2-n1', { 'u1-n1': 3, 'u1-n2': 1 })).toBe(true);
  });

  it('unlocks unit jump via unlockedUnits while still gating inner nodes', () => {
    expect(isUnitUnlocked(mockUnits, 1, {}, ['offices'])).toBe(true);
    expect(isNodeUnlocked(mockUnits, 'u2-n1', {}, ['offices'])).toBe(true);
    expect(isNodeUnlocked(mockUnits, 'u2-n2', {}, ['offices'])).toBe(false);
    expect(isNodeUnlocked(mockUnits, 'u2-n2', { 'u2-n1': 2 }, ['offices'])).toBe(true);
  });
});
