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
node dist-cli/cli.js demo .contribdex/demo
```

Open `.contribdex/demo/index.html` in your web browser.
The demo shows 5 sample contributors and all 5 rarity tiers.

### 3.2 Generate a Binder for Your Repository

Run this command in your repository root:

```bash
node dist-cli/cli.js generate \
  --out .contribdex \
  --state .contribdex/pokedex.json \
  --update-readme
```

ContribDex creates these files in `.contribdex/`:

- `pokedex.json`: The typed state file that stores all contributor lineages.
- `index.html`: The standalone 3D holographic card viewer.
- `readme-preview-dark.svg` and `readme-preview-light.svg`: The dual-theme Pokémon card showcase for `README.md`.
- `badge-dark.svg` and `badge-light.svg`: The compact repository summary badge for `README.md` headers.
- `badges/<login>.svg`: One standalone Pokémon card SVG badge for each contributor.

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
node dist-cli/cli.js doctor
```

### 5.2 `demo [dir]`

Creates an offline demo binder in `dir`. The default directory is `.contribdex/demo`.

```bash
node dist-cli/cli.js demo .contribdex/demo
```

### 5.3 `generate`

Collects contributor data, merges evolution history, and writes all output files.

```bash
node dist-cli/cli.js generate [options]
```

| Option | Default | Description |
| :--- | :--- | :--- |
| `--repo <owner/name>` | Auto-detected | Sets the repository slug. |
| `--provider <name>` | `auto` | Sets the provider (`auto`, `git`, `github`, or `gitlab`). |
| `--token <token>` | Env var | Sets the API token. Defaults to `GITHUB_TOKEN` or `GITLAB_TOKEN`. |
| `--state <path\|url>` | None | Loads a previous `pokedex.json` file to keep card history. |
| `--out <dir>` | `dist` | Sets the output directory. |
| `--pages-url <url>` | None | Makes the README preview and card badges clickable and adds deep links to PR summaries. |
| `--update-readme` | `false` | Updates `README.md` between the ContribDex markers. |
| `--readme-mode <mode>` | `preview` | Sets the README embed mode: `preview` (top-5 dual-theme showcase) or `badges` (clickable individual Pokémon card SVGs). |
| `--pr-out <file>` | None | Writes a Markdown PR delta summary to `file`. |
| `--max-pages <n>` | `5` | Sets the maximum API pagination depth. |
| `--include-bots` | `false` | Includes bot accounts in the binder. |

### 5.4 `render <pokedex.json>`

Rebuilds `index.html` and the SVG previews from an existing `pokedex.json` file without network calls.
Use this command after you edit `pokedex.json` manually.

```bash
node dist-cli/cli.js render .contribdex/pokedex.json --out .contribdex --update-readme
```

### 5.5 `pr`

Compares two `pokedex.json` files and generates a Markdown summary of new and evolved cards.

```bash
node dist-cli/cli.js pr \
  --prev .contribdex/pokedex.json \
  --next dist/pokedex.json \
  --pages-url https://owner.github.io/repo/ \
  --out dist/pr-delta.md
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
| `v` | 100 |
| `vmax` | 300 |
| `gold` | 800 |

### Evolution Rules

- When a contributor reaches a higher tier, ContribDex appends a new card to their `cards` list.
- ContribDex never deletes old cards.
- ContribDex never lowers a contributor's `highestRarity`.

---

## 7. Pokémon Card Badges in `README.md`

ContribDex generates three SVG badge formats that work inside GitHub and GitLab `README.md` files (Camo-safe, zero JavaScript, zero external image requests):

1. **Top-5 Pokémon Card Showcase (`--readme-mode preview`, default)**:
   Displays the top 5 contributors as miniature Pokémon cards with dark and light theme support (`readme-preview-dark.svg` and `readme-preview-light.svg`).
2. **Individual Pokémon Card Wall (`--readme-mode badges`)**:
   Displays one clickable Pokémon card SVG per contributor (`badges/<login>.svg`). When `--pages-url` is set, each card links directly to `#card=<login>&serial=<n>` in the 3D binder.
3. **Compact Header Summary Badge (`badge-dark.svg` / `badge-light.svg`)**:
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

## 8. Free GitHub Pages Deployment

GitHub removes JavaScript and custom CSS from `README.md` for security.
To give contributors an interactive 3D thank-you page at zero cost, deploy `.contribdex/` to **GitHub Pages** (free for all public repositories).

1. Open your repository on GitHub.
2. Go to **Settings -> Pages**.
3. Under **Build and deployment -> Source**, select **GitHub Actions**.
4. Copy [`templates/contribdex-pages.yml`](../templates/contribdex-pages.yml) to `.github/workflows/contribdex.yml`.
5. Add these markers to your `README.md`:

```markdown
<!-- CONTRIBDEX:START -->
<!-- CONTRIBDEX:END -->
```

6. Push to `main`.

GitHub Actions updates `.contribdex/` and `README.md`, then publishes the interactive 3D binder to:

```text
https://<owner>.github.io/<repo>/
```

Every Pokémon card badge in `README.md` links directly to the live binder.

> [!NOTE]
> For private repositories on GitHub, GitHub Pages requires GitHub Pro or Team. The default CI workflow automatically skips Pages deployment on private repos unless you set repository variable `ENABLE_GITHUB_PAGES=true`.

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
    - npx contribdex --provider auto --repo "$CI_PROJECT_PATH" --state .contribdex/pokedex.json --out .contribdex --pages-url "$CI_PAGES_URL" --update-readme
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
    - npx contribdex --provider auto --repo "$CI_PROJECT_PATH" --state .contribdex/pokedex.json --out dist --pages-url "$CI_PAGES_URL" --pr-out dist/pr-delta.md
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
- **Rarity selector**: Filters cards by tier (`gold`, `vmax`, `v`, `holo`, `common`).
- **Best card / All cards toggle**: Switches between the top card per contributor and the full card history.
- **Card click**: Opens the large inspection modal with 3D tilt and the evolution lineage strip.
- **🔗 Link**: Copies the direct URL to the selected card.
- **⬇ SVG**: Downloads the selected card as a standalone SVG file.

### URL Parameters

| Parameter | Example | Effect |
| :--- | :--- | :--- |
| `?preset=<name>` | `index.html?preset=pokemon` | Selects a visual theme preset (`apple`, `pokemon`, `midnight`, `emerald`, `sunset`, `mono`). |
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
| `pokemon` | Vibrant collector blue and gold accent, energetic ambient backdrop. |
| `midnight` | Deep indigo and violet studio dark palette. |
| `emerald` | Botanical emerald and teal accent. |
| `sunset` | Warm amber, coral, and rose ambient palette. |
| `mono` | Pure monochrome editorial aesthetic with zero ambient glow. |

### Complete Example

```yaml
theme:
  preset: apple     # apple | pokemon | midnight | emerald | sunset | mono
  mode: auto        # auto | light | dark
  # accent: "#0071e3"

project:
  name: ContribDex
  tagline: Turn Git contributors into collectible 3D holographic Pokémon cards.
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
  v: 100
  vmax: 300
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
