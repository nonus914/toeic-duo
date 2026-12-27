import { describe, expect, it } from 'vitest';
import {
  canCheckInteractiveExercise,
  evaluateInteractiveExercise,
} from './ExerciseRenderer';
import { CAST_BY_ID, CAST_IDS, resolveCastMember } from '../ui/CastCharacter';
import type {
  FillGapTilesExercise,
  SynonymSprintExercise,
  TranslateSentenceExercise,
  TypeMissingWordExercise,
} from '../../types/toeic';

describe('New Duolingo-style interactive exercise types', () => {
  it('evaluates translate-sentence correctly', () => {
    const ex: TranslateSentenceExercise = {
      id: 't1',
      exerciseType: 'translate-sentence',
      part: 5,
      theme: 'offices',
      direction: 'en-to-fr',
      promptFr: 'Traduis cette phrase',
      sourceSentence: 'Please confirm.',
      targetWords: ['Veuillez', 'confirmer.'],
      distractors: ['Annuler'],
      translationFr: 'Veuillez confirmer.',
      accent: 'US',
      explanationFr: 'Test',
    };
    expect(canCheckInteractiveExercise(ex, [])).toBe(false);
    expect(canCheckInteractiveExercise(ex, ['t1-t-0'])).toBe(true);
    expect(evaluateInteractiveExercise(ex, ['t1-t-0', 't1-t-1']).isCorrect).toBe(true);
    expect(evaluateInteractiveExercise(ex, ['t1-t-1', 't1-t-0']).isCorrect).toBe(false);
  });

  it('evaluates fill-gap-tiles correctly', () => {
    const ex: FillGapTilesExercise = {
      id: 'fg1',
      exerciseType: 'fill-gap-tiles',
      part: 5,
      theme: 'offices',
      promptFr: 'Complète la phrase',
      sentenceWithGap: 'We _____ ready.',
      choices: ['is', 'are', 'be', 'am'],
      correctIndex: 1,
      translationFr: 'Nous sommes prêts.',
      accent: 'UK',
      explanationFr: 'Test',
    };
    expect(canCheckInteractiveExercise(ex, null)).toBe(false);
    expect(canCheckInteractiveExercise(ex, 1)).toBe(true);
    expect(evaluateInteractiveExercise(ex, 1).isCorrect).toBe(true);
    expect(evaluateInteractiveExercise(ex, 0).isCorrect).toBe(false);
  });

  it('evaluates type-missing-word case-insensitively and trimmed', () => {
    const ex: TypeMissingWordExercise = {
      id: 'tw1',
      exerciseType: 'type-missing-word',
      part: 5,
      theme: 'offices',
      promptFr: 'Écris le mot manquant',
      sentenceWithGap: 'Please attach the _____.',
      missingWord: 'invoice',
      hintFr: 'facture',
      translationFr: 'Veuillez joindre la facture.',
      accent: 'CA',
      explanationFr: 'Test',
    };
    expect(canCheckInteractiveExercise(ex, '   ')).toBe(false);
    expect(canCheckInteractiveExercise(ex, 'invoice')).toBe(true);
    expect(evaluateInteractiveExercise(ex, '  InVoIcE  ').isCorrect).toBe(true);
    expect(evaluateInteractiveExercise(ex, 'receipt').isCorrect).toBe(false);
  });

  it('evaluates synonym-sprint correctly', () => {
    const ex: SynonymSprintExercise = {
      id: 'sy1',
      exerciseType: 'synonym-sprint',
      part: 7,
      theme: 'offices',
      mode: 'synonym',
      promptFr: 'Trouve le synonyme',
      targetWord: 'postpone',
      choices: [
        { word: 'delay', icon: 'clock' },
        { word: 'cancel', icon: 'cross' },
        { word: 'approve', icon: 'check' },
        { word: 'confirm', icon: 'shield' },
      ],
      correctIndex: 0,
      translationFr: 'postpone = delay',
      accent: 'AU',
      explanationFr: 'Test',
    };
    expect(canCheckInteractiveExercise(ex, null)).toBe(false);
    expect(canCheckInteractiveExercise(ex, 0)).toBe(true);
    expect(evaluateInteractiveExercise(ex, 0).isCorrect).toBe(true);
    expect(evaluateInteractiveExercise(ex, 2).isCorrect).toBe(false);
  });
});

describe('6 expressive cast characters registry', () => {
  it('registers all 6 characters including kenji-us and sofia-uk with distinct voices', () => {
    expect(CAST_IDS.length).toBe(6);
    expect(CAST_BY_ID['kenji-us'].voice).toBe('en-US-ChristopherNeural');
    expect(CAST_BY_ID['sofia-uk'].voice).toBe('en-GB-LibbyNeural');
    expect(resolveCastMember({ characterId: 'kenji-us' }).name).toBe('Kenji');
    expect(resolveCastMember({ characterId: 'sofia-uk' }).name).toBe('Sofia');
    expect(resolveCastMember({ speaker: 'Kenji' }).accent).toBe('US');
    expect(resolveCastMember({ speaker: 'Sofia' }).accent).toBe('UK');
  });
});
