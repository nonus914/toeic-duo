export type ToeicPart = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type EtsThemeId =
  | 'foundations'
  | 'corporate-dev'
  | 'dining-out'
  | 'entertainment'
  | 'finance-budgeting'
  | 'general-business'
  | 'health'
  | 'housing-property'
  | 'manufacturing'
  | 'offices'
  | 'personnel'
  | 'purchasing'
  | 'technical-areas'
  | 'travel';

export type GrammarTag =
  | 'word-form'
  | 'tense'
  | 'agreement'
  | 'passive'
  | 'preposition'
  | 'connector'
  | 'gerund-infinitive'
  | 'pronoun'
  | 'relative-clause'
  | 'adjective-ed-ing'
  | 'collocation'
  | 'inversion-subjunctive';

export interface ToeicSpeakerLine {
  name: string;
  accent: 'US' | 'UK' | 'AU' | 'CA';
  text: string;
}

export interface ToeicAudioSpec {
  audioUrl?: string;
  mp3Url?: string;
  transcript: string;
  speakers?: ToeicSpeakerLine[];
}

export interface ToeicPhotoAttribution {
  url: string;
  alt: string;
  photographerName: string;
  photographerUrl: string;
  unsplashUrl: string;
  downloadLocation?: string;
  ixid?: string;
}

export type ExerciseType =
  | 'tap-what-you-hear'
  | 'interactive-story'
  | 'complete-conversation'
  | 'spot-the-error'
  | 'match-pairs'
  | 'highlight-evidence'
  | 'reorder-blocks'
  | 'quick-true-false'
  | 'translate-sentence'
  | 'fill-gap-tiles'
  | 'type-missing-word'
  | 'synonym-sprint'
  | 'tap-to-speak'
  | 'visual-match';

export type ToeicCharacterId =
  | 'alex-us'
  | 'claire-uk'
  | 'liam-ca'
  | 'maya-au'
  | 'kenji-us'
  | 'sofia-uk';

export interface BaseInteractiveExercise {
  id: string;
  exerciseType: ExerciseType;
  part: ToeicPart;
  theme: EtsThemeId;
  unitId?: EtsThemeId;
  characterId?: ToeicCharacterId;
  grammarTag?: GrammarTag;
  voice?: string;
  translationFr?: string;
  explanationFr: string;
  sourceQuestionId?: string;
}

export interface TapWhatYouHearExercise extends BaseInteractiveExercise {
  exerciseType: 'tap-what-you-hear';
  promptFr: string;
  sentence: string;
  words: string[];
  distractors: string[];
  translationFr: string;
  accent: 'US' | 'UK' | 'CA' | 'AU';
  audioUrl?: string;
  glossary?: Record<string, string>;
}

export interface StoryBubble {
  speaker: string;
  accent: 'US' | 'UK' | 'CA' | 'AU';
  side: 'left' | 'right';
  text: string;
  audioUrl?: string;
}

export interface StoryQuestion {
  afterBubbleIndex: number;
  promptFr: string;
  choices: string[];
  correctIndex: number;
  explanationFr: string;
}

export interface InteractiveStoryExercise extends BaseInteractiveExercise {
  exerciseType: 'interactive-story';
  titleFr: string;
  contextFr: string;
  bubbles: StoryBubble[];
  glossary: Record<string, string>;
  questions: StoryQuestion[];
}

export interface CompleteConversationExercise extends BaseInteractiveExercise {
  exerciseType: 'complete-conversation';
  speaker: string;
  accent: 'US' | 'UK' | 'CA' | 'AU';
  incomingText: string;
  audioUrl?: string;
  glossary?: Record<string, string>;
  choices: string[];
  correctIndex: number;
}

export interface SpotTheErrorExercise extends BaseInteractiveExercise {
  exerciseType: 'spot-the-error';
  promptFr: string;
  segments: [string, string, string, string];
  errorIndex: 0 | 1 | 2 | 3;
  correctedSegment: string;
}

export interface MatchPairsExercise extends BaseInteractiveExercise {
  exerciseType: 'match-pairs';
  promptFr: string;
  pairs: Array<{ id: string; left: string; right: string }>;
}

export interface HighlightEvidenceExercise extends BaseInteractiveExercise {
  exerciseType: 'highlight-evidence';
  docTitle: string;
  docType: 'email' | 'memo' | 'notice';
  questionFr: string;
  sentences: string[];
  correctSentenceIndex: number;
  glossary?: Record<string, string>;
}

export interface ReorderBlocksExercise extends BaseInteractiveExercise {
  exerciseType: 'reorder-blocks';
  promptFr: string;
  blocks: string[];
  correctOrder: number[];
  translationFr: string;
}

export interface QuickTrueFalseExercise extends BaseInteractiveExercise {
  exerciseType: 'quick-true-false';
  statement: string;
  statementFr?: string;
  isTrue: boolean;
  visualId?: string;
  audioUrl?: string;
  accent?: 'US' | 'UK' | 'CA' | 'AU';
}

export interface TranslateSentenceExercise extends BaseInteractiveExercise {
  exerciseType: 'translate-sentence';
  direction: 'en-to-fr' | 'fr-to-en';
  promptFr: string;
  sourceSentence: string;
  targetWords: string[];
  distractors: string[];
  translationFr: string;
  accent: 'US' | 'UK' | 'CA' | 'AU';
  audioUrl?: string;
  glossary?: Record<string, string>;
}

export interface FillGapTilesExercise extends BaseInteractiveExercise {
  exerciseType: 'fill-gap-tiles';
  promptFr: string;
  sentenceWithGap: string;
  choices: string[];
  correctIndex: number;
  translationFr: string;
  accent: 'US' | 'UK' | 'CA' | 'AU';
  glossary?: Record<string, string>;
}

export interface TypeMissingWordExercise extends BaseInteractiveExercise {
  exerciseType: 'type-missing-word';
  promptFr: string;
  sentenceWithGap: string;
  missingWord: string;
  acceptedAnswers?: string[];
  hintFr: string;
  translationFr: string;
  accent: 'US' | 'UK' | 'CA' | 'AU';
  glossary?: Record<string, string>;
}

export interface SynonymSprintChoice {
  word: string;
  hintFr?: string;
  icon?: string;
}

export interface SynonymSprintExercise extends BaseInteractiveExercise {
  exerciseType: 'synonym-sprint';
  mode: 'synonym' | 'odd-one-out';
  promptFr: string;
  targetWord: string;
  contextSentence?: string;
  choices: SynonymSprintChoice[];
  correctIndex: number;
  translationFr: string;
  accent: 'US' | 'UK' | 'CA' | 'AU';
}

export interface TapToSpeakExercise extends BaseInteractiveExercise {
  exerciseType: 'tap-to-speak';
  promptFr: string;
  sentence: string;
  translationFr: string;
  accent: 'US' | 'UK' | 'CA' | 'AU';
  audioUrl?: string;
  glossary?: Record<string, string>;
  distractors?: string[];
}

export interface VisualMatchChoice {
  label: string;
  illustration: string;
}

export interface VisualMatchExercise extends BaseInteractiveExercise {
  exerciseType: 'visual-match';
  promptFr: string;
  targetWord: string;
  accent: 'US' | 'UK' | 'CA' | 'AU';
  audioUrl?: string;
  glossary?: Record<string, string>;
  choices: [VisualMatchChoice, VisualMatchChoice, VisualMatchChoice, VisualMatchChoice];
  correctIndex: 0 | 1 | 2 | 3;
  translationFr: string;
}

export type PolymorphicExercise =
  | TapWhatYouHearExercise
  | InteractiveStoryExercise
  | CompleteConversationExercise
  | SpotTheErrorExercise
  | MatchPairsExercise
  | HighlightEvidenceExercise
  | ReorderBlocksExercise
  | QuickTrueFalseExercise
  | TranslateSentenceExercise
  | FillGapTilesExercise
  | TypeMissingWordExercise
  | SynonymSprintExercise
  | TapToSpeakExercise
  | VisualMatchExercise;

export interface ToeicQuestion {
  id: string;
  part: ToeicPart;
  theme: EtsThemeId;
  exerciseType?: ExerciseType;
  prompt?: string;
  choices: string[];
  correctIndex: number;
  grammarTag?: GrammarTag;
  translationFr?: string;
  explanationFr: string;
  audio?: ToeicAudioSpec;
  visualId?: string;
  photo?: ToeicPhotoAttribution;
}

export type ToeicDocumentType =
  | 'email'
  | 'memo'
  | 'article'
  | 'notice'
  | 'chat'
  | 'form'
  | 'schedule'
  | 'invoice';

export type ToeicDocTemplate =
  | 'email'
  | 'slack'
  | 'invoice'
  | 'boarding-pass'
  | 'job-notice';

export interface ToeicDocument {
  id: string;
  title: string;
  type: ToeicDocumentType;
  docType?: ToeicDocTemplate;
  content: string;
}

export interface ToeicPassageGroup {
  groupId: string;
  part: ToeicPart;
  theme: EtsThemeId;
  preReadSeconds?: number;
  audio?: ToeicAudioSpec;
  visualId?: string;
  documents?: ToeicDocument[];
  questions: ToeicQuestion[];
}

export interface PathNode {
  id: string;
  theme: EtsThemeId;
  unitId?: EtsThemeId;
  index: number;
  title: string;
  part: ToeicPart | 'mixed';
  kind: 'drill' | 'boss';
  questionIds: string[];
}

export interface PathUnit {
  theme: EtsThemeId;
  unitId?: EtsThemeId;
  title: string;
  titleFr: string;
  cefrTier?: 'A2/B1' | 'B1/B2' | 'B2/C1';
  color: string;
  shadowColor: string;
  descriptionFr: string;
  nodes: PathNode[];
}

export type MiloMood = 'idle' | 'speaking' | 'happy' | 'celebrate' | 'thinking' | 'oops';

export type SessionMode = 'path' | 'drill' | 'hub' | 'exam';

export type AppTab = 'path' | 'courses' | 'vocab' | 'hub' | 'exam';

export type ThemePreference = 'system' | 'light' | 'dark';

export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface EtsThemeMeta {
  id: EtsThemeId;
  title: string;
  titleFr: string;
  color: string;
  shadowColor: string;
  descriptionFr: string;
}

export const ETS_THEMES: readonly EtsThemeMeta[] = [
  {
    id: 'general-business',
    title: 'General Business',
    titleFr: 'Affaires générales',
    color: '#58CC02',
    shadowColor: '#46A302',
    descriptionFr: 'Contrats, négociations, ventes, marketing et réunions.',
  },
  {
    id: 'offices',
    title: 'Offices',
    titleFr: 'Vie de bureau',
    color: '#1CB0F6',
    shadowColor: '#1899D6',
    descriptionFr: 'Procédures internes, équipements, plannings et courriers.',
  },
  {
    id: 'personnel',
    title: 'Personnel',
    titleFr: 'Ressources humaines',
    color: '#FF9600',
    shadowColor: '#E07B00',
    descriptionFr: 'Recrutement, entretiens, promotions, formations et avantages.',
  },
  {
    id: 'purchasing',
    title: 'Purchasing',
    titleFr: 'Achats & commandes',
    color: '#CE82FF',
    shadowColor: '#A55EEA',
    descriptionFr: 'Commandes, devis, livraisons, fournisseurs et facturation.',
  },
  {
    id: 'travel',
    title: 'Travel',
    titleFr: 'Voyages d’affaires',
    color: '#00CD9C',
    shadowColor: '#00A881',
    descriptionFr: 'Vols, hôtels, locations, itinéraires et retards.',
  },
  {
    id: 'dining-out',
    title: 'Dining Out',
    titleFr: 'Restauration',
    color: '#FF9600',
    shadowColor: '#E07B00',
    descriptionFr: 'Réservations, déjeuners d’affaires, menus et banquets.',
  },
  {
    id: 'finance-budgeting',
    title: 'Finance & Budgeting',
    titleFr: 'Finance & budget',
    color: '#58CC02',
    shadowColor: '#46A302',
    descriptionFr: 'Budgets, bilans, investissements, banque et comptabilité.',
  },
  {
    id: 'corporate-dev',
    title: 'Corporate Development',
    titleFr: 'Développement d’entreprise',
    color: '#1CB0F6',
    shadowColor: '#1899D6',
    descriptionFr: 'Fusions, stratégie, recherche et croissance internationale.',
  },
  {
    id: 'manufacturing',
    title: 'Manufacturing',
    titleFr: 'Production & industrie',
    color: '#FF4B4B',
    shadowColor: '#D93636',
    descriptionFr: 'Chaînes d’assemblage, contrôle qualité, stocks et sécurité.',
  },
  {
    id: 'technical-areas',
    title: 'Technical Areas',
    titleFr: 'Technologies & IT',
    color: '#1CB0F6',
    shadowColor: '#1899D6',
    descriptionFr: 'Logiciels, cybersécurité, maintenance et supports techniques.',
  },
  {
    id: 'housing-property',
    title: 'Housing & Property',
    titleFr: 'Immobilier & locaux',
    color: '#CE82FF',
    shadowColor: '#A55EEA',
    descriptionFr: 'Baux, déménagements, rénovations et gestion d’immeubles.',
  },
  {
    id: 'health',
    title: 'Health',
    titleFr: 'Santé & bien-être',
    color: '#00CD9C',
    shadowColor: '#00A881',
    descriptionFr: 'Assurances, rendez-vous médicaux, ergonomie et prévention.',
  },
  {
    id: 'entertainment',
    title: 'Entertainment',
    titleFr: 'Événements & culture',
    color: '#FF9600',
    shadowColor: '#E07B00',
    descriptionFr: 'Conférences, expositions, concerts, musées et médias.',
  },
] as const;

export interface GrammarTagMeta {
  id: GrammarTag;
  labelFr: string;
  shortFr: string;
  descriptionFr: string;
}

export const GRAMMAR_TAGS: readonly GrammarTagMeta[] = [
  {
    id: 'word-form',
    labelFr: 'Nature des mots (Word Form)',
    shortFr: 'Word form',
    descriptionFr: 'Choisir entre nom, verbe, adjectif ou adverbe selon la structure.',
  },
  {
    id: 'tense',
    labelFr: 'Temps verbaux',
    shortFr: 'Temps',
    descriptionFr: 'Concordance des temps, marqueurs temporels et aspects.',
  },
  {
    id: 'agreement',
    labelFr: 'Accord sujet-verbe',
    shortFr: 'Accord',
    descriptionFr: 'Singulier/pluriel avec sujets complexes et expressions de quantité.',
  },
  {
    id: 'passive',
    labelFr: 'Voix passive',
    shortFr: 'Passif',
    descriptionFr: 'Distinguer actif et passif selon la présence d’un complément d’objet.',
  },
  {
    id: 'preposition',
    labelFr: 'Prépositions',
    shortFr: 'Prépositions',
    descriptionFr: 'Prépositions de temps, de lieu et locutions figées.',
  },
  {
    id: 'connector',
    labelFr: 'Connecteurs logiques',
    shortFr: 'Connecteurs',
    descriptionFr: 'Conjonctions vs prépositions/adverbes (although vs despite).',
  },
  {
    id: 'gerund-infinitive',
    labelFr: 'Gérondif & infinitif',
    shortFr: 'V-ing / to V',
    descriptionFr: 'Structures verbales suivies de -ing, to + BV ou base verbale.',
  },
  {
    id: 'pronoun',
    labelFr: 'Pronoms & déterminants',
    shortFr: 'Pronoms',
    descriptionFr: 'Sujet, objet, possessif, réfléchi et pronoms indéfinis.',
  },
  {
    id: 'relative-clause',
    labelFr: 'Propositions relatives',
    shortFr: 'Relatives',
    descriptionFr: 'who, whom, whose, which, that, where et clauses réduites.',
  },
  {
    id: 'adjective-ed-ing',
    labelFr: 'Adjectifs -ed / -ing',
    shortFr: '-ed / -ing',
    descriptionFr: 'Participe passé (ressenti) vs participe présent (cause).',
  },
  {
    id: 'collocation',
    labelFr: 'Collocations & vocabulaire',
    shortFr: 'Collocations',
    descriptionFr: 'Associations lexicales professionnelles et faux-amis fréquents.',
  },
  {
    id: 'inversion-subjunctive',
    labelFr: 'Inversion & subjonctif',
    shortFr: 'Inversion',
    descriptionFr: 'Should-inversion, conditionnels formels et subjonctif mandatif.',
  },
] as const;

export type FsrsCardState = 'new' | 'learning' | 'review' | 'relearning';

export interface CardRecord {
  questionId: string;
  part: ToeicPart;
  theme: EtsThemeId;
  grammarTag?: GrammarTag;
  state: FsrsCardState;
  due: number; // epoch ms
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  learningSteps: number;
  reps: number;
  lapses: number;
  lastReview?: number; // epoch ms
  isLeech: boolean;
  suspended: boolean;
  /** Serialized native ts-fsrs card payload for lossless round-tripping */
  fsrsData?: Record<string, unknown>;
}

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export interface ReviewRecord {
  id?: number;
  questionId: string;
  part: ToeicPart;
  grammarTag?: GrammarTag;
  theme: EtsThemeId;
  mode: SessionMode;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  rating: ReviewRating;
  responseTimeMs: number;
  usedHint: boolean;
  reviewedAt: number; // epoch ms
}

export interface SessionRecord {
  id?: number;
  mode: SessionMode;
  status: 'in_progress' | 'completed' | 'abandoned';
  title?: string;
  part?: ToeicPart | 'mixed';
  theme?: EtsThemeId;
  questionIds: string[];
  answers: Record<string, number>;
  correctCount: number;
  totalCount: number;
  xpEarned: number;
  listeningScore?: number;
  readingScore?: number;
  totalScore?: number;
  cefrLevel?: CefrLevel;
  startedAt: number;
  completedAt?: number;
}

export interface ExplainCacheRecord {
  cacheKey: string; // `${questionId}::${selectedIndex}`
  questionId: string;
  selectedIndex: number;
  explanationMd: string;
  model: string;
  source: 'api' | 'cache' | 'offline';
  createdAt: number;
}

export type ChestRewardType = 'streak-freeze' | 'xp-boost' | 'shield-heart';

export type DailyQuestId = 'path-module' | 'tsl-vocab' | 'blitz-or-flawless';

export interface DailyQuestItem {
  id: DailyQuestId;
  titleFr: string;
  target: number;
  progress: number;
  completed: boolean;
}

export interface DailyQuestsRecord {
  date: string; // YYYY-MM-DD local
  quests: DailyQuestItem[];
  allCompletedBonusClaimed: boolean;
  updatedAt: number;
}

export interface ToeicStoryLine {
  id: string;
  speakerId: ToeicCharacterId;
  side: 'left' | 'right';
  accent: 'US' | 'UK' | 'CA' | 'AU';
  voice: string;
  text: string;
  translationFr: string;
  audioUrl: string;
}

export interface ToeicStoryQuestion {
  afterLineIndex: number;
  kind: 'mcq' | 'missing-word' | 'next-line';
  promptFr: string;
  choices: string[];
  correctIndex: number;
  translationFr: string;
  explanationFr: string;
}

export interface ToeicStory {
  id: string;
  unitId: EtsThemeId;
  titleFr: string;
  subtitleFr: string;
  illustration: string;
  cefrLevel: 'A2/B1' | 'B1/B2' | 'B2/C1';
  cast: [ToeicCharacterId, ToeicCharacterId];
  glossary: Record<string, string>;
  lines: ToeicStoryLine[];
  questions: ToeicStoryQuestion[];
}

export interface DailyActivityRecord {
  date: string; // YYYY-MM-DD local
  xpEarned: number;
  questionsAnswered: number;
  frozenUsed?: boolean;
}

export interface DailyRoutineProgress {
  date: string; // YYYY-MM-DD local
  vocabReviewed: number;
  pathLessonsCompleted: number;
  fsrsReviewed: number;
  bonusClaimed: boolean;
}

export interface UserStatsRecord {
  id: 'singleton';
  xpTotal: number;
  xpToday: number;
  dailyGoalXp: number;
  streakDays: number;
  lastActiveDate: string; // YYYY-MM-DD local
  themePreference: ThemePreference;
  sfxEnabled: boolean;
  apiToken: string;
  completedNodes: Record<string, number>; // nodeId -> best scorePct
  completedCourseIds?: string[]; // course chapter IDs marked read
  completedStoryIds?: string[]; // TOEIC story IDs completed
  unlockedThemes: EtsThemeId[];
  unlockedUnits?: EtsThemeId[];
  dailyRoutine?: DailyRoutineProgress;
  streakFreezes?: number;
  xpBoostUntil?: number | null;
  shieldHearts?: number;
  openedChests?: Record<string, ChestRewardType>;
  examDate?: string | null;
  lastFreezeToastDate?: string | null;
  muteSpeakingUntil?: number | null;
  storagePersisted: boolean;
  updatedAt: number;
}

export interface ExamAttemptProgress {
  sessionId: number;
  section: 'listening' | 'reading';
  currentIndex: number;
  answers: Record<string, number>;
  flaggedIds: string[];
  listeningCompleted: boolean;
  readingRemainingSec: number;
  startedAt: number;
  updatedAt: number;
}

export interface ExplainResponse {
  explanationMd: string;
  model: string;
  source: 'api' | 'cache' | 'offline';
  cachedAt?: number;
  error?: string;
}

export interface GrammarMasteryStat {
  tag: GrammarTag;
  labelFr: string;
  shortFr: string;
  totalReviews: number;
  correctReviews: number;
  accuracyPct: number;
  dueCount: number;
  leechCount: number;
}

export interface PartAccuracyStat {
  part: ToeicPart;
  totalReviews: number;
  correctReviews: number;
  accuracyPct: number;
}

export type VocabStatus = 'unknown' | 'review' | 'known';

export interface VocabStatusRecord {
  wordId: string;
  status: VocabStatus;
  updatedAt: number;
}

export interface VocabPlaylistRecord {
  id: string;
  name: string;
  color?: string;
  wordIds: string[];
  createdAt: number;
  updatedAt: number;
}

export type GrammarBlitzBankId = 'tenses' | 'connectors';

export interface GrammarBlitzHistoryRecord {
  questionId: string;
  bank: GrammarBlitzBankId;
  seenCount: number;
  correctCount: number;
  lastCorrect: boolean;
  lastSeenAt: number;
}

export interface GrammarBlitzQuestion extends ToeicQuestion {
  subTopic: string;
  translationFr: string;
}
