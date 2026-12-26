import React, { useMemo, useState } from 'react';
import { EyeOff, Headphones } from 'lucide-react';
import type { ToeicQuestion } from '../../../types/toeic';
import { AudioWaveformPlayer } from '../../ui/AudioWaveformPlayer';
import { CastCharacter, pickCastForQuestion } from '../../ui/CastCharacter';
import { MiloMascot } from '../../ui/MiloMascot';
import { AudioScriptToggle } from '../AudioScriptToggle';
import { useEliminatedChoices } from '../../../hooks/useEliminatedChoices';
import type { AudioPlaybackState } from '../../../engine/audioEngine';

const LETTERS = ['A', 'B', 'C'] as const;

export interface Part2ViewProps {
  question: ToeicQuestion;
  selectedIndex: number | null;
  onSelect: (index: number) => void;
  revealed: boolean;
  examMode?: boolean;
  disabled?: boolean;
}

export const Part2View: React.FC<Part2ViewProps> = ({
  question,
  selectedIndex,
  onSelect,
  revealed,
  examMode = false,
  disabled = false,
}) => {
  const [audioState, setAudioState] = useState<AudioPlaybackState>('idle');
  const { isEliminated, toggleEliminated, startLongPress, cancelLongPress } =
    useEliminatedChoices(question.id);
  const cast = useMemo(
    () => pickCastForQuestion(question.id, question.audio?.speakers, 1)[0],
    [question.id, question.audio?.speakers],
  );
  const isPlaying = audioState === 'playing';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-extrabold uppercase tracking-wider text-[#777777] dark:text-slate-400">
          Part 2 · Question-Réponse
        </div>
        {!examMode && (
          <MiloMascot
            mood={
              revealed
                ? selectedIndex === question.correctIndex
                  ? 'celebrate'
                  : 'oops'
                : selectedIndex !== null
                  ? 'happy'
                  : 'thinking'
            }
            size={40}
            interactive
            hintText="Capte le 1er mot (Who/Where/When/Why) et élimine les mots qui sonnent pareil !"
          />
        )}
      </div>

      {/* Character speech stage (non-exam) or sober audio card (exam) */}
      <div className="duo-card p-4 space-y-4 bg-white dark:bg-[#1B2B33]">
        {!examMode ? (
          <div className="flex items-center gap-3.5">
            <CastCharacter accent={cast.accent} size={68} speaking={isPlaying} />
            <div className="relative flex-1 rounded-2xl border-2 border-[#E5E5E5] bg-[#F8FAFC] p-3.5 shadow-[0_3px_0_#E5E5E5] dark:border-[#2B3E47] dark:bg-[#131F24]">
              <span
                className="absolute -left-[7px] top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 border-b-2 border-l-2 border-[#E5E5E5] bg-[#F8FAFC] dark:border-[#2B3E47] dark:bg-[#131F24]"
                aria-hidden="true"
              />
              <div className="mb-1 text-[10px] font-black uppercase tracking-wider" style={{ color: cast.color }}>
                {cast.name} · Accent {cast.accent} ({cast.city})
              </div>
              <p className="text-sm font-extrabold leading-snug text-[#3C3C3C] dark:text-slate-100">
                {revealed && question.prompt
                  ? question.prompt
                  : isPlaying
                    ? 'Écoute attentivement la question…'
                    : 'Lance l’audio et choisis la meilleure réponse (A, B ou C).'}
              </p>
            </div>
          </div>
        ) : (
          <div className="text-center space-y-2 py-2">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#1CB0F6]/15 flex items-center justify-center">
              <Headphones className="w-6 h-6 text-[#1CB0F6]" />
            </div>
            <p className="text-xs font-bold text-slate-500">
              Écoute unique stricte • Aucun texte affiché.
            </p>
          </div>
        )}

        <AudioWaveformPlayer
          resetKey={question.id}
          audio={question.audio}
          examMode={examMode}
          variant="hero"
          playLabel="Lancer l’audio"
          hint={
            examMode
              ? 'Écoute unique stricte.'
              : '3 choix sans texte pendant l’écoute — révélés après validation.'
          }
          onStateChange={setAudioState}
        />
      </div>

      {!examMode && (
        <AudioScriptToggle
          visible={revealed}
          transcript={
            question.audio?.transcript ??
            [question.prompt, ...question.choices.slice(0, 3)].filter(Boolean).join('\n')
          }
          translationFr={question.explanationFr}
        />
      )}

      {/* EXACTLY 3 choices A / B / C */}
      <div className="grid grid-cols-1 gap-2.5">
        {question.choices.slice(0, 3).map((choiceText, idx) => {
          const isSelected = selectedIndex === idx;
          const isCorrect = revealed && idx === question.correctIndex;
          const isWrongSelected = revealed && isSelected && idx !== question.correctIndex;

          let style =
            'bg-white dark:bg-slate-800 border-[#E5E5E5] dark:border-slate-700 text-[#3C3C3C] dark:text-slate-100 hover:border-[#1CB0F6]';
          if (isCorrect) {
            style =
              'bg-[#D7FFB8] dark:bg-emerald-950/50 border-[#58CC02] text-[#2D6803] dark:text-emerald-200';
          } else if (isWrongSelected) {
            style =
              'bg-[#FFDFE0] dark:bg-rose-950/50 border-[#FF4B4B] text-[#A51D1D] dark:text-rose-200';
          } else if (isSelected) {
            style =
              'bg-[#DDF4FF] dark:bg-sky-950/50 border-[#1CB0F6] text-[#1899D6] dark:text-sky-100';
          }

          const barred = isEliminated(question.id, idx) && !revealed;
          return (
            <div key={LETTERS[idx]} className="flex items-stretch gap-1.5 min-w-0">
              <button
                type="button"
                disabled={disabled}
                onClick={() => onSelect(idx)}
                onPointerDown={() => startLongPress(question.id, idx)}
                onPointerUp={cancelLongPress}
                onPointerLeave={cancelLongPress}
                className={`min-h-[54px] flex-1 min-w-0 px-4 py-3 rounded-2xl border-2 border-b-4 text-left flex items-center gap-3 transition-all active:translate-y-0.5 ${style} ${
                  barred ? 'opacity-45 line-through' : ''
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm shrink-0 ${
                    isCorrect
                      ? 'bg-[#58CC02] text-white'
                      : isWrongSelected
                        ? 'bg-[#FF4B4B] text-white'
                        : isSelected
                          ? 'bg-[#1CB0F6] text-white'
                          : 'bg-[#F0F0F0] dark:bg-slate-700 text-[#777777] dark:text-slate-200'
                  }`}
                >
                  {LETTERS[idx]}
                </span>
                <span className="text-sm font-extrabold leading-snug break-words min-w-0">
                  {revealed ? choiceText : `Réponse ${LETTERS[idx]}`}
                </span>
              </button>
              {!revealed && (
                <button
                  type="button"
                  aria-label={`Éliminer choix ${LETTERS[idx]}`}
                  onClick={() => toggleEliminated(question.id, idx)}
                  className={`flex min-h-[54px] w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-b-4 ${
                    barred
                      ? 'border-[#FF4B4B] bg-[#FFDFE0] text-[#EA2B2B]'
                      : 'border-[#E5E5E5] bg-white text-[#94A3B8]'
                  }`}
                >
                  <EyeOff className="h-4 w-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
