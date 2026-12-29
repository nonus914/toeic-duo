import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import {
  ArrowLeft,
  Bookmark,
  BookmarkMinus,
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  List,
  MoreVertical,
  Pencil,
  Plus,
  Puzzle,
  RotateCcw,
  RotateCw,
  Search,
  Trash2,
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
  createPlaylist,
  deletePlaylist,
  getVocabPlaylists,
  getVocabStatusMap,
  incrementDailyRoutine,
  removeWordFromPlaylist,
  renamePlaylist,
  setVocabStatus,
  toggleWordInPlaylist,
} from '../db/database';
import { recordQuestProgress } from '../engine/dailyQuests';
import { reviewQuestion } from '../engine/fsrs';
import { sfx } from '../engine/sfx';
import { haptics } from '../engine/haptics';
import {
  ETS_THEMES,
  type EtsThemeId,
  type UserStatsRecord,
  type VocabPlaylistRecord,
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
const PLAYLIST_COLORS = ['#1CB0F6', '#58CC02', '#FF9600', '#A855F7', '#FF4B4B', '#14B8A6'];

type StatusFilter = VocabStatus | 'all';

interface SwipeableFlashcardProps {
  item: TslVocabItem;
  flipped: boolean;
  inAnyPlaylist: boolean;
  onToggleFlip: () => void;
  onOpenPlaylistSheet: () => void;
  onSwipeRate: (status: 'review' | 'known') => void;
}

const SwipeableFlashcard: React.FC<SwipeableFlashcardProps> = ({
  item,
  flipped,
  inAnyPlaylist,
  onToggleFlip,
  onOpenPlaylistSheet,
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
        {/* 1-tap bookmark button (top-right, >= 44px touch target) */}
        <button
          type="button"
          data-testid="flashcard-playlist-btn"
          aria-label={inAnyPlaylist ? 'Gérer les playlists pour ce mot' : 'Ajouter à une playlist'}
          onClick={(e) => {
            e.stopPropagation();
            sfx.playTileTap();
            onOpenPlaylistSheet();
          }}
          className={`absolute right-2 top-2 z-30 flex h-11 w-11 items-center justify-center rounded-xl border transition-colors ${
            inAnyPlaylist
              ? 'border-sky-400/50 bg-sky-500/15 text-[#1CB0F6]'
              : 'border-slate-200 bg-white/90 text-slate-500 dark:border-white/10 dark:bg-[#1F303B]/90 dark:text-[#94A8B8]'
          }`}
        >
          <Bookmark className={`h-5 w-5 ${inAnyPlaylist ? 'fill-[#1CB0F6]' : ''}`} />
        </button>

        <motion.div
          style={{ opacity: knowOpacity }}
          className="pointer-events-none absolute left-3 top-3 z-20 -rotate-12 rounded-xl border-[3px] border-[#58CC02] bg-white/95 px-2.5 py-1 text-xs font-black uppercase tracking-wider text-[#46A302] shadow-sm dark:bg-[#0E171D]"
        >
          Je connais
        </motion.div>
        <motion.div
          style={{ opacity: reviewOpacity }}
          className="pointer-events-none absolute right-14 top-3 z-20 rotate-12 rounded-xl border-[3px] border-[#FF4B4B] bg-white/95 px-2.5 py-1 text-xs font-black uppercase tracking-wider text-[#C82323] shadow-sm dark:bg-[#0E171D]"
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
            className="duo-card absolute inset-0 flex flex-col items-center justify-center gap-2 p-5"
          >
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-sky-500/15 px-3 py-0.5 text-[11px] font-black uppercase text-sky-700 dark:text-[#38BDF8]">
                {item.partOfSpeech}
              </span>
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-black text-amber-700 dark:text-[#FCD34D]">
                TSL #{item.frequencyRank}
              </span>
            </div>
            {(() => {
              const ill = matchVocabIllustration(`${item.word} ${item.exampleEn}`);
              return ill ? <BusinessIllustration name={ill} size={54} /> : null;
            })()}
            <div className="text-center text-3xl font-black tracking-tight text-[#1E293B] dark:text-[#F4F8FB]">
              {item.word}
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#64748B] dark:text-[#94A8B8]">
              <RotateCw className="h-3.5 w-3.5" />
              Glisse ou touche pour retourner
            </div>
          </div>

          {/* Back (FR + EN/FR examples) */}
          <div
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
            className="duo-card absolute inset-0 flex flex-col items-center justify-center gap-2 border-sky-300 bg-sky-50 p-5 text-center dark:border-sky-500/40 dark:bg-[#132C3C]"
          >
            <div className="text-2xl font-black text-[#1899D6] dark:text-[#7DD3FC]">
              {item.translationFr}
            </div>
            <p className="text-xs font-extrabold italic leading-snug text-[#1E293B] dark:text-[#F4F8FB]">
              « {item.exampleEn} »
            </p>
            <p className="text-[11px] font-bold leading-snug text-[#475569] dark:text-slate-300">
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
  const [sourceTab, setSourceTab] = useState<'categories' | 'playlists'>('categories');
  const [playlists, setPlaylists] = useState<VocabPlaylistRecord[]>([]);
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);

  const [deck, setDeck] = useState<VocabDeckId>('tsl');
  const [selectedPack, setSelectedPack] = useState<number | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('unknown');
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

  // Playlist creation / rename / menu / bottom sheet states
  const [creatingPlaylist, setCreatingPlaylist] = useState(false);
  const [newPlName, setNewPlName] = useState('');
  const [newPlColor, setNewPlColor] = useState(PLAYLIST_COLORS[0]);
  const [openMenuPlId, setOpenMenuPlId] = useState<string | null>(null);
  const [renamingPlId, setRenamingPlId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [sheetWord, setSheetWord] = useState<TslVocabItem | null>(null);
  const [sheetCreating, setSheetCreating] = useState(false);
  const [sheetNewName, setSheetNewName] = useState('');
  const [playlistToast, setPlaylistToast] = useState<{ id: string; text: string } | null>(null);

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
      getVocabPlaylists().catch(() => [] as VocabPlaylistRecord[]),
    ])
      .then(([data, ff, iv, statusMap, pls]) => {
        if (!active) return;
        setBundle(data);
        setFalseFriends(ff);
        setIrregularVerbs(iv);
        setVocabStatuses(statusMap);
        setPlaylists(pls);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshPlaylists = async () => {
    try {
      const next = await getVocabPlaylists();
      setPlaylists(next);
    } catch {
      // ignore
    }
  };

  const allDecksMap = useMemo(() => {
    const map = new Map<string, TslVocabItem>();
    for (const item of bundle?.items ?? []) map.set(item.id, item);
    for (const item of falseFriends) map.set(item.id, item);
    for (const item of irregularVerbs) map.set(item.id, item);
    return map;
  }, [bundle, falseFriends, irregularVerbs]);

  const allItems = useMemo(() => {
    if (deck === 'false-friends') return falseFriends;
    if (deck === 'irregular-verbs') return irregularVerbs;
    return bundle?.items ?? [];
  }, [deck, falseFriends, irregularVerbs, bundle]);

  const totalPacks = useMemo(() => {
    if (deck !== 'tsl' || allItems.length === 0) return 0;
    return Math.ceil(allItems.length / PACK_SIZE);
  }, [deck, allItems.length]);

  const activePlaylist = useMemo(
    () => (activePlaylistId ? playlists.find((p) => p.id === activePlaylistId) ?? null : null),
    [activePlaylistId, playlists],
  );

  // Scoped items BEFORE status filter (Catégorie OU Playlist × Recherche)
  const scopedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (sourceTab === 'playlists' && activePlaylist) {
      return activePlaylist.wordIds
        .map((id) => allDecksMap.get(id))
        .filter((item): item is TslVocabItem => Boolean(item))
        .filter((item) => {
          if (!q) return true;
          return (
            item.word.toLowerCase().includes(q) ||
            item.translationFr.toLowerCase().includes(q) ||
            item.exampleEn.toLowerCase().includes(q)
          );
        });
    }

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
  }, [sourceTab, activePlaylist, allDecksMap, allItems, deck, selectedPack, selectedTheme, searchQuery]);

  // Exact counts strictly scoped to active category or playlist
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
    return { all: scopedItems.length, unknown, review, known };
  }, [scopedItems, vocabStatuses]);

  // Strict cross-filter applied to BOTH Flashcards AND Liste
  const filteredCards = useMemo(() => {
    if (statusFilter === 'all') return scopedItems;
    return scopedItems.filter((item) => (vocabStatuses[item.id] ?? 'unknown') === statusFilter);
  }, [scopedItems, vocabStatuses, statusFilter]);

  const listItems = filteredCards;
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

  const activeCategoryLabel = useMemo(() => {
    if (selectedTheme !== 'all') {
      return ETS_THEMES.find((t) => t.id === selectedTheme)?.titleFr ?? 'Catégorie';
    }
    if (deck === 'false-friends') return 'Faux amis';
    if (deck === 'irregular-verbs') return 'Verbes irréguliers';
    if (selectedPack !== 'all') return `TSL Paquet ${selectedPack}`;
    return 'TSL 1.2';
  }, [selectedTheme, deck, selectedPack]);

  const isWordInAnyPlaylist = (wordId: string) =>
    playlists.some((pl) => pl.wordIds.includes(wordId));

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

    if (statusFilter === 'all') {
      setCardIdx((idx) => (filteredCards.length > 0 ? (idx + 1) % filteredCards.length : 0));
    } else {
      setCardIdx((idx) => (filteredCards.length <= 1 ? 0 : idx % (filteredCards.length - 1)));
    }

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

  const handleCreatePlaylist = async () => {
    const trimmed = newPlName.trim();
    if (!trimmed) return;
    sfx.playTileTap();
    await createPlaylist(trimmed, [], newPlColor);
    setNewPlName('');
    setCreatingPlaylist(false);
    await refreshPlaylists();
  };

  const handleSaveReviewAsPlaylist = async () => {
    const reviewIds = scopedItems
      .filter((item) => (vocabStatuses[item.id] ?? 'unknown') === 'review')
      .map((item) => item.id);
    if (reviewIds.length === 0) return;
    sfx.playCorrect(1);
    const created = await createPlaylist(`À revoir · ${activeCategoryLabel}`, reviewIds, '#FF4B4B');
    await refreshPlaylists();
    setPlaylistToast({
      id: created.id,
      text: `Playlist « ${created.name} » créée (${reviewIds.length} mots)`,
    });
    window.setTimeout(() => {
      setPlaylistToast((prev) => (prev?.id === created.id ? null : prev));
    }, 4500);
  };

  const handleToggleInSheet = async (playlistId: string) => {
    if (!sheetWord) return;
    sfx.playTileTap();
    await toggleWordInPlaylist(playlistId, sheetWord.id);
    await refreshPlaylists();
  };

  const handleSheetCreateAndAdd = async () => {
    if (!sheetWord) return;
    const trimmed = sheetNewName.trim();
    if (!trimmed) return;
    sfx.playTileTap();
    await createPlaylist(trimmed, [sheetWord.id], '#1CB0F6');
    setSheetNewName('');
    setSheetCreating(false);
    await refreshPlaylists();
  };

  const handleRemoveFromActivePlaylist = async (wordId: string) => {
    if (!activePlaylist) return;
    sfx.playTileTap();
    await removeWordFromPlaylist(activePlaylist.id, wordId);
    await refreshPlaylists();
  };

  const showPlaylistsHome = sourceTab === 'playlists' && !activePlaylist;

  return (
    <div className="mx-auto flex w-full max-w-[430px] flex-col overflow-x-hidden bg-[#F7F9FB] pb-28 dark:bg-[#0E171D]">
      <audio ref={audioRef} preload="none" className="hidden" />
      <TopAppBar
        userStats={userStats}
        onOpenStats={onOpenStats}
        onOpenSettings={onOpenSettings}
      />

      <main className="min-w-0 space-y-3.5 px-4 pt-3.5">
        {/* Compact Header */}
        <div className="flex min-w-0 items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-xl font-black tracking-tight text-[#1E293B] dark:text-[#F4F8FB]">
              Vocabulaire TSL
            </h1>
            <p className="text-xs font-bold text-[#64748B] dark:text-[#94A8B8]">
              {loading
                ? 'Chargement…'
                : `${scopedItems.length} mots · ${statusCounts.known} connus · ${statusCounts.review} à revoir`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPodcastOpen(true)}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-sky-300 border-b-[3px] border-b-sky-400 bg-sky-50 px-2.5 text-[11px] font-black text-sky-700 active:translate-y-[1px] dark:border-sky-500/40 dark:border-b-[#0A1116] dark:bg-[#16232B] dark:text-[#38BDF8]"
          >
            <AppIcon name="headphones" size={16} />
            Trajet
          </button>
        </div>

        {/* Source Switcher: Catégories | Mes playlists (N) */}
        <div className="grid grid-cols-2 gap-1 rounded-2xl border border-slate-200 bg-slate-100 p-1 dark:border-white/[0.08] dark:bg-[#0E171D]">
          <button
            type="button"
            data-testid="source-tab-categories"
            onClick={() => {
              setSourceTab('categories');
              setActivePlaylistId(null);
              setCardIdx(0);
              setFlipped(false);
            }}
            className={`min-h-[40px] rounded-xl text-xs font-black transition-all ${
              sourceTab === 'categories'
                ? 'border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-white/10 dark:bg-[#1F303B] dark:text-white'
                : 'border border-transparent text-slate-500 dark:text-[#94A8B8]'
            }`}
          >
            Catégories
          </button>
          <button
            type="button"
            data-testid="source-tab-playlists"
            onClick={() => {
              setSourceTab('playlists');
              setActivePlaylistId(null);
              setCardIdx(0);
              setFlipped(false);
            }}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl text-xs font-black transition-all ${
              sourceTab === 'playlists'
                ? 'border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-white/10 dark:bg-[#1F303B] dark:text-white'
                : 'border border-transparent text-slate-500 dark:text-[#94A8B8]'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            Mes playlists ({playlists.length})
          </button>
        </div>

        {/* Toast confirmation after saving À revoir playlist */}
        {playlistToast && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
            <span className="truncate">{playlistToast.text}</span>
            <button
              type="button"
              onClick={() => {
                setSourceTab('playlists');
                setActivePlaylistId(playlistToast.id);
                setStatusFilter('all');
                setCardIdx(0);
                setPlaylistToast(null);
              }}
              className="shrink-0 rounded-lg bg-[#58CC02] px-2.5 py-1 text-[10px] font-black uppercase text-white"
            >
              Ouvrir
            </button>
          </div>
        )}

        {/* PLAYLISTS HOME VIEW */}
        {showPlaylistsHome ? (
          <div className="space-y-3">
            {!creatingPlaylist ? (
              <button
                type="button"
                data-testid="new-playlist-btn"
                onClick={() => setCreatingPlaylist(true)}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-b-[4px] border-[#46A302] bg-[#58CC02] px-4 text-xs font-black uppercase tracking-wider text-white transition-transform active:translate-y-[2px] active:border-b-2"
              >
                <Plus className="h-4 w-4 stroke-[3]" />
                Nouvelle playlist
              </button>
            ) : (
              <div className="duo-card space-y-3 p-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-black text-[#1E293B] dark:text-[#F4F8FB]">
                    Créer une playlist
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setCreatingPlaylist(false);
                      setNewPlName('');
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1F303B]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <input
                  type="text"
                  data-testid="new-playlist-name-input"
                  value={newPlName}
                  onChange={(e) => setNewPlName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleCreatePlaylist();
                  }}
                  placeholder="Ex. : Mots difficiles Part 7"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[16px] font-bold text-[#1E293B] placeholder:text-slate-400 focus:border-[#1CB0F6] focus:outline-none dark:border-white/[0.08] dark:bg-[#0E171D] dark:text-[#F4F8FB]"
                />
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                    Couleur :
                  </span>
                  {PLAYLIST_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewPlColor(c)}
                      aria-label={`Couleur ${c}`}
                      className={`h-7 w-7 rounded-full transition-transform ${
                        newPlColor === c ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#16232B]' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCreatingPlaylist(false);
                      setNewPlName('');
                    }}
                    className="min-h-[42px] rounded-xl border border-slate-200 bg-slate-100 text-xs font-black text-slate-600 dark:border-white/[0.08] dark:bg-[#1F303B] dark:text-[#94A8B8]"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    data-testid="confirm-create-playlist-btn"
                    onClick={() => void handleCreatePlaylist()}
                    disabled={!newPlName.trim()}
                    className="min-h-[42px] rounded-xl border-b-[3px] border-[#46A302] bg-[#58CC02] text-xs font-black uppercase text-white disabled:opacity-45"
                  >
                    Créer
                  </button>
                </div>
              </div>
            )}

            {playlists.length === 0 ? (
              <div className="duo-card space-y-2 p-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/15 text-[#1CB0F6]">
                  <Bookmark className="h-6 w-6" />
                </div>
                <p className="text-sm font-black text-[#1E293B] dark:text-[#F4F8FB]">
                  Aucune playlist pour l’instant
                </p>
                <p className="text-xs font-bold text-[#64748B] dark:text-[#94A8B8]">
                  Crée ta première liste ou tape sur l’icône marque-page d’une flashcard.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {playlists.map((pl) => {
                  const reviewCount = pl.wordIds.filter(
                    (id) => (vocabStatuses[id] ?? 'unknown') === 'review',
                  ).length;
                  const accent = pl.color ?? '#1CB0F6';
                  const isRenaming = renamingPlId === pl.id;

                  return (
                    <div
                      key={pl.id}
                      data-testid={`playlist-card-${pl.id}`}
                      className="duo-card relative p-3.5"
                    >
                      {isRenaming ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={renameText}
                            onChange={(e) => setRenameText(e.target.value)}
                            className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[16px] font-bold text-[#1E293B] dark:border-white/[0.08] dark:bg-[#0E171D] dark:text-[#F4F8FB]"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setRenamingPlId(null)}
                              className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-600 dark:bg-[#1F303B] dark:text-[#94A8B8]"
                            >
                              Annuler
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!renameText.trim()) return;
                                await renamePlaylist(pl.id, renameText.trim());
                                setRenamingPlId(null);
                                await refreshPlaylists();
                              }}
                              className="rounded-lg bg-[#58CC02] px-3 py-1.5 text-xs font-black text-white"
                            >
                              Enregistrer
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setActivePlaylistId(pl.id);
                              setStatusFilter('all');
                              setCardIdx(0);
                              setFlipped(false);
                              setSearchQuery('');
                              setMode('flashcards');
                            }}
                            className="flex min-w-0 flex-1 items-center gap-3 text-left"
                          >
                            <span
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white"
                              style={{ backgroundColor: accent }}
                            >
                              <Bookmark className="h-5 w-5 fill-white" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-sm font-black text-[#1E293B] dark:text-[#F4F8FB]">
                                {pl.name}
                              </div>
                              <div className="text-[11px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                                {pl.wordIds.length} mot{pl.wordIds.length > 1 ? 's' : ''}
                                {reviewCount > 0 ? ` · ${reviewCount} à revoir` : ''}
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            data-testid={`playlist-open-${pl.id}`}
                            onClick={() => {
                              setActivePlaylistId(pl.id);
                              setStatusFilter('all');
                              setCardIdx(0);
                              setFlipped(false);
                              setSearchQuery('');
                              setMode('flashcards');
                            }}
                            className="min-h-[38px] shrink-0 rounded-xl bg-sky-500/15 px-3 text-[11px] font-black text-sky-700 dark:text-[#38BDF8]"
                          >
                            Réviser
                          </button>

                          <div className="relative">
                            <button
                              type="button"
                              aria-label={`Options pour ${pl.name}`}
                              onClick={() =>
                                setOpenMenuPlId((cur) => (cur === pl.id ? null : pl.id))
                              }
                              className="flex h-10 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1F303B]"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>
                            {openMenuPlId === pl.id && (
                              <div className="absolute right-0 top-10 z-30 w-36 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-white/10 dark:bg-[#1F303B]">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuPlId(null);
                                    setRenamingPlId(pl.id);
                                    setRenameText(pl.name);
                                  }}
                                  className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs font-black text-[#1E293B] hover:bg-slate-50 dark:text-[#F4F8FB] dark:hover:bg-[#16232B]"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  Renommer
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    setOpenMenuPlId(null);
                                    await deletePlaylist(pl.id);
                                    await refreshPlaylists();
                                  }}
                                  className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs font-black text-[#FF4B4B] hover:bg-rose-50 dark:hover:bg-rose-950/30"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Supprimer
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Active Playlist Header Banner */}
            {sourceTab === 'playlists' && activePlaylist && (
              <div className="duo-card flex items-center gap-2.5 p-3">
                <button
                  type="button"
                  onClick={() => {
                    setActivePlaylistId(null);
                    setSearchQuery('');
                  }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-600 dark:border-white/[0.08] dark:bg-[#1F303B] dark:text-[#F4F8FB]"
                  aria-label="Retour aux playlists"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: activePlaylist.color ?? '#1CB0F6' }}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-black text-[#1E293B] dark:text-[#F4F8FB]">
                    {activePlaylist.name}
                  </div>
                  <div className="text-[11px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                    {activePlaylist.wordIds.length} mots dans la playlist
                  </div>
                </div>
              </div>
            )}

            {/* Categories-only controls (Deck, Packs, Theme pills) */}
            {sourceTab === 'categories' && (
              <>
                {/* Deck selector */}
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
                      className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-black transition-colors ${
                        deck === d.id
                          ? 'border-purple-400 bg-purple-500/15 text-purple-700 dark:text-purple-300'
                          : 'border-slate-200 bg-white text-slate-600 dark:border-white/[0.08] dark:bg-[#16232B] dark:text-[#94A8B8]'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>

                {/* 50-word packs (default ALL 1250) */}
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
                      className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-black ${
                        selectedPack === 'all'
                          ? 'border-emerald-400 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-white/[0.08] dark:bg-[#16232B] dark:text-[#94A8B8]'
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
                          className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-black ${
                            selectedPack === pIdx
                              ? 'border-sky-400 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                              : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-white/[0.08] dark:bg-[#16232B] dark:text-[#94A8B8]'
                          }`}
                        >
                          Paquet {pIdx} ({start}–{end})
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Theme filter pills */}
                <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                  <button
                    type="button"
                    onClick={() => handleThemeChange('all')}
                    className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-black transition-colors ${
                      selectedTheme === 'all'
                        ? 'border-sky-400 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                        : 'border-slate-200 bg-white text-slate-600 dark:border-white/[0.08] dark:bg-[#16232B] dark:text-[#94A8B8]'
                    }`}
                  >
                    Tous ({allItems.length})
                  </button>
                  {availableThemes.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleThemeChange(t.id)}
                      className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-black transition-colors ${
                        selectedTheme === t.id
                          ? 'text-white'
                          : 'border-slate-200 bg-white text-slate-600 dark:border-white/[0.08] dark:bg-[#16232B] dark:text-[#94A8B8]'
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
              </>
            )}

            {/* Mode toggle: Flashcards / Paires / Liste */}
            <div className="grid grid-cols-3 gap-1 rounded-2xl border border-slate-200 bg-slate-100 p-1 dark:border-white/[0.08] dark:bg-[#0E171D]">
              <button
                type="button"
                onClick={() => setMode('flashcards')}
                className={`flex min-h-[40px] items-center justify-center gap-1 rounded-xl text-[11px] font-black transition-all ${
                  mode === 'flashcards'
                    ? 'border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-white/10 dark:bg-[#1F303B] dark:text-white'
                    : 'border border-transparent text-slate-500 dark:text-[#94A8B8]'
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
                    ? 'border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-white/10 dark:bg-[#1F303B] dark:text-white'
                    : 'border border-transparent text-slate-500 dark:text-[#94A8B8]'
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
                    ? 'border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-white/10 dark:bg-[#1F303B] dark:text-white'
                    : 'border border-transparent text-slate-500 dark:text-[#94A8B8]'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Liste ({listItems.length})
              </button>
            </div>

            {/* Search bar (16px iOS-safe) */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCardIdx(0);
                  setFlipped(false);
                  setListVisibleCount(LIST_PAGE_SIZE);
                }}
                placeholder={
                  sourceTab === 'playlists'
                    ? 'Rechercher dans la playlist…'
                    : 'Rechercher sur les 1 250 mots…'
                }
                className="min-h-[44px] w-full rounded-2xl border border-slate-200 bg-white pl-10 pr-9 text-[16px] font-bold text-[#1E293B] placeholder:text-slate-400 focus:border-[#1CB0F6] focus:outline-none dark:border-white/[0.08] dark:bg-[#16232B] dark:text-[#F4F8FB]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Effacer la recherche"
                  className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1F303B]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* 4-Status Cross-Filter Tabs (Flashcards AND Liste) */}
            {(mode === 'flashcards' || mode === 'list') && (
              <div
                className="flex gap-1.5 overflow-x-auto pb-0.5"
                role="tablist"
                aria-label="Filtre de statut croisé"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === 'all'}
                  data-testid="vocab-tab-all"
                  onClick={() => {
                    setStatusFilter('all');
                    setCardIdx(0);
                    setFlipped(false);
                  }}
                  className={`min-h-[38px] shrink-0 rounded-xl border px-2.5 text-[11px] font-black transition-all ${
                    statusFilter === 'all'
                      ? 'border-slate-400 bg-slate-200 text-slate-900 dark:border-white/25 dark:bg-[#1F303B] dark:text-white'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-white/[0.08] dark:bg-[#16232B] dark:text-[#94A8B8]'
                  }`}
                >
                  Tous ({statusCounts.all})
                </button>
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
                  className={`min-h-[38px] shrink-0 rounded-xl border px-2.5 text-[11px] font-black transition-all ${
                    statusFilter === 'unknown'
                      ? 'border-sky-400 bg-sky-500/15 text-sky-700 dark:text-[#38BDF8]'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-white/[0.08] dark:bg-[#16232B] dark:text-[#94A8B8]'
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
                  className={`min-h-[38px] shrink-0 rounded-xl border px-2.5 text-[11px] font-black transition-all ${
                    statusFilter === 'review'
                      ? 'border-rose-400 bg-rose-500/15 text-rose-700 dark:text-[#FF8A8A]'
                      : 'border-slate-200 bg-white text-rose-600 dark:border-white/[0.08] dark:bg-[#16232B] dark:text-[#FF8A8A]'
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
                  className={`min-h-[38px] shrink-0 rounded-xl border px-2.5 text-[11px] font-black transition-all ${
                    statusFilter === 'known'
                      ? 'border-emerald-400 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 bg-white text-emerald-700 dark:border-white/[0.08] dark:bg-[#16232B] dark:text-emerald-300'
                  }`}
                >
                  Connus ({statusCounts.known})
                </button>
              </div>
            )}

            {/* Shortcut: Save current category's À revoir as a playlist */}
            {sourceTab === 'categories' &&
              statusFilter === 'review' &&
              statusCounts.review > 0 && (
                <button
                  type="button"
                  data-testid="save-review-as-playlist-btn"
                  onClick={() => void handleSaveReviewAsPlaylist()}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-rose-400/50 bg-rose-50 px-3 text-xs font-black text-rose-700 transition-colors active:scale-[0.99] dark:bg-rose-950/35 dark:text-rose-200"
                >
                  <Bookmark className="h-4 w-4" />
                  Créer une playlist avec ces {statusCounts.review} mots à revoir
                </button>
              )}

            {loading ? (
              <div className="duo-card p-8 text-center text-sm font-bold text-[#64748B] dark:text-[#94A8B8]">
                Chargement des 1 250 mots TSL 1.2…
              </div>
            ) : scopedItems.length === 0 ? (
              <div className="duo-card space-y-2 p-6 text-center">
                <p className="text-sm font-black text-[#1E293B] dark:text-[#F4F8FB]">
                  {sourceTab === 'playlists' && activePlaylist
                    ? 'Cette playlist est vide.'
                    : 'Aucun mot ne correspond à ce filtre.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (sourceTab === 'playlists') {
                      setSourceTab('categories');
                      setActivePlaylistId(null);
                    } else {
                      setSearchQuery('');
                      setSelectedPack('all');
                      handleThemeChange('all');
                    }
                  }}
                  className="rounded-xl border border-sky-400/50 bg-sky-500/15 px-4 py-2 text-xs font-black text-sky-700 dark:text-[#38BDF8]"
                >
                  {sourceTab === 'playlists' ? 'Parcourir les catégories' : 'Réinitialiser les filtres'}
                </button>
              </div>
            ) : mode === 'match' ? (
              <MatchMadnessGame
                items={filteredCards.length >= 4 ? filteredCards : scopedItems}
                onXpEarned={onStatsChanged}
              />
            ) : mode === 'list' ? (
              listItems.length === 0 ? (
                <div className="duo-card p-6 text-center text-xs font-bold text-[#64748B] dark:text-[#94A8B8]">
                  Aucun mot dans cette pile pour ce filtre.
                </div>
              ) : (
                <div className="space-y-2">
                  {listItems.slice(0, listVisibleCount).map((item, idx) => {
                    const st = vocabStatuses[item.id] ?? 'unknown';
                    const saved = isWordInAnyPlaylist(item.id);
                    return (
                      <div key={item.id} className="duo-card flex items-center gap-2 p-2.5">
                        <span className="w-9 shrink-0 font-mono text-[10px] font-black text-slate-400">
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
                            <span className="truncate text-sm font-black text-[#1E293B] dark:text-[#F4F8FB]">
                              {item.word}
                            </span>
                            {st === 'known' && (
                              <span className="shrink-0 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-black text-emerald-700 dark:text-emerald-300">
                                Connu
                              </span>
                            )}
                            {st === 'review' && (
                              <span className="shrink-0 rounded bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-black text-rose-700 dark:text-rose-300">
                                À revoir
                              </span>
                            )}
                          </div>
                          <div className="truncate text-xs font-bold text-[#1899D6] dark:text-[#38BDF8]">
                            {item.translationFr}
                          </div>
                        </button>

                        {sourceTab === 'playlists' && activePlaylist ? (
                          <button
                            type="button"
                            onClick={() => void handleRemoveFromActivePlaylist(item.id)}
                            aria-label="Retirer de la playlist"
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-rose-500 active:scale-95 dark:border-white/[0.08] dark:bg-[#1F303B]"
                          >
                            <BookmarkMinus className="h-4 w-4" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            data-testid={`list-playlist-btn-${item.id}`}
                            onClick={() => {
                              sfx.playTileTap();
                              setSheetWord(item);
                            }}
                            aria-label={`Ajouter ${item.word} à une playlist`}
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border active:scale-95 ${
                              saved
                                ? 'border-sky-400/50 bg-sky-500/15 text-[#1CB0F6]'
                                : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-white/[0.08] dark:bg-[#1F303B] dark:text-[#94A8B8]'
                            }`}
                          >
                            <Bookmark className={`h-4 w-4 ${saved ? 'fill-[#1CB0F6]' : ''}`} />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => speakWord(item)}
                          aria-label={`Écouter ${item.word}`}
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-300/60 bg-sky-50 text-sky-700 active:scale-95 dark:border-sky-500/35 dark:bg-[#1F303B] dark:text-[#38BDF8]"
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
                      className="flex min-h-[46px] w-full items-center justify-center rounded-2xl border border-sky-400/50 bg-sky-50 text-xs font-black uppercase text-sky-700 active:translate-y-[1px] dark:bg-[#16232B] dark:text-[#38BDF8]"
                    >
                      Afficher +{Math.min(LIST_PAGE_SIZE, listItems.length - listVisibleCount)} mots (
                      {listVisibleCount}/{listItems.length})
                    </button>
                  )}
                </div>
              )
            ) : filteredCards.length === 0 ? (
              /* End-of-pack summary card */
              <div className="duo-card space-y-3 p-5 text-center">
                <AppIcon
                  name={statusCounts.review > 0 ? 'target' : 'trophy'}
                  size={44}
                  className="mx-auto"
                />
                <h2 className="text-lg font-black text-[#1E293B] dark:text-[#F4F8FB]">
                  {statusFilter === 'review'
                    ? 'Pile « À revoir » vidée !'
                    : statusFilter === 'known'
                      ? 'Aucun mot marqué connu ici'
                      : 'Paquet terminé !'}
                </h2>
                <p className="text-xs font-bold text-[#64748B] dark:text-[#94A8B8]">
                  {statusCounts.known} mots connus · {statusCounts.review} mots à revoir
                </p>
                <div className="space-y-2 pt-1">
                  {sourceTab === 'categories' && statusCounts.review > 0 && (
                    <button
                      type="button"
                      data-testid="save-review-as-playlist-btn"
                      onClick={() => void handleSaveReviewAsPlaylist()}
                      className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-sky-400/50 bg-sky-50 px-4 text-xs font-black text-sky-700 dark:bg-[#1F303B] dark:text-[#38BDF8]"
                    >
                      <Bookmark className="h-4 w-4" />
                      Créer une playlist avec ces {statusCounts.review} mots à revoir
                    </button>
                  )}
                  {statusCounts.review > 0 && statusFilter !== 'review' && (
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('review');
                        setCardIdx(0);
                        setFlipped(false);
                      }}
                      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-b-[4px] border-[#EA2B2B] bg-[#FF4B4B] px-4 text-xs font-black uppercase text-white active:translate-y-[2px] active:border-b-2"
                    >
                      Revoir uniquement les {statusCounts.review} mots à revoir
                    </button>
                  )}
                  {sourceTab === 'categories' &&
                    deck === 'tsl' &&
                    typeof selectedPack === 'number' &&
                    selectedPack < totalPacks && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPack(selectedPack + 1);
                          setStatusFilter('unknown');
                          setCardIdx(0);
                          setFlipped(false);
                        }}
                        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-b-[4px] border-[#46A302] bg-[#58CC02] px-4 text-xs font-black uppercase text-white active:translate-y-[2px] active:border-b-2"
                      >
                        Passer au paquet suivant
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={() => void handleResetPack()}
                    className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-4 text-xs font-black text-slate-600 dark:border-white/[0.08] dark:bg-[#1F303B] dark:text-[#94A8B8]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Tout remettre « À apprendre »
                  </button>
                </div>
              </div>
            ) : (
              current && (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#64748B] dark:text-[#94A8B8]">
                    <span data-testid="vocab-card-counter">
                      Carte {safeCardIdx + 1} / {filteredCards.length} · Rang #{current.frequencyRank}
                    </span>
                    {ratedFeedback && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${
                          ratedFeedback.kind === 'known'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {ratedFeedback.label}
                      </span>
                    )}
                  </div>

                  <SwipeableFlashcard
                    key={current.id}
                    item={current}
                    flipped={flipped}
                    inAnyPlaylist={isWordInAnyPlaylist(current.id)}
                    onToggleFlip={() => setFlipped((f) => !f)}
                    onOpenPlaylistSheet={() => setSheetWord(current)}
                    onSwipeRate={(st) => void handleRate(st)}
                  />

                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setFlipped(false);
                        setCardIdx((i) => (i - 1 + filteredCards.length) % filteredCards.length);
                      }}
                      aria-label="Carte précédente"
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 border-b-[3px] border-b-slate-300 bg-white text-slate-600 active:translate-y-[2px] active:border-b dark:border-white/[0.08] dark:border-b-[#0A1116] dark:bg-[#16232B] dark:text-[#F4F8FB]"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => speakWord(current)}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border-b-[4px] border-[#1899D6] bg-[#1CB0F6] px-5 text-xs font-black uppercase text-white active:translate-y-[2px] active:border-b-2"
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
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 border-b-[3px] border-b-slate-300 bg-white text-slate-600 active:translate-y-[2px] active:border-b dark:border-white/[0.08] dark:border-b-[#0A1116] dark:bg-[#16232B] dark:text-[#F4F8FB]"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>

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
          </>
        )}
      </main>

      {/* Bottom Sheet: Add/Remove word in Playlists */}
      {sheetWord && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55"
          onClick={() => {
            setSheetWord(null);
            setSheetCreating(false);
            setSheetNewName('');
          }}
        >
          <div
            data-testid="playlist-bottom-sheet"
            onClick={(e) => e.stopPropagation()}
            className="mx-auto w-full max-w-[430px] rounded-t-3xl border-t border-slate-200 bg-white p-4 pb-safe shadow-2xl dark:border-white/10 dark:bg-[#16232B]"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase tracking-wider text-[#1899D6] dark:text-[#38BDF8]">
                  Enregistrer dans une playlist
                </div>
                <div className="truncate text-base font-black text-[#1E293B] dark:text-[#F4F8FB]">
                  {sheetWord.word}{' '}
                  <span className="text-xs font-bold text-[#64748B] dark:text-[#94A8B8]">
                    — {sheetWord.translationFr}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSheetWord(null);
                  setSheetCreating(false);
                  setSheetNewName('');
                }}
                aria-label="Fermer"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-[#1F303B] dark:text-[#94A8B8]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[240px] space-y-2 overflow-y-auto pb-2">
              {playlists.length === 0 && (
                <p className="py-3 text-center text-xs font-bold text-[#64748B] dark:text-[#94A8B8]">
                  Aucune playlist. Crée-en une ci-dessous !
                </p>
              )}
              {playlists.map((pl) => {
                const checked = pl.wordIds.includes(sheetWord.id);
                return (
                  <button
                    key={pl.id}
                    type="button"
                    data-testid={`sheet-toggle-${pl.id}`}
                    onClick={() => void handleToggleInSheet(pl.id)}
                    className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl border px-3 text-left transition-colors ${
                      checked
                        ? 'border-sky-400/60 bg-sky-50 dark:bg-sky-950/35'
                        : 'border-slate-200 bg-slate-50 dark:border-white/[0.08] dark:bg-[#1F303B]'
                    }`}
                  >
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: pl.color ?? '#1CB0F6' }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-black text-[#1E293B] dark:text-[#F4F8FB]">
                        {pl.name}
                      </div>
                      <div className="text-[10px] font-bold text-[#64748B] dark:text-[#94A8B8]">
                        {pl.wordIds.length} mots
                      </div>
                    </div>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 ${
                        checked
                          ? 'border-[#1CB0F6] bg-[#1CB0F6] text-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}
            </div>

            {!sheetCreating ? (
              <button
                type="button"
                data-testid="sheet-new-playlist-btn"
                onClick={() => setSheetCreating(true)}
                className="mt-2 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border-b-[3px] border-[#46A302] bg-[#58CC02] text-xs font-black uppercase text-white"
              >
                <Plus className="h-4 w-4 stroke-[3]" />
                Créer une playlist
              </button>
            ) : (
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="text"
                  data-testid="sheet-new-playlist-input"
                  value={sheetNewName}
                  onChange={(e) => setSheetNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleSheetCreateAndAdd();
                  }}
                  placeholder="Nom de la playlist…"
                  className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-[16px] font-bold text-[#1E293B] focus:border-[#1CB0F6] focus:outline-none dark:border-white/[0.08] dark:bg-[#0E171D] dark:text-[#F4F8FB]"
                />
                <button
                  type="button"
                  data-testid="sheet-create-confirm-btn"
                  onClick={() => void handleSheetCreateAndAdd()}
                  disabled={!sheetNewName.trim()}
                  className="min-h-[44px] shrink-0 rounded-xl bg-[#58CC02] px-4 text-xs font-black uppercase text-white disabled:opacity-45"
                >
                  OK
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <HandsFreePodcastModal
        open={podcastOpen}
        items={scopedItems.length > 0 ? scopedItems : allItems.slice(0, 30)}
        onClose={() => setPodcastOpen(false)}
      />
    </div>
  );
};
