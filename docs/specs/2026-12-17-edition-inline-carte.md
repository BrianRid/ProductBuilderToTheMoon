# Feature 3 — Édition inline d'une carte

- **Issue** : [#3](https://github.com/BrianRid/ProductBuilderToTheMoon/issues/3)
- **Branches** : `feature/steph-edition-inline` (v1, PR #21), puis
  `feature/steph-edition-inline-design` (v2, design de l'édition)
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
| Survol d'une carte | Un bouton crayon apparaît en haut à droite (« Modifier (ou double-clic) ») |
| Clic sur le crayon, ou double-clic sur la carte | La carte passe en mode édition : champ focus, texte entièrement sélectionné |
| Tab jusqu'à la carte + `Entrée` ou `F2` | Même chose (la carte a un anneau de focus ambre et le crayon devient visible). `Espace` reste réservé au déplacement (feature 1) |
| `Entrée` ou bouton **Valider** | Enregistre le titre (espaces de début/fin retirés) |
| Clic en dehors (blur) | Enregistre aussi — on ne perd pas sa saisie |
| `Échap` ou bouton **Annuler** | Annule, le titre d'origine est conservé |
| Titre vide ou uniquement des espaces | Message « Le titre ne peut pas être vide », **Valider** grisé, `Entrée` sans effet. Un clic en dehors revient à l'ancien titre |
| Titre inchangé | Aucune action n'est dispatchée, pas de retour « Modifié » |
| Après un enregistrement | « ✓ Modifié » s'affiche en vert à côté du `#NN` pendant 1,5 s ; au clavier, le focus revient sur la carte |
| Titre long | Le champ s'agrandit et passe à la ligne ; un retour à la ligne collé est remplacé par une espace |

## Design de l'édition (v2)

Objectif : que l'édition soit **découvrable**, **clairement visible** quand
elle est active, et qu'elle **confirme** l'enregistrement. Contrainte forte :
ne toucher que `components/card.tsx` et réutiliser les couleurs du thème
existant (`globals.css` n'est pas modifié), pour ne créer aucun conflit avec le
travail des autres.

| Problème (v1) | Réponse (v2) |
|---|---|
| Rien n'indique qu'une carte est modifiable | Crayon au survol / focus clavier, infobulle qui rappelle le double-clic |
| Le mode édition se distingue à peine | La carte « se soulève » : fond `ink` plus sombre, contour ambre fin, ombre portée ; libellé `TITRE · #NN` en mono ambre au-dessus du champ |
| Raccourcis cachés dans une ligne mono grise de 11 px | Vrais boutons **Annuler** (discret) et **Valider ↵** (ambre, plein) ; rappel « Échap pour annuler » |
| Titre vide annulé en silence | Message explicite en ambre, Valider désactivé |
| Aucun retour après l'enregistrement | « ✓ Modifié » en vert `complete`, éphémère |
| Champ d'une ligne qui coupe les titres longs | `textarea` qui grandit avec le contenu (`field-sizing: content`) |

```
Survol                          Édition
┌────────────────────────┐      ┌────────────────────────┐
│ Carte d'exemple     ✎  │      │ TITRE · #01            │
│ #01                    │      │ Carte d'exemple▌       │
└────────────────────────┘      │────────────────────────│
                                │ Échap pour annuler     │
Après enregistrement            │      Annuler [Valider↵]│
┌────────────────────────┐      └────────────────────────┘
│ Lancer la fusée        │
│ #01  ✓ Modifié         │
└────────────────────────┘
```

**Alternative écartée — proposition B « console de mission »** (branche
locale `feature/steph-edition-inline-design-b`, non poussée) : édition dans la
carte façon ligne de commande (invite `›`, police mono, touches cliquables
`↵` / `Esc`, compteur `/80`, flash ambre à l'enregistrement). Comparées côte à
côte le 2026-12-17, **A a été retenue** par la product designer : ses boutons
explicites sont plus lisibles pour tout le monde que les touches façon
terminal, et elle n'ajoute pas de nouvelle règle métier (B imposait une limite
de 80 caractères à aligner avec la feature 2).

Choix d'implémentation notables :

- Les boutons Annuler / Valider font `preventDefault()` sur `mousedown` : le
  champ garde le focus, sinon son `blur` enregistrerait avant que « Annuler »
  ne s'exécute.
- **La carte elle-même est l'arrêt de tabulation** (`tabIndex=0`, sans
  `role="button"` pour ne pas imbriquer de boutons) : `Entrée` / `F2`
  l'éditent, `Espace` la déplace (feature 1). Le crayon est un raccourci
  souris (`tabIndex=-1`), visible au survol et quand la carte a le focus.
  Voir « Conflit invisible avec la feature 1 » pour la raison.
- Accessibilité : `<label>` relié au champ, `aria-invalid` sur titre vide,
  message en `aria-live="polite"`, « Modifié » en `role="status"`.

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

- Composant client (`"use client"`) : `useBoard()` + state local `isEditing`,
  `draft`, `justSaved`.
- Hors édition : carte focusable (`aria-label` qui annonce « Entrée pour
  modifier le titre, Espace pour déplacer »), double-clic ou `Entrée` / `F2`
  pour éditer ; bouton crayon souris (`tabIndex=-1`).
- En édition : `<textarea>` contrôlé + boutons Annuler / Valider (voir
  « Design de l'édition »).
- `settledRef` évite le double enregistrement : quand Entrée / Échap / un
  bouton termine l'édition, le champ est démonté et le navigateur peut émettre
  un `blur` ; sans garde, ce blur ré-enregistrerait (ou écraserait une
  annulation).
- Le minuteur du « Modifié » est nettoyé au démontage de la carte.

## Vérification

```bash
npm run lint
npm run build
```

Scénarios manuels (`npm run dev`) :

1. Survoler « Carte d'exemple » → le crayon apparaît. Cliquer dessus → mode
   édition, texte sélectionné.
2. Taper « Lancer la fusée », cliquer **Valider** → nouveau titre +
   « ✓ Modifié » qui disparaît après ~1,5 s.
3. Rouvrir, taper autre chose, cliquer **Annuler** (ou `Échap`) → titre
   précédent conservé.
4. Rouvrir, tout effacer → message « Le titre ne peut pas être vide »,
   Valider grisé, `Entrée` sans effet. Cliquer ailleurs → ancien titre.
5. Double-clic sur la carte, taper un titre long, cliquer ailleurs → le titre
   est enregistré et passe sur plusieurs lignes.
6. Au clavier : Tab jusqu'à la carte, `Entrée`, taper, `Entrée` → le focus
   revient sur la carte.
7. Au clavier : Tab jusqu'à la carte, `Espace`, `→`, `Espace` → la carte passe
   dans la colonne suivante (drag & drop de la feature 1 toujours fonctionnel).
8. Cliquer sur le crayon → l'édition s'ouvre, aucun drag ne démarre.

## Dépendances avec les autres features

Aucune feature n'est *requise* pour livrer celle-ci : elle marche seule sur le
socle. Mais elle partage des fichiers et des comportements avec presque toutes
les autres.

| # | Feature | Conflit Git | Interaction fonctionnelle | À faire |
|---|---|---|---|---|
| 1 | Drag & drop | aucun conflit Git — **mergée (PR #23)** ; elle enveloppe la carte dans `sortable-card.tsx` | **Conflit invisible trouvé et corrigé** (voir section dédiée) : la feature 1 démarre le drag clavier sur la carte focusable de la v1 et ignore les boutons ; la v2 avait déplacé le focus sur le crayon → plus de drag au clavier. | Corrigé dans `card.tsx` : la carte redevient l'arrêt de tabulation. |
| 2 | Formulaire d'ajout | `types.ts`, `reducer.ts` (+`ADD_CARD`) | **Moyen.** Même règle métier : un titre ne peut pas être vide. | Aligner la validation (trim + non vide) ; idéalement une fonction partagée `normalizeTitle()` dans `board/`. |
| 4 | Suppression + undo | `types.ts`, `reducer.ts` (+`DELETE_CARD`), **`card.tsx`** (bouton supprimer dans la carte) | **Moyen.** Un double-clic sur le bouton supprimer ne doit pas ouvrir l'édition. Le coin haut-droit de la carte est déjà pris par le crayon (v2). | `stopPropagation()` sur le double-clic du bouton supprimer ; le placer à côté du crayon (même style, apparition au survol) ; le masquer pendant l'édition. Depuis la v2 la carte n'a plus `role="button"`, donc plus d'imbrication de boutons. |
| 5 | Persistance localStorage | aucun (`board-context.tsx` seulement) — **mergée (PR #22)** | **Vérifié après rebase :** un titre modifié survit au rechargement. Point design : la feature 5 affiche un « Sauvegardé » global, en plus du « ✓ Modifié » de la carte (double retour). | À trancher avec la personne de la feature 5 : garder les deux (local + global) ou n'en garder qu'un. |
| 6 | Recherche / filtre | aucun (nouveau `search-bar.tsx`, éventuellement `board.tsx`) | **Faible.** Une carte éditée peut sortir du filtre actif et disparaître juste après validation. | Rien à coder, comportement à garder en tête en test. |
| 7 | Labels + date d'échéance | `types.ts` (étend `Card`), `reducer.ts`, **`card.tsx`** | **Faible.** `EDIT_CARD` fait `{ ...card, title }` : les labels/dates sont conservés. | Fusion manuelle du JSX de `card.tsx` (garder le mode édition **et** les pastilles/date ; les pastilles se placent sous le titre, à côté du `#NN`). |

## Conflit invisible avec la feature 1 (drag & drop)

Au rebase sur `main` après le merge de la feature 1 (PR #23), **Git n'a
signalé aucun conflit** : la feature 1 n'a pas modifié `card.tsx`, elle
l'enveloppe dans `components/sortable-card.tsx`. Mais les deux features
reposaient sur des hypothèses incompatibles :

- **Feature 1** (codée contre la v1) : « la carte interne est l'élément
  focusable » ; le capteur clavier (`components/drag-sensors.ts`) démarre un
  drag avec `Espace` sur cette carte, et **ignore tout élément interactif**
  (`input`, `textarea`, `button`…, via `board/interactive-target.ts`).
- **Design v2** : la carte n'était plus focusable, seul le **bouton** crayon
  l'était.

Résultat après merge : au clavier, le seul élément atteignable était un
bouton, donc **impossible de déplacer une carte au clavier**. Lint, build et
tests passaient quand même.

**Résolution** (dans `card.tsx` uniquement, rien à changer côté feature 1) :
la carte redevient l'arrêt de tabulation (`tabIndex=0`), `Entrée` / `F2`
l'éditent comme en v1, `Espace` reste au drag ; le crayon passe en
`tabIndex=-1` (raccourci souris) et s'affiche aussi quand la carte a le focus.
Vérifié dans le navigateur : drag clavier vers « In Progress », édition au
clavier, crayon sans drag.

**Leçon :** un rebase « propre » ne garantit pas que deux features marchent
ensemble. Il faut relire ce que l'autre feature suppose du code qu'on modifie
(ici, ses commentaires dans `sortable-card.tsx` et `drag-sensors.ts`) et
retester les parcours croisés.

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

## Journal de la feature

Historique des étapes et des décisions, pour qu'un·e reviewer ou la
personne qui reprend la feature comprenne le chemin parcouru.

| Date | Étape | Branche / PR | Décision |
|---|---|---|---|
| 2026-12-17 | v1 fonctionnelle : `EDIT_CARD`, double-clic, Entrée / Échap / blur, titre vide ignoré | `feature/steph-edition-inline` → PR [#21](https://github.com/BrianRid/ProductBuilderToTheMoon/pull/21) | Version minimale qui répond à l'issue #3 |
| 2026-12-17 | Analyse des dépendances avec les 6 autres features | idem | Tableau « Dépendances avec les autres features » ajouté à la spec |
| 2026-12-17 | Revue design de la v1 : édition peu découvrable, mode édition peu visible, raccourcis cachés, aucun retour après enregistrement | — | Faire évoluer le design **dans `card.tsx` uniquement**, sans toucher aux fichiers des autres (`globals.css`, `column.tsx`, `board.tsx`) |
| 2026-12-17 | Proposition A « carte qui se soulève » | `feature/steph-edition-inline-design` | — |
| 2026-12-17 | Proposition B « console de mission » | `feature/steph-edition-inline-design-b` (locale, non poussée) | — |
| 2026-12-17 | Comparaison A / B côte à côte, sur deux boards réels | — | **A retenue** (voir « Alternative écartée ») |
| 2026-12-17 | PR #21 (v1) mergée dans `main`, puis feature 5 (PR #22) | `main` | — |
| 2026-12-17 | Rebase de la branche design sur `main` : **aucun conflit** (la feature 5 ne touche que `board-context.tsx` et l'index des specs). Lint, build et persistance vérifiés | `feature/steph-edition-inline-design` | Nouvelle PR à ouvrir vers `main` |
| 2026-12-17 | Feature 1 (PR #23) mergée pendant la rédaction de la PR. Nouveau rebase : aucun conflit Git, mais **conflit invisible** sur l'accès clavier | `feature/steph-edition-inline-design` | Carte de nouveau focusable, crayon en raccourci souris (voir « Conflit invisible avec la feature 1 ») |

### Prochaines étapes

1. Ouvrir la PR de `feature/steph-edition-inline-design` vers `main` (la v1
   est déjà dans `main`, la PR ne montre donc que le design et la doc).
2. Trancher avec la feature 5 le double retour « ✓ Modifié » / « Sauvegardé ».
3. Après le merge de la feature 2, rebaser sur `main` et résoudre le conflit
   sur `types.ts` / `reducer.ts` (voir « Notes Git »).
4. Prévenir les porteur·ses des features 4 et 7 du nouveau JSX de
   `card.tsx` (crayon en haut à droite, carte focusable, mode édition), qui
   conditionne leur fusion. Feature 4 : son bouton supprimer devra lui aussi
   être un raccourci souris ou rester atteignable sans casser le drag clavier.
5. Avant chaque merge : `git fetch` + rebase sur `main`, puis retester les
   parcours croisés (drag clavier + édition), pas seulement le build.
