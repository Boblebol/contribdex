import { ContributorEntry, ElementType, PokedexState, Rarity } from '../types.js';

export type SvgTheme = 'dark' | 'light';

interface RarityStyle {
  label: string;
  stageLabel: string;
  borderStart: string;
  borderEnd: string;
  accent: string;
  holo: boolean;
}

const RARITY_STYLE: Record<Rarity, RarityStyle> = {
  common: {
    label: 'COMMON',
    stageLabel: 'BASIC',
    borderStart: '#94a3b8',
    borderEnd: '#64748b',
    accent: '#94a3b8',
    holo: false,
  },
  holo: {
    label: 'HOLO',
    stageLabel: 'STAGE 1',
    borderStart: '#38bdf8',
    borderEnd: '#6366f1',
    accent: '#3b82f6',
    holo: true,
  },
  v: {
    label: 'V',
    stageLabel: 'V · FULL ART',
    borderStart: '#c084fc',
    borderEnd: '#ec4899',
    accent: '#a855f7',
    holo: true,
  },
  vmax: {
    label: 'VMAX',
    stageLabel: 'VMAX',
    borderStart: '#fb7185',
    borderEnd: '#f97316',
    accent: '#f43f5e',
    holo: true,
  },
  gold: {
    label: 'GOLD',
    stageLabel: 'SECRET RARE',
    borderStart: '#fde047',
    borderEnd: '#d97706',
    accent: '#eab308',
    holo: true,
  },
};

const ELEMENT_STYLE: Record<ElementType, { symbol: string; bgStart: string; bgEnd: string; orb: string }> = {
  lightning: { symbol: '⚡', bgStart: '#422006', bgEnd: '#ca8a04', orb: '#facc15' },
  fire: { symbol: '🔥', bgStart: '#450a0a', bgEnd: '#dc2626', orb: '#f97316' },
  water: { symbol: '💧', bgStart: '#082f49', bgEnd: '#0284c7', orb: '#38bdf8' },
  metal: { symbol: '⚙', bgStart: '#1e293b', bgEnd: '#64748b', orb: '#cbd5e1' },
  psychic: { symbol: '✦', bgStart: '#3b0764', bgEnd: '#9333ea', orb: '#d8b4fe' },
  fighting: { symbol: '★', bgStart: '#431407', bgEnd: '#c2410c', orb: '#fb923c' },
  grass: { symbol: '♣', bgStart: '#052e16', bgEnd: '#16a34a', orb: '#4ade80' },
  colorless: { symbol: '◈', bgStart: '#1e1b4b', bgEnd: '#475569', orb: '#e2e8f0' },
};

const PALETTE: Record<
  SvgTheme,
  {
    bg: string;
    cardBg: string;
    panelBg: string;
    borderEmpty: string;
    title: string;
    subtitle: string;
    meta: string;
    pillBg: string;
  }
> = {
  dark: {
    bg: '#0b0e17',
    cardBg: '#131b2e',
    panelBg: '#1e293b',
    borderEmpty: '#334155',
    title: '#f8fafc',
    subtitle: '#cbd5e1',
    meta: '#94a3b8',
    pillBg: '#0f172a',
  },
  light: {
    bg: '#f8fafc',
    cardBg: '#ffffff',
    panelBg: '#f1f5f9',
    borderEmpty: '#cbd5e1',
    title: '#0f172a',
    subtitle: '#334155',
    meta: '#64748b',
    pillBg: '#e2e8f0',
  },
};

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeBadgeFilename(login: string): string {
  const clean = login.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return clean || 'contributor';
}

function renderCardInner(
  entry: ContributorEntry,
  theme: SvgTheme,
  idPrefix: string,
  w: number,
  h: number,
): { defs: string; body: string } {
  const palette = PALETTE[theme];
  const rStyle = RARITY_STYLE[entry.highestRarity];
  const latest = entry.cards[entry.cards.length - 1];
  const elKey: ElementType = latest?.type ?? 'colorless';
  const el = ELEMENT_STYLE[elKey];

  const displayName = escapeXml((entry.name || entry.login).slice(0, 13));
  const initials = escapeXml((entry.login || '?').slice(0, 2).toUpperCase());
  const hp = latest?.hp ?? 60;
  const serial = latest ? `#${String(latest.serial).padStart(3, '0')}` : '#001';
  const atk = latest?.attacks?.[0];
  const atkName = escapeXml((atk?.name ?? 'Commit Burst').slice(0, 14));
  const atkDmg = atk ? String(atk.damage) : '10';

  const frameGradId = `${idPrefix}-frame`;
  const artGradId = `${idPrefix}-art`;
  const sheenGradId = `${idPrefix}-sheen`;

  const defs = `    <linearGradient id="${frameGradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${rStyle.borderStart}"/>
      <stop offset="100%" stop-color="${rStyle.borderEnd}"/>
    </linearGradient>
    <linearGradient id="${artGradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${el.bgStart}"/>
      <stop offset="100%" stop-color="${el.bgEnd}"/>
    </linearGradient>
    <linearGradient id="${sheenGradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="48%" stop-color="#ffffff" stop-opacity="0.18"/>
      <stop offset="52%" stop-color="#ffffff" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>`;

  const artW = w - 20;
  const artH = Math.round(h * 0.42);
  const artY = 36;
  const cx = w / 2;
  const artCy = artY + artH / 2;

  const holoOverlay = rStyle.holo
    ? `    <rect x="4" y="4" width="${w - 8}" height="${h - 8}" rx="10" fill="url(#${sheenGradId})"/>
    <text x="${w - 18}" y="${artY + 14}" fill="#ffffff" fill-opacity="0.7" font-family="system-ui,sans-serif" font-size="10">✦</text>`
    : '';

  const body = `    <rect width="${w}" height="${h}" rx="13" fill="url(#${frameGradId})"/>
    <rect x="4" y="4" width="${w - 8}" height="${h - 8}" rx="10" fill="${palette.cardBg}"/>
    <rect x="10" y="10" width="54" height="14" rx="7" fill="${palette.pillBg}" stroke="${rStyle.accent}" stroke-width="0.8"/>
    <text x="37" y="20" text-anchor="middle" fill="${rStyle.accent}" font-family="system-ui,sans-serif" font-size="7.5" font-weight="800">${rStyle.stageLabel}</text>
    <text x="${w - 28}" y="21" text-anchor="end" fill="${palette.title}" font-family="system-ui,sans-serif" font-size="9.5" font-weight="800">HP ${hp}</text>
    <circle cx="${w - 16}" cy="17" r="7" fill="${el.orb}"/>
    <text x="${w - 16}" y="20.5" text-anchor="middle" fill="#0f172a" font-family="system-ui,sans-serif" font-size="8.5" font-weight="800">${el.symbol}</text>
    <text x="11" y="32" fill="${palette.title}" font-family="system-ui,sans-serif" font-size="11" font-weight="800">${displayName}</text>
    <rect x="10" y="${artY}" width="${artW}" height="${artH}" rx="7" fill="url(#${artGradId})" stroke="${rStyle.accent}" stroke-width="1.2"/>
    <circle cx="${cx}" cy="${artCy}" r="28" fill="none" stroke="#ffffff" stroke-opacity="0.14" stroke-width="2"/>
    <line x1="${cx - 28}" y1="${artCy}" x2="${cx + 28}" y2="${artCy}" stroke="#ffffff" stroke-opacity="0.14" stroke-width="2"/>
    <circle cx="${cx}" cy="${artCy}" r="21" fill="url(#${frameGradId})"/>
    <circle cx="${cx}" cy="${artCy}" r="18" fill="${palette.cardBg}"/>
    <text x="${cx}" y="${artCy + 6}" text-anchor="middle" fill="${palette.title}" font-family="system-ui,sans-serif" font-size="15" font-weight="800">${initials}</text>
    <rect x="10" y="${artY + artH + 8}" width="${artW}" height="24" rx="6" fill="${palette.panelBg}"/>
    <circle cx="21" cy="${artY + artH + 20}" r="5" fill="${el.orb}"/>
    <text x="31" y="${artY + artH + 23.5}" fill="${palette.title}" font-family="system-ui,sans-serif" font-size="9" font-weight="700">${atkName}</text>
    <text x="${w - 16}" y="${artY + artH + 23.5}" text-anchor="end" fill="${rStyle.accent}" font-family="system-ui,sans-serif" font-size="10" font-weight="800">${atkDmg}</text>
    <line x1="10" y1="${h - 32}" x2="${w - 10}" y2="${h - 32}" stroke="${palette.borderEmpty}" stroke-width="1"/>
    <text x="11" y="${h - 14}" fill="${rStyle.accent}" font-family="system-ui,sans-serif" font-size="8.5" font-weight="800">${rStyle.label} · ${entry.currentScore} pts</text>
    <text x="${w - 11}" y="${h - 14}" text-anchor="end" fill="${palette.meta}" font-family="system-ui,sans-serif" font-size="8.5" font-weight="700">${serial} ×${entry.cards.length}</text>
${holoOverlay}`;

  return { defs, body };
}

/**
 * Generates a standalone, Camo-safe Pokémon TCG card badge SVG for one contributor.
 */
export function renderCardBadgeSvg(entry: ContributorEntry, theme: SvgTheme = 'dark'): string {
  const w = 172;
  const h = 236;
  const { defs, body } = renderCardInner(entry, theme, 'card', w, h);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeXml(entry.name || entry.login)} · ${entry.highestRarity.toUpperCase()} · ${entry.currentScore} pts">
  <defs>
${defs}
  </defs>
${body}
</svg>`;
}

/**
 * Generates a compact Pokémon-themed repository summary badge SVG for README headers.
 */
export function renderRepoBadgeSvg(state: PokedexState, theme: SvgTheme = 'dark'): string {
  const palette = PALETTE[theme];
  const entries = Object.values(state.contributors);
  const totalContributors = entries.length;
  const totalCards = entries.reduce((sum, c) => sum + c.cards.length, 0);
  const top = [...entries].sort((a, b) => b.currentScore - a.currentScore)[0];
  const topRarity: Rarity = top?.highestRarity ?? 'common';
  const rStyle = RARITY_STYLE[topRarity];

  const rightText =
    totalContributors === 0
      ? '0 Contributors'
      : `${totalContributors} Contributors · ${totalCards} Cards · Top ${rStyle.label}`;
  const leftW = 104;
  const rightW = Math.max(150, rightText.length * 6.4 + 24);
  const width = Math.round(leftW + rightW);
  const height = 28;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="ContribDex: ${escapeXml(rightText)}">
  <defs>
    <linearGradient id="badge-accent" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${rStyle.borderStart}"/>
      <stop offset="100%" stop-color="${rStyle.borderEnd}"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" rx="6" fill="${palette.cardBg}" stroke="url(#badge-accent)" stroke-width="1.5"/>
  <rect x="1" y="1" width="${leftW}" height="${height - 2}" rx="5" fill="url(#badge-accent)"/>
  <circle cx="15" cy="14" r="5.5" fill="none" stroke="#0f172a" stroke-width="1.6"/>
  <line x1="9.5" y1="14" x2="20.5" y2="14" stroke="#0f172a" stroke-width="1.5"/>
  <circle cx="15" cy="14" r="1.8" fill="#0f172a"/>
  <text x="26" y="18" fill="#0f172a" font-family="system-ui,sans-serif" font-size="11" font-weight="800">ContribDex</text>
  <text x="${leftW + rightW / 2}" y="18" text-anchor="middle" fill="${palette.title}" font-family="system-ui,sans-serif" font-size="11" font-weight="700">${escapeXml(rightText)}</text>
</svg>`;
}

/**
 * Generates a GitHub Camo CSP-safe SVG preview (no external image URLs).
 * Renders up to 5 top contributors as miniature Pokémon TCG cards.
 * Supports dual themes ('dark' | 'light') for <picture> README embeds.
 */
export function renderReadmeSvg(state: PokedexState, theme: SvgTheme = 'dark'): string {
  const palette = PALETTE[theme];
  const top = Object.values(state.contributors)
    .sort((a, b) => b.currentScore - a.currentScore)
    .slice(0, 5);

  const width = 880;
  const height = 264;

  if (top.length === 0) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" rx="16" fill="${palette.bg}" stroke="${palette.borderEmpty}" stroke-width="2"/>
  <text x="${width / 2}" y="${height / 2 - 6}" text-anchor="middle" fill="${palette.title}" font-family="system-ui,sans-serif" font-size="20" font-weight="700">ContribDex · ${escapeXml(state.repo.fullName)}</text>
  <text x="${width / 2}" y="${height / 2 + 22}" text-anchor="middle" fill="${palette.meta}" font-family="system-ui,sans-serif" font-size="14">No ranked contributors yet</text>
</svg>`;
  }

  const cardW = 156;
  const cardH = 224;
  const gap = 14;
  const totalW = top.length * cardW + (top.length - 1) * gap;
  const startX = (width - totalW) / 2;

  const allDefs: string[] = [];
  const allCards: string[] = [];

  top.forEach((c, i) => {
    const x = Math.round(startX + i * (cardW + gap));
    const y = 20;
    const { defs, body } = renderCardInner(c, theme, `c${i}`, cardW, cardH);
    allDefs.push(defs);
    allCards.push(`  <g transform="translate(${x}, ${y})">\n${body}\n  </g>`);
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="ContribDex · ${escapeXml(state.repo.fullName)}">
  <defs>
${allDefs.join('\n')}
  </defs>
  <rect width="${width}" height="${height}" rx="16" fill="${palette.bg}" stroke="${palette.borderEmpty}" stroke-width="1"/>
${allCards.join('\n')}
</svg>`;
}
