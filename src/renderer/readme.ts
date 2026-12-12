import { PokedexState } from '../types.js';
import { escapeXml, sanitizeBadgeFilename } from './svg.js';

const START_TAG = '<!-- CONTRIBDEX:START -->';
const END_TAG = '<!-- CONTRIBDEX:END -->';

export type ReadmeMode = 'preview' | 'badges' | 'chibi';

function injectBetweenMarkers(existing: string, body: string): string {
  const hasStart = existing.includes(START_TAG);
  const hasEnd = existing.includes(END_TAG);

  if (hasStart !== hasEnd) {
    throw new Error('Orphan CONTRIBDEX marker found in README.md; aborting to prevent corruption.');
  }

  const block = `${START_TAG}\n${body}\n${END_TAG}`;

  if (hasStart && hasEnd) {
    const startIdx = existing.indexOf(START_TAG);
    const endIdx = existing.indexOf(END_TAG) + END_TAG.length;
    return existing.slice(0, startIdx) + block + existing.slice(endIdx);
  }

  const sep = existing.endsWith('\n') ? '\n' : '\n\n';
  return `${existing}${sep}${block}\n`;
}

export function updateReadmeContent(
  existing: string,
  darkSvgPath: string,
  pagesUrl?: string,
  lightSvgPath?: string,
): string {
  let body: string;
  if (lightSvgPath) {
    const picture = [
      '<picture>',
      `  <source media="(prefers-color-scheme: dark)" srcset="${escapeXml(darkSvgPath)}" />`,
      `  <img alt="ContribDex" src="${escapeXml(lightSvgPath)}" />`,
      '</picture>',
    ].join('\n');
    body = pagesUrl ? `<a href="${escapeXml(pagesUrl)}">\n${picture}\n</a>` : picture;
  } else {
    const img = `![ContribDex](${darkSvgPath})`;
    body = pagesUrl ? `[${img}](${pagesUrl})` : img;
  }

  return injectBetweenMarkers(existing, body);
}

export function updateReadmeBadgesContent(
  existing: string,
  state: PokedexState,
  badgesRelDir: string,
  pagesUrl?: string,
  maxCards = 12,
  cardWidth = 160,
): string {
  const entries = Object.values(state.contributors)
    .sort((a, b) => b.currentScore - a.currentScore)
    .slice(0, maxCards);

  if (entries.length === 0) {
    return injectBetweenMarkers(existing, '_No ranked contributors yet._');
  }

  const cleanDir = badgesRelDir.replace(/\/+$/, '');
  const basePages = pagesUrl ? pagesUrl.replace(/#.*$/, '') : null;

  const items = entries.map((c) => {
    const file = `${cleanDir}/${sanitizeBadgeFilename(c.login)}.svg`;
    const latest = c.cards[c.cards.length - 1];
    const serial = latest ? latest.serial : 1;
    const alt = escapeXml(`${c.name || c.login} (${c.highestRarity.toUpperCase()} · ${c.currentScore} pts)`);
    const href = basePages
      ? `${basePages}#card=${encodeURIComponent(c.login)}&serial=${serial}`
      : c.profileUrl;
    const img = `<img src="${escapeXml(file)}" width="${cardWidth}" alt="${alt}" />`;
    return href ? `  <a href="${escapeXml(href)}">${img}</a>` : `  ${img}`;
  });

  const profileLinks = entries
    .filter((c) => Boolean(c.profileUrl))
    .map((c) => `<a href="${escapeXml(c.profileUrl!)}">@${escapeXml(c.login)}</a>`)
    .join(' · ');

  const profileRow = profileLinks ? `\n<p align="center"><sub>${profileLinks}</sub></p>` : '';
  const body = `<p align="center">\n${items.join('\n')}\n</p>${profileRow}`;
  return injectBetweenMarkers(existing, body);
}

export function updateReadmeChibiContent(
  existing: string,
  state: PokedexState,
  chibiRelDir: string,
  pagesUrl?: string,
  maxCards = 36,
): string {
  return updateReadmeBadgesContent(existing, state, chibiRelDir, pagesUrl, maxCards, 84);
}

export interface PrCardUnlock {
  login: string;
  name: string;
  kind: 'new' | 'evolved';
  previousRarity: string | null;
  newRarity: string;
  serial: number;
  score: number;
}

export function diffPokedexUnlocks(
  previousState: PokedexState | null,
  nextState: PokedexState,
): PrCardUnlock[] {
  const unlocks: PrCardUnlock[] = [];
  const prevMap = previousState?.contributors ?? {};

  for (const [id, entry] of Object.entries(nextState.contributors)) {
    const prev = prevMap[id];
    const latest = entry.cards[entry.cards.length - 1];
    if (!latest) continue;

    if (!prev) {
      unlocks.push({
        login: entry.login,
        name: entry.name,
        kind: 'new',
        previousRarity: null,
        newRarity: latest.rarity,
        serial: latest.serial,
        score: entry.currentScore,
      });
    } else if (entry.cards.length > prev.cards.length) {
      unlocks.push({
        login: entry.login,
        name: entry.name,
        kind: 'evolved',
        previousRarity: prev.highestRarity,
        newRarity: entry.highestRarity,
        serial: latest.serial,
        score: entry.currentScore,
      });
    }
  }

  return unlocks.sort((a, b) => b.score - a.score);
}

export function renderPrDeltaMarkdown(
  previousState: PokedexState | null,
  nextState: PokedexState,
  pagesUrl?: string,
): string {
  const unlocks = diffPokedexUnlocks(previousState, nextState);
  const lines: string[] = [
    '<!-- CONTRIBDEX-PR -->',
    `### 🃏 ContribDex · ${nextState.repo.fullName}`,
    '',
  ];

  if (unlocks.length === 0) {
    lines.push('No new cards or evolutions unlocked in this update.');
  } else {
    lines.push(`**${unlocks.length} card(s) unlocked:**`);
    lines.push('');
    for (const u of unlocks) {
      const serial = `#${String(u.serial).padStart(3, '0')}`;
      const badge =
        u.kind === 'new'
          ? `🆕 **NEW** (${u.newRarity.toUpperCase()})`
          : `⬆️ **EVOLVED** (${(u.previousRarity ?? 'common').toUpperCase()} → ${u.newRarity.toUpperCase()})`;
      const deepLink = pagesUrl
        ? ` · [View card ↗](${pagesUrl.replace(/#.*$/, '')}#card=${encodeURIComponent(u.login)}&serial=${u.serial})`
        : '';
      lines.push(`- **@${u.login}** — ${badge} · \`${serial}\` · ${u.score} pts${deepLink}`);
    }
  }

  if (pagesUrl) {
    lines.push('');
    lines.push(`[Open full binder ↗](${pagesUrl})`);
  }

  return lines.join('\n') + '\n';
}
