import {
  AttackDefinition,
  Card,
  CardAttack,
  ContribDexConfig,
  ElementType,
  Rarity,
  StatsSnapshot,
} from '../types.js';
import { rarityStage } from './score.js';

export const CLASSIC_TYPES: readonly ElementType[] = [
  'grass',
  'fire',
  'water',
  'lightning',
  'psychic',
  'fighting',
  'darkness',
  'metal',
  'dragon',
  'colorless',
];

/**
 * Original developer-themed moves for every element type.
 */
export const CLASSIC_ATTACKS: Record<
  ElementType,
  { fast: readonly AttackDefinition[]; heavy: readonly AttackDefinition[] }
> = {
  grass: {
    fast: [
      { name: 'Branch Sprout', effect: '' },
      { name: 'Tree Shake', effect: '' },
    ],
    heavy: [
      { name: 'Root Refactor', effect: '' },
      { name: 'Canopy Merge', effect: 'Restore 20 HP.' },
    ],
  },
  fire: {
    fast: [
      { name: 'Hotfix Spark', effect: '' },
      { name: 'Flame Graph', effect: '' },
    ],
    heavy: [
      { name: 'Blazing Build', effect: '' },
      { name: 'Force Push', effect: '' },
    ],
  },
  water: {
    fast: [
      { name: 'Stream Tap', effect: '' },
      { name: 'Pipe Flow', effect: '' },
    ],
    heavy: [
      { name: 'Tidal Deploy', effect: '' },
      { name: 'Deep Sync', effect: '' },
    ],
  },
  lightning: {
    fast: [
      { name: 'Fast Lint', effect: '' },
      { name: 'Live Reload', effect: '' },
    ],
    heavy: [
      { name: 'Bolt Bundle', effect: '' },
      { name: 'Turbo Surge', effect: '' },
    ],
  },
  psychic: {
    fast: [
      { name: 'Type Infer', effect: '' },
      { name: 'Mind Map', effect: '' },
    ],
    heavy: [
      { name: 'Graph Resolve', effect: '' },
      { name: 'Deep Refactor', effect: '' },
    ],
  },
  fighting: {
    fast: [
      { name: 'Lint Strike', effect: '' },
      { name: 'Unit Jab', effect: '' },
    ],
    heavy: [
      { name: 'Chaos Smash', effect: '' },
      { name: 'Stress Break', effect: '' },
    ],
  },
  darkness: {
    fast: [
      { name: 'Shadow Trace', effect: '' },
      { name: 'Patch Veil', effect: '' },
    ],
    heavy: [
      { name: 'Zero-Day Guard', effect: '' },
      { name: 'Nightly Audit', effect: '' },
    ],
  },
  metal: {
    fast: [
      { name: 'Iron Build', effect: '' },
      { name: 'Static Check', effect: '' },
    ],
    heavy: [
      { name: 'Alloy Lock', effect: '' },
      { name: 'Kernel Forge', effect: '' },
    ],
  },
  dragon: {
    fast: [
      { name: 'Core Pulse', effect: '' },
      { name: 'Scale Breath', effect: '' },
    ],
    heavy: [
      { name: 'Monolith Claw', effect: '' },
      { name: 'Apex Release', effect: '' },
    ],
  },
  colorless: {
    fast: [
      { name: 'Quick Commit', effect: '' },
      { name: 'Clean Diff', effect: '' },
    ],
    heavy: [
      { name: 'Squash Merge', effect: '' },
      { name: 'Major Release', effect: '' },
    ],
  },
};

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function roundToTen(value: number, min: number, max: number): number {
  const clamped = Math.max(min, Math.min(max, value));
  return Math.round(clamped / 10) * 10;
}

export function resolveElementType(
  primaryLanguage: string | null,
  seed?: string,
  config?: ContribDexConfig | null,
): ElementType {
  const normalizedSeed = seed?.trim().toLowerCase();
  if (normalizedSeed && config?.types?.[normalizedSeed]) {
    return config.types[normalizedSeed];
  }
  if (primaryLanguage) {
    const langKey = primaryLanguage.trim().toLowerCase();
    if (config?.languageTypes?.[langKey]) {
      return config.languageTypes[langKey];
    }
  }
  if (normalizedSeed) {
    const idx = hashSeed(normalizedSeed) % CLASSIC_TYPES.length;
    return CLASSIC_TYPES[idx];
  }
  return config?.defaultType ?? 'colorless';
}

export function computeHp(score: number, rarity: Rarity): number {
  const base = 50 + rarityStage(rarity) * 40 + Math.min(130, Math.floor(score / 8));
  return roundToTen(base, 50, 340);
}

export function buildAttacks(
  stats: StatsSnapshot,
  type: ElementType = 'colorless',
  rarity: Rarity = 'common',
  seed = '',
  config?: ContribDexConfig | null,
): [CardAttack, CardAttack] {
  const basePool = CLASSIC_ATTACKS[type] ?? CLASSIC_ATTACKS.colorless;
  const customPool = config?.attacks?.[type];
  const fastPool = customPool?.fast && customPool.fast.length > 0 ? customPool.fast : basePool.fast;
  const heavyPool = customPool?.heavy && customPool.heavy.length > 0 ? customPool.heavy : basePool.heavy;

  const stage = rarityStage(rarity);
  const h = hashSeed(`${seed}:${type}:${stage}`);

  const fastTpl = fastPool[h % fastPool.length];
  const heavyTpl = heavyPool[(h >>> 3) % heavyPool.length];

  const fastDamage = roundToTen(20 + stage * 10 + Math.min(40, stats.commits * 2), 10, 90);
  const heavyRaw =
    40 +
    stage * 25 +
    Math.min(40, stats.prsMerged * 6 + stats.issuesClosed * 4) +
    Math.min(30, Math.round(Math.log2(1 + stats.additions + stats.deletions) * 2));
  const heavyDamage = roundToTen(heavyRaw, 30, 180);

  const attack1: CardAttack = {
    name: fastTpl.name,
    cost: fastDamage >= 50 ? 2 : 1,
    damage: fastDamage,
    metric: fastTpl.effect ?? '',
  };

  const attack2: CardAttack = {
    name: heavyTpl.name,
    cost: heavyDamage >= 130 ? 3 : 2,
    damage: heavyDamage,
    metric: heavyTpl.effect ?? '',
  };

  return [attack1, attack2];
}

export function buildCard(params: {
  serial: number;
  rarity: Rarity;
  score: number;
  primaryLanguage: string | null;
  stats: StatsSnapshot;
  unlockedAt: string;
  releaseTag: string | null;
  seed?: string;
  evolvesFrom?: string | null;
  config?: ContribDexConfig | null;
}): Card {
  const type = resolveElementType(params.primaryLanguage, params.seed, params.config);
  return {
    serial: params.serial,
    rarity: params.rarity,
    stage: rarityStage(params.rarity),
    evolvesFrom: params.evolvesFrom ?? null,
    hp: computeHp(params.score, params.rarity),
    type,
    scoreAtUnlock: params.score,
    attacks: buildAttacks(
      params.stats,
      type,
      params.rarity,
      params.seed ?? String(params.serial),
      params.config,
    ),
    statsSnapshot: { ...params.stats },
    unlockedAt: params.unlockedAt,
    releaseTag: params.releaseTag,
  };
}
