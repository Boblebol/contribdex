import { Card, CardAttack, ElementType, Rarity, StatsSnapshot } from '../types.js';
import { rarityStage } from './score.js';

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
  shell: 'colorless',
};

export function resolveElementType(primaryLanguage: string | null): ElementType {
  if (!primaryLanguage) return 'colorless';
  return LANGUAGE_TO_ELEMENT[primaryLanguage.toLowerCase()] ?? 'colorless';
}

export function computeHp(score: number, rarity: Rarity): number {
  const base = 50 + rarityStage(rarity) * 40 + Math.min(130, Math.floor(score / 8));
  const clamped = Math.max(50, Math.min(340, base));
  return Math.round(clamped / 10) * 10;
}

export function buildAttacks(stats: StatsSnapshot): [CardAttack, CardAttack] {
  const commitDamage = Math.max(10, Math.min(120, stats.commits * 2));
  const attack1: CardAttack = {
    name: 'Commit Burst',
    cost: stats.commits >= 20 ? 2 : 1,
    damage: commitDamage,
    metric: `${stats.commits} commit${stats.commits === 1 ? '' : 's'}`,
  };

  let attack2: CardAttack;
  if (stats.prsMerged > 0) {
    attack2 = {
      name: 'Merge Impact',
      cost: stats.prsMerged >= 10 ? 3 : 2,
      damage: Math.min(180, 20 + stats.prsMerged * 12),
      metric: `${stats.prsMerged} PR${stats.prsMerged === 1 ? '' : 's'} mergée${stats.prsMerged === 1 ? '' : 's'}`,
    };
  } else if (stats.issuesClosed > 0) {
    attack2 = {
      name: 'Bug Squash',
      cost: 2,
      damage: Math.min(150, 20 + stats.issuesClosed * 10),
      metric: `${stats.issuesClosed} issue${stats.issuesClosed === 1 ? '' : 's'} fermée${stats.issuesClosed === 1 ? '' : 's'}`,
    };
  } else if (stats.deletions > 0) {
    attack2 = {
      name: 'Refactor Slash',
      cost: 2,
      damage: Math.min(130, 20 + Math.round(Math.log2(1 + stats.deletions) * 8)),
      metric: `-${stats.deletions} lignes`,
    };
  } else if (stats.additions > 0) {
    attack2 = {
      name: 'Code Surge',
      cost: 2,
      damage: Math.min(120, 20 + Math.round(Math.log2(1 + stats.additions) * 7)),
      metric: `+${stats.additions} lignes`,
    };
  } else {
    attack2 = {
      name: 'First Blood',
      cost: 1,
      damage: 10,
      metric: 'Contribution initiale',
    };
  }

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
}): Card {
  return {
    serial: params.serial,
    rarity: params.rarity,
    stage: rarityStage(params.rarity),
    hp: computeHp(params.score, params.rarity),
    type: resolveElementType(params.primaryLanguage),
    scoreAtUnlock: params.score,
    attacks: buildAttacks(params.stats),
    statsSnapshot: { ...params.stats },
    unlockedAt: params.unlockedAt,
    releaseTag: params.releaseTag,
  };
}
