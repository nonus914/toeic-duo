import { haptics } from './haptics';

export type SfxEvent = 'correct' | 'combo' | 'wrong' | 'celebrate' | 'tap';

class SfxEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private focusMuted = false;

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
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  play(event: SfxEvent): void {
    if (event === 'tap') haptics.tap();
    else if (event === 'correct') haptics.success();
    else if (event === 'wrong') haptics.error();
    else if (event === 'celebrate') haptics.celebrate();
    if (!this.enabled || this.focusMuted) return;
    if (typeof window === 'undefined') return;

    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime;

    switch (event) {
      case 'correct':
        this.tone(ctx, 523.25, now, 0.1, 'sine', 0.14); // C5
        this.tone(ctx, 659.25, now + 0.08, 0.16, 'sine', 0.16); // E5
        break;
      case 'combo':
        this.tone(ctx, 523.25, now, 0.09, 'triangle', 0.14); // C5
        this.tone(ctx, 659.25, now + 0.07, 0.09, 'triangle', 0.15); // E5
        this.tone(ctx, 783.99, now + 0.14, 0.18, 'triangle', 0.16); // G5
        break;
      case 'wrong':
        this.tone(ctx, 260, now, 0.14, 'sawtooth', 0.08);
        this.tone(ctx, 200, now + 0.1, 0.18, 'sawtooth', 0.07);
        break;
      case 'celebrate':
        this.tone(ctx, 523.25, now, 0.1, 'triangle', 0.14); // C5
        this.tone(ctx, 659.25, now + 0.09, 0.1, 'triangle', 0.14); // E5
        this.tone(ctx, 783.99, now + 0.18, 0.1, 'triangle', 0.15); // G5
        this.tone(ctx, 1046.5, now + 0.27, 0.28, 'triangle', 0.17); // C6
        break;
      case 'tap':
        this.tone(ctx, 587.33, now, 0.055, 'sine', 0.08); // D5 soft click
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

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    } catch {
      // Ignore audio errors on restricted platforms
    }
  }
}

export const sfx = new SfxEngine();
