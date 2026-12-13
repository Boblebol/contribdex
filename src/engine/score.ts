import { Rarity, RarityThresholds, StatsSnapshot } from '../types.js';

export const DEFAULT_THRESHOLDS: RarityThresholds = {
  common: 1,
  holo: 30,
  prism: 100,
  apex: 300,
  gold: 800,
};

export const RARITY_ORDER: Rarity[] = ['common', 'holo', 'prism', 'apex', 'gold'];

export function rarityStage(rarity: Rarity): number {
  return RARITY_ORDER.indexOf(rarity);
}

/**
 * Weighted contribution score with log-capped diff volume to prevent
 * generated lockfiles from skewing rarity tiers.
 */
export function computeScore(stats: StatsSnapshot): number {
  const commits = Math.max(0, stats.commits);
  const prsMerged = Math.max(0, stats.prsMerged);
  const issuesClosed = Math.max(0, stats.issuesClosed);
  const diffVolume = Math.max(0, stats.additions) + Math.max(0, stats.deletions);

  if (commits === 0 && prsMerged === 0 && issuesClosed === 0 && diffVolume === 0) {
    return 0;
  }

  const diffScore = diffVolume > 0 ? Math.round(Math.log2(1 + diffVolume) * 5) : 0;
  return commits * 2 + prsMerged * 10 + issuesClosed * 3 + diffScore;
}

export function resolveRarity(
  score: number,
  thresholds: RarityThresholds = DEFAULT_THRESHOLDS,
): Rarity | null {
  if (score <= 0) return null;
  if (score >= thresholds.gold) return 'gold';
  if (score >= thresholds.apex) return 'apex';
  if (score >= thresholds.prism) return 'prism';
  if (score >= thresholds.holo) return 'holo';
  if (score >= thresholds.common) return 'common';
  return null;
}

export function maxRarity(a: Rarity, b: Rarity): Rarity {
  return rarityStage(a) >= rarityStage(b) ? a : b;
}
