import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeScore, resolveRarity } from '../engine/score.js';
import { buildAttacks, computeHp, resolveElementType } from '../engine/card-builder.js';
import { mergeBinderState, sanitizeHttpsUrl } from '../engine/lineage.js';
import { RepoMeta } from '../types.js';

const MOCK_REPO: RepoMeta = {
  provider: 'github',
  fullName: 'Boblebol/contribdex',
  description: 'Test repo',
  primaryLanguage: 'TypeScript',
  stars: 42,
  url: 'https://github.com/Boblebol/contribdex',
  latestRelease: 'v1.0.0',
};

describe('Core Engine — score & rarity', () => {
  it('returns 0 score and null rarity when all stats are 0', () => {
    const score = computeScore({ commits: 0, prsMerged: 0, issuesClosed: 0, additions: 0, deletions: 0 });
    assert.equal(score, 0);
    assert.equal(resolveRarity(score), null);
  });

  it('caps diff volume logarithmically so lockfiles do not explode score', () => {
    const smallDiff = computeScore({ commits: 1, prsMerged: 0, issuesClosed: 0, additions: 100, deletions: 20 });
    const hugeDiff = computeScore({ commits: 1, prsMerged: 0, issuesClosed: 0, additions: 100000, deletions: 50000 });
    assert.ok(hugeDiff - smallDiff < 60, `Expected log-capped diff, got ${smallDiff} vs ${hugeDiff}`);
  });

  it('resolves all 5 rarity tiers accurately', () => {
    assert.equal(resolveRarity(1), 'common');
    assert.equal(resolveRarity(30), 'holo');
    assert.equal(resolveRarity(100), 'prism');
    assert.equal(resolveRarity(300), 'apex');
    assert.equal(resolveRarity(800), 'gold');
  });
});

describe('Core Engine — card-builder', () => {
  it('resolves element types from config overrides, seeded variety, and fallback', () => {
    const cfg = { languageTypes: { typescript: 'lightning' as const, rust: 'fire' as const }, defaultType: 'water' as const };
    assert.equal(resolveElementType('TypeScript', undefined, cfg), 'lightning');
    assert.equal(resolveElementType('Rust', undefined, cfg), 'fire');
    assert.equal(resolveElementType(null, undefined, cfg), 'water');
    assert.equal(resolveElementType(null), 'colorless');

    const types = new Set(['alexandre', 'sara-dev', 'marcus-ops', 'nina-ui', 'leo-first'].map((u) => resolveElementType('TypeScript', u)));
    assert.ok(types.size >= 3, `Expected varied classic types across contributors, got ${types.size}`);
    assert.equal(resolveElementType('TypeScript', 'Boblebol'), resolveElementType('TypeScript', 'Boblebol'));
  });

  it('builds 2 deterministic developer-themed moves with round-10 damage', () => {
    const attacks = buildAttacks(
      { commits: 5, prsMerged: 0, issuesClosed: 0, additions: 120, deletions: 0 },
      'fire',
      'holo',
      'alice',
    );
    assert.equal(attacks.length, 2);
    assert.equal(attacks[0].damage % 10, 0);
    assert.equal(attacks[1].damage % 10, 0);
    assert.ok(['Hotfix Spark', 'Flame Graph'].includes(attacks[0].name));
    assert.ok(['Blazing Build', 'Force Push'].includes(attacks[1].name));
  });

  it('clamps HP between 50 and 340 rounded to tens', () => {
    assert.equal(computeHp(1, 'common') % 10, 0);
    assert.ok(computeHp(1, 'common') >= 50);
    assert.ok(computeHp(99999, 'gold') <= 340);
  });
});

describe('Core Engine — lineage & non-regression', () => {
  it('preserves existing cards on rename and appends new card on tier-up', () => {
    const state1 = mergeBinderState({
      previousState: null,
      repo: MOCK_REPO,
      now: '2026-12-12T10:00:00Z',
      rawContributors: [
        {
          id: 'github:123',
          login: 'old_login',
          name: 'Alex',
          avatarUrl: 'https://avatars.githubusercontent.com/u/123',
          profileUrl: 'https://github.com/old_login',
          commits: 1,
          prsMerged: 0,
          issuesClosed: 0,
          additions: 10,
          deletions: 2,
        },
      ],
    });

    assert.equal(state1.contributors['github:123'].cards.length, 1);
    assert.equal(state1.contributors['github:123'].cards[0].rarity, 'common');
    assert.equal(state1.contributors['github:123'].cards[0].serial, 1);

    const state2 = mergeBinderState({
      previousState: state1,
      repo: { ...MOCK_REPO, latestRelease: 'v1.1.0' },
      now: '2026-12-12T12:00:00Z',
      rawContributors: [
        {
          id: 'github:123',
          login: 'new_login',
          name: 'Alex',
          avatarUrl: 'https://avatars.githubusercontent.com/u/123',
          profileUrl: 'https://github.com/new_login',
          commits: 20,
          prsMerged: 8,
          issuesClosed: 2,
          additions: 500,
          deletions: 100,
        },
      ],
    });

    const entry = state2.contributors['github:123'];
    assert.equal(entry.login, 'new_login');
    assert.equal(entry.cards.length, 3);
    assert.deepEqual(
      entry.cards.map((c) => c.rarity),
      ['common', 'holo', 'prism'],
    );
    assert.equal(entry.cards[0].serial, 1);
    assert.equal(entry.cards[1].evolvesFrom, 'Alex (Common)');
    assert.equal(entry.cards[2].evolvesFrom, 'Alex (Holo)');
    assert.equal(entry.highestRarity, 'prism');
  });

  it('generates every rarity card up to highestRarity without skipping stages', () => {
    const state = mergeBinderState({
      previousState: null,
      repo: MOCK_REPO,
      rawContributors: [
        {
          id: 'github:777',
          login: 'veteran',
          name: 'Veteran',
          avatarUrl: null,
          profileUrl: null,
          commits: 250,
          prsMerged: 50,
          issuesClosed: 20,
          additions: 30000,
          deletions: 10000,
        },
      ],
    });

    const entry = state.contributors['github:777'];
    assert.equal(entry.highestRarity, 'gold');
    assert.deepEqual(
      entry.cards.map((c) => c.rarity),
      ['common', 'holo', 'prism', 'apex', 'gold'],
    );
    assert.deepEqual(
      entry.cards.map((c) => c.evolvesFrom),
      [
        null,
        'Veteran (Common)',
        'Veteran (Holo)',
        'Veteran (Prism)',
        'Veteran (Apex)',
      ],
    );
  });

  it('never regresses highestRarity or deletes cards when score drops', () => {
    const state1 = mergeBinderState({
      previousState: null,
      repo: MOCK_REPO,
      rawContributors: [
        {
          id: 'github:456',
          login: 'bob',
          name: 'Bob',
          avatarUrl: null,
          profileUrl: null,
          commits: 50,
          prsMerged: 10,
          issuesClosed: 0,
          additions: 100,
          deletions: 50,
        },
      ],
    });

    const state2 = mergeBinderState({
      previousState: state1,
      repo: MOCK_REPO,
      rawContributors: [
        {
          id: 'github:456',
          login: 'bob',
          name: 'Bob',
          avatarUrl: null,
          profileUrl: null,
          commits: 1,
          prsMerged: 0,
          issuesClosed: 0,
          additions: 5,
          deletions: 0,
        },
      ],
    });

    assert.equal(state2.contributors['github:456'].cards.length, 3);
    assert.equal(state2.contributors['github:456'].highestRarity, 'prism');
  });

  it('reconciles legacy git:* contributor into forge identity without duplicating', () => {
    const state1 = mergeBinderState({
      previousState: null,
      repo: MOCK_REPO,
      rawContributors: [
        {
          id: 'git:abc123',
          login: 'alex.dev',
          name: 'Boblebol',
          avatarUrl: 'https://www.gravatar.com/avatar/abc',
          profileUrl: null,
          commits: 3,
          prsMerged: 0,
          issuesClosed: 0,
          additions: 500,
          deletions: 10,
        },
      ],
    });

    const state2 = mergeBinderState({
      previousState: state1,
      repo: MOCK_REPO,
      rawContributors: [
        {
          id: 'github:10797812',
          login: 'Boblebol',
          name: 'Boblebol',
          avatarUrl: 'https://avatars.githubusercontent.com/u/10797812?v=4',
          profileUrl: 'https://github.com/Boblebol',
          commits: 5,
          prsMerged: 0,
          issuesClosed: 0,
          additions: 600,
          deletions: 20,
        },
      ],
    });

    assert.equal(Object.keys(state2.contributors).length, 1);
    assert.ok(state2.contributors['github:10797812']);
    assert.equal(state2.contributors['git:abc123'], undefined);
    assert.deepEqual(
      state2.contributors['github:10797812'].cards.map((c) => c.rarity),
      ['common', 'holo'],
    );
  });

  it('applies config type/description overrides and sets evolvesFrom on rarity evolution', () => {
    const config = {
      types: { alice: 'fire' as const },
      descriptions: { alice: 'Builds fast CLI tools.' },
    };

    const s1 = mergeBinderState({
      previousState: null,
      repo: MOCK_REPO,
      config,
      rawContributors: [
        {
          id: 'github:42',
          login: 'alice',
          name: 'Alice',
          avatarUrl: null,
          profileUrl: null,
          commits: 2,
          prsMerged: 0,
          issuesClosed: 0,
          additions: 10,
          deletions: 2,
        },
      ],
    });

    const s2 = mergeBinderState({
      previousState: s1,
      repo: MOCK_REPO,
      config,
      rawContributors: [
        {
          id: 'github:42',
          login: 'alice',
          name: 'Alice',
          avatarUrl: null,
          profileUrl: null,
          commits: 20,
          prsMerged: 5,
          issuesClosed: 2,
          additions: 1000,
          deletions: 100,
        },
      ],
    });

    const alice = s2.contributors['github:42'];
    assert.equal(alice.bio, 'Builds fast CLI tools.');
    assert.equal(alice.cards.length, 3);
    assert.equal(alice.cards[0].type, 'fire');
    assert.equal(alice.cards[0].evolvesFrom, null);
    assert.equal(alice.cards[1].type, 'fire');
    assert.equal(alice.cards[1].evolvesFrom, 'Alice (Common)');
    assert.equal(alice.cards[2].type, 'fire');
    assert.equal(alice.cards[2].evolvesFrom, 'Alice (Holo)');
  });

  it('rejects non-https URLs', () => {
    assert.equal(sanitizeHttpsUrl('javascript:alert(1)'), null);
    assert.equal(sanitizeHttpsUrl('http://example.com/a.png'), null);
    assert.equal(sanitizeHttpsUrl('https://example.com/a.png'), 'https://example.com/a.png');
  });
});
