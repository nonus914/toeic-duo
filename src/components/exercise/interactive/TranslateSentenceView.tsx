import React, { useMemo, useState } from 'react';
import type { TranslateSentenceExercise } from '../../../types/toeic';
import { TapToTranslateText } from '../../ui/TapToTranslateText';
import {
  DuolingoQuestionStage,
  NotebookWordBank,
  type NotebookToken,
} from '../DuolingoQuestionStage';

export interface TranslateSentenceViewProps {
  exercise: TranslateSentenceExercise;
  selectedTokens: string[];
  onChangeTokens: (tokens: string[]) => void;
  revealed: boolean;
  disabled?: boolean;
}

function deterministicShuffle<T>(arr: T[], seed: string): T[] {
  const copy = [...arr];
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let i = copy.length - 1; i > 0; i -= 1) {
    h = Math.imul(h ^ (i + 1), 16777619);
    const j = Math.abs(h) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const TranslateSentenceView: React.FC<TranslateSentenceViewProps> = ({
  exercise,
  selectedTokens,
  onChangeTokens,
  revealed,
  disabled = false,
}) => {
  const [speaking, setSpeaking] = useState(false);

  const bank = useMemo<NotebookToken[]>(() => {
    const raw: NotebookToken[] = [
      ...exercise.targetWords.map((label, idx) => ({ id: `${exercise.id}-t-${idx}`, label })),
      ...exercise.distractors.map((label, idx) => ({ id: `${exercise.id}-d-${idx}`, label })),
    ];
    return deterministicShuffle(raw, exercise.id);
  }, [exercise.id, exercise.targetWords, exercise.distractors]);

  const built = selectedTokens
    .map((id) => bank.find((t) => t.id === id)?.label ?? '')
    .join(' ')
    .trim()
    .toLowerCase();
  const target = exercise.targetWords.join(' ').trim().toLowerCase();
  const isCorrect = revealed && built === target;

  const isEnSource = exercise.direction === 'en-to-fr';

  return (
    <DuolingoQuestionStage
      title={exercise.promptFr || 'Traduis cette phrase'}
      characterId={exercise.characterId}
      accent={exercise.accent}
      seed={exercise.id}
      expression={revealed ? (isCorrect ? 'happy' : 'oops') : 'neutral'}
      speaking={speaking}
      audioProps={
        isEnSource
          ? {
              text: exercise.sourceSentence,
              audioUrl: exercise.audioUrl,
              accent: exercise.accent,
              normalLabel: 'Écouter',
              slowLabel: '0.75x',
              onSpeakingChange: setSpeaking,
            }
          : undefined
      }
      bubbleContent={
        isEnSource ? (
          <TapToTranslateText text={exercise.sourceSentence} glossary={exercise.glossary} />
        ) : (
          <span>{exercise.sourceSentence}</span>
        )
      }
    >
      <NotebookWordBank
        stepId={exercise.id}
        bank={bank}
        selectedIds={selectedTokens}
        onAdd={(id) => onChangeTokens([...selectedTokens, id])}
        onRemove={(id) => onChangeTokens(selectedTokens.filter((t) => t !== id))}
        revealed={revealed}
        isCorrect={isCorrect}
        disabled={disabled}
        emptyHint={
          isEnSource
            ? 'Assemble la traduction en français'
            : 'Assemble la phrase en anglais'
        }
      />
    </DuolingoQuestionStage>
  );
};
