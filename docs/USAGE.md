# ContribDex Usage Guide

This guide explains how to install, configure, and run ContribDex.
This document uses Simplified Technical English (ASD-STE100) for clarity.

---

## 1. Prerequisites

Make sure that your environment meets these requirements:

- Node.js version 20.0.0 or higher.
- Git installed on your system.
- Full Git history (`fetch-depth: 0`) when you run ContribDex in CI.

> [!IMPORTANT]
> Always set `fetch-depth: 0` (GitHub Actions) or `GIT_DEPTH: "0"` (GitLab CI). A shallow clone hides older commits and lowers contributor scores.

---

## 2. Installation

### Option A: Via npm (Recommended)

Run directly with `npx` (zero install) or install globally:

```bash
# Instant run via npx
npx contribdex doctor

# Or install globally
npm install -g contribdex
contribdex doctor
```

### Option B: From Source (GitHub)

1. Clone the repository.
   ```bash
   git clone https://github.com/Boblebol/contribdex.git
   cd contribdex
   ```
2. Install the development dependencies.
   ```bash
   npm install
   ```
3. Build the CLI.
   ```bash
   npm run build
   ```
4. Check your environment with the `doctor` command.
   ```bash
   node dist-cli/cli.js doctor
   ```

The `doctor` command shows your Node.js version, your Git remote, and your token status.

---

## 3. Quick Start

### 3.1 Generate an Offline Demo Binder

Run this command to create a sample binder without network access:

```bash
npx contribdex demo .contribdex/demo
```

Open `.contribdex/demo/index.html` in your web browser.
The demo shows 5 sample contributors and all 5 rarity tiers.

### 3.2 Generate a Binder for Your Repository

Run this command in your repository root:

```bash
npx contribdex generate \
  --out .contribdex \
  --state .contribdex/contribdex.json \
  --update-readme
```

ContribDex creates these files in `.contribdex/`:

- `contribdex.json`: The typed state file that stores all contributor lineages.
- `index.html`: The standalone 3D holographic card viewer.
- `readme-preview-dark.svg` and `readme-preview-light.svg`: The dual-theme collector card showcase for `README.md`.
- `badge-dark.svg` and `badge-light.svg`: The compact repository summary badge for `README.md` headers.
- `badges/<login>.svg`: One full collector card SVG badge (`172×236`) for each contributor.
- `chibi/<login>.svg`: One compact minimalist chibi collector card SVG (`88×116`) for dense README contributor grids.

ContribDex also updates `README.md` between the `<!-- CONTRIBDEX:START -->` and `<!-- CONTRIBDEX:END -->` markers.

---

## 4. Data Providers

ContribDex supports four data providers through the `--provider` option.

| Provider | Network Required | Token Required | Behavior |
| :--- | :--- | :--- | :--- |
| `auto` (default) | Optional | Optional | Reads local Git history. Enriches profiles from GitHub or GitLab if a token or API is available. |
| `git` | No | No | Reads `git log --numstat` and `.mailmap` only. Uses Gravatar or initials for avatars. |
| `github` | Yes | Recommended | Fetches contributors, pull requests, and issues from the GitHub REST API. |
| `gitlab` | Yes | Recommended | Fetches contributors, merge requests, and issues from the GitLab REST API. |

### Notes on the `git` and `auto` Providers

- Both providers ignore lockfiles and generated files (for example, `package-lock.json`, `yarn.lock`, `dist/`, and `*.min.*`).
- Both providers ignore bot accounts unless you pass `--include-bots`.
- Both providers work on GitHub, GitLab, Gitea, Bitbucket, and self-hosted Git servers.

---

## 5. CLI Command Reference

### 5.1 `doctor`

Checks Node.js, Git remote detection, and environment tokens.

```bash
npx contribdex doctor
```

### 5.2 `demo [dir]`

Creates an offline demo binder in `dir`. The default directory is `.contribdex/demo`.

```bash
npx contribdex demo .contribdex/demo
```

### 5.3 `generate`

Collects contributor data, merges evolution history, and writes all output files.

```bash
npx contribdex generate [options]
```

| Option | Default | Description |
| :--- | :--- | :--- |
| `--repo <owner/name>` | Auto-detected | Sets the repository slug. |
| `--provider <name>` | `auto` | Sets the provider (`auto`, `git`, `github`, or `gitlab`). |
| `--token <token>` | Env var | Sets the API token. Defaults to `GITHUB_TOKEN` or `GITLAB_TOKEN`. |
| `--state <path\|url>` | None | Loads a previous `contribdex.json` file to keep card history. |
| `--out <dir>` | `dist` | Sets the output directory. |
| `--pages-url <url>` | None | Makes the README preview and card badges clickable and adds deep links to PR summaries. |
| `--update-readme` | `false` | Updates `README.md` between the ContribDex markers. |
| `--readme-mode <mode>` | `preview` | Sets the README embed mode: `chibi` (compact mini collector cards), `badges` (full card SVGs), or `preview` (top-5 dual-theme showcase). |
| `--no-binder` | `false` | Skips `index.html` and unused SVG formats, writing only `contribdex.json` and the active `--readme-mode` SVGs (ideal for chibi-only README grids without a hosted binder). |
| `--pr-out <file>` | None | Writes a Markdown PR delta summary to `file`. |
| `--max-pages <n>` | `5` | Sets the maximum API pagination depth. |
| `--include-bots` | `false` | Includes bot accounts in the binder. |

### 5.4 `render <contribdex.json>`

Rebuilds `index.html` and the SVG previews from an existing `contribdex.json` file without network calls.
Use this command after you edit `contribdex.json` manually.

```bash
npx contribdex render .contribdex/contribdex.json --out .contribdex --update-readme
```

### 5.5 `pr`

Compares two `contribdex.json` files and generates a Markdown summary of new and evolved cards.

```bash
npx contribdex pr \
  --prev .contribdex/contribdex.json \
  --next dist/contribdex.json \
  --pages-url https://owner.github.io/repo/ \
  --out dist/pr-delta.md
```

### 5.6 `init`

Creates a starter `.contribdex/config.yml` and a 10-line `.github/workflows/contribdex.yml` using the Reusable Workflow.

```bash
npx contribdex init --mode chibi --deploy-pages
# Or README chibi cards only (no HTML binder, no GitHub Pages):
npx contribdex init --mode chibi --no-binder
```

---

## 6. Scoring and Rarity Tiers

ContribDex calculates one score for each contributor:

$$
\text{score} = 2C + 10P + 3I + \operatorname{round}\!\left(5 \cdot \log_2(1 + A + D)\right)
$$

Where $C$ = commits, $P$ = merged pull/merge requests, $I$ = closed issues, and $A + D$ = additions + deletions (excluding lockfiles and generated assets).

> [!TIP]
> The logarithm limits the effect of large diffs. Large generated files do not inflate a score.

| Tier | Minimum Score |
| :--- | :--- |
| `common` | 1 |
| `holo` | 30 |
| `prism` | 100 |
| `apex` | 300 |
| `gold` | 800 |

### Evolution Rules

- When a contributor reaches a higher tier, ContribDex appends a new card to their `cards` list.
- ContribDex never deletes old cards.
- ContribDex never lowers a contributor's `highestRarity`.

---

## 7. Collector Card Badges in `README.md`

ContribDex generates four SVG formats that work inside GitHub and GitLab `README.md` files (Camo-safe, zero JavaScript, zero external image requests):

1. **Chibi Mini Cards (`--readme-mode chibi`)**:
   Displays compact minimalist collector cards (`chibi/<login>.svg`, `84px` wide, up to 36 contributors) arranged like a classic contributor avatar grid. Each mini card links directly to `#card=<login>&serial=<n>` when `--pages-url` is set.
2. **Full Collector Card Wall (`--readme-mode badges`)**:
   Displays full-detail collector card SVGs (`badges/<login>.svg`, `160px` wide) with moves, bio, and HP.
3. **Top-5 Collector Card Showcase (`--readme-mode preview`)**:
   Displays the top 5 contributors in a single dual-theme banner (`readme-preview-dark.svg` and `readme-preview-light.svg`).
4. **Compact Header Summary Badge (`badge-dark.svg` / `badge-light.svg`)**:
   Add this snippet at the top of your `README.md` to show total contributors, total cards, and the highest rarity tier:

```html
<a href="https://<owner>.github.io/<repo>/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.contribdex/badge-dark.svg" />
    <img alt="ContribDex" src="./.contribdex/badge-light.svg" />
  </picture>
</a>
```

You can also embed a single contributor card anywhere (for example, in a profile `README.md`):

```markdown
[![Boblebol ContribDex Card](./.contribdex/badges/boblebol.svg)](https://<owner>.github.io/<repo>/#card=Boblebol)
```

---

## 8. Deploy Anywhere

GitHub removes JavaScript and custom CSS from `README.md` for security.
Because `.contribdex/` is a self-contained static directory (`index.html` + `contribdex.json` + SVGs), you can deploy it on any static host and pass its URL via `--pages-url`.

### 8.1 GitHub Actions Reusable Workflow (Recommended)

Add `.github/workflows/contribdex.yml` (10 lines):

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
      deploy-pages: true      # set false if you host outside GitHub Pages
      # pages-url: https://cards.example.com/
```

If you enable `deploy-pages: true`, go to **Settings -> Pages -> Source** and select **GitHub Actions**.

> [!NOTE]
> `deploy-pages` defaults to `false` so ContribDex never overwrites an existing GitHub Pages site. If your repo already publishes a Pages site, keep `deploy-pages: false` and copy `.contribdex/index.html` into a subpath (for example `_site/contribdex/index.html`).

### 8.2 Cloudflare Pages, Vercel, Netlify, or Surge

Deploy the generated `.contribdex/` folder with one command (or connect your repo and set the publish directory to `.contribdex`):

```bash
# Cloudflare Pages
npx wrangler pages deploy .contribdex --project-name my-contribdex

# Vercel
npx vercel .contribdex --prod

# Netlify
npx netlify deploy --prod --dir=.contribdex

# Surge
npx surge .contribdex
```

Pass the resulting URL to `--pages-url` (or `pages-url:` in the Reusable Workflow) so every README card links to your hosted 3D binder.

---

## 9. GitLab CI & Free GitLab Pages Setup

GitLab Pages is free on both public and private repositories.
Add this configuration to your `.gitlab-ci.yml` file:

```yaml
variables:
  GIT_DEPTH: "0"

contribdex:main:
  image: node:20-alpine
  rules:
    - if: '$CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH'
  script:
    - apk add --no-cache git
    - npx contribdex --provider auto --repo "$CI_PROJECT_PATH" --state .contribdex/contribdex.json --out .contribdex --pages-url "$CI_PAGES_URL" --update-readme
  artifacts:
    paths:
      - .contribdex/

pages:
  image: alpine:latest
  needs:
    - contribdex:main
  rules:
    - if: '$CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH'
  script:
    - mkdir -p public
    - cp -r .contribdex/* public/
  artifacts:
    paths:
      - public

contribdex:mr:
  image: node:20-alpine
  rules:
    - if: '$CI_PIPELINE_SOURCE == "merge_request_event"'
  script:
    - apk add --no-cache git
    - npx contribdex --provider auto --repo "$CI_PROJECT_PATH" --state .contribdex/contribdex.json --out dist --pages-url "$CI_PAGES_URL" --pr-out dist/pr-delta.md
    - cat dist/pr-delta.md
  artifacts:
    paths:
      - dist/pr-delta.md
```

Set the `GITLAB_TOKEN` CI/CD variable if you want profile and merge request enrichment from the GitLab API.

---

## 10. Viewer Controls and URL Parameters

The generated `index.html` file is a standalone web application. It requires no server.

### Interactive Controls

- **Search bar**: Filters contributors by name or login.
- **Rarity selector**: Filters cards by tier (`gold`, `apex`, `prism`, `holo`, `common`).
- **Best card / All cards toggle**: Switches between the top card per contributor and the full card history.
- **Card click**: Opens the large inspection modal with 3D tilt and the evolution lineage strip.
- **🔗 Link**: Copies the direct URL to the selected card.
- **⬇ SVG**: Downloads the selected card as a standalone SVG file.

### URL Parameters

| Parameter | Example | Effect |
| :--- | :--- | :--- |
| `?preset=<name>` | `index.html?preset=collector` | Selects a visual theme preset (`apple`, `collector`, `midnight`, `emerald`, `sunset`, `mono`). |
| `?theme=dark` | `index.html?theme=dark` | Forces dark appearance. |
| `?theme=light` | `index.html?theme=light` | Forces light appearance. |
| `?present=1` | `index.html?present=1` | Hides the top header and filter controls for clean embeds. |
| `#card=<login>&serial=<n>` | `index.html#card=Boblebol&serial=2` | Opens the inspection modal on the specified card. |
| `#rarity=<tier>` | `index.html#rarity=gold` | Filters the binder to the specified rarity tier. |
| `#q=<text>` | `index.html#q=alex` | Pre-fills the search input. |

---

## 11. Configuration (`.contribdex/config.yml`)

ContribDex automatically loads `.contribdex/config.yml` (`.yaml` or `.json`), or any file passed with `--config <path>`.

### Theme Presets

| Preset | Visual Style |
| :--- | :--- |
| `apple` (default) | Clean translucent glass, subtle prism glow, Apple blue accent. |
| `collector` | Vibrant collector blue and gold accent, energetic ambient backdrop. |
| `midnight` | Deep indigo and violet studio dark palette. |
| `emerald` | Botanical emerald and teal accent. |
| `sunset` | Warm amber, coral, and rose ambient palette. |
| `mono` | Pure monochrome editorial aesthetic with zero ambient glow. |

### Complete Example

```yaml
theme:
  preset: apple     # apple | collector | midnight | emerald | sunset | mono
  mode: auto        # auto | light | dark
  # accent: "#0071e3"

project:
  name: ContribDex
  tagline: Turn Git contributors into collectible 3D holographic cards.
  description: >
    Zero-dependency, Git-agnostic collector binder generator for GitHub,
    GitLab, Gitea, Bitbucket, or any local Git repository.
  homepage: https://boblebol.github.io/contribdex/
  highlights:
    - Zero runtime deps
    - Git-agnostic
    - 3D Holo CSS
  links:
    - label: Repository
      url: https://github.com/Boblebol/contribdex
    - label: Usage Guide
      url: https://github.com/Boblebol/contribdex/blob/main/docs/USAGE.md

defaultType: colorless
types:
  Boblebol: psychic
languageTypes:
  typescript: lightning
  python: water
  rust: fire
descriptions:
  Boblebol: Builds open-source dev tools and collectible contributor cards.
thresholds:
  common: 1
  holo: 30
  prism: 100
  apex: 300
  gold: 800
```

---

## 12. Troubleshooting

> [!WARNING]
> **`fetch-depth` Warning or Missing Commits in CI**
> - **Cause**: CI performed a shallow clone (`fetch-depth: 1`).
> - **Solution**: Set `fetch-depth: 0` in `actions/checkout@v4` or `GIT_DEPTH: "0"` in GitLab CI.

> [!WARNING]
> **`Orphan CONTRIBDEX marker found in README.md`**
> - **Cause**: `README.md` contains only `<!-- CONTRIBDEX:START -->` or only `<!-- CONTRIBDEX:END -->`.
> - **Solution**: Make sure that both markers are present as a matching pair.

> [!CAUTION]
> **HTTP 403 or Rate Limit Errors on GitHub**
> - **Cause**: The workflow does not have `issues: read` and `pull-requests: read` permissions, or `GITHUB_TOKEN` is missing.
> - **Solution**: Set `GITHUB_TOKEN` and add `issues: read` and `pull-requests: read` under `permissions:` in your workflow.

> [!TIP]
> **Duplicate Contributor Entries Across Emails**
> - **Cause**: A contributor used multiple Git email addresses.
> - **Solution**: Add a `.mailmap` file at the root of your repository to map secondary emails to one primary identity.
