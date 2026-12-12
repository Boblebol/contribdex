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
  weakness: ElementType;
  retreat: number;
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
    stageLabel: 'STAGE 2',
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
  lightning: { label: 'Lightning', symbol: '⚡', weakness: 'fighting',  retreat: 1, bodyA: '#fff26b', bodyB: '#f0b60c', ink: '#1f1600', artA: '#facc15', artB: '#713f12', orb: '#eab308', orbInk: '#1f1600' },
  fire:      { label: 'Fire',      symbol: '🔥', weakness: 'water',     retreat: 2, bodyA: '#ffa468', bodyB: '#ea5d3b', ink: '#1a0602', artA: '#f97316', artB: '#7c1d12', orb: '#c2410c', orbInk: '#ffffff' },
  water:     { label: 'Water',     symbol: '💧', weakness: 'lightning', retreat: 1, bodyA: '#8de1ff', bodyB: '#47a3e0', ink: '#041726', artA: '#38bdf8', artB: '#0c4a6e', orb: '#0369a1', orbInk: '#ffffff' },
  metal:     { label: 'Metal',     symbol: '⚙',  weakness: 'fire',      retreat: 2, bodyA: '#dce3ea', bodyB: '#9aa7b4', ink: '#10171f', artA: '#94a3b8', artB: '#1e293b', orb: '#475569', orbInk: '#ffffff' },
  psychic:   { label: 'Psychic',   symbol: '✦',  weakness: 'darkness',  retreat: 1, bodyA: '#e4b2ec', bodyB: '#b574c9', ink: '#1c0722', artA: '#a855f7', artB: '#3b0764', orb: '#7e22ce', orbInk: '#ffffff' },
  fighting:  { label: 'Fighting',  symbol: '★',  weakness: 'psychic',   retreat: 2, bodyA: '#f0bc74', bodyB: '#d17c38', ink: '#1c0c02', artA: '#d97706', artB: '#5c240a', orb: '#b45309', orbInk: '#ffffff' },
  darkness:  { label: 'Darkness',  symbol: '☾',  weakness: 'grass',     retreat: 1, bodyA: '#4e6177', bodyB: '#222f3f', ink: '#f8fafc', artA: '#334155', artB: '#0f172a', orb: '#1e293b', orbInk: '#f8fafc' },
  dragon:    { label: 'Dragon',    symbol: '❖',  weakness: 'dragon',    retreat: 2, bodyA: '#e6c87e', bodyB: '#b59442', ink: '#1c1403', artA: '#ca8a04', artB: '#3f340e', orb: '#854d0e', orbInk: '#fef9c3' },
  grass:     { label: 'Grass',     symbol: '♣',  weakness: 'fire',      retreat: 1, bodyA: '#b8ea6f', bodyB: '#74bf39', ink: '#102106', artA: '#4cb848', artB: '#165b28', orb: '#15803d', orbInk: '#ffffff' },
  colorless: { label: 'Colorless', symbol: '◈',  weakness: 'fighting',  retreat: 1, bodyA: '#f8fafd', bodyB: '#cfd7e3', ink: '#141a26', artA: '#94a3b8', artB: '#334155', orb: '#cbd5e1', orbInk: '#141a26' },
};

export const SHARED_PALETTE_PAYLOAD = {
  rarities: RARITY_STYLE,
  elements: ELEMENT_STYLE,
};
