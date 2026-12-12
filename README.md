<div align="center">

# 🃏 ContribDex

**Turn your repository contributors into an interactive 3D holographic Pokémon-style card binder.**

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![Zero Dependencies](https://img.shields.io/badge/runtime_deps-0-0ea5e9?style=flat-square)](#-why-contribdex)
[![Git-Agnostic](https://img.shields.io/badge/forges-GitHub_%7C_GitLab_%7C_Any_Git-6366f1?style=flat-square)](./docs/USAGE.md#4-data-providers)
[![Free GitHub Pages](https://img.shields.io/badge/GitHub_Pages-free_deploy-22c55e?style=flat-square)](./docs/USAGE.md#8-free-github-pages-deployment)
[![License: MIT](https://img.shields.io/badge/license-MIT-eab308?style=flat-square)](./package.json)

<a href="https://boblebol.github.io/contribdex/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.contribdex/badge-dark.svg" />
    <img alt="ContribDex Summary Badge" src="./.contribdex/badge-light.svg" />
  </picture>
</a>

[🌐 **Live 3D Binder**](https://boblebol.github.io/contribdex/) · [📖 **Complete Usage Guide (ASD-STE100)**](./docs/USAGE.md) · [⚡ Quick Start](#-30-second-quick-start) · [🏆 Contributors](#-contributors) · [🚀 Free Pages Deploy](#-free-github-pages-thank-you-site) · [🧩 Architecture](#-architecture)

</div>

---

## 🏆 Contributors

<!-- CONTRIBDEX:START -->
<a href="https://boblebol.github.io/contribdex/">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./.contribdex/readme-preview-dark.svg" />
  <img alt="ContribDex" src="./.contribdex/readme-preview-light.svg" />
</picture>
</a>
<!-- CONTRIBDEX:END -->

> 🌐 **Live 3D Binder (GitHub Pages):** [boblebol.github.io/contribdex](https://boblebol.github.io/contribdex/) · Offline file: [`.contribdex/index.html`](./.contribdex/index.html)

---

## ✨ Why ContribDex?

Inspired by [Archify](https://github.com/tt-a1i/archify)'s offline-first HTML and typed-JSON workflow, **ContribDex** transforms raw Git history and forge activity into a collectible, zero-backend card showcase.

- **🃏 Pokémon Card Badges for README** — Generates Camo-safe SVG Pokémon card badges per contributor (`.contribdex/badges/<login>.svg`), a compact repo summary badge (`badge-dark.svg` / `badge-light.svg`), and a top-5 dual-theme showcase (`readme-preview-{dark,light}.svg`).
- **🌐 Free GitHub Pages & GitLab Pages Thank-You Site** — Drop-in workflow ([`templates/contribdex-pages.yml`](./templates/contribdex-pages.yml)) publishes the interactive 3D holographic binder for free so clicking any README card opens that contributor's full 3D card and evolution history.
- **🪩 3D Holographic Binder (`index.html`)** — Single-file offline viewer with 3D pointer tilt, gyroscope support, full-screen inspection modal, dark/light themes, presentation mode, deep links, and 1-click SVG card export.
- **📈 Persistent Evolution Lineages** — Contributors never lose past cards. Crossing a rarity threshold appends a new card (`Common` → `Holo` → `V` → `VMAX` → `Gold`) to their lineage in `pokedex.json`.
- **🌍 Git-Agnostic by Design** — Works on GitHub, GitLab, Gitea, Bitbucket, or any local Git repository. Reads `git log --numstat` (filtering lockfiles and generated assets) with zero tokens, and enriches profiles when a forge API token is available.
- **🔁 Main + Pull Request CI Workflow** — Keeps your `README.md` preview and `.contribdex/pokedex.json` updated on `main`, and posts automatic `🆕 NEW` / `⬆️ EVOLVED` card unlock comments on every Pull Request.
- **🪶 Zero Runtime Dependencies** — Built on native Node.js 20+ (`fetch`, `util.parseArgs`, `node:crypto`).

---

## 🏅 Rarity Evolution Ladder

Contributions are scored with a log-capped diff formula so lockfiles never distort rarity tiers:

```text
score = (commits × 2) + (prsMerged × 10) + (issuesClosed × 3) + round(log2(1 + additions + deletions) × 5)
```

| Tier | Min Score | Card Finish |
| :--- | :---: | :--- |
| **Common** | `1` | Matte Base Foil |
| **Holo** | `30` | Diagonal Holographic Sheen |
| **V / Full Art** | `100` | Prismatic Full-Art Glare |
| **VMAX** | `300` | Radiant Crimson Pulse |
| **Gold Secret** | `800` | Gold Foil Secret Rare |

---

## ⚡ 30-Second Quick Start

```bash
# 1. Install and build
npm install && npm run build

# 2. Check your environment
node dist-cli/cli.js doctor

# 3. Generate an offline demo binder (5 contributors, all 5 rarities)
node dist-cli/cli.js demo .contribdex/demo

# 4. Generate for your repository (auto-detects git origin)
node dist-cli/cli.js generate --out .contribdex --state .contribdex/pokedex.json --update-readme
```

Want to add ContribDex to **GitHub Actions**, **GitLab CI**, or customize the viewer with **deep links and themes**?

👉 **[Read the Complete Usage Guide (`docs/USAGE.md`)](./docs/USAGE.md)** — written in clear, step-by-step **ASD-STE100 Simplified Technical English**.

---

## 🚀 Free GitHub Pages Thank-You Site

GitHub strips JavaScript and custom CSS from `README.md`. ContribDex solves this cleanly:

1. **In `README.md`** — Display Camo-safe **Pokémon card SVG badges** (`preview` top-5 showcase or `badges` individual card wall) + the compact summary badge.
2. **One click away (Free)** — Deploy `.contribdex/` to **GitHub Pages** (free on public repos) or **GitLab Pages** (free on public and private repos) using [`templates/contribdex-pages.yml`](./templates/contribdex-pages.yml). Every README card links directly to `#card=<login>&serial=<n>` in the live 3D holographic binder.

👉 **[Follow the 3-step Free GitHub Pages Guide (`docs/USAGE.md`)](./docs/USAGE.md#8-free-github-pages-deployment)**

---

## 🧩 Architecture

<a href="https://boblebol.github.io/contribdex/architecture.html">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./.archify/architecture-dark.svg" />
  <img alt="ContribDex Architecture" src="./.archify/architecture-light.svg" />
</picture>
</a>

> 🌐 **Interactive Architecture (GitHub Pages):** [boblebol.github.io/contribdex/architecture.html](https://boblebol.github.io/contribdex/architecture.html) · Offline file: [`.archify/architecture.html`](./.archify/architecture.html)

---

## 📚 Documentation

| Document | Description |
| :--- | :--- |
| [**`docs/USAGE.md`**](./docs/USAGE.md) | Complete setup, CLI reference, CI/CD workflows, and troubleshooting (ASD-STE100). |
| [**`SKILL.md`**](./SKILL.md) | Installable Agent Skill definition for AI coding assistants. |
| [**`action.yml`**](./action.yml) | Composite GitHub Action inputs and defaults. |
| [**`templates/contribdex-pages.yml`**](./templates/contribdex-pages.yml) | Drop-in GitHub Actions workflow for README badges + free GitHub Pages deployment. |
| [**`.gitlab-ci.yml`**](./.gitlab-ci.yml) | Ready-to-use GitLab CI template for main, merge requests, and free GitLab Pages. |
