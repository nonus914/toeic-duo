import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { sfx } from '../../engine/sfx';
import type { ToeicSpeakerLine } from '../../types/toeic';
import { ViewportSpeechBubble, type ViewportBubbleAnchor } from './MiloMascot';

export type ToeicAccent = 'US' | 'UK' | 'CA' | 'AU';
export type CastId = 'alex-us' | 'claire-uk' | 'liam-ca' | 'maya-au' | 'kenji-us' | 'sofia-uk';
export type CastExpression = 'neutral' | 'curious' | 'speaking' | 'happy' | 'oops';
export type CastMood = 'idle' | 'speaking' | 'happy' | 'oops' | 'neutral' | 'curious';

export interface CastMember {
  id: CastId;
  accent: ToeicAccent;
  name: string;
  city: string;
  roleFr: string;
  gender: 'M' | 'F';
  color: string;
  shadow: string;
  bgSoft: string;
  src: string;
  voice: string;
  skin: string;
  skinShadow: string;
  hair: string;
  hairHighlight: string;
  shirt: string;
  shirtAccent: string;
  collar: string;
  hasGlasses?: boolean;
  glassesColor?: string;
}

export const CAST_BY_ID: Record<CastId, CastMember> = {
  'alex-us': {
    id: 'alex-us',
    accent: 'US',
    name: 'Alex',
    city: 'New York',
    roleFr: 'Consultant commercial',
    gender: 'M',
    color: '#1CB0F6',
    shadow: '#1899D6',
    bgSoft: '#DDF4FF',
    src: '/assets/characters/alex-us.svg',
    voice: 'en-US-AndrewNeural',
    skin: '#F3C5A2',
    skinShadow: '#E0AC85',
    hair: '#4A3123',
    hairHighlight: '#6E4A36',
    shirt: '#1CB0F6',
    shirtAccent: '#1899D6',
    collar: '#FFFFFF',
  },
  'claire-uk': {
    id: 'claire-uk',
    accent: 'UK',
    name: 'Claire',
    city: 'London',
    roleFr: 'Directrice RH',
    gender: 'F',
    color: '#CE82FF',
    shadow: '#A560E8',
    bgSoft: '#F3E8FF',
    src: '/assets/characters/claire-uk.svg',
    voice: 'en-GB-SoniaNeural',
    skin: '#F8D4BA',
    skinShadow: '#E5B99A',
    hair: '#7C3F2C',
    hairHighlight: '#A35A43',
    shirt: '#CE82FF',
    shirtAccent: '#A560E8',
    collar: '#FFFFFF',
  },
  'liam-ca': {
    id: 'liam-ca',
    accent: 'CA',
    name: 'Liam',
    city: 'Toronto',
    roleFr: 'Responsable logistique',
    gender: 'M',
    color: '#58CC02',
    shadow: '#46A302',
    bgSoft: '#E8F9D4',
    src: '/assets/characters/liam-ca.svg',
    voice: 'en-CA-LiamNeural',
    skin: '#F5CCA8',
    skinShadow: '#DFAF89',
    hair: '#8A562C',
    hairHighlight: '#B07443',
    shirt: '#58CC02',
    shirtAccent: '#46A302',
    collar: '#F8FAFC',
  },
  'maya-au': {
    id: 'maya-au',
    accent: 'AU',
    name: 'Maya',
    city: 'Sydney',
    roleFr: 'Analyste finance',
    gender: 'F',
    color: '#FF9600',
    shadow: '#E07B00',
    bgSoft: '#FFF3D6',
    src: '/assets/characters/maya-au.svg',
    voice: 'en-AU-NatashaNeural',
    skin: '#D69A72',
    skinShadow: '#BD8059',
    hair: '#242029',
    hairHighlight: '#474050',
    shirt: '#FF9600',
    shirtAccent: '#E07B00',
    collar: '#FFFBEB',
  },
  'kenji-us': {
    id: 'kenji-us',
    accent: 'US',
    name: 'Kenji',
    city: 'Seattle',
    roleFr: 'Tech lead',
    gender: 'M',
    color: '#00CD9C',
    shadow: '#00A881',
    bgSoft: '#D7F9F0',
    src: '/assets/characters/alex-us.svg',
    voice: 'en-US-ChristopherNeural',
    skin: '#F2CFAF',
    skinShadow: '#DFB692',
    hair: '#1E242E',
    hairHighlight: '#3A4454',
    shirt: '#00CD9C',
    shirtAccent: '#00A881',
    collar: '#FFFFFF',
    hasGlasses: true,
    glassesColor: '#1E293B',
  },
  'sofia-uk': {
    id: 'sofia-uk',
    accent: 'UK',
    name: 'Sofia',
    city: 'Manchester',
    roleFr: 'Cheffe de projet',
    gender: 'F',
    color: '#FF6B9D',
    shadow: '#E04D7F',
    bgSoft: '#FFE4EE',
    src: '/assets/characters/claire-uk.svg',
    voice: 'en-GB-LibbyNeural',
    skin: '#E8B38E',
    skinShadow: '#CF9772',
    hair: '#321E24',
    hairHighlight: '#573640',
    shirt: '#FF6B9D',
    shirtAccent: '#E04D7F',
    collar: '#FFFFFF',
  },
};

export const CAST_IDS: CastId[] = [
  'alex-us',
  'claire-uk',
  'liam-ca',
  'maya-au',
  'kenji-us',
  'sofia-uk',
];

export const CAST_BY_ACCENT: Record<ToeicAccent, CastMember> = {
  US: CAST_BY_ID['alex-us'],
  UK: CAST_BY_ID['claire-uk'],
  CA: CAST_BY_ID['liam-ca'],
  AU: CAST_BY_ID['maya-au'],
};

const CAST_TIPS: Record<CastId, string> = {
  'alex-us': 'Écoute bien les liaisons rapides et les « t » adoucis américains (ex. water, better).',
  'claire-uk': 'Repère les voyelles longues britanniques et les « r » muets en fin de mot (car, report).',
  'liam-ca': 'Accent canadien très clair : concentre-toi sur le mot interrogatif et la fin de phrase.',
  'maya-au': 'Attention aux diphtongues australiennes : « today » sonne proche de « todie » !',
  'kenji-us': 'En IT et réunion, repère d’abord le verbe d’action avant les détails techniques.',
  'sofia-uk': 'Dans les projets TOEIC, surveille les changements de date limite et les responsables.',
};

const ALL_ACCENTS: ToeicAccent[] = ['US', 'UK', 'CA', 'AU'];

function hashId(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function resolveCastMember(opts: {
  characterId?: CastId;
  speaker?: string;
  accent?: ToeicAccent;
  seed?: string;
}): CastMember {
  if (opts.characterId && CAST_BY_ID[opts.characterId]) {
    return CAST_BY_ID[opts.characterId];
  }
  if (opts.speaker) {
    const lower = opts.speaker.trim().toLowerCase();
    const byName = CAST_IDS.map((id) => CAST_BY_ID[id]).find(
      (m) => m.name.toLowerCase() === lower,
    );
    if (byName) return byName;
  }
  if (opts.accent === 'US' && opts.seed && hashId(opts.seed) % 2 === 1) {
    return CAST_BY_ID['kenji-us'];
  }
  if (opts.accent === 'UK' && opts.seed && hashId(opts.seed) % 2 === 1) {
    return CAST_BY_ID['sofia-uk'];
  }
  if (opts.accent && CAST_BY_ACCENT[opts.accent]) {
    return CAST_BY_ACCENT[opts.accent];
  }
  if (opts.seed) {
    return CAST_BY_ID[CAST_IDS[hashId(opts.seed) % CAST_IDS.length]];
  }
  return CAST_BY_ID['alex-us'];
}

export function pickCastForQuestion(
  id: string,
  speakers?: ToeicSpeakerLine[],
  count: 1 | 2 = 1,
): CastMember[] {
  const fromSpeakers: CastMember[] = [];
  const seen = new Set<CastId>();

  if (speakers && speakers.length > 0) {
    for (const s of speakers) {
      const member = resolveCastMember({ speaker: s.name, accent: s.accent, seed: id });
      if (!seen.has(member.id)) {
        seen.add(member.id);
        fromSpeakers.push(member);
      }
      if (fromSpeakers.length >= count) return fromSpeakers;
    }
  }

  const h = hashId(id);
  const firstAccent = ALL_ACCENTS[h % ALL_ACCENTS.length];
  if (fromSpeakers.length === 0) {
    const first = resolveCastMember({ accent: firstAccent, seed: id });
    fromSpeakers.push(first);
    seen.add(first.id);
  }
  if (count === 2 && fromSpeakers.length < 2) {
    const secondAccent =
      ALL_ACCENTS[(ALL_ACCENTS.indexOf(fromSpeakers[0].accent) + 1) % ALL_ACCENTS.length];
    fromSpeakers.push(CAST_BY_ACCENT[secondAccent]);
  }
  return fromSpeakers;
}

function normalizeExpression(mood?: CastMood, speaking?: boolean): CastExpression {
  if (speaking) return 'speaking';
  switch (mood) {
    case 'speaking':
    case 'happy':
    case 'oops':
    case 'curious':
    case 'neutral':
      return mood;
    case 'idle':
    default:
      return 'neutral';
  }
}

interface CastCharacterSvgProps {
  member: CastMember;
  expression: CastExpression;
  variant: 'bust' | 'avatar';
  blinking: boolean;
  mouthFrame: 0 | 1 | 2;
  reducedMotion: boolean;
  tapCount: number;
}

const CastHairBack: React.FC<{ member: CastMember }> = ({ member }) => {
  switch (member.id) {
    case 'claire-uk':
      // Sleek shoulder-length bob
      return (
        <path
          d="M27 52C26 30 40 16 60 16C80 16 94 30 93 52L96 86C96 92 89 94 84 91L80 76H40L36 91C31 94 24 92 24 86L27 52Z"
          fill={member.hair}
        />
      );
    case 'maya-au':
      // High wavy ponytail
      return (
        <g>
          <path
            d="M78 26C95 22 104 34 100 50C98 58 92 64 89 72C84 62 84 48 80 38Z"
            fill={member.hair}
          />
          <circle cx="81" cy="28" r="5.5" fill={member.shirt} />
          <path
            d="M29 52C29 30 42 17 60 17C78 17 91 30 91 52V66H29V52Z"
            fill={member.hair}
          />
        </g>
      );
    case 'sofia-uk':
      // Dynamic voluminous curls / medium cut
      return (
        <g>
          <circle cx="30" cy="48" r="14" fill={member.hair} />
          <circle cx="90" cy="48" r="14" fill={member.hair} />
          <circle cx="28" cy="68" r="13" fill={member.hair} />
          <circle cx="92" cy="68" r="13" fill={member.hair} />
          <circle cx="38" cy="82" r="11" fill={member.hair} />
          <circle cx="82" cy="82" r="11" fill={member.hair} />
          <path
            d="M29 50C29 28 42 16 60 16C78 16 91 28 91 50V70H29V50Z"
            fill={member.hair}
          />
        </g>
      );
    default:
      return null;
  }
};

const CastHairFront: React.FC<{ member: CastMember }> = ({ member }) => {
  switch (member.id) {
    case 'alex-us':
      return (
        <g>
          <path
            d="M31 50C29 31 41 18 60 18C77 18 89 29 89 48C84 39 74 35 61 36C48 37 38 41 31 50Z"
            fill={member.hair}
          />
          <path
            d="M42 26C52 20 68 20 77 27C68 25 54 25 42 26Z"
            fill={member.hairHighlight}
          />
        </g>
      );
    case 'claire-uk':
      return (
        <g>
          <path
            d="M31 50C31 30 43 19 60 19C77 19 89 30 89 50C82 37 71 33 56 34C44 35 37 40 31 50Z"
            fill={member.hair}
          />
          <path
            d="M45 27C56 22 70 23 78 30C69 27 57 26 45 27Z"
            fill={member.hairHighlight}
          />
        </g>
      );
    case 'liam-ca':
      return (
        <g>
          <path
            d="M29 52C27 32 39 17 59 17C79 17 92 29 90 48C84 40 76 34 62 35C48 36 37 41 29 52Z"
            fill={member.hair}
          />
          <path
            d="M44 21C54 14 70 15 76 23C65 20 54 21 44 21Z"
            fill={member.hairHighlight}
          />
        </g>
      );
    case 'maya-au':
      return (
        <g>
          <path
            d="M31 49C31 30 43 19 60 19C77 19 89 30 89 49C81 39 70 33 53 35C42 36 36 42 31 49Z"
            fill={member.hair}
          />
          <path
            d="M44 26C54 22 68 23 76 29C67 27 54 27 44 26Z"
            fill={member.hairHighlight}
          />
        </g>
      );
    case 'kenji-us':
      return (
        <g>
          <path
            d="M29 52C28 31 41 16 60 16C79 16 92 30 91 50C86 38 78 32 67 35C59 37 51 32 42 37C36 40 32 45 29 52Z"
            fill={member.hair}
          />
          <path
            d="M43 24C52 19 69 19 79 26C69 24 54 24 43 24Z"
            fill={member.hairHighlight}
          />
        </g>
      );
    case 'sofia-uk':
      return (
        <g>
          <path
            d="M30 50C31 30 44 19 60 19C76 19 89 30 90 50C83 37 70 33 58 36C45 39 36 42 30 50Z"
            fill={member.hair}
          />
          <path
            d="M46 27C56 22 69 23 77 30C68 27 56 27 46 27Z"
            fill={member.hairHighlight}
          />
          {/* Small gold hoop earrings */}
          <circle cx="30" cy="66" r="4" fill="none" stroke="#FFC800" strokeWidth="2.4" />
          <circle cx="90" cy="66" r="4" fill="none" stroke="#FFC800" strokeWidth="2.4" />
        </g>
      );
  }
};

const CastCharacterSvg: React.FC<CastCharacterSvgProps> = ({
  member,
  expression,
  variant,
  blinking,
  mouthFrame,
  reducedMotion,
  tapCount,
}) => {
  const isAlexCurious = member.id === 'alex-us' && expression === 'curious';
  const headTilt = isAlexCurious
    ? -6
    : expression === 'curious'
      ? -4
      : expression === 'oops'
        ? 3
        : 0;
  const eyeOffsetX = expression === 'curious' ? 2 : 0;

  // Per-character personality head animations
  const getHeadAnimate = () => {
    if (reducedMotion) return { rotate: headTilt, y: 0 };
    if (expression === 'speaking') {
      return { rotate: [-2.2, 2.2, -1.5, 0], y: [0, -1.5, 0] };
    }
    if (expression === 'happy') {
      if (member.id === 'claire-uk') {
        return { rotate: [0, 4, -2, 3, 0], y: [0, 3, -2, 2, 0] };
      }
      if (member.id === 'sofia-uk') {
        return { rotate: [0, -6, 5, 0], y: [0, -4, 0] };
      }
      return { rotate: headTilt, y: [0, -2, 0] };
    }
    if (expression === 'oops') {
      if (member.id === 'liam-ca') {
        return { rotate: [0, -4, 4, -2, 0], y: [0, 2, 0] };
      }
      return { rotate: [headTilt, headTilt - 3, headTilt + 3, headTilt], y: 0 };
    }
    return { rotate: headTilt, y: 0 };
  };

  const getHeadTransition = () => {
    if (reducedMotion) return { duration: 0.15 };
    if (expression === 'speaking') {
      return { duration: 0.9, repeat: Infinity, ease: 'easeInOut' as const };
    }
    if (expression === 'happy') {
      return { duration: 0.55, ease: 'easeOut' as const };
    }
    if (expression === 'oops') {
      return { duration: 0.4, ease: 'easeInOut' as const };
    }
    return { type: 'spring' as const, stiffness: 280, damping: 22 };
  };

  // Per-character body/shoulder micro-motion
  const getBodyAnimate = () => {
    if (reducedMotion) return { y: 0 };
    if (expression === 'happy' && member.id === 'liam-ca') {
      return { y: [0, -3, 0, -2, 0] };
    }
    if (expression === 'oops' && member.id === 'liam-ca') {
      return { y: [0, -4, 0] };
    }
    if (expression === 'happy' && member.id === 'maya-au') {
      return { y: [0, -4, 0] };
    }
    return { y: 0 };
  };

  const showClosedBlink = blinking && expression !== 'happy' && !reducedMotion;

  return (
    <svg
      viewBox={variant === 'bust' ? '0 0 120 132' : '8 10 104 104'}
      className="h-full w-full overflow-visible"
      aria-hidden="true"
    >
      {/* Subtle ground line accent for bust */}
      {variant === 'bust' && (
        <ellipse cx="60" cy="129" rx="38" ry="3.5" fill="currentColor" className="text-[#E5E5E5] dark:text-[#2B3E47]" />
      )}

      {/* Soft circular backdrop in avatar mode */}
      {variant === 'avatar' && (
        <circle cx="60" cy="62" r="48" fill={member.bgSoft} />
      )}

      {/* Independent Body / Shoulders / Arm group */}
      <motion.g
        data-part="body"
        key={`body-${member.id}-${expression}-${tapCount}`}
        animate={getBodyAnimate()}
        transition={{ duration: 0.45, ease: 'easeOut' }}
      >
        <path
          d="M20 128C22 104 36 92 60 92C84 92 98 104 100 128Z"
          fill={member.shirt}
        />
        <path
          d="M20 128C22 118 30 108 42 102V128H20Z"
          fill={member.shirtAccent}
          opacity="0.35"
        />
        <path
          d="M100 128C98 118 90 108 78 102V128H100Z"
          fill={member.shirtAccent}
          opacity="0.35"
        />
        {/* Maya subtle joyful arm wave accent */}
        {member.id === 'maya-au' && expression === 'happy' && (
          <motion.g
            data-part="arm"
            initial={reducedMotion ? undefined : { rotate: 0 }}
            animate={reducedMotion ? undefined : { rotate: [-12, 16, -8, 12, 0] }}
            transition={{ duration: 0.65, ease: 'easeInOut' }}
            style={{ originX: '92px', originY: '112px' }}
          >
            <path d="M90 112L104 94" stroke={member.shirt} strokeWidth="9" strokeLinecap="round" />
            <circle cx="105" cy="91" r="5.5" fill={member.skin} />
          </motion.g>
        )}
        {/* Collar / blazer lapel */}
        <path d="M47 92L60 110L73 92Z" fill={member.collar} />
        <path
          d="M47 92L60 110L51 112L41 96Z"
          fill={member.shirtAccent}
          opacity="0.6"
        />
        <path
          d="M73 92L60 110L69 112L79 96Z"
          fill={member.shirtAccent}
          opacity="0.6"
        />
        {/* Neck */}
        <rect x="51" y="79" width="18" height="20" rx="8" fill={member.skinShadow} />
        <rect x="51" y="78" width="18" height="15" rx="7" fill={member.skin} />
      </motion.g>

      {/* Independent Head group */}
      <motion.g
        data-part="head"
        style={{ originX: '60px', originY: '72px' }}
        animate={getHeadAnimate()}
        transition={getHeadTransition()}
      >
        <CastHairBack member={member} />

        {/* Ears */}
        <circle cx="31" cy="59" r="6.5" fill={member.skinShadow} />
        <circle cx="89" cy="59" r="6.5" fill={member.skinShadow} />
        <circle cx="32" cy="59" r="4.2" fill={member.skin} />
        <circle cx="88" cy="59" r="4.2" fill={member.skin} />

        {/* Face shape */}
        <path
          d="M32 54C32 34 44 23 60 23C76 23 88 34 88 54C88 73 75 88 60 88C45 88 32 73 32 54Z"
          fill={member.skin}
        />

        {/* Rosy cheeks */}
        <ellipse
          cx="43"
          cy="66"
          rx={expression === 'happy' ? '6.5' : '5'}
          ry={expression === 'happy' ? '3.8' : '2.8'}
          fill="#FF8A8A"
          opacity={expression === 'happy' ? '0.45' : expression === 'oops' ? '0.18' : '0.25'}
        />
        <ellipse
          cx="77"
          cy="66"
          rx={expression === 'happy' ? '6.5' : '5'}
          ry={expression === 'happy' ? '3.8' : '2.8'}
          fill="#FF8A8A"
          opacity={expression === 'happy' ? '0.45' : expression === 'oops' ? '0.18' : '0.25'}
        />

        <CastHairFront member={member} />

        {/* Subtle nose */}
        <path
          d="M59 58C61.5 61 61.5 64 58.5 65"
          fill="none"
          stroke={member.skinShadow}
          strokeWidth="2.3"
          strokeLinecap="round"
        />

        {/* Independent Eyebrows group */}
        <g data-part="eyebrows">
          {expression === 'neutral' && (
            <g stroke={member.hair} strokeWidth="3.2" strokeLinecap="round" fill="none">
              <path d="M41 47C44 45 48 45 51 47" />
              <path d="M69 47C72 45 76 45 79 47" />
            </g>
          )}
          {expression === 'curious' && (
            <g stroke={member.hair} strokeWidth="3.2" strokeLinecap="round" fill="none">
              <path d="M41 48C44 47.5 48 47.5 51 48" />
              <path
                d={isAlexCurious ? 'M69 42.5C72 38 76 38 79 41.5' : 'M69 45C72 41 76 41 79 44'}
              />
            </g>
          )}
          {expression === 'speaking' && (
            <g stroke={member.hair} strokeWidth="3.2" strokeLinecap="round" fill="none">
              <path d="M41 46C44 43.5 48 43.5 51 46" />
              <path d="M69 46C72 43.5 76 43.5 79 46" />
            </g>
          )}
          {expression === 'happy' && (
            <g stroke={member.hair} strokeWidth="3.2" strokeLinecap="round" fill="none">
              <path d="M41 44C44 41 48 41 51 44" />
              <path d="M69 44C72 41 76 41 79 44" />
            </g>
          )}
          {expression === 'oops' && (
            <g stroke={member.hair} strokeWidth="3.2" strokeLinecap="round" fill="none">
              <path d="M41 47L51 43" />
              <path d="M69 43L79 47" />
            </g>
          )}
        </g>

        {/* Independent Eyes group with automatic blink */}
        <g data-part="eyes" data-blinking={showClosedBlink ? 'true' : 'false'}>
          {showClosedBlink ? (
            <g stroke="#242029" strokeWidth="3.2" strokeLinecap="round" fill="none">
              <path d="M42 56Q46.5 58.5 51 56" />
              <path d="M69 56Q73.5 58.5 78 56" />
            </g>
          ) : expression === 'happy' ? (
            <g stroke="#242029" strokeWidth="3.4" strokeLinecap="round" fill="none">
              <path d="M42 56C44 51.5 49 51.5 51 56" />
              <path d="M69 56C71 51.5 76 51.5 78 56" />
            </g>
          ) : expression === 'oops' ? (
            <g>
              <circle cx="46.5" cy="56" r="5.6" fill="#FFFFFF" stroke="#242029" strokeWidth="1.5" />
              <circle cx="73.5" cy="56" r="5.6" fill="#FFFFFF" stroke="#242029" strokeWidth="1.5" />
              <circle cx="46.5" cy="56" r="2.6" fill="#242029" />
              <circle cx="73.5" cy="56" r="2.6" fill="#242029" />
              <circle cx="47.8" cy="54.7" r="1" fill="#FFFFFF" />
              <circle cx="74.8" cy="54.7" r="1" fill="#FFFFFF" />
            </g>
          ) : (
            <g>
              <ellipse cx={46.5 + eyeOffsetX} cy="56" rx="4.2" ry="4.8" fill="#242029" />
              <ellipse cx={73.5 + eyeOffsetX} cy="56" rx="4.2" ry="4.8" fill="#242029" />
              <circle cx={47.9 + eyeOffsetX} cy="54.3" r="1.6" fill="#FFFFFF" />
              <circle cx={74.9 + eyeOffsetX} cy="54.3" r="1.6" fill="#FFFFFF" />
            </g>
          )}
        </g>

        {/* Kenji's signature modern tech-lead glasses with animated adjustment */}
        {member.hasGlasses && (
          <motion.g
            data-part="glasses"
            key={`glasses-${expression}-${tapCount}`}
            animate={
              !reducedMotion && (expression === 'curious' || tapCount > 0)
                ? { y: [0, -2.5, 0] }
                : { y: 0 }
            }
            transition={{ duration: 0.36, ease: 'easeOut' }}
            stroke={member.glassesColor ?? '#1E293B'}
            strokeWidth="2.8"
            fill="rgba(255,255,255,0.22)"
          >
            <rect x="36.5" y="49" width="19.5" height="14" rx="4" />
            <rect x="64" y="49" width="19.5" height="14" rx="4" />
            <line x1="56" y1="55.5" x2="64" y2="55.5" strokeLinecap="round" />
            <line x1="32.5" y1="54" x2="36.5" y2="54" strokeLinecap="round" />
            <line x1="83.5" y1="54" x2="87.5" y2="54" strokeLinecap="round" />
            {/* Specular glint on curious / tap */}
            {!reducedMotion && (expression === 'curious' || tapCount > 0) && (
              <motion.line
                x1="40"
                y1="52"
                x2="45"
                y2="60"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.85, 0] }}
                transition={{ duration: 0.45 }}
              />
            )}
          </motion.g>
        )}

        {/* Independent Mouth group with 3-frame lip-sync */}
        <g data-part="mouth" data-mouth-frame={expression === 'speaking' ? mouthFrame : 0}>
          {expression === 'neutral' && (
            <path
              d="M52 72C56 76 64 76 68 72"
              fill="none"
              stroke="#5A2B26"
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}
          {expression === 'curious' && (
            <path
              d="M54 73C58 72.5 62 72 66 71.5"
              fill="none"
              stroke="#5A2B26"
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}
          {expression === 'speaking' && mouthFrame === 0 && (
            <ellipse cx="60" cy="73.5" rx="5" ry="2.2" fill="#7D2930" />
          )}
          {expression === 'speaking' && mouthFrame === 1 && (
            <g>
              <ellipse cx="60" cy="73.5" rx="6.8" ry="4.4" fill="#7D2930" />
              <path d="M55 71C58 70.1 62 70.1 65 71H55Z" fill="#FFFFFF" />
            </g>
          )}
          {expression === 'speaking' && mouthFrame === 2 && (
            <g>
              <ellipse cx="60" cy="74" rx="8" ry="6.2" fill="#7D2930" />
              <path d="M54 70.5C57.5 69.2 62.5 69.2 66 70.5H54Z" fill="#FFFFFF" />
              <ellipse cx="60" cy="78" rx="4.9" ry="2.5" fill="#FF7B89" />
            </g>
          )}
          {expression === 'happy' && (
            <g>
              <path
                d="M49 70C51 80 69 80 71 70Z"
                fill="#7D2930"
                stroke="#5A2B26"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <path d="M51 70.5H69L67.5 73.5H52.5Z" fill="#FFFFFF" />
              <ellipse cx="60" cy="76.8" rx="5.2" ry="2.5" fill="#FF7B89" />
            </g>
          )}
          {expression === 'oops' && (
            <path
              d="M53 75C55.5 71.5 58 71.5 60 74C62 76.5 64.5 76.5 67 73"
              fill="none"
              stroke="#5A2B26"
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}
        </g>
      </motion.g>

      {/* Happy sparkle bursts */}
      {expression === 'happy' && (
        <g>
          <path d="M16 24l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#FFC800" />
          <path d="M103 20l1.6 4.2 4.2 1.6-4.2 1.6-1.6 4.2-1.6-4.2-4.2-1.6 4.2-1.6z" fill="#58CC02" />
          <path d="M105 74l1.3 3.2 3.2 1.3-3.2 1.3-1.3 3.2-1.3-3.2-3.2-1.3 3.2-1.3z" fill="#1CB0F6" />
        </g>
      )}

      {/* Oops sweat drop */}
      {expression === 'oops' && (
        <path
          d="M91 34C95 39 95.5 44 91 44C86.5 44 87 39 91 34Z"
          fill="#1CB0F6"
          stroke="#FFFFFF"
          strokeWidth="1.2"
        />
      )}
    </svg>
  );
};

export interface CastCharacterProps {
  characterId?: CastId;
  accent?: ToeicAccent;
  speaker?: string;
  seed?: string;
  size?: number;
  variant?: 'bust' | 'avatar';
  speaking?: boolean;
  mood?: CastMood;
  expression?: CastExpression;
  showLabel?: boolean;
  showAccentBadge?: boolean;
  interactive?: boolean;
  animateIdle?: boolean;
  tipText?: string;
  className?: string;
}

export const CastCharacter: React.FC<CastCharacterProps> = ({
  characterId,
  accent,
  speaker,
  seed,
  size = 64,
  variant = 'avatar',
  speaking = false,
  mood,
  expression,
  showLabel = true,
  showAccentBadge = true,
  interactive = false,
  animateIdle = true,
  tipText,
  className = '',
}) => {
  const member = resolveCastMember({ characterId, speaker, accent, seed });
  const prefersReducedMotion = Boolean(useReducedMotion());
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const exprTimerRef = useRef<number | null>(null);
  const [bubble, setBubble] = useState<string | null>(null);
  const [anchor, setAnchor] = useState<ViewportBubbleAnchor | null>(null);
  const [bounceKey, setBounceKey] = useState(0);
  const [tapExpression, setTapExpression] = useState<CastExpression | null>(null);
  const [blinking, setBlinking] = useState(false);
  const [mouthFrame, setMouthFrame] = useState<0 | 1 | 2>(0);

  const baseExpression = expression ?? normalizeExpression(mood, speaking);
  const effectiveExpression: CastExpression = speaking
    ? 'speaking'
    : tapExpression ?? baseExpression;

  // Automatic natural eye blinking (3–5s random interval, 140ms close)
  useEffect(() => {
    if (prefersReducedMotion || effectiveExpression === 'happy') {
      setBlinking(false);
      return undefined;
    }

    let cancelled = false;
    let blinkTimeout: number | undefined;
    let reopenTimeout: number | undefined;

    const scheduleBlink = () => {
      const delay = 3000 + Math.floor(Math.random() * 2000);
      blinkTimeout = window.setTimeout(() => {
        if (cancelled) return;
        setBlinking(true);
        reopenTimeout = window.setTimeout(() => {
          if (cancelled) return;
          setBlinking(false);
          scheduleBlink();
        }, 140);
      }, delay);
    };

    scheduleBlink();
    return () => {
      cancelled = true;
      if (blinkTimeout !== undefined) window.clearTimeout(blinkTimeout);
      if (reopenTimeout !== undefined) window.clearTimeout(reopenTimeout);
    };
  }, [prefersReducedMotion, effectiveExpression]);

  // 3-frame lip-sync cycle strictly while speaking
  useEffect(() => {
    if (effectiveExpression !== 'speaking' || prefersReducedMotion) {
      setMouthFrame(0);
      return undefined;
    }
    let idx = 0;
    const sequence: Array<0 | 1 | 2> = [1, 2, 1, 0, 2, 1];
    setMouthFrame(sequence[0]);
    const interval = window.setInterval(() => {
      idx = (idx + 1) % sequence.length;
      setMouthFrame(sequence[idx]);
    }, 135);
    return () => window.clearInterval(interval);
  }, [effectiveExpression, prefersReducedMotion]);

  useEffect(() => {
    if (!bubble) return undefined;
    const closeOnScroll = () => setBubble(null);
    window.addEventListener('scroll', closeOnScroll, { passive: true });
    return () => window.removeEventListener('scroll', closeOnScroll);
  }, [bubble]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (exprTimerRef.current !== null) window.clearTimeout(exprTimerRef.current);
    };
  }, []);

  const handleTap = (e: React.MouseEvent) => {
    if (!interactive) return;
    e.stopPropagation();
    setBounceKey((k) => k + 1);
    setTapExpression((prev) => (prev === 'happy' ? 'curious' : 'happy'));
    // Kenji quick blink on tap
    if (member.id === 'kenji-us' && !prefersReducedMotion) {
      setBlinking(true);
      window.setTimeout(() => setBlinking(false), 120);
      window.setTimeout(() => setBlinking(true), 220);
      window.setTimeout(() => setBlinking(false), 340);
    }
    if (exprTimerRef.current !== null) window.clearTimeout(exprTimerRef.current);
    exprTimerRef.current = window.setTimeout(() => setTapExpression(null), 950);

    try {
      sfx.playTileTap();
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
    setBubble(tipText ?? CAST_TIPS[member.id]);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setBubble(null), 3200);
  };

  const getMotionProps = () => {
    if (prefersReducedMotion) {
      return {
        animate: { scale: 1, y: 0, rotate: 0 },
        transition: { duration: 0.15 },
      };
    }
    if (bounceKey > 0 && tapExpression) {
      if (member.id === 'maya-au') {
        return {
          animate: { scale: [1, 1.1, 0.96, 1], y: [0, -10, 0] },
          transition: { duration: 0.42, ease: 'easeOut' as const },
        };
      }
      if (member.id === 'claire-uk') {
        return {
          animate: { scale: [1, 1.06, 1], y: [0, -3, 1, -2, 0] },
          transition: { duration: 0.4, ease: 'easeOut' as const },
        };
      }
      return {
        animate: { scale: [1, 1.1, 0.96, 1], y: [0, -6, 0] },
        transition: { duration: 0.34, ease: 'easeOut' as const },
      };
    }
    if (effectiveExpression === 'speaking') {
      return {
        animate: { scale: [1, 1.035, 1], y: [0, -2, 0] },
        transition: { duration: 0.62, repeat: Infinity, ease: 'easeInOut' as const },
      };
    }
    if (effectiveExpression === 'happy') {
      if (member.id === 'maya-au') {
        return {
          animate: { scale: [1, 1.08, 1], y: [0, -9, 0] },
          transition: { duration: 0.52, repeat: 1, ease: 'easeOut' as const },
        };
      }
      return {
        animate: { scale: [1, 1.06, 1], y: [0, -6, 0] },
        transition: { duration: 0.5, repeat: 1, ease: 'easeOut' as const },
      };
    }
    if (effectiveExpression === 'oops') {
      return {
        animate: { rotate: [0, -5, 5, -2.5, 0] },
        transition: { duration: 0.42, ease: 'easeInOut' as const },
      };
    }
    if (animateIdle) {
      return {
        animate: { scale: [1, 1.018, 1], y: [0, -1.2, 0] },
        transition: { duration: 3.1, repeat: Infinity, ease: 'easeInOut' as const },
      };
    }
    return {
      animate: { scale: 1, y: 0 },
      transition: { duration: 0.2 },
    };
  };

  const motionProps = getMotionProps();
  const isBust = variant === 'bust';
  const widthPx = size;
  const heightPx = isBust ? Math.round(size * 1.1) : size;

  const graphic = (
    <div className="relative inline-flex items-center justify-center">
      {effectiveExpression === 'speaking' && !prefersReducedMotion && (
        <motion.span
          data-testid="speaking-halo"
          aria-hidden="true"
          initial={{ scale: 0.95, opacity: 0.55 }}
          animate={{ scale: [0.98, 1.16, 0.98], opacity: [0.55, 0, 0.55] }}
          transition={{ duration: 1.05, repeat: Infinity, ease: 'easeOut' }}
          className="pointer-events-none absolute inset-1 rounded-full"
          style={{ border: `3px solid ${member.color}` }}
        />
      )}

      <motion.div
        key={`${effectiveExpression}-${bounceKey}`}
        animate={motionProps.animate}
        transition={motionProps.transition}
        className={
          isBust
            ? 'relative select-none'
            : 'relative rounded-full bg-white p-0.5 select-none dark:bg-[#1B2B32]'
        }
        style={{
          width: widthPx,
          height: heightPx,
          boxShadow: isBust
            ? undefined
            : effectiveExpression === 'speaking'
              ? `0 0 0 3px ${member.color}, 0 0 0 6px ${member.bgSoft}`
              : effectiveExpression === 'happy'
                ? '0 0 0 3px #58CC02, 0 0 0 6px #D7FFB8'
                : effectiveExpression === 'oops'
                  ? '0 0 0 3px #FF4B4B, 0 0 0 6px #FFDFE0'
                  : `0 0 0 2px ${member.bgSoft}`,
        }}
      >
        <CastCharacterSvg
          member={member}
          expression={effectiveExpression}
          variant={variant}
          blinking={blinking}
          mouthFrame={mouthFrame}
          reducedMotion={prefersReducedMotion}
          tapCount={bounceKey}
        />
        {showAccentBadge && (
          <span
            className={`absolute rounded-full border-2 border-white px-1.5 py-0.5 text-[9px] font-black uppercase leading-none text-white shadow-sm ${
              isBust ? 'bottom-1.5 right-0' : '-bottom-1 -right-1'
            }`}
            style={{ backgroundColor: member.color }}
          >
            {member.accent}
          </span>
        )}
      </motion.div>
    </div>
  );

  return (
    <div
      ref={triggerRef}
      data-character-id={member.id}
      data-expression={effectiveExpression}
      data-speaking={effectiveExpression === 'speaking' ? 'true' : 'false'}
      className={`inline-flex flex-col items-center gap-1 ${className}`}
    >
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
          aria-label={`Personnage ${member.name} (${member.accent})`}
          className={`cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1CB0F6] ${
            isBust ? 'rounded-2xl' : 'rounded-full'
          }`}
        >
          {graphic}
        </button>
      ) : (
        graphic
      )}

      {showLabel && (
        <span className="text-[11px] font-extrabold leading-none text-[#3C3C3C] dark:text-slate-200">
          {member.name}
        </span>
      )}
    </div>
  );
};
