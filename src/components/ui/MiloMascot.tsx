import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { sfx } from '../../engine/sfx';
import type { MiloMood } from '../../types/toeic';

export interface MiloMascotProps {
  mood?: MiloMood;
  size?: number;
  className?: string;
  alt?: string;
  /** Enables tap-to-bounce + encouragement/hint speech bubble */
  interactive?: boolean;
  /** Enables continuous idle animation loop (disable on off-screen list items for 60fps scroll) */
  animateIdle?: boolean;
  /** Optional custom tip displayed when user taps Milo */
  hintText?: string;
}

const ENCOURAGEMENTS = [
  'Tu gères ! Continue comme ça !',
  'Lis bien les mots-clés avant de répondre.',
  'Concentre-toi sur la structure de la phrase !',
  'Chaque erreur te fait progresser.',
  'Prêt pour le niveau 785+ ? En avant !',
];

const MOOD_TO_FILE: Record<MiloMood, string> = {
  idle: 'milo-idle.svg',
  speaking: 'milo-speaking.svg',
  happy: 'milo-celebrate.svg',
  celebrate: 'milo-celebrate.svg',
  thinking: 'milo-thinking.svg',
  oops: 'milo-oops.svg',
};

const MOOD_ANIMATIONS: Record<MiloMood, { y?: number[]; rotate?: number[]; scale?: number[] }> = {
  idle: { y: [0, -3, 0] },
  speaking: { y: [0, -2, 0], scale: [1, 1.02, 1] },
  happy: { y: [0, -6, 0], scale: [1, 1.04, 1] },
  celebrate: { y: [0, -9, 0], rotate: [-4, 4, -4, 0], scale: [1, 1.07, 1] },
  thinking: { rotate: [-2, 2, -2] },
  oops: { rotate: [0, -5, 5, -3, 0] },
};

const MiloFoxFallback: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 120 120" fill="none" role="img" aria-label="Milo le renard">
    <path d="M30 42L24 14l26 16zM90 42l6-28-26 16z" fill="#FF9600" />
    <rect x="24" y="28" width="72" height="54" rx="27" fill="#FF9600" />
    <path d="M26 60c0 14 14 22 34 22s34-8 34-22c-10 4-22-4-34-4s-24 8-34 4z" fill="#FFF3D6" />
    <circle cx="44" cy="52" r="5" fill="#2B2D42" />
    <circle cx="76" cy="52" r="5" fill="#2B2D42" />
    <path d="M54 62h12l-6 7z" fill="#2B2D42" />
    <path d="M23 50c0-22 16-34 37-34s37 12 37 34" stroke="#1899D6" strokeWidth="7" strokeLinecap="round" />
    <rect x="14" y="42" width="13" height="24" rx="6.5" fill="#1CB0F6" />
    <rect x="93" y="42" width="13" height="24" rx="6.5" fill="#1CB0F6" />
  </svg>
);

export interface ViewportBubbleAnchor {
  top: number;
  bottom: number;
  centerX: number;
}

export const ViewportSpeechBubble: React.FC<{
  text: string | null;
  anchor: ViewportBubbleAnchor | null;
  borderColor?: string;
  accentLabel?: string;
  onDismiss?: () => void;
}> = ({ text, anchor, borderColor = '#E5E5E5', accentLabel, onDismiss }) => {
  if (typeof document === 'undefined') return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const maxBubbleWidth = Math.min(230, vw - 32);
  const idealLeft = anchor ? anchor.centerX - maxBubbleWidth / 2 : (vw - maxBubbleWidth) / 2;
  const clampedLeft = Math.max(12, Math.min(vw - maxBubbleWidth - 12, idealLeft));
  const placeBelow = anchor ? anchor.top < 120 : false;
  const arrowLeft = anchor
    ? Math.max(18, Math.min(maxBubbleWidth - 18, anchor.centerX - clampedLeft))
    : maxBubbleWidth / 2;

  return createPortal(
    <AnimatePresence>
      {text && anchor && (
        <motion.div
          key={text}
          data-testid="speech-bubble"
          role="status"
          initial={{ opacity: 0, y: placeBelow ? -6 : 6, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: placeBelow ? -4 : 4, scale: 0.94 }}
          transition={{ duration: 0.16 }}
          onClick={onDismiss}
          style={{
            position: 'fixed',
            left: `${clampedLeft}px`,
            width: `${maxBubbleWidth}px`,
            top: placeBelow ? `${anchor.bottom + 10}px` : undefined,
            bottom: placeBelow ? undefined : `${window.innerHeight - anchor.top + 10}px`,
            borderColor,
            boxShadow: `0 3px 0 ${borderColor}`,
          }}
          className="z-[70] rounded-2xl border bg-white px-3 py-2 text-center text-[11px] font-extrabold leading-snug text-[#1E293B] dark:border-white/15 dark:bg-[#16232B] dark:text-[#F4F8FB]"
        >
          {accentLabel && (
            <div className="mb-0.5 text-[10px] font-black uppercase tracking-wider text-[#1CB0F6] dark:text-[#7DD3FC]">
              {accentLabel}
            </div>
          )}
          <span>{text}</span>
          <span
            aria-hidden="true"
            style={{
              left: `${arrowLeft}px`,
              borderColor,
              ...(placeBelow
                ? { top: '-6px', borderLeftWidth: '1px', borderTopWidth: '1px' }
                : { bottom: '-6px', borderRightWidth: '1px', borderBottomWidth: '1px' }),
            }}
            className="absolute h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-white dark:border-white/15 dark:bg-[#16232B]"
          />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export const MiloMascot: React.FC<MiloMascotProps> = ({
  mood = 'idle',
  size = 84,
  className = '',
  alt = 'Milo mascotte',
  interactive = false,
  animateIdle = true,
  hintText,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [bubble, setBubble] = useState<string | null>(null);
  const [anchor, setAnchor] = useState<ViewportBubbleAnchor | null>(null);
  const [bounceKey, setBounceKey] = useState(0);
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);

  const src = `/assets/mascot/${MOOD_TO_FILE[mood]}`;

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  useEffect(() => {
    if (!bubble) return undefined;
    const closeOnScroll = () => setBubble(null);
    window.addEventListener('scroll', closeOnScroll, { passive: true });
    return () => window.removeEventListener('scroll', closeOnScroll);
  }, [bubble]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleTap = (e: React.MouseEvent) => {
    if (!interactive) return;
    e.stopPropagation();
    setBounceKey((k) => k + 1);
    try {
      sfx.play('tap');
    } catch {
      // ignore audio error
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      setAnchor({
        top: rect.top,
        bottom: rect.bottom,
        centerX: rect.left + rect.width / 2,
      });
    }
    const text = hintText ?? ENCOURAGEMENTS[bounceKey % ENCOURAGEMENTS.length];
    setBubble(text);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setBubble(null), 3200);
  };

  const mascotVisual =
    animateIdle || bounceKey > 0 ? (
      <motion.div
        key={bounceKey}
        className="inline-flex h-full w-full items-center justify-center"
        initial={bounceKey > 0 ? { scale: 1 } : false}
        animate={
          bounceKey > 0
            ? { scale: [1, 1.14, 0.94, 1], y: [0, -8, 0] }
            : MOOD_ANIMATIONS[mood]
        }
        transition={
          bounceKey > 0
            ? { duration: 0.42, ease: 'easeOut' }
            : {
                duration: mood === 'celebrate' ? 0.9 : mood === 'oops' ? 0.45 : 2.6,
                repeat: mood === 'oops' ? 1 : Infinity,
                ease: 'easeInOut',
              }
        }
      >
        {imgFailed ? (
          <MiloFoxFallback size={size} />
        ) : (
          <img
            src={src}
            alt={alt}
            width={size}
            height={size}
            className="h-full w-full object-contain select-none"
            onError={() => setImgFailed(true)}
            draggable={false}
          />
        )}
      </motion.div>
    ) : (
      <div className="inline-flex h-full w-full items-center justify-center">
        {imgFailed ? (
          <MiloFoxFallback size={size} />
        ) : (
          <img
            src={src}
            alt={alt}
            width={size}
            height={size}
            className="h-full w-full object-contain select-none"
            onError={() => setImgFailed(true)}
            draggable={false}
          />
        )}
      </div>
    );

  return (
    <div
      ref={triggerRef}
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <ViewportSpeechBubble
        text={bubble}
        anchor={anchor}
        borderColor="#E5E5E5"
        accentLabel="Milo"
        onDismiss={() => setBubble(null)}
      />

      {interactive ? (
        <button
          type="button"
          onClick={handleTap}
          aria-label="Encouragement de Milo"
          className="h-full w-full cursor-pointer rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1CB0F6]"
        >
          {mascotVisual}
        </button>
      ) : (
        mascotVisual
      )}
    </div>
  );
};
