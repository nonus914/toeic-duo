import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  List,
  Puzzle,
  RotateCcw,
  RotateCw,
  Search,
  Volume2,
  X,
} from 'lucide-react';
import {
  loadFoundationDeck,
  loadTslVocab,
  type TslVocabBundle,
  type TslVocabItem,
  type VocabDeckId,
} from '../services/vocabLoader';
import {
  getVocabStatusMap,
  incrementDailyRoutine,
  setVocabStatus,
} from '../db/database';
import { recordQuestProgress } from '../engine/dailyQuests';
import { reviewQuestion } from '../engine/fsrs';
import { sfx } from '../engine/sfx';
import { haptics } from '../engine/haptics';
import {
  ETS_THEMES,
  type EtsThemeId,
  type UserStatsRecord,
  type VocabStatus,
} from '../types/toeic';
import { TopAppBar } from '../components/ui/TopAppBar';
import {
  BusinessIllustration,
  matchVocabIllustration,
} from '../components/ui/BusinessIllustration';
import { MatchMadnessGame } from '../components/vocab/MatchMadnessGame';
import { HandsFreePodcastModal } from '../components/vocab/HandsFreePodcastModal';
import { AppIcon } from '../components/ui/AppIcon';

export interface VocabPageProps {
  userStats: UserStatsRecord | null;
  initialUnitId?: EtsThemeId | 'all';
  onStatsChanged: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
}

const PACK_SIZE = 50;
const LIST_PAGE_SIZE = 50;

interface SwipeableFlashcardProps {
  item: TslVocabItem;
  flipped: boolean;
  onToggleFlip: () => void;
  onSwipeRate: (status: 'review' | 'known') => void;
}

const SwipeableFlashcard: React.FC<SwipeableFlashcardProps> = ({
  item,
  flipped,
  onToggleFlip,
  onSwipeRate,
}) => {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-160, 0, 160], [-10, 0, 10]);
  const knowOpacity = useTransform(x, [25, 95], [0, 1]);
  const reviewOpacity = useTransform(x, [-95, -25], [1, 0]);
  const draggedRef = useRef(false);

  return (
    <div className="overflow-x-hidden py-1.5">
      <motion.div
        data-testid="vocab-swipe-card"
        style={{ x, rotate, perspective: 1000 }}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.85}
        onDragStart={() => {
          draggedRef.current = true;
        }}
        onDragEnd={(_, info) => {
          if (info.offset.x > 95) {
            haptics.success();
            onSwipeRate('known');
          } else if (info.offset.x < -95) {
            haptics.error();
            onSwipeRate('review');
          }
          window.setTimeout(() => {
            draggedRef.current = false;
          }, 80);
        }}
        whileDrag={{ cursor: 'grabbing' }}
        className="relative select-none touch-pan-y"
      >
        <motion.div
          style={{ opacity: knowOpacity }}
          className="pointer-events-none absolute left-3 top-3 z-20 -rotate-12 rounded-xl border-[3px] border-[#58CC02] bg-white/95 px-2.5 py-1 text-xs font-black uppercase tracking-wider text-[#46A302] shadow-sm dark:bg-[#131F24]"
        >
          Je connais
        </motion.div>
        <motion.div
          style={{ opacity: reviewOpacity }}
          className="pointer-events-none absolute right-3 top-3 z-20 rotate-12 rounded-xl border-[3px] border-[#FF4B4B] bg-white/95 px-2.5 py-1 text-xs font-black uppercase tracking-wider text-[#C82323] shadow-sm dark:bg-[#131F24]"
        >
          À revoir
        </motion.div>

        <motion.button
          type="button"
          onClick={() => {
            if (draggedRef.current) return;
            onToggleFlip();
          }}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          style={{ transformStyle: 'preserve-3d' }}
          className="relative flex h-[242px] w-full items-center justify-center focus:outline-none"
          aria-label="Retourner la flashcard"
        >
          {/* Front (EN) */}
          <div
            style={{ backfaceVisibility: 'hidden' }}
            className="duo-card absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white p-5 dark:border-[#2B3E47] dark:bg-[#1B2B32]"
          >
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#DDF4FF] px-3 py-0.5 text-[11px] font-black uppercase text-[#1899D6] dark:bg-[#133245] dark:text-[#7DD3FC]">
                {item.partOfSpeech}
              </span>
              <span className="rounded-full bg-[#FFF3D6] px-2.5 py-0.5 font-mono text-[10px] font-black text-[#C76C00] dark:bg-[#332710] dark:text-[#FCD34D]">
                TSL #{item.frequencyRank}
              </span>
            </div>
            {(() => {
              const ill = matchVocabIllustration(`${item.word} ${item.exampleEn}`);
              return ill ? <BusinessIllustration name={ill} size={54} /> : null;
            })()}
            <div className="text-center text-3xl font-black tracking-tight text-[#3C3C3C] dark:text-[#F1F5F9]">
              {item.word}
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#777777] dark:text-slate-400">
              <RotateCw className="h-3.5 w-3.5" />
              Glisse ou touche pour retourner
            </div>
          </div>

          {/* Back (FR + EN/FR examples) */}
          <div
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
            className="duo-card absolute inset-0 flex flex-col items-center justify-center gap-2 border-[#84D8FF] bg-[#EAF7FF] p-5 text-center dark:border-[#1CB0F6]/60 dark:bg-[#133245]"
          >
            <div className="text-2xl font-black text-[#1899D6] dark:text-[#7DD3FC]">
              {item.translationFr}
            </div>
            <p className="text-xs font-extrabold italic leading-snug text-[#3C3C3C] dark:text-[#F1F5F9]">
              « {item.exampleEn} »
            </p>
            <p className="text-[11px] font-bold leading-snug text-[#555555] dark:text-slate-300">
              {item.exampleFr}
            </p>
          </div>
        </motion.button>
      </motion.div>
    </div>
  );
};

export const VocabPage: React.FC<VocabPageProps> = ({
  userStats,
  initialUnitId = 'all',
  onStatsChanged,
  onOpenStats,
  onOpenSettings,
}) => {
  const [bundle, setBundle] = useState<TslVocabBundle | null>(null);
  const [falseFriends, setFalseFriends] = useState<TslVocabItem[]>([]);
  const [irregularVerbs, setIrregularVerbs] = useState<TslVocabItem[]>([]);
  const [deck, setDeck] = useState<VocabDeckId>('tsl');
  const [selectedPack, setSelectedPack] = useState<number | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<VocabStatus>('unknown');
  const [vocabStatuses, setVocabStatuses] = useState<Record<string, VocabStatus>>({});
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'flashcards' | 'match' | 'list'>('flashcards');
  const [selectedTheme, setSelectedTheme] = useState<EtsThemeId | 'all'>(initialUnitId);
  const [searchQuery, setSearchQuery] = useState('');
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [ratedFeedback, setRatedFeedback] = useState<{ label: string; kind: 'review' | 'known' } | null>(null);
  const [listVisibleCount, setListVisibleCount] = useState(LIST_PAGE_SIZE);
  const [podcastOpen, setPodcastOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setSelectedTheme(initialUnitId);
    setCardIdx(0);
    setFlipped(false);
    setListVisibleCount(LIST_PAGE_SIZE);
  }, [initialUnitId]);

  useEffect(() => {
    let active = true;
    Promise.all([
      loadTslVocab(),
      loadFoundationDeck('false-friends'),
      loadFoundationDeck('irregular-verbs'),
      getVocabStatusMap().catch(() => ({} as Record<string, VocabStatus>)),
    ])
      .then(([data, ff, iv, statusMap]) => {
        if (!active) return;
        setBundle(data);
        setFalseFriends(ff);
        setIrregularVerbs(iv);
        setVocabStatuses(statusMap);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const allItems = useMemo(() => {
    if (deck === 'false-friends') return falseFriends;
    if (deck === 'irregular-verbs') return irregularVerbs;
    return bundle?.items ?? [];
  }, [deck, falseFriends, irregularVerbs, bundle]);

  const totalPacks = useMemo(() => {
    if (deck !== 'tsl' || allItems.length === 0) return 0;
    return Math.ceil(allItems.length / PACK_SIZE);
  }, [deck, allItems.length]);

  // Scoped BEFORE status filter so counts for "À apprendre / À revoir / Connus" stay live & accurate
  const scopedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter((item) => {
      if (deck === 'tsl' && selectedPack !== 'all') {
        const minRank = (selectedPack - 1) * PACK_SIZE + 1;
        const maxRank = selectedPack * PACK_SIZE;
        if (item.frequencyRank < minRank || item.frequencyRank > maxRank) return false;
      }
      if (selectedTheme !== 'all' && item.unitId !== selectedTheme) return false;
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.translationFr.toLowerCase().includes(q) ||
        item.exampleEn.toLowerCase().includes(q)
      );
    });
  }, [allItems, deck, selectedPack, selectedTheme, searchQuery]);

  const statusCounts = useMemo(() => {
    let unknown = 0;
    let review = 0;
    let known = 0;
    for (const item of scopedItems) {
      const st = vocabStatuses[item.id] ?? 'unknown';
      if (st === 'review') review += 1;
      else if (st === 'known') known += 1;
      else unknown += 1;
    }
    return { unknown, review, known };
  }, [scopedItems, vocabStatuses]);

  // Flashcards follow the active Quizlet pile (À apprendre / À revoir / Connus)
  // List mode shows ALL scopedItems (or status-filtered when user taps À revoir/Connus explicitly)
  const filteredCards = useMemo(() => {
    return scopedItems.filter((item) => (vocabStatuses[item.id] ?? 'unknown') === statusFilter);
  }, [scopedItems, vocabStatuses, statusFilter]);

  const listItems = scopedItems;

  const safeCardIdx = filteredCards.length > 0 ? cardIdx % filteredCards.length : 0;
  const current: TslVocabItem | undefined =
    filteredCards.length > 0 ? filteredCards[safeCardIdx] : undefined;

  const availableThemes = useMemo(() => {
    const counts = new Map<EtsThemeId, number>();
    for (const item of allItems) {
      counts.set(item.unitId, (counts.get(item.unitId) ?? 0) + 1);
    }
    return ETS_THEMES.filter((t) => (counts.get(t.id) ?? 0) > 0).map((t) => ({
      ...t,
      count: counts.get(t.id) ?? 0,
    }));
  }, [allItems]);

  const handleThemeChange = (theme: EtsThemeId | 'all') => {
    setSelectedTheme(theme);
    setCardIdx(0);
    setFlipped(false);
    setListVisibleCount(LIST_PAGE_SIZE);
    setRatedFeedback(null);
  };

  const speakWord = (item: TslVocabItem) => {
    sfx.play('tap');
    if (item.audioUrl && audioRef.current) {
      audioRef.current.src = item.audioUrl;
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const utt = new SpeechSynthesisUtterance(item.word);
          utt.lang = 'en-US';
          utt.rate = 0.92;
          window.speechSynthesis.speak(utt);
        }
      });
      return;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(item.word);
        utt.lang = 'en-US';
        utt.rate = 0.92;
        window.speechSynthesis.speak(utt);
      } catch {
        // ignore speech failure
      }
    }
  };

  const handleRate = async (nextStatus: 'review' | 'known') => {
    if (!current) return;
    const isCorrect = nextStatus === 'known';
    if (isCorrect) {
      sfx.playCorrect(1);
      haptics.success();
    } else {
      sfx.playWrong();
      haptics.error();
    }

    const ratedItem = current;
    setVocabStatuses((prev) => ({ ...prev, [ratedItem.id]: nextStatus }));
    setFlipped(false);
    setRatedFeedback({
      label: isCorrect ? 'Je connais' : 'À revoir',
      kind: nextStatus,
    });

    // Keep index pointing to the next card smoothly after the rated card leaves the active pile
    setCardIdx((idx) => (filteredCards.length <= 1 ? 0 : idx % (filteredCards.length - 1)));

    try {
      await setVocabStatus(ratedItem.id, nextStatus);
      await reviewQuestion(
        {
          id: ratedItem.id,
          part: 5,
          theme: ratedItem.unitId,
          prompt: ratedItem.word,
          choices: [ratedItem.translationFr],
          correctIndex: 0,
          grammarTag: 'collocation',
          explanationFr: ratedItem.tipFr,
        },
        isCorrect,
        2500,
        'hub',
        false,
        isCorrect ? 0 : -1,
      );
      await incrementDailyRoutine('vocab', 1);
      if (isCorrect) {
        const qRes = await recordQuestProgress('tsl-vocab', 1);
        if (qRes.justCompletedQuest || qRes.justCompletedAll) {
          sfx.playQuestComplete();
        }
      }
      onStatsChanged();
    } catch {
      // ignore IndexedDB error in restricted contexts
    }

    window.setTimeout(() => {
      setRatedFeedback(null);
    }, 650);
  };

  const handleResetPack = async () => {
    if (scopedItems.length === 0) return;
    sfx.playTileTap();
    const patch: Record<string, VocabStatus> = {};
    for (const item of scopedItems) {
      patch[item.id] = 'unknown';
    }
    setVocabStatuses((prev) => ({ ...prev, ...patch }));
    setStatusFilter('unknown');
    setCardIdx(0);
    setFlipped(false);
    try {
      await Promise.all(scopedItems.map((item) => setVocabStatus(item.id, 'unknown')));
    } catch {
      // ignore
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[430px] flex-col bg-white pb-28 overflow-x-hidden dark:bg-[#131F24]">
      <audio ref={audioRef} preload="none" className="hidden" />
      <TopAppBar
        userStats={userStats}
        onOpenStats={onOpenStats}
        onOpenSettings={onOpenSettings}
      />

      <main className="space-y-3.5 px-4 pt-3.5 min-w-0">
        {/* Clean compact header */}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <h1 className="text-xl font-black tracking-tight text-[#3C3C3C] dark:text-[#F1F5F9]">
              Vocabulaire TSL
            </h1>
            <p className="text-xs font-bold text-[#777777] dark:text-slate-400">
              {loading
                ? 'Chargement…'
                : `${allItems.length} mots · ${statusCounts.known} connus · ${statusCounts.review} à revoir`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPodcastOpen(true)}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#84D8FF] border-b-[3px] bg-[#EAF7FF] px-2.5 text-[11px] font-black text-[#1899D6] active:translate-y-[1px] dark:border-[#1CB0F6]/50 dark:bg-[#133245] dark:text-[#7DD3FC]"
          >
            <AppIcon name="headphones" size={16} />
            Trajet
          </button>
        </div>

        {/* Deck selector: TSL 1250 / Faux amis / Verbes irréguliers */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {[
            { id: 'tsl' as VocabDeckId, label: `TSL 1.2 (${bundle?.items.length ?? 1250})` },
            { id: 'false-friends' as VocabDeckId, label: `Faux amis (${falseFriends.length})` },
            { id: 'irregular-verbs' as VocabDeckId, label: `Verbes (${irregularVerbs.length})` },
          ].map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                setDeck(d.id);
                setSelectedTheme('all');
                setSelectedPack('all');
                setStatusFilter('unknown');
                setCardIdx(0);
                setFlipped(false);
                setListVisibleCount(LIST_PAGE_SIZE);
              }}
              className={`shrink-0 rounded-xl border-2 px-3 py-1.5 text-xs font-black transition-colors ${
                deck === d.id
                  ? 'border-[#CE82FF] bg-[#F5EBFF] text-[#7B2CBF] dark:border-[#A560E8] dark:bg-[#2F1F44] dark:text-[#E9D5FF]'
                  : 'border-[#E5E5E5] bg-white text-[#777777] dark:border-[#2B3E47] dark:bg-[#1B2B32] dark:text-slate-300'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        {/* 50-word packs (default: ALL 1250 words — never capped at 25!) */}
        {deck === 'tsl' && totalPacks > 0 && (
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => {
                setSelectedPack('all');
                setCardIdx(0);
                setFlipped(false);
                setListVisibleCount(LIST_PAGE_SIZE);
              }}
              className={`shrink-0 rounded-lg border-2 px-2.5 py-1 text-[11px] font-black ${
                selectedPack === 'all'
                  ? 'border-[#58CC02] bg-[#E8F9D4] text-[#2D6803] dark:border-[#58CC02] dark:bg-[#1E3B1B] dark:text-[#8BEA3E]'
                  : 'border-[#E5E5E5] bg-[#F7F7F7] text-[#666666] dark:border-[#2B3E47] dark:bg-[#1B2B32] dark:text-slate-300'
              }`}
            >
              Tout ({allItems.length})
            </button>
            {Array.from({ length: totalPacks }, (_, i) => i + 1).map((pIdx) => {
              const start = (pIdx - 1) * PACK_SIZE + 1;
              const end = Math.min(allItems.length, pIdx * PACK_SIZE);
              return (
                <button
                  key={pIdx}
                  type="button"
                  onClick={() => {
                    setSelectedPack(pIdx);
                    setCardIdx(0);
                    setFlipped(false);
                    setListVisibleCount(LIST_PAGE_SIZE);
                  }}
                  className={`shrink-0 rounded-lg border-2 px-2.5 py-1 text-[11px] font-black ${
                    selectedPack === pIdx
                      ? 'border-[#1CB0F6] bg-[#DDF4FF] text-[#1899D6] dark:border-[#1CB0F6] dark:bg-[#133245] dark:text-[#7DD3FC]'
                      : 'border-[#E5E5E5] bg-[#F7F7F7] text-[#666666] dark:border-[#2B3E47] dark:bg-[#1B2B32] dark:text-slate-300'
                  }`}
                >
                  Paquet {pIdx} ({start}–{end})
                </button>
              );
            })}
          </div>
        )}

        {/* Mode toggle: Flashcards / Paires / Liste */}
        <div className="grid grid-cols-3 gap-1 rounded-2xl border-2 border-[#E5E5E5] bg-[#F7F7F7] p-1 dark:border-[#2B3E47] dark:bg-[#1B2B32]">
          <button
            type="button"
            onClick={() => setMode('flashcards')}
            className={`flex min-h-[40px] items-center justify-center gap-1 rounded-xl text-[11px] font-black transition-all ${
              mode === 'flashcards'
                ? 'border-2 border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6] dark:border-[#1CB0F6] dark:bg-[#133245] dark:text-[#7DD3FC]'
                : 'border-2 border-transparent text-[#777777] dark:text-slate-300'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Flashcards
          </button>
          <button
            type="button"
            onClick={() => setMode('match')}
            className={`flex min-h-[40px] items-center justify-center gap-1 rounded-xl text-[11px] font-black transition-all ${
              mode === 'match'
                ? 'border-2 border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6] dark:border-[#1CB0F6] dark:bg-[#133245] dark:text-[#7DD3FC]'
                : 'border-2 border-transparent text-[#777777] dark:text-slate-300'
            }`}
          >
            <Puzzle className="h-3.5 w-3.5" />
            Paires
          </button>
          <button
            type="button"
            onClick={() => setMode('list')}
            className={`flex min-h-[40px] items-center justify-center gap-1 rounded-xl text-[11px] font-black transition-all ${
              mode === 'list'
                ? 'border-2 border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6] dark:border-[#1CB0F6] dark:bg-[#133245] dark:text-[#7DD3FC]'
                : 'border-2 border-transparent text-[#777777] dark:text-slate-300'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Liste ({listItems.length})
          </button>
        </div>

        {/* Instant EN/FR search bar */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCardIdx(0);
              setFlipped(false);
              setListVisibleCount(LIST_PAGE_SIZE);
            }}
            placeholder="Rechercher sur les 1 250 mots…"
            className="min-h-[44px] w-full rounded-2xl border-2 border-[#E5E5E5] bg-white pl-10 pr-9 text-[16px] font-bold text-[#3C3C3C] placeholder:text-[#94A3B8] focus:border-[#1CB0F6] focus:outline-none dark:border-[#2B3E47] dark:bg-[#1B2B32] dark:text-[#F1F5F9]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Effacer la recherche"
              className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Theme filter pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => handleThemeChange('all')}
            className={`shrink-0 rounded-full border-2 px-3 py-1 text-[11px] font-black transition-colors ${
              selectedTheme === 'all'
                ? 'border-[#1CB0F6] bg-[#DDF4FF] text-[#1899D6] dark:bg-[#133245] dark:text-[#7DD3FC]'
                : 'border-[#E5E5E5] bg-white text-[#777777] dark:border-[#2B3E47] dark:bg-[#1B2B32] dark:text-slate-300'
            }`}
          >
            Tous ({allItems.length})
          </button>
          {availableThemes.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleThemeChange(t.id)}
              className={`shrink-0 rounded-full border-2 px-3 py-1 text-[11px] font-black transition-colors ${
                selectedTheme === t.id
                  ? 'text-white'
                  : 'border-[#E5E5E5] bg-white text-[#777777] dark:border-[#2B3E47] dark:bg-[#1B2B32] dark:text-slate-300'
              }`}
              style={
                selectedTheme === t.id
                  ? { backgroundColor: t.color, borderColor: t.shadowColor }
                  : undefined
              }
            >
              {t.titleFr} ({t.count})
            </button>
          ))}
        </div>

        {/* Quizlet 3 Status Tabs (À apprendre / À revoir / Connus) */}
        {mode === 'flashcards' && (
          <div className="grid grid-cols-3 gap-1.5" role="tablist" aria-label="Filtre de pile Quizlet">
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === 'unknown'}
              data-testid="vocab-tab-unknown"
              onClick={() => {
                setStatusFilter('unknown');
                setCardIdx(0);
                setFlipped(false);
              }}
              className={`min-h-[42px] rounded-xl border-2 px-2 py-1 text-[11px] font-black transition-all ${
                statusFilter === 'unknown'
                  ? 'border-[#1CB0F6] bg-[#DDF4FF] text-[#1899D6] dark:bg-[#133245] dark:text-[#7DD3FC]'
                  : 'border-[#E5E5E5] bg-white text-[#666666] dark:border-[#2B3E47] dark:bg-[#1B2B32] dark:text-slate-300'
              }`}
            >
              À apprendre ({statusCounts.unknown})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === 'review'}
              data-testid="vocab-tab-review"
              onClick={() => {
                setStatusFilter('review');
                setCardIdx(0);
                setFlipped(false);
              }}
              className={`min-h-[42px] rounded-xl border-2 px-2 py-1 text-[11px] font-black transition-all ${
                statusFilter === 'review'
                  ? 'border-[#FF4B4B] bg-[#FFDFE0] text-[#C82323] dark:bg-[#3A1E22] dark:text-[#FF8A8A]'
                  : 'border-[#E5E5E5] bg-white text-[#C82323] dark:border-[#2B3E47] dark:bg-[#1B2B32] dark:text-[#FF8A8A]'
              }`}
            >
              À revoir ({statusCounts.review})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === 'known'}
              data-testid="vocab-tab-known"
              onClick={() => {
                setStatusFilter('known');
                setCardIdx(0);
                setFlipped(false);
              }}
              className={`min-h-[42px] rounded-xl border-2 px-2 py-1 text-[11px] font-black transition-all ${
                statusFilter === 'known'
                  ? 'border-[#58CC02] bg-[#E8F9D4] text-[#2D6803] dark:bg-[#1E3B1B] dark:text-[#8BEA3E]'
                  : 'border-[#E5E5E5] bg-white text-[#2D6803] dark:border-[#2B3E47] dark:bg-[#1B2B32] dark:text-[#8BEA3E]'
              }`}
            >
              Connus ({statusCounts.known})
            </button>
          </div>
        )}

        {loading ? (
          <div className="duo-card p-8 text-center text-sm font-bold text-[#777777] dark:border-[#2B3E47] dark:bg-[#1B2B32] dark:text-slate-300">
            Chargement des 1 250 mots TSL 1.2…
          </div>
        ) : scopedItems.length === 0 ? (
          <div className="duo-card p-6 text-center space-y-2 dark:border-[#2B3E47] dark:bg-[#1B2B32]">
            <p className="text-sm font-black text-[#3C3C3C] dark:text-[#F1F5F9]">
              Aucun mot ne correspond à ce filtre.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedPack('all');
                handleThemeChange('all');
              }}
              className="rounded-xl border-2 border-[#84D8FF] bg-[#DDF4FF] px-4 py-2 text-xs font-black text-[#1899D6]"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : mode === 'match' ? (
          <MatchMadnessGame items={scopedItems} onXpEarned={onStatsChanged} />
        ) : mode === 'list' ? (
          <div className="space-y-2">
            {listItems.slice(0, listVisibleCount).map((item, idx) => {
              const st = vocabStatuses[item.id] ?? 'unknown';
              return (
                <div
                  key={item.id}
                  className="duo-card flex items-center gap-2.5 p-3 bg-white dark:border-[#2B3E47] dark:bg-[#1B2B32]"
                >
                  <span className="font-mono text-[10px] font-black text-[#94A3B8] w-9 shrink-0">
                    #{item.frequencyRank}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter(st);
                      const nextIdx = scopedItems
                        .filter((x) => (vocabStatuses[x.id] ?? 'unknown') === st)
                        .findIndex((x) => x.id === item.id);
                      setCardIdx(nextIdx >= 0 ? nextIdx : idx);
                      setFlipped(false);
                      setMode('flashcards');
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-black text-[#3C3C3C] dark:text-[#F1F5F9] truncate">
                        {item.word}
                      </span>
                      {st === 'known' && (
                        <span className="rounded bg-[#E8F9D4] px-1.5 py-0.5 text-[9px] font-black text-[#2D6803]">
                          Connu
                        </span>
                      )}
                      {st === 'review' && (
                        <span className="rounded bg-[#FFDFE0] px-1.5 py-0.5 text-[9px] font-black text-[#C82323]">
                          À revoir
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-[#1899D6] dark:text-[#7DD3FC] truncate">
                      {item.translationFr}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => speakWord(item)}
                    aria-label={`Écouter ${item.word}`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6] active:scale-95 dark:border-[#1CB0F6]/50 dark:bg-[#133245] dark:text-[#7DD3FC]"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}

            {listItems.length > listVisibleCount && (
              <button
                type="button"
                onClick={() => setListVisibleCount((c) => c + LIST_PAGE_SIZE)}
                className="flex min-h-[46px] w-full items-center justify-center rounded-2xl border-2 border-[#84D8FF] border-b-[4px] bg-[#EAF7FF] text-xs font-black uppercase text-[#1899D6] active:translate-y-[1px] dark:border-[#1CB0F6]/60 dark:bg-[#133245] dark:text-[#7DD3FC]"
              >
                Afficher +{Math.min(LIST_PAGE_SIZE, listItems.length - listVisibleCount)} mots ({listVisibleCount}/{listItems.length})
              </button>
            )}
          </div>
        ) : filteredCards.length === 0 ? (
          /* End-of-pack Quizlet summary card */
          <div className="duo-card space-y-3 p-5 text-center bg-white dark:border-[#2B3E47] dark:bg-[#1B2B32]">
            <AppIcon
              name={statusCounts.review > 0 ? 'target' : 'trophy'}
              size={44}
              className="mx-auto"
            />
            <h2 className="text-lg font-black text-[#3C3C3C] dark:text-[#F1F5F9]">
              {statusFilter === 'review'
                ? 'Pile « À revoir » vidée !'
                : statusFilter === 'known'
                  ? 'Aucun mot marqué connu ici'
                  : 'Paquet terminé !'}
            </h2>
            <p className="text-xs font-bold text-[#666666] dark:text-slate-300">
              {statusCounts.known} mots connus · {statusCounts.review} mots à revoir
            </p>
            <div className="space-y-2 pt-1">
              {statusCounts.review > 0 && statusFilter !== 'review' && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('review');
                    setCardIdx(0);
                    setFlipped(false);
                  }}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-b-[4px] border-[#EA2B2B] bg-[#FF4B4B] px-4 text-xs font-black uppercase text-white active:translate-y-[2px] active:border-b-2"
                >
                  Revoir uniquement les {statusCounts.review} mots à revoir
                </button>
              )}
              {deck === 'tsl' && typeof selectedPack === 'number' && selectedPack < totalPacks && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPack(selectedPack + 1);
                    setStatusFilter('unknown');
                    setCardIdx(0);
                    setFlipped(false);
                  }}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-b-[4px] border-[#46A302] bg-[#58CC02] px-4 text-xs font-black uppercase text-white active:translate-y-[2px] active:border-b-2"
                >
                  Passer au paquet suivant
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleResetPack()}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-[#E5E5E5] bg-white px-4 text-xs font-black text-[#666666] dark:border-[#2B3E47] dark:bg-[#131F24] dark:text-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Tout remettre « À apprendre »
              </button>
            </div>
          </div>
        ) : (
          current && (
            <div className="space-y-3.5">
              {/* Flip counter */}
              <div className="flex items-center justify-between text-xs font-extrabold text-[#777777] dark:text-slate-300">
                <span data-testid="vocab-card-counter">
                  Carte {safeCardIdx + 1} / {filteredCards.length} · Rang #{current.frequencyRank}
                </span>
                {ratedFeedback && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${
                      ratedFeedback.kind === 'known'
                        ? 'bg-[#E8F9D4] text-[#2D6803]'
                        : 'bg-[#FFDFE0] text-[#C82323]'
                    }`}
                  >
                    {ratedFeedback.label}
                  </span>
                )}
              </div>

              {/* Swipeable 3D flippable flashcard */}
              <SwipeableFlashcard
                key={current.id}
                item={current}
                flipped={flipped}
                onToggleFlip={() => setFlipped((f) => !f)}
                onSwipeRate={(st) => void handleRate(st)}
              />

              {/* Prev / Audio / Next */}
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setFlipped(false);
                    setCardIdx((i) => (i - 1 + filteredCards.length) % filteredCards.length);
                  }}
                  aria-label="Carte précédente"
                  className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#E5E5E5] bg-white text-[#777777] shadow-[0_3px_0_#E5E5E5] active:translate-y-[2px] active:shadow-none dark:border-[#2B3E47] dark:bg-[#1B2B32] dark:text-slate-200 dark:shadow-[0_3px_0_#0D161A]"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => speakWord(current)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-b-[4px] border-[#1899D6] bg-[#1CB0F6] px-5 text-xs font-black uppercase text-white active:translate-y-[2px] active:border-b-2"
                >
                  <Volume2 className="h-4 w-4" />
                  Écouter
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFlipped(false);
                    setCardIdx((i) => (i + 1) % filteredCards.length);
                  }}
                  aria-label="Carte suivante"
                  className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#E5E5E5] bg-white text-[#777777] shadow-[0_3px_0_#E5E5E5] active:translate-y-[2px] active:shadow-none dark:border-[#2B3E47] dark:bg-[#1B2B32] dark:text-slate-200 dark:shadow-[0_3px_0_#0D161A]"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              {/* Quizlet 2-State Big Chunky Buttons */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  data-testid="vocab-btn-review"
                  onClick={() => void handleRate('review')}
                  className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-b-[4px] border-[#EA2B2B] bg-[#FF4B4B] px-3 text-sm font-black uppercase tracking-wide text-white transition-transform active:translate-y-[2px] active:border-b-2"
                >
                  <X className="h-4 w-4 stroke-[3]" />
                  À revoir
                </button>
                <button
                  type="button"
                  data-testid="vocab-btn-known"
                  onClick={() => void handleRate('known')}
                  className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-b-[4px] border-[#46A302] bg-[#58CC02] px-3 text-sm font-black uppercase tracking-wide text-white transition-transform active:translate-y-[2px] active:border-b-2"
                >
                  <Check className="h-4 w-4 stroke-[3]" />
                  Je connais
                </button>
              </div>
            </div>
          )
        )}
      </main>

      <HandsFreePodcastModal
        open={podcastOpen}
        items={scopedItems.length > 0 ? scopedItems : allItems.slice(0, 30)}
        onClose={() => setPodcastOpen(false)}
      />
    </div>
  );
};
