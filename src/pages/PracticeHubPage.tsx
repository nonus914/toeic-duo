import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  Flame,
  Headphones,
  Image as ImageIcon,
  MessageSquare,
  Mic,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Type,
  Zap,
} from 'lucide-react';
import {
  getDueCards,
  getGrammarMastery,
  getLeechCards,
  getPartAccuracyStats,
  setCardSuspended,
} from '../engine/fsrs';
import { getPartQuestionCounts, loadAllContent } from '../services/contentLoader';
import { getGrammarBlitzProgress } from '../services/grammarBlitzLoader';
import { loadTslVocab } from '../services/vocabLoader';
import { loadToeicStories } from '../services/storiesLoader';
import {
  GRAMMAR_TAGS,
  type CardRecord,
  type GrammarBlitzBankId,
  type GrammarMasteryStat,
  type GrammarTag,
  type PartAccuracyStat,
  type ToeicPart,
  type ToeicQuestion,
  type ToeicStory,
  type UserStatsRecord,
} from '../types/toeic';
import { TopAppBar } from '../components/ui/TopAppBar';
import {
  BusinessIllustration,
  type BusinessIllustrationName,
} from '../components/ui/BusinessIllustration';
import { ProgressBar } from '../components/ui/ProgressBar';
import { MiloMascot } from '../components/ui/MiloMascot';

export interface PracticeHubPageProps {
  userStats: UserStatsRecord | null;
  onStartDueReview: (questionIds: string[]) => void;
  onStartDailyMix: () => void;
  onStartFoundationsBlitz: () => void;
  onStartBlitzPart5: () => void;
  onStartGrammarBlitz: (bank: GrammarBlitzBankId, timed: boolean) => void;
  onStartPreReadSim: () => void;
  onStartSpeakingChallenge?: () => void;
  onStartStory?: (story: ToeicStory) => void;
  onStartLeechDrill: (questionIds: string[]) => void;
  onStartGrammarDrill: (tag: GrammarTag, labelFr: string) => void;
  onStartPartDrill: (part: ToeicPart) => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
  onRefreshDueCount?: (count: number) => void;
}

const PART_DRILL_CARDS: Array<{
  part: ToeicPart;
  title: string;
  subtitle: string;
  color: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { part: 1, title: 'Part 1 · Photos', subtitle: 'Descriptions audio', color: '#1CB0F6', Icon: ImageIcon },
  { part: 2, title: 'Part 2 · Q-R', subtitle: 'Réponses A/B/C', color: '#14B8A6', Icon: Headphones },
  { part: 3, title: 'Part 3 · Dialogues', subtitle: '2–3 locuteurs', color: '#58CC02', Icon: MessageSquare },
  { part: 4, title: 'Part 4 · Exposés', subtitle: 'Annonces courtes', color: '#A855F7', Icon: Mic },
  { part: 5, title: 'Part 5 · Phrases', subtitle: 'Grammaire express', color: '#FF9600', Icon: Type },
  { part: 6, title: 'Part 6 · Textes', subtitle: 'Textes à trous', color: '#FF4B4B', Icon: FileText },
  { part: 7, title: 'Part 7 · Lecture', subtitle: 'Passages & emails', color: '#EAB308', Icon: BookOpen },
];

const GRAMMAR_LABEL_MAP = new Map<GrammarTag, string>(
  GRAMMAR_TAGS.map((g) => [g.id, g.shortFr]),
);

function getCardExcerpt(
  card: CardRecord,
  qMap: Map<string, ToeicQuestion>,
  vocabMap: Map<string, { word: string; translationFr: string }>,
): string {
  const vocab = vocabMap.get(card.questionId);
  if (vocab) return `${vocab.word} — ${vocab.translationFr}`;

  const q = qMap.get(card.questionId);
  if (q?.prompt && q.prompt.trim().length > 0) {
    return q.prompt.trim();
  }
  if (q?.choices && q.choices[0]) {
    if (card.part === 1) return 'Description de scène professionnelle';
    if (card.part === 2) return 'Question audio rapide (A, B ou C)';
    return q.choices[0];
  }
  return card.part <= 4
    ? `Exercice d’écoute · Part ${card.part}`
    : `Exercice de lecture · Part ${card.part}`;
}

function getCardRuleLabel(
  card: CardRecord,
  vocabMap: Map<string, { word: string; translationFr: string }>,
): string {
  if (vocabMap.has(card.questionId)) return 'Vocabulaire TSL 1.2 · Flashcard';
  const rule = card.grammarTag ? GRAMMAR_LABEL_MAP.get(card.grammarTag) : undefined;
  if (rule) return `${rule} · Part ${card.part}`;
  if (card.part === 1) return 'Observation & audio · Part 1';
  if (card.part === 2) return 'Compréhension orale · Part 2';
  if (card.part === 3) return 'Dialogue pro · Part 3';
  if (card.part === 4) return 'Exposé audio · Part 4';
  return `Compréhension écrite · Part ${card.part}`;
}

export const PracticeHubPage: React.FC<PracticeHubPageProps> = ({
  userStats,
  onStartDueReview,
  onStartDailyMix,
  onStartFoundationsBlitz,
  onStartBlitzPart5,
  onStartGrammarBlitz,
  onStartPreReadSim,
  onStartSpeakingChallenge,
  onStartStory,
  onStartLeechDrill,
  onStartGrammarDrill,
  onStartPartDrill,
  onOpenStats,
  onOpenSettings,
  onRefreshDueCount,
}) => {
  const [dueCards, setDueCards] = useState<CardRecord[]>([]);
  const [trapCards, setTrapCards] = useState<CardRecord[]>([]);
  const [grammarStats, setGrammarStats] = useState<GrammarMasteryStat[]>([]);
  const [partStats, setPartStats] = useState<Map<ToeicPart, PartAccuracyStat>>(new Map());
  const [partCounts, setPartCounts] = useState<Record<ToeicPart, number>>({
    1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0,
  });
  const [questionsMap, setQuestionsMap] = useState<Map<string, ToeicQuestion>>(new Map());
  const [vocabMap, setVocabMap] = useState<Map<string, { word: string; translationFr: string }>>(
    new Map(),
  );
  const [stories, setStories] = useState<ToeicStory[]>([]);
  const [storiesOpen, setStoriesOpen] = useState(false);
  const [partsOpen, setPartsOpen] = useState(false);
  const [grammarOpen, setGrammarOpen] = useState(false);
  const [blitzTimed, setBlitzTimed] = useState(true);
  const [tensesProg, setTensesProg] = useState({ seen: 0, mastered: 0, total: 100 });
  const [connProg, setConnProg] = useState({ seen: 0, mastered: 0, total: 100 });
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [due, leeches, mastery, pStats, pCounts, bundle, vocabBundle, storyList, tp, cp] =
        await Promise.all([
          getDueCards(undefined, Date.now(), 100),
          getLeechCards(),
          getGrammarMastery(),
          getPartAccuracyStats(),
          getPartQuestionCounts(),
          loadAllContent(),
          loadTslVocab(),
          loadToeicStories().catch(() => [] as ToeicStory[]),
          getGrammarBlitzProgress('tenses'),
          getGrammarBlitzProgress('connectors'),
        ]);
      setStories(storyList);
      setTensesProg(tp);
      setConnProg(cp);
      const pMap = new Map<ToeicPart, PartAccuracyStat>();
      for (const s of pStats) pMap.set(s.part, s);
      const vMap = new Map<string, { word: string; translationFr: string }>();
      for (const v of vocabBundle.items) {
        vMap.set(v.id, { word: v.word, translationFr: v.translationFr });
      }
      setDueCards(due);
      setTrapCards(leeches);
      setGrammarStats(mastery);
      setPartStats(pMap);
      setPartCounts(pCounts);
      setQuestionsMap(bundle.questionsById);
      setVocabMap(vMap);
      onRefreshDueCount?.(due.length);
    } finally {
      setLoading(false);
    }
  }, [onRefreshDueCount]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSuspendTrap = async (questionId: string) => {
    await setCardSuspended(questionId, true);
    await loadData();
  };

  const masteredGrammarCount = grammarStats.filter(
    (g) => g.totalReviews > 0 && g.accuracyPct >= 80,
  ).length;
  const completedStoriesCount = (userStats?.completedStoryIds ?? []).length;

  return (
    <div className="mx-auto flex w-full max-w-[430px] flex-col bg-[#F7F9FB] pb-28 dark:bg-[#0E171D]">
      <TopAppBar
        userStats={userStats}
        onOpenStats={onOpenStats}
        onOpenSettings={onOpenSettings}
      />

      <main className="space-y-6 px-4 pt-4">
        {/* Compact Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-2xl font-black tracking-tight text-[#1E293B] dark:text-[#F4F8FB]">
              Révision
            </h1>
            <p className="text-xs font-bold text-[#64748B] dark:text-[#94A8B8]">
              FSRS-7 · 600+ questions · 1 250 mots TSL
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            aria-label="Actualiser les révisions"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 border-b-[3px] border-b-slate-300 bg-white text-slate-500 transition-transform active:translate-y-[2px] active:border-b dark:border-white/[0.08] dark:border-b-[#0A1116] dark:bg-[#16232B] dark:text-[#94A8B8]"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* ZONE 1 — À faire aujourd’hui */}
        <section className="space-y-3">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A8B8]">
            À faire aujourd’hui
          </h2>

          {/* Main FSRS-7 Card */}
          <div className="duo-card space-y-3.5 p-4">
            <div className="flex items-center gap-3.5">
              <MiloMascot
                mood={dueCards.length === 0 ? 'celebrate' : 'thinking'}
                size={68}
                interactive
                hintText={
                  dueCards.length === 0
                    ? 'Zéro carte due ! Lance un Mix Quotidien pour garder le rythme.'
                    : 'La révision FSRS-7 cible exactement les questions que tu risques d’oublier.'
                }
              />
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-black uppercase tracking-wider text-[#1899D6] dark:text-[#38BDF8]">
                  Révision intelligente FSRS-7
                </div>
                {dueCards.length > 0 ? (
                  <>
                    <h3 className="text-xl font-black leading-tight text-[#1E293B] dark:text-[#F4F8FB]">
                      {dueCards.length} carte{dueCards.length > 1 ? 's' : ''} à revoir
                    </h3>
                    <p className="mt-0.5 text-xs font-bold text-[#64748B] dark:text-[#94A8B8]">
                      Erreurs d’exercices et mots TSL programmés aujourd’hui.
                    </p>
                  </>
                ) : (
                  <>
                    <h3 className="text-xl font-black leading-tight text-[#1E293B] dark:text-[#F4F8FB]">
                      Tout est à jour !
                    </h3>
                    <p className="mt-0.5 text-xs font-bold text-[#64748B] dark:text-[#94A8B8]">
                      Enchaîne un Mix Quotidien pioché dans les 14 chapitres.
                    </p>
                  </>
                )}
              </div>
            </div>

            {dueCards.length > 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => onStartDueReview(dueCards.slice(0, 15).map((c) => c.questionId))}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-b-[4px] border-[#46A302] bg-[#58CC02] px-4 text-sm font-black uppercase tracking-wider text-white transition-transform active:translate-y-[2px] active:border-b-2"
                >
                  <Play className="h-4 w-4 fill-white" />
                  Lancer la révision ({Math.min(15, dueCards.length)} Q)
                </button>

                <div className="space-y-2">
                  {dueCards.slice(0, 3).map((card) => (
                    <div
                      key={card.questionId}
                      className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-white/[0.08] dark:bg-[#1F303B]"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-black text-[#1E293B] dark:text-[#F4F8FB]">
                          {getCardExcerpt(card, questionsMap, vocabMap)}
                        </div>
                        <div className="text-[10px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                          {getCardRuleLabel(card, vocabMap)}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-black text-[#1899D6] dark:text-[#38BDF8]">
                        {card.lapses > 0 ? `${card.lapses} err.` : 'Due'}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={onStartDailyMix}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-b-[4px] border-[#46A302] bg-[#58CC02] px-4 text-sm font-black uppercase tracking-wider text-white transition-transform active:translate-y-[2px] active:border-b-2"
              >
                <Sparkles className="h-4 w-4" />
                Lancer un Mix Quotidien (10 Q)
              </button>
            )}
          </div>

          {/* 2 compact daily sprints */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onStartBlitzPart5}
              className="duo-card flex min-h-[96px] flex-col items-start justify-between p-3.5 text-left transition-transform active:translate-y-[2px]"
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                  <Zap className="h-4 w-4" />
                </span>
                <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-black text-amber-700 dark:text-amber-300">
                  20 s/Q
                </span>
              </div>
              <div className="min-w-0">
                <div className="text-sm font-black leading-tight text-[#1E293B] dark:text-[#F4F8FB]">
                  Blitz Part 5
                </div>
                <div className="mt-0.5 text-[11px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                  Sprint grammaire
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onStartPreReadSim}
              className="duo-card flex min-h-[96px] flex-col items-start justify-between p-3.5 text-left transition-transform active:translate-y-[2px]"
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
                  <Eye className="h-4 w-4" />
                </span>
                <span className="rounded-md bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] font-black text-sky-700 dark:text-sky-300">
                  8 s
                </span>
              </div>
              <div className="min-w-0">
                <div className="text-sm font-black leading-tight text-[#1E293B] dark:text-[#F4F8FB]">
                  Pre-reading P3/P4
                </div>
                <div className="mt-0.5 text-[11px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                  Lecture rapide
                </div>
              </div>
            </button>
          </div>
        </section>

        {/* ZONE 2 — Modules dédiés */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A8B8]">
              Modules dédiés
            </h2>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-white/[0.08] dark:bg-[#0E171D]">
              <button
                type="button"
                onClick={() => setBlitzTimed(true)}
                className={`rounded-lg px-2.5 py-1 text-[10px] font-black transition-colors ${
                  blitzTimed
                    ? 'border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-white/10 dark:bg-[#1F303B] dark:text-white'
                    : 'border border-transparent text-slate-500 dark:text-[#94A8B8]'
                }`}
              >
                20 s/Q
              </button>
              <button
                type="button"
                onClick={() => setBlitzTimed(false)}
                className={`rounded-lg px-2.5 py-1 text-[10px] font-black transition-colors ${
                  !blitzTimed
                    ? 'border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-white/10 dark:bg-[#1F303B] dark:text-white'
                    : 'border border-transparent text-slate-500 dark:text-[#94A8B8]'
                }`}
              >
                Libre
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {/* Méga-Blitz Temps */}
            <button
              type="button"
              data-testid="hub-mega-blitz-tenses"
              onClick={() => onStartGrammarBlitz('tenses', blitzTimed)}
              className="duo-card flex min-h-[68px] w-full items-center gap-3 p-3.5 text-left transition-transform active:translate-y-[2px]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
                <Clock className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-black leading-tight text-[#1E293B] dark:text-[#F4F8FB]">
                  Méga-Blitz Temps (100 Q)
                </div>
                <div className="mt-0.5 text-[11px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                  15 Q/run · {tensesProg.seen}/100 vues · {tensesProg.mastered} maîtrisées
                </div>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 dark:text-[#64748B]" />
            </button>

            {/* Méga-Blitz Connecteurs */}
            <button
              type="button"
              data-testid="hub-mega-blitz-connectors"
              onClick={() => onStartGrammarBlitz('connectors', blitzTimed)}
              className="duo-card flex min-h-[68px] w-full items-center gap-3 p-3.5 text-left transition-transform active:translate-y-[2px]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <Zap className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-black leading-tight text-[#1E293B] dark:text-[#F4F8FB]">
                  Méga-Blitz Connecteurs (100 Q)
                </div>
                <div className="mt-0.5 text-[11px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                  15 Q/run · {connProg.seen}/100 vues · {connProg.mastered} maîtrisées
                </div>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 dark:text-[#64748B]" />
            </button>

            {/* Stories Pro (collapsible uniform card) */}
            {onStartStory && stories.length > 0 && (
              <div className="duo-card overflow-hidden">
                <button
                  type="button"
                  data-testid="toggle-stories-list"
                  onClick={() => setStoriesOpen((v) => !v)}
                  className="flex min-h-[68px] w-full items-center gap-3 p-3.5 text-left transition-transform active:translate-y-[1px]"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    <MessageSquare className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-black leading-tight text-[#1E293B] dark:text-[#F4F8FB]">
                      Stories Pro (Dialogues)
                    </div>
                    <div className="mt-0.5 text-[11px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                      Part 3/4 · {completedStoriesCount}/{stories.length} complétées
                    </div>
                  </div>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-slate-400 transition-transform dark:text-[#64748B] ${
                      storiesOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {storiesOpen && (
                  <div className="max-h-[300px] space-y-2 overflow-y-auto border-t border-slate-200 p-3 dark:border-white/[0.08]">
                    {stories.map((st) => {
                      const done = (userStats?.completedStoryIds ?? []).includes(st.id);
                      return (
                        <button
                          key={st.id}
                          type="button"
                          data-testid={`story-launch-${st.id}`}
                          onClick={() => onStartStory(st)}
                          className={`flex min-h-[54px] w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-transform active:translate-y-[1px] ${
                            done
                              ? 'border-emerald-500/40 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/35 dark:text-emerald-300'
                              : 'border-slate-200 bg-slate-50 text-[#1E293B] dark:border-white/[0.08] dark:bg-[#1F303B] dark:text-[#F4F8FB]'
                          }`}
                        >
                          <BusinessIllustration
                            name={st.illustration as BusinessIllustrationName}
                            size={34}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-black">{st.titleFr}</div>
                            <div className="truncate text-[10px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                              {st.subtitleFr} · {st.cefrLevel}
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${
                              done
                                ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                            }`}
                          >
                            {done ? 'Fait' : 'Lire'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Défi Prononciation */}
            {onStartSpeakingChallenge && (
              <button
                type="button"
                data-testid="speaking-challenge-button"
                onClick={onStartSpeakingChallenge}
                className="duo-card flex min-h-[68px] w-full items-center gap-3 p-3.5 text-left transition-transform active:translate-y-[2px]"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
                  <Mic className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-black leading-tight text-[#1E293B] dark:text-[#F4F8FB]">
                    Défi Prononciation
                  </div>
                  <div className="mt-0.5 text-[11px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                    Défi vocal · 5 phrases business
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 dark:text-[#64748B]" />
              </button>
            )}

            {/* Sprint Faux Amis & Verbes Irréguliers */}
            <button
              type="button"
              onClick={onStartFoundationsBlitz}
              className="duo-card flex min-h-[68px] w-full items-center gap-3 p-3.5 text-left transition-transform active:translate-y-[2px]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400">
                <Sparkles className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-black leading-tight text-[#1E293B] dark:text-[#F4F8FB]">
                  Sprint Faux Amis &amp; Verbes Irréguliers
                </div>
                <div className="mt-0.5 text-[11px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                  Mode Blitz · 2 min chrono
                </div>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 dark:text-[#64748B]" />
            </button>
          </div>
        </section>

        {/* ZONE 3 — Entraînement à la carte */}
        <section className="space-y-3">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A8B8]">
            Entraînement à la carte
          </h2>

          {/* Accordéon 1 : Par Part TOEIC (Parts 1 à 7) */}
          <div className="duo-card overflow-hidden">
            <button
              type="button"
              data-testid="accordion-parts"
              onClick={() => setPartsOpen((v) => !v)}
              className="flex min-h-[62px] w-full items-center justify-between gap-3 p-4 text-left"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
                  <BookOpen className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-black leading-tight text-[#1E293B] dark:text-[#F4F8FB]">
                    Par Part TOEIC (Parts 1 à 7)
                  </div>
                  <div className="mt-0.5 text-[11px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                    7 formats · mini-sprints 5–10 Q
                  </div>
                </div>
              </div>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-slate-400 transition-transform dark:text-[#64748B] ${
                  partsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {partsOpen && (
              <div className="grid grid-cols-2 gap-2.5 border-t border-slate-200 p-3 dark:border-white/[0.08]">
                {PART_DRILL_CARDS.map(({ part, title, subtitle, color, Icon }) => {
                  const stat = partStats.get(part);
                  const count = partCounts[part] ?? 0;
                  const pct = stat && stat.totalReviews > 0 ? stat.accuracyPct : 0;
                  return (
                    <button
                      key={part}
                      type="button"
                      onClick={() => onStartPartDrill(part)}
                      className={`flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition-transform active:translate-y-[1px] dark:border-white/[0.08] dark:bg-[#1F303B] ${
                        part === 7 ? 'col-span-2' : ''
                      }`}
                    >
                      <div className="flex w-full items-center gap-2.5">
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                          style={{ backgroundColor: `${color}22`, color }}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-black text-[#1E293B] dark:text-[#F4F8FB]">
                            {title}
                          </div>
                          <div className="truncate text-[10px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                            {subtitle}
                          </div>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-black text-[#64748B] dark:text-[#94A8B8]">
                          <span>{count} Q</span>
                          <span>{stat && stat.totalReviews > 0 ? `${pct}%` : '—'}</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#0E171D]">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${pct}%`, backgroundColor: color }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Accordéon 2 : 12 Pièges Grammaticaux */}
          <div className="duo-card overflow-hidden">
            <button
              type="button"
              data-testid="accordion-grammar"
              onClick={() => setGrammarOpen((v) => !v)}
              className="flex min-h-[62px] w-full items-center justify-between gap-3 p-4 text-left"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  <ShieldAlert className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-black leading-tight text-[#1E293B] dark:text-[#F4F8FB]">
                    12 Pièges Grammaticaux
                  </div>
                  <div className="mt-0.5 text-[11px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                    {masteredGrammarCount}/12 maîtrisés · Part 5 &amp; 6
                  </div>
                </div>
              </div>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-slate-400 transition-transform dark:text-[#64748B] ${
                  grammarOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {grammarOpen && (
              <div className="space-y-2 border-t border-slate-200 p-3 dark:border-white/[0.08]">
                {grammarStats.map((stat) => {
                  const isWeak = stat.totalReviews > 0 && stat.accuracyPct < 65;
                  const color =
                    stat.totalReviews === 0
                      ? 'blue'
                      : stat.accuracyPct >= 80
                        ? 'green'
                        : stat.accuracyPct >= 55
                          ? 'orange'
                          : 'red';
                  return (
                    <div
                      key={stat.tag}
                      className={`space-y-2 rounded-xl border p-3 ${
                        isWeak
                          ? 'border-rose-400/50 bg-rose-50 dark:bg-rose-950/30'
                          : 'border-slate-200 bg-slate-50 dark:border-white/[0.08] dark:bg-[#1F303B]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="min-w-0">
                          <h3 className="text-xs font-black leading-snug text-[#1E293B] dark:text-[#F4F8FB]">
                            {stat.labelFr}
                          </h3>
                          <p className="text-[11px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                            {stat.totalReviews > 0
                              ? `${stat.accuracyPct}% réussite (${stat.correctReviews}/${stat.totalReviews})`
                              : 'Non commencé'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onStartGrammarDrill(stat.tag, stat.shortFr)}
                          className="min-h-[36px] shrink-0 rounded-xl border-b-[3px] border-[#46A302] bg-[#58CC02] px-3 text-[11px] font-black text-white active:translate-y-[1px] active:border-b-0"
                        >
                          5 Q
                        </button>
                      </div>
                      <ProgressBar
                        value={stat.totalReviews > 0 ? stat.accuracyPct : 0}
                        color={color}
                        height="sm"
                        label={`Maîtrise ${stat.labelFr}`}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bandeau discret « Mes erreurs récurrentes » */}
          <div className="duo-card space-y-3 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#FF4B4B]" />
                <h3 className="text-xs font-black uppercase tracking-wider text-[#1E293B] dark:text-[#F4F8FB]">
                  Mes erreurs récurrentes
                </h3>
              </div>
              <span className="rounded-full bg-rose-500/15 px-2 py-0.5 font-mono text-[11px] font-black text-[#FF4B4B]">
                {trapCards.length}
              </span>
            </div>

            {trapCards.length === 0 ? (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 dark:bg-emerald-950/35 dark:text-emerald-300">
                <Sparkles className="h-4 w-4 shrink-0 text-[#58CC02]" />
                <span>Aucun piège fréquent pour l’instant. Continue comme ça !</span>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onStartLeechDrill(trapCards.slice(0, 12).map((c) => c.questionId))}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border-b-[4px] border-[#EA2B2B] bg-[#FF4B4B] px-4 text-xs font-black uppercase text-white active:translate-y-[2px] active:border-b-2"
                >
                  <Flame className="h-4 w-4" />
                  Corriger mes erreurs ({Math.min(12, trapCards.length)} Q)
                </button>
                <div className="space-y-2">
                  {trapCards.map((card) => (
                    <div
                      key={card.questionId}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-white/[0.08] dark:bg-[#1F303B]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#FF4B4B]" />
                          <span className="truncate text-xs font-black text-[#1E293B] dark:text-[#F4F8FB]">
                            {getCardExcerpt(card, questionsMap, vocabMap)}
                          </span>
                        </div>
                        <div className="text-[10px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                          {getCardRuleLabel(card, vocabMap)} · {card.lapses} erreurs
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleSuspendTrap(card.questionId)}
                        className="min-h-[34px] shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 text-[10px] font-black text-slate-600 dark:border-white/10 dark:bg-[#16232B] dark:text-[#94A8B8]"
                      >
                        Ignorer
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
