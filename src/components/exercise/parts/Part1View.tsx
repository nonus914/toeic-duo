import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ZoomIn } from 'lucide-react';
import type { EtsThemeId, ToeicQuestion } from '../../../types/toeic';
import { ToeicVisual } from '../../visuals/ToeicVisual';
import { AudioWaveformPlayer } from '../../ui/AudioWaveformPlayer';
import { MiloMascot } from '../../ui/MiloMascot';
import { AudioScriptToggle } from '../AudioScriptToggle';
import type { AudioPlaybackState } from '../../../engine/audioEngine';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

const THEME_SCENE_MAP: Partial<Record<EtsThemeId, string>> = {
  offices: '/assets/scenes/office.svg',
  'general-business': '/assets/scenes/meeting.svg',
  personnel: '/assets/scenes/meeting.svg',
  travel: '/assets/scenes/airport.svg',
  'dining-out': '/assets/scenes/cafe.svg',
  purchasing: '/assets/scenes/contract.svg',
  'finance-budgeting': '/assets/scenes/contract.svg',
  'technical-areas': '/assets/scenes/computer.svg',
  'corporate-dev': '/assets/scenes/meeting.svg',
  manufacturing: '/assets/scenes/office.svg',
  'housing-property': '/assets/scenes/office.svg',
  health: '/assets/scenes/office.svg',
  entertainment: '/assets/scenes/cafe.svg',
};

export interface Part1ViewProps {
  question: ToeicQuestion;
  selectedIndex: number | null;
  onSelect: (index: number) => void;
  revealed: boolean;
  examMode?: boolean;
  disabled?: boolean;
}

export const Part1View: React.FC<Part1ViewProps> = ({
  question,
  selectedIndex,
  onSelect,
  revealed,
  examMode = false,
  disabled = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [audioState, setAudioState] = useState<AudioPlaybackState>('idle');

  useEffect(() => {
    setImgFailed(false);
    setZoomed(false);
  }, [question.id]);

  const hasUnsplash = Boolean(question.photo?.url && !imgFailed);
  const sceneSrc = THEME_SCENE_MAP[question.theme] ?? '/assets/scenes/office.svg';

  const mediaContent = hasUnsplash ? (
    <img
      src={question.photo!.url}
      alt={question.photo!.alt || 'TOEIC Part 1 photograph'}
      loading="lazy"
      onError={() => setImgFailed(true)}
      className="w-full aspect-[16/10] object-cover block"
    />
  ) : question.visualId ? (
    <ToeicVisual visualId={question.visualId} revealed={revealed} examMode={examMode} />
  ) : (
    <img
      src={sceneSrc}
      alt="Scène professionnelle TOEIC Part 1"
      className="w-full aspect-[16/10] object-cover block bg-[#EAF7FF]"
    />
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-extrabold uppercase tracking-wider text-[#777777] dark:text-slate-400">
          Part 1 · Photos
        </div>
        {!examMode && (
          <span className="rounded-full bg-[#DDF4FF] px-2.5 py-0.5 text-[11px] font-black text-[#1899D6]">
            Clique sur l’image pour zoomer
          </span>
        )}
      </div>

      {/* 3D framed interactive image card */}
      <figure className="duo-card overflow-hidden bg-white dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setZoomed(true)}
          aria-label="Agrandir la scène"
          className="group relative block w-full overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1CB0F6]"
        >
          {mediaContent}
          <span className="absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-xl bg-black/55 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
            <ZoomIn className="h-3.5 w-3.5" />
            Zoom
          </span>
        </button>
        {hasUnsplash && (
          <figcaption className="px-3 py-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            Photo par{' '}
            <a
              href={question.photo!.photographerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-[#1CB0F6]"
            >
              {question.photo!.photographerName}
            </a>{' '}
            sur{' '}
            <a
              href={question.photo!.unsplashUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-[#1CB0F6]"
            >
              Unsplash
            </a>
          </figcaption>
        )}
      </figure>

      {/* Milo listening cue in non-exam mode */}
      {!examMode && (
        <div className="flex items-center gap-3">
          <MiloMascot
            mood={
              revealed
                ? selectedIndex === question.correctIndex
                  ? 'celebrate'
                  : 'oops'
                : audioState === 'playing'
                  ? 'speaking'
                  : selectedIndex !== null
                    ? 'happy'
                    : 'idle'
            }
            size={60}
            interactive
            hintText="Repère l’action exacte (be + -ing) vs un état déjà terminé !"
          />
          <div className="relative flex-1 rounded-2xl border-2 border-[#E5E5E5] bg-white px-3.5 py-2 text-xs font-extrabold text-[#3C3C3C] shadow-[0_3px_0_#E5E5E5] dark:border-[#2B3E47] dark:bg-[#1B2B33] dark:text-slate-100">
            <span
              className="absolute -left-[7px] top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 border-b-2 border-l-2 border-[#E5E5E5] bg-white dark:border-[#2B3E47] dark:bg-[#1B2B33]"
              aria-hidden="true"
            />
            {revealed
              ? selectedIndex === question.correctIndex
                ? 'Bravo ! Ta description correspond exactement à la scène.'
                : 'Regarde bien les détails de l’image et relis la bonne phrase !'
              : audioState === 'playing'
                ? 'Écoute bien chaque détail de la scène…'
                : selectedIndex !== null
                  ? `Tu as choisi ${LETTERS[selectedIndex]} — prêt à vérifier ?`
                  : 'Observe la scène puis lance l’audio pour comparer A, B, C et D.'}
          </div>
        </div>
      )}

      {/* HTML5 Audio Waveform Player */}
      <AudioWaveformPlayer
        resetKey={question.id}
        audio={question.audio}
        examMode={examMode}
        playLabel="Écouter"
        onStateChange={setAudioState}
        hint={
          examMode
            ? 'Écoute unique stricte (aucune pause ni retour arrière).'
            : 'Textes masqués pendant l’écoute — révélés à la correction.'
        }
      />

      {!examMode && (
        <AudioScriptToggle
          visible={revealed}
          transcript={question.audio?.transcript ?? question.choices.join('\n')}
          translationFr={question.explanationFr}
        />
      )}

      {/* 4 choices A/B/C/D */}
      <div className="grid grid-cols-1 gap-2.5">
        {question.choices.map((choiceText, idx) => {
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

          return (
            <button
              key={LETTERS[idx]}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(idx)}
              className={`min-h-[52px] w-full px-4 py-3 rounded-2xl border-2 border-b-4 text-left flex items-center gap-3 transition-all active:translate-y-0.5 ${style}`}
            >
              <span
                className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm shrink-0 ${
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
              <span className="text-sm font-extrabold leading-snug">
                {revealed ? choiceText : `Description ${LETTERS[idx]}`}
              </span>
            </button>
          );
        })}
      </div>

      {/* Lightbox zoom modal */}
      <AnimatePresence>
        {zoomed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomed(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg overflow-hidden rounded-3xl border-4 border-white bg-white shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setZoomed(false)}
                aria-label="Fermer le zoom"
                className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white"
              >
                <X className="h-5 w-5" />
              </button>
              {mediaContent}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
