import type { ToeicAudioSpec } from '../types/toeic';

export type AudioPlaybackState = 'idle' | 'loading' | 'playing' | 'paused' | 'ended' | 'error';

export interface PlayOptions {
  /** Strict exam mode: disables pause, seek, and replay once started. */
  lockedSingleListen?: boolean;
  /** Playback rate (only applied in unlocked mode). Defaults to 1.0. */
  rate?: number;
  /** Called when playback state changes. */
  onStateChange?: (state: AudioPlaybackState, error?: string) => void;
  /** Called with normalized progress (0..1) while playing. */
  onProgress?: (progress: number) => void;
  /** Called with current/duration time in seconds. */
  onTimeUpdate?: (currentSec: number, durationSec: number) => void;
  /** Called when audio ends naturally. */
  onEnded?: () => void;
  /** Called when playback fails or is blocked (e.g. iOS autoplay restriction). */
  onError?: (message: string) => void;
}

/**
 * Resolve the primary MP3 URL from a ToeicAudioSpec (`audioUrl` preferred over `mp3Url`).
 */
export function resolveAudioUrl(spec?: ToeicAudioSpec | null): string | null {
  if (!spec) return null;
  const candidate = spec.audioUrl ?? spec.mp3Url;
  return candidate && candidate.trim().length > 0 ? candidate.trim() : null;
}

/**
 * HTML5 `<audio>` engine for TOEIC Listening:
 * - Unlocks Web AudioContext on an explicit user gesture (critical for iOS Safari / PWA).
 * - Streams real neural MP3 files via HTMLAudioElement (`preload = 'none'`).
 * - Zero Web Speech API fallback (natural human-quality MP3 only).
 * - Enforces strict single-listen locking in Exam Focus mode.
 */
export class HybridAudioEngine {
  private audioContext: AudioContext | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private state: AudioPlaybackState = 'idle';
  private lockedSingleListen = false;
  private hasPlayedLocked = false;
  private currentSpec: ToeicAudioSpec | null = null;
  private currentOptions: PlayOptions = {};
  private playSessionId = 0;

  /** Unlock Web AudioContext on an explicit user gesture (tap/click). */
  unlock(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      if (!this.audioContext) {
        this.audioContext = new AudioCtx();
      }
      if (this.audioContext.state === 'suspended') {
        void this.audioContext.resume();
      }
      const buffer = this.audioContext.createBuffer(1, 1, 22050);
      const source = this.audioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(this.audioContext.destination);
      source.start(0);
      return true;
    } catch {
      return false;
    }
  }

  getState(): AudioPlaybackState {
    return this.state;
  }

  getSource(): 'none' | 'mp3' {
    return this.audioEl ? 'mp3' : 'none';
  }

  isLocked(): boolean {
    return this.lockedSingleListen;
  }

  hasConsumedSingleListen(): boolean {
    return this.lockedSingleListen && this.hasPlayedLocked;
  }

  private setState(next: AudioPlaybackState, error?: string): void {
    this.state = next;
    this.currentOptions.onStateChange?.(next, error);
  }

  /** Stop all active playback immediately and reset internal handles. */
  stop(): void {
    this.playSessionId += 1;

    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.removeAttribute('src');
      this.audioEl.load();
      this.audioEl = null;
    }

    this.setState('idle');
  }

  /** Reset single-listen lock when moving to a brand-new question/group. */
  resetLock(): void {
    this.stop();
    this.lockedSingleListen = false;
    this.hasPlayedLocked = false;
    this.currentSpec = null;
    this.currentOptions = {};
  }

  /** Pause playback (no-op in strict single-listen exam mode). */
  pause(): void {
    if (this.lockedSingleListen) return;
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
      this.setState('paused');
    }
  }

  /** Resume paused playback (no-op in strict single-listen exam mode). */
  resume(): void {
    if (this.lockedSingleListen) return;
    if (this.audioEl && this.audioEl.paused) {
      void this.audioEl
        .play()
        .then(() => this.setState('playing'))
        .catch(() => {
          const msg = 'Lecture audio bloquée. Appuyez sur relancer le flux.';
          this.setState('error', msg);
          this.currentOptions.onError?.(msg);
        });
    }
  }

  /**
   * Play a ToeicAudioSpec using HTML5 `<audio>` (`preload="none"`).
   */
  async play(spec: ToeicAudioSpec, options: PlayOptions = {}): Promise<void> {
    const locked = Boolean(options.lockedSingleListen);
    if (locked && this.hasPlayedLocked && this.currentSpec === spec && this.state === 'ended') {
      return;
    }

    this.unlock();
    this.stop();

    const sessionId = ++this.playSessionId;
    this.currentSpec = spec;
    this.currentOptions = options;
    this.lockedSingleListen = locked;
    if (locked) {
      this.hasPlayedLocked = true;
    }

    const url = resolveAudioUrl(spec);
    if (!url) {
      const msg = 'Piste audio MP3 indisponible pour cet exercice.';
      this.setState('error', msg);
      options.onError?.(msg);
      return;
    }

    if (typeof Audio === 'undefined') {
      const msg = 'Lecteur audio HTML5 indisponible sur ce navigateur.';
      this.setState('error', msg);
      options.onError?.(msg);
      return;
    }

    this.setState('loading');

    const audio = new Audio();
    audio.preload = 'none';
    audio.src = url;
    audio.playbackRate = locked ? 1 : (options.rate ?? 1);
    this.audioEl = audio;

    audio.addEventListener('playing', () => {
      if (sessionId !== this.playSessionId) return;
      this.setState('playing');
    });

    audio.addEventListener('loadedmetadata', () => {
      if (sessionId !== this.playSessionId) return;
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        options.onTimeUpdate?.(audio.currentTime, audio.duration);
      }
    });

    audio.addEventListener('timeupdate', () => {
      if (sessionId !== this.playSessionId) return;
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      options.onTimeUpdate?.(audio.currentTime, duration);
      if (duration > 0) {
        options.onProgress?.(Math.min(1, audio.currentTime / duration));
      }
    });

    audio.addEventListener('ended', () => {
      if (sessionId !== this.playSessionId) return;
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      options.onTimeUpdate?.(duration, duration);
      options.onProgress?.(1);
      this.setState('ended');
      options.onEnded?.();
    });

    audio.addEventListener('error', () => {
      if (sessionId !== this.playSessionId) return;
      this.audioEl = null;
      const msg = 'Lecture audio bloquée ou fichier indisponible. Appuyez sur relancer le flux.';
      this.setState('error', msg);
      options.onError?.(msg);
    });

    try {
      await audio.play();
    } catch {
      if (sessionId !== this.playSessionId) return;
      this.audioEl = null;
      const msg = 'Lecture audio bloquée par le navigateur. Appuyez sur relancer le flux.';
      this.setState('error', msg);
      options.onError?.(msg);
    }
  }

  /**
   * Rescue helper for iOS PWA ("Audio bloqué ? Relancer le flux").
   * Re-unlocks AudioContext and retries current spec.
   */
  async retryPlayback(): Promise<void> {
    if (!this.currentSpec) return;
    const spec = this.currentSpec;
    const options = this.currentOptions;
    this.hasPlayedLocked = false;
    await this.play(spec, options);
  }
}

export const sharedAudioEngine = new HybridAudioEngine();
