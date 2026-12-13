import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import {
  AttackDefinition,
  ContribDexConfig,
  ElementType,
  ProjectConfig,
  ProjectLink,
  Rarity,
  RarityThresholds,
  ThemeConfig,
  ThemeMode,
  ThemePreset,
} from './types.js';
import { parseSimpleYaml } from './yaml.js';

const VALID_RARITIES: ReadonlySet<Rarity> = new Set<Rarity>(['common', 'holo', 'prism', 'apex', 'gold']);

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

export const VALID_THEME_PRESETS: ReadonlySet<ThemePreset> = new Set<ThemePreset>([
  'apple',
  'collector',
  'midnight',
  'emerald',
  'sunset',
  'mono',
]);

export const VALID_THEME_MODES: ReadonlySet<ThemeMode> = new Set<ThemeMode>(['auto', 'light', 'dark']);

export function isValidElementType(value: unknown): value is ElementType {
  return typeof value === 'string' && VALID_ELEMENT_TYPES.has(value.toLowerCase() as ElementType);
}

export function isValidThemePreset(value: unknown): value is ThemePreset {
  return typeof value === 'string' && VALID_THEME_PRESETS.has(value.toLowerCase() as ThemePreset);
}

const DEFAULT_CONFIG_CANDIDATES = [
  '.contribdex/config.yml',
  '.contribdex/config.yaml',
  '.contribdex/config.json',
  'contribdex.config.yml',
  'contribdex.config.yaml',
  'contribdex.config.json',
];

function parseConfigContent(filePath: string, content: string): ContribDexConfig {
  const ext = extname(filePath).toLowerCase();
  if (ext === '.yml' || ext === '.yaml') {
    return parseSimpleYaml(content) as unknown as ContribDexConfig;
  }
  return JSON.parse(content) as ContribDexConfig;
}

function sanitizeSafeUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return undefined;
}

function sanitizeHexColor(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  return undefined;
}

/**
 * Loads ContribDex configuration from an explicit path or default project locations
 * (.contribdex/config.yml, .yaml, .json, or root contribdex.config.*).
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
    const raw = parseConfigContent(explicitPath, readFileSync(explicitPath, 'utf8'));
    return normalizeConfig(raw);
  }

  for (const rel of DEFAULT_CONFIG_CANDIDATES) {
    const candidate = join(cwd, rel);
    if (!existsSync(candidate)) continue;
    const raw = parseConfigContent(candidate, readFileSync(candidate, 'utf8'));
    return normalizeConfig(raw);
  }
  return null;
}

export function normalizeConfig(raw: ContribDexConfig | null | undefined): ContribDexConfig {
  if (!raw || typeof raw !== 'object') return {};

  const normalized: ContribDexConfig = {};

  const rawTheme: unknown = raw.theme;
  if (typeof rawTheme === 'string' && isValidThemePreset(rawTheme)) {
    normalized.theme = { preset: rawTheme.toLowerCase() as ThemePreset };
  } else if (rawTheme && typeof rawTheme === 'object') {
    const t = rawTheme as ThemeConfig;
    const theme: ThemeConfig = {};
    if (isValidThemePreset(t.preset)) {
      theme.preset = t.preset.toLowerCase() as ThemePreset;
    }
    if (typeof t.mode === 'string' && VALID_THEME_MODES.has(t.mode.toLowerCase() as ThemeMode)) {
      theme.mode = t.mode.toLowerCase() as ThemeMode;
    }
    const accent = sanitizeHexColor(t.accent);
    if (accent) {
      theme.accent = accent;
    }
    if (Object.keys(theme).length > 0) {
      normalized.theme = theme;
    }
  }

  if (raw.project && typeof raw.project === 'object') {
    const project: ProjectConfig = {};
    if (typeof raw.project.name === 'string' && raw.project.name.trim()) {
      project.name = raw.project.name.trim();
    }
    if (typeof raw.project.tagline === 'string' && raw.project.tagline.trim()) {
      project.tagline = raw.project.tagline.trim();
    }
    if (typeof raw.project.description === 'string' && raw.project.description.trim()) {
      project.description = raw.project.description.trim();
    }
    const homepage = sanitizeSafeUrl(raw.project.homepage);
    if (homepage) {
      project.homepage = homepage;
    }
    if (Array.isArray(raw.project.links)) {
      const links: ProjectLink[] = [];
      for (const item of raw.project.links) {
        if (!item || typeof item !== 'object') continue;
        const label = typeof item.label === 'string' ? item.label.trim() : '';
        const url = sanitizeSafeUrl(item.url);
        if (label && url) {
          links.push({ label, url });
        }
      }
      if (links.length > 0) {
        project.links = links.slice(0, 6);
      }
    }
    if (Array.isArray(raw.project.highlights)) {
      const highlights = raw.project.highlights
        .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
        .map((h) => h.trim())
        .slice(0, 6);
      if (highlights.length > 0) {
        project.highlights = highlights;
      }
    }
    if (Object.keys(project).length > 0) {
      normalized.project = project;
    }
  }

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
