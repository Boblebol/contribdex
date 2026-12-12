import { PokedexState } from '../types.js';

const START_TAG = '<!-- CONTRIBDEX:START -->';
const END_TAG = '<!-- CONTRIBDEX:END -->';

export function updateReadmeContent(
  existing: string,
  darkSvgPath: string,
  pagesUrl?: string,
  lightSvgPath?: string,
): string {
  const hasStart = existing.includes(START_TAG);
  const hasEnd = existing.includes(END_TAG);

  if (hasStart !== hasEnd) {
    throw new Error('Orphan CONTRIBDEX marker found in README.md; aborting to prevent corruption.');
  }

  let body: string;
  if (lightSvgPath) {
    const picture = [
      '<picture>',
      `  <source media="(prefers-color-scheme: dark)" srcset="${darkSvgPath}" />`,
      `  <img alt="ContribDex" src="${lightSvgPath}" />`,
      '</picture>',
    ].join('\n');
    body = pagesUrl ? `<a href="${pagesUrl}">\n${picture}\n</a>` : picture;
  } else {
    const img = `![ContribDex](${darkSvgPath})`;
    body = pagesUrl ? `[${img}](${pagesUrl})` : img;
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
    lines.push('Aucune nouvelle carte ou évolution débloquée sur cette mise à jour.');
  } else {
    lines.push(`**${unlocks.length} carte(s) débloquée(s) :**`);
    lines.push('');
    for (const u of unlocks) {
      const serial = `#${String(u.serial).padStart(3, '0')}`;
      const badge =
        u.kind === 'new'
          ? `🆕 **NEW** (${u.newRarity.toUpperCase()})`
          : `⬆️ **EVOLVED** (${(u.previousRarity ?? 'common').toUpperCase()} → ${u.newRarity.toUpperCase()})`;
      const deepLink = pagesUrl
        ? ` · [Voir la carte ↗](${pagesUrl.replace(/#.*$/, '')}#card=${encodeURIComponent(u.login)}&serial=${u.serial})`
        : '';
      lines.push(`- **@${u.login}** — ${badge} · \`${serial}\` · ${u.score} pts${deepLink}`);
    }
  }

  if (pagesUrl) {
    lines.push('');
    lines.push(`[Ouvrir le classeur complet ↗](${pagesUrl})`);
  }

  return lines.join('\n') + '\n';
}
