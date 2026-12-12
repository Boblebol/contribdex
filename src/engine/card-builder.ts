import { Card, CardAttack, ElementType, Rarity, StatsSnapshot } from '../types.js';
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

interface AttackTemplate {
  name: string;
  effect: string;
}

const CLASSIC_ATTACKS: Record<ElementType, { fast: readonly AttackTemplate[]; heavy: readonly AttackTemplate[] }> = {
  grass: {
    fast: [
      { name: 'Vine Whip', effect: 'Quick lash.' },
      { name: 'Razor Leaf', effect: 'High crit chance.' },
      { name: 'Bullet Seed', effect: 'Flip 2 coins: 20× heads.' },
    ],
    heavy: [
      { name: 'Solar Beam', effect: 'Pure sunlight burst.' },
      { name: 'Leaf Storm', effect: 'Heal 20 damage.' },
      { name: 'Giga Drain', effect: 'Restores 20 HP.' },
    ],
  },
  fire: {
    fast: [
      { name: 'Ember', effect: 'Discard 1 Fire Energy.' },
      { name: 'Flame Charge', effect: 'Powers up next turn.' },
      { name: 'Fire Fang', effect: 'May Burn the target.' },
    ],
    heavy: [
      { name: 'Flamethrower', effect: 'Scorches the bench.' },
      { name: 'Fire Spin', effect: 'Intense vortex blast.' },
      { name: 'Inferno', effect: 'Opponent is now Burned.' },
    ],
  },
  water: {
    fast: [
      { name: 'Water Gun', effect: 'Steady hydro jet.' },
      { name: 'Bubble Beam', effect: 'Flip a coin for +20.' },
      { name: 'Aqua Jet', effect: 'Strikes first.' },
    ],
    heavy: [
      { name: 'Surf', effect: 'Crashes across the field.' },
      { name: 'Hydro Pump', effect: '+20 per extra Energy.' },
      { name: 'Aqua Tail', effect: 'Heavy tidal sweep.' },
    ],
  },
  lightning: {
    fast: [
      { name: 'Thunder Shock', effect: 'Flip a coin: Paralyze.' },
      { name: 'Spark', effect: '10 damage to bench.' },
      { name: 'Electro Ball', effect: 'Charged bolt.' },
    ],
    heavy: [
      { name: 'Thunderbolt', effect: 'High-voltage strike.' },
      { name: 'Volt Tackle', effect: 'All-out electric dash.' },
      { name: 'Wild Charge', effect: 'Crackling surge.' },
    ],
  },
  psychic: {
    fast: [
      { name: 'Confusion', effect: 'May Confuse target.' },
      { name: 'Psybeam', effect: 'Hypnotic ray.' },
      { name: 'Zen Headbutt', effect: 'Focused mind strike.' },
    ],
    heavy: [
      { name: 'Psychic', effect: '+20 per opponent Energy.' },
      { name: 'Shadow Ball', effect: 'Ignores Resistance.' },
      { name: 'Future Sight', effect: 'Draw 2 cards.' },
    ],
  },
  fighting: {
    fast: [
      { name: 'Karate Chop', effect: 'Clean martial strike.' },
      { name: 'Low Kick', effect: 'Sweeps the target.' },
      { name: 'Mach Punch', effect: 'Blinding speed.' },
    ],
    heavy: [
      { name: 'Brick Break', effect: 'Ignores shields.' },
      { name: 'Close Combat', effect: 'All-out brawl.' },
      { name: 'Seismic Toss', effect: 'Earth-shaking throw.' },
    ],
  },
  darkness: {
    fast: [
      { name: 'Bite', effect: 'Sharp ambush.' },
      { name: 'Feint Attack', effect: 'Never misses.' },
      { name: 'Pursuit', effect: 'Catches retreating foes.' },
    ],
    heavy: [
      { name: 'Dark Pulse', effect: 'Shadow shockwave.' },
      { name: 'Night Slash', effect: 'Critical shadow cut.' },
      { name: 'Crunch', effect: 'Discard 1 opponent Energy.' },
    ],
  },
  metal: {
    fast: [
      { name: 'Metal Claw', effect: 'Hardens defense.' },
      { name: 'Bullet Punch', effect: 'Flip a coin: +20.' },
      { name: 'Steel Wing', effect: '-20 damage next turn.' },
    ],
    heavy: [
      { name: 'Flash Cannon', effect: 'Blinding steel beam.' },
      { name: 'Iron Tail', effect: 'Heavy metallic slam.' },
      { name: 'Meteor Mash', effect: 'Starlight impact.' },
    ],
  },
  dragon: {
    fast: [
      { name: 'Twister', effect: 'Swirling gale.' },
      { name: 'Dragon Breath', effect: 'Ancient flame.' },
      { name: 'Dragon Tail', effect: 'Forces a switch.' },
    ],
    heavy: [
      { name: 'Dragon Claw', effect: 'Rending slash.' },
      { name: 'Outrage', effect: '+10 per damage counter.' },
      { name: 'Draco Meteor', effect: 'Celestial barrage.' },
    ],
  },
  colorless: {
    fast: [
      { name: 'Tackle', effect: 'Classic charge.' },
      { name: 'Quick Attack', effect: 'Flip a coin: +20.' },
      { name: 'Slash', effect: 'Clean strike.' },
    ],
    heavy: [
      { name: 'Body Slam', effect: 'May Paralyze target.' },
      { name: 'Hyper Beam', effect: 'Discard 1 opponent Energy.' },
      { name: 'Giga Impact', effect: 'Massive collision.' },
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

export function resolveElementType(primaryLanguage: string | null, seed?: string): ElementType {
  if (seed && seed.trim()) {
    const idx = hashSeed(seed.trim().toLowerCase()) % CLASSIC_TYPES.length;
    return CLASSIC_TYPES[idx];
  }
  if (!primaryLanguage) return 'colorless';
  return LANGUAGE_TO_ELEMENT[primaryLanguage.toLowerCase()] ?? 'colorless';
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
): [CardAttack, CardAttack] {
  const pool = CLASSIC_ATTACKS[type] ?? CLASSIC_ATTACKS.colorless;
  const stage = rarityStage(rarity);
  const h = hashSeed(`${seed}:${type}:${stage}`);

  const fastTpl = pool.fast[h % pool.fast.length];
  const heavyTpl = pool.heavy[(h >>> 3) % pool.heavy.length];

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
    metric: fastTpl.effect,
  };

  const attack2: CardAttack = {
    name: heavyTpl.name,
    cost: heavyDamage >= 130 ? 3 : 2,
    damage: heavyDamage,
    metric: heavyTpl.effect,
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
}): Card {
  const type = resolveElementType(params.primaryLanguage, params.seed);
  return {
    serial: params.serial,
    rarity: params.rarity,
    stage: rarityStage(params.rarity),
    hp: computeHp(params.score, params.rarity),
    type,
    scoreAtUnlock: params.score,
    attacks: buildAttacks(params.stats, type, params.rarity, params.seed ?? String(params.serial)),
    statsSnapshot: { ...params.stats },
    unlockedAt: params.unlockedAt,
    releaseTag: params.releaseTag,
  };
}
