import { haptics } from './haptics';

export type SfxEvent =
  | 'correct'
  | 'combo'
  | 'wrong'
  | 'celebrate'
  | 'tap'
  | 'tileTap'
  | 'heartBreak'
  | 'chestOpen'
  | 'questComplete';

/**
 * Computes the pitch multiplier for consecutive correct answers.
 * Transposes up by +1 semitone per streak step, capped at +7 semitones.
 */
export function getComboPitchFactor(combo = 1): number {
  const semitones = Math.max(0, Math.min(7, Math.floor(combo) - 1));
  return Math.pow(2, semitones / 12);
}

class SfxEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private focusMuted = false;
  private autoUnlockInstalled = false;

  constructor() {
    this.installAutoUnlock();
  }

  /**
   * Automatically unlocks Web Audio on the first user gesture (required by iOS Safari PWA).
   */
  installAutoUnlock(): void {
    if (this.autoUnlockInstalled || typeof window === 'undefined') return;
    this.autoUnlockInstalled = true;

    const handleGesture = () => {
      this.unlock();
      if (this.ctx && this.ctx.state === 'running') {
        window.removeEventListener('pointerdown', handleGesture);
        window.removeEventListener('touchstart', handleGesture);
      }
    };

    window.addEventListener('pointerdown', handleGesture, { passive: true });
    window.addEventListener('touchstart', handleGesture, { passive: true });
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  setFocusMuted(muted: boolean): void {
    this.focusMuted = muted;
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  /** Warm ascending 2-note chime transposed up +1 semitone per combo (capped at +7). */
  playCorrect(combo = 1): void {
    haptics.success();
    if (!this.enabled || this.focusMuted) return;
    if (typeof window === 'undefined') return;

    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime;
    const factor = getComboPitchFactor(combo);
    const shimmerVol = combo >= 3 ? 0.065 : 0.04;

    this.tone(ctx, 523.25 * factor, now, 0.12, 'sine', 0.14);
    this.tone(ctx, 659.25 * factor, now + 0.085, 0.22, 'sine', 0.16);
    this.tone(ctx, 783.99 * factor, now + 0.085, 0.19, 'triangle', shimmerVol);
  }

  /** Soft, non-aggressive double low knock. */
  playWrong(): void {
    this.play('wrong');
  }

  /** Joyful 5-note arpeggiated fanfare for lesson / level completion. */
  playLevelComplete(): void {
    this.play('celebrate');
  }

  /** Short bright sparkle arpeggio when opening a treasure chest. */
  playChestOpen(): void {
    this.play('chestOpen');
  }

  /** Warm major chord chime when validating a daily quest. */
  playQuestComplete(): void {
    this.play('questComplete');
  }

  /** Soft, ultra-short 35ms tactile pop when tapping a word tile or option. */
  playTileTap(): void {
    this.play('tileTap');
  }

  /** Brief, distinct heartbreak sound when losing a heart. */
  playHeartBreak(): void {
    this.play('heartBreak');
  }

  play(event: SfxEvent): void {
    if (event === 'tap' || event === 'tileTap') haptics.tap();
    else if (event === 'correct' || event === 'combo' || event === 'questComplete') haptics.success();
    else if (event === 'wrong' || event === 'heartBreak') haptics.error();
    else if (event === 'celebrate' || event === 'chestOpen') haptics.celebrate();
    if (!this.enabled || this.focusMuted) return;
    if (typeof window === 'undefined') return;

    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime;

    switch (event) {
      case 'tileTap':
        // Soft 35ms ascending tactile pop (520 -> 760 Hz)
        this.sweepTone(ctx, 520, 760, now, 0.035, 'sine', 0.08);
        break;
      case 'heartBreak':
        // Brief descending muted 3-step heartbreak drop (~0.24s)
        this.tone(ctx, 392.0, now, 0.08, 'triangle', 0.13);
        this.tone(ctx, 261.63, now + 0.07, 0.09, 'triangle', 0.12);
        this.tone(ctx, 164.81, now + 0.14, 0.12, 'triangle', 0.11);
        break;
      case 'correct':
        // Bright, gentle C5 -> E5 chime with soft G5 overtone
        this.tone(ctx, 523.25, now, 0.12, 'sine', 0.14); // C5
        this.tone(ctx, 659.25, now + 0.085, 0.22, 'sine', 0.16); // E5
        this.tone(ctx, 783.99, now + 0.085, 0.18, 'triangle', 0.04); // soft G5 shimmer
        break;
      case 'combo':
        this.tone(ctx, 523.25, now, 0.09, 'sine', 0.14); // C5
        this.tone(ctx, 659.25, now + 0.075, 0.1, 'sine', 0.15); // E5
        this.tone(ctx, 783.99, now + 0.15, 0.24, 'triangle', 0.16); // G5
        break;
      case 'wrong':
        // Gentle muted double knock (220 Hz -> 175 Hz, triangle wave, never harsh)
        this.tone(ctx, 220, now, 0.13, 'triangle', 0.14);
        this.tone(ctx, 174.61, now + 0.11, 0.19, 'triangle', 0.12);
        break;
      case 'celebrate':
        // Joyful 5-note arpeggiated fanfare: C5 - E5 - G5 - B5 - C6
        this.tone(ctx, 523.25, now, 0.11, 'triangle', 0.14);
        this.tone(ctx, 659.25, now + 0.09, 0.11, 'triangle', 0.14);
        this.tone(ctx, 783.99, now + 0.18, 0.11, 'triangle', 0.15);
        this.tone(ctx, 987.77, now + 0.27, 0.12, 'triangle', 0.15);
        this.tone(ctx, 1046.5, now + 0.36, 0.32, 'sine', 0.18);
        break;
      case 'chestOpen':
        // Crisp treasure-reveal arpeggio: G5 - B5 - D6 - G6
        this.tone(ctx, 783.99, now, 0.09, 'triangle', 0.13);
        this.tone(ctx, 987.77, now + 0.07, 0.1, 'triangle', 0.14);
        this.tone(ctx, 1174.66, now + 0.14, 0.12, 'sine', 0.15);
        this.tone(ctx, 1567.98, now + 0.22, 0.24, 'sine', 0.13);
        break;
      case 'questComplete':
        // Warm D major chord chime with soft D6 shimmer
        this.tone(ctx, 587.33, now, 0.16, 'sine', 0.13); // D5
        this.tone(ctx, 739.99, now + 0.045, 0.18, 'sine', 0.13); // F#5
        this.tone(ctx, 880.0, now + 0.09, 0.24, 'triangle', 0.11); // A5
        this.tone(ctx, 1174.66, now + 0.12, 0.26, 'sine', 0.06); // D6 shimmer
        break;
      case 'tap':
        this.tone(ctx, 587.33, now, 0.05, 'sine', 0.07); // D5 soft click
        break;
    }
  }

  private tone(
    ctx: AudioContext,
    frequency: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    volume: number,
  ): void {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, startTime);

      gain.gain.setValueAtTime(0.0008, startTime);
      gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.025);
    } catch {
      // Ignore audio errors on restricted platforms
    }
  }

  private sweepTone(
    ctx: AudioContext,
    startFreq: number,
    endFreq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    volume: number,
  ): void {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, startTime);
      osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);

      gain.gain.setValueAtTime(0.0008, startTime);
      gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.015);
    } catch {
      // Ignore audio errors on restricted platforms
    }
  }
}

export const sfx = new SfxEngine();
