import { ContributorEntry, ElementType, PokedexState, Rarity } from '../types.js';
import { ELEMENT_STYLE, RARITY_STYLE } from './palette.js';

export type SvgTheme = 'dark' | 'light';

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

export function escapeXml(str: string): string {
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
  const isDarkBody = rStyle.fullArt || elKey === 'darkness';
  const bodyA = isGold ? '#855808' : rStyle.fullArt ? el.artB : el.bodyA;
  const bodyB = isGold ? '#2e1c02' : rStyle.fullArt ? '#090d18' : el.bodyB;
  const ink = isGold ? '#fef9c3' : rStyle.fullArt ? '#ffffff' : el.ink;
  const inkMuted = isGold
    ? 'rgba(254,249,195,0.88)'
    : isDarkBody
      ? 'rgba(255,255,255,0.84)'
      : 'rgba(15,23,42,0.80)';

  const displayName = escapeXml((entry.name || entry.login).slice(0, 12));
  const initials = escapeXml((entry.login || '?').slice(0, 2).toUpperCase());
  const hp = latest?.hp ?? 60;
  const serial = latest ? `#${String(latest.serial).padStart(3, '0')}` : '#001';
  const evoRaw = latest?.evolvesFrom
    ? `Evolves from ${latest.evolvesFrom}`
    : (latest?.stage ?? 0) > 0
      ? `Evolves from ${entry.name || entry.login}`
      : '';
  const evoLine = escapeXml(evoRaw.slice(0, 28));
  const bioRaw = entry.bio && entry.bio.trim() ? entry.bio.trim() : `Contributor · ${entry.currentScore} pts`;
  const bioLine = escapeXml(bioRaw.slice(0, 32) + (bioRaw.length > 32 ? '…' : ''));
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
  const artH = Math.round(h * 0.34);
  const artY = evoLine ? 34 : 28;
  const cx = w / 2;
  const artCy = artY + artH / 2;
  const stripY = artY + artH + 4;
  const atk1Y = stripY + 23;
  const atk2Y = atk1Y + 21;
  const bioY = h - 38;

  const renderOrbs = (count: number, y: number): string =>
    Array.from({ length: count })
      .map((_, idx) => `    <circle cx="${16 + idx * 10}" cy="${y - 3}" r="4" fill="${el.orb}" stroke="#ffffff" stroke-width="0.9"/>`)
      .join('\n');

  const holoOverlay = rStyle.holo
    ? `    <rect x="${pad}" y="${pad}" width="${w - pad * 2}" height="${h - pad * 2}" rx="8" fill="url(#${sheenGradId})"/>`
    : '';

  const evoEl = evoLine
    ? `    <text x="12" y="30" fill="${inkMuted}" font-family="system-ui,sans-serif" font-size="6.4" font-style="italic" font-weight="700">${evoLine}</text>\n`
    : '';

  const body = `    <rect width="${w}" height="${h}" rx="12" fill="url(#${frameGradId})"/>
    <rect x="${pad}" y="${pad}" width="${w - pad * 2}" height="${h - pad * 2}" rx="8" fill="url(#${bodyGradId})"/>
    <rect x="10" y="10" width="40" height="12" rx="6" fill="#ffffff" fill-opacity="0.92"/>
    <text x="30" y="18.5" text-anchor="middle" fill="#1e293b" font-family="system-ui,sans-serif" font-size="6.5" font-weight="900">${rStyle.stageLabel}</text>
    <text x="54" y="19.5" fill="${ink}" font-family="system-ui,sans-serif" font-size="9.5" font-weight="900">${displayName}</text>
    <text x="${w - 25}" y="19.5" text-anchor="end" fill="${ink}" font-family="system-ui,sans-serif" font-size="8.6" font-weight="900">HP ${hp}</text>
    <circle cx="${w - 15}" cy="16" r="6.5" fill="${el.orb}" stroke="#ffffff" stroke-width="1"/>
    <text x="${w - 15}" y="19" text-anchor="middle" fill="${el.orbInk}" font-family="system-ui,sans-serif" font-size="7.5" font-weight="900">${el.symbol}</text>
${evoEl}    <rect x="${artX}" y="${artY}" width="${artW}" height="${artH}" rx="5" fill="url(#${artGradId})" stroke="#e2e8f0" stroke-width="2"/>
    <circle cx="${cx}" cy="${artCy}" r="24" fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="1.8"/>
    <circle cx="${cx}" cy="${artCy}" r="16" fill="#ffffff" fill-opacity="0.95"/>
    <text x="${cx}" y="${artCy + 5}" text-anchor="middle" fill="#0f172a" font-family="system-ui,sans-serif" font-size="13" font-weight="900">${initials}</text>
    <rect x="${artX}" y="${stripY}" width="${artW}" height="11" rx="3" fill="${isDarkBody ? 'rgba(0,0,0,0.40)' : 'rgba(255,255,255,0.72)'}"/>
    <text x="${cx}" y="${stripY + 8}" text-anchor="middle" fill="${isDarkBody ? '#ffffff' : '#1e293b'}" font-family="system-ui,sans-serif" font-size="6.8" font-weight="800">${serial} · ${el.label} · ${entry.currentScore} pts</text>
${renderOrbs(atk1Cost, atk1Y)}
    <text x="${18 + atk1Cost * 10}" y="${atk1Y}" fill="${ink}" font-family="system-ui,sans-serif" font-size="8.6" font-weight="800">${atk1Name}</text>
    <text x="${w - 12}" y="${atk1Y}" text-anchor="end" fill="${ink}" font-family="system-ui,sans-serif" font-size="9.2" font-weight="900">${atk1Dmg}</text>
    <line x1="12" y1="${atk1Y + 6}" x2="${w - 12}" y2="${atk1Y + 6}" stroke="${ink}" stroke-opacity="0.16" stroke-width="0.9"/>
${renderOrbs(atk2Cost, atk2Y)}
    <text x="${18 + atk2Cost * 10}" y="${atk2Y}" fill="${ink}" font-family="system-ui,sans-serif" font-size="8.6" font-weight="800">${atk2Name}</text>
    <text x="${w - 12}" y="${atk2Y}" text-anchor="end" fill="${ink}" font-family="system-ui,sans-serif" font-size="9.2" font-weight="900">${atk2Dmg}</text>
    <rect x="${artX}" y="${bioY}" width="${artW}" height="16" rx="3" fill="${isDarkBody ? 'rgba(0,0,0,0.34)' : 'rgba(255,255,255,0.52)'}" stroke="${ink}" stroke-opacity="0.22" stroke-width="0.8"/>
    <text x="${cx}" y="${bioY + 10.5}" text-anchor="middle" fill="${ink}" font-family="system-ui,sans-serif" font-size="6.3" font-style="italic">${bioLine}</text>
    <text x="12" y="${h - 9}" fill="${inkMuted}" font-family="system-ui,sans-serif" font-size="7" font-weight="800">${serial} · ${rStyle.label}</text>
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
 * Generates a compact, minimalist "chibi" Pokémon card SVG (88x116) for dense README contributor grids.
 * Camo-safe: zero external images, zero scripts, high-contrast initials medallion + rarity frame.
 */
export function renderChibiCardSvg(entry: ContributorEntry, _theme: SvgTheme = 'dark'): string {
  const w = 88;
  const h = 116;
  const rStyle = RARITY_STYLE[entry.highestRarity];
  const latest = entry.cards[entry.cards.length - 1];
  const elKey: ElementType = latest?.type ?? 'colorless';
  const el = ELEMENT_STYLE[elKey];

  const isGold = entry.highestRarity === 'gold';
  const isDarkBody = rStyle.fullArt || elKey === 'darkness';
  const bodyA = isGold ? '#855808' : rStyle.fullArt ? el.artB : el.bodyA;
  const bodyB = isGold ? '#2e1c02' : rStyle.fullArt ? '#090d18' : el.bodyB;
  const ink = isGold ? '#fef9c3' : rStyle.fullArt ? '#ffffff' : el.ink;
  const pillBg = isDarkBody ? 'rgba(0,0,0,0.42)' : 'rgba(255,255,255,0.78)';
  const pillInk = isDarkBody ? '#ffffff' : '#0f172a';

  const rawName = entry.login || entry.name || 'dev';
  const shortName = escapeXml(rawName.length > 10 ? `${rawName.slice(0, 9)}…` : rawName);
  const initials = escapeXml(rawName.slice(0, 2).toUpperCase());
  const serial = latest ? `#${String(latest.serial).padStart(3, '0')}` : '#001';
  const subLabel = escapeXml(`${rStyle.label} · ${entry.currentScore}`);

  const holoOverlay = rStyle.holo
    ? `  <rect x="4" y="4" width="${w - 8}" height="${h - 8}" rx="8" fill="url(#chibi-sheen)"/>\n`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeXml(entry.name || entry.login)} · ${entry.highestRarity.toUpperCase()} · ${entry.currentScore} pts">
  <defs>
    <linearGradient id="chibi-frame" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${rStyle.borderStart}"/>
      <stop offset="50%" stop-color="${rStyle.borderMid}"/>
      <stop offset="100%" stop-color="${rStyle.borderEnd}"/>
    </linearGradient>
    <linearGradient id="chibi-body" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bodyA}"/>
      <stop offset="100%" stop-color="${bodyB}"/>
    </linearGradient>
    <linearGradient id="chibi-art" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${el.artA}"/>
      <stop offset="100%" stop-color="${el.artB}"/>
    </linearGradient>
    <linearGradient id="chibi-sheen" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="45%" stop-color="#ffffff" stop-opacity="0.26"/>
      <stop offset="55%" stop-color="#ffffff" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" rx="11" fill="url(#chibi-frame)"/>
  <rect x="4" y="4" width="${w - 8}" height="${h - 8}" rx="8" fill="url(#chibi-body)"/>
  <text x="9" y="15.5" fill="${ink}" font-family="system-ui,sans-serif" font-size="7.2" font-weight="900">${rStyle.pips}</text>
  <text x="64" y="15" text-anchor="end" fill="${ink}" fill-opacity="0.78" font-family="system-ui,sans-serif" font-size="6.4" font-weight="800">${serial}</text>
  <circle cx="74" cy="12.5" r="5.5" fill="${el.orb}" stroke="#ffffff" stroke-width="0.9"/>
  <text x="74" y="15" text-anchor="middle" fill="${el.orbInk}" font-family="system-ui,sans-serif" font-size="6.4" font-weight="900">${el.symbol}</text>
  <rect x="9" y="21" width="${w - 18}" height="52" rx="7" fill="url(#chibi-art)" stroke="#ffffff" stroke-opacity="0.7" stroke-width="1.5"/>
  <circle cx="20" cy="30" r="1.4" fill="#ffffff" fill-opacity="0.55"/>
  <circle cx="68" cy="34" r="1.1" fill="#ffffff" fill-opacity="0.45"/>
  <circle cx="63" cy="64" r="1.3" fill="#ffffff" fill-opacity="0.4"/>
  <circle cx="44" cy="47" r="19" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="1.4"/>
  <circle cx="44" cy="47" r="14.5" fill="#ffffff" fill-opacity="0.96"/>
  <text x="44" y="52" text-anchor="middle" fill="#0f172a" font-family="system-ui,sans-serif" font-size="13" font-weight="900">${initials}</text>
  <text x="44" y="88" text-anchor="middle" fill="${ink}" font-family="system-ui,sans-serif" font-size="9.2" font-weight="900">${shortName}</text>
  <rect x="9" y="94" width="${w - 18}" height="13" rx="6.5" fill="${pillBg}"/>
  <text x="44" y="102.8" text-anchor="middle" fill="${pillInk}" font-family="system-ui,sans-serif" font-size="6.6" font-weight="800">${subLabel}</text>
${holoOverlay}</svg>`;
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
