import React from 'react';
import type { PolymorphicExercise } from '../../types/toeic';
import { TapWhatYouHearView } from './interactive/TapWhatYouHearView';
import { InteractiveStoryView } from './interactive/InteractiveStoryView';
import { CompleteConversationView } from './interactive/CompleteConversationView';
import { SpotTheErrorView } from './interactive/SpotTheErrorView';
import { MatchPairsView } from './interactive/MatchPairsView';
import { HighlightEvidenceView } from './interactive/HighlightEvidenceView';
import { ReorderBlocksView } from './interactive/ReorderBlocksView';
import { QuickTrueFalseInteractiveView } from './interactive/QuickTrueFalseInteractiveView';

export type InteractiveAnswerValue =
  | string[]
  | number[]
  | number
  | boolean
  | null;

export function canCheckInteractiveExercise(
  exercise: PolymorphicExercise,
  value: InteractiveAnswerValue,
): boolean {
  switch (exercise.exerciseType) {
    case 'tap-what-you-hear':
      return Array.isArray(value) && value.length > 0;
    case 'reorder-blocks':
      return Array.isArray(value) && value.length === exercise.blocks.length;
    case 'complete-conversation':
    case 'spot-the-error':
    case 'highlight-evidence':
      return typeof value === 'number';
    case 'quick-true-false':
      return typeof value === 'boolean';
    case 'interactive-story':
    case 'match-pairs':
      return false; // Auto-completing views
  }
}

export function evaluateInteractiveExercise(
  exercise: PolymorphicExercise,
  value: InteractiveAnswerValue,
): { isCorrect: boolean; correctAnswerLabel?: string } {
  switch (exercise.exerciseType) {
    case 'tap-what-you-hear': {
      const selectedIds = Array.isArray(value) ? (value as string[]) : [];
      const wordsById = new Map<string, string>();
      exercise.words.forEach((w, i) => wordsById.set(`${exercise.id}-w-${i}`, w));
      exercise.distractors.forEach((d, i) => wordsById.set(`${exercise.id}-d-${i}`, d));
      const built = selectedIds
        .map((id) => wordsById.get(id) ?? '')
        .join(' ')
        .trim()
        .toLowerCase();
      const target = exercise.words.join(' ').trim().toLowerCase();
      return {
        isCorrect: built === target,
        correctAnswerLabel: exercise.words.join(' '),
      };
    }
    case 'complete-conversation':
      return {
        isCorrect: value === exercise.correctIndex,
        correctAnswerLabel: exercise.choices[exercise.correctIndex],
      };
    case 'spot-the-error':
      return {
        isCorrect: value === exercise.errorIndex,
        correctAnswerLabel: `${exercise.segments[exercise.errorIndex]} → ${exercise.correctedSegment}`,
      };
    case 'highlight-evidence':
      return {
        isCorrect: value === exercise.correctSentenceIndex,
        correctAnswerLabel: exercise.sentences[exercise.correctSentenceIndex],
      };
    case 'reorder-blocks': {
      const order = Array.isArray(value) ? (value as number[]) : [];
      const ok =
        order.length === exercise.correctOrder.length &&
        order.every((v, idx) => v === exercise.correctOrder[idx]);
      return {
        isCorrect: ok,
        correctAnswerLabel: exercise.correctOrder.map((i) => exercise.blocks[i]).join(' '),
      };
    }
    case 'quick-true-false':
      return {
        isCorrect: value === exercise.isTrue,
        correctAnswerLabel: exercise.isTrue ? 'VRAI' : 'FAUX',
      };
    case 'interactive-story':
    case 'match-pairs':
      return { isCorrect: Boolean(value) };
  }
}

export interface ExerciseRendererProps {
  exercise: PolymorphicExercise;
  value: InteractiveAnswerValue;
  onChange: (val: InteractiveAnswerValue) => void;
  onAutoComplete: (isCorrect: boolean) => void;
  revealed: boolean;
  disabled?: boolean;
}

export const ExerciseRenderer: React.FC<ExerciseRendererProps> = ({
  exercise,
  value,
  onChange,
  onAutoComplete,
  revealed,
  disabled = false,
}) => {
  switch (exercise.exerciseType) {
    case 'tap-what-you-hear':
      return (
        <TapWhatYouHearView
          exercise={exercise}
          selectedTokens={Array.isArray(value) ? (value as string[]) : []}
          onChangeTokens={(tokens) => onChange(tokens)}
          revealed={revealed}
          disabled={disabled}
        />
      );
    case 'interactive-story':
      return (
        <InteractiveStoryView
          exercise={exercise}
          onCompleteStory={(allOk) => onAutoComplete(allOk)}
          disabled={disabled}
        />
      );
    case 'complete-conversation':
      return (
        <CompleteConversationView
          exercise={exercise}
          selectedIndex={typeof value === 'number' ? value : null}
          onSelect={(idx) => onChange(idx)}
          revealed={revealed}
          disabled={disabled}
        />
      );
    case 'spot-the-error':
      return (
        <SpotTheErrorView
          exercise={exercise}
          selectedIndex={typeof value === 'number' ? value : null}
          onSelect={(idx) => onChange(idx)}
          revealed={revealed}
          disabled={disabled}
        />
      );
    case 'match-pairs':
      return (
        <MatchPairsView
          exercise={exercise}
          onCompletePairs={(perfect) => onAutoComplete(perfect)}
          disabled={disabled}
        />
      );
    case 'highlight-evidence':
      return (
        <HighlightEvidenceView
          exercise={exercise}
          selectedIndex={typeof value === 'number' ? value : null}
          onSelect={(idx) => onChange(idx)}
          revealed={revealed}
          disabled={disabled}
        />
      );
    case 'reorder-blocks':
      return (
        <ReorderBlocksView
          exercise={exercise}
          selectedOrder={Array.isArray(value) ? (value as number[]) : []}
          onChangeOrder={(order) => onChange(order)}
          revealed={revealed}
          disabled={disabled}
        />
      );
    case 'quick-true-false':
      return (
        <QuickTrueFalseInteractiveView
          exercise={exercise}
          selectedBool={typeof value === 'boolean' ? value : null}
          onSelect={(b) => onChange(b)}
          revealed={revealed}
          disabled={disabled}
        />
      );
  }
};
