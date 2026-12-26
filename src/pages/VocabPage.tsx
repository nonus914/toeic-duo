import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  List,
  Puzzle,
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
import { incrementDailyRoutine } from '../db/database';
import { reviewQuestion } from '../engine/fsrs';
import { sfx } from '../engine/sfx';
import { ETS_THEMES, type EtsThemeId, type UserStatsRecord } from '../types/toeic';
import { TopAppBar } from '../components/ui/TopAppBar';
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
  const [tierLimit, setTierLimit] = useState<100 | 250 | 500 | 1250>(100);
  const [selectedPack, setSelectedPack] = useState<number | 'all'>(1);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'flashcards' | 'match' | 'list'>('flashcards');
  const [selectedTheme, setSelectedTheme] = useState<EtsThemeId | 'all'>(initialUnitId);
  const [searchQuery, setSearchQuery] = useState('');
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [ratedFeedback, setRatedFeedback] = useState<string | null>(null);
  const [podcastOpen, setPodcastOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setSelectedTheme(initialUnitId);
    setCardIdx(0);
    setFlipped(false);
  }, [initialUnitId]);

  useEffect(() => {
    let active = true;
    Promise.all([
      loadTslVocab(),
      loadFoundationDeck('false-friends'),
      loadFoundationDeck('irregular-verbs'),
    ])
      .then(([data, ff, iv]) => {
        if (!active) return;
        setBundle(data);
        setFalseFriends(ff);
        setIrregularVerbs(iv);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const allItems =
    deck === 'false-friends'
      ? falseFriends
      : deck === 'irregular-verbs'
        ? irregularVerbs
        : bundle?.items ?? [];

  const availablePacks = useMemo(() => {
    if (deck !== 'tsl') return [];
    const maxRank = tierLimit;
    const count = Math.ceil(Math.min(maxRank, allItems.length) / 25);
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [deck, tierLimit, allItems.length]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter((item) => {
      if (deck === 'tsl') {
        if (item.frequencyRank > tierLimit) return false;
        if (selectedPack !== 'all' && item.packIndex !== selectedPack) return false;
      }
      if (selectedTheme !== 'all' && item.unitId !== selectedTheme) return false;
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.translationFr.toLowerCase().includes(q) ||
        item.exampleEn.toLowerCase().includes(q)
      );
    });
  }, [allItems, deck, tierLimit, selectedPack, selectedTheme, searchQuery]);

  const current: TslVocabItem | undefined =
    filtered.length > 0 ? filtered[cardIdx % filtered.length] : undefined;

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
    setRatedFeedback(null);
  };

  const speakWord = (item: TslVocabItem) => {
    sfx.play('tap');
    if (item.audioUrl && audioRef.current) {
      audioRef.current.src = item.audioUrl;
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {
        // Fallback to Web Speech API if local MP3 playback fails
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

  const handleRate = async (isCorrect: boolean, label: string) => {
    if (!current) return;
    sfx.play(isCorrect ? 'correct' : 'tap');
    try {
      await reviewQuestion(
        {
          id: current.id,
          part: 5,
          theme: current.unitId,
          prompt: current.word,
          choices: [current.translationFr],
          correctIndex: 0,
          grammarTag: 'collocation',
          explanationFr: current.tipFr,
        },
        isCorrect,
        2500,
        'hub',
        false,
        isCorrect ? 0 : -1,
      );
      await incrementDailyRoutine('vocab', 1);
    } catch {
      // ignore IndexedDB error
    }
    setRatedFeedback(`Noté : ${label}`);
    window.setTimeout(() => {
      setRatedFeedback(null);
      setFlipped(false);
      setCardIdx((i) => (filtered.length > 0 ? (i + 1) % filtered.length : 0));
      onStatsChanged();
    }, 320);
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col bg-white pb-28 dark:bg-[#131F24]">
      <audio ref={audioRef} preload="none" className="hidden" />
      <TopAppBar
        userStats={userStats}
        onOpenStats={onOpenStats}
        onOpenSettings={onOpenSettings}
      />

      <main className="space-y-4 px-4 pt-4">
        <div className="flex items-start justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <h1 className="text-2xl font-black tracking-tight text-[#3C3C3C] dark:text-white">
              Vocabulaire TSL
            </h1>
            <p className="text-xs font-bold text-[#777777] dark:text-slate-400">
              {loading
                ? 'Chargement…'
                : `${bundle?.count ?? 0}/${bundle?.totalAvailable ?? 1250} mots · CC BY-SA 4.0`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPodcastOpen(true)}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#84D8FF] border-b-[3px] bg-[#EAF7FF] px-2.5 text-[11px] font-black text-[#1899D6] active:translate-y-[1px]"
          >
            <AppIcon name="headphones" size={16} />
            Trajet
          </button>
        </div>

        {/* Deck selector: TSL 1250 / Faux amis 50 / Verbes irréguliers 60 */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'tsl' as VocabDeckId, label: `TSL 1.2 (${bundle?.count ?? 1250})` },
            { id: 'false-friends' as VocabDeckId, label: `Faux amis (${falseFriends.length})` },
            { id: 'irregular-verbs' as VocabDeckId, label: `Verbes irrég. (${irregularVerbs.length})` },
          ].map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                setDeck(d.id);
                setSelectedTheme('all');
                setCardIdx(0);
                setFlipped(false);
              }}
              className={`shrink-0 rounded-xl border-2 px-3 py-1.5 text-xs font-black transition-colors ${
                deck === d.id
                  ? 'border-[#CE82FF] bg-[#F5EBFF] text-[#7B2CBF]'
                  : 'border-[#E5E5E5] bg-white text-[#777777]'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        {/* TSL progressive tier & 25-word pack selector */}
        {deck === 'tsl' && (
          <div className="space-y-2">
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {([100, 250, 500, 1250] as const).map((limit) => (
                <button
                  key={limit}
                  type="button"
                  onClick={() => {
                    setTierLimit(limit);
                    setSelectedPack(1);
                    setCardIdx(0);
                  }}
                  className={`shrink-0 rounded-full border-2 px-2.5 py-1 text-[11px] font-black ${
                    tierLimit === limit
                      ? 'border-[#58CC02] bg-[#E8F9D4] text-[#2D6803]'
                      : 'border-[#E5E5E5] bg-white text-[#777777]'
                  }`}
                >
                  {limit === 1250 ? 'Tous (1 250)' : `Top ${limit}`}
                </button>
              ))}
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedPack('all');
                  setCardIdx(0);
                }}
                className={`shrink-0 rounded-lg border px-2 py-1 text-[10px] font-black ${
                  selectedPack === 'all'
                    ? 'border-[#1CB0F6] bg-[#DDF4FF] text-[#1899D6]'
                    : 'border-[#E5E5E5] bg-[#F7F7F7] text-[#777777]'
                }`}
              >
                Tout le palier
              </button>
              {availablePacks.map((pIdx) => (
                <button
                  key={pIdx}
                  type="button"
                  onClick={() => {
                    setSelectedPack(pIdx);
                    setCardIdx(0);
                  }}
                  className={`shrink-0 rounded-lg border px-2 py-1 text-[10px] font-black ${
                    selectedPack === pIdx
                      ? 'border-[#1CB0F6] bg-[#DDF4FF] text-[#1899D6]'
                      : 'border-[#E5E5E5] bg-[#F7F7F7] text-[#777777]'
                  }`}
                >
                  Paquet {pIdx} ({(pIdx - 1) * 25 + 1}–{Math.min(1250, pIdx * 25)})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Mode toggle: Flashcards / Match / Liste */}
        <div className="grid grid-cols-3 gap-1 rounded-2xl border-2 border-[#E5E5E5] bg-[#F7F7F7] p-1 dark:border-[#2B3E47] dark:bg-[#1B2B33]">
          <button
            type="button"
            onClick={() => setMode('flashcards')}
            className={`flex min-h-[42px] items-center justify-center gap-1 rounded-xl text-[11px] font-black transition-all ${
              mode === 'flashcards'
                ? 'border-2 border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]'
                : 'border-2 border-transparent text-[#777777]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Flashcards
          </button>
          <button
            type="button"
            onClick={() => setMode('match')}
            className={`flex min-h-[42px] items-center justify-center gap-1 rounded-xl text-[11px] font-black transition-all ${
              mode === 'match'
                ? 'border-2 border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]'
                : 'border-2 border-transparent text-[#777777]'
            }`}
          >
            <Puzzle className="h-3.5 w-3.5" />
            Paires
          </button>
          <button
            type="button"
            onClick={() => setMode('list')}
            className={`flex min-h-[42px] items-center justify-center gap-1 rounded-xl text-[11px] font-black transition-all ${
              mode === 'list'
                ? 'border-2 border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]'
                : 'border-2 border-transparent text-[#777777]'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Liste ({filtered.length})
          </button>
        </div>

        {/* Instant search bar */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCardIdx(0);
              setFlipped(false);
            }}
            placeholder="Rechercher un mot anglais ou français…"
            className="min-h-[44px] w-full rounded-2xl border-2 border-[#E5E5E5] bg-white pl-10 pr-9 text-xs font-bold text-[#3C3C3C] placeholder:text-[#94A3B8] focus:border-[#1CB0F6] focus:outline-none dark:border-[#2B3E47] dark:bg-[#1B2B33] dark:text-white"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Effacer la recherche"
              className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#94A3B8] hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Unit / Theme filter pills */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => handleThemeChange('all')}
            className={`shrink-0 rounded-full border-2 px-3 py-1.5 text-xs font-black transition-colors ${
              selectedTheme === 'all'
                ? 'border-[#1CB0F6] bg-[#DDF4FF] text-[#1899D6]'
                : 'border-[#E5E5E5] bg-white text-[#777777]'
            }`}
          >
            Tous ({allItems.length})
          </button>
          {availableThemes.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleThemeChange(t.id)}
              className={`shrink-0 rounded-full border-2 px-3 py-1.5 text-xs font-black transition-colors ${
                selectedTheme === t.id
                  ? 'text-white'
                  : 'border-[#E5E5E5] bg-white text-[#777777]'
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

        {loading ? (
          <div className="duo-card p-8 text-center text-sm font-bold text-[#777777]">
            Chargement des 400 mots TSL 1.2…
          </div>
        ) : filtered.length === 0 ? (
          <div className="duo-card p-6 text-center space-y-2">
            <p className="text-sm font-black text-[#3C3C3C] dark:text-white">
              Aucun mot ne correspond à ce filtre.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                handleThemeChange('all');
              }}
              className="rounded-xl border-2 border-[#84D8FF] bg-[#DDF4FF] px-4 py-2 text-xs font-black text-[#1899D6]"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : mode === 'match' ? (
          <MatchMadnessGame items={filtered} onXpEarned={onStatsChanged} />
        ) : mode === 'list' ? (
          <div className="space-y-2 max-h-[54dvh] overflow-y-auto pr-0.5">
            {filtered.map((item, idx) => (
              <div
                key={item.id}
                className="duo-card flex items-center gap-3 p-3 bg-white dark:bg-[#1B2B33]"
              >
                <span className="font-mono text-[10px] font-black text-[#94A3B8] w-9 shrink-0">
                  #{item.frequencyRank}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCardIdx(idx);
                    setFlipped(false);
                    setMode('flashcards');
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-black text-[#3C3C3C] dark:text-white truncate">
                      {item.word}
                    </span>
                    <span className="rounded bg-[#F0F0F0] px-1.5 py-0.5 text-[9px] font-black uppercase text-[#777777]">
                      {item.partOfSpeech}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-[#1899D6] truncate">
                    {item.translationFr}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => speakWord(item)}
                  aria-label={`Écouter ${item.word}`}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6] active:scale-95"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          current && (
            <div className="space-y-4">
              {/* Flip counter */}
              <div className="flex items-center justify-between text-xs font-extrabold text-[#777777]">
                <span>
                  Carte {(cardIdx % filtered.length) + 1} / {filtered.length} · Rang #
                  {current.frequencyRank}
                </span>
                {ratedFeedback && (
                  <span className="rounded-full bg-[#E8F9D4] px-2.5 py-0.5 text-[#46A302]">
                    {ratedFeedback}
                  </span>
                )}
              </div>

              {/* 3D flippable flashcard */}
              <div style={{ perspective: 1000 }}>
                <motion.button
                  type="button"
                  onClick={() => setFlipped((f) => !f)}
                  animate={{ rotateY: flipped ? 180 : 0 }}
                  transition={{ duration: 0.42, ease: 'easeOut' }}
                  style={{ transformStyle: 'preserve-3d' }}
                  className="relative flex h-[250px] w-full items-center justify-center focus:outline-none"
                  aria-label="Retourner la flashcard"
                >
                  {/* Front (EN) */}
                  <div
                    style={{ backfaceVisibility: 'hidden' }}
                    className="duo-card absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 bg-white dark:bg-[#1B2B33]"
                  >
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[#DDF4FF] px-3 py-0.5 text-[11px] font-black uppercase text-[#1899D6]">
                        {current.partOfSpeech}
                      </span>
                      <span className="rounded-full bg-[#FFF3D6] px-2.5 py-0.5 font-mono text-[10px] font-black text-[#C76C00]">
                        TSL #{current.frequencyRank}
                      </span>
                    </div>
                    <div className="text-3xl font-black tracking-tight text-[#3C3C3C] dark:text-white text-center">
                      {current.word}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#777777]">
                      <RotateCw className="h-3.5 w-3.5" />
                      Touche pour retourner
                    </div>
                  </div>

                  {/* Back (FR + EN/FR examples) */}
                  <div
                    style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                    className="duo-card absolute inset-0 flex flex-col items-center justify-center gap-2 p-5 bg-[#EAF7FF] border-[#84D8FF] text-center"
                  >
                    <div className="text-2xl font-black text-[#1899D6]">
                      {current.translationFr}
                    </div>
                    <p className="text-xs font-extrabold italic text-[#3C3C3C] leading-snug">
                      « {current.exampleEn} »
                    </p>
                    <p className="text-[11px] font-bold text-[#555555] leading-snug">
                      {current.exampleFr}
                    </p>
                    {current.audioUrl && (
                      <span className="mt-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-black text-[#46A302] border border-[#58CC02]/40">
                        Audio neural HD disponible
                      </span>
                    )}
                  </div>
                </motion.button>
              </div>

              {/* Audio + prev/next controls */}
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setFlipped(false);
                    setCardIdx((i) => (i - 1 + filtered.length) % filtered.length);
                  }}
                  aria-label="Carte précédente"
                  className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#E5E5E5] bg-white text-[#777777] shadow-[0_3px_0_#E5E5E5]"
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
                    setCardIdx((i) => (i + 1) % filtered.length);
                  }}
                  aria-label="Carte suivante"
                  className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#E5E5E5] bg-white text-[#777777] shadow-[0_3px_0_#E5E5E5]"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              {/* FSRS Rating buttons */}
              <div className="grid grid-cols-4 gap-2 pt-1">
                {[
                  { label: 'À revoir', ok: false, bg: '#FF4B4B', shadow: '#EA2B2B' },
                  { label: 'Difficile', ok: false, bg: '#FF9600', shadow: '#E07B00' },
                  { label: 'Bien', ok: true, bg: '#1CB0F6', shadow: '#1899D6' },
                  { label: 'Facile', ok: true, bg: '#58CC02', shadow: '#46A302' },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => void handleRate(btn.ok, btn.label)}
                    className="min-h-[44px] rounded-xl border-b-[4px] px-1 text-[11px] font-black text-white transition-transform active:translate-y-[2px] active:border-b-2"
                    style={{ backgroundColor: btn.bg, borderBottomColor: btn.shadow }}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>
          )
        )}
      </main>

      <HandsFreePodcastModal
        open={podcastOpen}
        items={filtered.length > 0 ? filtered : allItems.slice(0, 30)}
        onClose={() => setPodcastOpen(false)}
      />
    </div>
  );
};
