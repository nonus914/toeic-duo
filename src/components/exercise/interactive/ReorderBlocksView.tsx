import React from 'react';
import type { ReorderBlocksExercise } from '../../../types/toeic';
import {
  DuolingoQuestionStage,
  NotebookWordBank,
  type NotebookToken,
} from '../DuolingoQuestionStage';

export interface ReorderBlocksViewProps {
  exercise: ReorderBlocksExercise;
  selectedOrder: number[];
  onChangeOrder: (order: number[]) => void;
  revealed: boolean;
  disabled?: boolean;
}

export const ReorderBlocksView: React.FC<ReorderBlocksViewProps> = ({
  exercise,
  selectedOrder,
  onChangeOrder,
  revealed,
  disabled = false,
}) => {
  const isCorrect =
    revealed &&
    selectedOrder.length === exercise.correctOrder.length &&
    selectedOrder.every((val, idx) => val === exercise.correctOrder[idx]);

  const bank: NotebookToken[] = exercise.blocks.map((label, idx) => ({
    id: `ord-${exercise.id}-${idx}`,
    label,
  }));
  const selectedIds = selectedOrder.map((idx) => `ord-${exercise.id}-${idx}`);

  const parseIdx = (id: string) => Number(id.split('-').pop());

  return (
    <DuolingoQuestionStage
      title="Remets dans l’ordre"
      characterId={exercise.characterId}
      seed={exercise.id}
      expression={revealed ? (isCorrect ? 'happy' : 'oops') : 'curious'}
      bubbleContent={<span>{exercise.promptFr}</span>}
    >
      <NotebookWordBank
        stepId={exercise.id}
        bank={bank}
        selectedIds={selectedIds}
        onAdd={(id) => {
          const idx = parseIdx(id);
          if (!Number.isNaN(idx)) onChangeOrder([...selectedOrder, idx]);
        }}
        onRemove={(id) => {
          const idx = parseIdx(id);
          onChangeOrder(selectedOrder.filter((i) => i !== idx));
        }}
        revealed={revealed}
        isCorrect={isCorrect}
        disabled={disabled}
        emptyHint="Clique sur les blocs dans le bon ordre"
        accentColor="purple"
      />
    </DuolingoQuestionStage>
  );
};
