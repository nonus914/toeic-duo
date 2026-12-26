import React from 'react';
import { motion } from 'framer-motion';
import type { ToeicSpeakerLine } from '../../types/toeic';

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
  className?: string;
}

export const CastCharacter: React.FC<CastCharacterProps> = ({
  accent,
  size = 64,
  speaking = false,
  showLabel = true,
  className = '',
}) => {
  const member = CAST_BY_ACCENT[accent];

  return (
    <div className={`inline-flex flex-col items-center gap-1 ${className}`}>
      <motion.div
        animate={speaking ? { scale: [1, 1.08, 1], y: [0, -3, 0] } : { scale: 1, y: 0 }}
        transition={speaking ? { duration: 0.75, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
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
          className="h-full w-full rounded-full object-contain bg-white"
          draggable={false}
        />
        <span
          className="absolute -bottom-1 -right-1 rounded-full border-2 border-white px-1.5 py-0.5 text-[9px] font-black uppercase leading-none text-white shadow-sm"
          style={{ backgroundColor: member.color }}
        >
          {member.accent}
        </span>
      </motion.div>

      {showLabel && (
        <span className="text-[11px] font-extrabold leading-none text-[#3C3C3C] dark:text-slate-200">
          {member.name}
        </span>
      )}
    </div>
  );
};
