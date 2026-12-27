import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { sfx } from '../../engine/sfx';
import type { ToeicSpeakerLine } from '../../types/toeic';
import { ViewportSpeechBubble, type ViewportBubbleAnchor } from './MiloMascot';

export type ToeicAccent = 'US' | 'UK' | 'CA' | 'AU';

export interface CastMember {
  accent: ToeicAccent;
  name: string;
  city: string;
  color: string;
  shadow: string;
  bgSoft: string;
  src: string;
}

export const CAST_BY_ACCENT: Record<ToeicAccent, CastMember> = {
  US: {
    accent: 'US',
    name: 'Alex',
    city: 'New York',
    color: '#1CB0F6',
    shadow: '#1899D6',
    bgSoft: '#DDF4FF',
    src: '/assets/characters/alex-us.svg',
  },
  UK: {
    accent: 'UK',
    name: 'Claire',
    city: 'London',
    color: '#CE82FF',
    shadow: '#A560E8',
    bgSoft: '#F3E8FF',
    src: '/assets/characters/claire-uk.svg',
  },
  CA: {
    accent: 'CA',
    name: 'Liam',
    city: 'Toronto',
    color: '#58CC02',
    shadow: '#46A302',
    bgSoft: '#E8F9D4',
    src: '/assets/characters/liam-ca.svg',
  },
  AU: {
    accent: 'AU',
    name: 'Maya',
    city: 'Sydney',
    color: '#FF9600',
    shadow: '#E07B00',
    bgSoft: '#FFF3D6',
    src: '/assets/characters/maya-au.svg',
  },
};

const CAST_TIPS: Record<ToeicAccent, string> = {
  US: 'Écoute bien les liaisons rapides et les « t » adoucis américains (ex. water, better).',
  UK: 'Repère les voyelles longues britanniques et les « r » muets en fin de mot (car, report).',
  CA: 'Accent très clair et proche de l’américain : concentre-toi sur l’intonation finale.',
  AU: 'Attention aux diphtongues australiennes : « today » peut sonner proche de « todie » !',
};

const ALL_ACCENTS: ToeicAccent[] = ['US', 'UK', 'CA', 'AU'];

function hashId(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function pickCastForQuestion(
  id: string,
  speakers?: ToeicSpeakerLine[],
  count: 1 | 2 = 1,
): CastMember[] {
  const fromSpeakers: CastMember[] = [];
  const seen = new Set<ToeicAccent>();

  if (speakers && speakers.length > 0) {
    for (const s of speakers) {
      const acc = s.accent;
      if (acc && !seen.has(acc) && CAST_BY_ACCENT[acc]) {
        seen.add(acc);
        fromSpeakers.push(CAST_BY_ACCENT[acc]);
      }
      if (fromSpeakers.length >= count) return fromSpeakers;
    }
  }

  const h = hashId(id);
  const firstAccent = ALL_ACCENTS[h % ALL_ACCENTS.length];
  if (fromSpeakers.length === 0) {
    fromSpeakers.push(CAST_BY_ACCENT[firstAccent]);
    seen.add(firstAccent);
  }
  if (count === 2 && fromSpeakers.length < 2) {
    const secondAccent = ALL_ACCENTS[(ALL_ACCENTS.indexOf(fromSpeakers[0].accent) + 1) % ALL_ACCENTS.length];
    fromSpeakers.push(CAST_BY_ACCENT[secondAccent]);
  }
  return fromSpeakers;
}

export interface CastCharacterProps {
  accent: ToeicAccent;
  size?: number;
  speaking?: boolean;
  showLabel?: boolean;
  interactive?: boolean;
  tipText?: string;
  className?: string;
}

export const CastCharacter: React.FC<CastCharacterProps> = ({
  accent,
  size = 64,
  speaking = false,
  showLabel = true,
  interactive = false,
  tipText,
  className = '',
}) => {
  const member = CAST_BY_ACCENT[accent];
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const [bubble, setBubble] = useState<string | null>(null);
  const [anchor, setAnchor] = useState<ViewportBubbleAnchor | null>(null);
  const [bounceKey, setBounceKey] = useState(0);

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
    setBubble(tipText ?? CAST_TIPS[accent]);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setBubble(null), 3200);
  };

  const avatar = (
    <motion.div
      key={bounceKey}
      animate={
        bounceKey > 0
          ? { scale: [1, 1.12, 0.96, 1], y: [0, -6, 0] }
          : speaking
            ? { scale: [1, 1.08, 1], y: [0, -3, 0] }
            : { scale: 1, y: 0 }
      }
      transition={
        bounceKey > 0
          ? { duration: 0.36, ease: 'easeOut' }
          : speaking
            ? { duration: 0.75, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 0.2 }
      }
      className="relative rounded-full p-0.5"
      style={{
        width: size + 8,
        height: size + 8,
        backgroundColor: speaking ? member.color : 'transparent',
        boxShadow: speaking ? `0 0 0 4px ${member.bgSoft}` : undefined,
      }}
    >
      <img
        src={member.src}
        alt={`${member.name} (${member.accent})`}
        width={size}
        height={size}
        className="h-full w-full rounded-full bg-white object-contain"
        draggable={false}
      />
      <span
        className="absolute -bottom-1 -right-1 rounded-full border-2 border-white px-1.5 py-0.5 text-[9px] font-black uppercase leading-none text-white shadow-sm"
        style={{ backgroundColor: member.color }}
      >
        {member.accent}
      </span>
    </motion.div>
  );

  return (
    <div ref={triggerRef} className={`inline-flex flex-col items-center gap-1 ${className}`}>
      <ViewportSpeechBubble
        text={bubble}
        anchor={anchor}
        borderColor={member.color}
        accentLabel={`${member.name} · ${member.city} (${member.accent})`}
        onDismiss={() => setBubble(null)}
      />

      {interactive ? (
        <button
          type="button"
          onClick={handleTap}
          aria-label={`Astuce de ${member.name} (${member.accent})`}
          className="cursor-pointer rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1CB0F6]"
        >
          {avatar}
        </button>
      ) : (
        avatar
      )}

      {showLabel && (
        <span className="text-[11px] font-extrabold leading-none text-[#3C3C3C] dark:text-slate-200">
          {member.name}
        </span>
      )}
    </div>
  );
};
