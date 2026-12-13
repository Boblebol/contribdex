import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDemoState } from '../demo.js';
import { renderHtmlBundle } from '../renderer/html.js';
import { ELEMENT_STYLE, RARITY_STYLE } from '../renderer/palette.js';

function relativeLuminance(hex: string): number {
  const parts = hex.replace('#', '').match(/.{2}/g);
  if (!parts || parts.length !== 3) {
    assert.fail(`Invalid hex color: ${hex}`);
  }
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
    const html = renderHtmlBundle(buildDemoState());

    for (const marker of [
      '/* CONTRIBDEX_CSS */',
      '/* CONTRIBDEX_DATA */',
      '/* CONTRIBDEX_JS */',
      '/* CONTRIBDEX_PALETTE */',
    ]) {
      assert.equal(html.includes(marker), false, `Unresolved placeholder found: ${marker}`);
    }

    const scriptMatch = html.match(/<script id="contribdex-runtime">([\s\S]*?)<\/script>\s*<\/body>/);
    if (!scriptMatch || !scriptMatch[1]) {
      assert.fail('Inline runtime <script> must be present');
    }
    // Throws SyntaxError if any concatenated JS module is malformed
    assert.doesNotThrow(() => new Function(scriptMatch[1]));
  });

  it('includes Apple HIG, Emil Kowalski motion, flip 3D, official TCG layout, and a11y primitives', () => {
    const html = renderHtmlBundle(buildDemoState());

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

  it('enforces WCAG AA contrast (>= 4.5:1) across all 10 card element palettes and monochrome SVG icons', () => {
    for (const [element, style] of Object.entries(ELEMENT_STYLE)) {
      const rA = contrastRatio(style.ink, style.bodyA);
      const rB = contrastRatio(style.ink, style.bodyB);
      const rOrb = contrastRatio(style.orbInk, style.orb);
      const rFullArt = contrastRatio('#ffffff', style.artB);
      assert.ok(rA >= 4.5, `${element} bodyA contrast ${rA.toFixed(2)} < 4.5`);
      assert.ok(rB >= 4.5, `${element} bodyB contrast ${rB.toFixed(2)} < 4.5`);
      assert.ok(rOrb >= 4.5, `${element} orb contrast ${rOrb.toFixed(2)} < 4.5`);
      assert.ok(rFullArt >= 4.5, `${element} fullArt artB contrast ${rFullArt.toFixed(2)} < 4.5`);
      assert.ok(style.iconPath.length > 8, `${element} must define an SVG iconPath`);
    }
    for (const [rarity, style] of Object.entries(RARITY_STYLE)) {
      assert.equal(/[👑⚡🔥💧]/.test(style.pips), false, `${rarity} pips must not use color emojis`);
    }
  });

  it('enforces WCAG AA contrast (>= 4.5:1) on --accent vs --on-accent across all theme presets', () => {
    const tokensCss = readFileSync(join(process.cwd(), 'src', 'template', 'css', 'tokens.css'), 'utf8');
    const blocks = [...tokensCss.matchAll(/([^{}]+)\{([^{}]+)\}/g)];
    let checked = 0;
    for (const [, selector, body] of blocks) {
      const accent = body.match(/--accent:\s*(#[0-9a-fA-F]{6})\s*;/)?.[1];
      const onAccent = body.match(/--on-accent:\s*(#[0-9a-fA-F]{6})\s*;/)?.[1];
      if (accent && onAccent) {
        const ratio = contrastRatio(accent, onAccent);
        assert.ok(
          ratio >= 4.5,
          `Preset ${selector.trim()} accent (${accent}) vs on-accent (${onAccent}) contrast ${ratio.toFixed(2)} < 4.5`,
        );
        checked += 1;
      }
    }
    assert.ok(checked >= 12, `Expected >= 12 light/dark preset blocks checked, got ${checked}`);
    assert.match(tokensCss, /--radius-card:/);
    assert.ok(
      tokensCss.indexOf('html[data-theme="dark"]') < tokensCss.indexOf('html[data-preset="collector"]'),
      'Base dark theme must precede preset overrides in cascade',
    );
  });
});
