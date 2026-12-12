import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { escapeJsonForHtml, renderHtmlBundle } from '../renderer/html.js';
import { renderReadmeSvg } from '../renderer/svg.js';
import { renderPrDeltaMarkdown, updateReadmeContent } from '../renderer/readme.js';
import { mergePokedexState } from '../engine/lineage.js';
import { buildDemoPokedexState } from '../demo.js';
import { RepoMeta } from '../types.js';

const MOCK_REPO: RepoMeta = {
  provider: 'github',
  fullName: 'Boblebol/contribdex',
  description: 'Demo',
  primaryLanguage: 'TypeScript',
  stars: 1,
  url: 'https://github.com/Boblebol/contribdex',
  latestRelease: 'v1.0.0',
};

describe('Renderer — HTML, SVG, README & PR Delta', () => {
  it('escapes dangerous HTML characters in embedded JSON', () => {
    const escaped = escapeJsonForHtml({ bio: '</script><script>alert(1)</script>' });
    assert.ok(!escaped.includes('</script>'));
    assert.ok(escaped.includes('\\u003c/script\\u003e'));
  });

  it('renders single-file HTML bundle with inline CSS, JS, themes and deep-link runtime', () => {
    const state = buildDemoPokedexState();
    const html = renderHtmlBundle(state);
    assert.ok(html.includes('ContribDex'));
    assert.ok(html.includes('pkmn-card'));
    assert.ok(html.includes('data-theme="dark"'));
    assert.ok(html.includes('export-svg-btn'));
    assert.ok(html.includes('Boblebol/contribdex-demo'));
  });

  it('renders Camo-safe dual-theme SVGs without external URLs', () => {
    const emptyState = mergePokedexState({ previousState: null, repo: MOCK_REPO, rawContributors: [] });
    const darkSvg = renderReadmeSvg(emptyState, 'dark');
    const lightSvg = renderReadmeSvg(emptyState, 'light');
    assert.ok(darkSvg.includes('#0b0e17'));
    assert.ok(lightSvg.includes('#f8fafc'));
    assert.ok(!darkSvg.includes('<image'));
    assert.ok(!lightSvg.includes('<image'));
  });

  it('updates README idempotently (classic & dual-theme picture) and throws on orphan markers', () => {
    const classic = updateReadmeContent('# My Repo\n', './dist/readme-preview.svg', 'https://example.github.io/repo');
    assert.ok(classic.includes('[![ContribDex](./dist/readme-preview.svg)](https://example.github.io/repo)'));
    assert.equal(classic, updateReadmeContent(classic, './dist/readme-preview.svg', 'https://example.github.io/repo'));

    const dual = updateReadmeContent(
      '# My Repo\n',
      './dist/readme-preview-dark.svg',
      'https://example.github.io/repo',
      './dist/readme-preview-light.svg',
    );
    assert.ok(dual.includes('<picture>'));
    assert.ok(dual.includes('prefers-color-scheme: dark'));
    assert.ok(dual.includes('readme-preview-light.svg'));
    assert.equal(
      dual,
      updateReadmeContent(dual, './dist/readme-preview-dark.svg', 'https://example.github.io/repo', './dist/readme-preview-light.svg'),
    );

    assert.throws(() => updateReadmeContent('# Broken\n<!-- CONTRIBDEX:START -->\n', './dist/readme-preview.svg'));
  });

  it('generates PR delta Markdown for new cards and evolutions', () => {
    const prev = mergePokedexState({
      previousState: null,
      repo: MOCK_REPO,
      rawContributors: [
        { id: 'github:1', login: 'alex', name: 'Alex', avatarUrl: null, profileUrl: null, commits: 2, prsMerged: 0, issuesClosed: 0, additions: 10, deletions: 0 },
      ],
    });
    const next = mergePokedexState({
      previousState: prev,
      repo: MOCK_REPO,
      rawContributors: [
        { id: 'github:1', login: 'alex', name: 'Alex', avatarUrl: null, profileUrl: null, commits: 40, prsMerged: 10, issuesClosed: 5, additions: 3000, deletions: 500 },
        { id: 'github:2', login: 'sara', name: 'Sara', avatarUrl: null, profileUrl: null, commits: 3, prsMerged: 1, issuesClosed: 0, additions: 50, deletions: 10 },
      ],
    });

    const md = renderPrDeltaMarkdown(prev, next, 'https://example.github.io/repo/');
    assert.ok(md.includes('EVOLVED'));
    assert.ok(md.includes('NEW'));
    assert.ok(md.includes('#card=alex'));
    assert.ok(md.includes('#card=sara'));
  });
});
