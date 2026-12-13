import {
  BinderState,
  Card,
  ContribDexConfig,
  ContributorEntry,
  Rarity,
  RarityThresholds,
  RawContributor,
  RepoMeta,
  StatsSnapshot,
} from '../types.js';
import { buildAttacks, buildCard, resolveElementType } from './card-builder.js';
import {
  computeScore,
  DEFAULT_THRESHOLDS,
  maxRarity,
  RARITY_ORDER,
  rarityStage,
  resolveRarity,
} from './score.js';

const RARITY_DISPLAY: Record<Rarity, string> = {
  common: 'Common',
  holo: 'Holo',
  prism: 'Prism',
  apex: 'Apex',
  gold: 'Gold',
};

export function sanitizeHttpsUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  return trimmed.startsWith('https://') ? trimmed : null;
}

export function sanitizeBio(bio: string | null | undefined): string | null {
  if (!bio || typeof bio !== 'string') return null;
  const cleaned = bio.replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;
  return cleaned.length > 120 ? `${cleaned.slice(0, 117)}...` : cleaned;
}

export interface MergeOptions {
  previousState: BinderState | null;
  repo: RepoMeta;
  rawContributors: RawContributor[];
  thresholds?: RarityThresholds;
  config?: ContribDexConfig | null;
  now?: string;
}

function scaleStatsForTier(stats: StatsSnapshot, tierScore: number, currentScore: number): StatsSnapshot {
  if (currentScore <= 0 || tierScore >= currentScore) {
    return { ...stats };
  }
  const ratio = Math.max(0.05, Math.min(1, tierScore / currentScore));
  return {
    commits: Math.max(stats.commits > 0 ? 1 : 0, Math.round(stats.commits * ratio)),
    prsMerged: Math.round(stats.prsMerged * ratio),
    issuesClosed: Math.round(stats.issuesClosed * ratio),
    additions: Math.round(stats.additions * ratio),
    deletions: Math.round(stats.deletions * ratio),
  };
}

/**
 * Merges incoming contributor stats with previous BinderState.
 * - Preserves immutable contributor IDs & existing cards (append-only).
 * - Never regresses highestRarity or deletes cards if score drops.
 * - Enforces a complete progression chain: every rarity from Common up to
 *   highestRarity always has a card (no skipped tiers).
 */
export function mergeBinderState(options: MergeOptions): BinderState {
  const {
    previousState,
    repo,
    rawContributors,
    config,
    now = new Date().toISOString(),
  } = options;

  const thresholds: RarityThresholds = {
    ...DEFAULT_THRESHOLDS,
    ...(config?.thresholds ?? {}),
    ...(options.thresholds ?? {}),
  };

  let nextSerial = previousState?.nextSerial ?? 1;
  const contributors: Record<string, ContributorEntry> = {};

  if (previousState) {
    for (const [id, entry] of Object.entries(previousState.contributors)) {
      contributors[id] = {
        ...entry,
        cards: entry.cards.map((c) => ({ ...c })),
      };
    }
  }

  for (const raw of rawContributors) {
    const stats = {
      commits: raw.commits,
      prsMerged: raw.prsMerged,
      issuesClosed: raw.issuesClosed,
      additions: raw.additions,
      deletions: raw.deletions,
    };

    const score = computeScore(stats);
    const unlockedRarity = resolveRarity(score, thresholds);
    if (!unlockedRarity) continue;

    // Reconcile any legacy `git:*` entry matching this forge contributor by login/name
    if (!raw.id.startsWith('git:')) {
      const rawLoginLc = raw.login.toLowerCase();
      const rawNameLc = (raw.name || '').toLowerCase();
      for (const [prevId, prevEntry] of Object.entries(contributors)) {
        if (!prevId.startsWith('git:')) continue;
        const prevLoginLc = prevEntry.login.toLowerCase();
        const prevNameLc = prevEntry.name.toLowerCase();
        const matches =
          prevLoginLc === rawLoginLc ||
          prevNameLc === rawLoginLc ||
          (rawNameLc !== '' && (prevLoginLc === rawNameLc || prevNameLc === rawNameLc));
        if (!matches) continue;

        if (!contributors[raw.id]) {
          contributors[raw.id] = {
            ...prevEntry,
            id: raw.id,
          };
        }
        delete contributors[prevId];
        break;
      }
    }

    const existing = contributors[raw.id];
    const avatarUrl = sanitizeHttpsUrl(raw.avatarUrl);
    const profileUrl = sanitizeHttpsUrl(raw.profileUrl);
    const loginLc = raw.login.toLowerCase();
    const configBio = sanitizeBio(config?.descriptions?.[loginLc]);
    const resolvedBio = configBio ?? sanitizeBio(raw.bio) ?? existing?.bio ?? null;
    const displayName = raw.name || raw.login;

    const targetRarity = existing
      ? maxRarity(existing.highestRarity, unlockedRarity)
      : unlockedRarity;
    const targetStage = rarityStage(targetRarity);

    const cardByRarity = new Map<Rarity, Card>();
    if (existing) {
      for (const c of existing.cards) {
        if (!cardByRarity.has(c.rarity)) {
          cardByRarity.set(c.rarity, c);
        }
      }
      // Apply explicit per-contributor config type override across existing lineage cards
      if (config?.types?.[loginLc]) {
        const configuredType = resolveElementType(repo.primaryLanguage, raw.login, config);
        for (const c of cardByRarity.values()) {
          if (c.type !== configuredType) {
            c.type = configuredType;
            c.attacks = buildAttacks(c.statsSnapshot, configuredType, c.rarity, raw.login, config);
          }
        }
      }
    }

    const orderedCards: Card[] = [];
    for (let stage = 0; stage <= targetStage; stage++) {
      const tier = RARITY_ORDER[stage];
      const evolvesFrom =
        stage === 0 ? null : `${displayName} (${RARITY_DISPLAY[RARITY_ORDER[stage - 1]]})`;
      const existingCard = cardByRarity.get(tier);

      if (existingCard) {
        existingCard.stage = stage;
        existingCard.evolvesFrom = evolvesFrom;
        orderedCards.push(existingCard);
        continue;
      }

      const isTopTier = stage === targetStage;
      const tierScore = isTopTier ? score : Math.min(score, thresholds[tier]);
      const tierStats = isTopTier ? stats : scaleStatsForTier(stats, tierScore, score);
      const card = buildCard({
        serial: nextSerial++,
        rarity: tier,
        score: tierScore,
        primaryLanguage: repo.primaryLanguage,
        stats: tierStats,
        unlockedAt: now,
        releaseTag: repo.latestRelease,
        seed: raw.login,
        evolvesFrom,
        config,
      });
      orderedCards.push(card);
    }

    contributors[raw.id] = {
      id: raw.id,
      login: raw.login,
      name: displayName,
      bio: resolvedBio,
      avatarUrl: avatarUrl ?? existing?.avatarUrl ?? null,
      profileUrl: profileUrl ?? existing?.profileUrl ?? null,
      currentScore: score,
      highestRarity: targetRarity,
      cards: orderedCards,
    };
  }

  const site =
    config?.theme || config?.project
      ? {
          ...(config.theme ? { theme: config.theme } : {}),
          ...(config.project ? { project: config.project } : {}),
        }
      : previousState?.site;

  return {
    schemaVersion: 1,
    generatedAt: now,
    repo,
    ...(site ? { site } : {}),
    nextSerial,
    contributors,
  };
}
