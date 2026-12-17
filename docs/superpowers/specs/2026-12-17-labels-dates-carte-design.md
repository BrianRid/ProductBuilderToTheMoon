# Feature 7 — Labels colorés + date d'échéance

- **Issue** : [#7](https://github.com/BrianRid/ProductBuilderToTheMoon/issues/7)
- **Branche** : `feature/melanie-labels-dates`
- **Date** : 2026-12-17

## Intention

Voir d'un coup d'œil, sur le board, **de quel type de travail il s'agit et
quelle est sa priorité**, **quelle équipe est concernée**, et **ce qui
approche ou dépasse son échéance**, sans ouvrir la carte. La feature sert
aussi l'atelier : elle étend `Card`, `BoardAction` et le reducer, et doit
donc se rebaser proprement sur les autres features.

## Objectifs

- Une carte peut porter un **label de type** (nom + couleur de priorité),
  un **label d'équipe** et une **date d'échéance**.
- Ces trois informations se posent et se retirent depuis un **panneau qui
  s'ouvre sur la carte**.
- L'échéance change de couleur **à l'approche** (J-2 à J) puis **en retard**.

## Non-objectifs

- Pas de saisie dans le formulaire d'ajout (feature 2) : décidé, pour ne
  pas dépendre d'une branche qui n'existe pas encore.
- Pas de création / renommage de labels ou d'équipes : les listes sont fixes,
  dans le code.
- Pas d'heure sur l'échéance, seulement une date.
- Pas de persistance : c'est la feature 5. Tout se perd au rechargement,
  comme le reste du board.
- Pas de filtre par label / équipe / date dans la recherche (feature 6).

## Anti-objectifs (échec même si « ça marche »)

- Casser une autre feature au merge : les champs ajoutés à `Card` sont
  **optionnels**, pour que le code des autres (ex. `ADD_CARD` qui crée
  `{ id, title, columnId }`) compile sans modification.
- Une alerte qui ne repose que sur la couleur : retard et « bientôt » ont
  toujours un **texte** en plus de la couleur.
- Une erreur d'hydratation React à cause de la date du jour (cf. issue #20
  de la session précédente).

## Données

### Labels de type — liste fixe, couleur = priorité

| Priorité | Couleur | Labels |
|---|---|---|
| Critique | rouge | Urgent, Bug |
| Haute | orange | Fix, À traiter |
| Normale | bleu | Évolution, Cadrage, À tester |
| Basse | gris | Discovery |

### Équipes — liste fixe

EC, EF, ROC, SMB, RCU, CDP, Arlequi, Dynamics.

Le label d'équipe a un style **neutre** (contour, sans couleur de priorité) :
la couleur n'a qu'un sens, la priorité.

### Modèle

`Card` gagne trois champs **optionnels** :

- `label?: LabelId` — identifiant d'un label de la liste fixe
- `team?: TeamId` — identifiant d'une équipe de la liste fixe
- `dueDate?: string` — date au format `YYYY-MM-DD`

Absent = pas de valeur. Les deux labels et la date sont **facultatifs** :
sans formulaire de création, une carte naît forcément sans eux.

`BoardAction` gagne **un seul** variant :

```ts
{ type: "SET_CARD_DETAILS"; id: string; details: { label?: LabelId | null; team?: TeamId | null; dueDate?: string | null } }
```

- clé absente de `details` = champ inchangé
- valeur `null` = champ retiré
- autre valeur = champ remplacé
- `id` inconnu = state inchangé

## Comportement

### Affichage (panneau fermé)

Sur la ligne de métadonnées de la carte (celle du `#01`) :

```
┌────────────────────────────────────────────┐
│ Corriger le login                          │
│ [● Urgent] [ROC]  12 déc. · en retard  #01 │
└────────────────────────────────────────────┘
```

- **Label de type** : pastille avec point de couleur + nom. Absente si aucun.
- **Équipe** : pastille à contour avec le nom. Absente si aucune.
- **Échéance** : date courte en français (« 12 déc. »). Absente si aucune.
  - **normal** : couleur discrète habituelle.
  - **bientôt** — échéance aujourd'hui, demain ou après-demain (J-2, J-1, J) :
    date en orange + texte (« aujourd'hui », « demain », « dans 2 j »).
  - **en retard** — échéance strictement avant aujourd'hui : date en rouge
    + texte « en retard », et **bordure gauche de la carte en rouge**.
  - **Colonne « Done »** : jamais de « bientôt » ni de « en retard ».

### Panneau d'édition

```
┌────────────────────────────────────────────┐
│ Corriger le login                          │
│ [● Urgent] [ROC]  12 déc. · en retard  #01 │ ← clic : ouvre / ferme
├────────────────────────────────────────────┤
│ Type     [● Urgent] [● Bug] [● Fix] …      │
│ Équipe   [EC] [EF] [ROC] [SMB] …           │
│ Échéance [ jj/mm/aaaa ]  [Retirer]         │
└────────────────────────────────────────────┘
```

- **Ouvrir** : clic (ou Entrée / Espace au clavier) sur la ligne de
  métadonnées, qui est un bouton (`aria-expanded`). Seule cette carte est
  concernée ; l'état ouvert/fermé est local à la carte.
- **Type / Équipe** : cliquer une pastille la sélectionne ; recliquer la
  pastille active la retire. Une seule valeur par catégorie.
- **Échéance** : `<input type="date">` natif, pré-rempli. Vider le champ ou
  cliquer « Retirer » retire l'échéance.
- **Enregistrement immédiat** : chaque changement envoie un
  `SET_CARD_DETAILS` aussitôt ; l'affichage de la carte suit en direct.
- **Fermer en gardant** : reclic sur la ligne de métadonnées, ou clic en
  dehors du panneau.
- **Annuler** : `Échap` ferme le panneau et restaure le label, l'équipe et
  la date tels qu'ils étaient à l'ouverture (un `SET_CARD_DETAILS` avec les
  valeurs d'origine, `null` pour celles qui étaient absentes).

## Contraintes

- **Date du jour et hydratation** : le statut bientôt / en retard dépend de
  « aujourd'hui », qui peut différer entre serveur et navigateur. Il n'est
  calculé **qu'après le montage côté navigateur** ; au premier rendu,
  l'échéance s'affiche en style normal.
- « Aujourd'hui » = date **locale** du navigateur, comparée en jours
  calendaires (pas en heures).
- Couleurs : classes Tailwind existantes (pas de nouveau token dans
  `globals.css`), lisibles sur le fond sombre du board.
- Pas de nouvelle dépendance npm (ni lib de date, ni outil de test) pour ne
  pas créer de conflit sur `package.json` / `package-lock.json`.
- Next.js 16 : lire le guide concerné dans `node_modules/next/dist/docs/`
  avant d'écrire du code (cf. `AGENTS.md`).

## Approches envisagées

1. **Tout dans `card.tsx`** (comme l'indique l'issue). Peu de fichiers, mais
   `card.tsx` grossit fortement alors que les features 3 et 4 le modifient
   aussi : conflits de rebase lourds.
2. **Logique et panneau dans leurs propres fichiers** — *retenue*.
   `card.tsx` ne gagne que l'affichage des pastilles et l'ouverture du
   panneau ; un seul variant `SET_CARD_DETAILS` et un seul `case` dans le
   reducer. Conflits limités à ceux prévus par l'atelier.

Une variante « trois actions » (`SET_CARD_LABEL`, `SET_CARD_TEAM`,
`SET_CARD_DUE_DATE`) a été écartée : trois variants et trois `case`
multiplient les zones de conflit sans bénéfice pour l'utilisateur.

## Fichiers

| Fichier | Changement |
|---|---|
| `board/types.ts` | 3 champs optionnels sur `Card`, variant `SET_CARD_DETAILS` |
| `board/reducer.ts` | `case "SET_CARD_DETAILS"` |
| `board/card-details.ts` | **nouveau** : listes fixes, libellés, statut d'échéance, format de date |
| `components/card-details-panel.tsx` | **nouveau** : le panneau |
| `components/card.tsx` | pastilles, échéance, bordure de retard, ouverture du panneau |
| `components/column.tsx` | passe l'info « colonne Done » à la carte si nécessaire |

## Vérification

Pas d'outil de test installé : les fonctions pures et le reducer sont testés
avec le runner intégré de Node (`node --test board/`, aucune dépendance) ;
pour le reste, `npm run lint`, `npm run build`, et
vérification manuelle dans le navigateur de chaque comportement ci-dessus
(dont : pas d'erreur d'hydratation dans la console, Échap restaure, rien ne
s'affiche en « Done »).

## Laissé au développeur

- Teintes exactes (rouge / orange / bleu / gris) et style précis des
  pastilles, dans le langage visuel existant (sombre, mono, discret).
- Comment la carte sait qu'elle est en « Done » (prop ou `card.columnId`).
- Détection du clic en dehors du panneau.
