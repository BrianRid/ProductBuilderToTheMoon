# Feature 2 — Formulaire d'ajout de carte · Design

- **Voir aussi** : [`scope.md`](./scope.md) · [`code.md`](./code.md)
- **Source des jetons** : bloc `@theme` de `app/globals.css`

## Intention

Le board a une identité sombre et sobre, façon « tableau de bord de mission » :
fond encre, papier clair, un seul accent ambre (`signal`) et du mono pour les
chiffres. Le formulaire doit **se fondre dans la colonne** : discret au repos,
évident une fois ouvert, et jamais plus bruyant qu'une carte.

## Placement

```
┌─ To Do ─────────────── 02 ┐
│ ▌ Carte d'exemple          │
│ ▌ #01                      │
│ ▌ Préparer la démo         │   ← nouvelle carte, en bas de la pile
│ ▌ #02                      │
│                            │
│  + Ajouter une carte       │   ← état « repos »
└────────────────────────────┘
```

- Le bouton suit immédiatement la dernière carte, dans la colonne To Do
  uniquement. Les colonnes In Progress et Done ne changent pas.
- La carte créée apparaît juste au-dessus du formulaire, là où le regard est
  déjà posé.

## États

```mermaid
stateDiagram-v2
  [*] --> Repos
  Repos --> Ouvert : clic « + Ajouter une carte »
  Ouvert --> Erreur : valider un titre vide
  Erreur --> Ouvert : frappe d'un caractère
  Ouvert --> Ouvert : valider un titre correct (carte créée, champ vidé)
  Ouvert --> Repos : Échap
  Erreur --> Repos : Échap
```

### 1. Repos

```
  + Ajouter une carte
```

| Élément | Classes indicatives |
|---|---|
| Bouton pleine largeur, aligné à gauche | `w-full px-3 py-2 text-left text-sm text-paper-dim` |
| Survol / focus | `hover:text-paper hover:bg-panel-raised` · `focus-visible:outline focus-visible:outline-signal` |
| Le `+` | dans le texte, sans icône externe |

### 2. Ouvert

```
┌──────────────────────────────┐
│ Titre de la carte…           │   ← champ, focus automatique
└──────────────────────────────┘
 [ Ajouter ]          Échap pour fermer
```

| Élément | Classes indicatives |
|---|---|
| Conteneur | `flex flex-col gap-2` |
| Champ | `w-full border border-line bg-panel-raised px-3 py-2 text-sm text-paper placeholder:text-paper-dim` |
| Champ en focus | `focus:border-signal focus:outline-none` |
| Bouton `Ajouter` | `bg-signal px-3 py-1.5 text-sm font-medium text-ink hover:bg-signal/90` |
| Mention `Échap` | `font-mono text-[11px] text-paper-dim` — touche dans un `<kbd>` |

Les angles restent droits, comme les cartes et les colonnes (pas de
`rounded`). Seule la pastille de statut de l'en-tête est arrondie.

### 3. Erreur

```
┌──────────────────────────────┐   ← bordure couleur erreur
│                              │
└──────────────────────────────┘
 Un titre est nécessaire pour créer la carte.
 [ Ajouter ]          Échap pour fermer
```

| Élément | Classes indicatives |
|---|---|
| Champ | `border-abort focus:border-abort` (remplace `border-line`, ne s'y ajoute pas) |
| Message | `text-xs text-abort`, sous le champ |

Règle : la couleur seule ne suffit jamais à signaler l'erreur. Il y a
toujours un **message textuel**.

Pour éviter deux utilitaires de couleur concurrents sur le même élément, on
définit **une chaîne de classes complète par état** (`FIELD_RESTING`,
`FIELD_ERROR`) et on choisit l'une ou l'autre, au lieu d'empiler les classes.

## Jetons

| Jeton | Valeur | Usage dans la feature |
|---|---|---|
| `panel` | `#1c1a16` | fond de colonne (inchangé) |
| `panel-raised` | `#242019` | fond du champ, survol du bouton |
| `line` | `#3a3226` | bordure du champ au repos |
| `paper` | `#f3ede2` | texte saisi |
| `paper-dim` | `#9c9284` | bouton au repos, placeholder, mention `Échap` |
| `signal` | `#ffb454` | focus, bouton `Ajouter` |
| `ink` | `#14120f` | texte du bouton `Ajouter` |
| **`abort`** *(nouveau)* | `#d9614a` | bordure et message d'erreur |

**Nouveau jeton proposé** : la palette n'a aucune couleur d'erreur. On ajoute
dans `app/globals.css` :

```css
--color-abort: #d9614a;
```

Un rouge brique, chaud, cohérent avec la palette ambre et assez distinct de
`signal` pour ne pas être confondu avec le focus. Contraste mesuré : 4,76:1
sur `panel` (`#1c1a16`), conforme WCAG AA pour du texte ; seulement 4,44:1 sur
`panel-raised`. Le message d'erreur se place donc **sur le fond de colonne**
(`panel`), jamais à l'intérieur du champ. Ce jeton servira
aussi à la feature 3 (édition), qui aura le même besoin : le signaler dans la
PR.

## Textes (microcopy)

| Emplacement | Texte |
|---|---|
| Bouton d'ouverture | `+ Ajouter une carte` |
| Label du champ (masqué visuellement) | `Titre de la nouvelle carte` |
| Placeholder | `Titre de la carte…` |
| Bouton de validation | `Ajouter` |
| Aide | `Échap pour fermer` |
| Erreur | `Un titre est nécessaire pour créer la carte.` |

## Interactions clavier

| Touche | Effet |
|---|---|
| `Tab` jusqu'au bouton puis `Entrée` / `Espace` | ouvre le formulaire, focus dans le champ |
| `Entrée` dans le champ | valide |
| `Échap` | ferme, vide, rend le focus au bouton d'ouverture |
| `Tab` depuis le champ | va sur `Ajouter` |

## Accessibilité

- Un vrai `<label>` relié au champ, masqué visuellement (`sr-only`) : le
  placeholder ne sert jamais d'étiquette.
- `aria-invalid="true"` sur le champ quand l'erreur est affichée.
- `aria-describedby` relie le champ au message d'erreur.
- Message d'erreur en `role="alert"` : annoncé sans déplacer le focus.
- Le bouton `Ajouter` reste **toujours actif**. Un bouton désactivé n'explique
  pas pourquoi, et certains lecteurs d'écran le sautent.
- Focus toujours visible (contour `signal`).
- Aucune animation obligatoire. Si on en ajoute une, la couper avec
  `motion-reduce:`.
