<div align="center">

# 🃏 ContribDex

**Turn your contributor thank-yous into collectible 3D holographic cards.**

<a href="https://boblebol.github.io/contribdex/demo/">
  <img src="./docs/assets/demo-holo.gif" alt="ContribDex 3D holographic contributor card tilting and flipping in browser" width="760" />
</a>

<br />

[![CI](https://github.com/Boblebol/contribdex/actions/workflows/ci.yml/badge.svg)](https://github.com/Boblebol/contribdex/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/contribdex?style=flat-square&color=cb3837)](https://www.npmjs.com/package/contribdex)
[![Release](https://img.shields.io/github/v/release/Boblebol/contribdex?style=flat-square&color=f59e0b)](https://github.com/Boblebol/contribdex/releases)
[![Zero Dependencies](https://img.shields.io/badge/runtime_deps-0-0ea5e9?style=flat-square)](#quickstart-under-60-seconds)
[![Git-Agnostic](https://img.shields.io/badge/forges-GitHub_%7C_GitLab_%7C_Any_Git-6366f1?style=flat-square)](./docs/USAGE.md#4-data-providers)
[![License: MIT](https://img.shields.io/badge/license-MIT-22c55e?style=flat-square)](./LICENSE)

<br />

**[🌐 Try the Live 3D Demo (All 5 Rarities)](https://boblebol.github.io/contribdex/demo/)** · **[🃏 Live Repo Binder](https://boblebol.github.io/contribdex/)** · **[📦 npm Package](https://www.npmjs.com/package/contribdex)** · **[⚡ 60s Quickstart](#quickstart-under-60-seconds)** · **[📖 Full Guide](./docs/USAGE.md)**

</div>

---

## 🖼️ Card Gallery (All 5 Rarities)

Every contributor evolves through all five rarity tiers as they ship commits, PRs, and issues — without ever losing earlier editions. Click any card below to inspect it in 3D:

<p align="center">
  <a href="https://boblebol.github.io/contribdex/demo/#card=leo-first"><img src="./docs/assets/gallery/leo-first.svg" width="152" alt="Léo First — Common Grass Card" /></a>
  <a href="https://boblebol.github.io/contribdex/demo/#card=marcus-ops"><img src="./docs/assets/gallery/marcus-ops.svg" width="152" alt="Marcus Ops — Holo Colorless Card" /></a>
  <a href="https://boblebol.github.io/contribdex/demo/#card=nina-ui"><img src="./docs/assets/gallery/nina-ui.svg" width="152" alt="Nina UI — Prism Psychic Card" /></a>
  <a href="https://boblebol.github.io/contribdex/demo/#card=sara-dev"><img src="./docs/assets/gallery/sara-dev.svg" width="152" alt="Sara Lin — Apex Darkness Card" /></a>
  <a href="https://boblebol.github.io/contribdex/demo/#card=alexandre"><img src="./docs/assets/gallery/alexandre.svg" width="152" alt="Alexandre — Gold Secret Lightning Card" /></a>
</p>

<p align="center">
  <sub><code>Common</code> · <code>Holo</code> · <code>Prism</code> · <code>Apex</code> · <code>Gold Secret</code> — 100% static Camo-safe SVG in README, interactive 3D holo CSS in browser.</sub>
</p>

---

## ⚡ Quickstart (Under 60 Seconds)

**Requires:** Node.js 20+ and any Git repository. Zero runtime dependencies. Available on **[npm](https://www.npmjs.com/package/contribdex)** (`npx contribdex` or `npm i -g contribdex`) and **GitHub**.

```bash
# 1. Scaffold config (.contribdex/config.yml) + 10-line GitHub Actions workflow
npx contribdex init --mode chibi --deploy-pages

# 2. (Optional) Customize contributor types, theme, or thank-you notes
#    Edit .contribdex/config.yml

# 3. Generate the 3D HTML binder + static README SVG badges from Git history
npx contribdex generate \
  --provider git \
  --out .contribdex \
  --state .contribdex/contribdex.json \
  --readme-mode chibi \
  --update-readme

# 4. Open the interactive 3D binder in your browser
open .contribdex/index.html   # Linux: xdg-open .contribdex/index.html
```

> [!TIP]
> Want to preview all 5 rarities offline with zero repo setup? Run `npx contribdex demo ./demo-binder && open ./demo-binder/index.html` (or `npx --yes github:Boblebol/contribdex ...` directly from GitHub).

### Minimal Mode (Chibi Cards Only — No Binder, No Pages)

Only want compact SVG contributor cards in your `README.md` (linking straight to each contributor's GitHub/GitLab profile) with zero HTML binder or GitHub Pages? Pass `--no-binder`:

```bash
# Scaffold a minimal CI workflow (writes only contribdex.json + chibi/*.svg)
npx contribdex init --mode chibi --no-binder

# Or run once locally
npx contribdex generate \
  --provider git \
  --out .contribdex \
  --state .contribdex/contribdex.json \
  --readme-mode chibi \
  --update-readme \
  --no-binder
```

---

## 📦 Data Format

ContribDex reads an optional `.contribdex/config.yml` (or `.json`) to customize project metadata, theme, element types, and personal thank-you messages, and persists append-only contributor lineages in `.contribdex/contribdex.json`.

### `.contribdex/config.yml`

```yaml
project:
  name: My Awesome Project
  tagline: Open-source toolkit built by the community.
  description: Every merged PR unlocks a new holographic card tier.
  highlights:
    - Zero runtime deps
    - Open Source
  links:
    - label: Documentation
      url: https://example.com/docs

theme:
  preset: apple        # apple | collector | midnight | emerald | sunset | mono
  mode: auto           # auto | light | dark
  accent: "#0a84ff"    # optional hex override

# Assign element types by contributor login (case-insensitive)
types:
  alexandre: lightning
  sara-dev: darkness
  nina-ui: psychic

# Custom thank-you message / flavor text shown in the italic box on each card
descriptions:
  alexandre: "Thank you for designing the core engine and keeping CI green!"
  sara-dev: "Thank you for the lightning-fast UI refactor and accessibility work."

# Optional: override rarity score thresholds
thresholds:
  common: 1
  holo: 30
  prism: 100
  apex: 300
  gold: 800
```

<details>
<summary><strong>📄 Generated state schema (<code>.contribdex/contribdex.json</code>)</strong></summary>

```json
{
  "schemaVersion": 1,
  "generatedAt": "2026-12-13T12:00:00.000Z",
  "repo": {
    "provider": "github",
    "fullName": "owner/repo",
    "primaryLanguage": "TypeScript",
    "stars": 420
  },
  "contributors": {
    "github:10797812": {
      "id": "github:10797812",
      "login": "Boblebol",
      "name": "Alexandre",
      "avatarUrl": "https://avatars.githubusercontent.com/u/10797812?v=4",
      "profileUrl": "https://github.com/Boblebol",
      "bio": "Thank you for building ContribDex!",
      "highestRarity": "prism",
      "cards": [
        {
          "serial": 1,
          "rarity": "common",
          "type": "psychic",
          "hp": 50,
          "score": 20,
          "attacks": [{ "name": "Mind Map", "cost": 1, "damage": 20 }]
        }
      ]
    }
  }
}
```

</details>

---

## 🎨 Customization

### Themes & Colors (`theme.preset`)

Test any theme live by appending `?preset=<name>` (and optional `&theme=dark|light`) to the binder URL:

| Preset | Mood | Accent | Live Preview |
| :--- | :--- | :--- | :--- |
| **`apple`** *(default)* | Frosted glass, crisp Apple HIG clarity | `#0071e3` / `#0a66e0` | [Preview](https://boblebol.github.io/contribdex/demo/?preset=apple) |
| **`collector`** | Vibrant collector blue & gold | `#1d4ed8` / `#facc15` | [Preview](https://boblebol.github.io/contribdex/demo/?preset=collector) |
| **`midnight`** | Deep OLED indigo & violet studio | `#4f46e5` / `#818cf8` | [Preview](https://boblebol.github.io/contribdex/demo/?preset=midnight&theme=dark) |
| **`emerald`** | Fresh emerald & teal foil | `#047857` / `#34d399` | [Preview](https://boblebol.github.io/contribdex/demo/?preset=emerald) |
| **`sunset`** | Warm amber, coral & rose | `#c2410c` / `#fb923c` | [Preview](https://boblebol.github.io/contribdex/demo/?preset=sunset) |
| **`mono`** | Minimal editorial monochrome | `#111827` / `#e2e8f0` | [Preview](https://boblebol.github.io/contribdex/demo/?preset=mono) |

### Rarity Tiers & Evolution

Score formula: `score = 2×commits + 10×mergedPRs + 3×closedIssues + round(5 × log2(1 + additions + deletions))` (lockfiles and build artifacts are excluded automatically).

| Rarity | Tier Badge | Min Score | Visual Finish |
| :--- | :--- | :---: | :--- |
| **Common** | `CORE` | `1` | Matte silver frame & subtle satin sheen |
| **Holo** | `HOLO` | `30` | Diagonal rainbow holographic foil |
| **Prism** | `PRISM` | `100` | Full-art dark canvas & prismatic cross-rays |
| **Apex** | `APEX` | `300` | Radiant crimson-violet pulse & conic holo |
| **Gold Secret** | `CROWN` | `800` | 24K molten gold frame & sparkle shader |

### Element Types (`types:`)

All 10 classic TCG types are supported out of the box (WCAG AA verified in both HTML and SVG):
`grass` · `fire` · `water` · `lightning` · `psychic` · `fighting` · `darkness` · `metal` · `dragon` · `colorless`

---

## 🔌 Integration (README, CI & Deploy Anywhere)

> [!NOTE]
> GitHub strips `<script>`, `<iframe>`, and custom CSS from `README.md` for XSS security. ContribDex solves this with a **two-layer output**: static Camo-safe SVG cards inside `README.md` that deep-link straight into your interactive 3D HTML binder.

### 1. Embed Static SVG Cards in Any `README.md`

Add these markers anywhere in your `README.md` for automatic CI updates:

```markdown
<!-- CONTRIBDEX:START -->
<p align="center">
  <a href="https://boblebol.github.io/contribdex/#card=Boblebol&amp;serial=3"><img src="./.contribdex/chibi/boblebol.svg" width="84" alt="Boblebol (PRISM · 193 pts)" /></a>
</p>
<p align="center"><sub><a href="https://github.com/Boblebol">@Boblebol</a></sub></p>
<!-- CONTRIBDEX:END -->
```

Or paste any generated SVG manually (works in repo READMEs, GitHub profile READMEs, and docs sites):

```markdown
<!-- Compact chibi card (84px — ideal for dense contributor walls) -->
[![Boblebol](./.contribdex/chibi/boblebol.svg)](https://boblebol.github.io/contribdex/#card=Boblebol)

<!-- Full TCG card (160px) -->
[![Boblebol](./.contribdex/badges/boblebol.svg)](https://boblebol.github.io/contribdex/#card=Boblebol)
```

### 2. Automate on Every Push & PR (10-Line GitHub Actions Workflow)

Create `.github/workflows/contribdex.yml`:

```yaml
name: ContribDex
on:
  push: { branches: [main, master] }
  pull_request:
  workflow_dispatch:

permissions:
  contents: write
  issues: read
  pull-requests: write
  pages: write
  id-token: write

jobs:
  contribdex:
    uses: Boblebol/contribdex/.github/workflows/reusable.yml@v1
    with:
      readme-mode: chibi      # chibi | badges | preview
      deploy-pages: true      # set false if hosting on Cloudflare/Vercel/Netlify
      no-binder: false        # set true for minimal README-only mode (no index.html, no Pages)
```

<details>
<summary><strong>Or call the composite GitHub Action directly (<code>uses: Boblebol/contribdex@v1</code>)</strong></summary>

```yaml
- uses: actions/checkout@v7
  with:
    fetch-depth: 0
- uses: Boblebol/contribdex@v1
  with:
    readme-mode: chibi
    update-readme: 'true'
    no-binder: 'false'
```

</details>

### 3. Deploy Anywhere (Zero Backend)

`.contribdex/` is a pure static directory (`index.html` + SVGs + `contribdex.json`). Pass `--pages-url <url>` so every README card links to your hosted binder:

| Host | One-Line Deploy |
| :--- | :--- |
| **GitHub Pages** | Set `deploy-pages: true` in the workflow above (free on public repos). |
| **GitLab Pages** | Copy [`.gitlab-ci.yml`](./.gitlab-ci.yml) (free on public & private repos). |
| **Cloudflare Pages** | `npx wrangler pages deploy .contribdex --project-name my-contribdex` |
| **Vercel** | `npx vercel .contribdex --prod` |
| **Netlify** | `npx netlify deploy --prod --dir=.contribdex` |
| **Static Subpath** | Copy `.contribdex/` into `docs/contribdex/` or `public/contribdex/`. |

👉 See [**`docs/USAGE.md`**](./docs/USAGE.md) for full CLI flags, GitLab/Gitea/Bitbucket setup, and URL parameters (`?theme=`, `?preset=`, `?present=1`).

---

## 🏆 Contributors

<!-- CONTRIBDEX:START -->
<p align="center">
  <a href="https://boblebol.github.io/contribdex/#card=Boblebol&amp;serial=3"><img src="./.contribdex/chibi/boblebol.svg" width="84" alt="Boblebol (PRISM · 215 pts)" /></a>
</p>
<p align="center"><sub><a href="https://github.com/Boblebol">@Boblebol</a></sub></p>
<!-- CONTRIBDEX:END -->

<sub>Live binder: <a href="https://boblebol.github.io/contribdex/">boblebol.github.io/contribdex</a> · Architecture explorer: <a href="https://boblebol.github.io/contribdex/architecture.html">Archify Diagram</a></sub>

---

## 🗺️ Roadmap

- [x] Zero-dependency Git-agnostic engine (`git log --numstat` + GitHub/GitLab enrichment)
- [x] Interactive 3D holographic CSS binder with damped spring physics & card flip
- [x] 3 README SVG modes (`chibi`, `badges`, `preview`) + reusable GitHub Actions workflow `@v1`
- [x] YAML config with 6 theme presets & custom contributor thank-you messages
- [x] Publish `contribdex` on npm for instant `npx contribdex` without GitHub clone
- [ ] Optional Gitea & Bitbucket REST API enrichment adapters
- [ ] Exportable booster-pack opening animation for release changelogs

---

## 🤝 Contributing

Contributions are welcome — and every merged PR evolves your own card in this repo!

- Read [**`CONTRIBUTING.md`**](./CONTRIBUTING.md) for local setup, architecture, and quality gates (`npm run typecheck && npm test`).
- Follow our [**`CODE_OF_CONDUCT.md`**](./CODE_OF_CONDUCT.md) and report vulnerabilities via [**`SECURITY.md`**](./SECURITY.md).
- Track releases in [**`CHANGELOG.md`**](./CHANGELOG.md).
- AI coding assistant? Install the Agent Skill in [**`SKILL.md`**](./SKILL.md).

---

## 📄 License & Credits

- **License:** Released under the [**MIT License**](./LICENSE).
- **Credits:** Workflow architecture inspired by [Archify](https://github.com/tt-a1i/archify); card interaction polish inspired by Apple HIG and [Emil Kowalski](https://emilkowal.ski/). All CSS shaders, card layouts, SVG templates, and vector icons in this repository are 100% original assets.
