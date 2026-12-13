# Changelog

All notable changes to **ContribDex** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.2.2] - 2026-12-13

### Added
- Open-source governance & security suite: `CODE_OF_CONDUCT.md`, `SECURITY.md`, `.github/CODEOWNERS`, `.github/dependabot.yml`, `.github/PULL_REQUEST_TEMPLATE.md`, structured `.github/ISSUE_TEMPLATE/` forms, and `Branch Guard` workflow (100% GitHub Community Health).
- GitHub Marketplace polish: `author` metadata in `action.yml` and direct composite Action snippet (`uses: Boblebol/contribdex@v1`) in `README.md`.

### Changed
- Upgraded dev toolchain to TypeScript `7.0.2` (with explicit `"types": ["node"]` in `tsconfig.json`) and `@types/node` `26.6.12`.
- Upgraded GitHub Actions dependencies across workflows and `action.yml` (`actions/checkout@v7`, `actions/setup-node@v7`, `actions/configure-pages@v6`, `actions/deploy-pages@v5`, `actions/upload-pages-artifact@v5`).
- Hardened `README.md`, `docs/USAGE.md`, `SKILL.md`, and CLI `--help` examples to use `npx contribdex` as the primary installation method.

## [1.2.1] - 2026-12-13

### Added
- Official npm package publishing (`npx contribdex`) with provenance attestation in `release.yml`.
- Package registry metadata (`author`, `repository`, `homepage`, `bugs`, `publishConfig`) in `package.json` and npm badge / quickstart in `README.md`.

## [1.2.0] - 2026-12-13

### Added
- Minimal README-only mode (`--no-binder` CLI flag & `no-binder: true` Action/reusable workflow input) that writes only `contribdex.json` and the active `--readme-mode` SVGs without generating `index.html` or deploying Pages.
- CLI `-h` / `--help` and `-v` / `--version` flags.
- GitHub Actions Marketplace `branding` metadata (`layers` / `yellow`) in `action.yml`.
- Animated 3D holographic demo GIF, 5-rarity SVG card gallery (`docs/assets/gallery/`), and `1280×640` social preview (`docs/assets/social-preview.png`).
- Live interactive 5-rarity demo deployed at `/demo/` on GitHub Pages.
- Open-source governance files (`LICENSE`, `CONTRIBUTING.md`, `CHANGELOG.md`).

### Changed
- Rewrote `README.md` with visual-first structure, 60-second quickstart (including Minimal Mode), complete YAML/JSON data reference, and theme/rarity tables.
- Balanced offline demo contributor scores so all 5 rarities (`Common`, `Holo`, `Prism`, `Apex`, `Gold`) are represented.
- Replaced all card terminology, tier labels (`Prism` / `Apex`), state filename (`contribdex.json`), theme preset (`collector`), emblem SVG, and move pools with 100% original developer-themed assets.

## [1.1.0] - 2026-12-13

### Added
- Minimalist `chibi` README card mode (`--readme-mode chibi`, `84px` SVG cards for dense contributor walls).
- Reusable GitHub Actions workflow (`Boblebol/contribdex/.github/workflows/reusable.yml@v1`) with opt-in GitHub Pages deployment and fork-safe PR comments.
- `init` CLI command (`npx --yes github:Boblebol/contribdex init`) to scaffold `.contribdex/config.yml` and `.github/workflows/contribdex.yml`.
- Zero-dependency YAML config parser (`.contribdex/config.yml`) with 6 theme presets (`apple`, `collector`, `midnight`, `emerald`, `sunset`, `mono`), custom accent color, and project metadata hero.
- Full progression chain generation (`Common` → `Holo` → `Prism` → `Apex` → `Gold`) without skipped tiers, plus `--recalculate` flag.
- 3D card flip (front card / back contributor stats), damped `rAF` spring tilt physics, View Transitions, and WCAG AA contrast test gate.

### Fixed
- Hardened `action.yml` against shell injection by passing inputs via `env:` and quoted bash arrays.
- Fixed symlinked CLI execution (`npx contribdex`) via `realpathSync`.
- Prevented `$&`/`$'` corruption during HTML template injection.
- Fixed GitLab bot filtering, duplicate contributor summing, and `git log --numstat` rename path normalization.
- Fixed mobile sticky navbar alignment and dark-mode contrast across all 6 theme presets and 10 element types.

## [1.0.0] - 2026-12-12

### Added
- Initial release of **ContribDex** with zero runtime dependencies (Node.js 20+).
- Weighted log-capped scoring engine and append-only contributor lineage (`contribdex.json`).
- Git-agnostic provider (`git log --numstat` + `.mailmap`) with optional GitHub and GitLab API enrichment.
- Standalone single-file 3D holographic HTML binder (`index.html`), dual-theme README SVG previews, and PR delta Markdown generator.
- Composite GitHub Action (`action.yml`), GitLab CI template (`.gitlab-ci.yml`), and ASD-STE100 usage guide (`docs/USAGE.md`).
