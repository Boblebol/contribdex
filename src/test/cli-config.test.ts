import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadContribDexConfig, normalizeConfig } from '../config.js';
import { getPackageVersion, renderHelpText, runCli, writeArtifacts } from '../cli.js';
import { buildDemoState } from '../demo.js';
import { renderHtmlBundle } from '../renderer/html.js';

describe('Config — loading & normalization', () => {
  it('normalizes valid fields and filters invalid types, thresholds, and attacks', () => {
    const normalized = normalizeConfig({
      defaultType: 'FIRE' as never,
      types: { Alice: 'Psychic' as never, Bob: 'invalid-type' as never },
      languageTypes: { TypeScript: 'Lightning' as never },
      descriptions: { Alice: '  Core maintainer  ', Empty: '   ' },
      thresholds: { holo: 45.4, prism: -10, gold: Number.NaN, bogus: 100 } as never,
      attacks: {
        FIRE: {
          fast: [{ name: '  Hotfix Spark  ', effect: ' Burn ' }, { name: '' }],
          heavy: [{ name: 'Force Push' }],
        },
        unknown: { fast: [{ name: 'Skip' }] },
      } as never,
    });

    assert.equal(normalized.defaultType, 'fire');
    assert.deepEqual(normalized.types, { alice: 'psychic' });
    assert.deepEqual(normalized.languageTypes, { typescript: 'lightning' });
    assert.deepEqual(normalized.descriptions, { alice: 'Core maintainer' });
    assert.deepEqual(normalized.thresholds, { holo: 45 });
    assert.deepEqual(normalized.attacks, {
      fire: {
        fast: [{ name: 'Hotfix Spark', effect: 'Burn' }],
        heavy: [{ name: 'Force Push', effect: '' }],
      },
    });
  });

  it('throws when explicit --config path does not exist and returns null when default is absent', () => {
    const dir = mkdtempSync(join(tmpdir(), 'contribdex-cfg-'));
    try {
      assert.equal(loadContribDexConfig(undefined, dir), null);
      assert.throws(
        () => loadContribDexConfig(join(dir, 'missing.json'), dir),
        /config file not found/i,
      );

      const cfgPath = join(dir, 'custom.json');
      writeFileSync(cfgPath, JSON.stringify({ types: { Alex: 'dragon' } }), 'utf8');
      const loaded = loadContribDexConfig(cfgPath, dir);
      assert.deepEqual(loaded?.types, { alex: 'dragon' });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('parses YAML config with theme selector, project showcase, folded description, and arrays', () => {
    const dir = mkdtempSync(join(tmpdir(), 'contribdex-yaml-'));
    try {
      const yamlPath = join(dir, 'config.yml');
      writeFileSync(
        yamlPath,
        [
          '# ContribDex YAML test',
          'theme:',
          '  preset: collector',
          '  mode: dark',
          '  accent: "#facc15"',
          'project:',
          '  name: MyApp',
          '  tagline: Fast developer toolkit.',
          '  description: >',
          '    Line one of description',
          '    and line two.',
          '  highlights:',
          '    - Zero deps',
          '    - Fast CLI',
          '  links:',
          '    - label: Docs',
          '      url: https://example.com/docs',
          '    - label: Bad',
          '      url: javascript:alert(1)',
          'defaultType: metal',
          'types:',
          '  Alice: psychic',
          'thresholds:',
          '  holo: 40',
        ].join('\n'),
        'utf8',
      );

      const loaded = loadContribDexConfig(yamlPath, dir);
      assert.deepEqual(loaded?.theme, {
        preset: 'collector',
        mode: 'dark',
        accent: '#facc15',
      });
      assert.deepEqual(loaded?.project, {
        name: 'MyApp',
        tagline: 'Fast developer toolkit.',
        description: 'Line one of description and line two.',
        highlights: ['Zero deps', 'Fast CLI'],
        links: [{ label: 'Docs', url: 'https://example.com/docs' }],
      });
      assert.equal(loaded?.defaultType, 'metal');
      assert.deepEqual(loaded?.types, { alice: 'psychic' });
      assert.deepEqual(loaded?.thresholds, { holo: 40 });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('CLI — demo, render, pr & HTML dollar-sign safety', () => {
  it('runs demo, render, and pr commands and creates nested output directories', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'contribdex-cli-'));
    try {
      const demoOut = join(dir, 'demo-out');
      await runCli(['demo', demoOut]);
      assert.ok(existsSync(join(demoOut, 'index.html')));
      assert.ok(existsSync(join(demoOut, 'contribdex.json')));
      assert.ok(existsSync(join(demoOut, 'badges')));

      const renderOut = join(dir, 'render-out');
      await runCli(['render', join(demoOut, 'contribdex.json'), '--out', renderOut]);
      assert.ok(existsSync(join(renderOut, 'index.html')));

      const prOut = join(dir, 'nested', 'dir', 'pr-delta.md');
      await runCli(['pr', '--next', join(demoOut, 'contribdex.json'), '--out', prOut]);
      const prMd = readFileSync(prOut, 'utf8');
      assert.ok(prMd.includes('<!-- CONTRIBDEX-PR -->'));
      assert.ok(prMd.includes('NEW'));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('preserves $&, $\' and $` literally inside embedded HTML JSON', () => {
    const state = buildDemoState();
    const first = Object.values(state.contributors)[0];
    first.bio = "Price $& $' $` test";
    const html = renderHtmlBundle(state);
    const match = html.match(/<script id="contribdex-data" type="application\/json">([\s\S]*?)<\/script>/);
    assert.ok(match, 'Expected embedded contribdex-data script');
    const parsed = JSON.parse(match[1]);
    assert.equal(parsed.contributors[first.id].bio, "Price $& $' $` test");
  });

  it('writes artifacts cleanly with writeArtifacts', () => {
    const dir = mkdtempSync(join(tmpdir(), 'contribdex-art-'));
    try {
      const state = buildDemoState();
      const out = writeArtifacts(state, join(dir, 'out'));
      assert.ok(existsSync(out.jsonPath));
      assert.ok(existsSync(out.htmlPath));
      assert.ok(existsSync(out.darkSvgPath));
      assert.ok(existsSync(out.lightSvgPath));
      assert.ok(existsSync(out.badgeDarkPath));
      assert.ok(existsSync(out.badgeLightPath));
      assert.ok(existsSync(out.chibiDir));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('scaffolds starter config and 10-line reusable workflow via init command', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'contribdex-init-'));
    try {
      await runCli(['init', '--dir', dir, '--mode', 'chibi', '--deploy-pages']);
      const cfgPath = join(dir, '.contribdex', 'config.yml');
      const wfPath = join(dir, '.github', 'workflows', 'contribdex.yml');
      assert.ok(existsSync(cfgPath));
      assert.ok(existsSync(wfPath));

      const wf = readFileSync(wfPath, 'utf8');
      assert.ok(wf.includes('Boblebol/contribdex/.github/workflows/reusable.yml@v1'));
      assert.ok(wf.includes('readme-mode: chibi'));
      assert.ok(wf.includes('deploy-pages: true'));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('supports --no-binder for chibi-only, badges-only, preview-only, render, and init', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'contribdex-nobinder-'));
    try {
      const state = buildDemoState();

      // 1. chibi-only
      const chibiOut = writeArtifacts(state, join(dir, 'chibi-only'), {
        noBinder: true,
        readmeMode: 'chibi',
      });
      assert.ok(existsSync(chibiOut.jsonPath));
      assert.ok(existsSync(chibiOut.chibiDir));
      assert.equal(existsSync(chibiOut.htmlPath), false);
      assert.equal(existsSync(chibiOut.badgesDir), false);
      assert.equal(existsSync(chibiOut.darkSvgPath), false);
      assert.equal(existsSync(chibiOut.badgeDarkPath), false);

      // 2. badges-only
      const badgesOut = writeArtifacts(state, join(dir, 'badges-only'), {
        noBinder: true,
        readmeMode: 'badges',
      });
      assert.ok(existsSync(badgesOut.jsonPath));
      assert.ok(existsSync(badgesOut.badgesDir));
      assert.equal(existsSync(badgesOut.htmlPath), false);
      assert.equal(existsSync(badgesOut.chibiDir), false);

      // 3. render CLI with --no-binder --readme-mode chibi
      const renderOut = join(dir, 'render-chibi');
      await runCli([
        'render',
        chibiOut.jsonPath,
        '--out',
        renderOut,
        '--readme-mode',
        'chibi',
        '--no-binder',
      ]);
      assert.ok(existsSync(join(renderOut, 'contribdex.json')));
      assert.ok(existsSync(join(renderOut, 'chibi')));
      assert.equal(existsSync(join(renderOut, 'index.html')), false);

      // 4. init CLI with --no-binder (disables deploy-pages even if passed)
      const initDir = join(dir, 'init-nobinder');
      mkdirSync(initDir, { recursive: true });
      await runCli(['init', '--dir', initDir, '--mode', 'chibi', '--no-binder', '--deploy-pages']);
      const wf = readFileSync(join(initDir, '.github', 'workflows', 'contribdex.yml'), 'utf8');
      assert.ok(wf.includes('no-binder: true'));
      assert.ok(wf.includes('deploy-pages: false'));
      assert.equal(wf.includes('pages: write'), false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('supports --help, -h, --version, and -v without throwing', async () => {
    const version = getPackageVersion();
    assert.match(version, /^\d+\.\d+\.\d+/);

    const help = renderHelpText();
    assert.ok(help.includes('ContribDex v'));
    assert.ok(help.includes('--no-binder'));
    assert.ok(help.includes('init'));

    await runCli(['--help']);
    await runCli(['-h']);
    await runCli(['init', '--help']);
    await runCli(['--version']);
    await runCli(['-v']);
  });
});
