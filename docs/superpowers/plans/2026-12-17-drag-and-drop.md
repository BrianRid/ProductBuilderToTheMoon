# Feature 1 — Drag & drop entre colonnes : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

## Context

Feature 1 de l'atelier Git/GitHub (issue #1). On veut pouvoir déplacer une
carte du board Kanban d'une colonne à l'autre et la réordonner dans sa
colonne, par glisser-déposer (souris et clavier). Le design validé est dans
`docs/superpowers/specs/2026-12-17-drag-and-drop-design.md` (approche A :
`@dnd-kit/core` + `@dnd-kit/sortable`, l'ordre d'une colonne = l'ordre des
cartes dans `state.cards`, nouvelle action `MOVE_CARD`). La feature doit
créer le moins de conflits possible avec les 6 autres features.

**Goal:** déplacer et réordonner les cartes par drag & drop, via une action
`MOVE_CARD` testée.

**Architecture:** un reducer pur gère `MOVE_CARD` (retire la carte, la
réinsère dans `state.cards`). `board.tsx` héberge le `DndContext` et traduit
les événements dnd-kit en `MOVE_CARD` ; chaque colonne est une zone
déposable + `SortableContext` ; un nouveau `sortable-card.tsx` enveloppe la
carte existante.

**Tech Stack:** Next.js 16.3.5, React 19.2, TypeScript, Tailwind 4,
`@dnd-kit/core` ^6.3.1, `@dnd-kit/sortable` ^10.0.0, `@dnd-kit/utilities`,
tests avec le runner intégré de Node (`node:test`, Node 24 local).

**Spec:** `docs/superpowers/specs/2026-12-17-drag-and-drop-design.md`

**Branche :** `feature/rudy-drag-and-drop` (convention de `WORKSHOP.md`)

**Exécution :** subagent-driven (choix de Rudy) — un sous-agent par tâche, relu avant la suivante, puis relecture de toute la branche. La tâche 0 et la tâche 3 (push/PR) restent dans la session principale.

## Global Constraints

- Ne pas modifier le type `Card` ni `components/card.tsx`.
- `MOVE_CARD` = `{ type: "MOVE_CARD"; cardId: string; toColumnId: ColumnId; toIndex: number }`, `toIndex` compté dans la colonne d'arrivée, carte déplacée exclue.
- `DndContext` avec `id="board-dnd"` (issue #20, hydratation).
- `PointerSensor` avec `activationConstraint: { distance: 5 }` + `KeyboardSensor` avec `sortableKeyboardCoordinates`.
- Détection de collision `closestCorners`, stratégie `verticalListSortingStrategy`.
- `npm run lint` et `npm run build` doivent passer (CI, Node 20). Les tests ne tournent qu'en local (Node 24).
- Lire le guide Next pertinent dans `node_modules/next/dist/docs/` avant d'écrire du code client (consigne `AGENTS.md`).

## Review Focus

1. Un simple clic ou un double-clic sur une carte ne doit pas lancer de drag (le seuil de 5 px protège les features 3 et 4) → vérif manuelle, tâche 2.
2. Survoler une autre colonne puis annuler (Échap ou lâcher hors du board) doit remettre la carte exactement à sa place d'origine → vérif manuelle, tâche 2.
3. Déposer sous la dernière carte d'une colonne, ou dans une colonne vide, met la carte en dernier → test reducer (tâche 1) + vérif manuelle (tâche 2).
4. Le reducer ne doit jamais muter le state reçu → test `does not mutate the input state`, tâche 1.
5. Recharger la page ne doit afficher aucune erreur d'hydratation dans la console → vérif manuelle, tâche 2.

---

### Task 0: Branche et documents

- [ ] **Step 1:** `git switch -c feature/rudy-drag-and-drop` (depuis `main` à jour : `git pull` d'abord).
- [ ] **Step 2:** Copier ce plan vers `docs/superpowers/plans/2026-12-17-drag-and-drop.md`.
- [ ] **Step 3:** `npm install` (le dépôt n'a pas encore de `node_modules`).
- [ ] **Step 4: Commit**
  ```bash
  git add -- docs/superpowers
  git commit -m "Add design and plan for feature 1 (drag & drop)" -- docs/superpowers
  ```

### Task 1: Action `MOVE_CARD` dans le reducer (TDD)

**Files:**
- Modify: `board/types.ts`, `board/reducer.ts`, `package.json` (script `test`), `tsconfig.json`
- Create: `board/reducer.test.ts`

**Interfaces:**
- Produces: variante `MOVE_CARD` de `BoardAction` (forme dans Global Constraints) ; `boardReducer` la gère. La tâche 2 ne dispatche que cette action.

- [ ] **Step 1: Outillage de test.** Ajouter `"test": "node --test board/*.test.ts"` dans `package.json` ; ajouter `"allowImportingTsExtensions": true` dans `tsconfig.json` (autorisé car `noEmit: true`), pour que le test puisse importer `./reducer.ts` et que `next build` le vérifie quand même.

- [ ] **Step 2: Écrire les tests qui échouent** dans `board/reducer.test.ts` (`import { test } from "node:test"`, `import assert from "node:assert/strict"`, `import { boardReducer } from "./reducer.ts"`).
  Jeu de données : `a`, `b`, `c` dans `todo` (dans cet ordre), `d` dans `in-progress`, `done` vide. Helper `ids(state, col)` = ids de la colonne dans l'ordre de `state.cards`.
  ```ts
  // move = (cardId, toColumnId, toIndex) => boardReducer(s, { type: "MOVE_CARD", cardId, toColumnId, toIndex })
  test("moves a card to the end of another column")      // move("a","in-progress",99): ids(in-progress) = ["d","a"], ids(todo) = ["b","c"], card a.columnId === "in-progress"
  test("inserts at the top of another column")           // move("a","in-progress",0): ["a","d"]
  test("moves a card into an empty column")              // move("b","done",0): ids(done) = ["b"], ids(todo) = ["a","c"]
  test("reorders a card down within its column")         // move("a","todo",2): ["b","c","a"]
  test("reorders a card up within its column")           // move("c","todo",0): ["c","a","b"]
  test("clamps a negative index to 0")                   // move("d","todo",-3): ids(todo) = ["d","a","b","c"]
  test("returns the same state for an unknown card")     // assert.equal(move("zzz","done",0), s)
  test("returns the same state when nothing moves")      // assert.equal(move("b","todo",1), s)
  test("does not mutate the input state")                // deep-copy s avant, move("a","done",0), assert.deepEqual(s, copie)
  test("keeps the order of untouched columns")           // move("d","done",0): ids(todo) = ["a","b","c"]
  ```

- [ ] **Step 3:** `npm test` → FAIL (les déplacements renvoient le state inchangé, `NOOP`).

- [ ] **Step 4: Implémenter.** Dans `board/types.ts`, ajouter la variante à l'union `BoardAction` (garder `NOOP`). Dans `board/reducer.ts`, ajouter `case "MOVE_CARD": return moveCard(state, action);` et une fonction `moveCard(state: BoardState, action: Extract<BoardAction, { type: "MOVE_CARD" }>): BoardState` dans le même fichier :
  ```text
  card = trouver cardId ; absente → return state
  rest = cards sans la carte ; dest = rest filtrées sur toColumnId
  i = clamp(toIndex, 0, dest.length)
  si card.columnId === toColumnId et i === sa position actuelle dans sa colonne (carte exclue) → return state
  moved = { ...card, columnId: toColumnId }
  i < dest.length → insérer moved juste avant dest[i] dans rest
  sinon, dest non vide → insérer juste après dest[dest.length-1]
  sinon → ajouter en fin de rest
  return { ...state, cards: nouveau tableau }
  ```

- [ ] **Step 5:** `npm test` → 10 tests PASS (un avertissement Node sur le type de module est acceptable). Puis `npm run lint` et `npm run build` → OK.

- [ ] **Step 6: Commit**
  ```bash
  git add board/types.ts board/reducer.ts board/reducer.test.ts package.json tsconfig.json
  git commit -m "Add MOVE_CARD action to the board reducer"
  ```

### Task 2: Glisser-déposer dans l'interface

**Files:**
- Modify: `components/board.tsx`, `components/column.tsx`, `package.json`, `package-lock.json`
- Create: `components/sortable-card.tsx`

**Interfaces:**
- Consumes: `MOVE_CARD` (tâche 1) ; `useBoard()` de `board/board-context.tsx` ; `Card` de `components/card.tsx` (inchangé).
- Produces: `Column` reçoit une nouvelle prop `id: ColumnId` ; `SortableCard({ card }: { card: Card })`.
- Données dnd-kit : carte `useSortable({ id: card.id, data: { type: "card", columnId } })` ; colonne `useDroppable({ id: columnId, data: { type: "column", columnId } })`.

- [ ] **Step 1:** `npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities`.

- [ ] **Step 2: `components/sortable-card.tsx`** (`"use client"`) : `useSortable`, applique `transform` (`CSS.Transform.toString`) et `transition` sur un `div` enveloppant `<Card card={card} />`, avec `attributes` et `listeners`. Pendant le drag (`isDragging`) : `opacity-40`.

- [ ] **Step 3: `components/column.tsx`** : prop `id: ColumnId` ; la zone de cartes (le `div` flex existant) devient le `setNodeRef` du `useDroppable` ; ses enfants sont enveloppés dans `<SortableContext id={id} items={cards.map(c => c.id)} strategy={verticalListSortingStrategy}>` et rendent `SortableCard`. Pendant un survol (`isOver`), un léger fond (ex. `bg-signal/5`).

- [ ] **Step 4: `components/board.tsx`** : passe `id={column.id}` à `Column` ; enveloppe les colonnes dans `<DndContext id="board-dnd" sensors collisionDetection={closestCorners} onDragStart onDragOver onDragEnd onDragCancel>` + `<DragOverlay>` qui rend `<Card card={activeCard} />`. Logique :
  ```text
  colonneDe(over) = over.data.current.type === "column" ? over.id : over.data.current.columnId
  indexDe(over, col) = type column → nb de cartes de col (hors carte active) ; type card → index de la carte survolée dans col
  onDragStart  : mémoriser activeId + colonne et index d'origine (useRef)
  onDragOver   : si colonneDe(over) ≠ colonne actuelle de la carte → dispatch MOVE_CARD(activeId, colonneDe(over), indexDe(over))
  onDragEnd    : over null → comme onDragCancel ; sinon dispatch MOVE_CARD(activeId, colonneDe(over), indexDe(over)) ; vider activeId
  onDragCancel : dispatch MOVE_CARD(activeId, colonne d'origine, index d'origine) ; vider activeId
  ```
  (L'index d'une carte survolée dans sa propre colonne donne le même résultat que `arrayMove` avec la convention « carte exclue » du reducer.)

- [ ] **Step 5: Données de test temporaires.** Pour vérifier à la main, ajouter localement 3–4 cartes dans `initialBoardState` (`board/reducer.ts`). **Ne pas commiter ce changement** (`git restore board/reducer.ts` après la vérification).

- [ ] **Step 6: Vérifier dans le navigateur** (`npm run dev`, panneau navigateur) :
  - déplacer une carte vers une autre colonne, en haut, au milieu, sous la dernière ; vers « Done » vide ;
  - réordonner dans une colonne, vers le haut et vers le bas ;
  - clavier : Tab sur une carte, Espace, flèches, Espace ;
  - annuler : survoler une autre colonne puis Échap → la carte revient à sa place ; lâcher hors du board → idem ;
  - un clic ou un double-clic sur une carte ne déclenche pas de drag ;
  - recharger : aucune erreur d'hydratation dans la console ;
  - le compteur de chaque colonne et le compteur « cartes en vol » restent justes.

- [ ] **Step 7:** `git restore board/reducer.ts`, puis `npm test`, `npm run lint`, `npm run build` → tout passe.

- [ ] **Step 8: Commit**
  ```bash
  git add components/board.tsx components/column.tsx components/sortable-card.tsx package.json package-lock.json
  git commit -m "Drag and drop cards between and within columns"
  ```

### Task 3: Livraison

- [ ] **Step 1:** `git fetch origin && git rebase origin/main` ; en cas de conflit sur `types.ts` / `reducer.ts`, garder les deux variantes / les deux `case` (procédure de `WORKSHOP.md`), puis relancer `npm test`, `npm run lint`, `npm run build`.
- [ ] **Step 2:** **Demander l'accord de Rudy** avant de pousser et d'ouvrir la PR (action visible par l'équipe).
- [ ] **Step 3:** `git push -u origin feature/rudy-drag-and-drop`, puis ouvrir la PR vers `main` (`gh` n'est pas installé : lien GitHub affiché par le push) avec le template rempli, `Closes #1`, et une note pour les reviewers : il n'y a qu'une carte sur `main`, ajouter des cartes (ou attendre la feature 2) pour tester le réordonnancement.

## Verification (bout en bout)

- `npm test` : 10 tests du reducer passent.
- `npm run lint` et `npm run build` passent (ce que vérifie la CI).
- Parcours manuel de la tâche 2, étape 6, sans erreur dans la console.

## Notes d'exécution

- L'index de dépôt sur une carte survolée suit la convention `arrayMove` : index de la carte survolée dans la colonne d'arrivée, carte active incluse. Cela remplace la phrase de l'étape 4 de la tâche 2 (« index de la carte survolée dans col » hors carte active), qui donnait un mauvais résultat en descendant dans une colonne ou en déposant sur la carte active elle-même.
- La logique de cible de dépôt est dans `board/drop-target.ts` (`getDropTarget`, `keyboardTargets`), testée dans `board/drop-target.test.ts`. La suite compte désormais 17 tests.
- Ajouts par rapport au plan : une détection de collision personnalisée (colonne sous la carte, puis carte la plus proche ; aucune cible hors des colonnes, donc un lâcher dehors annule) et un `coordinateGetter` clavier qui limite les cibles aux cartes et aux colonnes vides.
