import { ContributorEntry, PokedexState, Rarity } from '../types.js';

export type SvgTheme = 'dark' | 'light';

const RARITY_COLOR: Record<Rarity, string> = {
  common: '#94a3b8',
  holo: '#3b82f6',
  v: '#a855f7',
  vmax: '#f43f5e',
  gold: '#eab308',
};

const PALETTE: Record<
  SvgTheme,
  {
    bg: string;
    cardBg: string;
    borderEmpty: string;
    title: string;
    subtitle: string;
    meta: string;
    initialsText: string;
  }
> = {
  dark: {
    bg: '#0b0e17',
    cardBg: '#1e293b',
    borderEmpty: '#334155',
    title: '#f8fafc',
    subtitle: '#cbd5e1',
    meta: '#94a3b8',
    initialsText: '#0f172a',
  },
  light: {
    bg: '#f8fafc',
    cardBg: '#ffffff',
    borderEmpty: '#cbd5e1',
    title: '#0f172a',
    subtitle: '#334155',
    meta: '#64748b',
    initialsText: '#ffffff',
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

/**
 * Generates a GitHub Camo CSP-safe SVG preview (no external image URLs).
 * Supports dual themes ('dark' | 'light') for <picture> README embeds.
 */
export function renderReadmeSvg(state: PokedexState, theme: SvgTheme = 'dark'): string {
  const palette = PALETTE[theme];
  const top = Object.values(state.contributors)
    .sort((a, b) => b.currentScore - a.currentScore)
    .slice(0, 5);

  const width = 820;
  const height = 220;

  if (top.length === 0) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" rx="16" fill="${palette.bg}" stroke="${palette.borderEmpty}" stroke-width="2"/>
  <text x="${width / 2}" y="${height / 2 - 6}" text-anchor="middle" fill="${palette.title}" font-family="system-ui,sans-serif" font-size="20" font-weight="700">ContribDex · ${escapeXml(state.repo.fullName)}</text>
  <text x="${width / 2}" y="${height / 2 + 22}" text-anchor="middle" fill="${palette.meta}" font-family="system-ui,sans-serif" font-size="14">Aucun contributeur classé pour le moment</text>
</svg>`;
  }

  const cardW = 136;
  const cardH = 180;
  const gap = 16;
  const totalW = top.length * cardW + (top.length - 1) * gap;
  const startX = (width - totalW) / 2;

  const cardsSvg = top
    .map((c: ContributorEntry, i: number) => {
      const x = startX + i * (cardW + gap);
      const y = 20;
      const border = RARITY_COLOR[c.highestRarity];
      const initials = escapeXml((c.login || '?').slice(0, 2).toUpperCase());
      const name = escapeXml((c.name || c.login).slice(0, 14));
      const latest = c.cards[c.cards.length - 1];
      const serial = latest ? `#${String(latest.serial).padStart(3, '0')}` : '#001';

      return `  <g transform="translate(${x}, ${y})">
    <rect width="${cardW}" height="${cardH}" rx="12" fill="${palette.cardBg}" stroke="${border}" stroke-width="3"/>
    <text x="10" y="22" fill="${palette.title}" font-family="system-ui,sans-serif" font-size="11" font-weight="700">${name}</text>
    <circle cx="${cardW / 2}" cy="76" r="28" fill="${border}"/>
    <text x="${cardW / 2}" y="83" text-anchor="middle" fill="${palette.initialsText}" font-family="system-ui,sans-serif" font-size="18" font-weight="800">${initials}</text>
    <text x="${cardW / 2}" y="132" text-anchor="middle" fill="${palette.subtitle}" font-family="system-ui,sans-serif" font-size="11">${c.highestRarity.toUpperCase()} · ${c.currentScore} pts</text>
    <text x="${cardW / 2}" y="156" text-anchor="middle" fill="${palette.meta}" font-family="system-ui,sans-serif" font-size="10">${serial} · ×${c.cards.length}</text>
  </g>`;
    })
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" rx="16" fill="${palette.bg}" stroke="${palette.borderEmpty}" stroke-width="1"/>
${cardsSvg}
</svg>`;
}
