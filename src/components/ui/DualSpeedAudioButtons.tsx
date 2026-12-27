import React, { useEffect, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { sfx } from '../../engine/sfx';

export interface DualSpeedAudioButtonsProps {
  text: string;
  audioUrl?: string;
  accent?: 'US' | 'UK' | 'CA' | 'AU';
  normalLabel?: string;
  slowLabel?: string;
  compact?: boolean;
  onSpeakingChange?: (speaking: boolean) => void;
}

const ACCENT_LANG: Record<'US' | 'UK' | 'CA' | 'AU', string> = {
  US: 'en-US',
  UK: 'en-GB',
  CA: 'en-CA',
  AU: 'en-AU',
};

/** Clean geometric flat turtle SVG icon for 0.75x slow playback. */
const TurtleIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <path d="M5 17c0-4.4 3.6-8 8.2-8 4.4 0 7.8 3.2 7.8 8H5z" fill="#1899D6" />
    <path d="M8.5 14.5h9M13 9v8" stroke="#DDF4FF" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="22.8" cy="14.5" r="2.6" fill="#1CB0F6" />
    <circle cx="23.6" cy="13.8" r="0.6" fill="#FFFFFF" />
    <rect x="6.5" y="17" width="3.2" height="3.6" rx="1.4" fill="#1CB0F6" />
    <rect x="16" y="17" width="3.2" height="3.6" rx="1.4" fill="#1CB0F6" />
    <path d="M3 16.5l2.2-.4" stroke="#1CB0F6" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const DualSpeedAudioButtons: React.FC<DualSpeedAudioButtonsProps> = ({
  text,
  audioUrl,
  accent = 'US',
  normalLabel = 'Écouter',
  slowLabel = '0.75x',
  compact = false,
  onSpeakingChange,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeSpeed, setActiveSpeed] = useState<'normal' | 'slow' | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      onSpeakingChange?.(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopAll = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const speakFallback = (speed: 'normal' | 'slow') => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setActiveSpeed(null);
      onSpeakingChange?.(false);
      return;
    }
    try {
      const utt = new SpeechSynthesisUtterance(text);
      utt.lang = ACCENT_LANG[accent];
      utt.rate = speed === 'slow' ? 0.68 : 0.96;
      utt.onend = () => {
        setActiveSpeed(null);
        onSpeakingChange?.(false);
      };
      utt.onerror = () => {
        setActiveSpeed(null);
        onSpeakingChange?.(false);
      };
      setActiveSpeed(speed);
      onSpeakingChange?.(true);
      window.speechSynthesis.speak(utt);
    } catch {
      setActiveSpeed(null);
      onSpeakingChange?.(false);
    }
  };

  const playAt = (speed: 'normal' | 'slow') => {
    sfx.play('tap');
    stopAll();
    const rate = speed === 'slow' ? 0.75 : 1;

    if (audioUrl && audioRef.current) {
      const el = audioRef.current;
      el.src = audioUrl;
      el.currentTime = 0;
      el.playbackRate = rate;
      setActiveSpeed(speed);
      onSpeakingChange?.(true);
      el.play().catch(() => speakFallback(speed));
      return;
    }
    speakFallback(speed);
  };

  return (
    <div className={`flex items-center gap-2 ${compact ? '' : 'flex-wrap'}`}>
      <audio
        ref={audioRef}
        preload="none"
        className="hidden"
        onEnded={() => {
          setActiveSpeed(null);
          onSpeakingChange?.(false);
        }}
        onPause={() => {
          setActiveSpeed(null);
          onSpeakingChange?.(false);
        }}
        onError={() => {
          if (activeSpeed) speakFallback(activeSpeed);
        }}
      />

      <button
        type="button"
        onClick={() => playAt('normal')}
        aria-label="Écouter à vitesse normale"
        className={`inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1CB0F6] border-b-[4px] border-[#1899D6] font-black text-white transition-transform active:translate-y-[2px] active:border-b-2 ${
          compact ? 'min-h-[44px] px-3.5 text-xs' : 'min-h-[48px] px-5 text-sm'
        } ${activeSpeed === 'normal' ? 'ring-2 ring-[#84D8FF] scale-[1.02]' : ''}`}
      >
        <Volume2 className={compact ? 'h-4 w-4' : 'h-5 w-5'} />
        <span>{normalLabel}</span>
      </button>

      <button
        type="button"
        onClick={() => playAt('slow')}
        aria-label="Écouter au ralenti (0.75x)"
        className={`inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#DDF4FF] border-2 border-[#84D8FF] border-b-[4px] border-b-[#1CB0F6] font-black text-[#1899D6] transition-transform active:translate-y-[2px] active:border-b-2 ${
          compact ? 'min-h-[44px] px-3 text-xs' : 'min-h-[48px] px-4 text-sm'
        } ${activeSpeed === 'slow' ? 'ring-2 ring-[#1CB0F6] scale-[1.02]' : ''}`}
      >
        <TurtleIcon className={compact ? 'h-5 w-5' : 'h-6 w-6'} />
        <span>{slowLabel}</span>
      </button>
    </div>
  );
};
