# Feature 3 — Édition inline d'une carte

- **Issue** : [#3](https://github.com/BrianRid/ProductBuilderToTheMoon/issues/3)
- **Branche** : `feature/steph-edition-inline`
- **Date** : 2026-12-17

## Objectif

Pouvoir corriger le titre d'une carte directement sur le board, sans ouvrir
de modale : on double-clique sur la carte, son titre devient un champ texte,
on tape, on valide.

## Hors scope

- **Édition d'autres champs** que le titre (colonne, labels, date) : la
  colonne relève du drag & drop (feature 1), les labels/dates de la feature 7.
- **Message d'erreur** pour un titre vide : on revient simplement à l'ancien
  titre (voir plus bas). Pas de toast, pas de bordure rouge.
- **Historique / undo** d'une édition : Échap pendant l'édition suffit ; l'undo
  global est propre à la feature 4.
- **Persistance** : l'édition passe par le reducer, donc elle sera persistée
  automatiquement quand la feature 5 (localStorage) sera mergée.

## Comportement attendu

| Action | Résultat |
|---|---|
| Double-clic sur une carte | Le titre devient un champ texte, focus dedans, texte entièrement sélectionné |
| Carte focus au clavier (Tab) + `Entrée` ou `F2` | Même chose que le double-clic |
| `Entrée` dans le champ | Enregistre le titre (espaces de début/fin retirés) |
| Clic en dehors (blur) | Enregistre aussi — comportement « Trello », on ne perd pas sa saisie |
| `Échap` dans le champ | Annule, le titre d'origine est conservé |
| Titre vide ou uniquement des espaces | Rien n'est enregistré, la carte garde son ancien titre |
| Titre inchangé | Aucune action n'est dispatchée |

Pendant l'édition, la ligne `#NN` affiche un rappel discret :
« Entrée pour valider · Échap pour annuler ».

## Changements par fichier

### `board/types.ts`

Nouveau variant de l'union `BoardAction` :

```ts
| { type: "EDIT_CARD"; id: string; title: string }
```

### `board/reducer.ts`

Nouveau `case "EDIT_CARD"` : trim du titre, et si le résultat est vide l'état
est renvoyé tel quel (le reducer se protège lui-même, indépendamment de l'UI).
Sinon, seule la carte d'`id` correspondant voit son `title` remplacé.

### `components/card.tsx`

- Devient un composant client (`"use client"`) : il utilise `useBoard()` et
  un state local `isEditing` / `draft`.
- Hors édition : `role="button"`, focusable (`tabIndex=0`), `aria-label`
  explicite, `title` « Double-clic pour modifier ».
- En édition : un `<input>` contrôlé remplace le `<p>` du titre.
- Un `ref` `settledRef` évite le double enregistrement : quand `Entrée` ou
  `Échap` termine l'édition, l'input est démonté et le navigateur peut émettre
  un `blur` ; sans garde, ce blur ré-enregistrerait (ou écraserait une
  annulation).

## Vérification

```bash
npm run lint
npm run build
```

Scénarios manuels (`npm run dev`) :

1. Double-clic sur « Carte d'exemple », taper « Nouveau titre », `Entrée` →
   la carte affiche « Nouveau titre ».
2. Double-clic, taper autre chose, `Échap` → le titre précédent est conservé.
3. Double-clic, tout effacer (ou ne laisser que des espaces), `Entrée` → le
   titre précédent est conservé.
4. Double-clic, taper « Via blur », cliquer ailleurs sur le board → la carte
   affiche « Via blur ».
5. Tab jusqu'à la carte, `Entrée` → le champ s'ouvre ; le compteur de cartes
   du header et les autres colonnes ne bougent pas.

## Dépendances avec les autres features

Aucune feature n'est *requise* pour livrer celle-ci : elle marche seule sur le
socle. Mais elle partage des fichiers et des comportements avec presque toutes
les autres.

| # | Feature | Conflit Git | Interaction fonctionnelle | À faire |
|---|---|---|---|---|
| 1 | Drag & drop | `types.ts`, `reducer.ts` (+`MOVE_CARD`), **`card.tsx`** (la carte devient draggable) | **Fort.** Un drag peut démarrer sur un double-clic ou pendant la sélection de texte dans l'input. Le `KeyboardSensor` de dnd-kit utilise `Entrée`/`Espace` sur la carte focus, comme le raccourci d'édition. | Désactiver le drag pendant l'édition (`useDraggable({ disabled: isEditing })`), mettre une distance d'activation au `PointerSensor` (ex. 5 px), et garder `F2` seul pour l'édition clavier si `Entrée` est pris par dnd-kit. |
| 2 | Formulaire d'ajout | `types.ts`, `reducer.ts` (+`ADD_CARD`) | **Moyen.** Même règle métier : un titre ne peut pas être vide. | Aligner la validation (trim + non vide) ; idéalement une fonction partagée `normalizeTitle()` dans `board/`. |
| 4 | Suppression + undo | `types.ts`, `reducer.ts` (+`DELETE_CARD`), **`card.tsx`** (bouton supprimer dans la carte) | **Moyen.** Un double-clic sur le bouton supprimer ne doit pas ouvrir l'édition ; un `<button>` dans une `div role="button"` est un imbriquage d'éléments interactifs. | `stopPropagation()` sur le double-clic du bouton supprimer ; masquer ce bouton pendant l'édition ; envisager de remplacer le `role="button"` de la carte par un bouton « modifier » dédié. |
| 5 | Persistance localStorage | aucun (`board-context.tsx` seulement) | **Faible, positif.** Les titres édités passent par le reducer, ils seront donc persistés automatiquement. | Rien. |
| 6 | Recherche / filtre | aucun (nouveau `search-bar.tsx`, éventuellement `board.tsx`) | **Faible.** Une carte éditée peut sortir du filtre actif et disparaître juste après validation. | Rien à coder, comportement à garder en tête en test. |
| 7 | Labels + date d'échéance | `types.ts` (étend `Card`), `reducer.ts`, **`card.tsx`** | **Faible.** `EDIT_CARD` fait `{ ...card, title }` : les labels/dates sont conservés. | Fusion manuelle du JSX de `card.tsx` (garder l'`<input>` d'édition **et** les pastilles/date). |

## Notes Git

Dans l'ordre de merge suggéré par `WORKSHOP.md`, cette feature passe en 4ᵉ,
après la recherche (6), la persistance (5) et le formulaire d'ajout (2). Le
seul conflit attendu à ce moment-là est avec la feature 2, sur `types.ts` et
`reducer.ts` : garder **tous** les variants de `BoardAction` et **tous** les
`case` du switch, puis `npm run build`.

Les features 4, 7 et 1, mergées après, devront à leur tour fusionner
`card.tsx` avec cette version (voir le tableau ci-dessus).

## Dépendances

Aucune.
