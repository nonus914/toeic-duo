import React, { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  AlertCircle,
} from 'lucide-react';
import type { ToeicAudioSpec } from '../../types/toeic';
import { resolveAudioUrl, type AudioPlaybackState } from '../../engine/audioEngine';

const WAVE_BAR_HEIGHTS = [
  28, 52, 74, 42, 88, 62, 34, 92, 56, 70, 38, 84, 60, 48, 96, 66, 36, 78, 50, 30,
] as const;

const SPEED_OPTIONS = [0.85, 1, 1.15] as const;

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export interface AudioWaveformPlayerProps {
  /** Unique key representing the current question or group (resets playback when changed). */
  resetKey: string;
  audio?: ToeicAudioSpec;
  /** Strict exam mode: single-listen lock (no pause, no seek, no replay, no speed change). */
  examMode?: boolean;
  /** Idle label for the main play button. */
  playLabel?: string;
  /** Short hint shown beneath the waveform. */
  hint?: string;
  /** When true, attempts to start playback immediately once mounted/toggled. */
  autoStart?: boolean;
  /** Called whenever playback state changes. */
  onStateChange?: (state: AudioPlaybackState) => void;
  /** Called when audio ends naturally. */
  onEnded?: () => void;
  /** Compact layout (for Part 1 / Part 3-4 cards) vs centered hero layout (Part 2). */
  variant?: 'compact' | 'hero';
}

export const AudioWaveformPlayer: React.FC<AudioWaveformPlayerProps> = ({
  resetKey,
  audio,
  examMode = false,
  playLabel = 'Lancer l’audio',
  hint,
  autoStart = false,
  onStateChange,
  onEnded,
  variant = 'compact',
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scrubRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const ambientCtxRef = useRef<AudioContext | null>(null);
  const ambientSrcRef = useRef<AudioBufferSourceNode | null>(null);

  const [state, setState] = useState<AudioPlaybackState>('idle');
  const [currentSec, setCurrentSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [realConditions, setRealConditions] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hasConsumedExam, setHasConsumedExam] = useState(false);

  const stopAmbientNoise = () => {
    try {
      ambientSrcRef.current?.stop();
      ambientSrcRef.current = null;
      if (ambientCtxRef.current && ambientCtxRef.current.state !== 'closed') {
        void ambientCtxRef.current.close();
      }
      ambientCtxRef.current = null;
    } catch {
      // ignore cleanup errors
    }
  };

  const startAmbientNoise = () => {
    if (examMode || typeof window === 'undefined') return;
    stopAmbientNoise();
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const gain = ctx.createGain();
      gain.gain.value = 0.014;
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
      ambientCtxRef.current = ctx;
      ambientSrcRef.current = noise;
    } catch {
      // ignore Web Audio failure
    }
  };

  useEffect(() => {
    return () => stopAmbientNoise();
  }, []);

  const src = resolveAudioUrl(audio);
  const progress =
    durationSec > 0
      ? Math.max(0, Math.min(1, currentSec / durationSec))
      : state === 'ended'
        ? 1
        : 0;

  const updateState = (next: AudioPlaybackState) => {
    setState(next);
    onStateChange?.(next);
  };

  useEffect(() => {
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
      el.playbackRate = examMode ? 1 : playbackRate;
    }
    setCurrentSec(0);
    setDurationSec(0);
    setErrorMsg(null);
    setHasConsumedExam(false);
    draggingRef.current = false;
    setIsDragging(false);
    updateState('idle');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey, src, examMode]);

  const startPlayback = async (restart = false) => {
    const el = audioRef.current;
    if (!src || !el) {
      setErrorMsg('Piste audio MP3 indisponible pour cet exercice.');
      updateState('error');
      return;
    }
    if (examMode && hasConsumedExam && state === 'ended') {
      return;
    }
    setErrorMsg(null);
    if (restart || state === 'ended') {
      el.currentTime = 0;
      setCurrentSec(0);
    }
    el.playbackRate = examMode ? 1 : playbackRate;
    if (examMode) {
      setHasConsumedExam(true);
    }
    try {
      updateState('loading');
      await el.play();
      updateState('playing');
    } catch {
      setErrorMsg('Lecture audio bloquée. Appuyez sur « Relancer le flux ».');
      updateState('error');
    }
  };

  useEffect(() => {
    if (autoStart && src && state === 'idle' && !hasConsumedExam) {
      void startPlayback(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart, resetKey, src]);

  const seekToRatio = (ratio: number) => {
    if (examMode) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    const el = audioRef.current;
    const dur = el && Number.isFinite(el.duration) && el.duration > 0 ? el.duration : durationSec;
    if (dur <= 0) return;
    const target = clamped * dur;
    setCurrentSec(target);
    if (el) {
      el.currentTime = target;
    }
    if (state === 'ended' && clamped < 0.99) {
      updateState('paused');
    }
  };

  const seekBy = (deltaSec: number) => {
    if (examMode) return;
    const el = audioRef.current;
    const dur = el && Number.isFinite(el.duration) && el.duration > 0 ? el.duration : durationSec;
    if (dur <= 0) return;
    const next = Math.max(0, Math.min(dur, (el?.currentTime ?? currentSec) + deltaSec));
    setCurrentSec(next);
    if (el) {
      el.currentTime = next;
    }
    if (state === 'ended' && next < dur - 0.1) {
      updateState('paused');
    }
  };

  const ratioFromPointer = (clientX: number): number => {
    const el = scrubRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (examMode || !src) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    draggingRef.current = true;
    setIsDragging(true);
    seekToRatio(ratioFromPointer(e.clientX));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (examMode || !draggingRef.current) return;
    seekToRatio(ratioFromPointer(e.clientX));
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setIsDragging(false);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const handleSliderKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (examMode) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      seekBy(-5);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      seekBy(5);
    } else if (e.key === 'Home') {
      e.preventDefault();
      seekToRatio(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      seekToRatio(1);
    }
  };

  const cycleSpeed = () => {
    if (examMode) return;
    const idx = SPEED_OPTIONS.indexOf(playbackRate as (typeof SPEED_OPTIONS)[number]);
    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setPlaybackRate(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = next;
    }
  };

  const handlePrimaryClick = () => {
    const el = audioRef.current;
    if (!el) return;

    if (examMode && (state === 'playing' || (hasConsumedExam && state === 'ended'))) {
      return;
    }

    if (state === 'playing' && !examMode) {
      el.pause();
      updateState('paused');
      return;
    }

    if (state === 'paused' && !examMode) {
      void startPlayback(false);
      return;
    }

    void startPlayback(state === 'ended');
  };

  const handleReplay = () => {
    if (examMode) return;
    void startPlayback(true);
  };

  const handleRetry = () => {
    setErrorMsg(null);
    setHasConsumedExam(false);
    void startPlayback(true);
  };

  const isLockedDone = examMode && hasConsumedExam && state === 'ended';
  const isPlaying = state === 'playing';
  const activeBars = Math.round(progress * WAVE_BAR_HEIGHTS.length);

  const buttonContent = isPlaying ? (
    examMode ? (
      <>
        <Volume2 className="w-4 h-4 animate-pulse" />
        Lecture…
      </>
    ) : (
      <>
        <Pause className="w-4 h-4 fill-white" />
        Pause
      </>
    )
  ) : state === 'paused' ? (
    <>
      <Play className="w-4 h-4 fill-white" />
      Reprendre
    </>
  ) : isLockedDone ? (
    <>
      <Volume2 className="w-4 h-4" />
      Écoute terminée
    </>
  ) : state === 'ended' && !examMode ? (
    <>
      <RotateCcw className="w-4 h-4" />
      Réécouter
    </>
  ) : (
    <>
      <Play className="w-4 h-4 fill-white" />
      {playLabel}
    </>
  );

  const waveform = (
    <div
      ref={scrubRef}
      role={examMode ? 'progressbar' : 'slider'}
      tabIndex={examMode ? -1 : 0}
      aria-label={examMode ? 'Progression audio (verrouillée)' : 'Déplacer la lecture audio'}
      aria-valuemin={0}
      aria-valuemax={Math.max(1, Math.round(durationSec || 100))}
      aria-valuenow={Math.round(durationSec > 0 ? currentSec : progress * 100)}
      aria-valuetext={`${formatTime(currentSec)} sur ${formatTime(durationSec)}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onKeyDown={handleSliderKeyDown}
      className={`relative flex items-center gap-[3px] h-12 flex-1 min-w-0 px-1.5 select-none ${
        examMode ? 'cursor-default' : 'cursor-pointer touch-none'
      }`}
    >
      {WAVE_BAR_HEIGHTS.map((heightPct, i) => {
        const isPast = i < activeBars;
        const barColor = isPast
          ? 'bg-[#1CB0F6]'
          : isPlaying
            ? 'bg-[#1CB0F6]/25 dark:bg-[#1CB0F6]/20'
            : 'bg-slate-300 dark:bg-slate-600';
        const animDelay = `${(i % 7) * 90}ms`;
        return (
          <span
            key={i}
            className={`flex-1 rounded-full transition-all duration-100 pointer-events-none ${barColor} ${
              isPlaying && !isDragging ? 'animate-pulse' : ''
            }`}
            style={{
              height: `${isPlaying ? Math.max(24, heightPct) : Math.max(20, Math.round(heightPct * 0.72))}%`,
              animationDelay: animDelay,
            }}
          />
        );
      })}

      {/* Tactile draggable thumb (free mode only) */}
      {!examMode && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full bg-[#1CB0F6] ring-2 ring-white shadow-md transition-transform ${
            isDragging ? 'w-5 h-5 scale-110' : 'w-4 h-4'
          }`}
          style={{ left: `${Math.max(2, Math.min(98, progress * 100))}%` }}
        />
      )}
    </div>
  );

  return (
    <div
      className={
        variant === 'hero'
          ? 'space-y-3 w-full'
          : 'rounded-2xl border-2 border-[#E5E5E5] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/70 p-3 space-y-2.5'
      }
    >
      <audio
        ref={audioRef}
        src={src ?? undefined}
        preload="none"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDurationSec(d);
        }}
        onDurationChange={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDurationSec(d);
        }}
        onTimeUpdate={(e) => {
          if (!draggingRef.current) {
            setCurrentSec(e.currentTarget.currentTime);
          }
        }}
        onPlaying={() => {
          updateState('playing');
          if (!examMode && realConditions) startAmbientNoise();
        }}
        onPause={(e) => {
          stopAmbientNoise();
          if (!e.currentTarget.ended && state !== 'idle' && state !== 'error') {
            updateState('paused');
          }
        }}
        onEnded={() => {
          stopAmbientNoise();
          setCurrentSec(durationSec);
          updateState('ended');
          onEnded?.();
        }}
        onError={() => {
          setErrorMsg('Piste audio introuvable ou bloquée. Appuyez sur « Relancer le flux ».');
          updateState('error');
        }}
      />

      {/* Scrubbable waveform + timestamp */}
      <div className="flex items-center gap-2 rounded-2xl bg-white dark:bg-slate-900 border-2 border-[#E5E5E5] dark:border-slate-700 px-2.5 py-1">
        {waveform}
        <span className="text-[11px] font-mono font-black text-[#3C3C3C] dark:text-slate-200 shrink-0 tabular-nums">
          {formatTime(currentSec)} / {formatTime(durationSec)}
        </span>
      </div>

      {/* Controls: full tactile deck in free mode, strict single button in Exam Mode */}
      {examMode ? (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={handlePrimaryClick}
            disabled={!src || isLockedDone || isPlaying}
            className={`min-h-[46px] px-5 rounded-2xl font-black text-xs sm:text-sm inline-flex items-center gap-2 transition-transform active:translate-y-0.5 ${
              !src || isLockedDone
                ? 'bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400 cursor-not-allowed'
                : 'bg-[#1CB0F6] border-b-4 border-[#1899D6] text-white'
            }`}
          >
            {buttonContent}
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrimaryClick}
              disabled={!src}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#1CB0F6] border-b-[4px] border-[#1899D6] text-white text-xs font-black inline-flex items-center gap-1.5 transition-transform active:translate-y-[2px] active:border-b-2 disabled:opacity-50"
            >
              {buttonContent}
            </button>

            <button
              type="button"
              onClick={() => seekBy(-5)}
              disabled={!src}
              aria-label="Reculer de 5 secondes"
              className="min-h-[44px] min-w-[44px] px-2 rounded-xl bg-white border-2 border-b-[4px] border-[#E5E5E5] text-[#3C3C3C] text-[11px] font-black inline-flex items-center justify-center gap-0.5 active:translate-y-[2px] active:border-b-2 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-100"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              5s
            </button>

            <button
              type="button"
              onClick={() => seekBy(5)}
              disabled={!src}
              aria-label="Avancer de 5 secondes"
              className="min-h-[44px] min-w-[44px] px-2 rounded-xl bg-white border-2 border-b-[4px] border-[#E5E5E5] text-[#3C3C3C] text-[11px] font-black inline-flex items-center justify-center gap-0.5 active:translate-y-[2px] active:border-b-2 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-100"
            >
              5s
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleReplay}
              disabled={!src}
              aria-label="Rejouer depuis le début"
              className="min-h-[44px] px-2.5 rounded-xl bg-white border-2 border-b-[4px] border-[#E5E5E5] text-[#777777] text-[11px] font-black inline-flex items-center gap-1 active:translate-y-[2px] active:border-b-2 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Début
            </button>

            <button
              type="button"
              onClick={cycleSpeed}
              disabled={!src}
              aria-label={`Vitesse de lecture ${playbackRate}x`}
              className="min-h-[44px] min-w-[48px] px-2 rounded-xl bg-[#DDF4FF] border-2 border-b-[4px] border-[#84D8FF] text-[#1899D6] font-mono text-xs font-black active:translate-y-[2px] active:border-b-2"
            >
              {playbackRate}x
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !realConditions;
              setRealConditions(next);
              const targetRate = next ? 1.08 : 1;
              setPlaybackRate(targetRate);
              if (audioRef.current) audioRef.current.playbackRate = targetRate;
              if (next && state === 'playing') startAmbientNoise();
              else stopAmbientNoise();
            }}
            className={`w-full min-h-[38px] rounded-xl border-2 text-[11px] font-black transition-colors ${
              realConditions
                ? 'border-[#FF9600] bg-[#FFF3D6] text-[#C76C00]'
                : 'border-[#E5E5E5] bg-white text-[#777777]'
            }`}
          >
            {realConditions ? 'Conditions réelles : ON (1.08x + ambiance)' : 'Conditions réelles (1.08x + ambiance)'}
          </button>
        </div>
      )}

      <div
        className={`flex items-center gap-2 text-[11px] text-[#777777] dark:text-slate-400 ${
          variant === 'hero' ? 'flex-col justify-center text-center' : 'justify-between'
        }`}
      >
        {hint && <span>{hint}</span>}
        <button
          type="button"
          onClick={handleRetry}
          className="underline hover:text-[#1CB0F6] font-semibold shrink-0"
        >
          Audio bloqué ? Relancer le flux
        </button>
      </div>

      {errorMsg && (
        <div
          className={`flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-semibold ${
            variant === 'hero' ? 'justify-center' : ''
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
};
