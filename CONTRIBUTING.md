# 🃏 Contributing to ContribDex

Welcome! Every merged contribution automatically unlocks or levels up your own 3D holographic card in this repository's live binder — from **Common** all the way to **Gold Secret**.

> [!TIP]
> When you open a Pull Request, the **ContribDex PR Delta Comment** bot will automatically preview any new or evolved cards unlocked by your changes.

---

## ⚡ Quick Setup

**Requirements:** Node.js `>= 20` and Git. Zero runtime dependencies.

```bash
git clone https://github.com/Boblebol/contribdex.git
cd contribdex
npm ci
npm run typecheck
npm test
```

### Live Local Preview

Test any visual, CSS shader, or SVG card change offline with all 5 rarities in seconds:

```bash
npm run build
node dist-cli/cli.js demo /tmp/contribdex-demo
open /tmp/contribdex-demo/index.html   # Linux: xdg-open /tmp/contribdex-demo/index.html
```

Or run against this repo's real Git history (including `--no-binder` minimal mode):

```bash
node dist-cli/cli.js generate --provider git --out /tmp/cdx-out --state /tmp/cdx-out/contribdex.json --readme-mode chibi
```

---

## 🗺️ Project Layout

| Path | Responsibility |
| :--- | :--- |
| `src/cli.ts` | CLI entry point (`generate`, `render`, `init`, `demo`, `--help`, `--version`) |
| `src/config.ts` | `.contribdex/config.yml` & `.json` loader + validation |
| `src/providers/` | Git-agnostic (`git log --numstat`) + GitHub & GitLab API enrichment |
| `src/engine/` | Scoring, rarity tiers (`common` → `gold`), card builder, append-only lineage |
| `src/renderer/` | Static Camo-safe SVGs (`chibi`, `badges`, `preview`), README injector, HTML binder |
| `src/template/` | Self-contained 3D holographic binder UI (`index.html`, CSS tokens/shaders, JS physics) |
| `src/test/` | Native `node:test` suite (engine, CLI, WCAG AA contrast, README contracts) |

---

## 🛡️ Golden Rules

Before writing code, keep these four invariants in mind:

1. **Zero runtime dependencies** — Only Node.js built-in modules (`node:fs`, `node:path`, `node:crypto`, `node:child_process`, native `fetch`) are allowed in `src/`. No third-party packages in `dependencies`.
2. **Append-only card lineage** — Contributors never lose earlier editions when they level up. Keep `.contribdex/contribdex.json` backwards-compatible.
3. **WCAG AA contrast & Camo-safe SVGs** — All theme presets and element palettes must pass automated contrast checks, and README SVGs must render cleanly without `<script>` or external assets.
4. **100% original assets** — Never copy trademarked icons, names, moves, or artwork from third-party franchises. All icons, shaders, and card labels stay original.

---

## 🌿 Git Workflow & Branch Policy

`main` is protected: external contributions go through **fork → feature branch → Pull Request**, and require passing CI checks + `@Boblebol` review before merge.

1. Fork the repo and branch from `main`:
   ```bash
   git checkout -b feat/short-description   # or fix/..., docs/..., refactor/...
   ```
2. Keep commits atomic and follow [Conventional Commits](https://www.conventionalcommits.org/):
   - `feat(renderer): add custom foil angle option`
   - `fix(cli): handle empty git history gracefully`
   - `docs(readme): clarify minimal --no-binder workflow`
   - `test(engine): cover tie-breaking on equal score`
3. Run all local quality gates before pushing:
   ```bash
   npm run typecheck
   npm test
   ```
   The test suite validates TypeScript types, scoring & lineage non-regression, CLI/config parsing, README/chibi contracts, and WCAG AA contrast ratios across every preset and element palette.

---

## 📬 Opening a Pull Request

- Keep PRs focused on a single feature or fix.
- Fill out the PR template checklist.
- For UI, CSS shader, or SVG changes, attach a screenshot or short clip of the 3D card / chibi output.
- Do **not** manually edit generated `.contribdex/` artifacts unless the PR explicitly updates the renderer output — CI refreshes the binder automatically on `main`.

---

## 🐛 Reporting Bugs & Suggesting Features

Use the structured templates on [GitHub Issues](https://github.com/Boblebol/contribdex/issues/new/choose):

- **Bug report**: include Node.js version, OS / CI runner, exact CLI command or workflow YAML, and expected vs. actual output.
- **Feature request**: describe the use case and why it fits ContribDex's zero-dependency, static-first design.
- **Security issue**: please follow [`SECURITY.md`](./SECURITY.md) instead of opening a public issue.

---

## 🤝 Code of Conduct

This project follows the [Contributor Covenant](./CODE_OF_CONDUCT.md). Be constructive, respectful, and kind.
