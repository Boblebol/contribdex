import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildDemoPokedexState } from '../demo.js';
import { renderHtmlBundle } from '../renderer/html.js';
import { ELEMENT_STYLE } from '../renderer/palette.js';

function relativeLuminance(hex: string): number {
  const parts = hex.replace('#', '').match(/.{2}/g);
  assert.ok(parts && parts.length === 3, `Invalid hex color: ${hex}`);
  const [r, g, b] = parts.map((p) => {
    const c = parseInt(p, 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const la = relativeLuminance(hexA);
  const lb = relativeLuminance(hexB);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

describe('Template & UI Quality Gate (Apple HIG / Emil Kowalski / WCAG AA)', () => {
  it('renders a syntactically valid JS bundle with zero unresolved template placeholders', () => {
    const html = renderHtmlBundle(buildDemoPokedexState());

    for (const marker of [
      '/* CONTRIBDEX_CSS */',
      '/* CONTRIBDEX_DATA */',
      '/* CONTRIBDEX_JS */',
      '/* CONTRIBDEX_PALETTE */',
    ]) {
      assert.equal(html.includes(marker), false, `Unresolved placeholder found: ${marker}`);
    }

    const scriptMatch = html.match(/<script id="contribdex-runtime">([\s\S]*?)<\/script>\s*<\/body>/);
    assert.ok(scriptMatch && scriptMatch[1], 'Inline runtime <script> must be present');
    // Throws SyntaxError if any concatenated JS module is malformed
    assert.doesNotThrow(() => new Function(scriptMatch[1]));
  });

  it('includes Apple HIG, Emil Kowalski motion, flip 3D, official TCG layout, and a11y primitives', () => {
    const html = renderHtmlBundle(buildDemoPokedexState());

    assert.match(html, /IntersectionObserver/);
    assert.match(html, /startViewTransition/);
    assert.match(html, /--sheet-drag-progress/);
    assert.match(html, /MAX_VISIBLE_TOASTS/);
    assert.match(html, /id="flip-card-btn"/);
    assert.match(html, /card-flip-scene/);
    assert.match(html, /card-evolves/);
    assert.match(html, /card-wr-bar/);
    assert.match(html, /card-bio-box/);
    assert.match(html, /prefers-reduced-motion:\s*reduce/);
    assert.match(html, /env\(safe-area-inset-bottom/);
    // Simplified controls: only name search + rarity filter, no segmented tabs or sort fab
    assert.equal(html.includes('id="tab-binders"'), false);
    assert.equal(html.includes('id="sort-fab"'), false);
  });

  it('enforces WCAG AA contrast (>= 4.5:1) across all 10 card element palettes', () => {
    for (const [element, style] of Object.entries(ELEMENT_STYLE)) {
      const rA = contrastRatio(style.ink, style.bodyA);
      const rB = contrastRatio(style.ink, style.bodyB);
      const rOrb = contrastRatio(style.orbInk, style.orb);
      assert.ok(rA >= 4.5, `${element} bodyA contrast ${rA.toFixed(2)} < 4.5`);
      assert.ok(rB >= 4.5, `${element} bodyB contrast ${rB.toFixed(2)} < 4.5`);
      assert.ok(rOrb >= 4.5, `${element} orb contrast ${rOrb.toFixed(2)} < 4.5`);
    }
  });
});
