import { ContributorEntry, ElementType, PokedexState, Rarity } from '../types.js';

export type SvgTheme = 'dark' | 'light';

interface RarityStyle {
  label: string;
  stageLabel: string;
  pips: string;
  borderStart: string;
  borderMid: string;
  borderEnd: string;
  accent: string;
  holo: boolean;
  fullArt: boolean;
}

const RARITY_STYLE: Record<Rarity, RarityStyle> = {
  common: {
    label: 'COMMON',
    stageLabel: 'BASIC',
    pips: '◆',
    borderStart: '#e5e9f0',
    borderMid: '#c4ccd8',
    borderEnd: '#d8dee8',
    accent: '#64748b',
    holo: false,
    fullArt: false,
  },
  holo: {
    label: 'HOLO',
    stageLabel: 'STAGE 1',
    pips: '◆◆',
    borderStart: '#bae6fd',
    borderMid: '#f5d0fe',
    borderEnd: '#fde68a',
    accent: '#0284c7',
    holo: true,
    fullArt: false,
  },
  v: {
    label: 'V',
    stageLabel: 'EX',
    pips: '★',
    borderStart: '#67e8f9',
    borderMid: '#c084fc',
    borderEnd: '#f472b6',
    accent: '#a855f7',
    holo: true,
    fullArt: true,
  },
  vmax: {
    label: 'VMAX',
    stageLabel: 'VMAX',
    pips: '★★',
    borderStart: '#fb7185',
    borderMid: '#facc15',
    borderEnd: '#38bdf8',
    accent: '#f43f5e',
    holo: true,
    fullArt: true,
  },
  gold: {
    label: 'GOLD',
    stageLabel: 'GOLD',
    pips: '👑',
    borderStart: '#fef9c3',
    borderMid: '#eab308',
    borderEnd: '#a16207',
    accent: '#ca8a04',
    holo: true,
    fullArt: true,
  },
};

const ELEMENT_STYLE: Record<
  ElementType,
  { symbol: string; bodyA: string; bodyB: string; ink: string; artA: string; artB: string; orb: string; orbInk: string }
> = {
  lightning: { symbol: '⚡', bodyA: '#fff26b', bodyB: '#f0b60c', ink: '#2a2003', artA: '#facc15', artB: '#713f12', orb: '#eab308', orbInk: '#1f1700' },
  fire:      { symbol: '🔥', bodyA: '#ff9c5c', bodyB: '#d93f22', ink: '#240a04', artA: '#f97316', artB: '#7c1d12', orb: '#ea580c', orbInk: '#ffffff' },
  water:     { symbol: '💧', bodyA: '#86deff', bodyB: '#2589cc', ink: '#071e32', artA: '#38bdf8', artB: '#0c4a6e', orb: '#0284c7', orbInk: '#ffffff' },
  metal:     { symbol: '⚙', bodyA: '#dce3ea', bodyB: '#8b98a6', ink: '#141c24', artA: '#94a3b8', artB: '#1e293b', orb: '#64748b', orbInk: '#ffffff' },
  psychic:   { symbol: '✦', bodyA: '#dca0e6', bodyB: '#924ca6', ink: '#240c2b', artA: '#a855f7', artB: '#3b0764', orb: '#9333ea', orbInk: '#ffffff' },
  fighting:  { symbol: '★', bodyA: '#ebb162', bodyB: '#b45b1a', ink: '#261104', artA: '#d97706', artB: '#5c240a', orb: '#c2410c', orbInk: '#ffffff' },
  darkness:  { symbol: '☾', bodyA: '#5f738a', bodyB: '#263445', ink: '#f8fafc', artA: '#334155', artB: '#0f172a', orb: '#1e293b', orbInk: '#f8fafc' },
  dragon:    { symbol: '❖', bodyA: '#dfbe6f', bodyB: '#8e7328', ink: '#241b05', artA: '#ca8a04', artB: '#3f340e', orb: '#a16207', orbInk: '#fef9c3' },
  grass:     { symbol: '♣', bodyA: '#b8ea6f', bodyB: '#6ab52f', ink: '#162909', artA: '#4cb848', artB: '#165b28', orb: '#16a34a', orbInk: '#ffffff' },
  colorless: { symbol: '◈', bodyA: '#f8fafd', bodyB: '#cfd7e3', ink: '#1b2230', artA: '#94a3b8', artB: '#334155', orb: '#cbd5e1', orbInk: '#1e293b' },
};

const PALETTE: Record<
  SvgTheme,
  {
    bg: string;
    cardBg: string;
    borderEmpty: string;
    title: string;
    meta: string;
  }
> = {
  dark: {
    bg: '#0b0e17',
    cardBg: '#131b2e',
    borderEmpty: '#334155',
    title: '#f8fafc',
    meta: '#94a3b8',
  },
  light: {
    bg: '#f8fafc',
    cardBg: '#ffffff',
    borderEmpty: '#cbd5e1',
    title: '#0f172a',
    meta: '#64748b',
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
  _theme: SvgTheme,
  idPrefix: string,
  w: number,
  h: number,
): { defs: string; body: string } {
  const rStyle = RARITY_STYLE[entry.highestRarity];
  const latest = entry.cards[entry.cards.length - 1];
  const elKey: ElementType = latest?.type ?? 'colorless';
  const el = ELEMENT_STYLE[elKey];

  const isGold = entry.highestRarity === 'gold';
  const bodyA = isGold ? '#b48212' : rStyle.fullArt ? el.artA : el.bodyA;
  const bodyB = isGold ? '#3f2804' : rStyle.fullArt ? '#0f172a' : el.bodyB;
  const ink = rStyle.fullArt ? '#ffffff' : el.ink;
  const inkMuted = rStyle.fullArt ? 'rgba(255,255,255,0.78)' : 'rgba(15,23,42,0.68)';

  const displayName = escapeXml((entry.name || entry.login).slice(0, 12));
  const initials = escapeXml((entry.login || '?').slice(0, 2).toUpperCase());
  const hp = latest?.hp ?? 60;
  const serial = latest ? `#${String(latest.serial).padStart(3, '0')}` : '#001';
  const atk1 = latest?.attacks?.[0];
  const atk2 = latest?.attacks?.[1];
  const atk1Name = escapeXml((atk1?.name ?? 'Tackle').slice(0, 14));
  const atk1Dmg = atk1 ? String(atk1.damage) : '20';
  const atk1Cost = Math.max(1, Math.min(3, atk1?.cost ?? 1));
  const atk2Name = escapeXml((atk2?.name ?? 'Body Slam').slice(0, 14));
  const atk2Dmg = atk2 ? String(atk2.damage) : '50';
  const atk2Cost = Math.max(1, Math.min(3, atk2?.cost ?? 2));

  const frameGradId = `${idPrefix}-frame`;
  const bodyGradId = `${idPrefix}-body`;
  const artGradId = `${idPrefix}-art`;
  const sheenGradId = `${idPrefix}-sheen`;

  const defs = `    <linearGradient id="${frameGradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${rStyle.borderStart}"/>
      <stop offset="50%" stop-color="${rStyle.borderMid}"/>
      <stop offset="100%" stop-color="${rStyle.borderEnd}"/>
    </linearGradient>
    <linearGradient id="${bodyGradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bodyA}"/>
      <stop offset="100%" stop-color="${bodyB}"/>
    </linearGradient>
    <linearGradient id="${artGradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${el.artA}"/>
      <stop offset="100%" stop-color="${el.artB}"/>
    </linearGradient>
    <linearGradient id="${sheenGradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="46%" stop-color="#ffffff" stop-opacity="0.24"/>
      <stop offset="54%" stop-color="#ffffff" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>`;

  const pad = 6;
  const artX = 11;
  const artW = w - 22;
  const artH = Math.round(h * 0.37);
  const artY = 30;
  const cx = w / 2;
  const artCy = artY + artH / 2;
  const stripY = artY + artH + 4;
  const atk1Y = stripY + 26;
  const atk2Y = atk1Y + 26;

  const renderOrbs = (count: number, y: number): string =>
    Array.from({ length: count })
      .map((_, idx) => `    <circle cx="${16 + idx * 10}" cy="${y - 3}" r="4" fill="${el.orb}" stroke="#ffffff" stroke-width="0.9"/>`)
      .join('\n');

  const holoOverlay = rStyle.holo
    ? `    <rect x="${pad}" y="${pad}" width="${w - pad * 2}" height="${h - pad * 2}" rx="8" fill="url(#${sheenGradId})"/>`
    : '';

  const body = `    <rect width="${w}" height="${h}" rx="12" fill="url(#${frameGradId})"/>
    <rect x="${pad}" y="${pad}" width="${w - pad * 2}" height="${h - pad * 2}" rx="8" fill="url(#${bodyGradId})"/>
    <rect x="10" y="11" width="38" height="12" rx="6" fill="#ffffff" fill-opacity="0.92"/>
    <text x="29" y="19.5" text-anchor="middle" fill="#1e293b" font-family="system-ui,sans-serif" font-size="6.8" font-weight="900">${rStyle.stageLabel}</text>
    <text x="52" y="20.5" fill="${ink}" font-family="system-ui,sans-serif" font-size="9.5" font-weight="900">${displayName}</text>
    <text x="${w - 25}" y="20.5" text-anchor="end" fill="${ink}" font-family="system-ui,sans-serif" font-size="8.8" font-weight="900">HP ${hp}</text>
    <circle cx="${w - 15}" cy="17" r="6.5" fill="${el.orb}" stroke="#ffffff" stroke-width="1"/>
    <text x="${w - 15}" y="20" text-anchor="middle" fill="${el.orbInk}" font-family="system-ui,sans-serif" font-size="7.5" font-weight="900">${el.symbol}</text>
    <rect x="${artX}" y="${artY}" width="${artW}" height="${artH}" rx="5" fill="url(#${artGradId})" stroke="#e2e8f0" stroke-width="2"/>
    <circle cx="${cx}" cy="${artCy}" r="26" fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="1.8"/>
    <circle cx="${cx}" cy="${artCy}" r="18" fill="#ffffff" fill-opacity="0.95"/>
    <text x="${cx}" y="${artCy + 5.5}" text-anchor="middle" fill="#0f172a" font-family="system-ui,sans-serif" font-size="14" font-weight="900">${initials}</text>
    <rect x="${artX}" y="${stripY}" width="${artW}" height="12" rx="3" fill="${rStyle.fullArt ? 'rgba(0,0,0,0.34)' : 'rgba(255,255,255,0.68)'}"/>
    <text x="${cx}" y="${stripY + 8.5}" text-anchor="middle" fill="${rStyle.fullArt ? '#ffffff' : '#1e293b'}" font-family="system-ui,sans-serif" font-size="7" font-weight="800">${serial} · ${rStyle.label} · ${entry.currentScore} pts</text>
${renderOrbs(atk1Cost, atk1Y)}
    <text x="${18 + atk1Cost * 10}" y="${atk1Y}" fill="${ink}" font-family="system-ui,sans-serif" font-size="8.8" font-weight="800">${atk1Name}</text>
    <text x="${w - 12}" y="${atk1Y}" text-anchor="end" fill="${ink}" font-family="system-ui,sans-serif" font-size="9.5" font-weight="900">${atk1Dmg}</text>
    <line x1="12" y1="${atk1Y + 8}" x2="${w - 12}" y2="${atk1Y + 8}" stroke="${ink}" stroke-opacity="0.16" stroke-width="0.9"/>
${renderOrbs(atk2Cost, atk2Y)}
    <text x="${18 + atk2Cost * 10}" y="${atk2Y}" fill="${ink}" font-family="system-ui,sans-serif" font-size="8.8" font-weight="800">${atk2Name}</text>
    <text x="${w - 12}" y="${atk2Y}" text-anchor="end" fill="${ink}" font-family="system-ui,sans-serif" font-size="9.5" font-weight="900">${atk2Dmg}</text>
    <path d="M 0 ${h - 19} L ${Math.round(w * 0.36)} ${h - 19} L ${Math.round(w * 0.44)} ${h} L 12 ${h} Q 0 ${h} 0 ${h - 12} Z" fill="#5d687e"/>
    <text x="${Math.round(w * 0.19)}" y="${h - 6}" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-size="9.5" font-weight="900">${entry.cards.length}</text>
    <text x="${w - 11}" y="${h - 9}" text-anchor="end" fill="${inkMuted}" font-family="system-ui,sans-serif" font-size="8.5" font-weight="900">${rStyle.pips}</text>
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
