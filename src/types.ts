export type Rarity = 'common' | 'holo' | 'prism' | 'apex' | 'gold';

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

export type ThemePreset = 'apple' | 'collector' | 'midnight' | 'emerald' | 'sunset' | 'mono';

export type ThemeMode = 'auto' | 'light' | 'dark';

export interface ThemeConfig {
  /** Visual preset for the binder page. */
  preset?: ThemePreset;
  /** Default appearance mode when the visitor has not overridden it. */
  mode?: ThemeMode;
  /** Optional hex accent color override (e.g. "#0071e3"). */
  accent?: string;
}

export interface ProjectLink {
  label: string;
  url: string;
}

export interface ProjectConfig {
  /** Display name shown in the binder hero (defaults to repo fullName). */
  name?: string;
  /** Short one-line tagline shown directly under the project title. */
  tagline?: string;
  /** Longer project description shown in the hero about block. */
  description?: string;
  /** Optional project homepage or documentation URL. */
  homepage?: string;
  /** Optional quick action links (Docs, Architecture, Issues, Releases, etc.). */
  links?: ProjectLink[];
  /** Optional short feature/stack highlights displayed as subtle pills. */
  highlights?: string[];
}

export interface SiteConfig {
  theme?: ThemeConfig;
  project?: ProjectConfig;
}

export interface RarityThresholds {
  common: number;
  holo: number;
  prism: number;
  apex: number;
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

export interface BinderState {
  schemaVersion: 1;
  generatedAt: string;
  repo: RepoMeta;
  site?: SiteConfig;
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
  /** Visual theme selector & default appearance for the deployed binder page. */
  theme?: ThemeConfig;
  /** Project presentation metadata displayed on the deployed binder page. */
  project?: ProjectConfig;
  /** Fallback element type when no contributor or language mapping matches. */
  defaultType?: ElementType;
  /** Per-contributor element type overrides keyed by login (case-insensitive). */
  types?: Record<string, ElementType>;
  /** Language-to-element-type overrides (e.g. { "typescript": "lightning" }). */
  languageTypes?: Record<string, ElementType>;
  /** Optional custom short card descriptions (flavor text) keyed by login (case-insensitive). */
  descriptions?: Record<string, string>;
  /** Optional custom move pools per element type. */
  attacks?: Partial<Record<ElementType, { fast?: AttackDefinition[]; heavy?: AttackDefinition[] }>>;
  /** Optional custom rarity score thresholds. */
  thresholds?: Partial<RarityThresholds>;
}
