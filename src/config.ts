import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AttackDefinition, ContribDexConfig, ElementType, Rarity, RarityThresholds } from './types.js';

const VALID_RARITIES: ReadonlySet<Rarity> = new Set<Rarity>(['common', 'holo', 'v', 'vmax', 'gold']);

export const VALID_ELEMENT_TYPES: ReadonlySet<ElementType> = new Set<ElementType>([
  'grass',
  'fire',
  'water',
  'lightning',
  'psychic',
  'fighting',
  'darkness',
  'metal',
  'dragon',
  'colorless',
]);

export function isValidElementType(value: unknown): value is ElementType {
  return typeof value === 'string' && VALID_ELEMENT_TYPES.has(value.toLowerCase() as ElementType);
}

const DEFAULT_CONFIG_CANDIDATES = ['.contribdex/config.json', 'contribdex.config.json'];

/**
 * Loads ContribDex configuration from an explicit path or default project locations.
 * Returns null if no config file exists.
 */
export function loadContribDexConfig(
  explicitPath?: string,
  cwd: string = process.cwd(),
): ContribDexConfig | null {
  if (explicitPath) {
    if (!existsSync(explicitPath)) {
      throw new Error(`ContribDex config file not found: ${explicitPath}`);
    }
    const raw = JSON.parse(readFileSync(explicitPath, 'utf8')) as ContribDexConfig;
    return normalizeConfig(raw);
  }

  for (const rel of DEFAULT_CONFIG_CANDIDATES) {
    const candidate = join(cwd, rel);
    if (!existsSync(candidate)) continue;
    const raw = JSON.parse(readFileSync(candidate, 'utf8')) as ContribDexConfig;
    return normalizeConfig(raw);
  }
  return null;
}

export function normalizeConfig(raw: ContribDexConfig | null | undefined): ContribDexConfig {
  if (!raw || typeof raw !== 'object') return {};

  const normalized: ContribDexConfig = {};

  if (isValidElementType(raw.defaultType)) {
    normalized.defaultType = raw.defaultType.toLowerCase() as ElementType;
  }

  if (raw.types && typeof raw.types === 'object') {
    const types: Record<string, ElementType> = {};
    for (const [k, v] of Object.entries(raw.types)) {
      if (isValidElementType(v)) {
        types[k.trim().toLowerCase()] = v.toLowerCase() as ElementType;
      }
    }
    normalized.types = types;
  }

  if (raw.languageTypes && typeof raw.languageTypes === 'object') {
    const languageTypes: Record<string, ElementType> = {};
    for (const [k, v] of Object.entries(raw.languageTypes)) {
      if (isValidElementType(v)) {
        languageTypes[k.trim().toLowerCase()] = v.toLowerCase() as ElementType;
      }
    }
    normalized.languageTypes = languageTypes;
  }

  if (raw.descriptions && typeof raw.descriptions === 'object') {
    const descriptions: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw.descriptions)) {
      if (typeof v === 'string' && v.trim()) {
        descriptions[k.trim().toLowerCase()] = v.trim();
      }
    }
    normalized.descriptions = descriptions;
  }

  if (raw.attacks && typeof raw.attacks === 'object') {
    const attacks: Partial<Record<ElementType, { fast?: AttackDefinition[]; heavy?: AttackDefinition[] }>> = {};
    const sanitizeList = (list: unknown): AttackDefinition[] | undefined => {
      if (!Array.isArray(list)) return undefined;
      const valid: AttackDefinition[] = [];
      for (const item of list) {
        if (item && typeof item === 'object' && typeof (item as AttackDefinition).name === 'string') {
          const name = (item as AttackDefinition).name.trim();
          if (!name) continue;
          const effect = typeof (item as AttackDefinition).effect === 'string'
            ? (item as AttackDefinition).effect!.trim()
            : '';
          valid.push({ name, effect });
        }
      }
      return valid.length > 0 ? valid : undefined;
    };

    for (const [k, v] of Object.entries(raw.attacks)) {
      if (!isValidElementType(k) || !v || typeof v !== 'object') continue;
      const fast = sanitizeList((v as { fast?: unknown }).fast);
      const heavy = sanitizeList((v as { heavy?: unknown }).heavy);
      if (fast || heavy) {
        attacks[k.toLowerCase() as ElementType] = {
          ...(fast ? { fast } : {}),
          ...(heavy ? { heavy } : {}),
        };
      }
    }
    if (Object.keys(attacks).length > 0) {
      normalized.attacks = attacks;
    }
  }

  if (raw.thresholds && typeof raw.thresholds === 'object') {
    const thresholds: Partial<RarityThresholds> = {};
    for (const [k, v] of Object.entries(raw.thresholds)) {
      const key = k.trim().toLowerCase() as Rarity;
      if (VALID_RARITIES.has(key) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
        thresholds[key] = Math.round(v);
      }
    }
    if (Object.keys(thresholds).length > 0) {
      normalized.thresholds = thresholds;
    }
  }

  return normalized;
}
