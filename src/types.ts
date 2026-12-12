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
  evolvesFrom?: string | null;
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
  bio?: string | null;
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
  bio?: string | null;
  avatarUrl: string | null;
  profileUrl: string | null;
  commits: number;
  prsMerged: number;
  issuesClosed: number;
  additions: number;
  deletions: number;
  isBot?: boolean;
}

export interface AttackDefinition {
  name: string;
  effect?: string;
}

export interface ContribDexConfig {
  /** Fallback Pokémon type when no contributor or language mapping matches. */
  defaultType?: ElementType;
  /** Per-contributor Pokémon type overrides keyed by login (case-insensitive). */
  types?: Record<string, ElementType>;
  /** Language-to-Pokémon-type overrides (e.g. { "typescript": "lightning" }). */
  languageTypes?: Record<string, ElementType>;
  /** Optional custom short card descriptions (flavor text) keyed by login (case-insensitive). */
  descriptions?: Record<string, string>;
  /** Optional custom attack pools per Pokémon type. */
  attacks?: Partial<Record<ElementType, { fast?: AttackDefinition[]; heavy?: AttackDefinition[] }>>;
  /** Optional custom rarity score thresholds. */
  thresholds?: Partial<RarityThresholds>;
}
