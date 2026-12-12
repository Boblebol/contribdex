import { ProviderName, RawContributor, RepoMeta } from '../types.js';
import { githubProvider } from './github.js';
import { gitlabProvider } from './gitlab.js';

export interface RepoSnapshot {
  repo: RepoMeta;
  contributors: RawContributor[];
}

export interface ProviderFetchOptions {
  repo: string;
  token?: string;
  maxPages?: number;
  includeBots?: boolean;
  baseUrl?: string;
  fetchFn?: typeof fetch;
}

export interface RepoProvider {
  name: ProviderName;
  fetchSnapshot(options: ProviderFetchOptions): Promise<RepoSnapshot>;
}

export function resolveProvider(name: ProviderName): RepoProvider {
  if (name === 'github') return githubProvider;
  if (name === 'gitlab') return gitlabProvider;
  throw new Error(`Unsupported provider: ${String(name)}`);
}
