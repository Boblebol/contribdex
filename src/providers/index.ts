import { ProviderName, RawContributor, RepoMeta } from '../types.js';
import { detectLocalGitRemote, gitProvider } from './git.js';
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
  cwd?: string;
  fetchFn?: typeof fetch;
}

export interface RepoProvider {
  name: ProviderName;
  fetchSnapshot(options: ProviderFetchOptions): Promise<RepoSnapshot>;
}

export function mergeGitAndForgeSnapshots(
  gitSnap: RepoSnapshot,
  forgeSnap: RepoSnapshot,
): RepoSnapshot {
  const mergedRepo: RepoMeta = {
    provider: forgeSnap.repo.provider,
    fullName: forgeSnap.repo.fullName || gitSnap.repo.fullName,
    description: forgeSnap.repo.description || gitSnap.repo.description,
    primaryLanguage: forgeSnap.repo.primaryLanguage ?? gitSnap.repo.primaryLanguage,
    stars: forgeSnap.repo.stars || gitSnap.repo.stars,
    url: forgeSnap.repo.url || gitSnap.repo.url,
    latestRelease: forgeSnap.repo.latestRelease ?? gitSnap.repo.latestRelease,
  };

  const byId = new Map<string, RawContributor>();
  const lookupByLoginOrName = new Map<string, string>();

  for (const fc of forgeSnap.contributors) {
    byId.set(fc.id, { ...fc });
    lookupByLoginOrName.set(fc.login.toLowerCase(), fc.id);
    if (fc.name) lookupByLoginOrName.set(fc.name.toLowerCase(), fc.id);
  }

  for (const gc of gitSnap.contributors) {
    const matchedId =
      (byId.has(gc.id) ? gc.id : undefined) ??
      lookupByLoginOrName.get(gc.login.toLowerCase()) ??
      lookupByLoginOrName.get(gc.name.toLowerCase());

    if (matchedId) {
      const target = byId.get(matchedId)!;
      target.commits = Math.max(target.commits, gc.commits);
      // Prefer git numstat additions/deletions (lockfiles/generated files excluded) when available
      if (gc.additions > 0 || gc.deletions > 0) {
        target.additions = gc.additions;
        target.deletions = gc.deletions;
      }
      if (!target.avatarUrl && gc.avatarUrl) target.avatarUrl = gc.avatarUrl;
      if (!target.profileUrl && gc.profileUrl) target.profileUrl = gc.profileUrl;
      if (!target.bio && gc.bio) target.bio = gc.bio;
    } else {
      byId.set(gc.id, { ...gc });
    }
  }

  return {
    repo: mergedRepo,
    contributors: Array.from(byId.values()),
  };
}

export const autoProvider: RepoProvider = {
  name: 'auto',

  async fetchSnapshot(options: ProviderFetchOptions): Promise<RepoSnapshot> {
    let gitSnap: RepoSnapshot | null = null;
    try {
      gitSnap = await gitProvider.fetchSnapshot(options);
    } catch {
      gitSnap = null;
    }

    const detected = detectLocalGitRemote(options.cwd);
    const forge: 'github' | 'gitlab' | 'git' =
      detected?.forge ??
      (process.env.GITHUB_REPOSITORY
        ? 'github'
        : process.env.CI_PROJECT_PATH
          ? 'gitlab'
          : 'git');

    let forgeSnap: RepoSnapshot | null = null;
    if (forge === 'github' || forge === 'gitlab') {
      const delegate = forge === 'github' ? githubProvider : gitlabProvider;
      const token =
        options.token ??
        (forge === 'github' ? process.env.GITHUB_TOKEN : process.env.GITLAB_TOKEN);
      try {
        forgeSnap = await delegate.fetchSnapshot({ ...options, token });
      } catch {
        forgeSnap = null;
      }
    }

    if (gitSnap && forgeSnap) {
      return mergeGitAndForgeSnapshots(gitSnap, forgeSnap);
    }
    if (forgeSnap) return forgeSnap;
    if (gitSnap) return gitSnap;

    throw new Error(
      `Unable to resolve repository snapshot for "${options.repo}" via git or forge API.`,
    );
  },
};

export function resolveProvider(name: ProviderName): RepoProvider {
  if (name === 'auto') return autoProvider;
  if (name === 'git') return gitProvider;
  if (name === 'github') return githubProvider;
  if (name === 'gitlab') return gitlabProvider;
  throw new Error(`Unsupported provider: ${String(name)}`);
}
