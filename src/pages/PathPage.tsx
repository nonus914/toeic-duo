import React, { useEffect, useState } from 'react';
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

const S_CURVE_OFFSETS = [0, -34, -46, -20, 26, 44, 14];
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

const TreasureChest: React.FC<{ opened: boolean; onOpen: () => void }> = ({ opened, onOpen }) => (
  <button
    type="button"
    onClick={onOpen}
    aria-label={opened ? 'Coffre ouvert' : 'Ouvrir le coffre bonus'}
    className="group relative flex h-[62px] w-[76px] items-center justify-center transition-transform active:scale-95"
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
  const [selectedNode, setSelectedNode] = useState<{
    node: PathNode;
    unit: PathUnit;
    indexInUnit: number;
  } | null>(null);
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
    window.setTimeout(() => setShakingNodeId((prev) => (prev === nodeId ? null : prev)), 450);
  };

  return (
    <div
      className="mx-auto flex w-full max-w-md flex-col bg-white pb-28 dark:bg-[#131F24]"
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
            className="fixed left-1/2 top-20 z-50 w-[calc(100%-2rem)] max-w-xs -translate-x-1/2 rounded-2xl border-2 border-[#E5A800] bg-[#FFC800] px-4 py-2.5 text-center text-xs font-black text-[#4A3200] shadow-[0_4px_0_#E5A800]"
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
          <section className="mx-4 mt-3 duo-card p-3.5 bg-[#FFF8DC] border-[#FFC800] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#7A5200]">
                <Flame className="h-4 w-4 fill-[#FF9600] text-[#E07B00]" />
                Routine du Jour (20 min)
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                  dr.bonusClaimed
                    ? 'bg-[#58CC02] text-white'
                    : 'bg-white text-[#C76C00] border border-[#FFC800]'
                }`}
              >
                {dr.bonusClaimed ? 'Bonus +50 XP reçu !' : `Bonus +50 XP (${doneTotal}/3)`}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {items.map((item) => (
                <div
                  key={item.label}
                  className={`rounded-xl border-2 px-2 py-2 text-center ${
                    item.done
                      ? 'border-[#58CC02] bg-[#E8F9D4] text-[#2D6803]'
                      : 'border-[#E5E5E5] bg-white text-[#555555]'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 font-mono text-[11px] font-black">
                    {item.done && <CheckCircle2 className="h-3.5 w-3.5 text-[#46A302]" />}
                    {item.progress}
                  </div>
                  <div className="mt-0.5 text-[9px] font-extrabold leading-tight">
                    {item.label}
                  </div>
                </div>
              ))}
            </div>
            {onStartPlacementTest && (
              <button
                type="button"
                onClick={onStartPlacementTest}
                className="w-full min-h-[44px] rounded-2xl border-2 border-b-[3px] border-[#84D8FF] bg-[#DDF4FF] px-3 py-2 text-xs font-black text-[#1899D6] transition-transform active:translate-y-[2px] active:border-b-2 dark:border-[#1CB0F6]/50 dark:bg-sky-950/50 dark:text-[#7ED6FF]"
              >
                Test de placement express (5 min)
              </button>
            )}
          </section>
        );
      })()}

      {/* Winding S-curve units */}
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
                className={`flex flex-col scroll-mt-20 overflow-x-hidden rounded-3xl transition-all ${
                  focusUnitTheme === unit.theme ? 'ring-4 ring-[#FFC800]/70 p-2' : ''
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
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-[#84D8FF] border-b-[4px] bg-[#DDF4FF] px-4 py-1.5 text-xs font-black uppercase tracking-wide text-[#1899D6] transition-transform active:translate-y-[2px] active:border-b-2"
                    >
                      Passer ici ? · Test éclair
                    </button>
                  </div>
                )}

                {/* Full-width 3D unit banner with GUIDE button */}
                <div
                  className={`mb-8 flex items-center justify-between gap-3 rounded-2xl border-b-[5px] px-4 py-3.5 text-white ${
                    !unitUnlocked ? 'opacity-85' : ''
                  }`}
                  style={{
                    backgroundColor: unitUnlocked ? unit.color : '#94A3B8',
                    borderBottomColor: unitUnlocked ? unit.shadowColor : '#64748B',
                  }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white/85">
                      <span>
                        {unit.theme === 'foundations' ? 'Unité 0 · Départ' : `Unité ${unitIndex}`}
                      </span>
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
                    className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border-2 border-white/35 border-b-[4px] bg-black/10 px-3 py-1.5 text-xs font-black uppercase tracking-wide text-white transition-transform active:translate-y-[2px] active:border-b-2"
                    aria-label={`Ouvrir le guide de ${unit.titleFr}`}
                  >
                    <BookOpen className="h-4 w-4" />
                    Guide
                  </button>
                </div>

                {/* S-curve 3D discs + treasure chest + Milo & cast characters */}
                <div className="relative flex flex-col items-center gap-7 py-2">
                  {/* Alternate Milo (unit 0, 2...) and CastCharacter (unit 1, 3...) */}
                  <div
                    className={`pointer-events-auto absolute top-[116px] z-0 ${
                      unitIndex % 2 === 0 ? 'right-1' : 'left-1'
                    }`}
                  >
                    {unitIndex % 2 === 0 ? (
                      <MiloMascot
                        mood={unitIndex === 0 ? 'idle' : 'celebrate'}
                        size={104}
                        interactive
                      />
                    ) : (
                      <CastCharacter accent={castAccent} size={74} />
                    )}
                  </div>

                  {unit.nodes.map((node, nodeIdx) => {
                    const offset = S_CURVE_OFFSETS[(unitIndex * 3 + nodeIdx) % S_CURVE_OFFSETS.length];
                    const bestScore = completedNodes[node.id];
                    const isPassed = bestScore !== undefined && bestScore >= PASS_THRESHOLD_PCT;
                    const isUnlocked = isNodeUnlocked(units, node.id, completedNodes, unlockedUnits);
                    const isActive = node.id === activeNodeId;
                    const isBoss = node.kind === 'boss';
                    const isSelected = selectedNode?.node.id === node.id;
                    const isShaking = shakingNodeId === node.id;

                    const discBg = isPassed ? '#FFC800' : isActive ? unit.color : '#E5E5E5';
                    const discShadow = isPassed ? '#E5A800' : isActive ? unit.shadowColor : '#AFAFAF';
                    const iconColor = isPassed || isActive ? '#FFFFFF' : '#94A3B8';

                    return (
                      <React.Fragment key={node.id}>
                        <motion.div
                          className={`relative flex flex-col items-center justify-center ${
                            isSelected ? 'z-40' : 'z-10'
                          }`}
                          style={{ x: offset }}
                          animate={isShaking ? { x: [offset, offset - 8, offset + 8, offset - 5, offset] } : { x: offset }}
                          transition={{ duration: 0.32 }}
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
                                <ellipse cx="46" cy="43" rx="40" ry="37" fill="none" stroke="#E5E5E5" strokeWidth="7" />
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
                              onClick={() => {
                                if (!isUnlocked) {
                                  handleTapLockedNode(node.id);
                                  return;
                                }
                                setSelectedNode((prev) =>
                                  prev?.node.id === node.id ? null : { node, unit, indexInUnit: nodeIdx },
                                );
                              }}
                              aria-label={`${unit.titleFr} — ${node.title}${isUnlocked ? '' : ' (verrouillé)'}`}
                              className="relative flex h-[64px] w-[70px] items-center justify-center rounded-full transition-all duration-100 active:translate-y-[5px]"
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
                                <Star className={`h-8 w-8 ${isActive ? 'fill-white' : 'fill-[#AFAFAF]/30'}`} />
                              )}
                            </button>
                          </div>

                          {/* Duolingo colored popover when tapped */}
                          <AnimatePresence>
                            {isSelected && isUnlocked && (
                              <motion.div
                                initial={{ opacity: 0, y: -6, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -4, scale: 0.95 }}
                                transition={{ duration: 0.16 }}
                                className="absolute top-[80px] z-30 w-[236px] rounded-2xl border-b-[5px] p-4 text-white shadow-xl"
                                style={{
                                  backgroundColor: unit.color,
                                  borderBottomColor: unit.shadowColor,
                                }}
                              >
                                <span
                                  className="absolute -top-[7px] left-1/2 h-3.5 w-3.5 -translate-x-1/2 rotate-45"
                                  style={{ backgroundColor: unit.color }}
                                  aria-hidden="true"
                                />
                                <h3 className="text-base font-black leading-tight">{node.title}</h3>
                                <p className="mt-0.5 text-xs font-bold text-white/90">
                                  Leçon {nodeIdx + 1} sur {unit.nodes.length}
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
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.div>

                        {nodeIdx === 1 && (
                          <div
                            className="my-1 flex justify-center"
                            style={{ transform: `translateX(${unitIndex % 2 === 0 ? -42 : 42}px)` }}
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

      {/* Unit Guide Sheet */}
      <AnimatePresence>
        {guideUnit && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45">
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="w-full max-w-md rounded-t-3xl border-t-2 border-[#E5E5E5] bg-white p-5 pb-safe dark:border-[#2B3E47] dark:bg-[#1B2B33]"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <div
                    className="text-[11px] font-black uppercase tracking-wider"
                    style={{ color: guideUnit.color }}
                  >
                    Guide · {guideUnit.title}
                  </div>
                  <h3 className="text-xl font-black text-[#3C3C3C] dark:text-white">
                    {guideUnit.titleFr}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideUnit(null)}
                  aria-label="Fermer le guide"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#E5E5E5] text-[#777777] dark:border-[#2B3E47] dark:text-slate-300"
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
