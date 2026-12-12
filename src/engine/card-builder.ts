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

const LANGUAGE_TO_ELEMENT: Record<string, ElementType> = {
  typescript: 'lightning',
  javascript: 'lightning',
  python: 'water',
  go: 'water',
  rust: 'fire',
  ruby: 'fire',
  swift: 'fire',
  c: 'metal',
  'c++': 'metal',
  'c#': 'metal',
  java: 'fighting',
  kotlin: 'fighting',
  php: 'psychic',
  elixir: 'psychic',
  html: 'grass',
  css: 'grass',
  vue: 'grass',
  svelte: 'grass',
  shell: 'darkness',
  zig: 'dragon',
  scala: 'dragon',
};

/**
 * Simple, iconic real Pokémon TCG moves for every official type.
 */
export const CLASSIC_ATTACKS: Record<
  ElementType,
  { fast: readonly AttackDefinition[]; heavy: readonly AttackDefinition[] }
> = {
  grass: {
    fast: [
      { name: 'Vine Whip', effect: '' },
      { name: 'Razor Leaf', effect: '' },
    ],
    heavy: [
      { name: 'Solar Beam', effect: '' },
      { name: 'Giga Drain', effect: 'Heal 20 HP.' },
    ],
  },
  fire: {
    fast: [
      { name: 'Ember', effect: '' },
      { name: 'Fire Fang', effect: '' },
    ],
    heavy: [
      { name: 'Flamethrower', effect: '' },
      { name: 'Fire Blast', effect: '' },
    ],
  },
  water: {
    fast: [
      { name: 'Water Gun', effect: '' },
      { name: 'Bubble', effect: '' },
    ],
    heavy: [
      { name: 'Surf', effect: '' },
      { name: 'Hydro Pump', effect: '' },
    ],
  },
  lightning: {
    fast: [
      { name: 'Thunder Shock', effect: '' },
      { name: 'Spark', effect: '' },
    ],
    heavy: [
      { name: 'Thunderbolt', effect: '' },
      { name: 'Thunder', effect: '' },
    ],
  },
  psychic: {
    fast: [
      { name: 'Confusion', effect: '' },
      { name: 'Psybeam', effect: '' },
    ],
    heavy: [
      { name: 'Psychic', effect: '' },
      { name: 'Shadow Ball', effect: '' },
    ],
  },
  fighting: {
    fast: [
      { name: 'Karate Chop', effect: '' },
      { name: 'Low Kick', effect: '' },
    ],
    heavy: [
      { name: 'Seismic Toss', effect: '' },
      { name: 'Brick Break', effect: '' },
    ],
  },
  darkness: {
    fast: [
      { name: 'Bite', effect: '' },
      { name: 'Pursuit', effect: '' },
    ],
    heavy: [
      { name: 'Crunch', effect: '' },
      { name: 'Dark Pulse', effect: '' },
    ],
  },
  metal: {
    fast: [
      { name: 'Metal Claw', effect: '' },
      { name: 'Steel Wing', effect: '' },
    ],
    heavy: [
      { name: 'Iron Tail', effect: '' },
      { name: 'Flash Cannon', effect: '' },
    ],
  },
  dragon: {
    fast: [
      { name: 'Twister', effect: '' },
      { name: 'Dragon Breath', effect: '' },
    ],
    heavy: [
      { name: 'Dragon Claw', effect: '' },
      { name: 'Outrage', effect: '' },
    ],
  },
  colorless: {
    fast: [
      { name: 'Tackle', effect: '' },
      { name: 'Quick Attack', effect: '' },
    ],
    heavy: [
      { name: 'Body Slam', effect: '' },
      { name: 'Hyper Beam', effect: '' },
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
    if (!normalizedSeed && LANGUAGE_TO_ELEMENT[langKey]) {
      return LANGUAGE_TO_ELEMENT[langKey];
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
