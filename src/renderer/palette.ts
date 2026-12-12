import { ElementType, Rarity } from '../types.js';

export interface RarityStyle {
  label: string;
  stageLabel: string;
  pips: string;
  borderStart: string;
  borderMid: string;
  borderEnd: string;
  accent: string;
  frame: string;
  holo: boolean;
  fullArt: boolean;
}

export interface ElementStyle {
  label: string;
  symbol: string;
  bodyA: string;
  bodyB: string;
  ink: string;
  artA: string;
  artB: string;
  orb: string;
  orbInk: string;
}

export const RARITY_STYLE: Record<Rarity, RarityStyle> = {
  common: {
    label: 'COMMON',
    stageLabel: 'BASIC',
    pips: '◆',
    borderStart: '#e5e9f0',
    borderMid: '#c4ccd8',
    borderEnd: '#d8dee8',
    accent: '#64748b',
    frame: '#cfd7e2',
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
    frame: '#93c5fd',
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
    frame: '#c084fc',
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
    frame: '#f43f5e',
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
    frame: '#eab308',
    holo: true,
    fullArt: true,
  },
};

export const ELEMENT_STYLE: Record<ElementType, ElementStyle> = {
  lightning: { label: 'Lightning', symbol: '⚡', bodyA: '#fff26b', bodyB: '#f0b60c', ink: '#2a2003', artA: '#facc15', artB: '#713f12', orb: '#eab308', orbInk: '#1f1700' },
  fire:      { label: 'Fire',      symbol: '🔥', bodyA: '#ff9c5c', bodyB: '#d93f22', ink: '#240a04', artA: '#f97316', artB: '#7c1d12', orb: '#ea580c', orbInk: '#ffffff' },
  water:     { label: 'Water',     symbol: '💧', bodyA: '#86deff', bodyB: '#2589cc', ink: '#071e32', artA: '#38bdf8', artB: '#0c4a6e', orb: '#0284c7', orbInk: '#ffffff' },
  metal:     { label: 'Metal',     symbol: '⚙',  bodyA: '#dce3ea', bodyB: '#8b98a6', ink: '#141c24', artA: '#94a3b8', artB: '#1e293b', orb: '#64748b', orbInk: '#ffffff' },
  psychic:   { label: 'Psychic',   symbol: '✦',  bodyA: '#dca0e6', bodyB: '#924ca6', ink: '#240c2b', artA: '#a855f7', artB: '#3b0764', orb: '#9333ea', orbInk: '#ffffff' },
  fighting:  { label: 'Fighting',  symbol: '★',  bodyA: '#ebb162', bodyB: '#b45b1a', ink: '#261104', artA: '#d97706', artB: '#5c240a', orb: '#c2410c', orbInk: '#ffffff' },
  darkness:  { label: 'Darkness',  symbol: '☾',  bodyA: '#5f738a', bodyB: '#263445', ink: '#f8fafc', artA: '#334155', artB: '#0f172a', orb: '#1e293b', orbInk: '#f8fafc' },
  dragon:    { label: 'Dragon',    symbol: '❖',  bodyA: '#dfbe6f', bodyB: '#8e7328', ink: '#241b05', artA: '#ca8a04', artB: '#3f340e', orb: '#a16207', orbInk: '#fef9c3' },
  grass:     { label: 'Grass',     symbol: '♣',  bodyA: '#b8ea6f', bodyB: '#6ab52f', ink: '#162909', artA: '#4cb848', artB: '#165b28', orb: '#16a34a', orbInk: '#ffffff' },
  colorless: { label: 'Colorless', symbol: '◈',  bodyA: '#f8fafd', bodyB: '#cfd7e3', ink: '#1b2230', artA: '#94a3b8', artB: '#334155', orb: '#cbd5e1', orbInk: '#1e293b' },
};

export const SHARED_PALETTE_PAYLOAD = {
  rarities: RARITY_STYLE,
  elements: ELEMENT_STYLE,
};
