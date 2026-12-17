@AGENTS.md

# Product Builder To The Moon — guide pour Claude

Board Kanban Next.js construit collectivement lors d'un atelier Git/GitHub :
un socle commun, puis 7 features livrées chacune par une pull request (PR)
par un·e participant·e différent·e. Le détail de l'atelier est dans
[`WORKSHOP.md`](./WORKSHOP.md) — c'est la référence en cas de doute.

## Stack

- **Next.js 16.3** (App Router) — version récente avec des changements
  cassants : lire le guide concerné dans `node_modules/next/dist/docs/` avant
  d'utiliser une API Next (voir `AGENTS.md`).
- **React 19.2**, **TypeScript 5** en mode `strict`, alias `@/*` → racine.
- **Tailwind CSS 4** : les jetons de design sont déclarés dans le bloc
  `@theme` de `app/globals.css` (pas de `tailwind.config`).
- Polices IBM Plex Sans / Plex Mono via `next/font/google`.
- **@dnd-kit** (core, sortable, utilities) pour le drag & drop, ajouté par la
  feature 1. Pas de lib de toast : une feature qui en a besoin l'ajoute dans
  sa propre branche.
- Tests unitaires avec le runner natif de Node (`node:test`), fichiers
  `board/*.test.ts` (imports avec extension `.ts`).

## Commandes

```bash
npm install      # dépendances
npm run dev      # http://localhost:3000
npm run lint     # ESLint (config next/core-web-vitals + typescript)
npm run build    # build de prod — doit passer avant toute PR
npm test         # tests unitaires board/*.test.ts
```

Après un rebase qui modifie `package.json`, relancer `npm install` avant de
builder.

La CI (`.github/workflows/ci.yml`) lance `npm ci`, `npm run lint` puis
`npm run build` sur chaque PR vers `main`.

## Architecture du socle

```mermaid
flowchart TD
  page["app/page.tsx"] --> provider["BoardProvider<br/>board/board-context.tsx"]
  provider --> pill["StatusPill<br/>components/status-pill.tsx"]
  provider --> board["Board<br/>components/board.tsx"]
  board --> col["Column ×3<br/>components/column.tsx"]
  col --> card["Card<br/>components/card.tsx"]
  provider -. "useReducer" .-> reducer["boardReducer<br/>board/reducer.ts"]
  reducer -. "types" .-> types["board/types.ts<br/>Card · ColumnId · BoardAction"]
```

- **État unique** : `BoardState = { cards: Card[] }`, géré par `useReducer`
  dans `BoardProvider`. Les composants lisent et dispatchent via `useBoard()`.
- **Persistance** (feature 5, mergée) : `BoardProvider` sauvegarde l'état
  dans le `localStorage` à chaque changement et le restaure à l'ouverture ;
  toute nouvelle action du reducer est donc persistée sans rien faire de plus.
  Voir sa spec pour ce qu'elle attend des autres features.
- **Points d'extension** : chaque feature ajoute **un variant** à l'union
  `BoardAction` (`board/types.ts`) et **un `case`** dans `boardReducer`
  (`board/reducer.ts`). Ne jamais réécrire ni supprimer les variants des
  autres (le `NOOP` initial compris).
- Les colonnes (`todo`, `in-progress`, `done`) sont définies en dur dans
  `components/board.tsx` ; les cartes sont rendues dans l'ordre du tableau.
- Le numéro affiché sous une carte (`#01`) est **extrait des chiffres de son
  `id`** dans `components/card.tsx` : un id sans chiffres ou un UUID casse
  l'affichage.

## Règles de code

- Composants qui utilisent un hook ou un événement : directive `"use client"`
  en tête de fichier.
- Mises à jour du state **immuables** (nouveaux tableaux/objets, jamais de
  `push` ni de mutation).
- Styles uniquement en classes Tailwind basées sur les jetons du thème
  (`bg-panel`, `text-paper`, `border-line`, `text-signal`…) ; pas de couleur
  en dur ni de CSS ad hoc. Un nouveau jeton se déclare dans `@theme`.
- Textes d'interface **en français**.
- Accessibilité : vrais `<label>`, navigation clavier complète, erreurs
  annoncées (`aria-invalid`, `aria-describedby`, `role="alert"`).
- Rester dans le périmètre de sa feature : ne pas toucher aux fichiers des
  autres features sans nécessité, pour limiter les conflits.

## Workflow Git de l'atelier

- Branche : `feature/<prénom>-<slug>` (ex. `feature/helene-formulaire-ajout-carte`),
  partie de `main` à jour.
- Commits petits et explicites. Ne jamais pousser directement sur `main`.
- Avant la PR : `git fetch` + `git rebase` sur le `main` de Brian ; en cas de
  conflit sur `types.ts` / `reducer.ts`, **garder les deux côtés** (procédure
  dans `WORKSHOP.md`), puis `npm run build` et `git push --force-with-lease`.
- PR vers `main` de `BrianRid/ProductBuilderToTheMoon` : remplir le template
  `.github/pull_request_template.md`, lier l'issue (`Closes #N`), demander une
  review à un·e autre participant·e. CI verte + 1 review approuvée avant merge.
- Ne jamais commiter, pousser ni ouvrir de PR sans demande explicite.

## Dépôts distants (copie locale de Hélène)

- `origin` → `helenemai-learning/ProductBuilderToTheMoon` (fork personnel)
- `upstream` → `BrianRid/ProductBuilderToTheMoon` (dépôt de l'atelier, cible
  des PR). La branche de feature est poussée sur `upstream` (accès
  collaborateur requis sur le dépôt de Brian).

## Feature en cours : n°2 — Formulaire d'ajout de carte

Responsable : Hélène · Issue [#2](https://github.com/BrianRid/ProductBuilderToTheMoon/issues/2)
· Branche `feature/helene-formulaire-ajout-carte`.

Avant tout travail sur cette feature, lire sa spec :
[`docs/specs/2026-12-17-formulaire-ajout-carte.md`](./docs/specs/2026-12-17-formulaire-ajout-carte.md)
(objectif, hors scope, comportement, design, accessibilité, changements par
fichier, vérification, dépendances).

## Specs de l'équipe

Convention commune : une spec par feature dans
`docs/specs/YYYY-MM-DD-<slug>.md`, recensée dans le tableau de
[`docs/specs/README.md`](./docs/specs/README.md), livrée **dans la PR de sa
feature**. En cas de conflit sur ce tableau, garder les liens des deux côtés.
Lire la spec d'une autre feature avant de toucher à ses fichiers.

## Historique utile

La session 1 de l'atelier (septembre 2026) a été remise à zéro ; son travail
reste consultable sous le tag `session-1-2026-09`
(`git show session-1-2026-09:<chemin>`). Référence possible, mais ne pas
recopier : la session actuelle repart du socle.
