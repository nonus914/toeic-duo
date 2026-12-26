import { useRef, useState } from 'react';
import { haptics } from '../engine/haptics';

/**
 * Reusable TOEIC choice elimination (barred choices) state.
 * Supports both long-press (450ms) and tapping a dedicated eliminate button.
 */
export function useEliminatedChoices(resetKey: string) {
  const [map, setMap] = useState<Record<string, number[]>>({});
  const timerRef = useRef<number | null>(null);
  const lastKeyRef = useRef(resetKey);

  if (lastKeyRef.current !== resetKey) {
    lastKeyRef.current = resetKey;
    if (Object.keys(map).length > 0) {
      setMap({});
    }
  }

  const isEliminated = (questionId: string, idx: number): boolean =>
    (map[questionId] ?? []).includes(idx);

  const toggleEliminated = (questionId: string, idx: number) => {
    haptics.tap();
    setMap((prev) => {
      const current = prev[questionId] ?? [];
      const next = current.includes(idx)
        ? current.filter((i) => i !== idx)
        : [...current, idx];
      return { ...prev, [questionId]: next };
    });
  };

  const startLongPress = (questionId: string, idx: number) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      toggleEliminated(questionId, idx);
      timerRef.current = null;
    }, 450);
  };

  const cancelLongPress = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  return { isEliminated, toggleEliminated, startLongPress, cancelLongPress };
}
