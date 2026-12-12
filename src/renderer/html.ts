import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PokedexState } from '../types.js';
import { SHARED_PALETTE_PAYLOAD } from './palette.js';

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

const CSS_MODULES = [
  'tokens.css',
  'layout.css',
  'controls.css',
  'cards.css',
  'holo.css',
  'modal.css',
  'motion.css',
];

const JS_MODULES = [
  'state.js',
  'toast.js',
  'sheet.js',
  'holo.js',
  'render.js',
];

export function renderHtmlBundle(state: PokedexState): string {
  const html = readFileSync(join(TEMPLATE_DIR, 'index.html'), 'utf8');
  const css = CSS_MODULES.map((file) =>
    readFileSync(join(TEMPLATE_DIR, 'css', file), 'utf8')
  ).join('\n');
  const jsBody = JS_MODULES.map((file) =>
    readFileSync(join(TEMPLATE_DIR, 'js', file), 'utf8')
  ).join('\n');
  const safePalette = escapeJsonForHtml(SHARED_PALETTE_PAYLOAD);
  const js = `(function () {\n  'use strict';\n${jsBody.replace('/* CONTRIBDEX_PALETTE */', () => safePalette)}\n})();`;
  const safeJson = escapeJsonForHtml(state);

  return html
    .replace('/* CONTRIBDEX_CSS */', () => css)
    .replace('/* CONTRIBDEX_DATA */', () => safeJson)
    .replace('/* CONTRIBDEX_JS */', () => js);
}
