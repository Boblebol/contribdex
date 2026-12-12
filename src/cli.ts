#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parseArgs } from 'node:util';
import { buildDemoPokedexState } from './demo.js';
import { mergePokedexState } from './engine/lineage.js';
import { resolveProvider } from './providers/index.js';
import { renderHtmlBundle } from './renderer/html.js';
import { renderPrDeltaMarkdown, updateReadmeContent } from './renderer/readme.js';
import { renderReadmeSvg } from './renderer/svg.js';
import { PokedexState, ProviderName } from './types.js';

export function detectGitRemote(cwd: string = process.cwd()): {
  repo: string;
  provider: ProviderName;
} | null {
  try {
    const raw = execFileSync('git', ['remote', 'get-url', 'origin'], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    const match = raw.match(/(github\.com|gitlab\.com)[:/]([^/]+\/[^/.]+?)(?:\.git)?$/i);
    if (!match) return null;
    const provider: ProviderName = match[1].toLowerCase().includes('gitlab') ? 'gitlab' : 'github';
    return { repo: match[2], provider };
  } catch {
    return null;
  }
}

async function loadPreviousState(stateSource?: string): Promise<PokedexState | null> {
  if (!stateSource) return null;
  if (stateSource.startsWith('https://') || stateSource.startsWith('http://')) {
    try {
      const res = await fetch(stateSource);
      if (!res.ok) return null;
      return (await res.json()) as PokedexState;
    } catch {
      return null;
    }
  }
  if (!existsSync(stateSource)) return null;
  return JSON.parse(readFileSync(stateSource, 'utf8')) as PokedexState;
}

export function writeArtifacts(
  state: PokedexState,
  outDir: string,
  options: { updateReadme?: boolean; pagesUrl?: string; readmePath?: string } = {},
): {
  jsonPath: string;
  htmlPath: string;
  darkSvgPath: string;
  lightSvgPath: string;
} {
  mkdirSync(outDir, { recursive: true });
  const jsonPath = join(outDir, 'pokedex.json');
  const htmlPath = join(outDir, 'index.html');
  const darkSvgPath = join(outDir, 'readme-preview-dark.svg');
  const lightSvgPath = join(outDir, 'readme-preview-light.svg');
  const legacySvgPath = join(outDir, 'readme-preview.svg');

  const darkSvg = renderReadmeSvg(state, 'dark');
  const lightSvg = renderReadmeSvg(state, 'light');

  writeFileSync(jsonPath, JSON.stringify(state, null, 2), 'utf8');
  writeFileSync(htmlPath, renderHtmlBundle(state), 'utf8');
  writeFileSync(darkSvgPath, darkSvg, 'utf8');
  writeFileSync(lightSvgPath, lightSvg, 'utf8');
  writeFileSync(legacySvgPath, darkSvg, 'utf8');

  if (options.updateReadme) {
    const readmePath = options.readmePath || 'README.md';
    const existing = existsSync(readmePath)
      ? readFileSync(readmePath, 'utf8')
      : `# ${state.repo.fullName}\n`;
    const relDark = `./${relative(process.cwd(), darkSvgPath).replace(/\\/g, '/')}`;
    const relLight = `./${relative(process.cwd(), lightSvgPath).replace(/\\/g, '/')}`;
    const updated = updateReadmeContent(existing, relDark, options.pagesUrl, relLight);
    writeFileSync(readmePath, updated, 'utf8');
  }

  return { jsonPath, htmlPath, darkSvgPath, lightSvgPath };
}

function runDoctor(): void {
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  const detected = detectGitRemote();
  const hasGhToken = Boolean(process.env.GITHUB_TOKEN);
  const hasGlToken = Boolean(process.env.GITLAB_TOKEN);

  console.log(`ContribDex Doctor`);
  console.log(`- Node.js: ${process.version} (${nodeMajor >= 20 ? 'OK' : 'REQUIRE >= 20'})`);
  console.log(
    `- Git remote: ${detected ? `${detected.provider}:${detected.repo}` : 'non détecté (passer --repo owner/name)'}`,
  );
  console.log(`- GITHUB_TOKEN: ${hasGhToken ? 'présent' : 'absent (rate-limit 60 req/h)'}`);
  console.log(`- GITLAB_TOKEN: ${hasGlToken ? 'présent' : 'absent'}`);
}

export async function runCli(argv: string[] = process.argv.slice(2)): Promise<void> {
  const first = argv[0];
  const subcommands = new Set(['generate', 'render', 'demo', 'doctor', 'pr']);
  const command = first && subcommands.has(first) ? first : 'generate';
  const rest = first && subcommands.has(first) ? argv.slice(1) : argv;

  if (command === 'doctor') {
    runDoctor();
    return;
  }

  if (command === 'demo') {
    const outDir = rest[0] && !rest[0].startsWith('-') ? rest[0] : '.contribdex/demo';
    const demoState = buildDemoPokedexState();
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
        'pages-url': { type: 'string' },
        'update-readme': { type: 'boolean', default: false },
      },
    });
    const inputPath = positionals[0];
    if (!inputPath || !existsSync(inputPath)) {
      throw new Error('Usage: contribdex render <pokedex.json> [--out dist]');
    }
    const state = JSON.parse(readFileSync(inputPath, 'utf8')) as PokedexState;
    const { htmlPath } = writeArtifacts(state, values.out || 'dist', {
      updateReadme: Boolean(values['update-readme']),
      pagesUrl: values['pages-url'],
    });
    console.log(`ContribDex render: ${Object.keys(state.contributors).length} contributors -> ${htmlPath}`);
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
      throw new Error('Usage: contribdex pr --next <pokedex.json> [--prev <old.json>] [--pages-url <url>] [--out <file.md>]');
    }
    const prevState = await loadPreviousState(values.prev);
    const nextState = JSON.parse(readFileSync(values.next, 'utf8')) as PokedexState;
    const md = renderPrDeltaMarkdown(prevState, nextState, values['pages-url']);
    if (values.out) {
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
      out: { type: 'string', default: 'dist' },
      'pages-url': { type: 'string' },
      'update-readme': { type: 'boolean', default: false },
      'pr-out': { type: 'string' },
      'max-pages': { type: 'string', default: '5' },
      'include-bots': { type: 'boolean', default: false },
    },
  });

  const detected = detectGitRemote();
  const repo =
    values.repo ??
    process.env.GITHUB_REPOSITORY ??
    process.env.CI_PROJECT_PATH ??
    detected?.repo;
  if (!repo) {
    throw new Error('Missing --repo <owner/name> (or GITHUB_REPOSITORY / CI_PROJECT_PATH / git origin)');
  }

  const providerName = (values.provider as ProviderName) || detected?.provider || 'github';
  const token =
    values.token ??
    (providerName === 'github' ? process.env.GITHUB_TOKEN : process.env.GITLAB_TOKEN);
  const outDir = values.out || 'dist';
  const maxPages = Math.max(1, Number(values['max-pages'] || '5'));

  const provider = resolveProvider(providerName);
  const [previousState, snapshot] = await Promise.all([
    loadPreviousState(values.state),
    provider.fetchSnapshot({
      repo,
      token,
      maxPages,
      includeBots: Boolean(values['include-bots']),
    }),
  ]);

  const nextState = mergePokedexState({
    previousState,
    repo: snapshot.repo,
    rawContributors: snapshot.contributors,
  });

  const { htmlPath } = writeArtifacts(nextState, outDir, {
    updateReadme: Boolean(values['update-readme']),
    pagesUrl: values['pages-url'],
  });

  if (values['pr-out']) {
    const md = renderPrDeltaMarkdown(previousState, nextState, values['pages-url']);
    writeFileSync(values['pr-out'], md, 'utf8');
  }

  const count = Object.keys(nextState.contributors).length;
  console.log(`ContribDex: ${count} contributors -> ${htmlPath}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runCli().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
