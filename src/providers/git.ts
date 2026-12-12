import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { extname, basename } from 'node:path';
import { RawContributor, RepoMeta } from '../types.js';
import { ProviderFetchOptions, RepoProvider, RepoSnapshot } from './index.js';

const GENERATED_BASENAMES = new Set([
  'package-lock.json',
  'pnpm-lock.yaml',
  'yarn.lock',
  'cargo.lock',
  'composer.lock',
  'poetry.lock',
  'gemfile.lock',
  'go.sum',
  'bun.lockb',
  'bun.lock',
]);

const GENERATED_PATH_SEGMENTS = [
  'node_modules/',
  'dist/',
  'dist-cli/',
  'build/',
  '.contribdex/',
  'vendor/',
  'coverage/',
];

const EXT_TO_LANGUAGE: Record<string, string> = {
  '.ts': 'TypeScript',
  '.tsx': 'TypeScript',
  '.js': 'JavaScript',
  '.jsx': 'JavaScript',
  '.mjs': 'JavaScript',
  '.cjs': 'JavaScript',
  '.py': 'Python',
  '.rs': 'Rust',
  '.go': 'Go',
  '.java': 'Java',
  '.kt': 'Kotlin',
  '.rb': 'Ruby',
  '.php': 'PHP',
  '.cs': 'C#',
  '.cpp': 'C++',
  '.cc': 'C++',
  '.c': 'C',
  '.h': 'C',
  '.swift': 'Swift',
  '.sh': 'Shell',
  '.bash': 'Shell',
  '.zsh': 'Shell',
  '.css': 'CSS',
  '.scss': 'CSS',
  '.html': 'HTML',
  '.vue': 'Vue',
  '.svelte': 'Svelte',
  '.dart': 'Dart',
  '.ex': 'Elixir',
  '.exs': 'Elixir',
};

export function isGeneratedPath(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, '/').toLowerCase();
  const base = basename(normalized);
  if (GENERATED_BASENAMES.has(base)) return true;
  if (base.endsWith('.min.js') || base.endsWith('.min.css') || base.endsWith('.map')) return true;
  for (const seg of GENERATED_PATH_SEGMENTS) {
    if (normalized.startsWith(seg) || normalized.includes(`/${seg}`)) return true;
  }
  return false;
}

export function isGitBot(name: string, email: string): boolean {
  const n = name.toLowerCase();
  const e = email.toLowerCase();
  if (/\[bot\]$/i.test(n) || /\[bot\]/i.test(e)) return true;
  if (
    n === 'github' ||
    n === 'github-actions' ||
    n === 'dependabot' ||
    n === 'renovate' ||
    n === 'gitlab-ci' ||
    e.startsWith('dependabot@') ||
    e.startsWith('renovate@') ||
    e.startsWith('actions@github.com') ||
    e === 'noreply@github.com'
  ) {
    return true;
  }
  return false;
}

export interface GitIdentity {
  id: string;
  login: string;
  name: string;
  avatarUrl: string;
  profileUrl: string | null;
}

export function resolveGitIdentity(name: string, email: string): GitIdentity {
  const cleanName = name.trim() || 'Unknown';
  const cleanEmail = email.trim().toLowerCase();

  // GitHub noreply format: 123456+username@users.noreply.github.com or username@users.noreply.github.com
  const ghMatch = cleanEmail.match(/^(?:(\d+)\+)?([^@]+)@users\.noreply\.github\.com$/);
  if (ghMatch) {
    const ghId = ghMatch[1];
    const login = ghMatch[2];
    return {
      id: ghId ? `github:${ghId}` : `git:${cleanEmail}`,
      login,
      name: cleanName,
      avatarUrl: ghId
        ? `https://avatars.githubusercontent.com/u/${ghId}`
        : `https://github.com/${encodeURIComponent(login)}.png?size=256`,
      profileUrl: `https://github.com/${encodeURIComponent(login)}`,
    };
  }

  const emailKey = cleanEmail || cleanName.toLowerCase();
  const idHash = createHash('sha256').update(emailKey).digest('hex').slice(0, 12);
  const md5 = createHash('md5').update(emailKey).digest('hex');
  const fallbackLogin = cleanEmail.includes('@')
    ? cleanEmail.split('@')[0].replace(/[^a-z0-9._-]/gi, '')
    : cleanName.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-|-$/g, '');

  return {
    id: `git:${idHash}`,
    login: fallbackLogin || idHash,
    name: cleanName,
    avatarUrl: `https://www.gravatar.com/avatar/${md5}?d=identicon&s=256`,
    profileUrl: null,
  };
}

export interface ParsedGitLog {
  contributors: RawContributor[];
  primaryLanguage: string | null;
}

export function parseGitNumstat(logOutput: string, includeBots = false): ParsedGitLog {
  const byId = new Map<string, RawContributor>();
  const langCounts = new Map<string, number>();

  let currentEntry: RawContributor | null = null;
  let skipCurrent = false;

  for (const rawLine of logOutput.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('@@@')) {
      const payload = line.slice(3);
      const sep = payload.lastIndexOf('|');
      const name = sep >= 0 ? payload.slice(0, sep) : payload;
      const email = sep >= 0 ? payload.slice(sep + 1) : '';
      const bot = isGitBot(name, email);

      if (bot && !includeBots) {
        currentEntry = null;
        skipCurrent = true;
        continue;
      }

      skipCurrent = false;
      const identity = resolveGitIdentity(name, email);
      let entry = byId.get(identity.id);
      if (!entry) {
        entry = {
          id: identity.id,
          login: identity.login,
          name: identity.name,
          avatarUrl: identity.avatarUrl,
          profileUrl: identity.profileUrl,
          commits: 0,
          prsMerged: 0,
          issuesClosed: 0,
          additions: 0,
          deletions: 0,
          isBot: bot,
        };
        byId.set(identity.id, entry);
      }
      entry.commits += 1;
      currentEntry = entry;
      continue;
    }

    if (skipCurrent || !currentEntry) continue;

    // numstat line: "<added>\t<deleted>\t<path>"
    const parts = rawLine.split('\t');
    if (parts.length < 3) continue;
    const addStr = parts[0].trim();
    const delStr = parts[1].trim();
    const rawPath = parts.slice(2).join('\t').trim();
    // Normalize git rename syntax: "src/{old.ts => new.ts}" or "old.ts => new.ts"
    const filePath = rawPath.includes('=>')
      ? rawPath.replace(/\{[^{}]*?=>\s*([^{}]*?)\}/g, '$1').replace(/^.*=>\s*/, '').replace(/\/+/g, '/')
      : rawPath;

    if (isGeneratedPath(filePath)) continue;

    const ext = extname(filePath).toLowerCase();
    const lang = EXT_TO_LANGUAGE[ext];
    if (lang) {
      langCounts.set(lang, (langCounts.get(lang) ?? 0) + 1);
    }

    if (addStr !== '-' && delStr !== '-') {
      const adds = Number.parseInt(addStr, 10);
      const dels = Number.parseInt(delStr, 10);
      if (Number.isFinite(adds) && adds > 0) currentEntry.additions += adds;
      if (Number.isFinite(dels) && dels > 0) currentEntry.deletions += dels;
    }
  }

  let primaryLanguage: string | null = null;
  let maxLangCount = 0;
  for (const [lang, count] of langCounts.entries()) {
    if (count > maxLangCount) {
      maxLangCount = count;
      primaryLanguage = lang;
    }
  }

  return {
    contributors: Array.from(byId.values()),
    primaryLanguage,
  };
}

export interface DetectedRemote {
  repo: string;
  forge: 'github' | 'gitlab' | 'git';
  webUrl: string;
}

export function parseGitRemoteUrl(rawUrl: string): DetectedRemote | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // SSH: git@host:owner/repo(.git) or ssh://git@host/owner/repo(.git)
  // HTTPS: https://host/owner/repo(.git)
  const sshMatch = trimmed.match(/^(?:ssh:\/\/)?[^@]+@([^:/]+)[:/](.+?)(?:\.git)?$/i);
  const httpMatch = trimmed.match(/^https?:\/\/(?:[^@]+@)?([^/]+)\/(.+?)(?:\.git)?$/i);
  const match = httpMatch || sshMatch;
  if (!match) return null;

  const host = match[1].toLowerCase();
  const repo = match[2].replace(/^\/+|\/+$/g, '');
  if (!repo) return null;

  const forge: 'github' | 'gitlab' | 'git' = host.includes('github')
    ? 'github'
    : host.includes('gitlab')
      ? 'gitlab'
      : 'git';

  return {
    repo,
    forge,
    webUrl: `https://${host}/${repo}`,
  };
}

function runGit(args: string[], cwd: string): string {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 50 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'ignore'],
  });
}

export function detectLocalGitRemote(cwd: string = process.cwd()): DetectedRemote | null {
  try {
    const raw = runGit(['remote', 'get-url', 'origin'], cwd).trim();
    return parseGitRemoteUrl(raw);
  } catch {
    return null;
  }
}

export const gitProvider: RepoProvider = {
  name: 'git',

  async fetchSnapshot(options: ProviderFetchOptions): Promise<RepoSnapshot> {
    const cwd = options.cwd ?? process.cwd();
    const includeBots = Boolean(options.includeBots);

    const logOutput = runGit(
      ['log', '--use-mailmap', '--numstat', '--format=@@@%aN|%aE'],
      cwd,
    );

    const { contributors, primaryLanguage } = parseGitNumstat(logOutput, includeBots);
    const detected = detectLocalGitRemote(cwd);

    let latestRelease: string | null = null;
    try {
      const tag = runGit(['describe', '--tags', '--abbrev=0'], cwd).trim();
      if (tag) latestRelease = tag;
    } catch {
      latestRelease = null;
    }

    const fullName = options.repo || detected?.repo || basename(cwd);
    const repoMeta: RepoMeta = {
      provider: 'git',
      fullName,
      description: '',
      primaryLanguage,
      stars: 0,
      url: detected?.webUrl ?? '',
      latestRelease,
    };

    return {
      repo: repoMeta,
      contributors,
    };
  },
};
