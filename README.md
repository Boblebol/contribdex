# 🃏 ContribDex

Générateur **CLI, CI & Agent Skill** (inspiré du fonctionnement d'[Archify](https://github.com/tt-a1i/archify)) qui transforme les contributeurs d'un dépôt GitHub ou GitLab en **collection interactive de cartes Pokémon holographiques 3D** (HTML standalone offline + JSON typé + SVG dual-theme README).

## Fonctionnalités
- **Zéro dépendance runtime** : Node.js 20+ natif (`fetch`, `util.parseArgs`, `node:crypto`).
- **Lignée d'évolution persistante** : chaque palier de rareté (`Common` → `Holo` → `V` → `VMAX` → `Gold`) débloque une nouvelle carte sans écraser les précédentes.
- **Workflow façon Archify** :
  - `contribdex doctor` : diagnostic rapide (Node, remote git auto-détecté, tokens).
  - `contribdex demo [dir]` : génère instantanément un classeur de démo hors-ligne (5 raretés + lignées).
  - `contribdex generate` : fetch API + merge state + HTML + SVGs dark/light + mise à jour README `<picture>`.
  - `contribdex render <pokedex.json>` : re-rend le HTML & SVGs hors-ligne après édition manuelle ou par agent IA.
  - `contribdex pr` : génère un résumé Markdown des nouvelles cartes & évolutions pour PR/release.
- **Viewer Runtime autonome (`dist/index.html`)** :
  - Thèmes **Dark / Light** (`?theme=dark|light` + toggle).
  - Mode **Présentation** (`?present=1`).
  - **Deep links** partageables (`#card=<login>&serial=<n>`, `#rarity=gold`, `#q=<search>`).
  - **Export intégré** : copie du lien direct + téléchargement SVG individuel de chaque carte.

## Démarrage rapide

```bash
npm install && npm run build

# Diagnostic environnement
node dist-cli/cli.js doctor

# Démo instantanée hors-ligne
node dist-cli/cli.js demo .contribdex/demo

# Génération sur un dépôt réel (auto-détecte git origin si --repo omis)
node dist-cli/cli.js generate --repo Boblebol/hermes_agents --out dist --update-readme --pages-url https://boblebol.github.io/hermes_agents/
```

## Contributeurs (ContribDex)

<!-- CONTRIBDEX:START -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./.contribdex/readme-preview-dark.svg" />
  <img alt="ContribDex" src="./.contribdex/readme-preview-light.svg" />
</picture>
<!-- CONTRIBDEX:END -->

> Viewer interactif : [`.contribdex/index.html`](./.contribdex/index.html)

## Architecture (Archify)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./.archify/architecture-dark.svg" />
  <img alt="ContribDex Architecture" src="./.archify/architecture-light.svg" />
</picture>

> Viewer interactif : [`.archify/architecture.html`](./.archify/architecture.html)
