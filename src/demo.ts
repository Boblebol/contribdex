import { mergePokedexState } from './engine/lineage.js';
import { PokedexState, RepoMeta } from './types.js';

const DEMO_REPO: RepoMeta = {
  provider: 'github',
  fullName: 'Boblebol/contribdex-demo',
  description: 'Collection interactive de cartes Pokémon des contributeurs',
  primaryLanguage: 'TypeScript',
  stars: 420,
  url: 'https://github.com/Boblebol/contribdex',
  latestRelease: 'v1.0.0',
};

/**
 * Builds a deterministic offline demo Pokédex showcasing all 5 rarities
 * and multi-card evolution lineages (Common -> Holo -> V -> VMAX -> Gold).
 */
export function buildDemoPokedexState(): PokedexState {
  const step1 = mergePokedexState({
    previousState: null,
    repo: { ...DEMO_REPO, latestRelease: 'v0.1.0' },
    now: '2026-01-15T10:00:00.000Z',
    rawContributors: [
      {
        id: 'github:1',
        login: 'alexandre',
        name: 'Alexandre',
        avatarUrl: null,
        profileUrl: 'https://github.com/Boblebol',
        commits: 4,
        prsMerged: 1,
        issuesClosed: 1,
        additions: 120,
        deletions: 20,
      },
      {
        id: 'github:2',
        login: 'sara-dev',
        name: 'Sara Lin',
        avatarUrl: null,
        profileUrl: 'https://github.com/sara-dev',
        commits: 18,
        prsMerged: 4,
        issuesClosed: 2,
        additions: 840,
        deletions: 190,
      },
      {
        id: 'github:3',
        login: 'marcus-ops',
        name: 'Marcus Ops',
        avatarUrl: null,
        profileUrl: 'https://github.com/marcus-ops',
        commits: 5,
        prsMerged: 1,
        issuesClosed: 0,
        additions: 90,
        deletions: 15,
      },
    ],
  });

  const step2 = mergePokedexState({
    previousState: step1,
    repo: { ...DEMO_REPO, latestRelease: 'v0.5.0' },
    now: '2026-06-10T10:00:00.000Z',
    rawContributors: [
      {
        id: 'github:1',
        login: 'alexandre',
        name: 'Alexandre',
        avatarUrl: null,
        profileUrl: 'https://github.com/Boblebol',
        commits: 65,
        prsMerged: 22,
        issuesClosed: 14,
        additions: 9200,
        deletions: 3100,
      },
      {
        id: 'github:2',
        login: 'sara-dev',
        name: 'Sara Lin',
        avatarUrl: null,
        profileUrl: 'https://github.com/sara-dev',
        commits: 95,
        prsMerged: 34,
        issuesClosed: 20,
        additions: 14500,
        deletions: 4800,
      },
      {
        id: 'github:4',
        login: 'nina-ui',
        name: 'Nina UI',
        avatarUrl: null,
        profileUrl: 'https://github.com/nina-ui',
        commits: 24,
        prsMerged: 8,
        issuesClosed: 5,
        additions: 2400,
        deletions: 600,
      },
    ],
  });

  return mergePokedexState({
    previousState: step2,
    repo: DEMO_REPO,
    now: '2026-12-12T12:00:00.000Z',
    rawContributors: [
      {
        id: 'github:1',
        login: 'alexandre',
        name: 'Alexandre',
        avatarUrl: null,
        profileUrl: 'https://github.com/Boblebol',
        commits: 280,
        prsMerged: 92,
        issuesClosed: 64,
        additions: 48000,
        deletions: 19000,
      },
      {
        id: 'github:2',
        login: 'sara-dev',
        name: 'Sara Lin',
        avatarUrl: null,
        profileUrl: 'https://github.com/sara-dev',
        commits: 160,
        prsMerged: 58,
        issuesClosed: 35,
        additions: 28000,
        deletions: 9400,
      },
      {
        id: 'github:3',
        login: 'marcus-ops',
        name: 'Marcus Ops',
        avatarUrl: null,
        profileUrl: 'https://github.com/marcus-ops',
        commits: 22,
        prsMerged: 6,
        issuesClosed: 4,
        additions: 1300,
        deletions: 420,
      },
      {
        id: 'github:4',
        login: 'nina-ui',
        name: 'Nina UI',
        avatarUrl: null,
        profileUrl: 'https://github.com/nina-ui',
        commits: 68,
        prsMerged: 26,
        issuesClosed: 18,
        additions: 11200,
        deletions: 3800,
      },
      {
        id: 'github:5',
        login: 'leo-first',
        name: 'Léo First',
        avatarUrl: null,
        profileUrl: 'https://github.com/leo-first',
        commits: 2,
        prsMerged: 1,
        issuesClosed: 0,
        additions: 45,
        deletions: 12,
      },
    ],
  });
}
