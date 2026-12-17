# Feature 2 — Formulaire d'ajout de carte · Code

- **Voir aussi** : [`scope.md`](./scope.md) · [`design.md`](./design.md)
- **Base** : socle de `main` (`6ab122f`)

## Vue d'ensemble

```mermaid
sequenceDiagram
  actor U as Utilisateur
  participant F as AddCardForm
  participant C as BoardProvider (useBoard)
  participant R as boardReducer
  participant B as Board / Column

  U->>F: tape un titre + Entrée
  F->>F: title.trim()
  alt titre vide
    F-->>U: erreur + focus dans le champ
  else titre valide
    F->>C: dispatch({ type: "ADD_CARD", title })
    C->>R: boardReducer(state, action)
    R-->>C: nouvel état (carte ajoutée en fin de tableau)
    C-->>B: re-render
    B-->>U: carte visible en bas de To Do
    F->>F: vide le champ, garde le focus
  end
```

Partage des responsabilités :

| Couche | Rôle |
|---|---|
| `AddCardForm` | état local (ouvert, saisie, erreur), nettoyage et validation du titre |
| `boardReducer` | seul à connaître l'état existant : décide de l'`id` et de la colonne |
| `Column` / `Board` | affichent le formulaire dans To Do uniquement |

## Fichiers modifiés

| Fichier | Nature | Risque de conflit |
|---|---|---|
| `board/types.ts` | + variant `ADD_CARD` | **Élevé** (5 features sur 7) |
| `board/reducer.ts` | + `case "ADD_CARD"` | **Élevé** |
| `components/add-card-form.tsx` | **nouveau** | Nul |
| `components/column.tsx` | + emplacement pour un pied de colonne | Moyen (F1 drag & drop) |
| `components/board.tsx` | passe le formulaire à la colonne To Do | Moyen (F1, F6) |
| `app/globals.css` | + jeton `--color-abort` | Faible (F3 peut vouloir le même) |
| `components/card.tsx` | **non modifié** | — |

### `board/types.ts`

Ajouter un variant à l'union, en **gardant** `NOOP` :

```ts
// Extension seam: each workshop feature adds its own variant here.
export type BoardAction =
  | { type: "NOOP" }
  | { type: "ADD_CARD"; title: string };
```

L'action ne transporte que le titre déjà nettoyé : la colonne et l'identifiant
sont décidés par le reducer.

### `board/reducer.ts`

Ajouter un `case` avant le `default` :

```ts
case "ADD_CARD": {
  const lastSerial = state.cards.reduce((max, card) => {
    const serial = Number(card.id.replace(/\D/g, ""));
    return Number.isFinite(serial) && serial > max ? serial : max;
  }, 0);

  return {
    ...state,
    cards: [
      ...state.cards,
      { id: `card-${lastSerial + 1}`, title: action.title, columnId: "todo" },
    ],
  };
}
```

**Pourquoi un id `card-N` et pas `crypto.randomUUID()`** :
`components/card.tsx` calcule le numéro affiché à partir des chiffres de l'id
(`card.id.replace(/\D/g, "")`). Un UUID afficherait un numéro absurde et
obligerait à modifier `card.tsx`, que les features 3, 4 et 7 vont toucher.
La suite continue (`card-2`, `card-3`…) garde l'affichage `#02`, `#03`.

**Limite acceptée** : après la feature 4 (suppression), supprimer la carte au
plus grand numéro libère ce numéro, qui sera réattribué. Un compteur dans
`BoardState` corrigerait ce point mais contraindrait la sérialisation de la
feature 5. À documenter dans la PR.

Mise à jour immuable : nouveau tableau, jamais de `push`.

### `components/add-card-form.tsx` (nouveau)

Composant client (`"use client"`), sans props, qui lit `dispatch` via
`useBoard()`.

État local :

| State | Type | Rôle |
|---|---|---|
| `isOpen` | `boolean` | bouton ou formulaire |
| `title` | `string` | saisie en cours |
| `error` | `string \| null` | message d'erreur, effacé à la frappe suivante |

Refs : `inputRef` (focus après ouverture, erreur et ajout), `openButtonRef`
(retour du focus après `Échap`).

Constantes : `MAX_TITLE_LENGTH = 120`,
`EMPTY_TITLE_ERROR = "Un titre est nécessaire pour créer la carte."`,
`FIELD_RESTING` / `FIELD_ERROR` (une chaîne de classes complète par état,
voir `design.md`).

Squelette :

```tsx
"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useBoard } from "@/board/board-context";

export function AddCardForm() {
  const { dispatch } = useBoard();
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const errorId = useId();

  // Focus le champ à l'ouverture.
  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError(EMPTY_TITLE_ERROR);
      inputRef.current?.focus();
      return;
    }
    dispatch({ type: "ADD_CARD", title: cleanTitle });
    setTitle("");
    setError(null);
    inputRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key !== "Escape") return;
    setIsOpen(false);
    setTitle("");
    setError(null);
    // Le bouton est rendu au prochain cycle : rendre le focus après le render.
    requestAnimationFrame(() => openButtonRef.current?.focus());
  }

  // isOpen ? <form onSubmit onKeyDown> label sr-only + input + erreur + bouton
  //        : <button ref={openButtonRef}>+ Ajouter une carte</button>
}
```

Points d'attention :

- `onChange` du champ : `setTitle(e.target.value)` **et** `setError(null)`.
- Champ : `maxLength={MAX_TITLE_LENGTH}`, `aria-invalid={error ? true : undefined}`,
  `aria-describedby={error ? errorId : undefined}`.
- Message : `<p id={errorId} role="alert">`.
- Bouton `Ajouter` de type `submit`, jamais `disabled`.
- Pas de `onBlur` qui ferme le formulaire (règle S11 du scope).
- Règle ESLint `react-hooks` : ne pas appeler `setState` directement dans un
  `useEffect` ; le focus via ref est autorisé.

### `components/column.tsx`

Ajouter une prop optionnelle `footer?: ReactNode`, rendue après la liste des
cartes, à l'intérieur du conteneur `flex-col gap-2` :

```tsx
interface ColumnProps {
  title: string;
  cards: CardType[];
  indicatorClassName: string;
  footer?: ReactNode;
}
```

Une prop générique plutôt qu'un `if (id === "todo")` dans la colonne : la
colonne reste ignorante des features, et la feature 1 (drag & drop) pourra
envelopper la liste sans entrer en conflit avec cette ligne.

### `components/board.tsx`

Dans le `map` des colonnes :

```tsx
footer={column.id === "todo" ? <AddCardForm /> : undefined}
```

Si la feature 6 (recherche) est déjà mergée au moment du rebase : ne rendre le
formulaire que si aucune recherche n'est active (voir `scope.md`).

### `app/globals.css`

Dans le bloc `@theme` :

```css
--color-abort: #d9614a;
```

## Plan d'implémentation

Un commit par étape, chacun compilable :

1. **Spec** : commiter `docs/feature-2/` (scope, design, code).
2. **Jeton** : `--color-abort` dans `app/globals.css`.
3. **Modèle** : variant `ADD_CARD` dans `types.ts` + `case` dans `reducer.ts`.
4. **Formulaire** : `components/add-card-form.tsx`.
5. **Branchement** : prop `footer` dans `column.tsx`, formulaire dans `board.tsx`.
6. **Vérifications** (section suivante), puis rebase et PR.

## Vérifications

### Automatiques

```bash
npm run lint
npm run build
```

Le socle n'a pas de framework de test. Ne pas en ajouter dans cette PR
(hors périmètre, et `package.json` deviendrait une source de conflit) : la
logique critique est le `case` du reducer, vérifiable à la main.

### Manuelles (`npm run dev`)

- [ ] Le bouton n'apparaît que dans To Do.
- [ ] Ouvrir → focus dans le champ.
- [ ] `Préparer la démo` + Entrée → carte `#02` en bas de To Do, compteurs à 02.
- [ ] Enchaîner 3 ajouts sans souris → `#03`, `#04`, `#05`.
- [ ] `   ` + `Ajouter` → erreur, pas de carte, focus dans le champ.
- [ ] Taper après l'erreur → message effacé.
- [ ] Coller 200 caractères → tronqué à 120 par le champ.
- [ ] Clic ailleurs dans la page → le formulaire reste ouvert, la saisie aussi.
- [ ] `Échap` → formulaire fermé, focus sur `+ Ajouter une carte`.
- [ ] Navigation complète au clavier (`Tab`, `Entrée`, `Échap`).
- [ ] In Progress et Done inchangées.

## Notes Git

```bash
# Partir de main à jour
git fetch upstream
git switch -c feature/helene-formulaire-ajout-carte upstream/main

# ... commits ...

# Avant la PR : se remettre à jour
git fetch upstream
git rebase upstream/main
npm run build
git push -u upstream feature/helene-formulaire-ajout-carte
# après un rebase sur une branche déjà poussée :
git push --force-with-lease
```

En cas de conflit sur `types.ts` : garder **tous** les variants de l'union
(ceux déjà mergés + `ADD_CARD`). Sur `reducer.ts` : garder **tous** les `case`
et vérifier que le `switch` reste valide. Sur `board.tsx` / `column.tsx` :
combiner les props et les enveloppes des deux côtés.

PR vers `BrianRid/ProductBuilderToTheMoon` `main` :

- titre : `Feature 2 — Formulaire d'ajout de carte` ;
- corps : template rempli + `Closes #2` ;
- signaler aux relecteurs le nouveau jeton `abort` (utile à F3) et la limite
  de réattribution des numéros (impact F4) ;
- demander une review à un·e autre participant·e ; attendre la CI verte.
