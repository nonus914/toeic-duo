import React, { useMemo, useState } from 'react';
import type { TapWhatYouHearExercise } from '../../../types/toeic';
import {
  DuolingoQuestionStage,
  NotebookWordBank,
  type NotebookToken,
} from '../DuolingoQuestionStage';

export interface TapWhatYouHearViewProps {
  exercise: TapWhatYouHearExercise;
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

export const TapWhatYouHearView: React.FC<TapWhatYouHearViewProps> = ({
  exercise,
  selectedTokens,
  onChangeTokens,
  revealed,
  disabled = false,
}) => {
  const [speaking, setSpeaking] = useState(false);

  const bank = useMemo<NotebookToken[]>(() => {
    const raw: NotebookToken[] = [
      ...exercise.words.map((label, idx) => ({ id: `${exercise.id}-w-${idx}`, label })),
      ...exercise.distractors.map((label, idx) => ({ id: `${exercise.id}-d-${idx}`, label })),
    ];
    return deterministicShuffle(raw, exercise.id);
  }, [exercise.id, exercise.words, exercise.distractors]);

  const builtSentence = selectedTokens
    .map((id) => bank.find((t) => t.id === id)?.label ?? '')
    .join(' ')
    .trim()
    .toLowerCase();
  const targetSentence = exercise.words.join(' ').trim().toLowerCase();
  const isCorrect = revealed && builtSentence === targetSentence;

  return (
    <DuolingoQuestionStage
      title="Appuie sur ce que tu entends"
      characterId={exercise.characterId}
      accent={exercise.accent}
      seed={exercise.id}
      expression={revealed ? (isCorrect ? 'happy' : 'oops') : 'curious'}
      speaking={speaking}
      audioProps={{
        text: exercise.sentence,
        audioUrl: exercise.audioUrl,
        accent: exercise.accent,
        normalLabel: 'Écouter',
        slowLabel: '0.75x',
        onSpeakingChange: setSpeaking,
      }}
      bubbleContent={
        <span className="text-sm font-bold text-[#777777] dark:text-slate-300">
          {exercise.promptFr}
        </span>
      }
    >
      <NotebookWordBank
        stepId={exercise.id}
        bank={bank}
        selectedIds={selectedTokens}
        onAdd={(id) => onChangeTokens([...selectedTokens, id])}
        onRemove={(id) => onChangeTokens(selectedTokens.filter((tokId) => tokId !== id))}
        revealed={revealed}
        isCorrect={isCorrect}
        disabled={disabled}
        emptyHint="Touche les mots dans l’ordre entendu"
      />
    </DuolingoQuestionStage>
  );
};
