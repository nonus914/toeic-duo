import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Check, CheckCircle2, Crown, Flame, Lock, Star, X } from 'lucide-react';
import { loadPathUnits } from '../services/contentLoader';
import { getLocalDateKey } from '../db/database';
import { isNodeUnlocked, isUnitUnlocked, PASS_THRESHOLD_PCT } from '../engine/pathLock';
import type { PathNode, PathUnit, UserStatsRecord } from '../types/toeic';
import { MiloMascot } from '../components/ui/MiloMascot';
import { CastCharacter, type ToeicAccent } from '../components/ui/CastCharacter';
import { TopAppBar } from '../components/ui/TopAppBar';

export interface PathPageProps {
  userStats: UserStatsRecord | null;
  focusUnitTheme?: string | null;
  onClearFocusUnit?: () => void;
  onStartNode: (node: PathNode, unit: PathUnit) => void;
  onJumpToUnit: (unit: PathUnit) => void;
  onStartPlacementTest?: () => void;
  onToggleSfx?: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
}

// Bounded S-curve offsets (max ±40px so discs never clip on 375px iPhone SE)
const S_CURVE_OFFSETS = [0, -30, -40, -16, 22, 38, 12];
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

const TreasureChest: React.FC<{ opened: boolean; onOpen: () => void }> = ({ opened, onOpen }) => (
  <button
    type="button"
    onClick={(e) => {
      e.stopPropagation();
      onOpen();
    }}
    aria-label={opened ? 'Coffre ouvert' : 'Ouvrir le coffre bonus'}
    className="group relative flex h-[58px] w-[72px] items-center justify-center transition-transform active:scale-95"
  >
    <img
      src={opened ? '/assets/icons/chest-open.svg' : '/assets/icons/chest-closed.svg'}
      alt=""
      className="h-full w-full object-contain drop-shadow-[0_3px_0_rgba(0,0,0,0.08)]"
      draggable={false}
    />
  </button>
);

export const PathPage: React.FC<PathPageProps> = ({
  userStats,
  focusUnitTheme,
  onClearFocusUnit,
  onStartNode,
  onJumpToUnit,
  onStartPlacementTest,
  onToggleSfx,
  onOpenStats,
  onOpenSettings,
}) => {
  const [units, setUnits] = useState<PathUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<SelectedNodeState | null>(null);
  const [guideUnit, setGuideUnit] = useState<PathUnit | null>(null);
  const [openedChests, setOpenedChests] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [shakingNodeId, setShakingNodeId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadPathUnits()
      .then((data) => {
        if (!active) return;
        setUnits(data);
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

  // Find the first unlocked incomplete node
  let activeNodeId: string | null = null;
  for (const unit of units) {
    for (const node of unit.nodes) {
      const unlocked = isNodeUnlocked(units, node.id, completedNodes, unlockedUnits);
      const passed = (completedNodes[node.id] ?? -1) >= PASS_THRESHOLD_PCT;
      if (unlocked && !passed) {
        activeNodeId = node.id;
        break;
      }
    }
    if (activeNodeId) break;
  }

  const handleOpenChest = (unitTheme: string) => {
    if (openedChests[unitTheme]) return;
    setOpenedChests((prev) => ({ ...prev, [unitTheme]: true }));
    showToast('Coffre bonus ouvert ! Continue ton unité pour le badge.');
  };

  const handleTapLockedNode = (nodeId: string) => {
    setShakingNodeId(nodeId);
    setSelectedNode(null);
    showToast(`Milo : valide la leçon précédente à ${PASS_THRESHOLD_PCT} % minimum !`);
    window.setTimeout(() => setShakingNodeId((prev) => (prev === nodeId ? null : prev)), 400);
  };

  const renderNodePopover = () => {
    if (typeof document === 'undefined' || !selectedNode) return null;

    const { node, unit, indexInUnit, anchorRect } = selectedNode;
    const bestScore = completedNodes[node.id];
    const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
    const maxWidth = Math.min(360, vw - 32);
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
            maxWidth: '360px',
            marginInline: 'auto',
            top: placeAbove ? undefined : `${anchorRect.bottom + 14}px`,
            bottom: placeAbove ? `${vh - anchorRect.top + 14}px` : undefined,
            backgroundColor: unit.color,
            borderBottomColor: unit.shadowColor,
          }}
          className="rounded-2xl border-b-[5px] p-4 text-white shadow-xl"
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
          <h3 className="text-base font-black leading-tight">{node.title}</h3>
          <p className="mt-0.5 text-xs font-bold text-white/90">
            Leçon {indexInUnit + 1} sur {unit.nodes.length}
            {bestScore !== undefined ? ` · Record ${bestScore}%` : ''}
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedNode(null);
              onStartNode(node, unit);
            }}
            className="mt-3 flex min-h-[44px] w-full items-center justify-center rounded-xl bg-white px-4 text-xs font-black uppercase tracking-wider shadow-[0_4px_0_rgba(0,0,0,0.16)] transition-transform active:translate-y-[3px] active:shadow-[0_1px_0_rgba(0,0,0,0.16)]"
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
      className="mx-auto flex w-full max-w-[430px] flex-col bg-white pb-28 dark:bg-[#131F24]"
      onClick={() => {
        if (selectedNode) setSelectedNode(null);
      }}
    >
      <TopAppBar
        userStats={userStats}
        onOpenStats={onOpenStats}
        onOpenSettings={onOpenSettings}
        onToggleSfx={onToggleSfx}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            role="status"
            className="fixed left-4 right-4 top-20 z-50 mx-auto max-w-[360px] rounded-2xl border-2 border-[#E5A800] bg-[#FFC800] px-4 py-2.5 text-center text-xs font-black text-[#4A3200] shadow-[0_4px_0_#E5A800]"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Daily Routine (20 min) widget */}
      {(() => {
        const today = getLocalDateKey();
        const dr =
          userStats?.dailyRoutine && userStats.dailyRoutine.date === today
            ? userStats.dailyRoutine
            : {
                date: today,
                vocabReviewed: 0,
                pathLessonsCompleted: 0,
                fsrsReviewed: 0,
                bonusClaimed: false,
              };
        const items = [
          {
            label: '10 mots Vocabulaire',
            progress: `${Math.min(10, dr.vocabReviewed)}/10`,
            done: dr.vocabReviewed >= 10,
          },
          {
            label: '1 Leçon du Parcours',
            progress: `${Math.min(1, dr.pathLessonsCompleted)}/1`,
            done: dr.pathLessonsCompleted >= 1,
          },
          {
            label: '5 cartes Révision FSRS',
            progress: `${Math.min(5, dr.fsrsReviewed)}/5`,
            done: dr.fsrsReviewed >= 5,
          },
        ];
        const doneTotal = items.filter((i) => i.done).length;
        return (
          <section className="mx-4 mt-3 space-y-2.5 border-[#FFC800] bg-[#FFF8DC] p-3.5 duo-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#7A5200]">
                <Flame className="h-4 w-4 fill-[#FF9600] text-[#E07B00]" />
                Routine du Jour (20 min)
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                  dr.bonusClaimed
                    ? 'bg-[#58CC02] text-white'
                    : 'border border-[#FFC800] bg-white text-[#C76C00]'
                }`}
              >
                {dr.bonusClaimed ? 'Bonus +50 XP reçu !' : `Bonus +50 XP (${doneTotal}/3)`}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {items.map((item) => (
                <div
                  key={item.label}
                  className={`min-w-0 rounded-xl border-2 px-1.5 py-2 text-center ${
                    item.done
                      ? 'border-[#58CC02] bg-[#E8F9D4] text-[#2D6803]'
                      : 'border-[#E5E5E5] bg-white text-[#555555]'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 font-mono text-[11px] font-black">
                    {item.done && <CheckCircle2 className="h-3.5 w-3.5 text-[#46A302]" />}
                    {item.progress}
                  </div>
                  <div className="mt-0.5 break-words text-[9px] font-extrabold leading-tight">
                    {item.label}
                  </div>
                </div>
              ))}
            </div>
            {onStartPlacementTest && (
              <button
                type="button"
                onClick={onStartPlacementTest}
                className="min-h-[44px] w-full rounded-2xl border-2 border-b-[3px] border-[#84D8FF] bg-[#DDF4FF] px-3 py-2 text-xs font-black text-[#1899D6] transition-transform active:translate-y-[2px] active:border-b-2 dark:border-[#1CB0F6]/50 dark:bg-sky-950/50 dark:text-[#7ED6FF]"
              >
                Test de placement express (5 min)
              </button>
            )}
          </section>
        );
      })()}

      {/* All 14 units stacked on a single continuous vertical scroll page (60fps native scroll) */}
      <main className="flex flex-col gap-8 px-4 pt-4">
        {loading && (
          <div className="flex flex-col items-center justify-center gap-3 py-16">
            <MiloMascot mood="thinking" size={110} />
            <p className="text-sm font-extrabold text-[#777777] dark:text-slate-400">
              Préparation de ton parcours…
            </p>
          </div>
        )}

        {error && (
          <div className="duo-card border-[#FF4B4B] bg-[#FFECEC] p-4 text-center text-sm font-extrabold text-[#C82323]">
            {error}
          </div>
        )}

        {!loading &&
          !error &&
          units.map((unit, unitIndex) => {
            const unitUnlocked = isUnitUnlocked(units, unitIndex, completedNodes, unlockedUnits);
            const doneCount = unit.nodes.filter(
              (n) => (completedNodes[n.id] ?? -1) >= PASS_THRESHOLD_PCT,
            ).length;
            const unitPct =
              unit.nodes.length > 0 ? Math.round((doneCount / unit.nodes.length) * 100) : 0;
            const castAccent = CAST_CYCLE[unitIndex % CAST_CYCLE.length];

            return (
              <section
                key={unit.theme}
                data-unit-theme={unit.theme}
                aria-label={unit.titleFr}
                style={{
                  contentVisibility: 'auto',
                  containIntrinsicSize: '1px 520px',
                }}
                className={`flex flex-col scroll-mt-20 rounded-3xl transition-shadow ${
                  focusUnitTheme === unit.theme ? 'p-1 ring-4 ring-[#FFC800]/70' : ''
                }`}
              >
                {/* Jump ahead button above locked units */}
                {!unitUnlocked && unitIndex > 0 && (
                  <div className="mb-3 flex justify-center">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onJumpToUnit(unit);
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-b-[4px] border-[#84D8FF] bg-[#DDF4FF] px-4 py-1.5 text-xs font-black uppercase tracking-wide text-[#1899D6] transition-transform active:translate-y-[2px] active:border-b-2"
                    >
                      Passer ici ? · Test éclair
                    </button>
                  </div>
                )}

                {/* Compact 3D unit banner with progress bar & GUIDE button */}
                <div
                  className={`mb-7 flex flex-col gap-2.5 rounded-2xl border-b-[5px] px-4 py-3 text-white ${
                    !unitUnlocked ? 'opacity-90' : ''
                  }`}
                  style={{
                    backgroundColor: unitUnlocked ? unit.color : '#94A3B8',
                    borderBottomColor: unitUnlocked ? unit.shadowColor : '#64748B',
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-white/90">
                        <span>
                          {unit.theme === 'foundations' ? 'Unité 0' : `Unité ${unitIndex}`}
                        </span>
                        <span className="opacity-60">·</span>
                        <span className="truncate">{unit.title}</span>
                        {unit.cefrTier && (
                          <span className="rounded-full bg-white/25 px-2 py-0.5 text-[9px] font-black">
                            {unit.cefrTier}
                          </span>
                        )}
                      </div>
                      <h2 className="truncate text-lg font-black leading-tight">{unit.titleFr}</h2>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setGuideUnit(unit);
                      }}
                      className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border-2 border-b-[4px] border-white/35 bg-black/10 px-3 py-1.5 text-xs font-black uppercase tracking-wide text-white transition-transform active:translate-y-[2px] active:border-b-2"
                      aria-label={`Ouvrir le guide de ${unit.titleFr}`}
                    >
                      <BookOpen className="h-4 w-4" />
                      Guide
                    </button>
                  </div>

                  {/* Integrated unit progress bar */}
                  <div className="flex items-center gap-2">
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-black/20">
                      <div
                        className="h-full rounded-full bg-white transition-all duration-300"
                        style={{ width: `${unitPct}%` }}
                      />
                    </div>
                    <span className="shrink-0 font-mono text-[11px] font-black text-white/95">
                      {doneCount}/{unit.nodes.length}
                    </span>
                  </div>
                </div>

                {/* S-curve 3D discs + treasure chest + Milo & cast characters inside safe margins */}
                <div className="relative flex flex-col items-center gap-7 py-2">
                  {/* Alternate Milo (even units) and CastCharacter (odd units) safely inset */}
                  <div
                    className={`pointer-events-auto absolute top-[104px] z-10 ${
                      unitIndex % 2 === 0 ? 'right-2' : 'left-2'
                    }`}
                  >
                    {unitIndex % 2 === 0 ? (
                      <MiloMascot
                        mood={unitIndex === 0 ? 'idle' : 'celebrate'}
                        size={86}
                        interactive
                        animateIdle={false}
                      />
                    ) : (
                      <CastCharacter accent={castAccent} size={66} interactive />
                    )}
                  </div>

                  {unit.nodes.map((node, nodeIdx) => {
                    const offset =
                      S_CURVE_OFFSETS[(unitIndex * 3 + nodeIdx) % S_CURVE_OFFSETS.length];
                    const bestScore = completedNodes[node.id];
                    const isPassed = bestScore !== undefined && bestScore >= PASS_THRESHOLD_PCT;
                    const isUnlocked = isNodeUnlocked(units, node.id, completedNodes, unlockedUnits);
                    const isActive = node.id === activeNodeId;
                    const isBoss = node.kind === 'boss';
                    const isSelected = selectedNode?.node.id === node.id;
                    const isShaking = shakingNodeId === node.id;

                    const discBg = isPassed ? '#FFC800' : isActive ? unit.color : '#E5E5E5';
                    const discShadow = isPassed
                      ? '#E5A800'
                      : isActive
                        ? unit.shadowColor
                        : '#AFAFAF';
                    const iconColor = isPassed || isActive ? '#FFFFFF' : '#94A3B8';

                    return (
                      <React.Fragment key={node.id}>
                        <div
                          className={`relative flex flex-col items-center justify-center ${
                            isSelected ? 'z-30' : 'z-10'
                          } ${isShaking ? 'animate-duo-shake' : ''}`}
                          style={{ transform: `translateX(${offset}px)` }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {/* Floating bouncing COMMENCER bubble above active node */}
                          {isActive && !isSelected && (
                            <div
                              className="animate-duo-float pointer-events-none absolute -top-12 left-1/2 z-20 whitespace-nowrap rounded-xl border-2 border-[#E5E5E5] bg-white px-3 py-1.5 text-[11px] font-black uppercase tracking-wider shadow-[0_3px_0_#E5E5E5] dark:border-[#2B3E47] dark:bg-[#1B2B33] dark:shadow-[0_3px_0_#0F191E]"
                              style={{ color: unit.color }}
                            >
                              Commencer
                              <span
                                className="absolute -bottom-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-[#E5E5E5] bg-white dark:border-[#2B3E47] dark:bg-[#1B2B33]"
                                aria-hidden="true"
                              />
                            </div>
                          )}

                          {/* SVG progress ring around active node */}
                          <div className="relative flex items-center justify-center">
                            {isActive && (
                              <svg
                                width="92"
                                height="86"
                                viewBox="0 0 92 86"
                                className="pointer-events-none absolute"
                                aria-hidden="true"
                              >
                                <ellipse
                                  cx="46"
                                  cy="43"
                                  rx="40"
                                  ry="37"
                                  fill="none"
                                  stroke="#E5E5E5"
                                  strokeWidth="7"
                                />
                                <ellipse
                                  cx="46"
                                  cy="43"
                                  rx="40"
                                  ry="37"
                                  fill="none"
                                  stroke={unit.color}
                                  strokeWidth="7"
                                  strokeLinecap="round"
                                  pathLength="100"
                                  strokeDasharray="100"
                                  strokeDashoffset={100 - Math.max(22, unitPct)}
                                  transform="rotate(-90 46 43)"
                                  opacity="0.45"
                                />
                              </svg>
                            )}

                            <button
                              type="button"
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
                              aria-label={`${unit.titleFr} — ${node.title}${isUnlocked ? '' : ' (verrouillé)'}`}
                              className="relative flex h-[64px] w-[70px] items-center justify-center rounded-full transition-transform duration-100 active:translate-y-[5px]"
                              style={{
                                backgroundColor: discBg,
                                color: iconColor,
                                boxShadow: `0 7px 0 ${discShadow}`,
                              }}
                            >
                              <span
                                className="pointer-events-none absolute top-[6px] h-[7px] w-[26px] rounded-full bg-white/30"
                                aria-hidden="true"
                              />
                              {isPassed ? (
                                <Check className="h-8 w-8 stroke-[3.5]" />
                              ) : !isUnlocked ? (
                                <Lock className="h-7 w-7 stroke-[2.6]" />
                              ) : isBoss ? (
                                <Crown className="h-8 w-8" />
                              ) : (
                                <Star
                                  className={`h-8 w-8 ${isActive ? 'fill-white' : 'fill-[#AFAFAF]/30'}`}
                                />
                              )}
                            </button>
                          </div>
                        </div>

                        {nodeIdx === 1 && (
                          <div
                            className="my-0.5 flex justify-center"
                            style={{ transform: `translateX(${unitIndex % 2 === 0 ? -36 : 36}px)` }}
                          >
                            <TreasureChest
                              opened={Boolean(openedChests[unit.theme])}
                              onOpen={() => handleOpenChest(unit.theme)}
                            />
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </section>
            );
          })}
      </main>

      {renderNodePopover()}

      {/* Unit Guide Sheet */}
      <AnimatePresence>
        {guideUnit && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45">
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="w-full max-w-[430px] rounded-t-3xl border-t-2 border-[#E5E5E5] bg-white p-5 pb-safe dark:border-[#2B3E47] dark:bg-[#1B2B33]"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div
                    className="text-[11px] font-black uppercase tracking-wider"
                    style={{ color: guideUnit.color }}
                  >
                    Guide · {guideUnit.title}
                  </div>
                  <h3 className="truncate text-xl font-black text-[#3C3C3C] dark:text-white">
                    {guideUnit.titleFr}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideUnit(null)}
                  aria-label="Fermer le guide"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#E5E5E5] text-[#777777] dark:border-[#2B3E47] dark:text-slate-300"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mb-4 text-sm font-bold text-[#777777] dark:text-slate-300">
                {guideUnit.descriptionFr}
              </p>
              <ul className="space-y-2.5">
                {(UNIT_GUIDES[guideUnit.theme] ?? [guideUnit.descriptionFr]).map((tip, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 rounded-2xl border-2 border-[#E5E5E5] bg-white p-3 text-sm font-bold text-[#3C3C3C] shadow-[0_3px_0_#E5E5E5] dark:border-[#2B3E47] dark:bg-[#131F24] dark:text-slate-100"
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
                className="mt-5 flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-[#58CC02] text-sm font-black uppercase tracking-wider text-white shadow-[0_4px_0_#46A302] transition-transform active:translate-y-[3px] active:shadow-[0_1px_0_#46A302]"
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
