import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crown,
  Headphones,
  Lock,
  Star,
  X,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { loadPathUnits } from '../services/contentLoader';
import { getLocalDateKey, updateUserSettings } from '../db/database';
import { ensureDailyQuests } from '../engine/dailyQuests';
import {
  claimUnitChest,
  isUnitChestUnlocked,
  type ChestRewardMeta,
} from '../engine/chests';
import { isNodeCompleted, isNodeUnlocked, isUnitUnlocked } from '../engine/pathLock';
import { sfx } from '../engine/sfx';
import {
  CHAPTER_META_BY_THEME,
  PATH_SECTIONS,
  STEP_LABELS,
  getSectionForTheme,
  orderUnitsBySections,
  type PathSectionId,
} from '../data/pathSections';
import type { DailyQuestsRecord, PathNode, PathUnit, UserStatsRecord } from '../types/toeic';
import { AppIcon } from '../components/ui/AppIcon';
import {
  BusinessIllustration,
  UNIT_ILLUSTRATION_MAP,
} from '../components/ui/BusinessIllustration';
import { ProgressBar } from '../components/ui/ProgressBar';
import { MiloMascot } from '../components/ui/MiloMascot';
import { CastCharacter, type ToeicAccent } from '../components/ui/CastCharacter';
import { TopAppBar } from '../components/ui/TopAppBar';

export interface PathPageProps {
  userStats: UserStatsRecord | null;
  focusUnitTheme?: string | null;
  onClearFocusUnit?: () => void;
  onStartNode: (node: PathNode, unit: PathUnit) => void;
  onJumpToUnit: (unit: PathUnit) => void;
  onStartUnitStory?: (unitId: string) => void;
  onOpenCourseChapter?: (chapterId: string) => void;
  onStartPlacementTest?: () => void;
  onToggleSfx?: () => void;
  onStatsChanged?: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
}

// Bounded S-curve offsets (max ±34px so discs + labels never clip on 375px iPhone SE)
const S_CURVE_OFFSETS = [0, -32, 26, -8];
const CAST_CYCLE: ToeicAccent[] = ['US', 'UK', 'CA', 'AU'];

const UNIT_GUIDES: Record<string, string[]> = {
  'general-business': [
    'Repère les verbes clés de négociation : renew, finalize, submit, authorize.',
    'Attention aux connecteurs : although + sujet/verbe vs despite + nom.',
    'En Part 3/4, anticipe la question dès la phase de pré-lecture.',
  ],
  offices: [
    'Vocabulaire récurrent : stapler, maintenance, agenda, filing cabinet.',
    'Part 1 : différencie « is being placed » (en cours) et « has been placed » (état).',
    'Les mémos internes placent souvent la date limite dans le 2e paragraphe.',
  ],
  personnel: [
    'Maîtrise : applicant, onboarding, benefits, promotion, annual review.',
    'Accord sujet-verbe : « Each of the candidates IS… » (singulier).',
    'Part 2 : les questions négatives (« Didn’t you…? ») testent la compréhension indirecte.',
  ],
};

interface SelectedNodeState {
  node: PathNode;
  unit: PathUnit;
  indexInUnit: number;
  anchorRect: {
    top: number;
    bottom: number;
    centerX: number;
  };
}

const TreasureChest: React.FC<{
  opened: boolean;
  unlocked: boolean;
  onOpen: () => void;
}> = ({ opened, unlocked, onOpen }) => (
  <button
    type="button"
    data-testid="unit-chest-button"
    onClick={(e) => {
      e.stopPropagation();
      onOpen();
    }}
    aria-label={
      opened
        ? 'Coffre déjà ouvert'
        : unlocked
          ? 'Ouvrir le coffre de récompense'
          : 'Coffre verrouillé — termine les 4 niveaux'
    }
    className={`group relative flex h-[58px] w-[76px] flex-col items-center justify-center transition-transform active:scale-95 ${
      unlocked && !opened ? 'animate-duo-float' : !unlocked ? 'opacity-65 grayscale-[30%]' : ''
    }`}
  >
    <img
      src={opened ? '/assets/icons/chest-open.svg' : '/assets/icons/chest-closed.svg'}
      alt=""
      className="h-[48px] w-[62px] object-contain drop-shadow-[0_3px_0_rgba(0,0,0,0.14)]"
      draggable={false}
    />
    {unlocked && !opened && (
      <span className="absolute -top-2 rounded-full border border-[#E5A800] bg-[#FFC800] px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-[#4A3200]">
        Ouvrir
      </span>
    )}
    {!unlocked && !opened && (
      <span className="mt-0.5 inline-flex items-center gap-0.5 rounded-full bg-[#E2E8F0] px-1.5 py-0.5 text-[9px] font-black text-[#475569] dark:bg-[#1F303B] dark:text-[#94A8B8]">
        <Lock className="h-2.5 w-2.5" /> 4/4
      </span>
    )}
  </button>
);

/** Subtle SVG curved spine linking the 4 chapter nodes */
const ChapterCurveSpine: React.FC<{ offsets: number[]; color: string; rowCount: number }> = ({
  offsets,
  color,
  rowCount,
}) => {
  const rowStep = 122;
  const height = Math.max(200, (rowCount - 1) * rowStep + 64);
  const cx = 140;
  const pts = offsets.map((dx, i) => ({ x: cx + dx, y: 36 + i * rowStep }));
  let d = '';
  for (let i = 0; i < pts.length; i += 1) {
    const p = pts[i];
    if (i === 0) {
      d += `M ${p.x} ${p.y}`;
    } else {
      const prev = pts[i - 1];
      const midY = (prev.y + p.y) / 2;
      d += ` C ${prev.x} ${midY}, ${p.x} ${midY}, ${p.x} ${p.y}`;
    }
  }
  return (
    <svg
      width={280}
      height={height}
      viewBox={`0 0 280 ${height}`}
      className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2"
      aria-hidden="true"
    >
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray="10 12"
        className="text-[#CBD5E1] dark:text-[#233642]"
      />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        strokeOpacity="0.32"
      />
    </svg>
  );
};

export const PathPage: React.FC<PathPageProps> = ({
  userStats,
  focusUnitTheme,
  onClearFocusUnit,
  onStartNode,
  onJumpToUnit,
  onStartUnitStory,
  onOpenCourseChapter,
  onStartPlacementTest,
  onToggleSfx,
  onStatsChanged,
  onOpenStats,
  onOpenSettings,
}) => {
  const [rawUnits, setRawUnits] = useState<PathUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<SelectedNodeState | null>(null);
  const [guideUnit, setGuideUnit] = useState<PathUnit | null>(null);
  const [questsRecord, setQuestsRecord] = useState<DailyQuestsRecord | null>(null);
  const [questsExpanded, setQuestsExpanded] = useState(false);
  const [chestModal, setChestModal] = useState<ChestRewardMeta | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [shakingNodeId, setShakingNodeId] = useState<string | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<PathSectionId>('sec-0');
  const [activeChapterCode, setActiveChapterCode] = useState<string>('0.1');

  useEffect(() => {
    let active = true;
    loadPathUnits()
      .then((data) => {
        if (!active) return;
        setRawUnits(data);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Erreur de chargement du parcours.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const units = useMemo(() => orderUnitsBySections(rawUnits), [rawUnits]);

  // Track visible section & chapter while scrolling for sticky banner + TopAppBar selector
  useEffect(() => {
    if (loading || units.length === 0 || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const topEntry = visible[0];
        if (!topEntry) return;
        const theme = topEntry.target.getAttribute('data-unit-theme') as PathUnit['theme'] | null;
        if (!theme) return;
        const meta = CHAPTER_META_BY_THEME[theme];
        if (meta) {
          setActiveSectionId(meta.sectionId);
          setActiveChapterCode(meta.code);
        }
      },
      { rootMargin: '-96px 0px -65% 0px', threshold: 0.05 },
    );

    const els = document.querySelectorAll<HTMLElement>('[data-unit-theme]');
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [loading, units]);

  useEffect(() => {
    let active = true;
    void ensureDailyQuests().then((rec) => {
      if (active) setQuestsRecord(rec);
    });
    return () => {
      active = false;
    };
  }, [userStats?.xpTotal, userStats?.updatedAt]);

  useEffect(() => {
    const today = getLocalDateKey();
    if (userStats?.lastFreezeToastDate === today) {
      showToast('Gel de série utilisé ! Ta série est protégée.');
      void updateUserSettings({ lastFreezeToastDate: null }).then(() => {
        onStatsChanged?.();
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userStats?.lastFreezeToastDate]);

  useEffect(() => {
    if (!selectedNode) return undefined;
    const closeOnScroll = () => setSelectedNode(null);
    window.addEventListener('scroll', closeOnScroll, { passive: true });
    return () => window.removeEventListener('scroll', closeOnScroll);
  }, [selectedNode]);

  useEffect(() => {
    if (!focusUnitTheme || loading || units.length === 0) return;
    const el = document.querySelector<HTMLElement>(`[data-unit-theme="${focusUnitTheme}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const t = window.setTimeout(() => onClearFocusUnit?.(), 2200);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [focusUnitTheme, loading, units.length, onClearFocusUnit]);

  const completedNodes = userStats?.completedNodes ?? {};
  const unlockedUnits = userStats?.unlockedUnits ?? [];

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const handleSelectSection = (sectionId: PathSectionId) => {
    setActiveSectionId(sectionId);
    const el = document.querySelector<HTMLElement>(`[data-section-id="${sectionId}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Find the first unlocked incomplete node
  let activeNodeId: string | null = null;
  for (const unit of units) {
    for (const node of unit.nodes) {
      const unlocked = isNodeUnlocked(units, node.id, completedNodes, unlockedUnits);
      const passed = isNodeCompleted(completedNodes, node.id);
      if (unlocked && !passed) {
        activeNodeId = node.id;
        break;
      }
    }
    if (activeNodeId) break;
  }

  const handleOpenChest = async (unit: PathUnit, unitIndex: number) => {
    const unlocked = isUnitChestUnlocked(unit, completedNodes);
    const alreadyOpened = Boolean(userStats?.openedChests?.[unit.theme]);
    if (alreadyOpened) {
      showToast('Ce coffre a déjà été ouvert !');
      return;
    }
    if (!unlocked) {
      showToast('Valide les 4 niveaux de ce chapitre pour ouvrir ce coffre.');
      return;
    }

    const res = await claimUnitChest(unit.theme, unitIndex);
    if (!res.alreadyOpened) {
      sfx.playChestOpen();
      try {
        void confetti({
          particleCount: 70,
          spread: 72,
          origin: { y: 0.6 },
          colors: ['#FFC800', '#58CC02', '#1CB0F6', '#FF9600'],
          disableForReducedMotion: true,
        });
      } catch {
        // ignore in headless
      }
      setChestModal(res.meta);
      onStatsChanged?.();
    }
  };

  const handleTapLockedNode = (nodeId: string) => {
    setShakingNodeId(nodeId);
    setSelectedNode(null);
    showToast('Termine la leçon précédente avec au moins 1 cœur !');
    window.setTimeout(() => setShakingNodeId((prev) => (prev === nodeId ? null : prev)), 400);
  };

  const activeSectionMeta =
    PATH_SECTIONS.find((s) => s.id === activeSectionId) ?? PATH_SECTIONS[0];

  const renderNodePopover = () => {
    if (typeof document === 'undefined' || !selectedNode) return null;

    const { node, unit, indexInUnit, anchorRect } = selectedNode;
    const bestScore = completedNodes[node.id];
    const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
    const maxWidth = Math.min(340, vw - 32);
    const leftEdge = (vw - maxWidth) / 2;
    const arrowLeft = Math.max(24, Math.min(maxWidth - 24, anchorRect.centerX - leftEdge));
    const placeAbove = anchorRect.bottom + 180 > vh - 80;

    return createPortal(
      <div
        className="fixed inset-0 z-[60]"
        onClick={() => setSelectedNode(null)}
        aria-hidden="false"
      >
        <div
          data-testid="node-popover"
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            left: '16px',
            right: '16px',
            maxWidth: '340px',
            marginInline: 'auto',
            top: placeAbove ? undefined : `${anchorRect.bottom + 14}px`,
            bottom: placeAbove ? `${vh - anchorRect.top + 14}px` : undefined,
            backgroundColor: unit.color,
            borderBottomColor: unit.shadowColor,
          }}
          className="rounded-2xl border-b-[4px] p-4 text-white shadow-xl"
        >
          <span
            aria-hidden="true"
            style={{
              left: `${arrowLeft}px`,
              backgroundColor: unit.color,
              ...(placeAbove ? { bottom: '-7px' } : { top: '-7px' }),
            }}
            className="absolute h-3.5 w-3.5 -translate-x-1/2 rotate-45"
          />
          <div className="text-[10px] font-bold uppercase tracking-wider text-white/85">
            {STEP_LABELS[indexInUnit] ?? `Étape ${indexInUnit + 1}`}
            {bestScore !== undefined ? ` · Record ${bestScore}%` : ''}
          </div>
          <h3 className="mt-0.5 text-base font-black leading-tight">{node.title}</h3>
          <button
            type="button"
            onClick={() => {
              setSelectedNode(null);
              onStartNode(node, unit);
            }}
            className="mt-3 flex min-h-[44px] w-full items-center justify-center rounded-xl bg-white px-4 text-xs font-black uppercase tracking-wider shadow-[0_3px_0_rgba(0,0,0,0.16)] transition-transform active:translate-y-[2px]"
            style={{ color: unit.color }}
          >
            Commencer +20 XP
          </button>
        </div>
      </div>,
      document.body,
    );
  };

  return (
    <div
      className="mx-auto flex w-full max-w-[430px] flex-col bg-[#F7F9FB] pb-28 dark:bg-[#0E171D]"
      onClick={() => {
        if (selectedNode) setSelectedNode(null);
      }}
    >
      <TopAppBar
        userStats={userStats}
        activeSectionId={activeSectionId}
        sectionUnits={units}
        onSelectSection={handleSelectSection}
        onOpenStats={onOpenStats}
        onOpenSettings={onOpenSettings}
        onToggleSfx={onToggleSfx}
      />

      {/* Discreet sticky section & chapter indicator */}
      {!loading && units.length > 0 && (
        <div
          data-testid="sticky-section-banner"
          className="sticky top-[calc(54px+env(safe-area-inset-top,0px))] z-20 border-b border-[#E2E8F0] bg-[#F7F9FB]/92 px-4 py-1.5 backdrop-blur-md dark:border-white/[0.06] dark:bg-[#0E171D]/92"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1.5 uppercase tracking-wider text-[#64748B] dark:text-[#94A8B8]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: activeSectionMeta.color }}
              />
              {activeSectionMeta.badge} · Chapitre {activeChapterCode}
            </span>
            <span className="font-mono text-[10px] font-bold text-[#64748B] dark:text-[#94A8B8]">
              {activeSectionMeta.cefr}
            </span>
          </div>
        </div>
      )}

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            role="status"
            className="fixed left-4 right-4 top-20 z-50 mx-auto max-w-[340px] rounded-2xl border border-[#E5A800] bg-[#FFC800] px-4 py-2.5 text-center text-xs font-black text-[#4A3200] shadow-lg"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collapsible Daily Quests card (ultra-compact 1-line bar by default) */}
      {(() => {
        const quests = questsRecord?.quests ?? [];
        const doneTotal = quests.filter((q) => q.completed).length;
        const summaryPct = Math.round((doneTotal / 3) * 100);
        const allClaimed = Boolean(questsRecord?.allCompletedBonusClaimed);
        return (
          <section
            data-testid="daily-quests-card"
            className="mx-4 mt-3 duo-card px-3 py-1.5"
          >
            <button
              type="button"
              onClick={() => setQuestsExpanded((prev) => !prev)}
              aria-expanded={questsExpanded}
              className="flex min-h-[38px] w-full items-center justify-between gap-2 text-left"
            >
              <div className="flex min-w-0 items-center gap-1.5 text-xs font-extrabold text-[#1E293B] dark:text-[#F4F8FB]">
                <AppIcon name="flame" size={16} />
                <span className="truncate">Quêtes du jour · {doneTotal}/3</span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <div className="w-14">
                  <ProgressBar
                    value={summaryPct}
                    color={allClaimed ? 'green' : 'gold'}
                    height="sm"
                    label="Progression quêtes du jour"
                  />
                </div>
                {allClaimed && (
                  <span className="rounded-md bg-[#58CC02] px-1.5 py-0.5 text-[10px] font-black text-white">
                    +50 XP
                  </span>
                )}
                {questsExpanded ? (
                  <ChevronUp className="h-4 w-4 text-[#64748B] dark:text-[#94A8B8]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#64748B] dark:text-[#94A8B8]" />
                )}
              </div>
            </button>

            {questsExpanded && (
              <div className="mt-2 space-y-2 pb-1.5">
                {quests.map((q) => {
                  const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));
                  return (
                    <div
                      key={q.id}
                      className={`rounded-xl border px-3 py-2 ${
                        q.completed
                          ? 'border-[#58CC02]/50 bg-[#E8F9D4] dark:border-[#58CC02]/40 dark:bg-[#193017]'
                          : 'border-[#E2E8F0] bg-[#F7F9FB] dark:border-white/[0.08] dark:bg-[#1F303B]'
                      }`}
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span
                          className={`min-w-0 text-xs font-extrabold leading-tight ${
                            q.completed
                              ? 'text-[#2D6803] dark:text-[#9BEF57]'
                              : 'text-[#1E293B] dark:text-[#F4F8FB]'
                          }`}
                        >
                          {q.titleFr}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-black text-[#64748B] dark:text-[#94A8B8]">
                          {q.completed && <CheckCircle2 className="h-3.5 w-3.5 text-[#46A302]" />}
                          {Math.min(q.target, q.progress)}/{q.target}
                        </span>
                      </div>
                      <ProgressBar
                        value={pct}
                        color={q.completed ? 'green' : 'gold'}
                        height="sm"
                        label={q.titleFr}
                      />
                    </div>
                  );
                })}
                {onStartPlacementTest && (
                  <button
                    type="button"
                    onClick={onStartPlacementTest}
                    className="min-h-[42px] w-full rounded-xl border border-[#84D8FF] bg-[#EAF7FF] px-3 py-2 text-xs font-black text-[#0284C7] dark:border-[#1CB0F6]/40 dark:bg-[#1F303B] dark:text-[#7DD3FC]"
                  >
                    Test de placement express (5 min)
                  </button>
                )}
              </div>
            )}
          </section>
        );
      })()}

      {/* All 4 Sections & 14 Chapters on one smooth vertical scroll */}
      <main className="flex flex-col gap-6 px-4 pt-4">
        {loading && (
          <div className="flex flex-col items-center justify-center gap-3 py-16">
            <MiloMascot mood="thinking" size={104} />
            <p className="text-sm font-extrabold text-[#64748B] dark:text-[#94A8B8]">
              Préparation de ton parcours…
            </p>
          </div>
        )}

        {error && (
          <div className="duo-card border-[#FF4B4B] bg-[#FFECEC] p-4 text-center text-sm font-extrabold text-[#C82323] dark:bg-[#331B1E] dark:text-[#FF8A8A]">
            {error}
          </div>
        )}

        {!loading &&
          !error &&
          units.map((unit, unitIndex) => {
            const unitUnlocked = isUnitUnlocked(units, unitIndex, completedNodes, unlockedUnits);
            const doneCount = unit.nodes.filter((n) =>
              isNodeCompleted(completedNodes, n.id),
            ).length;
            const unitPct =
              unit.nodes.length > 0 ? Math.round((doneCount / unit.nodes.length) * 100) : 0;
            const castAccent = CAST_CYCLE[unitIndex % CAST_CYCLE.length];
            const chapterMeta = CHAPTER_META_BY_THEME[unit.theme] ?? {
              sectionId: 'sec-1' as PathSectionId,
              code: `${unitIndex}.1`,
              titleFr: unit.titleFr,
              subtitleFr: unit.descriptionFr,
              cefr: unit.cefrTier ?? 'B1',
              courseChapterId: 'ch-1-1',
            };
            const secMeta = getSectionForTheme(unit.theme);
            const prevSecId =
              unitIndex > 0 ? getSectionForTheme(units[unitIndex - 1].theme).id : null;
            const isSectionStart = secMeta.id !== prevSecId;
            const hasActiveInUnit = unit.nodes.some((n) => n.id === activeNodeId);

            return (
              <React.Fragment key={unit.theme}>
                {/* Section Divider Header */}
                {isSectionStart && (
                  <div
                    data-section-id={secMeta.id}
                    className="scroll-mt-28 pt-2 pb-1"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: secMeta.color }}
                      />
                      <span
                        className="text-[11px] font-black uppercase tracking-wider"
                        style={{ color: secMeta.color }}
                      >
                        {secMeta.badge} · {secMeta.cefr}
                      </span>
                      <div className="h-px flex-1 bg-[#E2E8F0] dark:bg-white/[0.08]" />
                    </div>
                    <h2 className="mt-1 text-base font-black leading-snug text-[#1E293B] dark:text-[#F4F8FB]">
                      {secMeta.titleFr}
                    </h2>
                    <p className="text-xs font-semibold text-[#64748B] dark:text-[#94A8B8]">
                      {secMeta.subtitleFr}
                    </p>
                  </div>
                )}

                <section
                  data-unit-theme={unit.theme}
                  aria-label={chapterMeta.titleFr}
                  style={{
                    contentVisibility: 'auto',
                    containIntrinsicSize: '1px 640px',
                  }}
                  className={`flex flex-col scroll-mt-28 rounded-2xl transition-shadow ${
                    focusUnitTheme === unit.theme ? 'p-1 ring-4 ring-[#FFC800]/60' : ''
                  }`}
                >
                  {/* Discreet dark-mode-native jump button above locked chapters */}
                  {!unitUnlocked && unitIndex > 0 && (
                    <div className="mb-3 flex justify-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onJumpToUnit(unit);
                        }}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-[11px] font-black uppercase tracking-wide text-[#0284C7] transition-transform active:translate-y-[1px] dark:border-[#2E4654] dark:bg-[#1F303B] dark:text-sky-400"
                      >
                        Passer ici ? · Test éclair
                      </button>
                    </div>
                  )}

                  {/* Zero-truncation 3-row Chapter Header Card */}
                  <div className="duo-card overflow-hidden">
                    <div
                      className="h-1.5 w-full"
                      style={{
                        backgroundColor: unitUnlocked ? unit.color : '#64748B',
                      }}
                    />
                    <div className="p-3.5 space-y-2.5">
                      {/* Row 1: Chapter badge + CEFR + Progress count */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="rounded-lg px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white"
                            style={{
                              backgroundColor: unitUnlocked ? unit.color : '#475569',
                            }}
                          >
                            Chapitre {chapterMeta.code}
                          </span>
                          <span className="rounded-md border border-[#E2E8F0] bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#64748B] dark:border-white/10 dark:bg-[#1F303B] dark:text-[#94A8B8]">
                            {chapterMeta.cefr}
                          </span>
                        </div>
                        <span className="font-mono text-xs font-black text-[#64748B] dark:text-[#94A8B8]">
                          {doneCount}/{unit.nodes.length}
                        </span>
                      </div>

                      {/* Row 2: FULL title (never truncated!) + subtitle + icon */}
                      <div className="flex items-start gap-3">
                        <div className="min-w-0 flex-1">
                          <h3
                            data-testid={`chapter-title-${unit.theme}`}
                            className="text-[17px] font-black leading-snug text-[#1E293B] dark:text-[#F4F8FB]"
                          >
                            {chapterMeta.titleFr}
                          </h3>
                          <p className="mt-0.5 text-xs font-semibold leading-snug text-[#64748B] dark:text-[#94A8B8]">
                            {chapterMeta.subtitleFr}
                          </p>
                        </div>
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F7F9FB] dark:border-white/10 dark:bg-[#1F303B]">
                          <BusinessIllustration
                            name={UNIT_ILLUSTRATION_MAP[unit.theme] ?? 'briefcase'}
                            size={34}
                          />
                        </span>
                      </div>

                      {/* Slim progress bar */}
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-white/10">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${unitPct}%`,
                            backgroundColor: unitUnlocked ? unit.color : '#64748B',
                          }}
                        />
                      </div>

                      {/* Row 3: Integrated balanced action footer */}
                      <div className="grid grid-cols-2 gap-2 pt-0.5">
                        <button
                          type="button"
                          data-testid={`chapter-course-btn-${unit.theme}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onOpenCourseChapter) {
                              onOpenCourseChapter(chapterMeta.courseChapterId);
                            } else {
                              setGuideUnit(unit);
                            }
                          }}
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] px-2.5 text-xs font-extrabold text-[#1E293B] transition-transform active:translate-y-[1px] dark:border-white/10 dark:bg-[#1F303B] dark:text-[#F4F8FB]"
                        >
                          <BookOpen className="h-3.5 w-3.5 shrink-0" />
                          Lire le cours
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onStartUnitStory) {
                              onStartUnitStory(unit.unitId ?? unit.theme);
                            } else {
                              setGuideUnit(unit);
                            }
                          }}
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] px-2.5 text-xs font-extrabold text-[#1E293B] transition-transform active:translate-y-[1px] dark:border-white/10 dark:bg-[#1F303B] dark:text-[#F4F8FB]"
                        >
                          <Headphones className="h-3.5 w-3.5 shrink-0" />
                          Story audio
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Smooth S-curve path with SVG connector spine, step labels & zero COMMENCER overlap */}
                  <div
                    className={`relative flex flex-col items-center gap-8 pb-2 ${
                      hasActiveInUnit && unit.nodes[0]?.id === activeNodeId ? 'pt-14' : 'pt-6'
                    }`}
                  >
                    <ChapterCurveSpine
                      offsets={S_CURVE_OFFSETS.slice(0, unit.nodes.length)}
                      color={unitUnlocked ? unit.color : '#64748B'}
                      rowCount={unit.nodes.length}
                    />

                    {/* Milo / Cast positioned safely in opposite side margin */}
                    <div
                      className={`pointer-events-auto absolute top-[150px] z-10 ${
                        unitIndex % 2 === 0 ? 'right-1' : 'left-1'
                      }`}
                    >
                      {unitIndex % 2 === 0 ? (
                        <MiloMascot
                          mood={unitIndex === 0 ? 'idle' : 'celebrate'}
                          size={72}
                          interactive
                          animateIdle={false}
                        />
                      ) : (
                        <CastCharacter accent={castAccent} size={58} interactive animateIdle={false} />
                      )}
                    </div>

                    {unit.nodes.map((node, nodeIdx) => {
                      const offset = S_CURVE_OFFSETS[nodeIdx % S_CURVE_OFFSETS.length];
                      const bestScore = completedNodes[node.id];
                      const isPassed =
                        bestScore !== undefined && isNodeCompleted(completedNodes, node.id);
                      const isUnlocked = isNodeUnlocked(
                        units,
                        node.id,
                        completedNodes,
                        unlockedUnits,
                      );
                      const isActive = node.id === activeNodeId;
                      const isBoss = node.kind === 'boss';
                      const isSelected = selectedNode?.node.id === node.id;
                      const isShaking = shakingNodeId === node.id;

                      const discBg = isPassed ? '#FFC800' : isActive ? unit.color : '#E2E8F0';
                      const discBgDark = isPassed
                        ? '#FFC800'
                        : isActive
                          ? unit.color
                          : undefined;
                      const discShadow = isPassed
                        ? '#D99E00'
                        : isActive
                          ? unit.shadowColor
                          : '#94A3B8';
                      const iconColor = isPassed || isActive ? '#FFFFFF' : '#64748B';

                      return (
                        <div
                          key={node.id}
                          className={`relative flex flex-col items-center justify-center ${
                            isActive && nodeIdx > 0 ? 'mt-8' : ''
                          } ${isSelected ? 'z-30' : 'z-10'} ${isShaking ? 'animate-duo-shake' : ''}`}
                          style={{ transform: `translateX(${offset}px)` }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {/* Floating bouncing COMMENCER bubble with generous clearance */}
                          {isActive && !isSelected && (
                            <div
                              data-testid="active-start-bubble"
                              className="animate-duo-float pointer-events-none absolute -top-12 left-1/2 z-20 whitespace-nowrap rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-[11px] font-black uppercase tracking-wider shadow-[0_3px_0_#CBD5E1] dark:border-white/15 dark:bg-[#16232B] dark:shadow-[0_3px_0_#0A1116]"
                              style={{ color: unit.color }}
                            >
                              Commencer
                              <span
                                className="absolute -bottom-[6px] left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-b border-r border-[#E2E8F0] bg-white dark:border-white/15 dark:bg-[#16232B]"
                                aria-hidden="true"
                              />
                            </div>
                          )}

                          {/* SVG progress ring around active node */}
                          <div className="relative flex items-center justify-center">
                            {isActive && (
                              <svg
                                width="88"
                                height="82"
                                viewBox="0 0 88 82"
                                className="pointer-events-none absolute"
                                aria-hidden="true"
                              >
                                <ellipse
                                  cx="44"
                                  cy="41"
                                  rx="39"
                                  ry="36"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="6"
                                  className="text-[#E2E8F0] dark:text-[#1F303B]"
                                />
                                <ellipse
                                  cx="44"
                                  cy="41"
                                  rx="39"
                                  ry="36"
                                  fill="none"
                                  stroke={unit.color}
                                  strokeWidth="6"
                                  strokeLinecap="round"
                                  pathLength="100"
                                  strokeDasharray="100"
                                  strokeDashoffset={100 - Math.max(24, unitPct)}
                                  transform="rotate(-90 44 41)"
                                  opacity="0.7"
                                />
                              </svg>
                            )}

                            <button
                              type="button"
                              data-path-node={node.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!isUnlocked) {
                                  handleTapLockedNode(node.id);
                                  return;
                                }
                                const rect = e.currentTarget.getBoundingClientRect();
                                setSelectedNode((prev) =>
                                  prev?.node.id === node.id
                                    ? null
                                    : {
                                        node,
                                        unit,
                                        indexInUnit: nodeIdx,
                                        anchorRect: {
                                          top: rect.top,
                                          bottom: rect.bottom,
                                          centerX: rect.left + rect.width / 2,
                                        },
                                      },
                                );
                              }}
                              aria-label={`${chapterMeta.titleFr} — ${node.title}${isUnlocked ? '' : ' (verrouillé)'}`}
                              className={`relative flex h-[60px] w-[66px] items-center justify-center rounded-full transition-transform duration-100 active:translate-y-[4px] ${
                                !isPassed && !isActive ? 'dark:!bg-[#1F303B]' : ''
                              }`}
                              style={{
                                backgroundColor: discBgDark ?? discBg,
                                color: iconColor,
                                boxShadow: `0 6px 0 ${!isPassed && !isActive ? '#0A1116' : discShadow}`,
                              }}
                            >
                              <span
                                className="pointer-events-none absolute top-[6px] h-[6px] w-[24px] rounded-full bg-white/30"
                                aria-hidden="true"
                              />
                              {isPassed ? (
                                <Check className="h-7 w-7 stroke-[3.5]" />
                              ) : !isUnlocked ? (
                                <Lock className="h-6 w-6 stroke-[2.5] dark:text-[#64748B]" />
                              ) : isBoss ? (
                                <Crown className="h-7 w-7" />
                              ) : (
                                <Star
                                  className={`h-7 w-7 ${isActive ? 'fill-white' : 'fill-current opacity-50'}`}
                                />
                              )}
                            </button>
                          </div>

                          {/* Compact step label */}
                          <span className="mt-2 rounded-full border border-[#E2E8F0] bg-white/95 px-2.5 py-0.5 text-[10px] font-bold text-[#475569] dark:border-white/[0.08] dark:bg-[#16232B] dark:text-[#94A8B8]">
                            {STEP_LABELS[nodeIdx] ?? `${nodeIdx + 1}. Leçon`}
                          </span>
                        </div>
                      );
                    })}

                    {/* Reward chest at the end of each chapter */}
                    <div className="relative z-10 mt-1 flex flex-col items-center justify-center">
                      <TreasureChest
                        opened={Boolean(userStats?.openedChests?.[unit.theme])}
                        unlocked={isUnitChestUnlocked(unit, completedNodes)}
                        onOpen={() => void handleOpenChest(unit, unitIndex)}
                      />
                    </div>
                  </div>
                </section>
              </React.Fragment>
            );
          })}
      </main>

      {renderNodePopover()}

      {/* Chest Reward Modal */}
      <AnimatePresence>
        {chestModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
            <motion.div
              data-testid="chest-reward-modal"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 24 }}
              className="w-full max-w-[340px] rounded-3xl border border-[#FFC800] bg-white p-6 text-center shadow-xl dark:border-[#FFC800]/60 dark:bg-[#16232B]"
            >
              <img
                src="/assets/icons/chest-open.svg"
                alt=""
                className="mx-auto mb-3 h-20 w-24 object-contain"
              />
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3D6] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-[#C76C00]">
                <AppIcon name={chestModal.icon} size={14} />
                Bonus débloqué
              </div>
              <h3 className="mt-2 text-2xl font-black text-[#1E293B] dark:text-[#F4F8FB]">
                {chestModal.titleFr}
              </h3>
              <p className="mt-1.5 text-sm font-bold text-[#64748B] dark:text-[#94A8B8]">
                {chestModal.descriptionFr}
              </p>
              <button
                type="button"
                onClick={() => setChestModal(null)}
                className="mt-5 flex min-h-[46px] w-full items-center justify-center rounded-xl border-b-[3px] border-[#46A302] bg-[#58CC02] text-sm font-black uppercase tracking-wider text-white transition-transform active:translate-y-[2px]"
              >
                Génial !
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Unit Guide Sheet fallback */}
      <AnimatePresence>
        {guideUnit && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px]">
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="w-full max-w-[430px] rounded-t-3xl border-t border-[#E2E8F0] bg-white p-5 pb-safe dark:border-white/10 dark:bg-[#16232B]"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div
                    className="text-[11px] font-black uppercase tracking-wider"
                    style={{ color: guideUnit.color }}
                  >
                    Guide · {guideUnit.title}
                  </div>
                  <h3 className="text-xl font-black text-[#1E293B] dark:text-[#F4F8FB]">
                    {guideUnit.titleFr}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideUnit(null)}
                  aria-label="Fermer le guide"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] text-[#64748B] dark:border-white/10 dark:bg-[#1F303B] dark:text-[#94A8B8]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mb-4 text-sm font-bold text-[#64748B] dark:text-[#94A8B8]">
                {guideUnit.descriptionFr}
              </p>
              <ul className="space-y-2.5">
                {(UNIT_GUIDES[guideUnit.theme] ?? [guideUnit.descriptionFr]).map((tip, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 rounded-2xl border border-[#E2E8F0] bg-[#F7F9FB] p-3 text-sm font-bold text-[#1E293B] dark:border-white/[0.08] dark:bg-[#1F303B] dark:text-[#F4F8FB]"
                  >
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black text-white"
                      style={{ backgroundColor: guideUnit.color }}
                    >
                      {i + 1}
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => setGuideUnit(null)}
                className="mt-5 flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#58CC02] text-sm font-black uppercase tracking-wider text-white shadow-[0_3px_0_#46A302] transition-transform active:translate-y-[2px]"
              >
                Compris !
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
