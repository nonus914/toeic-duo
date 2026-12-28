import type { EtsThemeId, PathUnit } from '../types/toeic';
import { isNodeCompleted } from '../engine/pathLock';

export type PathSectionId = 'sec-0' | 'sec-1' | 'sec-2' | 'sec-3';

export interface PathSectionMeta {
  id: PathSectionId;
  badge: string;
  shortLabel: string;
  titleFr: string;
  subtitleFr: string;
  cefr: string;
  color: string;
  shadow: string;
  themes: EtsThemeId[];
}

export interface ChapterMeta {
  sectionId: PathSectionId;
  code: string;
  titleFr: string;
  subtitleFr: string;
  cefr: string;
  courseChapterId: string;
}

export const PATH_SECTIONS: PathSectionMeta[] = [
  {
    id: 'sec-0',
    badge: 'Section 0',
    shortLabel: 'Fondations',
    titleFr: 'Fondations TOEIC',
    subtitleFr: 'Bases A2/B1 pour démarrer sans blocage',
    cefr: 'A2/B1',
    color: '#A855F7',
    shadow: '#7E22CE',
    themes: ['foundations'],
  },
  {
    id: 'sec-1',
    badge: 'Section 1',
    shortLabel: 'Section 1',
    titleFr: 'Fondamentaux & Grammaire clé',
    subtitleFr: 'Vie de bureau, RH, affaires & voix passive',
    cefr: 'A2/B1',
    color: '#58CC02',
    shadow: '#46A302',
    themes: ['offices', 'personnel', 'general-business', 'manufacturing'],
  },
  {
    id: 'sec-2',
    badge: 'Section 2',
    shortLabel: 'Section 2',
    titleFr: 'Voyage, Achats & Logique',
    subtitleFr: 'Prépositions, connecteurs, finance & pronoms',
    cefr: 'B1/B2',
    color: '#1CB0F6',
    shadow: '#1899D6',
    themes: ['travel', 'purchasing', 'finance-budgeting', 'corporate-dev'],
  },
  {
    id: 'sec-3',
    badge: 'Section 3',
    shortLabel: 'Section 3',
    titleFr: 'Maîtrise C1 & Compréhension avancée',
    subtitleFr: 'Relatives, nuances, IT & contexte pro avancé',
    cefr: 'B2/C1',
    color: '#FF9600',
    shadow: '#D97706',
    themes: ['housing-property', 'entertainment', 'dining-out', 'technical-areas', 'health'],
  },
];

export const CHAPTER_META_BY_THEME: Record<EtsThemeId, ChapterMeta> = {
  foundations: {
    sectionId: 'sec-0',
    code: '0.1',
    titleFr: 'Fondations TOEIC : Bases & Réflexes',
    subtitleFr: 'Temps essentiels, mots Wh-, faux amis & verbes irréguliers',
    cefr: 'A2/B1',
    courseChapterId: 'ch-0-1',
  },
  offices: {
    sectionId: 'sec-1',
    code: '1.1',
    titleFr: 'Vie de bureau & Nature des mots',
    subtitleFr: 'Vocabulaire bureau, suffixes & Word Form en Part 5',
    cefr: 'A2/B1',
    courseChapterId: 'ch-1-1',
  },
  personnel: {
    sectionId: 'sec-1',
    code: '1.2',
    titleFr: 'Ressources humaines & Temps verbaux',
    subtitleFr: 'Recrutement, marqueurs temporels & Future Perfect',
    cefr: 'A2/B1',
    courseChapterId: 'ch-1-2',
  },
  'general-business': {
    sectionId: 'sec-1',
    code: '1.3',
    titleFr: 'Affaires générales & Accord sujet-verbe',
    subtitleFr: 'Sujets longs, contrats & expressions de quantité',
    cefr: 'B1',
    courseChapterId: 'ch-1-3',
  },
  manufacturing: {
    sectionId: 'sec-1',
    code: '1.4',
    titleFr: 'Production & Voix passive',
    subtitleFr: 'Scènes industrielles Part 1 & actif/passif en Part 5',
    cefr: 'B1',
    courseChapterId: 'ch-1-4',
  },
  travel: {
    sectionId: 'sec-2',
    code: '2.1',
    titleFr: 'Voyages d’affaires & Prépositions exactes',
    subtitleFr: 'Horaires, déplacements, lieux & Part 2 rapide',
    cefr: 'B1/B2',
    courseChapterId: 'ch-2-1',
  },
  purchasing: {
    sectionId: 'sec-2',
    code: '2.2',
    titleFr: 'Achats & Connecteurs logiques',
    subtitleFr: 'Although vs Despite, Because vs Due to & commandes',
    cefr: 'B1/B2',
    courseChapterId: 'ch-2-2',
  },
  'finance-budgeting': {
    sectionId: 'sec-2',
    code: '2.3',
    titleFr: 'Finance, budget & Gérondif / Infinitif',
    subtitleFr: 'V-ing vs to + BV & lecture de graphiques Part 3',
    cefr: 'B2',
    courseChapterId: 'ch-2-3',
  },
  'corporate-dev': {
    sectionId: 'sec-2',
    code: '2.4',
    titleFr: 'Développement d’entreprise & Pronoms',
    subtitleFr: 'Stratégie, pronoms sujets, objets, possessifs & réfléchis',
    cefr: 'B2',
    courseChapterId: 'ch-2-4',
  },
  'housing-property': {
    sectionId: 'sec-3',
    code: '3.1',
    titleFr: 'Immobilier, locaux & Propositions relatives',
    subtitleFr: 'Baux, rénovations & who, which, whose, where',
    cefr: 'B2/C1',
    courseChapterId: 'ch-3-1',
  },
  entertainment: {
    sectionId: 'sec-3',
    code: '3.2',
    titleFr: 'Événements, culture & Adjectifs -ed / -ing',
    subtitleFr: 'Conférences, salons & distinction ressenti vs cause',
    cefr: 'B2/C1',
    courseChapterId: 'ch-3-2',
  },
  'dining-out': {
    sectionId: 'sec-3',
    code: '3.3',
    titleFr: 'Restauration & Collocations business',
    subtitleFr: 'Réservations, déjeuners pros & tournures figées ETS',
    cefr: 'B2/C1',
    courseChapterId: 'ch-3-3',
  },
  'technical-areas': {
    sectionId: 'sec-3',
    code: '3.4',
    titleFr: 'Technologies, IT & Inversion / Subjonctif',
    subtitleFr: 'Support technique, cybersécurité & structures C1',
    cefr: 'C1',
    courseChapterId: 'ch-3-4',
  },
  health: {
    sectionId: 'sec-3',
    code: '3.5',
    titleFr: 'Santé, bien-être & Compréhension avancée',
    subtitleFr: 'Assurances, prévention & inférences fines Part 7',
    cefr: 'C1',
    courseChapterId: 'ch-3-3',
  },
};

export const STEP_LABELS = [
  '1. Découverte',
  '2. Pratique',
  '3. Pièges ETS',
  '4. Boss du chapitre',
] as const;

export function getSectionForTheme(theme: EtsThemeId): PathSectionMeta {
  const sectionId = CHAPTER_META_BY_THEME[theme]?.sectionId ?? 'sec-1';
  return PATH_SECTIONS.find((s) => s.id === sectionId) ?? PATH_SECTIONS[1];
}

export function orderUnitsBySections(units: PathUnit[]): PathUnit[] {
  const rank = new Map<EtsThemeId, number>();
  let idx = 0;
  for (const sec of PATH_SECTIONS) {
    for (const theme of sec.themes) {
      rank.set(theme, idx);
      idx += 1;
    }
  }
  return [...units].sort(
    (a, b) => (rank.get(a.theme) ?? 999) - (rank.get(b.theme) ?? 999),
  );
}

export function computeSectionProgress(
  sectionId: PathSectionId,
  units: PathUnit[],
  completedNodes: Record<string, number>,
): { done: number; total: number; pct: number } {
  const sec = PATH_SECTIONS.find((s) => s.id === sectionId);
  if (!sec) return { done: 0, total: 0, pct: 0 };
  const themeSet = new Set(sec.themes);
  let done = 0;
  let total = 0;
  for (const unit of units) {
    if (!themeSet.has(unit.theme)) continue;
    for (const node of unit.nodes) {
      total += 1;
      if (isNodeCompleted(completedNodes, node.id)) done += 1;
    }
  }
  return { done, total, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
}
