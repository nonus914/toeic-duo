import type { EtsThemeId, PathUnit } from '../types/toeic';

export const MAX_HEARTS = 3;
export const MIN_HEARTS_TO_PASS = 1;

/**
 * Returns true if the node has been validated with at least 1 remaining heart.
 * Stored values in `completedNodes` are best scores (>= 1 once passed; legacy
 * percentage scores like 70–100 also satisfy >= 1).
 */
export function isNodeCompleted(
  completedNodes: Record<string, number>,
  nodeId: string,
): boolean {
  return (completedNodes[nodeId] ?? 0) >= MIN_HEARTS_TO_PASS;
}

export function isNodeUnlocked(
  units: PathUnit[],
  nodeId: string,
  completedNodes: Record<string, number>,
  unlockedUnits: EtsThemeId[] = [],
): boolean {
  const flatNodes: Array<{ id: string; unitTheme: EtsThemeId; indexInUnit: number }> = [];
  for (const unit of units) {
    for (let i = 0; i < unit.nodes.length; i += 1) {
      flatNodes.push({ id: unit.nodes[i].id, unitTheme: unit.theme, indexInUnit: i });
    }
  }

  const pos = flatNodes.findIndex((n) => n.id === nodeId);
  if (pos === -1) return false;
  if (pos === 0) return true;

  const current = flatNodes[pos];
  // First lesson of Unit 1 (general-business) stays unlocked alongside Unit 0 (foundations)
  if (
    current.indexInUnit === 0 &&
    units[0]?.theme === 'foundations' &&
    units[1]?.theme === current.unitTheme
  ) {
    return true;
  }
  if (unlockedUnits.includes(current.unitTheme)) {
    if (current.indexInUnit === 0) return true;
    const prevInUnit = flatNodes[pos - 1];
    return isNodeCompleted(completedNodes, prevInUnit.id);
  }

  const prev = flatNodes[pos - 1];
  return isNodeCompleted(completedNodes, prev.id);
}

export function isUnitUnlocked(
  units: PathUnit[],
  unitIndex: number,
  completedNodes: Record<string, number>,
  unlockedUnits: EtsThemeId[] = [],
): boolean {
  if (unitIndex <= 0) return true;
  const unit = units[unitIndex];
  if (!unit) return false;
  if (unitIndex === 1 && units[0]?.theme === 'foundations') return true;
  if (unlockedUnits.includes(unit.theme)) return true;

  const prevUnit = units[unitIndex - 1];
  if (!prevUnit || prevUnit.nodes.length === 0) return true;
  const lastPrevNode = prevUnit.nodes[prevUnit.nodes.length - 1];
  return isNodeCompleted(completedNodes, lastPrevNode.id);
}
