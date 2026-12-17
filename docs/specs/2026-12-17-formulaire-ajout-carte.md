# Feature 2 — Formulaire d'ajout de carte

- **Issue** : [#2](https://github.com/BrianRid/ProductBuilderToTheMoon/issues/2)
- **Branche** : `feature/helene-formulaire-ajout-carte`
- **Date** : 2026-12-17

## Objectif

Le socle ne contient qu'une carte d'exemple et aucune action `ADD_CARD` : on
ne peut pas créer de carte. Cette feature ajoute dans la colonne **To Do** un
formulaire qui crée une carte à partir de son titre, avec une validation qui
refuse les titres vides.

> En tant que membre de l'équipe produit, je veux ajouter rapidement une
> carte « à faire » en tapant seulement son titre, pour capturer une tâche
> sans quitter le clavier.

C'est la feature qui rend le board utilisable : toutes les autres ont besoin
de pouvoir créer des cartes pour être testées.

## Hors scope

| Sujet | Pourquoi | Qui |
|---|---|---|
| Choisir la colonne à la création | L'issue précise « dans la colonne To Do » | — |
| Description, labels, date d'échéance | Étendent le modèle `Card` | Feature 7 |
| Modifier une carte après création | | Feature 3 |
| Annuler un ajout | L'undo arrive avec la suppression | Feature 4 |
| Retrouver les cartes après rechargement | | Feature 5 |
| Réordonner ou déplacer les cartes | | Feature 1 |
| Unicité des titres | Deux cartes de même titre sont autorisées : c'est un board, pas un registre | — |
| Modifier `components/card.tsx` | Fichier touché par les features 3, 4 et 7 : on n'y touche pas | — |

## Comportement attendu

### États du formulaire

```mermaid
stateDiagram-v2
  [*] --> Repos
  Repos --> Ouvert : clic, Entrée ou Espace sur « + Ajouter une carte »
  Ouvert --> Erreur : valider un titre vide
  Erreur --> Ouvert : frappe d'un caractère
  Ouvert --> Ouvert : valider un titre correct (carte créée, champ vidé)
  Ouvert --> Repos : Échap
  Erreur --> Repos : Échap
```

**Repos.** Sous la pile de cartes de To Do — et seulement celle-ci — un bouton
discret `+ Ajouter une carte`. Les colonnes In Progress et Done ne changent
pas.

**Ouvert.** Le bouton laisse place à un champ de titre qui prend le focus, un
bouton `Ajouter` et la mention `Échap pour fermer`. L'état ouvert/fermé est
local au formulaire : il ne passe pas par le state du board.

**Erreur.** Le champ prend une bordure de couleur erreur et un message
s'affiche dessous.

### Règles de saisie

`Entrée` dans le champ et clic sur `Ajouter` déclenchent la même validation.

| Situation | Résultat attendu |
|---|---|
| `Préparer la démo` | Carte créée **en bas de To Do**, juste au-dessus du formulaire |
| `   Préparer la démo  ` | Carte `Préparer la démo` : espaces retirés avant validation et stockage |
| Vide, ou uniquement des espaces | Aucune carte · message `Un titre est nécessaire pour créer la carte.` · focus renvoyé dans le champ |
| Erreur affichée, puis frappe d'un caractère | Message effacé immédiatement |
| Plus de 120 caractères | Bloqué à la saisie (`maxLength`), jamais tronqué en silence après coup |
| Même titre qu'une carte existante | Carte créée normalement |

Après une création, le champ se vide et **garde le focus** : on enchaîne
plusieurs cartes sans toucher la souris. Le compteur de To Do et la pastille
« cartes en vol » suivent automatiquement (ils dérivent du state).

### Fermer le formulaire

| Geste | Résultat |
|---|---|
| `Échap` | Ferme, vide le champ, efface l'erreur, rend le focus au bouton `+ Ajouter une carte` |
| Clic **en dehors** | Ne ferme pas : une saisie en cours n'est jamais perdue par accident |

C'est un écart assumé avec l'édition inline (feature 3), où quitter le champ
valide. Abandonner une édition ne perd qu'une correction ; fermer un
formulaire de création au moindre clic distrait jetterait une saisie qui
n'existe nulle part ailleurs.

### Numéro de la carte

La nouvelle carte suit la séquence affichée (`#01`, `#02`, `#03`…).
`components/card.tsx` n'affiche pas un numéro stocké : il l'**extrait des
chiffres de l'id** (`card.id.replace(/\D/g, "")`). Le reducer crée donc des
ids `card-N`, où `N` = plus grand numéro existant + 1.

- Un `crypto.randomUUID()` afficherait un numéro absurde et obligerait à
  modifier `card.tsx`.
- Le numéro est recalculé à partir des cartes présentes, comme le demande la
  feature 5 (« calculer le numéro d'une nouvelle carte à partir des cartes
  existantes, pour éviter les doublons après un rechargement »).
- **Limite assumée** : avec la feature 4, supprimer la carte au plus grand
  numéro libère ce numéro, qui sera réattribué au prochain ajout. Un compteur
  dans `BoardState` corrigerait ce point mais changerait ce que la feature 5
  sauvegarde.

### Design

Le formulaire se fond dans la colonne : angles droits comme les cartes, un
seul accent ambre (`signal`) pour le focus et le bouton `Ajouter`.

| Élément | Jetons |
|---|---|
| Bouton `+ Ajouter une carte` | `text-paper-dim`, survol `bg-panel-raised` + `text-paper` |
| Champ au repos | `bg-panel-raised`, `border-line`, focus `border-signal` |
| Champ en erreur | `border-abort` (remplace `border-line`, ne s'y ajoute pas) |
| Message d'erreur | `text-xs text-abort`, sur le fond de colonne |
| Bouton `Ajouter` | `bg-signal text-ink` |
| Mention `Échap pour fermer` | `font-mono text-[11px] text-paper-dim` |

**Nouveau jeton `--color-abort: #d9614a`.** La palette n'avait aucune couleur
d'erreur. Ce rouge brique reste dans la famille chaude de la palette et se
distingue nettement du focus ambre. Contraste mesuré : 4,76:1 sur `panel`
(conforme WCAG AA pour du texte), 4,44:1 seulement sur `panel-raised` — le
message est donc placé sur le fond de colonne, jamais dans le champ. La
couleur ne suffit jamais seule : il y a toujours un message textuel.

Une chaîne de classes complète par état (`FIELD_RESTING`, `FIELD_ERROR`)
plutôt que deux utilitaires de couleur empilés sur le même élément.

### Accessibilité

- Vrai `<label>` relié au champ, masqué visuellement (`sr-only`) : le
  placeholder ne sert jamais d'étiquette.
- `aria-invalid` sur le champ quand l'erreur est affichée, et
  `aria-describedby` vers le message.
- Message en `role="alert"` : annoncé sans déplacer le focus.
- Bouton `Ajouter` **toujours actif** : un bouton désactivé n'explique pas
  pourquoi, et certains lecteurs d'écran le sautent.
- Parcours complet au clavier : `Tab`, `Entrée`, `Espace`, `Échap`.

## Changements par fichier

```mermaid
sequenceDiagram
  actor U as Utilisateur
  participant F as AddCardForm
  participant R as boardReducer
  participant B as Board / Column

  U->>F: titre + Entrée
  F->>F: title.trim()
  alt titre vide
    F-->>U: erreur, focus dans le champ
  else titre valide
    F->>R: dispatch({ type: "ADD_CARD", title })
    R-->>B: nouvel état (carte card-N en fin de tableau)
    B-->>U: carte visible en bas de To Do
    F->>F: champ vidé, focus conservé
  end
```

### `board/types.ts`

Un variant ajouté à l'union, `NOOP` conservé :

```ts
export type BoardAction =
  | { type: "NOOP" }
  | { type: "ADD_CARD"; title: string };
```

L'action ne transporte que le titre déjà nettoyé : la colonne et l'id sont
décidés par le reducer, seul à connaître l'état existant.

### `board/reducer.ts`

`case "ADD_CARD"` : calcule le plus grand numéro parmi les ids existants,
ajoute `{ id: "card-<N+1>", title, columnId: "todo" }` **en fin de tableau**
(mise à jour immuable). Le reducer suppose un titre déjà nettoyé et non vide.

### `components/add-card-form.tsx` — nouveau

Composant client sans props, qui dispatche via `useBoard()`.

| State | Rôle |
|---|---|
| `isOpen` | bouton ou formulaire |
| `title` | saisie en cours |
| `error` | message d'erreur, effacé à la frappe suivante |

Le focus est géré par refs dans un `useEffect` sur `isOpen` : focus du champ à
l'ouverture, retour au bouton d'ouverture après `Échap`.

### `components/column.tsx`

Nouvelle prop optionnelle `footer?: ReactNode`, rendue après le
`SortableContext` du drag & drop (feature 1), dans la zone de dépôt de la
colonne. La colonne reste ignorante des features (pas de `if (id === "todo")`).
Le formulaire n'est pas un élément déplaçable : cliquer ou taper dedans ne
déclenche jamais de glisser.

### `components/board.tsx`

`footer={column.id === "todo" ? <AddCardForm /> : undefined}`, ajouté au
`Column` rendu dans le `DndContext` de la feature 1.

### `board/add-card.test.ts` — nouveau

Six tests unitaires de `ADD_CARD` (`npm test`, runner `node:test` introduit
par la feature 1) : ajout en fin de To Do avec le numéro suivant, numérotation
continue, numérotation à partir du plus grand numéro même si la carte a changé
de colonne, board vide, titres en double, absence de mutation. Fichier séparé
de `reducer.test.ts` pour ne pas créer de conflit avec la feature 1.

### `app/globals.css`

`--color-abort: #d9614a;` dans le bloc `@theme`.

## Vérification

- `npm run lint` et `npm run build` passent.
- `npm test` : 26 tests passent (20 de la feature 1, 6 pour `ADD_CARD`).

Parcours manuel (`npm run dev`), réalisé le 2026-12-17 :

- [x] Le bouton n'apparaît que dans To Do.
- [x] Ouverture → focus dans le champ, label accessible présent.
- [x] `Préparer la démo` + Entrée → carte `#02` en bas de To Do, compteurs à `02`.
- [x] Trois ajouts enchaînés au clavier → `#03`, `#04`, `#05`.
- [x] `   Espaces autour   ` → `Espaces autour`.
- [x] Titre en double accepté.
- [x] Titre d'espaces + `Ajouter` → erreur, aucune carte, focus dans le champ,
      `aria-invalid` et `aria-describedby` posés, bouton actif.
- [x] Frappe après l'erreur → message effacé.
- [x] 130 caractères tapés → 120 conservés.
- [x] Clic dans une autre colonne → formulaire et saisie conservés.
- [x] `Échap` (avec et sans erreur) → fermé, vidé, focus sur `+ Ajouter une carte`.
- [x] Réouverture au clavier (`Entrée`, `Espace`) → champ vide.
- [x] In Progress et Done inchangées · aucune erreur console.
- [ ] Collage d'un texte de plus de 120 caractères (non testé ; `maxLength`
      s'applique aussi au collage).

Intégration, après rebase sur les features 3 (#21), 5 (#22) et 1 (#23) :

- [x] Une carte créée se renomme par double-clic (feature 3).
- [x] Les cartes créées sont sauvegardées (pastille « Sauvegardé ») et
      reviennent après un rechargement (feature 5).
- [x] Après rechargement, le prochain ajout prend le numéro suivant (`#04`),
      sans doublon.
- [x] Une carte créée se glisse de To Do vers In Progress (feature 1).
- [x] Après ce déplacement, l'ajout suivant prend bien le numéro suivant
      (`#05`), sans réutiliser celui de la carte déplacée.

## Dépendances avec les autres features

- **Feature 3 (édition)** — déjà mergée : conflit résolu sur `types.ts` et
  `reducer.ts` en gardant `EDIT_CARD` et `ADD_CARD`.
- **Feature 1 (drag & drop)** — déjà mergée : conflits résolus sur
  `types.ts`, `reducer.ts` (garder `MOVE_CARD` et `ADD_CARD`), `column.tsx` et
  `board.tsx` (garder le contexte de drag & drop, y rebrancher le `footer`).
- **Features 4, 7** : ajouteront leur variant à `BoardAction` et leur
  `case` au reducer → même conflit attendu, même résolution : garder tous les
  variants et tous les `case`.
- **Feature 5 (persistance)** — déjà mergée : aucun fichier en commun. Les
  cartes créées ici sont des « cartes correctes » au sens de la feature 5 (id
  et titre non vides, colonne connue), et le numéro est recalculé à partir des
  cartes existantes comme elle le demande.
- **Feature 6 (recherche)** : une carte créée pendant un filtre actif dont le
  titre ne correspond pas serait invisible. Si la feature 6 est mergée avant
  celle-ci, masquer le bouton et le formulaire tant qu'une recherche est
  active ; sinon, c'est à la feature 6 de le faire.

## Notes Git

- Ordre de merge suggéré par `WORKSHOP.md` : 6 → 5 → **2** → 3 → 4 → 7 → 1.
  Ordre réel : 3, 5 puis 1 ont été mergées avant ; la branche a été rebasée
  sur les trois.
- Avant la PR : `git fetch upstream` puis `git rebase upstream/main`, `npm run
  build`, `git push --force-with-lease` si la branche était déjà poussée.

## Dépendances

Aucune nouvelle dépendance npm.
