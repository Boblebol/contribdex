import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PokedexState } from '../types.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TEMPLATE_DIR = join(__dirname, '..', 'template');

export function escapeJsonForHtml(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function renderHtmlBundle(state: PokedexState): string {
  const html = readFileSync(join(TEMPLATE_DIR, 'index.html'), 'utf8');
  const css = readFileSync(join(TEMPLATE_DIR, 'cards.css'), 'utf8');
  const js = readFileSync(join(TEMPLATE_DIR, 'app.js'), 'utf8');
  const safeJson = escapeJsonForHtml(state);

  return html
    .replace('/* CONTRIBDEX_CSS */', css)
    .replace('/* CONTRIBDEX_DATA */', safeJson)
    .replace('/* CONTRIBDEX_JS */', js);
}
