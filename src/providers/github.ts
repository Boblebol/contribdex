import { RawContributor, RepoMeta } from '../types.js';
import { HttpError, httpGetJson, httpGetPaginated } from './http.js';
import { ProviderFetchOptions, RepoProvider, RepoSnapshot } from './index.js';

interface GhRepoResponse {
  full_name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  html_url: string;
}

interface GhReleaseResponse {
  tag_name: string;
}

interface GhStatsContributor {
  total: number;
  weeks: Array<{ a: number; d: number; c: number }>;
  author: {
    id: number;
    login: string;
    avatar_url: string;
    html_url: string;
    type: string;
  } | null;
}

interface GhContributorFallback {
  id: number;
  login: string;
  avatar_url: string;
  html_url: string;
  type: string;
  contributions: number;
}

interface GhIssueOrPr {
  id: number;
  pull_request?: { merged_at?: string | null };
  user: {
    id: number;
    login: string;
    avatar_url: string;
    html_url: string;
    type: string;
  } | null;
}

interface GhUserProfile {
  name: string | null;
  bio: string | null;
}

export function isBotAccount(login: string, type?: string): boolean {
  return type === 'Bot' || /\[bot\]$/i.test(login);
}

export const githubProvider: RepoProvider = {
  name: 'github',

  async fetchSnapshot(options: ProviderFetchOptions): Promise<RepoSnapshot> {
    const {
      repo,
      token,
      maxPages = 5,
      includeBots = false,
      baseUrl = 'https://api.github.com',
      fetchFn,
    } = options;

    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;

    const repoRes = await httpGetJson<GhRepoResponse>(`${baseUrl}/repos/${repo}`, { headers, fetchFn });
    if (!repoRes.data) {
      throw new Error(`GitHub repository not found: ${repo}`);
    }

    const releaseRes = await httpGetJson<GhReleaseResponse>(`${baseUrl}/repos/${repo}/releases/latest`, {
      headers,
      fetchFn,
    });

    const repoMeta: RepoMeta = {
      provider: 'github',
      fullName: repoRes.data.full_name,
      description: repoRes.data.description ?? '',
      primaryLanguage: repoRes.data.language,
      stars: repoRes.data.stargazers_count,
      url: repoRes.data.html_url,
      latestRelease: releaseRes.data?.tag_name ?? null,
    };

    const byId = new Map<string, RawContributor>();

    const ensureContributor = (user: {
      id: number;
      login: string;
      avatar_url: string;
      html_url: string;
      type?: string;
    }): RawContributor | null => {
      const bot = isBotAccount(user.login, user.type);
      if (bot && !includeBots) return null;

      const key = `github:${user.id}`;
      let entry = byId.get(key);
      if (!entry) {
        entry = {
          id: key,
          login: user.login,
          name: user.login,
          avatarUrl: user.avatar_url,
          profileUrl: user.html_url,
          commits: 0,
          prsMerged: 0,
          issuesClosed: 0,
          additions: 0,
          deletions: 0,
          isBot: bot,
        };
        byId.set(key, entry);
      }
      return entry;
    };

    // 1. Fetch contributor commit/diff stats (with 422 fallback for >10k commit repos)
    let usedFallback = false;
    try {
      const statsRes = await httpGetJson<GhStatsContributor[]>(
        `${baseUrl}/repos/${repo}/stats/contributors`,
        { headers, retry202: true, fetchFn },
      );

      if (statsRes.status === 202 || !statsRes.data) {
        usedFallback = true;
      } else {
        for (const item of statsRes.data) {
          if (!item.author) continue;
          const entry = ensureContributor(item.author);
          if (!entry) continue;
          entry.commits += item.total;
          for (const w of item.weeks) {
            entry.additions += w.a;
            entry.deletions += w.d;
          }
        }
      }
    } catch (err) {
      if (err instanceof HttpError && err.status === 422) {
        usedFallback = true;
      } else {
        throw err;
      }
    }

    if (usedFallback) {
      const fallback = await httpGetPaginated<GhContributorFallback>(
        `${baseUrl}/repos/${repo}/contributors?per_page=100`,
        { headers, maxPages, fetchFn },
      );
      for (const item of fallback) {
        const entry = ensureContributor(item);
        if (entry) entry.commits += item.contributions;
      }
    }

    // 2. Fetch closed PRs (count merged) and closed issues (exclude PRs to avoid double-count)
    const safePaginated = async <T>(url: string): Promise<T[]> => {
      try {
        return await httpGetPaginated<T>(url, { headers, maxPages, fetchFn });
      } catch (err) {
        if (err instanceof HttpError && (err.status === 403 || err.status === 410)) {
          return [];
        }
        throw err;
      }
    };

    const [prs, issues] = await Promise.all([
      safePaginated<GhIssueOrPr & { merged_at: string | null }>(
        `${baseUrl}/repos/${repo}/pulls?state=closed&per_page=100`,
      ),
      safePaginated<GhIssueOrPr>(
        `${baseUrl}/repos/${repo}/issues?state=closed&per_page=100`,
      ),
    ]);

    for (const pr of prs) {
      if (!pr.merged_at || !pr.user) continue;
      const entry = ensureContributor(pr.user);
      if (entry) entry.prsMerged += 1;
    }

    for (const issue of issues) {
      if (issue.pull_request || !issue.user) continue;
      const entry = ensureContributor(issue.user);
      if (entry) entry.issuesClosed += 1;
    }

    // 3. Best-effort profile bio & display name enrichment (top 20 most active to avoid rate-limit spikes)
    const contributorsList = Array.from(byId.values());
    const topForProfiles = [...contributorsList]
      .sort((a, b) => (b.commits + b.prsMerged * 5) - (a.commits + a.prsMerged * 5))
      .slice(0, 20);
    await Promise.all(
      topForProfiles.map(async (entry) => {
        try {
          const profileRes = await httpGetJson<GhUserProfile>(
            `${baseUrl}/users/${encodeURIComponent(entry.login)}`,
            { headers, fetchFn },
          );
          if (profileRes.data) {
            if (profileRes.data.name && profileRes.data.name.trim()) {
              entry.name = profileRes.data.name.trim();
            }
            if (profileRes.data.bio && profileRes.data.bio.trim()) {
              entry.bio = profileRes.data.bio.trim();
            }
          }
        } catch {
          // Graceful fallback if rate-limited or endpoint unavailable
        }
      }),
    );

    return {
      repo: repoMeta,
      contributors: contributorsList,
    };
  },
};
