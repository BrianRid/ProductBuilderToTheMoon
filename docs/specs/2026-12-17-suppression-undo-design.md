# Feature 4 — Suppression avec confirmation + undo

- **Branche** : `feature/mery-suppression-undo`
- **Date** : 2026-12-17
- **Taille** : petite feature (4 fichiers + 1 dépendance)

## Pourquoi

Pouvoir retirer une carte du board, avec un double garde-fou : une
confirmation avant de supprimer, puis une fenêtre de rattrapage (« Annuler »)
juste après. Le contexte est un atelier Git/GitHub : la feature doit rester
simple, lisible en review, et facile à rebaser sur les autres PR.

## Objectifs

- Supprimer une carte depuis la carte elle-même.
- Demander une confirmation **dans la carte** (pas de fenêtre du navigateur).
- Proposer « Annuler » pendant quelques secondes après la suppression, et
  remettre la carte **exactement à sa place d'origine**.

## Hors scope

- Suppression multiple / en masse.
- Raccourci clavier (touche Suppr).
- Persistance au rechargement (c'est la feature 5).
- Historique d'undo multi-niveaux : une seule suppression annulable à la fois.

## Anti-objectifs

- Un modal custom (focus trap, overlay…) : trop lourd pour l'atelier.
- Toucher à d'autres fichiers que ceux listés : ça multiplie les conflits.

## Approches envisagées

| Approche | Pour | Contre |
|---|---|---|
| `window.confirm()` natif | 3 lignes, accessible d'office | Boîte grise qui détonne avec le thème sombre |
| **Confirmation dans la carte** ✅ | Dans le style du board, peu de code | Un petit état local dans `card.tsx` |
| Modal stylé | Le plus soigné | Clavier, overlay, accessibilité : beaucoup plus long |

**Choix : confirmation dans la carte** (validé par Mery).

## Comportement

```
Survol de la carte :            Après clic sur 🗑 :
┌──────────────────────┐        ┌──────────────────────┐
│ Carte d'exemple   🗑 │        │ Carte d'exemple      │
│ #01                  │        │ Supprimer ? Oui  Non │
└──────────────────────┘        └──────────────────────┘
```

1. Un bouton 🗑 apparaît en haut à droite de la carte au survol (et quand il
   a le focus clavier). Il a un `aria-label="Supprimer la carte"`.
2. Clic sur 🗑 → la carte affiche « Supprimer ? **Oui** / Non » à la place.
   - **Non** → retour à l'état normal, rien n'est supprimé.
   - **Oui** → la carte est retirée du board immédiatement.
3. Après « Oui », un toast `sonner` apparaît en bas : « Carte supprimée »
   avec une action **Annuler**. Il reste 5 s (durée par défaut de sonner).
   - **Annuler** → la carte revient à sa place d'origine dans `state.cards`
     (même colonne, même rang), même si d'autres cartes ont été supprimées
     ou restaurées entre-temps.
   - Le toast disparaît sans action → la suppression est définitive.
4. Si on supprime une 2e carte pendant que le toast de la 1re est affiché,
   les deux toasts coexistent et chacun peut restaurer sa carte (sonner les
   empile). Quel que soit l'ordre des « Annuler », chaque carte retrouve
   sa place. *(Révisé après la relecture : un simple index enregistré
   remettait les cartes dans le mauvais ordre si on annulait A puis B.)*

## Changements par fichier

### `board/types.ts`
Ajouter deux variants à `BoardAction`, **un par ligne avec `|` en tête**,
pour que les conflits avec `ADD_CARD`, `EDIT_CARD`, `MOVE_CARD` se résolvent
en gardant toutes les lignes :

```ts
export type BoardAction =
  | { type: "NOOP" }
  | { type: "DELETE_CARD"; id: string }
  | { type: "RESTORE_CARD"; card: Card; order: string[] };
```

### `board/reducer.ts`
- `DELETE_CARD` : retire la carte dont l'`id` correspond.
- `RESTORE_CARD` : `order` = les ids de `state.cards` au moment de la
  suppression. Réinsère `card` juste avant sa première voisine de droite
  (dans `order`) encore présente, sinon juste après sa première voisine de
  gauche encore présente, sinon en fin de liste. Ne fait rien si une carte
  avec le même `id` existe déjà.

### `components/card.tsx`
- Devient un composant client (`"use client"`).
- État local `confirming` (booléen) pour basculer 🗑 ↔ « Supprimer ? Oui / Non ».
- Sur « Oui » : mémorise l'ordre des ids de `state.cards`, dispatch
  `DELETE_CARD`, puis `toast("Carte supprimée", { action: { label: "Annuler",
  onClick: () => dispatch RESTORE_CARD } })`.
- Couleurs du thème existant (`paper-dim`, `signal`…), pas de nouvelle couleur.

### `app/layout.tsx`
Ajouter `<Toaster theme="dark" position="bottom-center" />` de `sonner`.

### Dépendance
`npm install sonner`.

## Vérification

- Tests du reducer (`DELETE_CARD`, `RESTORE_CARD` à la bonne position,
  pas de doublon) si un lanceur de tests est ajouté ; sinon, test manuel.
- `npm run lint` et `npm run build` passent.
- Test manuel : supprimer → Non ; supprimer → Oui → Annuler (même place) ;
  supprimer → Oui → attendre 5 s.

## Laissé au builder

Icône exacte (caractère ou SVG inline), libellés précis, classes Tailwind.
