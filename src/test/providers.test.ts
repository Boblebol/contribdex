import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isGeneratedPath,
  parseGitNumstat,
  parseGitRemoteUrl,
  resolveGitIdentity,
} from '../providers/git.js';
import { githubProvider } from '../providers/github.js';
import { gitlabProvider } from '../providers/gitlab.js';
import { parseNextLink } from '../providers/http.js';
import { mergeGitAndForgeSnapshots } from '../providers/index.js';

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

describe('Providers — http & GitHub', () => {
  it('parses RFC 5988 Link next header', () => {
    const link = '<https://api.github.com/items?page=2>; rel="next", <https://api.github.com/items?page=5>; rel="last"';
    assert.equal(parseNextLink(link), 'https://api.github.com/items?page=2');
    assert.equal(parseNextLink(null), null);
  });

  it('falls back to /contributors on 422, filters bots, and avoids PR double-counting in /issues', async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.endsWith('/repos/org/app')) {
        return jsonResponse({
          full_name: 'org/app',
          description: 'Demo',
          language: 'TypeScript',
          stargazers_count: 10,
          html_url: 'https://github.com/org/app',
        });
      }
      if (url.endsWith('/releases/latest')) {
        return jsonResponse(null, 404);
      }
      if (url.endsWith('/stats/contributors')) {
        return jsonResponse({ message: 'Too many commits' }, 422);
      }
      if (url.includes('/contributors?per_page=100')) {
        return jsonResponse([
          { id: 1, login: 'alice', avatar_url: 'https://a/1', html_url: 'https://gh/alice', type: 'User', contributions: 15 },
          { id: 2, login: 'dependabot[bot]', avatar_url: 'https://a/2', html_url: 'https://gh/bot', type: 'Bot', contributions: 99 },
        ]);
      }
      if (url.includes('/pulls?state=closed')) {
        return jsonResponse([
          { id: 10, merged_at: '2026-01-01T00:00:00Z', user: { id: 1, login: 'alice', avatar_url: 'https://a/1', html_url: 'https://gh/alice', type: 'User' } },
          { id: 11, merged_at: null, user: { id: 1, login: 'alice', avatar_url: 'https://a/1', html_url: 'https://gh/alice', type: 'User' } },
        ]);
      }
      if (url.includes('/issues?state=closed')) {
        return jsonResponse([
          { id: 10, pull_request: {}, user: { id: 1, login: 'alice', avatar_url: 'https://a/1', html_url: 'https://gh/alice', type: 'User' } },
          { id: 20, user: { id: 1, login: 'alice', avatar_url: 'https://a/1', html_url: 'https://gh/alice', type: 'User' } },
        ]);
      }
      return jsonResponse(null, 404);
    };

    const snap = await githubProvider.fetchSnapshot({ repo: 'org/app', fetchFn: mockFetch });
    assert.equal(snap.contributors.length, 1);
    assert.equal(snap.contributors[0].login, 'alice');
    assert.equal(snap.contributors[0].commits, 15);
    assert.equal(snap.contributors[0].prsMerged, 1);
    assert.equal(snap.contributors[0].issuesClosed, 1);
  });
});

describe('Providers — GitLab', () => {
  it('URL-encodes project path and merges MRs with repository contributors', async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      assert.ok(url.includes('group%2Fsub%2Fapp'), `Expected encoded project in ${url}`);
      if (url.endsWith('/projects/group%2Fsub%2Fapp')) {
        return jsonResponse({
          path_with_namespace: 'group/sub/app',
          description: 'GL repo',
          star_count: 5,
          web_url: 'https://gitlab.com/group/sub/app',
        });
      }
      if (url.includes('/merge_requests')) {
        return jsonResponse([
          { author: { id: 77, username: 'alex', name: 'Alex', avatar_url: 'https://gl/a.png', web_url: 'https://gl/alex' } },
        ]);
      }
      if (url.includes('/issues')) {
        return jsonResponse([]);
      }
      if (url.includes('/repository/contributors')) {
        return jsonResponse([
          { name: 'Alex', email: 'alex@example.com', commits: 12 },
        ]);
      }
      return jsonResponse(null, 404);
    };

    const snap = await gitlabProvider.fetchSnapshot({ repo: 'group/sub/app', fetchFn: mockFetch });
    assert.equal(snap.repo.provider, 'gitlab');
    assert.equal(snap.contributors.length, 1);
    assert.equal(snap.contributors[0].id, 'gitlab:77');
    assert.equal(snap.contributors[0].commits, 12);
    assert.equal(snap.contributors[0].prsMerged, 1);
  });
});

describe('Providers — Git-agnostic & Auto merge', () => {
  it('parses git numstat, filters lockfiles/generated paths and bots, detects primary language', () => {
    const log = [
      '@@@Alice|12345+alice@users.noreply.github.com',
      '40\t10\tsrc/app.ts',
      '50000\t0\tpackage-lock.json',
      '120\t0\tdist/bundle.js',
      '15\t5\tsrc/utils.ts',
      '@@@dependabot[bot]|49699333+dependabot[bot]@users.noreply.github.com',
      '2\t2\tpackage.json',
      '@@@Bob|bob@company.org',
      '20\t4\tscripts/build.py',
    ].join('\n');

    const parsed = parseGitNumstat(log, false);
    assert.equal(parsed.primaryLanguage, 'TypeScript');
    assert.equal(parsed.contributors.length, 2);

    const alice = parsed.contributors.find((c) => c.login === 'alice')!;
    assert.equal(alice.id, 'github:12345');
    assert.equal(alice.commits, 1);
    assert.equal(alice.additions, 55);
    assert.equal(alice.deletions, 15);
    assert.equal(alice.avatarUrl, 'https://avatars.githubusercontent.com/u/12345');

    const bob = parsed.contributors.find((c) => c.name === 'Bob')!;
    assert.ok(bob.id.startsWith('git:'));
    assert.ok(bob.avatarUrl?.startsWith('https://www.gravatar.com/avatar/'));
    assert.equal(bob.additions, 20);
    assert.equal(bob.deletions, 4);
  });

  it('detects arbitrary git remotes (GitHub, GitLab, Gitea, Bitbucket)', () => {
    assert.deepEqual(parseGitRemoteUrl('git@github.com:Boblebol/contribdex.git'), {
      repo: 'Boblebol/contribdex',
      forge: 'github',
      webUrl: 'https://github.com/Boblebol/contribdex',
    });
    assert.deepEqual(parseGitRemoteUrl('https://gitlab.example.com/team/sub/repo.git'), {
      repo: 'team/sub/repo',
      forge: 'gitlab',
      webUrl: 'https://gitlab.example.com/team/sub/repo',
    });
    assert.deepEqual(parseGitRemoteUrl('git@codeberg.org:org/tool.git'), {
      repo: 'org/tool',
      forge: 'git',
      webUrl: 'https://codeberg.org/org/tool',
    });
    assert.equal(isGeneratedPath('pnpm-lock.yaml'), true);
    assert.equal(isGeneratedPath('src/index.ts'), false);
    assert.equal(resolveGitIdentity('Alex', 'alex@example.com').profileUrl, null);
  });

  it('merges git lockfile-filtered stats with forge profiles and PR/issue counts', () => {
    const gitSnap = {
      repo: {
        provider: 'git' as const,
        fullName: 'org/app',
        description: '',
        primaryLanguage: 'TypeScript',
        stars: 0,
        url: 'https://github.com/org/app',
        latestRelease: 'v1.0.0',
      },
      contributors: [
        {
          id: 'github:1',
          login: 'alice',
          name: 'Alice',
          avatarUrl: 'https://avatars.githubusercontent.com/u/1',
          profileUrl: 'https://github.com/alice',
          commits: 20,
          prsMerged: 0,
          issuesClosed: 0,
          additions: 300,
          deletions: 50,
        },
      ],
    };

    const forgeSnap = {
      repo: {
        provider: 'github' as const,
        fullName: 'org/app',
        description: 'Awesome',
        primaryLanguage: 'TypeScript',
        stars: 42,
        url: 'https://github.com/org/app',
        latestRelease: 'v1.0.0',
      },
      contributors: [
        {
          id: 'github:1',
          login: 'alice',
          name: 'Alice',
          avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4',
          profileUrl: 'https://github.com/alice',
          commits: 18,
          prsMerged: 4,
          issuesClosed: 2,
          additions: 50000,
          deletions: 10,
        },
      ],
    };

    const merged = mergeGitAndForgeSnapshots(gitSnap, forgeSnap);
    assert.equal(merged.repo.stars, 42);
    assert.equal(merged.contributors.length, 1);
    assert.equal(merged.contributors[0].commits, 20);
    assert.equal(merged.contributors[0].additions, 300);
    assert.equal(merged.contributors[0].prsMerged, 4);
    assert.equal(merged.contributors[0].issuesClosed, 2);
  });
});
