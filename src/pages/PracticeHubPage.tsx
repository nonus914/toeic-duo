import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  FileText,
  Flame,
  Headphones,
  Image as ImageIcon,
  MessageSquare,
  Mic,
  Play,
  RefreshCw,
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
import { loadTslVocab } from '../services/vocabLoader';
import { loadToeicStories } from '../services/storiesLoader';
import {
  GRAMMAR_TAGS,
  type CardRecord,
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
  shadow: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { part: 1, title: 'Part 1 · Photos', subtitle: 'Descriptions audio', color: '#1CB0F6', shadow: '#1899D6', Icon: ImageIcon },
  { part: 2, title: 'Part 2 · Q-R', subtitle: 'Réponses A/B/C', color: '#00CD9C', shadow: '#00A881', Icon: Headphones },
  { part: 3, title: 'Part 3 · Dialogues', subtitle: '2–3 locuteurs', color: '#58CC02', shadow: '#46A302', Icon: MessageSquare },
  { part: 4, title: 'Part 4 · Exposés', subtitle: 'Annonces courtes', color: '#CE82FF', shadow: '#A560E8', Icon: Mic },
  { part: 5, title: 'Part 5 · Phrases', subtitle: 'Grammaire express', color: '#FF9600', shadow: '#E07B00', Icon: Type },
  { part: 6, title: 'Part 6 · Textes', subtitle: 'Textes à trous', color: '#FF4B4B', shadow: '#EA2B2B', Icon: FileText },
  { part: 7, title: 'Part 7 · Lecture', subtitle: 'Passages & emails', color: '#FFC800', shadow: '#E5A800', Icon: BookOpen },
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
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [due, leeches, mastery, pStats, pCounts, bundle, vocabBundle, storyList] = await Promise.all([
        getDueCards(undefined, Date.now(), 100),
        getLeechCards(),
        getGrammarMastery(),
        getPartAccuracyStats(),
        getPartQuestionCounts(),
        loadAllContent(),
        loadTslVocab(),
        loadToeicStories().catch(() => [] as ToeicStory[]),
      ]);
      setStories(storyList);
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

  return (
    <div className="mx-auto flex w-full max-w-md flex-col bg-white pb-28 dark:bg-[#131F24]">
      <TopAppBar
        userStats={userStats}
        onOpenStats={onOpenStats}
        onOpenSettings={onOpenSettings}
      />

      <main className="space-y-6 px-4 pt-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#3C3C3C] dark:text-white">
              Révision
            </h1>
            <p className="text-xs font-bold text-[#777777] dark:text-slate-400">
              FSRS-7 · 600+ questions · 1 250 mots TSL
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            aria-label="Actualiser les révisions"
            className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#E5E5E5] border-b-[4px] bg-white text-[#777777] active:translate-y-[2px] active:border-b-2 dark:border-[#2B3E47] dark:bg-[#1B2B33] dark:text-slate-200"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* BLOC 1 — Carte Héros Révision Intelligente FSRS-7 */}
        <section className="duo-card overflow-hidden border-[#84D8FF] bg-[#EAF7FF] p-4 space-y-3.5 dark:border-[#2B3E47] dark:bg-[#1B2B33]">
          <div className="flex items-center gap-3.5">
            <MiloMascot
              mood={dueCards.length === 0 ? 'celebrate' : 'thinking'}
              size={76}
              interactive
              hintText={
                dueCards.length === 0
                  ? 'Zéro carte due ! Lance un Mix Quotidien pour garder le rythme.'
                  : 'La révision FSRS-7 cible exactement les questions que tu risques d’oublier.'
              }
            />
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-black uppercase tracking-wider text-[#1899D6]">
                Révision Intelligente FSRS-7
              </div>
              {dueCards.length > 0 ? (
                <>
                  <h2 className="text-xl font-black text-[#3C3C3C] dark:text-white leading-tight">
                    {dueCards.length} carte{dueCards.length > 1 ? 's' : ''} à revoir
                  </h2>
                  <p className="mt-0.5 text-xs font-bold text-[#555555] dark:text-slate-300">
                    Erreurs d’exercices et mots TSL programmés aujourd’hui.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-xl font-black text-[#3C3C3C] dark:text-white leading-tight">
                    Tout est à jour !
                  </h2>
                  <p className="mt-0.5 text-xs font-bold text-[#555555] dark:text-slate-300">
                    Bravo ! Enchaîne un Mix Quotidien dans les 14 unités.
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
                className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border-b-[4px] border-[#46A302] bg-[#58CC02] px-4 text-sm font-black uppercase tracking-wider text-white transition-transform active:translate-y-[2px] active:border-b-2"
              >
                <Play className="h-4 w-4 fill-white" />
                Lancer la révision ({Math.min(15, dueCards.length)} Q)
              </button>

              <div className="space-y-2">
                {dueCards.slice(0, 3).map((card) => (
                  <div
                    key={card.questionId}
                    className="flex items-center justify-between gap-2.5 rounded-xl border-2 border-[#E5E5E5] bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-black text-[#3C3C3C] dark:text-white">
                        {getCardExcerpt(card, questionsMap, vocabMap)}
                      </div>
                      <div className="text-[10px] font-bold text-[#777777]">
                        {getCardRuleLabel(card, vocabMap)}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#DDF4FF] px-2 py-0.5 text-[10px] font-black text-[#1899D6]">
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
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border-b-[4px] border-[#46A302] bg-[#58CC02] px-4 text-sm font-black uppercase tracking-wider text-white transition-transform active:translate-y-[2px] active:border-b-2"
            >
              <Sparkles className="h-4 w-4" />
              Lancer un Mix Quotidien (10 Q)
            </button>
          )}
        </section>

        {/* Stories Pro (Dialogues Part 3/4) */}
        {onStartStory && stories.length > 0 && (
          <section className="duo-card space-y-3 border-[#84D8FF] bg-[#EAF7FF] p-4 dark:border-[#1CB0F6]/50 dark:bg-[#133245]">
            <div className="flex items-center gap-3">
              <BusinessIllustration name="meeting" size={50} />
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-black uppercase tracking-wider text-[#1899D6] dark:text-[#7DD3FC]">
                  Dialogues Part 3/4 · {(userStats?.completedStoryIds ?? []).length}/{stories.length}
                </div>
                <h2 className="text-base font-black leading-tight text-[#3C3C3C] dark:text-[#F1F5F9]">
                  Stories Pro (Dialogues)
                </h2>
              </div>
              <button
                type="button"
                data-testid="toggle-stories-list"
                onClick={() => setStoriesOpen((v) => !v)}
                className="min-h-[42px] shrink-0 rounded-xl border-b-[4px] border-[#1899D6] bg-[#1CB0F6] px-3 text-xs font-black uppercase text-white active:translate-y-[2px] active:border-b-2"
              >
                {storiesOpen ? 'Masquer' : 'Voir'}
              </button>
            </div>

            {storiesOpen && (
              <div className="max-h-[300px] space-y-2 overflow-y-auto pr-0.5 pt-1">
                {stories.map((st) => {
                  const done = (userStats?.completedStoryIds ?? []).includes(st.id);
                  return (
                    <button
                      key={st.id}
                      type="button"
                      data-testid={`story-launch-${st.id}`}
                      onClick={() => onStartStory(st)}
                      className={`flex min-h-[54px] w-full items-center gap-2.5 rounded-xl border-2 border-b-[3px] px-3 py-2 text-left transition-transform active:translate-y-[1px] active:border-b-2 ${
                        done
                          ? 'border-[#58CC02] bg-[#E8F9D4] text-[#2D6803] dark:bg-[#1E3B1B] dark:text-[#8BEA3E]'
                          : 'border-[#E5E5E5] bg-white text-[#3C3C3C] dark:border-[#2B3E47] dark:bg-[#1B2B32] dark:text-[#F1F5F9]'
                      }`}
                    >
                      <BusinessIllustration
                        name={st.illustration as BusinessIllustrationName}
                        size={36}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-black">{st.titleFr}</div>
                        <div className="truncate text-[10px] font-bold opacity-75">
                          {st.subtitleFr} · {st.cefrLevel}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#1CB0F6]/15 px-2 py-0.5 text-[10px] font-black text-[#1899D6] dark:text-[#7DD3FC]">
                        {done ? 'Fait' : 'Lire'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* BLOC 2 — Entraînement ciblé par Part (P1 à P7) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black uppercase tracking-wider text-[#3C3C3C] dark:text-white">
              Entraînement ciblé par Part
            </h2>
            <span className="text-[11px] font-extrabold text-[#777777]">Mini-sprints 5–10 Q</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {PART_DRILL_CARDS.map(({ part, title, subtitle, color, shadow, Icon }) => {
              const stat = partStats.get(part);
              const count = partCounts[part] ?? 0;
              return (
                <button
                  key={part}
                  type="button"
                  onClick={() => onStartPartDrill(part)}
                  className={`flex flex-col items-start gap-2 rounded-2xl border-b-[5px] p-3.5 text-left text-white transition-transform active:translate-y-[3px] active:border-b-2 ${
                    part === 7 ? 'col-span-2 flex-row items-center gap-3' : ''
                  }`}
                  style={{ backgroundColor: color, borderBottomColor: shadow }}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/25">
                    <Icon className="h-5 w-5 text-white" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-black leading-tight">{title}</div>
                    <div className="mt-0.5 text-[11px] font-bold text-white/90">{subtitle}</div>
                    <div className="mt-1.5 flex items-center gap-1.5 text-[10px] font-black text-white/95">
                      <span className="rounded-full bg-black/15 px-2 py-0.5">
                        {count} Q dispo
                      </span>
                      {stat && stat.totalReviews > 0 && (
                        <span className="rounded-full bg-white/25 px-2 py-0.5">
                          {stat.accuracyPct}%
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* BLOC 3 — Maîtrise des 12 Pièges Grammaticaux */}
        <section className="duo-card space-y-3 p-4 bg-white dark:bg-[#1B2B33]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-black uppercase tracking-wider text-[#3C3C3C] dark:text-white">
              12 Pièges Grammaticaux
            </h2>
            <span className="rounded-full bg-[#E8F9D4] px-2.5 py-0.5 text-[10px] font-black text-[#2D6803]">
              {grammarStats.filter((g) => g.totalReviews > 0 && g.accuracyPct >= 80).length}/12 maîtrisés
            </span>
          </div>

          <div className="space-y-3">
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
                  className={`rounded-2xl border-2 p-3 space-y-2 ${
                    isWeak
                      ? 'border-[#FF4B4B]/50 bg-[#FFF5F5]'
                      : 'border-[#E5E5E5] bg-[#FAFAFA] dark:border-slate-700 dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-xs sm:text-sm font-black text-[#3C3C3C] dark:text-white">
                        {stat.labelFr}
                      </h3>
                      <p className="text-[11px] font-bold text-[#777777]">
                        {stat.totalReviews > 0
                          ? `${stat.accuracyPct}% réussite (${stat.correctReviews}/${stat.totalReviews})`
                          : 'Non commencé'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onStartGrammarDrill(stat.tag, stat.shortFr)}
                      className="min-h-[38px] shrink-0 rounded-xl border-b-[3px] border-[#46A302] bg-[#58CC02] px-3 text-[11px] font-black text-white active:translate-y-[1px] active:border-b-0"
                    >
                      S’entraîner (5 Q)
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
        </section>

        {/* BLOC 4 — Score Boosters (Blitz 20s, Pre-reading 8s, Blitz Fondations) & Erreurs récurrentes */}
        <section className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onStartBlitzPart5}
              className="flex min-h-[82px] flex-col items-start justify-between rounded-2xl border-b-[4px] border-[#E07B00] bg-[#FF9600] p-3 text-left text-white active:translate-y-[2px] active:border-b-2"
            >
              <span className="rounded-lg bg-white/25 px-2 py-0.5 text-[10px] font-black uppercase">
                20 s / Q
              </span>
              <span className="text-xs font-black leading-tight">Blitz Part 5</span>
            </button>
            <button
              type="button"
              onClick={onStartPreReadSim}
              className="flex min-h-[82px] flex-col items-start justify-between rounded-2xl border-b-[4px] border-[#1899D6] bg-[#1CB0F6] p-3 text-left text-white active:translate-y-[2px] active:border-b-2"
            >
              <span className="rounded-lg bg-white/25 px-2 py-0.5 text-[10px] font-black uppercase">
                8 s chrono
              </span>
              <span className="text-xs font-black leading-tight">Pre-reading P3/P4</span>
            </button>
          </div>

          {/* Speaking Challenge: 5 sentences */}
          {onStartSpeakingChallenge && (
            <div className="duo-card flex items-center gap-3.5 border-[#84D8FF] bg-[#EAF7FF] p-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-b-[4px] border-[#1899D6] bg-[#1CB0F6]">
                <Mic className="h-7 w-7 text-white" />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-[#1899D6]">
                    Défi Vocal · 5 phrases
                  </div>
                  <h2 className="text-sm font-black leading-tight text-[#3C3C3C]">
                    Défi Prononciation (5 phrases)
                  </h2>
                </div>
                <button
                  type="button"
                  data-testid="speaking-challenge-button"
                  onClick={onStartSpeakingChallenge}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border-b-[4px] border-[#1899D6] bg-[#1CB0F6] px-3.5 text-xs font-black uppercase text-white active:translate-y-[2px] active:border-b-2"
                >
                  <Play className="h-3.5 w-3.5 fill-white" />
                  Démarrer
                </button>
              </div>
            </div>
          )}

          {/* Blitz mode: Faux amis & Verbes irréguliers */}
          <div className="duo-card flex items-center gap-3.5 border-[#CE82FF] bg-[#F8F0FF] p-4">
            <MiloMascot mood="speaking" size={62} interactive hintText="Idéal dans les transports : 2 minutes chrono !" />
            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <div className="text-[10px] font-black uppercase tracking-wider text-[#7B2CBF]">
                  Mode Blitz · 2 min
                </div>
                <h2 className="text-sm font-black text-[#3C3C3C] leading-tight">
                  Sprint Faux Amis &amp; Verbes Irréguliers
                </h2>
              </div>
              <button
                type="button"
                onClick={onStartFoundationsBlitz}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border-b-[4px] border-[#A560E8] bg-[#CE82FF] px-3.5 text-xs font-black uppercase text-white active:translate-y-[2px] active:border-b-2"
              >
                <Zap className="h-3.5 w-3.5 fill-white" />
                Lancer le Blitz
              </button>
            </div>
          </div>

          {/* Recurring errors (leeches) */}
          <div className="duo-card space-y-3 p-4 bg-white dark:bg-[#1B2B33]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black uppercase tracking-wider text-[#3C3C3C] dark:text-white">
                Mes erreurs récurrentes
              </h2>
              <span className="font-mono text-xs font-black text-[#FF4B4B]">{trapCards.length}</span>
            </div>

            {trapCards.length === 0 ? (
              <div className="flex items-center gap-2.5 rounded-xl bg-[#E8F9D4] px-3 py-2.5 text-xs font-bold text-[#2D6803]">
                <Sparkles className="h-4 w-4 shrink-0 text-[#46A302]" />
                <span>Aucun piège fréquent pour l’instant. Continue comme ça !</span>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onStartLeechDrill(trapCards.slice(0, 12).map((c) => c.questionId))}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border-b-[4px] border-[#EA2B2B] bg-[#FF4B4B] px-4 text-xs font-black uppercase text-white active:translate-y-[2px] active:border-b-2"
                >
                  <Flame className="h-4 w-4" />
                  Corriger mes erreurs ({Math.min(12, trapCards.length)} Q)
                </button>
                <div className="space-y-2">
                  {trapCards.map((card) => (
                    <div
                      key={card.questionId}
                      className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#E5E5E5] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#FF4B4B]" />
                          <span className="truncate text-xs font-black text-[#3C3C3C] dark:text-white">
                            {getCardExcerpt(card, questionsMap, vocabMap)}
                          </span>
                        </div>
                        <div className="text-[10px] font-bold text-[#777777]">
                          {getCardRuleLabel(card, vocabMap)} · {card.lapses} erreurs
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleSuspendTrap(card.questionId)}
                        className="min-h-[34px] shrink-0 rounded-lg border-2 border-[#E5E5E5] px-2 text-[10px] font-black text-[#777777]"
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
