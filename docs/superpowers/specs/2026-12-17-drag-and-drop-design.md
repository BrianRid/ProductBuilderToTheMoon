# Feature 1 — Drag & drop entre colonnes (et réordonnancement)

Issue : #1 · Date : 2026-12-17 · Taille : petite feature

## Intention

Permettre de déplacer une carte à la souris (ou au clavier) d'une colonne à
l'autre (To Do / In Progress / Done) **et** de changer son ordre dans une
même colonne. Le contexte est l'atelier Git/GitHub : on veut une feature
propre et contenue, livrée par PR, qui crée le moins de conflits possible
avec les 6 autres features.

## Objectifs

- Glisser une carte vers une autre colonne, à la position voulue.
- Glisser une carte plus haut ou plus bas dans sa colonne.
- Déposer dans une colonne vide (la carte y devient la seule carte).
- Pendant le glisser : aperçu de la carte sous le curseur, et les autres
  cartes s'écartent pour montrer où elle va atterrir.
- Lâcher hors d'une colonne ou appuyer sur Échap : rien ne change.
- Utilisable au clavier (Espace pour saisir, flèches, Espace pour poser).

## Hors périmètre

- Réordonner les colonnes elles-mêmes.
- Persistance (feature 5) : l'ordre vit dans le state, la feature 5 le
  sauvegardera telle quelle.
- Traduire en français les annonces de lecteur d'écran de dnd-kit (on garde
  celles par défaut).

## Anti-objectifs

- Casser l'interaction avec la carte : le double-clic de l'édition inline
  (feature 3) et le bouton de suppression (feature 4) doivent continuer à
  marcher.
- Réintroduire l'erreur d'hydratation de l'issue #20.
- Modifier le type `Card` (la feature 7 l'étend déjà).

## Approches envisagées

| | Approche | Verdict |
|---|---|---|
| **A** | `@dnd-kit/core` + `@dnd-kit/sortable`, l'ordre d'une colonne = l'ordre des cartes dans `state.cards` | **Retenue** |
| B | Même lib, champ `position` sur chaque carte | Écartée : modifie `Card`, renumérotation à gérer, plus de conflits avec les features 2 et 7, résultat identique |
| C | Drag & drop HTML5 natif | Écartée : ni tactile ni clavier, retours visuels pénibles à coder pour le réordonnancement |

`@dnd-kit/react` (v0.5) est écartée : trop jeune, moins documentée.

## Décisions

### Modèle de données

- Aucun champ ajouté à `Card`. L'ordre d'affichage d'une colonne est l'ordre
  relatif de ses cartes dans `state.cards` (`board.tsx` filtre déjà sans
  réordonner).
- Nouvelle action dans `BoardAction` :
  `{ type: "MOVE_CARD"; cardId: string; toColumnId: ColumnId; toIndex: number }`
- `toIndex` = position voulue **parmi les cartes de la colonne de
  destination, la carte déplacée exclue** (0 = en haut).
- Le reducer : retire la carte, met à jour son `columnId`, puis la réinsère
  dans `state.cards` juste avant la carte qui occupe `toIndex` dans la
  colonne de destination (ou après la dernière carte de cette colonne si
  `toIndex` ≥ nombre de cartes ; en fin de tableau si la colonne est vide).
- `toIndex` négatif → ramené à 0. `cardId` inconnu → state renvoyé tel quel.
  Déplacement sans effet (même colonne, même position) → state renvoyé tel
  quel (même référence).

### Interface (dnd-kit)

- Dépendances : `@dnd-kit/core` et `@dnd-kit/sortable` (+ `@dnd-kit/utilities`
  pour `CSS.Transform` si besoin).
- `board.tsx` : `DndContext` avec un **`id` fixe** (ex. `"board-dnd"`) contre
  l'erreur d'hydratation ; capteurs `PointerSensor` avec
  `activationConstraint: { distance: 5 }` (laisse passer clics et
  double-clics) et `KeyboardSensor` avec `sortableKeyboardCoordinates` ;
  détection de collision `closestCorners` ; un `DragOverlay` qui affiche la
  carte saisie.
- `column.tsx` : un `SortableContext` (stratégie verticale) par colonne, et
  la zone de cartes enregistrée comme `useDroppable` avec l'id de la colonne,
  pour pouvoir déposer dans une colonne vide ou sous la dernière carte.
- Nouveau `components/sortable-card.tsx` : enveloppe `useSortable` autour de
  `<Card>`. **On ne modifie pas `card.tsx`**, déjà touché par les features
  3, 4 et 7. La carte d'origine reste visible en atténué pendant le glisser.

### Tests

- Le reducer (`MOVE_CARD`) est couvert par des tests unitaires : changement
  de colonne, réordonnancement vers le haut et vers le bas, colonne vide,
  index hors bornes, carte inconnue, déplacement sans effet.
- Vérification manuelle dans le navigateur : souris, clavier, Échap, colonne
  vide, et pas d'erreur d'hydratation dans la console.
- `npm run lint` et `npm run build` passent (CI).

## Laissé au builder

- Comment faire s'écarter les cartes d'une autre colonne pendant le glisser
  (le schéma multi-conteneurs classique de dnd-kit dispatche `MOVE_CARD` dans
  `onDragOver` au changement de colonne, puis dans `onDragEnd` ; il faut alors
  remettre l'état d'avant si le glisser est annulé).
- Le choix de l'outil de test (le projet n'en a pas encore).
- Le style exact de l'aperçu et de la carte atténuée, dans les couleurs du
  thème existant (`bg-panel-raised`, `border-signal`…).
