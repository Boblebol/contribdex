#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { buildDemoState } from './demo.js';
import { loadContribDexConfig } from './config.js';
import { mergeBinderState } from './engine/lineage.js';
import { detectLocalGitRemote } from './providers/git.js';
import { resolveProvider } from './providers/index.js';
import { renderHtmlBundle } from './renderer/html.js';
import {
  ReadmeMode,
  renderPrDeltaMarkdown,
  updateReadmeBadgesContent,
  updateReadmeChibiContent,
  updateReadmeContent,
} from './renderer/readme.js';
import {
  renderCardBadgeSvg,
  renderChibiCardSvg,
  renderReadmeSvg,
  renderRepoBadgeSvg,
  sanitizeBadgeFilename,
} from './renderer/svg.js';
import { BinderState, ProviderName } from './types.js';

export function detectGitRemote(cwd: string = process.cwd()): {
  repo: string;
  provider: ProviderName;
} | null {
  const detected = detectLocalGitRemote(cwd);
  if (!detected) return null;
  return { repo: detected.repo, provider: detected.forge };
}

async function loadPreviousState(stateSource?: string): Promise<BinderState | null> {
  if (!stateSource) return null;
  if (stateSource.startsWith('https://') || stateSource.startsWith('http://')) {
    try {
      const res = await fetch(stateSource);
      if (!res.ok) return null;
      return (await res.json()) as BinderState;
    } catch {
      return null;
    }
  }
  if (!existsSync(stateSource)) return null;
  return JSON.parse(readFileSync(stateSource, 'utf8')) as BinderState;
}

export function writeArtifacts(
  state: BinderState,
  outDir: string,
  options: {
    updateReadme?: boolean;
    readmeMode?: ReadmeMode;
    pagesUrl?: string;
    readmePath?: string;
    noBinder?: boolean;
  } = {},
): {
  jsonPath: string;
  htmlPath: string;
  darkSvgPath: string;
  lightSvgPath: string;
  badgeDarkPath: string;
  badgeLightPath: string;
  badgesDir: string;
  chibiDir: string;
} {
  mkdirSync(outDir, { recursive: true });
  const badgesDir = join(outDir, 'badges');
  const chibiDir = join(outDir, 'chibi');
  const jsonPath = join(outDir, 'contribdex.json');
  const htmlPath = join(outDir, 'index.html');
  const darkSvgPath = join(outDir, 'readme-preview-dark.svg');
  const lightSvgPath = join(outDir, 'readme-preview-light.svg');
  const badgeDarkPath = join(outDir, 'badge-dark.svg');
  const badgeLightPath = join(outDir, 'badge-light.svg');

  const noBinder = Boolean(options.noBinder);
  const mode: ReadmeMode = options.readmeMode ?? 'preview';

  writeFileSync(jsonPath, JSON.stringify(state, null, 2), 'utf8');

  if (!noBinder) {
    rmSync(badgesDir, { recursive: true, force: true });
    mkdirSync(badgesDir, { recursive: true });
    rmSync(chibiDir, { recursive: true, force: true });
    mkdirSync(chibiDir, { recursive: true });

    writeFileSync(htmlPath, renderHtmlBundle(state), 'utf8');
    writeFileSync(darkSvgPath, renderReadmeSvg(state, 'dark'), 'utf8');
    writeFileSync(lightSvgPath, renderReadmeSvg(state, 'light'), 'utf8');
    writeFileSync(badgeDarkPath, renderRepoBadgeSvg(state, 'dark'), 'utf8');
    writeFileSync(badgeLightPath, renderRepoBadgeSvg(state, 'light'), 'utf8');

    for (const entry of Object.values(state.contributors)) {
      const fileName = `${sanitizeBadgeFilename(entry.login)}.svg`;
      writeFileSync(join(badgesDir, fileName), renderCardBadgeSvg(entry, 'dark'), 'utf8');
      writeFileSync(join(chibiDir, fileName), renderChibiCardSvg(entry, 'dark'), 'utf8');
    }
  } else if (mode === 'chibi') {
    rmSync(chibiDir, { recursive: true, force: true });
    mkdirSync(chibiDir, { recursive: true });
    for (const entry of Object.values(state.contributors)) {
      const fileName = `${sanitizeBadgeFilename(entry.login)}.svg`;
      writeFileSync(join(chibiDir, fileName), renderChibiCardSvg(entry, 'dark'), 'utf8');
    }
  } else if (mode === 'badges') {
    rmSync(badgesDir, { recursive: true, force: true });
    mkdirSync(badgesDir, { recursive: true });
    for (const entry of Object.values(state.contributors)) {
      const fileName = `${sanitizeBadgeFilename(entry.login)}.svg`;
      writeFileSync(join(badgesDir, fileName), renderCardBadgeSvg(entry, 'dark'), 'utf8');
    }
  } else {
    writeFileSync(darkSvgPath, renderReadmeSvg(state, 'dark'), 'utf8');
    writeFileSync(lightSvgPath, renderReadmeSvg(state, 'light'), 'utf8');
  }

  if (options.updateReadme) {
    const readmePath = options.readmePath || 'README.md';
    const existing = existsSync(readmePath)
      ? readFileSync(readmePath, 'utf8')
      : `# ${state.repo.fullName}\n`;
    let updated: string;
    if (options.readmeMode === 'badges') {
      const relBadgesDir = `./${relative(process.cwd(), badgesDir).replace(/\\/g, '/')}`;
      updated = updateReadmeBadgesContent(existing, state, relBadgesDir, options.pagesUrl);
    } else if (options.readmeMode === 'chibi') {
      const relChibiDir = `./${relative(process.cwd(), chibiDir).replace(/\\/g, '/')}`;
      updated = updateReadmeChibiContent(existing, state, relChibiDir, options.pagesUrl);
    } else {
      const relDark = `./${relative(process.cwd(), darkSvgPath).replace(/\\/g, '/')}`;
      const relLight = `./${relative(process.cwd(), lightSvgPath).replace(/\\/g, '/')}`;
      updated = updateReadmeContent(existing, relDark, options.pagesUrl, relLight);
    }
    writeFileSync(readmePath, updated, 'utf8');
  }

  return { jsonPath, htmlPath, darkSvgPath, lightSvgPath, badgeDarkPath, badgeLightPath, badgesDir, chibiDir };
}

function parseReadmeMode(raw?: string): ReadmeMode {
  if (raw === 'badges' || raw === 'chibi' || raw === 'preview') return raw;
  return 'preview';
}

function runInit(args: string[]): void {
  const { values } = parseArgs({
    args,
    options: {
      dir: { type: 'string', default: '.' },
      mode: { type: 'string', default: 'chibi' },
      'deploy-pages': { type: 'boolean', default: false },
      'no-binder': { type: 'boolean', default: false },
      force: { type: 'boolean', default: false },
    },
  });

  const rootDir = values.dir || '.';
  const mode = parseReadmeMode(values.mode);
  const noBinder = Boolean(values['no-binder']);
  const deployPages = !noBinder && Boolean(values['deploy-pages']);
  const detected = detectGitRemote(rootDir);
  const repoName = detected?.repo.split('/')[1] || basename(realpathSync(rootDir));

  const configPath = join(rootDir, '.contribdex', 'config.yml');
  const workflowPath = join(rootDir, '.github', 'workflows', 'contribdex.yml');
  const created: string[] = [];

  if (values.force || !existsSync(configPath)) {
    mkdirSync(dirname(configPath), { recursive: true });
    writeFileSync(
      configPath,
      [
        '# ContribDex configuration — https://github.com/Boblebol/contribdex/blob/main/docs/USAGE.md',
        'theme:',
        '  preset: apple     # apple | collector | midnight | emerald | sunset | mono',
        '  mode: auto        # auto | light | dark',
        '',
        'project:',
        `  name: ${repoName}`,
        '  tagline: Collectible contributor cards powered by ContribDex.',
        '',
        'defaultType: colorless',
        'languageTypes:',
        '  typescript: lightning',
        '  javascript: lightning',
        '  python: water',
        '  rust: fire',
        '  go: metal',
        '',
      ].join('\n'),
      'utf8',
    );
    created.push(configPath);
  }

  if (values.force || !existsSync(workflowPath)) {
    mkdirSync(dirname(workflowPath), { recursive: true });
    writeFileSync(
      workflowPath,
      [
        'name: ContribDex',
        '',
        'on:',
        '  push:',
        '    branches: [main, master]',
        '  pull_request:',
        '  workflow_dispatch:',
        '',
        'permissions:',
        '  contents: write',
        '  issues: read',
        '  pull-requests: write',
        ...(deployPages ? ['  pages: write', '  id-token: write'] : []),
        '',
        'jobs:',
        '  contribdex:',
        '    uses: Boblebol/contribdex/.github/workflows/reusable.yml@v1',
        '    with:',
        `      readme-mode: ${mode}`,
        `      deploy-pages: ${deployPages ? 'true' : 'false'}`,
        ...(noBinder ? ['      no-binder: true'] : []),
        '',
      ].join('\n'),
      'utf8',
    );
    created.push(workflowPath);
  }

  console.log(
    created.length > 0
      ? `ContribDex init created:\n${created.map((f) => `  - ${f}`).join('\n')}`
      : 'ContribDex init: config and workflow already exist (pass --force to overwrite).',
  );
  console.log('Add these markers to README.md:\n  <!-- CONTRIBDEX:START -->\n  <!-- CONTRIBDEX:END -->');
}

function runDoctor(): void {
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  const detected = detectGitRemote();
  const hasGhToken = Boolean(process.env.GITHUB_TOKEN);
  const hasGlToken = Boolean(process.env.GITLAB_TOKEN);

  console.log(`ContribDex Doctor`);
  console.log(`- Node.js: ${process.version} (${nodeMajor >= 20 ? 'OK' : 'REQUIRE >= 20'})`);
  console.log(
    `- Git remote: ${detected ? `${detected.provider}:${detected.repo}` : 'not detected (pass --repo owner/name)'}`,
  );
  console.log(`- GITHUB_TOKEN: ${hasGhToken ? 'set' : 'not set (rate limit: 60 req/h)'}`);
  console.log(`- GITLAB_TOKEN: ${hasGlToken ? 'set' : 'not set'}`);
}

export function getPackageVersion(): string {
  try {
    const pkgPath = join(dirname(fileURLToPath(import.meta.url)), '..', 'package.json');
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as { version?: string };
    return pkg.version || '0.0.0';
  } catch {
    return '0.0.0';
  }
}

export function renderHelpText(): string {
  const version = getPackageVersion();
  return [
    `ContribDex v${version} — Interactive 3D holographic contributor cards & README widgets`,
    '',
    'Usage:',
    '  contribdex <command> [options]',
    '',
    'Commands:',
    '  init      Scaffold .contribdex/config.yml and GitHub Actions workflow',
    '  generate  Fetch contributors and build cards, SVGs, and binder (default)',
    '  render    Re-render artifacts from an existing contribdex.json',
    '  demo      Generate an offline 5-rarity interactive demo binder',
    '  pr        Generate a PR delta Markdown summary between two states',
    '  doctor    Check Node.js version, git remote, and API tokens',
    '',
    'Common options:',
    '  -h, --help                 Show this help message',
    '  -v, --version              Show CLI version',
    '',
    'init options:',
    '  --dir <path>               Target directory (default: .)',
    '  --mode <mode>              README mode: chibi | badges | preview (default: chibi)',
    '  --deploy-pages             Enable GitHub Pages binder deployment',
    '  --no-binder                Minimal README-only mode (no HTML binder, no Pages)',
    '  --force                    Overwrite existing config/workflow files',
    '',
    'generate options:',
    '  --repo <owner/name>        Repository slug (auto-detected from git remote)',
    '  --provider <name>          auto | git | github | gitlab (default: auto)',
    '  --token <token>            Forge API token (or GITHUB_TOKEN / GITLAB_TOKEN)',
    '  --state <path|url>         Previous contribdex.json for lineage tracking',
    '  --config <path>            Path to .contribdex/config.yml or .json',
    '  --out <dir>                Output directory (default: dist)',
    '  --pages-url <url>          Public binder URL for clickable README cards',
    '  --update-readme            Inject cards into README.md markers',
    '  --readme-mode <mode>       chibi | badges | preview (default: preview)',
    '  --no-binder                Skip HTML binder and unused SVG formats',
    '  --pr-out <file.md>         Write PR delta Markdown summary',
    '  --recalculate              Ignore previous state and recompute all tiers',
    '  --include-bots             Include bot accounts',
    '',
    'Examples:',
    '  npx github:Boblebol/contribdex init --mode chibi --deploy-pages',
    '  npx github:Boblebol/contribdex init --mode chibi --no-binder',
    '  npx github:Boblebol/contribdex demo',
    '',
  ].join('\n');
}

export async function runCli(argv: string[] = process.argv.slice(2)): Promise<void> {
  if (argv.includes('--help') || argv.includes('-h') || argv[0] === 'help') {
    console.log(renderHelpText());
    return;
  }

  if (argv[0] === '--version' || argv[0] === '-v') {
    console.log(`contribdex v${getPackageVersion()}`);
    return;
  }

  const first = argv[0];
  const subcommands = new Set(['generate', 'render', 'demo', 'doctor', 'pr', 'init']);
  const command = first && subcommands.has(first) ? first : 'generate';
  const rest = first && subcommands.has(first) ? argv.slice(1) : argv;

  if (command === 'init') {
    runInit(rest);
    return;
  }

  if (command === 'doctor') {
    runDoctor();
    return;
  }

  if (command === 'demo') {
    const outDir = rest[0] && !rest[0].startsWith('-') ? rest[0] : '.contribdex/demo';
    const demoState = buildDemoState();
    const { htmlPath } = writeArtifacts(demoState, outDir);
    const count = Object.keys(demoState.contributors).length;
    console.log(`ContribDex demo: ${count} contributors -> ${htmlPath}`);
    return;
  }

  if (command === 'render') {
    const { values, positionals } = parseArgs({
      args: rest,
      allowPositionals: true,
      options: {
        out: { type: 'string', default: 'dist' },
        config: { type: 'string' },
        'pages-url': { type: 'string' },
        'update-readme': { type: 'boolean', default: false },
        'readme-mode': { type: 'string', default: 'preview' },
        'no-binder': { type: 'boolean', default: false },
      },
    });
    const inputPath = positionals[0];
    if (!inputPath || !existsSync(inputPath)) {
      throw new Error('Usage: contribdex render <contribdex.json> [--out dist] [--config .contribdex/config.yml]');
    }
    const state = JSON.parse(readFileSync(inputPath, 'utf8')) as BinderState;
    const renderConfig = loadContribDexConfig(values.config);
    if (renderConfig?.theme || renderConfig?.project) {
      state.site = {
        ...(state.site ?? {}),
        ...(renderConfig.theme ? { theme: renderConfig.theme } : {}),
        ...(renderConfig.project ? { project: renderConfig.project } : {}),
      };
    }
    const renderOut = values.out || 'dist';
    const noBinder = Boolean(values['no-binder']);
    const { htmlPath } = writeArtifacts(state, renderOut, {
      updateReadme: Boolean(values['update-readme']),
      readmeMode: parseReadmeMode(values['readme-mode']),
      pagesUrl: values['pages-url'],
      noBinder,
    });
    console.log(`ContribDex render: ${Object.keys(state.contributors).length} contributors -> ${noBinder ? renderOut : htmlPath}`);
    return;
  }

  if (command === 'pr') {
    const { values } = parseArgs({
      args: rest,
      options: {
        prev: { type: 'string' },
        next: { type: 'string' },
        'pages-url': { type: 'string' },
        out: { type: 'string' },
      },
    });
    if (!values.next || !existsSync(values.next)) {
      throw new Error('Usage: contribdex pr --next <contribdex.json> [--prev <old.json>] [--pages-url <url>] [--out <file.md>]');
    }
    const prevState = await loadPreviousState(values.prev);
    const nextState = JSON.parse(readFileSync(values.next, 'utf8')) as BinderState;
    const md = renderPrDeltaMarkdown(prevState, nextState, values['pages-url']);
    if (values.out) {
      mkdirSync(dirname(values.out), { recursive: true });
      writeFileSync(values.out, md, 'utf8');
      console.log(`ContribDex PR delta -> ${values.out}`);
    } else {
      process.stdout.write(md);
    }
    return;
  }

  // Default: generate
  const { values } = parseArgs({
    args: rest,
    options: {
      repo: { type: 'string' },
      provider: { type: 'string' },
      token: { type: 'string' },
      state: { type: 'string' },
      config: { type: 'string' },
      out: { type: 'string', default: 'dist' },
      'pages-url': { type: 'string' },
      'update-readme': { type: 'boolean', default: false },
      'readme-mode': { type: 'string', default: 'preview' },
      'no-binder': { type: 'boolean', default: false },
      'pr-out': { type: 'string' },
      'max-pages': { type: 'string', default: '5' },
      'include-bots': { type: 'boolean', default: false },
      recalculate: { type: 'boolean', default: false },
    },
  });

  const detected = detectGitRemote();
  const providerName = (values.provider as ProviderName) || 'auto';
  const repo =
    values.repo ??
    process.env.GITHUB_REPOSITORY ??
    process.env.CI_PROJECT_PATH ??
    process.env.BITBUCKET_REPO_FULL_NAME ??
    process.env.GITEA_REPO_NAME ??
    detected?.repo ??
    (providerName === 'git' || providerName === 'auto' ? basename(process.cwd()) : undefined);
  if (!repo) {
    throw new Error('Missing --repo <owner/name> (or GITHUB_REPOSITORY / CI_PROJECT_PATH / git origin)');
  }

  const token =
    values.token ??
    (providerName === 'gitlab' || detected?.provider === 'gitlab'
      ? process.env.GITLAB_TOKEN
      : process.env.GITHUB_TOKEN);
  const outDir = values.out || 'dist';
  const maxPages = Math.max(1, Number(values['max-pages'] || '5'));

  const provider = resolveProvider(providerName);
  const [loadedPreviousState, snapshot] = await Promise.all([
    loadPreviousState(values.state),
    provider.fetchSnapshot({
      repo,
      token,
      maxPages,
      includeBots: Boolean(values['include-bots']),
    }),
  ]);
  const previousState = values.recalculate ? null : loadedPreviousState;

  const config = loadContribDexConfig(values.config);
  const nextState = mergeBinderState({
    previousState,
    repo: snapshot.repo,
    rawContributors: snapshot.contributors,
    config,
  });

  const noBinder = Boolean(values['no-binder']);
  const { htmlPath } = writeArtifacts(nextState, outDir, {
    updateReadme: Boolean(values['update-readme']),
    readmeMode: parseReadmeMode(values['readme-mode']),
    pagesUrl: values['pages-url'],
    noBinder,
  });

  if (values['pr-out']) {
    const md = renderPrDeltaMarkdown(loadedPreviousState, nextState, values['pages-url']);
    mkdirSync(dirname(values['pr-out']), { recursive: true });
    writeFileSync(values['pr-out'], md, 'utf8');
  }

  const count = Object.keys(nextState.contributors).length;
  console.log(`ContribDex: ${count} contributors -> ${noBinder ? outDir : htmlPath}`);
}

function isDirectCliExecution(): boolean {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return fileURLToPath(import.meta.url) === process.argv[1];
  }
}

if (isDirectCliExecution()) {
  runCli().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
