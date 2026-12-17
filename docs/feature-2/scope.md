# Feature 2 — Formulaire d'ajout de carte · Scope

- **Issue** : [#2](https://github.com/BrianRid/ProductBuilderToTheMoon/issues/2)
- **Responsable** : Hélène
- **Branche** : `feature/helene-formulaire-ajout-carte`
- **Date** : 2026-12-17
- **Voir aussi** : [`design.md`](./design.md) · [`code.md`](./code.md)

## Objectif

Aujourd'hui, le board ne contient qu'une carte d'exemple, et l'action
`ADD_CARD` n'existe pas : il est impossible de créer une carte. La feature 2
ajoute un formulaire dans la colonne **To Do** pour créer une carte à partir
de son titre, avec une validation qui empêche les titres vides.

C'est la feature qui rend le board utilisable : les features 3 (édition),
4 (suppression), 5 (persistance), 6 (recherche), 7 (labels) et 1 (drag & drop)
ont toutes besoin de pouvoir créer des cartes pour être testées.

## Utilisateur et besoin

> En tant que membre de l'équipe produit, je veux ajouter rapidement une
> carte « à faire » en tapant seulement son titre, pour capturer une tâche
> sans quitter le clavier.

## Dans le périmètre

| # | Exigence |
|---|---|
| S1 | Un bouton `+ Ajouter une carte` sous les cartes de la colonne **To Do**, et seulement celle-ci |
| S2 | Au clic, le bouton laisse place à un formulaire : un champ titre (focus automatique) et un bouton `Ajouter` |
| S3 | `Entrée` ou clic sur `Ajouter` valide la saisie |
| S4 | Le titre est nettoyé (`trim`) avant validation et avant stockage |
| S5 | Titre vide ou fait uniquement d'espaces → aucune carte créée, message d'erreur explicite, focus renvoyé dans le champ |
| S6 | L'erreur disparaît dès que la personne recommence à taper |
| S7 | Titre limité à **120 caractères**, bloqué à la saisie (`maxLength`), jamais tronqué en silence |
| S8 | Titre valide → une carte est créée **en fin de colonne To Do** via l'action `ADD_CARD` |
| S9 | Après création, le champ se vide et **garde le focus** pour enchaîner plusieurs ajouts |
| S10 | `Échap` ferme le formulaire, vide le champ, efface l'erreur et rend le focus au bouton |
| S11 | Un clic en dehors du formulaire **ne le ferme pas** (une saisie en cours ne doit jamais être perdue par accident) |
| S12 | Les compteurs (colonne To Do et « cartes en vol ») se mettent à jour automatiquement |
| S13 | Le numéro de la nouvelle carte suit la séquence existante (`#01`, `#02`, `#03`…) |
| S14 | Formulaire entièrement utilisable au clavier et lisible par un lecteur d'écran |

## Hors périmètre

| Sujet | Pourquoi | Qui |
|---|---|---|
| Choisir la colonne à la création | L'issue précise « dans la colonne To Do » | — |
| Description, labels, date d'échéance | Étendent le modèle `Card` | Feature 7 |
| Modifier une carte après création | | Feature 3 |
| Annuler un ajout (undo) | L'undo arrive avec la suppression | Feature 4 |
| Conserver les cartes après rechargement | | Feature 5 |
| Réordonner les cartes, les déplacer | | Feature 1 |
| Règle d'unicité des titres | Deux cartes de même titre sont autorisées : c'est un board, pas un registre | — |
| Modifier `components/card.tsx` | Fichier convoité par les features 3, 4 et 7 : on n'y touche pas | — |

## Règles de gestion

| Situation | Résultat attendu |
|---|---|
| `"Préparer la démo"` | Carte `Préparer la démo` créée en bas de To Do |
| `"   Préparer la démo  "` | Carte `Préparer la démo` (espaces retirés) |
| `""` ou `"     "` | Pas de carte · message `Un titre est nécessaire pour créer la carte.` |
| 121ᵉ caractère tapé ou collé | Refusé par le champ (limite 120) |
| Même titre qu'une carte existante | Carte créée normalement |
| Erreur affichée, puis frappe d'un caractère | Message effacé immédiatement |

## Critères d'acceptation

```gherkin
Scénario : créer une carte
  Étant donné le board avec la carte d'exemple dans To Do
  Quand je clique sur « + Ajouter une carte »
  Et que je tape « Préparer la démo » puis Entrée
  Alors une carte « Préparer la démo » numérotée #02 apparaît en bas de To Do
  Et le compteur de To Do affiche 02
  Et « cartes en vol » affiche 02
  Et le champ est vide et garde le focus

Scénario : refuser un titre vide
  Étant donné le formulaire ouvert
  Quand je tape «    » puis clique sur « Ajouter »
  Alors aucune carte n'est créée
  Et le message « Un titre est nécessaire pour créer la carte. » s'affiche
  Et le focus est dans le champ

Scénario : fermer avec Échap
  Étant donné le formulaire ouvert avec une saisie et une erreur
  Quand j'appuie sur Échap
  Alors le formulaire se ferme, la saisie et l'erreur sont effacées
  Et le focus revient sur « + Ajouter une carte »

Scénario : ne pas casser le reste
  Étant donné une carte ajoutée
  Alors les colonnes In Progress et Done sont inchangées
  Et npm run lint et npm run build passent
```

## Dépendances avec les autres features

```mermaid
flowchart LR
  F2["F2 · Ajout de carte<br/>ADD_CARD"]
  F6["F6 · Recherche"] -->|"une carte créée pendant un filtre<br/>peut être invisible"| F2
  F5["F5 · localStorage"] -->|"persiste les cartes<br/>créées par F2"| F2
  F2 -->|"même zone de conflit<br/>types.ts / reducer.ts"| F3["F3 · Édition"]
  F2 --> F4["F4 · Suppression"]
  F2 --> F7["F7 · Labels + dates"]
  F2 --> F1["F1 · Drag & drop"]
```

- Ordre de merge suggéré par `WORKSHOP.md` : 6 → 5 → **2** → 3 → 4 → 7 → 1.
  La feature 2 est la **première** à modifier `types.ts` / `reducer.ts` : si
  elle est mergée à temps, ce sont les suivantes qui rebaseront sur elle.
- **Interaction avec la recherche (F6)** : si un filtre est actif, une carte
  créée dont le titre ne correspond pas serait invisible. Règle retenue : le
  bouton et le formulaire **ne s'affichent pas pendant une recherche active**.
  À brancher seulement si F6 est mergée avant ; sinon, noter le point dans la
  PR pour la personne en charge de F6.
- **Suppression (F4)** : le numéro de la plus grande carte supprimée sera
  réattribué au prochain ajout. Limite acceptée (voir `code.md`).

## Questions ouvertes

- [ ] Le jeton de couleur d'erreur n'existe pas encore dans le thème : faut-il
      l'ajouter dans cette PR (proposé dans `design.md`) ou se coordonner avec
      la feature 3, qui aura le même besoin ?
- [ ] L'issue #2 est encore assignée à `Omarlaouan` (session 1) : demander à
      Brian de la réassigner à Hélène.
