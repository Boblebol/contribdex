import { createHash } from 'node:crypto';
import { RawContributor, RepoMeta } from '../types.js';
import { isGitBot } from './git.js';
import { httpGetJson, httpGetPaginated } from './http.js';
import { ProviderFetchOptions, RepoProvider, RepoSnapshot } from './index.js';

interface GlProjectResponse {
  path_with_namespace: string;
  description: string | null;
  star_count: number;
  web_url: string;
}

interface GlContributor {
  name: string;
  email: string;
  commits: number;
  additions?: number;
  deletions?: number;
}

interface GlMergeRequest {
  author: {
    id: number;
    username: string;
    name: string;
    avatar_url: string | null;
    web_url: string;
    bot?: boolean;
  };
}

interface GlIssue {
  author: {
    id: number;
    username: string;
    name: string;
    avatar_url: string | null;
    web_url: string;
    bot?: boolean;
  };
}

function isGitLabBot(username: string, name: string, bot?: boolean): boolean {
  if (bot) return true;
  if (/^project_\d+_bot/i.test(username) || /^group_\d+_bot/i.test(username)) return true;
  return isGitBot(username, '') || isGitBot(name, '');
}

export const gitlabProvider: RepoProvider = {
  name: 'gitlab',

  async fetchSnapshot(options: ProviderFetchOptions): Promise<RepoSnapshot> {
    const {
      repo,
      token,
      maxPages = 5,
      includeBots = false,
      baseUrl = 'https://gitlab.com/api/v4',
      fetchFn,
    } = options;

    const encodedRepo = encodeURIComponent(repo);
    const headers: Record<string, string> = {};
    if (token) headers['PRIVATE-TOKEN'] = token;

    const projectRes = await httpGetJson<GlProjectResponse>(`${baseUrl}/projects/${encodedRepo}`, {
      headers,
      fetchFn,
    });
    if (!projectRes.data) {
      throw new Error(`GitLab project not found: ${repo}`);
    }

    const repoMeta: RepoMeta = {
      provider: 'gitlab',
      fullName: projectRes.data.path_with_namespace,
      description: projectRes.data.description ?? '',
      primaryLanguage: null,
      stars: projectRes.data.star_count,
      url: projectRes.data.web_url,
      latestRelease: null,
    };

    const [mrs, issues, repoContribs] = await Promise.all([
      httpGetPaginated<GlMergeRequest>(
        `${baseUrl}/projects/${encodedRepo}/merge_requests?state=merged&per_page=100`,
        { headers, maxPages, fetchFn },
      ),
      httpGetPaginated<GlIssue>(
        `${baseUrl}/projects/${encodedRepo}/issues?state=closed&per_page=100`,
        { headers, maxPages, fetchFn },
      ),
      httpGetPaginated<GlContributor>(
        `${baseUrl}/projects/${encodedRepo}/repository/contributors?per_page=100`,
        { headers, maxPages, fetchFn },
      ),
    ]);

    const byId = new Map<string, RawContributor>();
    const nameToId = new Map<string, string>();

    const ensureUser = (user: GlMergeRequest['author']): RawContributor | null => {
      const bot = isGitLabBot(user.username, user.name, user.bot);
      if (bot && !includeBots) return null;

      const key = `gitlab:${user.id}`;
      nameToId.set(user.name.toLowerCase(), key);
      nameToId.set(user.username.toLowerCase(), key);

      let entry = byId.get(key);
      if (!entry) {
        entry = {
          id: key,
          login: user.username,
          name: user.name || user.username,
          avatarUrl: user.avatar_url,
          profileUrl: user.web_url,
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

    for (const mr of mrs) {
      if (!mr.author) continue;
      const entry = ensureUser(mr.author);
      if (entry) entry.prsMerged += 1;
    }

    for (const issue of issues) {
      if (!issue.author) continue;
      const entry = ensureUser(issue.author);
      if (entry) entry.issuesClosed += 1;
    }

    for (const c of repoContribs) {
      const bot = isGitBot(c.name, c.email || '');
      if (bot && !includeBots) continue;

      const matchedId = nameToId.get(c.name.toLowerCase());
      if (matchedId && byId.has(matchedId)) {
        const entry = byId.get(matchedId)!;
        entry.commits += c.commits;
        entry.additions += c.additions ?? 0;
        entry.deletions += c.deletions ?? 0;
      } else {
        const hash = createHash('sha256').update((c.email || c.name).toLowerCase()).digest('hex').slice(0, 12);
        const key = `git:${hash}`;
        const existing = byId.get(key);
        if (existing) {
          existing.commits += c.commits;
          existing.additions += c.additions ?? 0;
          existing.deletions += c.deletions ?? 0;
        } else {
          byId.set(key, {
            id: key,
            login: c.name,
            name: c.name,
            avatarUrl: null,
            profileUrl: null,
            commits: c.commits,
            prsMerged: 0,
            issuesClosed: 0,
            additions: c.additions ?? 0,
            deletions: c.deletions ?? 0,
            isBot: bot,
          });
        }
      }
    }

    return {
      repo: repoMeta,
      contributors: Array.from(byId.values()),
    };
  },
};
