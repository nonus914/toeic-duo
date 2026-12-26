import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, SkipForward, X } from 'lucide-react';
import type { TslVocabItem } from '../../services/vocabLoader';
import { AppIcon } from '../ui/AppIcon';

export interface HandsFreePodcastModalProps {
  open: boolean;
  items: TslVocabItem[];
  onClose: () => void;
}

type PodcastPhase = 'en' | 'silence' | 'fr' | 'example';

export const HandsFreePodcastModal: React.FC<HandsFreePodcastModalProps> = ({
  open,
  items,
  onClose,
}) => {
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [phase, setPhase] = useState<PodcastPhase>('en');
  const timerRef = useRef<number | null>(null);

  const current = items.length > 0 ? items[idx % items.length] : undefined;

  const stopSpeech = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  useEffect(() => {
    if (!open) {
      stopSpeech();
      return;
    }
    setIdx(0);
    setPhase('en');
    setPlaying(true);
    return () => stopSpeech();
  }, [open]);

  useEffect(() => {
    if (!open || !playing || !current) return;
    stopSpeech();

    const speak = (text: string, lang: string, onDone: () => void) => {
      if (typeof window === 'undefined') return;
      const synth = window.speechSynthesis;
      if (!synth) {
        timerRef.current = window.setTimeout(onDone, 1800);
        return;
      }
      try {
        const utt = new SpeechSynthesisUtterance(text);
        utt.lang = lang;
        utt.rate = 0.94;
        utt.onend = onDone;
        utt.onerror = onDone;
        synth.speak(utt);
      } catch {
        timerRef.current = window.setTimeout(onDone, 1800);
      }
    };

    if (phase === 'en') {
      speak(current.word, 'en-US', () => setPhase('silence'));
    } else if (phase === 'silence') {
      timerRef.current = window.setTimeout(() => setPhase('fr'), 2500);
    } else if (phase === 'fr') {
      speak(current.translationFr, 'fr-FR', () => setPhase('example'));
    } else if (phase === 'example') {
      speak(current.exampleEn, 'en-US', () => {
        timerRef.current = window.setTimeout(() => {
          setIdx((i) => (i + 1) % items.length);
          setPhase('en');
        }, 900);
      });
    }

    return () => stopSpeech();
  }, [open, playing, phase, current, items.length]);

  if (!open || !current) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#131F24] text-white pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] px-5">
      <div className="mx-auto flex w-full max-w-[430px] items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#84D8FF]">
          <AppIcon name="headphones" size={20} />
          Mode Trajet · Mains libres
        </div>
        <button
          type="button"
          onClick={() => {
            stopSpeech();
            onClose();
          }}
          aria-label="Fermer le mode trajet"
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mx-auto flex w-full max-w-[430px] flex-1 flex-col items-center justify-center text-center space-y-5">
        <span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs font-black text-[#FFC800]">
          {(idx % items.length) + 1} / {items.length} · TSL #{current.frequencyRank}
        </span>

        <div className="space-y-2">
          <div className="text-4xl font-black tracking-tight break-words">{current.word}</div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#84D8FF]">
            {phase === 'en' && 'Mot anglais…'}
            {phase === 'silence' && 'À toi de deviner (2,5 s)…'}
            {phase === 'fr' && 'Traduction française'}
            {phase === 'example' && 'Exemple en contexte'}
          </div>
        </div>

        {(phase === 'fr' || phase === 'example') && (
          <div className="w-full rounded-2xl bg-white/10 p-4 space-y-2">
            <div className="text-xl font-black text-[#58CC02]">{current.translationFr}</div>
            {phase === 'example' && (
              <p className="text-sm font-bold text-slate-200 leading-relaxed">
                « {current.exampleEn} »
              </p>
            )}
          </div>
        )}
      </div>

      <div className="mx-auto flex w-full max-w-[430px] items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? 'Pause' : 'Lecture'}
          className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1CB0F6] border-b-[5px] border-[#1899D6] text-white active:translate-y-1"
        >
          {playing ? <Pause className="h-7 w-7 fill-white" /> : <Play className="h-7 w-7 fill-white ml-0.5" />}
        </button>
        <button
          type="button"
          onClick={() => {
            stopSpeech();
            setIdx((i) => (i + 1) % items.length);
            setPhase('en');
          }}
          aria-label="Mot suivant"
          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-white"
        >
          <SkipForward className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};
