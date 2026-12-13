# Contributing to ContribDex

Thank you for your interest in **ContribDex**! Every merged contribution unlocks or evolves your own collectible card in the repository binder.

## Quick Setup

**Requirements:** Node.js `>= 20` and Git.

```bash
git clone https://github.com/Boblebol/contribdex.git
cd contribdex
npm ci
npm run typecheck
npm test
```

## Development Workflow

1. Fork the repository and create a branch from `main` (`feat/...`, `fix/...`, or `docs/...`).
2. Keep **zero runtime dependencies** — only Node.js built-in modules (`node:fs`, `node:crypto`, `node:util`, native `fetch`) are allowed in `src/`.
3. Preview your UI changes locally with the offline 5-rarity demo:
   ```bash
   npm run build
   node dist-cli/cli.js demo /tmp/contribdex-demo
   open /tmp/contribdex-demo/index.html
   ```
4. Ensure all quality gates pass before opening a Pull Request:
   ```bash
   npm run typecheck
   npm test
   ```
   The test suite automatically validates TypeScript types, engine scoring, lineage non-regression, CLI/config parsing, and WCAG AA contrast ratios across all theme presets and element palettes.
5. Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`).

## Opening a Pull Request

- Keep PRs focused and small.
- Include screenshots or a short clip for any visual/CSS changes.
- Once opened, the `ContribDex PR Delta Comment` workflow will automatically preview any new or evolved cards unlocked by your PR.

## Reporting Bugs & Suggesting Features

Open an issue on [GitHub Issues](https://github.com/Boblebol/contribdex/issues) with:
- Node.js version and OS / CI runner
- Exact command or workflow config
- Expected vs. actual behavior
