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
  iconPath: string;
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
    stageLabel: 'CORE',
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
    stageLabel: 'HOLO',
    pips: '◆◆',
    borderStart: '#bae6fd',
    borderMid: '#f5d0fe',
    borderEnd: '#fde68a',
    accent: '#0284c7',
    frame: '#93c5fd',
    holo: true,
    fullArt: false,
  },
  prism: {
    label: 'PRISM',
    stageLabel: 'PRISM',
    pips: '★',
    borderStart: '#67e8f9',
    borderMid: '#c084fc',
    borderEnd: '#f472b6',
    accent: '#a855f7',
    frame: '#c084fc',
    holo: true,
    fullArt: true,
  },
  apex: {
    label: 'APEX',
    stageLabel: 'APEX',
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
    stageLabel: 'CROWN',
    pips: '★★★',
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
  lightning: { label: 'Lightning', symbol: 'Z', iconPath: 'M9.5 1.5L3.5 9h4l-1 5.5 6-7.5h-4l1-5.5z', weakness: 'fighting',  retreat: 1, bodyA: '#fff26b', bodyB: '#f0b60c', ink: '#1f1600', artA: '#facc15', artB: '#713f12', orb: '#eab308', orbInk: '#1f1600' },
  fire:      { label: 'Fire',      symbol: 'F', iconPath: 'M8 1.5c1.5 2.5 4.5 4.2 4.5 7.5a4.5 4.5 0 1 1-9 0c0-2 1.2-3.8 2.2-5 0 1.4.8 2.2 1.5 2.2C7.2 4.5 7.5 2.8 8 1.5z', weakness: 'water',     retreat: 2, bodyA: '#ffa468', bodyB: '#ea5d3b', ink: '#1a0602', artA: '#f97316', artB: '#7c1d12', orb: '#c2410c', orbInk: '#ffffff' },
  water:     { label: 'Water',     symbol: 'W', iconPath: 'M8 1.8C8 1.8 3.2 7 3.2 10.2a4.8 4.8 0 1 0 9.6 0C12.8 7 8 1.8 8 1.8z', weakness: 'lightning', retreat: 1, bodyA: '#8de1ff', bodyB: '#47a3e0', ink: '#041726', artA: '#38bdf8', artB: '#0c4a6e', orb: '#0369a1', orbInk: '#ffffff' },
  metal:     { label: 'Metal',     symbol: 'M', iconPath: 'M8 2.2l5 2.9v5.8L8 13.8 3 10.9V5.1L8 2.2zm0 3.2a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2z', weakness: 'fire',      retreat: 2, bodyA: '#dce3ea', bodyB: '#9aa7b4', ink: '#10171f', artA: '#94a3b8', artB: '#1e293b', orb: '#475569', orbInk: '#ffffff' },
  psychic:   { label: 'Psychic',   symbol: 'P', iconPath: 'M8 2.5C4.5 2.5 2 8 2 8s2.5 5.5 6 5.5S14 8 14 8s-2.5-5.5-6-5.5zm0 8a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z', weakness: 'darkness',  retreat: 1, bodyA: '#e4b2ec', bodyB: '#b574c9', ink: '#1c0722', artA: '#a855f7', artB: '#3b0764', orb: '#7e22ce', orbInk: '#ffffff' },
  fighting:  { label: 'Fighting',  symbol: 'K', iconPath: 'M4 7.5V5a1 1 0 0 1 2 0v1.5h1V4.5a1 1 0 0 1 2 0v2h1V5a1 1 0 0 1 2 0v4.5a4 4 0 0 1-4 4H7a3 3 0 0 1-3-3v-3z', weakness: 'psychic',   retreat: 2, bodyA: '#f0bc74', bodyB: '#d17c38', ink: '#1c0c02', artA: '#d97706', artB: '#5c240a', orb: '#b45309', orbInk: '#ffffff' },
  darkness:  { label: 'Darkness',  symbol: 'D', iconPath: 'M11.8 10.5A5.2 5.2 0 0 1 5.5 4.2a5.5 5.5 0 1 0 6.3 6.3z', weakness: 'grass',     retreat: 1, bodyA: '#4e6177', bodyB: '#222f3f', ink: '#f8fafc', artA: '#334155', artB: '#0f172a', orb: '#1e293b', orbInk: '#f8fafc' },
  dragon:    { label: 'Dragon',    symbol: 'R', iconPath: 'M8 1.8L13.5 8 8 14.2 2.5 8 8 1.8zm0 3.2L5.3 8 8 11l2.7-3L8 5z', weakness: 'dragon',    retreat: 2, bodyA: '#e6c87e', bodyB: '#b59442', ink: '#1c1403', artA: '#ca8a04', artB: '#3f340e', orb: '#854d0e', orbInk: '#fef9c3' },
  grass:     { label: 'Grass',     symbol: 'G', iconPath: 'M13 3C8 3 4 6.2 3.5 11.5c1-.8 2.6-1.4 4.5-1.5 3.5-.2 5.5-2.8 5-7zM3 13l4.5-4.5', weakness: 'fire',      retreat: 1, bodyA: '#b8ea6f', bodyB: '#74bf39', ink: '#102106', artA: '#4cb848', artB: '#165b28', orb: '#15803d', orbInk: '#ffffff' },
  colorless: { label: 'Colorless', symbol: 'C', iconPath: 'M8 2l1.6 4.4L14 8l-4.4 1.6L8 14l-1.6-4.4L2 8l4.4-1.6L8 2z', weakness: 'fighting',  retreat: 1, bodyA: '#f8fafd', bodyB: '#cfd7e3', ink: '#141a26', artA: '#94a3b8', artB: '#334155', orb: '#cbd5e1', orbInk: '#141a26' },
};

export const SHARED_PALETTE_PAYLOAD = {
  rarities: RARITY_STYLE,
  elements: ELEMENT_STYLE,
};
