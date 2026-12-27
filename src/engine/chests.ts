import { db, ensureUserStats, type ToeicMasterDB } from '../db/database';
import { isNodeCompleted } from './pathLock';
import type { ChestRewardType, PathUnit, UserStatsRecord } from '../types/toeic';
import type { AppIconName } from '../components/ui/AppIcon';

export const CHEST_ROTATION: readonly ChestRewardType[] = [
  'streak-freeze',
  'xp-boost',
  'shield-heart',
];

export const XP_BOOST_DURATION_MS = 15 * 60 * 1000;

export interface ChestRewardMeta {
  type: ChestRewardType;
  titleFr: string;
  descriptionFr: string;
  icon: AppIconName;
  color: string;
  bgClass: string;
  borderClass: string;
}

export const CHEST_REWARD_META: Record<ChestRewardType, ChestRewardMeta> = {
  'streak-freeze': {
    type: 'streak-freeze',
    titleFr: 'Gel de série +1',
    descriptionFr: 'Protège automatiquement ta série si tu rates 1 jour.',
    icon: 'shield',
    color: '#1CB0F6',
    bgClass: 'bg-[#DDF4FF]',
    borderClass: 'border-[#1CB0F6]',
  },
  'xp-boost': {
    type: 'xp-boost',
    titleFr: 'Boost XP ×2 (15 min)',
    descriptionFr: 'Double tous les XP gagnés pendant 15 minutes !',
    icon: 'bolt',
    color: '#FF9600',
    bgClass: 'bg-[#FFF3D6]',
    borderClass: 'border-[#FFC800]',
  },
  'shield-heart': {
    type: 'shield-heart',
    titleFr: 'Cœur bouclier +1',
    descriptionFr: 'Offre 4 cœurs au lieu de 3 sur ton prochain niveau Boss.',
    icon: 'heart',
    color: '#FF4B4B',
    bgClass: 'bg-[#FFF0F0]',
    borderClass: 'border-[#FF4B4B]',
  },
};

export function getChestRewardForUnit(unitIndex: number): ChestRewardType {
  const idx = ((unitIndex % CHEST_ROTATION.length) + CHEST_ROTATION.length) % CHEST_ROTATION.length;
  return CHEST_ROTATION[idx];
}

export function isUnitChestUnlocked(
  unit: PathUnit,
  completedNodes: Record<string, number>,
): boolean {
  if (unit.nodes.length === 0) return false;
  return unit.nodes.every((node) => isNodeCompleted(completedNodes, node.id));
}

export function getXpBoostRemainingMs(
  stats: Pick<UserStatsRecord, 'xpBoostUntil'> | null | undefined,
  nowMs = Date.now(),
): number {
  const until = stats?.xpBoostUntil;
  if (!until || until <= nowMs) return 0;
  return until - nowMs;
}

export function isXpBoostActive(
  stats: Pick<UserStatsRecord, 'xpBoostUntil'> | null | undefined,
  nowMs = Date.now(),
): boolean {
  return getXpBoostRemainingMs(stats, nowMs) > 0;
}

export function applyXpBoost(
  baseXp: number,
  xpBoostUntil: number | null | undefined,
  nowMs = Date.now(),
): { finalXp: number; boosted: boolean } {
  const boosted = Boolean(xpBoostUntil && xpBoostUntil > nowMs);
  return {
    finalXp: boosted ? baseXp * 2 : baseXp,
    boosted,
  };
}

export interface ClaimChestResult {
  reward: ChestRewardType;
  meta: ChestRewardMeta;
  stats: UserStatsRecord;
  alreadyOpened: boolean;
}

export async function claimUnitChest(
  unitTheme: string,
  unitIndex: number,
  database: ToeicMasterDB = db,
  now: Date = new Date(),
): Promise<ClaimChestResult> {
  const current = await ensureUserStats(database, now);
  const existingMap = current.openedChests ?? {};

  if (existingMap[unitTheme]) {
    const existingReward = existingMap[unitTheme];
    return {
      reward: existingReward,
      meta: CHEST_REWARD_META[existingReward],
      stats: current,
      alreadyOpened: true,
    };
  }

  const reward = getChestRewardForUnit(unitIndex);
  const nowMs = now.getTime();
  const nextBoostUntil =
    reward === 'xp-boost'
      ? Math.max(current.xpBoostUntil ?? nowMs, nowMs) + XP_BOOST_DURATION_MS
      : (current.xpBoostUntil ?? null);

  const updated: UserStatsRecord = {
    ...current,
    streakFreezes: (current.streakFreezes ?? 0) + (reward === 'streak-freeze' ? 1 : 0),
    shieldHearts: (current.shieldHearts ?? 0) + (reward === 'shield-heart' ? 1 : 0),
    xpBoostUntil: nextBoostUntil,
    openedChests: {
      ...existingMap,
      [unitTheme]: reward,
    },
    updatedAt: nowMs,
  };

  await database.userStats.put(updated);
  return {
    reward,
    meta: CHEST_REWARD_META[reward],
    stats: updated,
    alreadyOpened: false,
  };
}

export async function consumeShieldHeart(database: ToeicMasterDB = db): Promise<boolean> {
  const current = await ensureUserStats(database);
  const available = current.shieldHearts ?? 0;
  if (available <= 0) return false;

  await database.userStats.put({
    ...current,
    shieldHearts: available - 1,
    updatedAt: Date.now(),
  });
  return true;
}
