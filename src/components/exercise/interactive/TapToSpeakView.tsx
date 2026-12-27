import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff, VolumeX } from 'lucide-react';
import type { TapToSpeakExercise } from '../../../types/toeic';
import { evaluateSpokenTranscript } from '../../../engine/speechMatch';
import { haptics } from '../../../engine/haptics';
import { sfx } from '../../../engine/sfx';
import { AppIcon } from '../../ui/AppIcon';
import { resolveCastMember, type CastExpression } from '../../ui/CastCharacter';
import { DualSpeedAudioButtons } from '../../ui/DualSpeedAudioButtons';
import { TapToTranslateText } from '../../ui/TapToTranslateText';
import { DuolingoQuestionStage, NotebookWordBank } from '../DuolingoQuestionStage';

interface BrowserSpeechRecognitionResultItem {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  0: BrowserSpeechRecognitionResultItem;
  isFinal: boolean;
}

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<BrowserSpeechRecognitionResult>;
}

interface BrowserSpeechRecognitionErrorEvent {
  error?: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((ev: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export interface TapToSpeakViewProps {
  exercise: TapToSpeakExercise;
  onAutoComplete: (isCorrect: boolean) => void;
  onSkipWithoutPenalty?: (mute15Min: boolean) => void;
  revealed: boolean;
  disabled?: boolean;
}

export const TapToSpeakView: React.FC<TapToSpeakViewProps> = ({
  exercise,
  onAutoComplete,
  onSkipWithoutPenalty,
  revealed,
  disabled = false,
}) => {
  const member = resolveCastMember({
    characterId: exercise.characterId,
    accent: exercise.accent,
  });

  const [listening, setListening] = useState(false);
  const [audioSpeaking, setAudioSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [showSentence, setShowSentence] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [selectedTokenIds, setSelectedTokenIds] = useState<string[]>([]);
  const [completedOnce, setCompletedOnce] = useState(false);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const speechSupported = useMemo(() => getSpeechRecognitionCtor() !== null, []);
  const evaluation = useMemo(
    () => evaluateSpokenTranscript(exercise.sentence, transcript),
    [exercise.sentence, transcript],
  );

  // Build deterministic tile bank for fallback mode
  const targetWords = useMemo(
    () => exercise.sentence.trim().split(/\s+/).filter(Boolean),
    [exercise.sentence],
  );
  const fallbackTokens = useMemo(() => {
    const base = targetWords.map((word, i) => ({ id: `${exercise.id}-w-${i}`, text: word }));
    const dist = (exercise.distractors ?? []).map((word, i) => ({
      id: `${exercise.id}-d-${i}`,
      text: word,
    }));
    const all = [...base, ...dist];
    // Deterministic shuffle
    return all.sort((a, b) => {
      const ha = (a.text.charCodeAt(0) * 31 + a.id.charCodeAt(a.id.length - 1)) % 97;
      const hb = (b.text.charCodeAt(0) * 31 + b.id.charCodeAt(b.id.length - 1)) % 97;
      return ha - hb;
    });
  }, [exercise.id, exercise.distractors, targetWords]);

  useEffect(() => {
    setTranscript('');
    setShowSentence(false);
    setSpeechError(null);
    setFallbackMode(false);
    setSelectedTokenIds([]);
    setCompletedOnce(false);
    setListening(false);
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore abort error
      }
      recognitionRef.current = null;
    };
  }, [exercise.id]);

  // Auto-validate as soon as >= 75% of words match
  useEffect(() => {
    if (completedOnce || revealed || disabled || !transcript.trim()) return;
    if (evaluation.passed) {
      setCompletedOnce(true);
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setListening(false);
      haptics.success();
      onAutoComplete(true);
    }
  }, [evaluation.passed, completedOnce, revealed, disabled, transcript, onAutoComplete]);

  // Auto-validate fallback word bank when sentence matches
  useEffect(() => {
    if (!fallbackMode || completedOnce || revealed || disabled) return;
    if (selectedTokenIds.length !== targetWords.length) return;
    const byId = new Map(fallbackTokens.map((t) => [t.id, t.text]));
    const built = selectedTokenIds.map((id) => byId.get(id) ?? '').join(' ').toLowerCase();
    const target = targetWords.join(' ').toLowerCase();
    if (built === target) {
      setCompletedOnce(true);
      haptics.success();
      onAutoComplete(true);
    }
  }, [selectedTokenIds, fallbackMode, fallbackTokens, targetWords, completedOnce, revealed, disabled, onAutoComplete]);

  const stopListening = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
  };

  const handleToggleMic = () => {
    if (disabled || revealed) return;
    if (listening) {
      stopListening();
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSpeechError('Reconnaissance vocale indisponible sur ce navigateur.');
      return;
    }

    setSpeechError(null);
    setTranscript('');
    try {
      const rec = new Ctor();
      rec.lang = 'en-US';
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 2;

      rec.onresult = (ev) => {
        const parts: string[] = [];
        for (let i = 0; i < ev.results.length; i += 1) {
          parts.push(ev.results[i][0]?.transcript ?? '');
        }
        setTranscript(parts.join(' ').trim());
      };

      rec.onerror = (ev) => {
        setListening(false);
        const code = ev.error ?? '';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setSpeechError('Accès au micro refusé. Utilise les tuiles ci-dessous !');
        } else if (code === 'no-speech') {
          setSpeechError('Aucune voix détectée. Réessaie en parlant plus près.');
        } else {
          setSpeechError('Micro interrompu. Tu peux réessayer ou utiliser les tuiles.');
        }
      };

      rec.onend = () => {
        setListening(false);
      };

      recognitionRef.current = rec;
      sfx.play('tap');
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setSpeechError('Impossible de démarrer le micro. Passe en mode tuiles !');
    }
  };

  const isSpeakingNow = listening || audioSpeaking;
  const expr: CastExpression = revealed
    ? evaluation.passed || fallbackMode
      ? 'happy'
      : 'oops'
    : isSpeakingNow
      ? 'speaking'
      : 'curious';

  return (
    <DuolingoQuestionStage
      title={exercise.promptFr || 'Répète ce que tu entends'}
      characterId={member.id}
      accent={exercise.accent}
      expression={expr}
      speaking={isSpeakingNow}
      bubbleContent={
        <div className="space-y-2.5">
          <DualSpeedAudioButtons
            text={exercise.sentence}
            audioUrl={exercise.audioUrl}
            accent={exercise.accent}
            normalLabel="Écouter"
            slowLabel="0.75x"
            onSpeakingChange={setAudioSpeaking}
          />

          <button
            type="button"
            onClick={() => setShowSentence((s) => !s)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#E5E5E5] bg-[#F7F7F7] px-2.5 text-[11px] font-black text-[#555555] active:scale-95 dark:border-[#2B3E47] dark:bg-[#131F24] dark:text-slate-300"
          >
            {showSentence ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showSentence ? 'Masquer la phrase' : 'Révéler la phrase'}
          </button>

          {(showSentence || transcript.length > 0 || revealed) && (
            <div className="rounded-xl bg-[#F8FAFC] p-2.5 text-sm font-black leading-snug text-[#3C3C3C] dark:bg-[#131F24] dark:text-white">
              {showSentence && !transcript && !revealed ? (
                <TapToTranslateText text={exercise.sentence} glossary={exercise.glossary} />
              ) : (
                <div className="flex flex-wrap gap-x-1.5 gap-y-1">
                  {evaluation.wordStates.map((ws, idx) => (
                    <span
                      key={`${ws.word}-${idx}`}
                      className={`transition-colors duration-150 ${
                        ws.matched
                          ? 'text-[#46A302] underline decoration-[#58CC02] decoration-2 underline-offset-4'
                          : 'text-[#3C3C3C] dark:text-slate-200'
                      }`}
                    >
                      {ws.word}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {transcript && (
            <div className="text-[11px] font-bold text-[#1899D6]">
              Entendu : « {transcript} » ({evaluation.matchedCount}/{evaluation.totalCount})
            </div>
          )}
        </div>
      }
    >
      {fallbackMode ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black text-[#1899D6]">Mode tuiles actif</span>
            <button
              type="button"
              onClick={() => setFallbackMode(false)}
              className="text-[11px] font-extrabold text-[#777777] underline"
            >
              Revenir au micro
            </button>
          </div>
          <NotebookWordBank
            stepId={exercise.id}
            bank={fallbackTokens.map((t) => ({ id: t.id, label: t.text }))}
            selectedIds={selectedTokenIds}
            onAdd={(id) => {
              if (disabled || revealed) return;
              setSelectedTokenIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
            }}
            onRemove={(id) => {
              if (disabled || revealed) return;
              setSelectedTokenIds((prev) => prev.filter((item) => item !== id));
            }}
            revealed={revealed}
            isCorrect={completedOnce}
            disabled={disabled || revealed}
          />
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 pt-1">
          {/* Mandatory skip button right above the main mic button */}
          {onSkipWithoutPenalty && !revealed && (
            <div className="flex w-full flex-col items-center gap-1.5">
              <button
                type="button"
                data-testid="skip-speaking-button"
                onClick={() => {
                  stopListening();
                  onSkipWithoutPenalty(false);
                }}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#E5E5E5] border-b-[4px] bg-white px-4 text-xs font-black uppercase tracking-wide text-[#666666] transition-transform active:translate-y-[2px] active:border-b-2 dark:border-[#2B3E47] dark:bg-[#1B2B33] dark:text-slate-300"
              >
                <VolumeX className="h-4 w-4 shrink-0" />
                Je ne peux pas parler maintenant
              </button>
              <button
                type="button"
                data-testid="mute-speaking-15m"
                onClick={() => {
                  stopListening();
                  onSkipWithoutPenalty(true);
                }}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl px-3 text-[11px] font-extrabold text-[#777777] underline underline-offset-2 active:bg-slate-100 dark:text-slate-300 dark:active:bg-slate-800"
              >
                Désactiver les exercices vocaux pendant 15 min
              </button>
            </div>
          )}

          {/* Main chunky blue mic button with animated soundwave */}
          <button
            type="button"
            data-testid="mic-speak-button"
            disabled={disabled || revealed}
            onClick={handleToggleMic}
            className={`flex min-h-[62px] w-full items-center justify-center gap-3 rounded-2xl border-b-[5px] px-5 text-sm font-black uppercase tracking-wider text-white transition-transform active:translate-y-[3px] active:border-b-[2px] disabled:opacity-60 ${
              listening
                ? 'border-[#1899D6] bg-[#1CB0F6] ring-4 ring-[#84D8FF]/70'
                : 'border-[#1899D6] bg-[#1CB0F6]'
            }`}
          >
            <AppIcon name="mic" size={24} />
            {listening ? (
              <span className="inline-flex items-center gap-1.5">
                J&apos;écoute…
                <span className="inline-flex h-4 items-end gap-[3px]" aria-hidden="true">
                  {[0, 1, 2, 3].map((bar) => (
                    <motion.span
                      key={bar}
                      animate={{ height: ['4px', '16px', '6px'] }}
                      transition={{
                        duration: 0.65,
                        repeat: Infinity,
                        delay: bar * 0.12,
                      }}
                      className="w-[3px] rounded-full bg-white"
                    />
                  ))}
                </span>
              </span>
            ) : (
              <span>Appuie pour parler</span>
            )}
          </button>

          {(!speechSupported || speechError) && (
            <div className="duo-card w-full space-y-2 border-[#FFC800] bg-[#FFF8DC] p-3 text-center">
              <p className="text-xs font-bold text-[#7A5200]">
                {speechError ?? 'La dictée vocale n’est pas supportée par ce navigateur.'}
              </p>
              <button
                type="button"
                data-testid="fallback-tiles-button"
                onClick={() => setFallbackMode(true)}
                className="min-h-[40px] w-full rounded-xl border-b-[3px] border-[#46A302] bg-[#58CC02] px-3 text-xs font-black uppercase text-white active:translate-y-[2px]"
              >
                Répondre avec les tuiles
              </button>
            </div>
          )}

          {speechSupported && !speechError && (
            <button
              type="button"
              onClick={() => setFallbackMode(true)}
              className="text-[11px] font-bold text-[#1899D6] underline underline-offset-2"
            >
              Ou répondre avec les tuiles
            </button>
          )}
        </div>
      )}
    </DuolingoQuestionStage>
  );
};
