# Labels colorés + date d'échéance — Plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Poser sur une carte un label de type (couleur = priorité), un label d'équipe et une date d'échéance via un panneau inline, avec mise en avant « bientôt » (J-2..J) et « en retard ».

**Architecture:** Données fixes et fonctions pures dans `board/card-details.ts` (testées avec `node --test`, sans dépendance). Une seule action `SET_CARD_DETAILS` dans le reducer. Affichage dans `card.tsx`, édition dans un nouveau `components/card-details-panel.tsx`. La date du jour n'est lue qu'après montage (`useSyncExternalStore`) pour éviter toute erreur d'hydratation.

**Tech Stack:** Next.js 16.3.5 (App Router), React 19.2, TypeScript, Tailwind 4. Tests : runner intégré de Node (`node --test`, Node ≥ 22.18 qui exécute le TypeScript nativement).

**Spec:** `docs/superpowers/specs/2026-12-17-labels-dates-carte-design.md`

## Global Constraints

- Les 3 champs ajoutés à `Card` sont **optionnels** : `label?: LabelId`, `team?: TeamId`, `dueDate?: string` (`YYYY-MM-DD`).
- Un seul variant `SET_CARD_DETAILS` dans `BoardAction`, un seul `case` dans le reducer.
- Aucune nouvelle dépendance npm ; `package.json`, `package-lock.json`, `tsconfig.json`, `globals.css` non modifiés.
- Labels (id → nom, priorité) : `urgent` Urgent, `bug` Bug → critique ; `fix` Fix, `a-traiter` À traiter → haute ; `evolution` Évolution, `cadrage` Cadrage, `a-tester` À tester → normale ; `discovery` Discovery → basse.
- Couleurs de priorité : critique rouge, haute orange, normale bleu, basse gris (classes Tailwind intégrées).
- Équipes (id = nom affiché) : `EC`, `EF`, `ROC`, `SMB`, `RCU`, `CDP`, `Arlequi`, `Dynamics`. Style neutre (contour), sans couleur de priorité.
- Échéance : « bientôt » si 0 ≤ jours restants ≤ 2 (textes « aujourd'hui », « demain », « dans 2 j ») en orange ; « en retard » si jours restants < 0 (texte « en retard ») en rouge + bordure gauche rouge. Colonne `done` : toujours « normal ».
- Date affichée en `fr-FR`, jour + mois court : `2026-12-12` → `12 déc.`
- Avant de coder un composant, lire le guide pertinent dans `node_modules/next/dist/docs/` (cf. `AGENTS.md`).
- Commits avec la ligne `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Fuseau horaire** : `2026-12-01` doit s'afficher « 1 déc. », jamais « 30 nov. » (parse UTC + affichage local). → test Task 1.
2. **Passage de mois / d'année** : aujourd'hui `2026-12-31`, échéance `2027-01-02` = « dans 2 j ». → test Task 1.
3. **Champ date vidé** : l'input renvoie `""` ; cela doit retirer l'échéance, pas stocker `""`. → test Task 2 (le reducer traite `""` comme `null`).
4. **Échap après plusieurs changements** restaure exactement l'état d'ouverture, y compris des champs qui étaient absents. → vérif manuelle Task 4.
5. **Hydratation** : aucune erreur React dans la console au chargement, même avec une échéance proche. → vérif manuelle Task 3.

---

### Task 1: Données fixes et fonctions pures

**Files:**
- Create: `board/card-details.ts`
- Test: `board/card-details.test.mjs`

**Interfaces:**
- Produces:
  - `type Priority = "critical" | "high" | "normal" | "low"`
  - `const LABELS: readonly { id: LabelId; name: string; priority: Priority }[]` (ordre du tableau des contraintes)
  - `type LabelId = "urgent" | "bug" | "fix" | "a-traiter" | "evolution" | "cadrage" | "a-tester" | "discovery"`
  - `const TEAMS: readonly TeamId[]`, `type TeamId = "EC" | "EF" | "ROC" | "SMB" | "RCU" | "CDP" | "Arlequi" | "Dynamics"`
  - `function getLabel(id: LabelId): { id; name; priority }`
  - `function toISODate(date: Date): string` — date **locale** → `YYYY-MM-DD`
  - `function daysUntil(dueDate: string, today: string): number` — différence en jours calendaires
  - `type DueStatus = "normal" | "soon" | "overdue"`
  - `function getDueStatus(dueDate: string, today: string, isDone: boolean): DueStatus`
  - `function dueHint(dueDate: string, today: string): string | null` — « aujourd'hui » / « demain » / « dans 2 j » / « en retard » / `null`
  - `function formatDueDate(dueDate: string): string` — `"12 déc."`
- Le fichier n'importe **rien** à l'exécution (seulement `import type` si besoin), pour être exécutable par `node --test`.

- [ ] **Step 1: Écrire les tests** dans `board/card-details.test.mjs` (`import test from "node:test"`, `import assert from "node:assert/strict"`, `import { … } from "./card-details.ts"`) :
  - `LABELS` a 8 entrées ; `getLabel("a-traiter")` → `{ name: "À traiter", priority: "high" }` ; `getLabel("discovery").priority === "low"`.
  - `TEAMS` deep-equal `["EC","EF","ROC","SMB","RCU","CDP","Arlequi","Dynamics"]`.
  - `toISODate(new Date(2026, 0, 5))` → `"2026-01-05"`.
  - `daysUntil("2026-12-17","2026-12-17") === 0`, `daysUntil("2026-12-19","2026-12-17") === 2`, `daysUntil("2026-12-16","2026-12-17") === -1`, `daysUntil("2027-01-02","2026-12-31") === 2`.
  - `getDueStatus` avec today `2026-12-17` : `"2026-12-20"` → `normal` ; `"2026-12-19"` → `soon` ; `"2026-12-17"` → `soon` ; `"2026-12-16"` → `overdue` ; `"2026-12-16"` avec `isDone=true` → `normal`.
  - `dueHint` avec today `2026-12-17` : `17` → `"aujourd'hui"`, `18` → `"demain"`, `19` → `"dans 2 j"`, `16` → `"en retard"`, `20` → `null`.
  - `formatDueDate("2026-12-12") === "12 déc."` ; `formatDueDate("2026-12-01") === "1 déc."`.
- [ ] **Step 2:** `node --test board/` → FAIL (module introuvable).
- [ ] **Step 3:** Implémenter `board/card-details.ts`. Parser `YYYY-MM-DD` avec `Date.UTC(y, m-1, d)` ; `daysUntil` = écart en ms / 86 400 000 ; `formatDueDate` via `Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" })`.
- [ ] **Step 4:** `node --test board/` → PASS ; `npx eslint board/` → aucune erreur.
- [ ] **Step 5:** Commit `Add fixed labels, teams and due-date helpers`.

### Task 2: Modèle et action `SET_CARD_DETAILS`

**Files:**
- Modify: `board/types.ts`, `board/reducer.ts`
- Test: `board/reducer.test.mjs`

**Interfaces:**
- Consumes: `LabelId`, `TeamId` (Task 1, en `import type`).
- Produces:
  - `Card` += `label?: LabelId; team?: TeamId; dueDate?: string`
  - `interface CardDetailsPatch { label?: LabelId | null; team?: TeamId | null; dueDate?: string | null }`
  - `BoardAction = { type: "NOOP" } | { type: "SET_CARD_DETAILS"; id: string; details: CardDetailsPatch }`

- [ ] **Step 1: Écrire les tests** (`import { boardReducer } from "./reducer.ts"`), sur un state de 2 cartes :
  - poser `{ label: "bug", team: "ROC", dueDate: "2026-12-20" }` sur `card-1` → ces 3 champs présents, `card-2` identique (même référence).
  - `details: { team: "EC" }` sur une carte qui a un label → label inchangé, team `"EC"`.
  - `details: { label: null }` → la clé `label` est **absente** de la carte (`!("label" in card)`).
  - `details: { dueDate: "" }` → clé `dueDate` absente.
  - `id` inconnu → retourne le **même** objet state (`assert.equal`).
- [ ] **Step 2:** `node --test board/` → FAIL.
- [ ] **Step 3:** Ajouter les types puis le `case "SET_CARD_DETAILS"` : pour chaque clé présente dans `details`, `null` ou `""` → supprimer la clé, sinon remplacer ; renvoyer `state` tel quel si aucune carte ne correspond.
- [ ] **Step 4:** `node --test board/` → PASS ; `npm run lint` et `npm run build` → OK.
- [ ] **Step 5:** Commit `Add SET_CARD_DETAILS action for labels, team and due date`.

### Task 3: Affichage sur la carte

**Files:**
- Create: `board/use-today.ts`
- Modify: `components/card.tsx`

**Interfaces:**
- Consumes: Task 1 (tout), `Card` (Task 2).
- Produces: `function useToday(): string | null` — `useSyncExternalStore` avec `subscribe` qui ne fait rien, `getSnapshot` = `toISODate(new Date())`, `getServerSnapshot` = `null`.

- [ ] **Step 1:** Lire dans `node_modules/next/dist/docs/` la partie sur les Client Components / hydratation.
- [ ] **Step 2:** Implémenter `useToday` (fichier `"use client"`).
- [ ] **Step 3:** Dans `card.tsx` (passer en `"use client"`), sur la ligne de métadonnées : pastille label (point coloré + nom), pastille équipe (contour), échéance (`formatDueDate` + `· dueHint`), `#serial` à droite. Statut = `today ? getDueStatus(card.dueDate, today, card.columnId === "done") : "normal"` ; `overdue` → bordure gauche rouge (remplace `border-line`/`hover:border-signal`). Classes de couleur : un objet `Record<Priority, string>` et `Record<DueStatus, string>` dans `card.tsx`.
- [ ] **Step 4:** Vérif temporaire : donner à la carte d'exemple, **sans committer**, `label: "urgent", team: "ROC", dueDate` = hier, puis aujourd'hui, puis dans 5 jours, puis passer `columnId: "done"`. Lancer `npm run dev` et constater dans le navigateur : rouge + « en retard » + bordure rouge ; orange + « aujourd'hui » ; neutre ; neutre en Done. Console : **aucune** erreur d'hydratation. Remettre `reducer.ts` à l'identique (`git diff board/reducer.ts` vide).
- [ ] **Step 5:** `npm run lint` et `npm run build` → OK. Commit `Show labels, team and due date status on cards`.

### Task 4: Panneau d'édition

**Files:**
- Create: `components/card-details-panel.tsx`
- Modify: `components/card.tsx`

**Interfaces:**
- Consumes: `useBoard()`, `SET_CARD_DETAILS`, `LABELS`, `TEAMS`.
- Produces: `function CardDetailsPanel(props: { card: Card; onClose: () => void }): JSX.Element`

- [ ] **Step 1:** Dans `card.tsx`, rendre la ligne de métadonnées en `<button type="button" aria-expanded={open}>` qui bascule `open` (état local). Panneau rendu sous la ligne quand `open`.
- [ ] **Step 2:** Implémenter le panneau : rangée « Type » (8 boutons `aria-pressed`), rangée « Équipe » (8 boutons `aria-pressed`), `<input type="date">` + bouton « Retirer ». Cliquer la valeur active → `null`. Chaque changement dispatch `SET_CARD_DETAILS` immédiatement.
- [ ] **Step 3:** Fermetures : mémoriser `{ label, team, dueDate }` à l'ouverture (ref). `Escape` (écouteur `keydown` sur `document` tant que le panneau est ouvert) → dispatch des valeurs d'origine (`null` pour les absentes) puis `onClose`. Clic en dehors de la carte (`pointerdown` sur `document`, test `contains` sur la racine de la carte) → `onClose` sans restauration.
- [ ] **Step 4:** Vérif navigateur (`npm run dev`) : ouvrir, choisir Bug + SMB + une date passée → la carte affiche rouge/« en retard » en direct ; recliquer Bug → label retiré ; vider la date → échéance retirée ; changer 3 choses puis `Échap` → état d'ouverture restauré exactement ; clic hors carte → ferme et garde ; clavier : Tab jusqu'à la ligne, Entrée ouvre. Console sans erreur.
- [ ] **Step 5:** `npm run lint` et `npm run build` → OK. Commit `Add inline panel to edit card labels, team and due date`.

### Task 5: Vérification finale

- [ ] `node --test board/`, `npm run lint`, `npm run build` → tous OK.
- [ ] Parcours complet de la spec dans le navigateur (section Comportement), y compris les 5 points de Review Focus.
- [ ] `git status` propre ; aucun fichier hors de la liste « Fichiers » de la spec modifié (hors docs et tests).
