---
name: contribdex
description: "Turn any GitHub or GitLab repository's contributors into an interactive, standalone 3D holographic collectible card binder (HTML) with persistent progression lineages, dual-theme README SVGs, deep links, and PR unlock summaries."
license: MIT
metadata:
  version: "1.0"
  author: Boblebol
---

# ContribDex

Generate and maintain a standalone interactive **3D holographic collectible trading card binder** from any GitHub or GitLab repository, inspired by Archify's offline-HTML + typed-JSON workflow.

## Quick Setup Check

```bash
node dist-cli/cli.js doctor
node dist-cli/cli.js demo .contribdex/demo
```

## Core Commands

### 1. Generate from a live repository (auto-detects `git origin`)
```bash
node dist-cli/cli.js generate --out dist --update-readme --pages-url https://<owner>.github.io/<repo>/
```
- Fetches contributors via native `fetch` and/or local `git log --numstat` (`auto`, `git`, `github`, `gitlab`; zero runtime deps).
- Preserves append-only evolution lineages when `--state <path|url>` is passed.
- Outputs: `contribdex.json`, `index.html`, `readme-preview-dark.svg`, `readme-preview-light.svg`.
- Injects a dual-theme `<picture>` block into `README.md` between `<!-- CONTRIBDEX:START -->` and `<!-- CONTRIBDEX:END -->`.

### 2. Render from edited JSON (Agent-in-the-loop workflow)
Modify `contribdex.json` (e.g. custom move names, flavor metrics, curated release tags), then rebuild offline without API calls:
```bash
node dist-cli/cli.js render dist/contribdex.json --out dist
```

### 3. PR / Release Unlock Summary (like `archify-pr`)
Generate a Markdown comment listing newly unlocked cards and rarity upgrades (`Common → Holo → Prism → Apex → Gold`) with direct deep links:
```bash
node dist-cli/cli.js pr --prev prev/contribdex.json --next dist/contribdex.json --pages-url https://<owner>.github.io/<repo>/ --out pr-comment.md
```

## Viewer Runtime Features (`index.html`)

- **Themes**: `?theme=dark` or `?theme=light` (persisted in `localStorage`, toggle in header).
- **Presentation mode**: `?present=1` hides header and filter bar for clean embeds/demos.
- **Deep links**: `#card=<login>&serial=<n>` opens a contributor's card modal directly; `#rarity=apex` or `#q=<query>` pre-filters the binder.
- **Export**: Built-in **🔗 Link** (copy deep link) and **⬇ SVG** (download standalone card SVG) inside the inspection modal.

For complete CLI options, CI templates, and troubleshooting, see [`docs/USAGE.md`](./docs/USAGE.md).
