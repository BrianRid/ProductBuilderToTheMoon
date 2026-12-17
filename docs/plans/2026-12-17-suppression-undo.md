# Feature 4 — Suppression avec confirmation + undo : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** supprimer une carte avec une confirmation dans la carte, puis un toast « Annuler » qui la remet à sa place.

**Architecture :** deux nouvelles actions dans le reducer (`DELETE_CARD`, `RESTORE_CARD`). `card.tsx` devient un composant client avec un état local `confirming`. Le toast vient de `sonner`, monté une fois dans `app/layout.tsx`.

**Tech Stack :** Next.js 16.3.5, React 19, TypeScript, Tailwind 4, `sonner`.

**Spec :** `docs/specs/2026-12-17-suppression-undo-design.md`

## Global Constraints

- Pas de lanceur de tests (pas de Vitest) : on vérifie avec `npx tsc --noEmit`, `npm run lint`, `npm run build` et un test manuel.
- Variants de `BoardAction` : un par ligne, `|` en tête.
- Libellés exacts : « Supprimer ? », « Oui », « Non », « Carte supprimée », « Annuler » ; `aria-label="Supprimer la carte"`.
- Toast : `<Toaster theme="dark" position="bottom-center" />`, durée par défaut (5 s).
- Couleurs : uniquement celles du thème (`app/globals.css`), aucune nouvelle couleur.
- Ne toucher qu'à `board/types.ts`, `board/reducer.ts`, `components/card.tsx`, `app/layout.tsx`, `package.json`, `package-lock.json`.
- AGENTS.md : cette version de Next.js a des changements ; lire `node_modules/next/dist/docs/` si une API Next est utilisée (ici a priori aucune nouvelle).

## Review Focus

1. Double clic sur « Annuler » (ou deux toasts qui restaurent la même carte) → pas de doublon : `RESTORE_CARD` ne fait rien si l'`id` existe déjà.
2. Restauration alors que d'autres cartes ont été supprimées entre-temps → l'index est borné : la carte revient en fin de liste au pire, jamais d'erreur.
3. Deux suppressions rapides puis « Annuler » sur les deux, dans n'importe quel ordre → les deux cartes reviennent.
4. « Non » → la carte est intacte ; la confirmation d'une carte n'affecte pas les autres cartes.
5. Clavier : 🗑, « Oui » et « Non » sont de vrais `<button>` atteignables avec Tab, et 🗑 devient visible au focus (`focus-visible`), pas seulement au survol.

---

### Task 1 : actions `DELETE_CARD` et `RESTORE_CARD`

**Files :**
- Modify : `board/types.ts`
- Modify : `board/reducer.ts`
- Test (jetable, non commité) : `/tmp/check-reducer.ts`

**Interfaces :**
- Produces :
  ```ts
  | { type: "DELETE_CARD"; id: string }
  | { type: "RESTORE_CARD"; card: Card; index: number }
  ```
  `boardReducer(state, action)` gère ces deux cas.

- [ ] **Step 1 : écrire le script de vérification jetable** `/tmp/check-reducer.ts`, qui importe `boardReducer` et vérifie avec `node:assert` :
  - `DELETE_CARD` sur `card-2` d'un state `[c1, c2, c3]` → `[c1, c3]`.
  - `DELETE_CARD` sur un id inconnu → state inchangé (même référence ou même contenu).
  - `RESTORE_CARD { card: c2, index: 1 }` sur `[c1, c3]` → `[c1, c2, c3]`.
  - `RESTORE_CARD { card: c2, index: 99 }` sur `[c1]` → `[c1, c2]`.
  - `RESTORE_CARD { card: c2, index: 0 }` sur `[c2]` → `[c2]` (pas de doublon).
- [ ] **Step 2 : le lancer, il doit échouer.** `node --experimental-strip-types /tmp/check-reducer.ts` → erreur (actions inconnues / assertions fausses). Si `--experimental-strip-types` n'existe pas dans cette version de Node, utiliser `npx tsx /tmp/check-reducer.ts`.
- [ ] **Step 3 : ajouter les deux variants** dans `board/types.ts` (format de Global Constraints), puis les deux `case` dans `board/reducer.ts` avant `default` : `DELETE_CARD` filtre par `id` ; `RESTORE_CARD` renvoie `state` si l'id existe, sinon insère avec `Math.min(index, cards.length)` via une copie du tableau.
- [ ] **Step 4 : relancer le script** → aucune sortie d'erreur ; puis `npx tsc --noEmit` → aucune erreur.
- [ ] **Step 5 : commit**
  ```bash
  git add -- board/types.ts board/reducer.ts
  git commit -m "Add DELETE_CARD and RESTORE_CARD to the board reducer" -- board/types.ts board/reducer.ts
  ```

### Task 2 : bouton 🗑, confirmation dans la carte et toast « Annuler »

**Files :**
- Modify : `components/card.tsx`
- Modify : `app/layout.tsx`
- Modify : `package.json`, `package-lock.json` (via `npm install sonner`)

**Interfaces :**
- Consumes : `DELETE_CARD`, `RESTORE_CARD` (Task 1) ; `useBoard()` → `{ state, dispatch }` de `@/board/board-context`.
- Produces : rien pour d'autres tâches. `Card({ card }: CardProps)` garde la même signature (`column.tsx` inchangé).

- [ ] **Step 1 : installer la dépendance.** `npm install sonner` → `sonner` apparaît dans `dependencies`.
- [ ] **Step 2 : monter le Toaster** dans `app/layout.tsx`, juste après `{children}` dans `<body>` : `<Toaster theme="dark" position="bottom-center" />` (import `{ Toaster } from "sonner"`).
- [ ] **Step 3 : réécrire `components/card.tsx`** :
  - `"use client"` en tête ; `useState(false)` pour `confirming`.
  - La carte devient `relative group`. Bouton 🗑 en haut à droite (`absolute`), `type="button"`, `aria-label="Supprimer la carte"`, caché par défaut et visible via `group-hover` et `focus-visible`, couleur `text-paper-dim` → `hover:text-signal`.
  - Si `confirming` : sous le titre, la ligne « Supprimer ? » + boutons « Oui » (`text-signal`) et « Non » (`text-paper-dim`) à la place du 🗑.
  - « Non » → `setConfirming(false)`.
  - « Oui » → `const index = state.cards.findIndex(c => c.id === card.id)`, `dispatch({ type: "DELETE_CARD", id: card.id })`, puis `toast("Carte supprimée", { action: { label: "Annuler", onClick: () => dispatch({ type: "RESTORE_CARD", card, index }) } })`.
- [ ] **Step 4 : vérifier.** `npx tsc --noEmit` et `npm run lint` → aucune erreur.
- [ ] **Step 5 : commit**
  ```bash
  git add -- components/card.tsx app/layout.tsx package.json package-lock.json
  git commit -m "Add card deletion with in-card confirmation and undo toast" -- components/card.tsx app/layout.tsx package.json package-lock.json
  ```

### Task 3 : vérification finale

**Files :** aucun.

- [ ] **Step 1 : build.** `npm run build` → « Compiled successfully », pas d'erreur de type.
- [ ] **Step 2 : test manuel** (`npm run dev`, http://localhost:3000), avec la carte d'exemple :
  1. Survol → 🗑 apparaît ; Tab jusqu'à la carte → 🗑 visible au focus.
  2. 🗑 → « Supprimer ? Oui / Non » → Non → carte intacte.
  3. 🗑 → Oui → carte disparue, compteur à 00, toast « Carte supprimée · Annuler ».
  4. Annuler → la carte revient, compteur à 01.
  5. Oui puis attendre 5 s → toast disparu, carte définitivement supprimée.
- [ ] **Step 3 : `git status`** → arbre propre (rien à commiter, pas de fichier jetable dans le repo).
