import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ContribDexConfig, ElementType } from './types.js';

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
  const candidates = explicitPath
    ? [explicitPath]
    : DEFAULT_CONFIG_CANDIDATES.map((rel) => join(cwd, rel));

  for (const candidate of candidates) {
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
    normalized.attacks = raw.attacks;
  }

  if (raw.thresholds && typeof raw.thresholds === 'object') {
    normalized.thresholds = raw.thresholds;
  }

  return normalized;
}
