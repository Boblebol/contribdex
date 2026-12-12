export type Rarity = 'common' | 'holo' | 'v' | 'vmax' | 'gold';

export type ElementType =
  | 'lightning'
  | 'fire'
  | 'water'
  | 'metal'
  | 'psychic'
  | 'fighting'
  | 'darkness'
  | 'dragon'
  | 'grass'
  | 'colorless';

export type ProviderName = 'auto' | 'git' | 'github' | 'gitlab';

export interface RarityThresholds {
  common: number;
  holo: number;
  v: number;
  vmax: number;
  gold: number;
}

export interface CardAttack {
  name: string;
  cost: number;
  damage: number;
  metric: string;
}

export interface StatsSnapshot {
  commits: number;
  prsMerged: number;
  issuesClosed: number;
  additions: number;
  deletions: number;
}

export interface Card {
  serial: number;
  rarity: Rarity;
  stage: number;
  hp: number;
  type: ElementType;
  scoreAtUnlock: number;
  attacks: [CardAttack, CardAttack];
  statsSnapshot: StatsSnapshot;
  unlockedAt: string;
  releaseTag: string | null;
}

export interface ContributorEntry {
  id: string;
  login: string;
  name: string;
  avatarUrl: string | null;
  profileUrl: string | null;
  currentScore: number;
  highestRarity: Rarity;
  cards: Card[];
}

export interface RepoMeta {
  provider: ProviderName;
  fullName: string;
  description: string;
  primaryLanguage: string | null;
  stars: number;
  url: string;
  latestRelease: string | null;
}

export interface PokedexState {
  schemaVersion: 1;
  generatedAt: string;
  repo: RepoMeta;
  nextSerial: number;
  contributors: Record<string, ContributorEntry>;
}

export interface RawContributor {
  id: string;
  login: string;
  name: string;
  avatarUrl: string | null;
  profileUrl: string | null;
  commits: number;
  prsMerged: number;
  issuesClosed: number;
  additions: number;
  deletions: number;
  isBot?: boolean;
}
