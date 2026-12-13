import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DEFAULT_THRESHOLDS } from '../engine/score.js';
import { ELEMENT_STYLE, RARITY_STYLE } from '../renderer/palette.js';
import { renderChibiCardSvg, sanitizeBadgeFilename } from '../renderer/svg.js';
import { updateReadmeChibiContent } from '../renderer/readme.js';
import { parseSimpleYaml } from '../yaml.js';
import { normalizeConfig } from '../config.js';
import { buildDemoState } from '../demo.js';
import { BinderState, ContributorEntry, ElementType, Rarity } from '../types.js';

const ROOT = process.cwd();

function relativeLuminance(hex: string): number {
  const parts = hex.replace('#', '').match(/.{2}/g);
  if (!parts || parts.length !== 3) {
    assert.fail(`Invalid hex color: ${hex}`);
  }
  const [r, g, b] = parts.map((p) => {
    const c = parseInt(p, 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.7222 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const la = relativeLuminance(hexA);
  const lb = relativeLuminance(hexB);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

describe('README Contract & Chibi Card Badges Full Verification', () => {
  it('matches all documented themes, rarity tiers, and element types between README and code', () => {
    const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
    const tokensCss = readFileSync(join(ROOT, 'src', 'template', 'css', 'tokens.css'), 'utf8');
    const indexHtml = readFileSync(join(ROOT, 'src', 'template', 'index.html'), 'utf8');

    // 1. All 6 theme presets documented in README exist in CSS
    for (const preset of ['apple', 'collector', 'midnight', 'emerald', 'sunset', 'mono']) {
      assert.ok(readme.includes(`\`${preset}\``), `README missing theme preset: ${preset}`);
      assert.ok(
        readme.includes(`?preset=${preset}`),
        `README missing live preview link for preset: ${preset}`,
      );
      if (preset !== 'apple') {
        assert.ok(
          tokensCss.includes(`html[data-preset="${preset}"]`),
          `tokens.css missing preset block: ${preset}`,
        );
      }
    }

    // 2. All 5 rarity tiers & thresholds match engine and help modal
    const expectedTableRows: Array<[string, number]> = [
      ['**Common**', DEFAULT_THRESHOLDS.common],
      ['**Holo**', DEFAULT_THRESHOLDS.holo],
      ['**Prism**', DEFAULT_THRESHOLDS.prism],
      ['**Apex**', DEFAULT_THRESHOLDS.apex],
      ['**Gold Secret**', DEFAULT_THRESHOLDS.gold],
    ];
    for (const [label, minScore] of expectedTableRows) {
      assert.ok(readme.includes(label), `README missing rarity label: ${label}`);
      assert.ok(readme.includes(`\`${minScore}\``), `README missing min score ${minScore} for ${label}`);
      assert.ok(
        indexHtml.includes(`${minScore}+ pts`) || indexHtml.includes(`${minScore}–`),
        `index.html help modal missing threshold ${minScore}`,
      );
    }

    // 3. All 10 element types documented in README match ELEMENT_STYLE
    for (const el of Object.keys(ELEMENT_STYLE)) {
      assert.ok(readme.includes(`\`${el}\``), `README missing element type: ${el}`);
    }
  });

  it('parses the exact .contribdex/config.yml example from README.md cleanly', () => {
    const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
    const yamlMatch = readme.match(/### `\.contribdex\/config\.yml`\s+```yaml\n([\s\S]*?)```/);
    assert.ok(yamlMatch && yamlMatch[1], 'README.md must include a ```yaml block for .contribdex/config.yml');

    const parsed = parseSimpleYaml(yamlMatch[1]);
    const normalized = normalizeConfig(parsed);

    assert.equal(normalized.project?.name, 'My Awesome Project');
    assert.equal(normalized.theme?.preset, 'apple');
    assert.equal(normalized.theme?.mode, 'auto');
    assert.equal(normalized.theme?.accent, '#0a84ff');
    assert.equal(normalized.types?.alexandre, 'lightning');
    assert.equal(normalized.types?.['sara-dev'], 'darkness');
    assert.equal(normalized.types?.['nina-ui'], 'psychic');
    assert.ok(normalized.descriptions?.alexandre?.includes('Thank you'));
    assert.deepEqual(normalized.thresholds, DEFAULT_THRESHOLDS);
  });

  it('verifies all README relative links, governance files, and Camo-safe gallery SVGs', () => {
    const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
    const relPattern = /(?:href|src)="\.\/([^"#?]+)|\]\(\.\/([^)#?]+)/g;
    const checked = new Set<string>();
    let match: RegExpExecArray | null;
    while ((match = relPattern.exec(readme)) !== null) {
      const target = match[1] || match[2];
      if (!target || checked.has(target)) continue;
      checked.add(target);
      const abs = resolve(ROOT, target);
      assert.ok(existsSync(abs), `Broken relative link in README.md: ./${target}`);
      assert.ok(statSync(abs).size > 0, `Empty asset linked in README.md: ./${target}`);
    }
    assert.ok(checked.size >= 10, `Expected >= 10 relative links in README.md, got ${checked.size}`);

    // Gallery 5 rarities SVGs must be valid and Camo-safe
    for (const slug of ['leo-first', 'marcus-ops', 'nina-ui', 'sara-dev', 'alexandre']) {
      const svg = readFileSync(join(ROOT, 'docs', 'assets', 'gallery', `${slug}.svg`), 'utf8');
      assert.ok(svg.startsWith('<svg '), `Gallery SVG invalid header: ${slug}.svg`);
      assert.ok(svg.trim().endsWith('</svg>'), `Gallery SVG invalid footer: ${slug}.svg`);
      assert.equal(svg.includes('<script'), false, `Gallery SVG contains script: ${slug}.svg`);
      assert.equal(svg.includes('<image'), false, `Gallery SVG contains external image: ${slug}.svg`);
    }
  });

  it('keeps README live Contributors chibi block synced with .contribdex/contribdex.json and chibi SVGs', () => {
    const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
    const state = JSON.parse(readFileSync(join(ROOT, '.contribdex', 'contribdex.json'), 'utf8')) as BinderState;

    // Updating README with current binder state must be a no-op (proves real Contributors block is in sync)
    const updated = updateReadmeChibiContent(
      readme,
      state,
      './.contribdex/chibi',
      'https://boblebol.github.io/contribdex/',
    );
    assert.equal(updated, readme, 'README.md Contributors chibi block is out of sync with .contribdex/contribdex.json');

    // Every contributor in contribdex.json must have a matching Camo-safe chibi SVG on disk
    for (const c of Object.values(state.contributors)) {
      const slug = sanitizeBadgeFilename(c.login);
      const chibiPath = join(ROOT, '.contribdex', 'chibi', `${slug}.svg`);
      assert.ok(existsSync(chibiPath), `Missing chibi SVG for ${c.login}: ${chibiPath}`);
      const svg = readFileSync(chibiPath, 'utf8');
      assert.ok(svg.includes(`width="88" height="116"`), `Chibi SVG wrong dimensions for ${c.login}`);
      assert.ok(svg.includes(`${c.currentScore}`), `Chibi SVG score out of sync for ${c.login}`);
      assert.equal(svg.includes('<script'), false);
      assert.equal(svg.includes('<image'), false);
    }
  });

  it('renders valid Camo-safe WCAG-AA chibi card SVGs across all 5 rarities × 10 element types (50 combos)', () => {
    const rarities = Object.keys(RARITY_STYLE) as Rarity[];
    const elements = Object.keys(ELEMENT_STYLE) as ElementType[];
    let combos = 0;

    for (const rarity of rarities) {
      const rStyle = RARITY_STYLE[rarity];
      for (const element of elements) {
        const el = ELEMENT_STYLE[element];
        const entry: ContributorEntry = {
          id: `github:${combos + 1}`,
          login: `user_${element}_longname`,
          name: `User ${element}`,
          avatarUrl: null,
          profileUrl: `https://github.com/user_${element}`,
          currentScore: 150,
          highestRarity: rarity,
          cards: [
            {
              serial: combos + 1,
              rarity,
              stage: 0,
              evolvesFrom: null,
              hp: 120,
              type: element,
              scoreAtUnlock: 150,
              attacks: [
                { name: 'Quick Commit', cost: 1, damage: 20, metric: '' },
                { name: 'Major Release', cost: 2, damage: 90, metric: '' },
              ],
              statsSnapshot: { commits: 10, prsMerged: 2, issuesClosed: 1, additions: 100, deletions: 20 },
              unlockedAt: '2026-12-13T00:00:00.000Z',
              releaseTag: null,
            },
          ],
        };

        const svg = renderChibiCardSvg(entry, 'dark');
        assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="88" height="116"'));
        assert.ok(svg.endsWith('</svg>'));
        assert.ok(svg.includes(`role="img"`));
        assert.ok(svg.includes(rStyle.pips));
        assert.ok(svg.includes(`${rStyle.label} · 150`));
        assert.ok(svg.includes(el.iconPath));
        assert.ok(svg.includes('…'), 'Long login must truncate with ellipsis');
        assert.equal(svg.includes('<script'), false);
        assert.equal(svg.includes('<image'), false);
        assert.equal(svg.includes('<foreignObject'), false);

        // Verify WCAG AA contrast on chibi card body text
        const isGold = rarity === 'gold';
        const bodyA = isGold ? '#855808' : rStyle.fullArt ? el.artB : el.bodyA;
        const bodyB = isGold ? '#2e1c02' : rStyle.fullArt ? '#090d18' : el.bodyB;
        const ink = isGold ? '#fef9c3' : rStyle.fullArt ? '#ffffff' : el.ink;
        assert.ok(
          contrastRatio(ink, bodyA) >= 4.5,
          `Chibi ${rarity}/${element} ink vs bodyA contrast < 4.5`,
        );
        assert.ok(
          contrastRatio(ink, bodyB) >= 4.5,
          `Chibi ${rarity}/${element} ink vs bodyB contrast < 4.5`,
        );
        combos += 1;
      }
    }

    assert.equal(combos, 50);

    // XSS / XML escaping check on chibi SVG
    const xssEntry: ContributorEntry = {
      id: 'github:999',
      login: '<script>"&',
      name: '"><img src=x>',
      avatarUrl: null,
      profileUrl: null,
      currentScore: 42,
      highestRarity: 'holo',
      cards: [],
    };
    const xssSvg = renderChibiCardSvg(xssEntry);
    assert.equal(xssSvg.includes('<script>'), false);
    assert.ok(xssSvg.includes('&lt;script&gt;'));
  });

  it('ignores CONTRIBDEX markers inside fenced code blocks when updating README chibi section', () => {
    const state = buildDemoState();
    const doc = [
      '# Example',
      '',
      '```markdown',
      '<!-- CONTRIBDEX:START -->',
      '<img src="./old-example.svg" />',
      '<!-- CONTRIBDEX:END -->',
      '```',
      '',
      '## Contributors',
      '',
      '<!-- CONTRIBDEX:START -->',
      'stale',
      '<!-- CONTRIBDEX:END -->',
      '',
    ].join('\n');

    const result = updateReadmeChibiContent(
      doc,
      state,
      './.contribdex/chibi',
      'https://example.github.io/demo/',
    );

    // Example code fence must remain untouched
    assert.ok(result.includes('<img src="./old-example.svg" />'));
    // Real Contributors section must be replaced with chibi cards
    assert.equal(result.includes('\nstale\n'), false);
    assert.ok(result.includes('src="./.contribdex/chibi/alexandre.svg" width="84"'));
    assert.ok(result.includes('src="./.contribdex/chibi/leo-first.svg" width="84"'));
    // Idempotent
    assert.equal(
      result,
      updateReadmeChibiContent(result, state, './.contribdex/chibi', 'https://example.github.io/demo/'),
    );
  });
});
