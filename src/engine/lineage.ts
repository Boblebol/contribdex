import {
  ContribDexConfig,
  ContributorEntry,
  PokedexState,
  Rarity,
  RarityThresholds,
  RawContributor,
  RepoMeta,
} from '../types.js';
import { buildCard, resolveElementType } from './card-builder.js';
import {
  computeScore,
  DEFAULT_THRESHOLDS,
  maxRarity,
  rarityStage,
  resolveRarity,
} from './score.js';

const RARITY_DISPLAY: Record<Rarity, string> = {
  common: 'Common',
  holo: 'Holo',
  v: 'V',
  vmax: 'VMAX',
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
  previousState: PokedexState | null;
  repo: RepoMeta;
  rawContributors: RawContributor[];
  thresholds?: RarityThresholds;
  config?: ContribDexConfig | null;
  now?: string;
}

/**
 * Merges incoming contributor stats with previous PokedexState.
 * - Preserves immutable contributor IDs & existing cards (append-only).
 * - Never regresses highestRarity or deletes cards if score drops.
 * - Each new card for the same contributor is an explicit evolution in rarity.
 */
export function mergePokedexState(options: MergeOptions): PokedexState {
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

    if (!existing) {
      const card = buildCard({
        serial: nextSerial++,
        rarity: unlockedRarity,
        score,
        primaryLanguage: repo.primaryLanguage,
        stats,
        unlockedAt: now,
        releaseTag: repo.latestRelease,
        seed: raw.login,
        evolvesFrom: null,
        config,
      });

      contributors[raw.id] = {
        id: raw.id,
        login: raw.login,
        name: displayName,
        bio: resolvedBio,
        avatarUrl,
        profileUrl,
        currentScore: score,
        highestRarity: unlockedRarity,
        cards: [card],
      };
      continue;
    }

    existing.login = raw.login;
    existing.name = displayName;
    existing.bio = resolvedBio;
    existing.avatarUrl = avatarUrl ?? existing.avatarUrl;
    existing.profileUrl = profileUrl ?? existing.profileUrl;
    existing.currentScore = score;

    // Apply explicit per-contributor config type override across existing lineage cards
    if (config?.types?.[loginLc]) {
      const configuredType = resolveElementType(repo.primaryLanguage, raw.login, config);
      for (const c of existing.cards) {
        c.type = configuredType;
      }
    }

    // Backfill evolvesFrom on existing multi-card lineages
    for (let i = 1; i < existing.cards.length; i++) {
      if (!existing.cards[i].evolvesFrom) {
        const prev = existing.cards[i - 1];
        existing.cards[i].evolvesFrom = `${displayName} (${RARITY_DISPLAY[prev.rarity]})`;
      }
    }

    const prevStage = rarityStage(existing.highestRarity);
    const newStage = rarityStage(unlockedRarity);

    if (newStage > prevStage) {
      const prevCard = existing.cards[existing.cards.length - 1];
      const evolvesFrom = prevCard
        ? `${displayName} (${RARITY_DISPLAY[prevCard.rarity]})`
        : null;
      const card = buildCard({
        serial: nextSerial++,
        rarity: unlockedRarity,
        score,
        primaryLanguage: repo.primaryLanguage,
        stats,
        unlockedAt: now,
        releaseTag: repo.latestRelease,
        seed: raw.login,
        evolvesFrom,
        config,
      });
      existing.cards.push(card);
      existing.highestRarity = maxRarity(existing.highestRarity, unlockedRarity);
    }
  }

  return {
    schemaVersion: 1,
    generatedAt: now,
    repo,
    nextSerial,
    contributors,
  };
}
