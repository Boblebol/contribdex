<div align="center">

# 🃏 ContribDex

**Turn your repository contributors into an interactive 3D holographic Pokémon-style card binder.**

[![CI](https://github.com/Boblebol/contribdex/actions/workflows/ci.yml/badge.svg)](https://github.com/Boblebol/contribdex/actions/workflows/ci.yml)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![Zero Dependencies](https://img.shields.io/badge/runtime_deps-0-0ea5e9?style=flat-square)](#-why-contribdex)
[![Git-Agnostic](https://img.shields.io/badge/forges-GitHub_%7C_GitLab_%7C_Any_Git-6366f1?style=flat-square)](./docs/USAGE.md#4-data-providers)
[![Free Pages](https://img.shields.io/badge/GitHub_%26_GitLab_Pages-free_deploy-22c55e?style=flat-square)](#-free-github-pages-thank-you-site)
[![License: MIT](https://img.shields.io/badge/license-MIT-eab308?style=flat-square)](./package.json)

<br />

<a href="https://boblebol.github.io/contribdex/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.contribdex/badge-dark.svg" />
    <img alt="ContribDex Summary Badge" src="./.contribdex/badge-light.svg" />
  </picture>
</a>

<br />

[🌐 **Live 3D Binder**](https://boblebol.github.io/contribdex/) · [📖 **Usage Guide (ASD-STE100)**](./docs/USAGE.md) · [⚡ Quick Start](#-30-second-quick-start) · [🏆 Contributors](#-contributors) · [🚀 Free Pages](#-free-github-pages-thank-you-site) · [🧩 Architecture](#-architecture)

</div>

---

> [!TIP]
> **Try it live right now:** open the [**3D Holographic Binder on GitHub Pages**](https://boblebol.github.io/contribdex/) and tilt any card with your cursor or phone gyroscope, or explore the [**Interactive Archify Architecture**](https://boblebol.github.io/contribdex/architecture.html).

## 🏆 Contributors

<!-- CONTRIBDEX:START -->
<p align="center">
  <a href="https://boblebol.github.io/contribdex/#card=Boblebol&amp;serial=3"><img src="./.contribdex/badges/boblebol.svg" width="160" alt="Boblebol (V · 164 pts)" /></a>
</p>
<p align="center"><sub><a href="https://github.com/Boblebol">@Boblebol</a></sub></p>
<!-- CONTRIBDEX:END -->

> [!NOTE]
> Click any card above to open that contributor's full-screen 3D card and evolution history on [**boblebol.github.io/contribdex**](https://boblebol.github.io/contribdex/). Offline bundle: [`.contribdex/index.html`](./.contribdex/index.html).

---

## ✨ Why ContribDex?

Inspired by [Archify](https://github.com/tt-a1i/archify)'s offline-first HTML and typed-JSON workflow, **ContribDex** turns raw Git history and forge activity into a zero-backend collectible card showcase.

| Capability | What You Get |
| :--- | :--- |
| **🃏 README Pokémon Card Badges** | Camo-safe SVG card per contributor (`.contribdex/badges/<login>.svg`), compact header badge (`badge-{dark,light}.svg`), and top-5 showcase (`readme-preview-{dark,light}.svg`). |
| **🌐 Free Thank-You Site** | Drop-in workflow deploys `.contribdex/` to **GitHub Pages** (free on public repos) or **GitLab Pages** (free on public & private repos)[^1]. |
| **🪩 3D Holographic Viewer** | Single-file `index.html` with pointer/gyroscope 3D tilt, inspection modal, dark/light themes, presentation mode (`?present=1`), deep links, and 1-click SVG export. |
| **📈 Append-Only Lineages** | Crossing a tier appends a new card (`Common` → `Holo` → `V` → `VMAX` → `Gold`) in `pokedex.json` without erasing older editions. |
| **🌍 Git-Agnostic** | Works on GitHub, GitLab, Gitea, Bitbucket, or any local repo via `git log --numstat` (zero tokens required) + optional forge enrichment. |
| **🔁 Main + PR CI Loop** | Auto-updates `README.md` and `pokedex.json` on `main`, and posts `🆕 NEW` / `⬆️ EVOLVED` card unlock comments on every Pull Request. |
| **🪶 Zero Runtime Dependencies** | Built strictly on native Node.js 20+ (`fetch`, `util.parseArgs`, `node:crypto`). |

---

## 🏅 Rarity & Evolution System

Every contributor's score combines commits ($C$), merged PRs/MRs ($P$), closed issues ($I$), and log-capped line changes ($A + D$) so lockfiles or generated assets never distort rarity tiers[^2]:

$$
\text{score} = 2C + 10P + 3I + \operatorname{round}\!\left(5 \cdot \log_2(1 + A + D)\right)
$$

```mermaid
flowchart LR
    C["Common\n1+ pts\nMatte Base"] --> H["Holo\n30+ pts\nDiagonal Foil"]
    H --> V["V / Full Art\n100+ pts\nPrismatic Glare"]
    V --> VM["VMAX\n300+ pts\nCrimson Pulse"]
    VM --> G["Gold Secret\n800+ pts\nGold Foil"]
```

| Tier | Min Score | Card Finish |
| :--- | :---: | :--- |
| **Common** | `1` | Matte Base Foil |
| **Holo** | `30` | Diagonal Holographic Sheen |
| **V / Full Art** | `100` | Prismatic Full-Art Glare |
| **VMAX** | `300` | Radiant Crimson Pulse |
| **Gold Secret** | `800` | Gold Foil Secret Rare |

> [!IMPORTANT]
> **Non-regression guarantee:** ContribDex never deletes past cards and never downgrades a contributor's `highestRarity`. Each tier upgrade appends a timestamped card snapshot to their lineage in `.contribdex/pokedex.json`.

---

## ⚡ 30-Second Quick Start

```bash
# 1. Install and build
npm install && npm run build

# 2. Verify environment (Node 20+, Git remote, tokens)
node dist-cli/cli.js doctor

# 3. Generate an offline demo binder (5 contributors, all 5 rarities)
node dist-cli/cli.js demo .contribdex/demo

# 4. Generate for your own repository (auto-detects git origin)
node dist-cli/cli.js generate \
  --out .contribdex \
  --state .contribdex/pokedex.json \
  --readme-mode badges \
  --update-readme
```

<details>
<summary><strong>📋 Copy-paste: Add ContribDex + Free GitHub Pages to any repo (3 steps)</strong></summary>

1. In your GitHub repo, go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
2. Copy [`templates/contribdex-pages.yml`](./templates/contribdex-pages.yml) into `.github/workflows/contribdex.yml`.
3. Add these two markers anywhere in your `README.md` and push to `main`:

```markdown
<!-- CONTRIBDEX:START -->
<!-- CONTRIBDEX:END -->
```

</details>

<details>
<summary><strong>📋 Copy-paste: Embed a single contributor card or header badge anywhere</strong></summary>

Header summary badge (dual-theme dark/light):

```html
<a href="https://<owner>.github.io/<repo>/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.contribdex/badge-dark.svg" />
    <img alt="ContribDex" src="./.contribdex/badge-light.svg" />
  </picture>
</a>
```

Single contributor Pokémon card badge (works in profile READMEs too):

```markdown
[![Boblebol ContribDex Card](./.contribdex/badges/boblebol.svg)](https://boblebol.github.io/contribdex/#card=Boblebol)
```

</details>

👉 **[Read the Complete Usage Guide (`docs/USAGE.md`)](./docs/USAGE.md)** — written in **ASD-STE100 Simplified Technical English**.

---

## 🚀 Free GitHub Pages Thank-You Site

> [!WARNING]
> GitHub strips `<script>`, `<iframe>`, and custom CSS from `README.md` for XSS security. Interactive 3D tilt and holographic shaders cannot execute inline inside a README.

ContribDex bridges this cleanly in two layers:

```mermaid
flowchart LR
    Repo["Git History + Forge API"] --> CLI["ContribDex CLI"]
    CLI --> State[".contribdex/pokedex.json"]
    CLI --> Badges["Camo-Safe SVG Cards\n(Rendered in README.md)"]
    CLI --> Viewer["3D Holo Binder HTML\n(Free GitHub / GitLab Pages)"]
    Badges -. "1-click deep link\n#card=login&serial=n" .-> Viewer
```

1. **Inside `README.md`** — Camo-safe SVG Pokémon card badges (`--readme-mode badges` or `preview`) render natively in dark and light mode.
2. **One click away (Free)** — GitHub Pages / GitLab Pages hosts the interactive 3D binder at `https://<owner>.github.io/<repo>/` so every README card deep-links straight into `#card=<login>&serial=<n>`.

👉 **[3-step Free Pages Setup (`docs/USAGE.md`)](./docs/USAGE.md#8-free-github-pages-deployment)**

---

## 🧩 Architecture

<a href="https://boblebol.github.io/contribdex/architecture.html">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./.archify/architecture-dark.svg" />
  <img alt="ContribDex Architecture" src="./.archify/architecture-light.svg" />
</picture>
</a>

> [!NOTE]
> **Interactive Archify Explorer:** [boblebol.github.io/contribdex/architecture.html](https://boblebol.github.io/contribdex/architecture.html) · Offline file: [`.archify/architecture.html`](./.archify/architecture.html)

---

## 📚 Documentation

| Document | Purpose |
| :--- | :--- |
| [**`docs/USAGE.md`**](./docs/USAGE.md) | Complete setup, CLI reference, CI/CD workflows, and troubleshooting (ASD-STE100). |
| [**`SKILL.md`**](./SKILL.md) | Installable Agent Skill definition for AI coding assistants. |
| [**`action.yml`**](./action.yml) | Composite GitHub Action inputs and defaults. |
| [**`templates/contribdex-pages.yml`**](./templates/contribdex-pages.yml) | Drop-in GitHub Actions workflow for README badges + free GitHub Pages deployment. |
| [**`.gitlab-ci.yml`**](./.gitlab-ci.yml) | Ready-to-use GitLab CI template for `main`, Merge Requests, and free GitLab Pages. |

---

[^1]: GitHub Pages is free for all public repositories (private repositories require GitHub Pro/Team). GitLab Pages is free on both public and private repositories.
[^2]: Lockfiles (`package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, etc.), build directories (`dist/`, `build/`), and minified assets (`*.min.*`) are excluded automatically from `git log --numstat` counts.
