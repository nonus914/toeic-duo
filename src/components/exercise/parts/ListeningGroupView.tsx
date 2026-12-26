import React, { useEffect, useMemo, useState } from 'react';
import { Timer, Image as ImageIcon, FileText } from 'lucide-react';
import type { ToeicAudioSpec, ToeicQuestion } from '../../../types/toeic';
import { ToeicVisual } from '../../visuals/ToeicVisual';
import { AudioWaveformPlayer } from '../../ui/AudioWaveformPlayer';
import { CastCharacter, pickCastForQuestion } from '../../ui/CastCharacter';
import { AudioScriptToggle } from '../AudioScriptToggle';
import type { AudioPlaybackState } from '../../../engine/audioEngine';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export interface ListeningGroupViewProps {
  part: 3 | 4;
  groupId: string;
  audio?: ToeicAudioSpec;
  visualId?: string;
  preReadSeconds?: number;
  preReadHighlightMode?: boolean;
  questions: ToeicQuestion[];
  answers: Record<string, number>;
  onSelectAnswer: (questionId: string, choiceIndex: number) => void;
  revealed: boolean;
  examMode?: boolean;
  disabled?: boolean;
}

export const ListeningGroupView: React.FC<ListeningGroupViewProps> = ({
  part,
  groupId,
  audio,
  visualId,
  preReadSeconds = 15,
  preReadHighlightMode = false,
  questions,
  answers,
  onSelectAnswer,
  revealed,
  examMode = false,
  disabled = false,
}) => {
  const [phase, setPhase] = useState<'preread' | 'audio' | 'done'>('preread');
  const [countdown, setCountdown] = useState(preReadSeconds);
  const [activeTab, setActiveTab] = useState<'questions' | 'visual'>('questions');
  const [audioState, setAudioState] = useState<AudioPlaybackState>('idle');
  const [turnIdx, setTurnIdx] = useState(0);
  const [highlightedTokens, setHighlightedTokens] = useState<Record<string, boolean>>({});

  const castMembers = useMemo(
    () => pickCastForQuestion(groupId, audio?.speakers, part === 3 ? 2 : 1),
    [groupId, audio?.speakers, part],
  );

  useEffect(() => {
    setPhase('preread');
    setCountdown(preReadSeconds);
    setActiveTab('questions');
    setTurnIdx(0);
    setHighlightedTokens({});
  }, [groupId, preReadSeconds]);

  useEffect(() => {
    if (phase !== 'preread') return;
    if (countdown <= 0) {
      setPhase('audio');
      return;
    }
    const timer = window.setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [phase, countdown]);

  // Alternate active speaking character during Part 3 playback
  useEffect(() => {
    if (audioState !== 'playing' || castMembers.length < 2) return;
    const interval = window.setInterval(() => {
      setTurnIdx((t) => (t + 1) % castMembers.length);
    }, 3400);
    return () => window.clearInterval(interval);
  }, [audioState, castMembers.length]);

  const isPlaying = audioState === 'playing';
  const activeSpeaker = castMembers[turnIdx % castMembers.length] ?? castMembers[0];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-extrabold uppercase tracking-wider text-[#777777] dark:text-slate-400">
          Part {part} · {part === 3 ? 'Dialogue' : 'Exposé audio'}
        </div>
        {visualId && (
          <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('questions')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors ${
                activeTab === 'questions'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Questions
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('visual')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors ${
                activeTab === 'visual'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              Document
            </button>
          </div>
        )}
      </div>

      {/* Cast stage (hidden in strict Exam Focus mode) */}
      {!examMode && (
        <div className="duo-card p-3.5 bg-white dark:bg-[#1B2B33]">
          {part === 3 && castMembers.length >= 2 ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-around gap-2">
                <CastCharacter
                  accent={castMembers[0].accent}
                  size={58}
                  speaking={isPlaying && turnIdx % 2 === 0}
                />
                <div className="rounded-2xl border-2 border-[#E5E5E5] bg-[#F8FAFC] px-3 py-2 text-center text-[11px] font-extrabold text-[#3C3C3C] dark:border-[#2B3E47] dark:bg-[#131F24] dark:text-slate-200 max-w-[140px]">
                  {isPlaying ? `${activeSpeaker.name} parle…` : 'Dialogue pro'}
                </div>
                <CastCharacter
                  accent={castMembers[1].accent}
                  size={58}
                  speaking={isPlaying && turnIdx % 2 === 1}
                />
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <CastCharacter accent={castMembers[0].accent} size={58} speaking={isPlaying} />
              <div className="relative flex-1 rounded-2xl border-2 border-[#E5E5E5] bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-extrabold text-[#3C3C3C] dark:border-[#2B3E47] dark:bg-[#131F24] dark:text-slate-100">
                <span
                  className="absolute -left-[7px] top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 border-b-2 border-l-2 border-[#E5E5E5] bg-[#F8FAFC] dark:border-[#2B3E47] dark:bg-[#131F24]"
                  aria-hidden="true"
                />
                <div className="text-[10px] font-black uppercase" style={{ color: castMembers[0].color }}>
                  {castMembers[0].name} · {castMembers[0].accent}
                </div>
                {isPlaying ? 'Annonce en cours… note les chiffres clés !' : 'Écoute l’exposé puis réponds aux 3 questions.'}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Pre-reading countdown or HTML5 Audio Waveform Player */}
      {phase === 'preread' ? (
        <div className="duo-card p-3 space-y-2 bg-white dark:bg-slate-800/70">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#FF9600]/15 text-[#FF9600] flex items-center justify-center shrink-0">
                <Timer className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-black text-[#3C3C3C] dark:text-slate-100">
                  Pré-lecture des questions
                </div>
                <div className="text-[11px] text-[#777777] dark:text-slate-400 font-mono font-bold">
                  L’audio démarre dans {countdown}s
                </div>
              </div>
            </div>
            {!examMode && (
              <button
                type="button"
                onClick={() => setPhase('audio')}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#1CB0F6] border-b-4 border-[#1899D6] text-white text-xs font-black active:translate-y-0.5"
              >
                Lancer
              </button>
            )}
          </div>
          {preReadHighlightMode && !examMode && (
            <p className="text-[11px] font-bold text-[#7A5200] bg-[#FFF8DC] border border-[#FFC800] rounded-xl px-2.5 py-1.5">
              Tape sur les mots-clés (Who, Why, What, Next…) pour les surligner avant l’audio.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <AudioWaveformPlayer
            resetKey={groupId}
            audio={audio}
            examMode={examMode}
            autoStart={phase === 'audio'}
            playLabel="Écouter"
            onStateChange={setAudioState}
            hint={
              examMode
                ? 'Écoute unique stricte.'
                : 'Audio neural multi-locuteurs (MP3).'
            }
            onEnded={() => setPhase('done')}
          />

          {revealed && !examMode && audio?.transcript && (
            <div className="pt-1">
              <AudioScriptToggle
                visible
                transcript={
                  audio.speakers && audio.speakers.length > 0
                    ? audio.speakers.map((s) => `${s.name} (${s.accent}): ${s.text}`).join('\n')
                    : audio.transcript
                }
                translationFr={questions[0]?.explanationFr}
              />
            </div>
          )}
        </div>
      )}

      {/* Visual tab on mobile */}
      {visualId && activeTab === 'visual' ? (
        <ToeicVisual visualId={visualId} revealed={revealed} examMode={examMode} />
      ) : (
        <div className="space-y-4">
          {questions.map((q, qIdx) => {
            const selected = answers[q.id] ?? null;
            return (
              <div
                key={q.id}
                className="duo-card p-3.5 space-y-2.5 bg-white dark:bg-slate-800/60"
              >
                <div className="text-sm font-black text-[#3C3C3C] dark:text-slate-100 leading-snug">
                  <span className="text-[#1CB0F6] mr-1.5">{qIdx + 1}.</span>
                  {preReadHighlightMode && !examMode && q.prompt ? (
                    q.prompt.split(/\s+/).map((word, wIdx) => {
                      const tokenKey = `${q.id}-${wIdx}`;
                      const isHl = Boolean(highlightedTokens[tokenKey]);
                      return (
                        <button
                          key={tokenKey}
                          type="button"
                          onClick={() =>
                            setHighlightedTokens((prev) => ({ ...prev, [tokenKey]: !prev[tokenKey] }))
                          }
                          className={`mr-1 inline rounded px-0.5 text-left transition-colors ${
                            isHl
                              ? 'bg-[#FFE066] text-[#4A3200]'
                              : 'hover:bg-[#FFF8DC] dark:hover:bg-amber-900/40'
                          }`}
                        >
                          {word}
                        </button>
                      );
                    })
                  ) : (
                    q.prompt
                  )}
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {q.choices.map((choiceText, idx) => {
                    const isSelected = selected === idx;
                    const isCorrect = revealed && idx === q.correctIndex;
                    const isWrongSelected = revealed && isSelected && idx !== q.correctIndex;

                    let style =
                      'bg-[#F8FAFC] dark:bg-slate-900 border-[#E5E5E5] dark:border-slate-700 text-[#3C3C3C] dark:text-slate-100 hover:border-[#1CB0F6]';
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

                    return (
                      <button
                        key={LETTERS[idx]}
                        type="button"
                        disabled={disabled}
                        onClick={() => onSelectAnswer(q.id, idx)}
                        className={`min-h-[44px] w-full px-3 py-2 rounded-xl border-2 border-b-[3px] text-left flex items-center gap-2.5 transition-colors ${style}`}
                      >
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${
                            isCorrect
                              ? 'bg-[#58CC02] text-white'
                              : isWrongSelected
                                ? 'bg-[#FF4B4B] text-white'
                                : isSelected
                                  ? 'bg-[#1CB0F6] text-white'
                                  : 'bg-[#E5E5E5] dark:bg-slate-700 text-[#555555] dark:text-slate-200'
                          }`}
                        >
                          {LETTERS[idx]}
                        </span>
                        <span className="text-xs sm:text-sm font-bold leading-snug">
                          {choiceText}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {revealed && (
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/70 rounded-xl p-2.5 border border-slate-200 dark:border-slate-700">
                    {q.explanationFr}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
