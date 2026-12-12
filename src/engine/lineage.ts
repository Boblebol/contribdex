import {
  ContributorEntry,
  PokedexState,
  RarityThresholds,
  RawContributor,
  RepoMeta,
} from '../types.js';
import { buildCard } from './card-builder.js';
import {
  computeScore,
  DEFAULT_THRESHOLDS,
  maxRarity,
  rarityStage,
  resolveRarity,
} from './score.js';

export function sanitizeHttpsUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  return trimmed.startsWith('https://') ? trimmed : null;
}

export interface MergeOptions {
  previousState: PokedexState | null;
  repo: RepoMeta;
  rawContributors: RawContributor[];
  thresholds?: RarityThresholds;
  now?: string;
}

/**
 * Merges incoming contributor stats with previous PokedexState.
 * - Preserves immutable contributor IDs & existing cards (append-only).
 * - Never regresses highestRarity or deletes cards if score drops.
 * - Unlocks a new card whenever a contributor reaches a higher rarity tier.
 */
export function mergePokedexState(options: MergeOptions): PokedexState {
  const {
    previousState,
    repo,
    rawContributors,
    thresholds = DEFAULT_THRESHOLDS,
    now = new Date().toISOString(),
  } = options;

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
      });

      contributors[raw.id] = {
        id: raw.id,
        login: raw.login,
        name: raw.name || raw.login,
        avatarUrl,
        profileUrl,
        currentScore: score,
        highestRarity: unlockedRarity,
        cards: [card],
      };
      continue;
    }

    existing.login = raw.login;
    existing.name = raw.name || raw.login;
    existing.avatarUrl = avatarUrl ?? existing.avatarUrl;
    existing.profileUrl = profileUrl ?? existing.profileUrl;
    existing.currentScore = score;

    const prevStage = rarityStage(existing.highestRarity);
    const newStage = rarityStage(unlockedRarity);

    if (newStage > prevStage) {
      const card = buildCard({
        serial: nextSerial++,
        rarity: unlockedRarity,
        score,
        primaryLanguage: repo.primaryLanguage,
        stats,
        unlockedAt: now,
        releaseTag: repo.latestRelease,
        seed: raw.login,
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
