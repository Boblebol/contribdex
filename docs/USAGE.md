# ContribDex Usage Guide

This guide explains how to install, configure, and run ContribDex.
This document uses Simplified Technical English (ASD-STE100) for clarity.

---

## 1. Prerequisites

Make sure that your environment meets these requirements:

- Node.js version 20.0.0 or higher.
- Git installed on your system.
- Full Git history (`fetch-depth: 0`) when you run ContribDex in CI.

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
- `readme-preview-dark.svg`: The dark theme preview image for `README.md`.
- `readme-preview-light.svg`: The light theme preview image for `README.md`.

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
| `--pages-url <url>` | None | Makes the README preview clickable and adds deep links to PR summaries. |
| `--update-readme` | `false` | Updates `README.md` with the dual-theme `<picture>` block. |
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

```text
score = (commits * 2) + (prsMerged * 10) + (issuesClosed * 3) + round(log2(1 + additions + deletions) * 5)
```

The logarithm limits the effect of large diffs. Large generated files do not inflate a score.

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

## 7. GitHub Actions Setup

Follow these steps to automate ContribDex on `main` and on pull requests.

1. Create `.github/workflows/contribdex.yml` in your repository.
2. Add this workflow content:

```yaml
name: ContribDex

on:
  push:
    branches: [main]
  pull_request:
  workflow_dispatch:

permissions:
  contents: read
  issues: read
  pull-requests: read

jobs:
  contribdex-main:
    if: github.event_name == 'push' || github.event_name == 'workflow_dispatch'
    permissions:
      contents: write
      issues: read
      pull-requests: read
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - uses: Boblebol/contribdex@main
        with:
          repo: ${{ github.repository }}
          provider: auto
          token: ${{ secrets.GITHUB_TOKEN }}
          state: .contribdex/pokedex.json
          out: .contribdex
          update-readme: 'true'

      - name: Commit updated binder
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add .contribdex/pokedex.json .contribdex/readme-preview-dark.svg .contribdex/readme-preview-light.svg .contribdex/readme-preview.svg .contribdex/index.html README.md
          if ! git diff --cached --quiet; then
            git commit -m "chore(contribdex): update contributor binder [skip ci]"
            git push
          fi

  contribdex-pr:
    if: github.event_name == 'pull_request'
    permissions:
      contents: read
      issues: read
      pull-requests: write
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - uses: Boblebol/contribdex@main
        with:
          repo: ${{ github.repository }}
          provider: auto
          token: ${{ secrets.GITHUB_TOKEN }}
          state: .contribdex/pokedex.json
          out: dist
          pr-out: dist/pr-delta.md

      - name: Post or update PR comment
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          PR_NUMBER: ${{ github.event.pull_request.number }}
          REPO: ${{ github.repository }}
        run: |
          node -e '
            const fs = require("node:fs");
            const body = fs.readFileSync("dist/pr-delta.md", "utf8");
            const headers = {
              Authorization: `Bearer ${process.env.GH_TOKEN}`,
              Accept: "application/vnd.github+json",
              "User-Agent": "contribdex-ci",
            };
            const base = `https://api.github.com/repos/${process.env.REPO}`;
            (async () => {
              const res = await fetch(`${base}/issues/${process.env.PR_NUMBER}/comments?per_page=100`, { headers });
              const comments = res.ok ? await res.json() : [];
              const existing = Array.isArray(comments)
                ? comments.find((c) => typeof c.body === "string" && c.body.includes("<!-- CONTRIBDEX-PR -->"))
                : null;
              const url = existing
                ? `${base}/issues/comments/${existing.id}`
                : `${base}/issues/${process.env.PR_NUMBER}/comments`;
              const method = existing ? "PATCH" : "POST";
              const out = await fetch(url, {
                method,
                headers: { ...headers, "Content-Type": "application/json" },
                body: JSON.stringify({ body }),
              });
              if (!out.ok) process.exit(1);
            })();
          '
```

3. Add the markers to your `README.md` at the location where you want the preview:

```markdown
<!-- CONTRIBDEX:START -->
<!-- CONTRIBDEX:END -->
```

4. Push your changes to `main`.

---

## 8. GitLab CI Setup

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
    - npx contribdex --provider auto --repo "$CI_PROJECT_PATH" --state .contribdex/pokedex.json --out .contribdex --update-readme
  artifacts:
    paths:
      - .contribdex/

contribdex:mr:
  image: node:20-alpine
  rules:
    - if: '$CI_PIPELINE_SOURCE == "merge_request_event"'
  script:
    - apk add --no-cache git
    - npx contribdex --provider auto --repo "$CI_PROJECT_PATH" --state .contribdex/pokedex.json --out dist --pr-out dist/pr-delta.md
    - cat dist/pr-delta.md
  artifacts:
    paths:
      - dist/pr-delta.md
```

Set the `GITLAB_TOKEN` CI/CD variable if you want profile and merge request enrichment from the GitLab API.

---

## 9. Viewer Controls and URL Parameters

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
| `?theme=dark` | `index.html?theme=dark` | Forces dark theme. |
| `?theme=light` | `index.html?theme=light` | Forces light theme. |
| `?present=1` | `index.html?present=1` | Hides the top header and filter controls for clean embeds. |
| `#card=<login>&serial=<n>` | `index.html#card=Boblebol&serial=2` | Opens the inspection modal on the specified card. |
| `#rarity=<tier>` | `index.html#rarity=gold` | Filters the binder to the specified rarity tier. |
| `#q=<text>` | `index.html#q=alex` | Pre-fills the search input. |

---

## 10. Troubleshooting

### `fetch-depth` Warning or Missing Commits in CI

**Cause**: CI performed a shallow clone (`fetch-depth: 1`).
**Solution**: Set `fetch-depth: 0` in `actions/checkout@v4` or `GIT_DEPTH: "0"` in GitLab CI.

### `Orphan CONTRIBDEX marker found in README.md`

**Cause**: `README.md` contains only `<!-- CONTRIBDEX:START -->` or only `<!-- CONTRIBDEX:END -->`.
**Solution**: Make sure that both markers are present as a matching pair.

### HTTP 403 or Rate Limit Errors on GitHub

**Cause**: The workflow does not have `issues: read` and `pull-requests: read` permissions, or `GITHUB_TOKEN` is missing.
**Solution**: Set `GITHUB_TOKEN` and add `issues: read` and `pull-requests: read` under `permissions:` in your workflow.

### Duplicate Contributor Entries Across Emails

**Cause**: A contributor used multiple Git email addresses.
**Solution**: Add a `.mailmap` file at the root of your repository to map secondary emails to one primary identity.
