# Feature 6 : Recherche / filtre de cartes

| | |
|---|---|
| **Statut** | v2 implémentée, PR #28 ouverte, en attente de review |
| **Issue** | [#6](https://github.com/BrianRid/ProductBuilderToTheMoon/issues/6) |
| **Branche** | `feature/gregui3-search-filter` |
| **Auteur·e** | Gregui3 |
| **Date** | 2026-12-17 |
| **Référence** | [`WORKSHOP.md`](../../WORKSHOP.md), feature n°6 |

Ce document suit le processus **Spec → Plan → Act** décrit dans
[`CLAUDE.md`](../../CLAUDE.md). En principe, chaque étape est terminée et relue
avant de passer à la suivante.

> **Historique :** une v1 (recherche par sous-chaîne, sans surlignage) a été
> codée avant l'adoption du processus. En la testant, elle ne correspondait pas
> au besoin : « te » gardait « Carte d'exemple ». La Spec et le Plan ci-dessous
> (v2) la remplacent ; elles ont été validées avant de refaire le code.

---

## 1. Spec — quoi et pourquoi

### Contexte

Le board affiche toutes les cartes de toutes les colonnes. Quand il y en aura
beaucoup, il faut pouvoir retrouver une carte rapidement, **par les mots de
son titre**, et voir tout de suite pourquoi une carte est restée affichée.

### Énoncé (issue #6 / WORKSHOP.md)

> Ajouter une barre de recherche qui filtre les cartes affichées par titre
> (state local, pas de changement du reducer).
> Fichiers concernés : nouveau `components/search-bar.tsx`.

### Comportement attendu

1. Une barre de recherche est affichée au-dessus des colonnes. Le filtre
   s'applique au fil de la frappe, sur le **titre** de la carte.
2. **Recherche par début de mot.** Chaque mot saisi doit correspondre au
   **début** d'un mot du titre. Une suite de lettres au milieu d'un mot ne
   compte pas : « te » ne trouve pas « Carte ».
3. **Plusieurs mots, dans n'importe quel ordre.** Une carte reste affichée si
   **chacun** des mots saisis commence un mot du titre, quel que soit l'ordre :
   « ex ca » et « ca ex » trouvent tous les deux « Carte d'exemple ».
4. **Séparateurs de mots :** tout caractère qui n'est ni une lettre ni un
   chiffre (espace, apostrophe `'` ou `’`, tiret, ponctuation). « ex » trouve
   donc « d'exemple ».
5. **Insensible à la casse et aux accents**, ligatures comprises : « EXEM »,
   « exém » trouvent « exemple » ; « coeur » trouve « Cœur ». Les espaces en
   début et fin de saisie, et les espaces multiples entre les mots, sont
   ignorés.
6. **Surlignage.** Dans chaque carte affichée, la partie du titre qui
   correspond est surlignée : avec « ex ca », la carte s'affiche
   « **Ca**rte d'**ex**emple ». Le surlignage respecte le titre d'origine
   (majuscules et accents conservés). Champ vide → aucun surlignage.
7. Champ vide → toutes les cartes sont affichées.
8. Aucune correspondance → les trois colonnes restent visibles (à `00`) et le
   message « Aucune carte ne correspond à « … » » s'affiche (annoncé aux
   lecteurs d'écran).
9. Le filtre peut être effacé : bouton « Effacer » (le focus revient dans le
   champ) ou touche `Échap`.

### Hors périmètre

- Recherche sur d'autres champs que le titre (labels, dates : feature 7).
- Recherche approximative (fautes de frappe) ou au milieu d'un mot.
- Persistance du filtre (localStorage : feature 5).
- Toute modification de `board/types.ts` ou `board/reducer.ts`.

### Critères d'acceptation

Avec une carte « Carte d'exemple » :

- [x] « te » → aucune carte, message affiché.
- [x] « ca » → la carte est affichée, « **Ca** » surligné.
- [x] « exem » → la carte est affichée, « **exem** » surligné dans « d'exemple ».
- [x] « ex ca » et « ca ex » → la carte est affichée, les deux débuts surlignés.
- [x] « ca zz » → aucune carte (tous les mots doivent correspondre).
- [x] « EXÉM » → la carte est affichée (casse et accents ignorés).
- [x] « &nbsp; ca &nbsp; ex &nbsp; » → la carte est affichée (espaces ignorés).
- [x] Champ vide, « Effacer » ou `Échap` → toutes les cartes, sans surlignage.
- [x] `npm run lint` et `npm run build` passent (même chose que la CI).

---

## 2. Plan — comment

### Approches envisagées

| Approche | Compromis | Choix |
|---|---|---|
| **1. Composant `HighlightedText` + requête partagée par contexte** | `card.tsx` ne change que de deux lignes ; `column.tsx` intact | ✅ **Retenue** : le moins de lignes dans les fichiers partagés |
| 2. Passer la requête de `Board` → `Column` → `Card` en props | Simple à suivre, mais modifie `column.tsx` et les props de `card.tsx` | Écartée : plus de conflits avec les features 1, 3, 4, 7 |
| 3. `Board` prépare des titres déjà découpés pour chaque carte | Logique centralisée, mais `Card` reçoit autre chose qu'un `Card` | Écartée : conflit avec la feature 7 qui étend `Card` |

### Contrat de fichiers

| Fichier | Action |
|---|---|
| `components/search-matching.ts` | **Nouveau** — logique pure : normalisation, découpage en mots, test de correspondance, calcul des plages à surligner |
| `components/highlight.tsx` | **Nouveau** — contexte `SearchQueryProvider` et composant `<HighlightedText text=… />` |
| `components/search-bar.tsx` | **Nouveau** — champ contrôlé (`value` / `onChange` / `isActive`), « Effacer », `Échap` |
| `components/board.tsx` | Modifié — état `query`, filtre via `search-matching.ts`, cartes renommées gardées visibles, fournit le contexte |
| `components/card.tsx` | Modifié — **deux lignes** : l'import, et `{card.title}` → `<HighlightedText text={card.title} />` |
| `docs/specs/2026-12-17-recherche-filtre-cartes.md` | **Nouveau** — ce document |
| `docs/specs/README.md` | Modifié — lien vers cette spec sur la ligne 6 |
| `CLAUDE.md`, `README.md` | Modifiés — processus Spec → Plan → Act, renvoi vers `docs/specs/` |

**Écart avec WORKSHOP.md :** WORKSHOP.md ne prévoit que `search-bar.tsx`
pour la feature 6. Le surlignage oblige à toucher `card.tsx` (c'est lui qui
affiche le titre) : écart volontaire, limité à deux lignes (import + affichage du titre), à signaler dans la PR.

**Non touchés** : `board/types.ts`, `board/reducer.ts`,
`board/board-context.tsx`, `components/column.tsx`,
`components/status-pill.tsx`, `app/page.tsx`, `package.json`. Aucune
dépendance ajoutée.

### Règles de correspondance (pour l'implémentation)

- Normalisation d'un caractère : minuscule (`fr`), accents retirés (NFD +
  suppression des diacritiques), `œ` → `oe`, `æ` → `ae`. La normalisation se
  fait **caractère par caractère** en gardant la position d'origine, pour
  pouvoir surligner le bon morceau du titre d'origine.
- Mots du titre : suites de lettres/chiffres (`\p{L}` / `\p{N}`), le reste
  sépare.
- Mots saisis : même découpage que le titre.
- Une carte correspond si chaque mot saisi est le début d'au moins un mot du
  titre. Un même mot du titre peut satisfaire plusieurs mots saisis
  (« ca car » trouve « Carte »).
- Surlignage : pour chaque mot du titre, on surligne le plus long mot saisi
  qui en est le début.
- Style du surlignage : `<mark>` avec fond ambre translucide
  (`bg-signal/25`), texte `text-paper`, coins légèrement arrondis.

### Décisions conservées de la v1

1. Les compteurs de colonne affichent le nombre **filtré** (ce qu'on voit).
2. Le `StatusPill` affiche toujours le **total** (il décrit le board) : pas de
   changement de `status-pill.tsx`.
3. Le filtre n'est **pas persistant** (sinon il faudrait toucher
   `board-context.tsx`, qui appartient à la feature 5).
4. `type="text"` + `role="searchbox"` plutôt que `type="search"` : évite la
   croix du navigateur en doublon de « Effacer ».

### Étapes

1. Écrire `search-matching.ts` (fonctions pures).
2. Écrire `highlight.tsx` (contexte + composant) ; ajouter `"use client"` à
   `highlight.tsx` et `search-bar.tsx`.
3. Dans `Board` : filtrer avec `search-matching.ts` et envelopper les colonnes
   dans `SearchQueryProvider`.
4. Dans `card.tsx` : remplacer `{card.title}` par `<HighlightedText text={card.title} />`.
5. Vérifier : lint, build, chaque critère d'acceptation dans le navigateur.
6. Compléter la section *Act*, puis PR vers `main` (`Closes #6`, lien vers
   cette spec, écart sur `card.tsx` signalé), review demandée.

### Risques et conflits Git

- **`card.tsx`** est aussi modifié par les **features 3 (édition inline),
  4 (suppression) et 7 (labels/dates)**. Notre changement tient en deux lignes (l'import et
  `<p>{card.title}</p>`) : au rebase, garder `<HighlightedText text={card.title} />`
  à l'endroit où le titre est affiché. La feature 3 devra n'afficher
  `<HighlightedText>` qu'hors mode édition.
- **`board.tsx`** est aussi modifié par la **feature 1 (drag & drop)**, mergée
  avant nous : la recherche a été intégrée à son `board.tsx` (voir *Act*).
- La feature 6 est **première dans l'ordre de merge suggéré** : mergée tôt,
  ce sont les autres branches qui rebaseront sur la ligne `<HighlightedText>`.
- `CLAUDE.md` / `README.md` : sections ajoutées seulement.

### Impact sur les autres features

| Feature | Situation | Suggestion |
|---|---|---|
| 1 — Drag & drop (mergée) | Index de drop calculés sur une liste filtrée | **Traité** : le filtre ne sert qu'à l'affichage, la cible du drop est calculée sur `state.cards` |
| 2 — Ajout de carte (mergée) | Une carte ajoutée pendant un filtre pourrait rester invisible | **Traité** : la carte ajoutée reste affichée jusqu'au prochain changement de saisie (décision 8) |
| 3 — Édition inline (mergée) | Une carte renommée pendant une recherche pourrait disparaître à la validation | **Traité** : la carte reste affichée jusqu'au prochain changement de saisie ; `<HighlightedText>` seulement en lecture |
| 4 — Suppression | Conflit d'une ligne possible dans `card.tsx` | Garder la ligne `<HighlightedText>` |
| 7 — Labels | Recherche par label probable ; conflit possible dans `card.tsx` | Étendre `matchesQuery` dans `search-matching.ts` |
| 5 — localStorage | Aucune interaction | — |

---

## 3. Act — ce qui a été fait

### Implémentation

- `components/search-matching.ts` : fonctions pures `parseQuery`,
  `matchesQuery`, `highlightRanges`. Le titre est découpé en mots en gardant,
  pour chaque caractère normalisé, sa position dans le titre d'origine : le
  surlignage tombe donc sur les bons caractères même quand la normalisation
  change la longueur (« Cœur » → « coeur »).
- `components/highlight.tsx` : contexte `SearchQueryProvider` (mots de la
  recherche) et composant `<HighlightedText>` qui découpe le titre en texte
  normal et `<mark>` ambre (`bg-signal/25`).
- `components/board.tsx` : `parseQuery` mémorisé (`useMemo`), filtre par
  `matchesQuery` seulement si la saisie contient un mot (sinon aucun calcul),
  cartes renommées pendant la recherche gardées visibles, colonnes enveloppées
  par `SearchQueryProvider`.
- `components/card.tsx` (version de la feature 3) : import +
  `<HighlightedText text={card.title} />` dans l'affichage hors édition ; le
  champ d'édition reste en texte brut.
- `components/search-bar.tsx` : `"use client"`, prop `isActive` : « Effacer »
  n'apparaît que si la saisie filtre vraiment.
- Spec déplacée de `adr/` vers `docs/specs/` et liée dans
  `docs/specs/README.md`, pour suivre la convention de l'équipe arrivée sur
  `main` avec la feature 3.

### Décisions prises pendant l'implémentation

1. **Nom `HighlightedText` plutôt que `Highlight`** : le navigateur expose déjà
   une classe globale `Highlight` (API CSS Custom Highlight). Un import manquant
   aurait appelé cette classe au lieu du composant, avec une erreur peu claire
   à l'exécution. Le nouveau nom supprime ce piège.
2. **`card.tsx` change de deux lignes, pas une** : l'import est nécessaire en
   plus de l'affichage. Le contrat de fichiers a été corrigé en conséquence.
3. **Titre affiché en forme NFC** : un accent saisi en deux caractères (lettre
   + accent combinant) est affiché et surligné comme un seul caractère, sans
   différence visible.
4. **Carte renommée pendant une recherche : elle reste affichée.** Avec la
   feature 3, valider un nouveau titre qui ne correspond plus faisait
   disparaître la carte, comme une suppression. Elle reste maintenant visible
   (sans surlignage) jusqu'à ce que la saisie change. Choix fait sans
   l'auteur·e de la feature 3 : à confirmer en review. L'alternative écartée,
   vider la recherche après chaque édition, ferait perdre le filtre en cours.
5. **« Effacer » suit le filtre réel** : une saisie faite uniquement de
   ponctuation (« ' ») ne filtre rien, donc pas de bouton.
6. **Branche mise à jour sur `main` sans commit** (feature 3 incluse) : le
   conflit sur `card.tsx` a été résolu en gardant la version de la feature 3.
7. **Intégration au drag & drop (feature 1, mergée pendant l'ouverture de la
   PR)** : rebase sur `main`, en partant du `board.tsx` de la feature 1. La
   barre et le message « Aucune carte… » sont placés au-dessus du
   `DndContext`, `SearchQueryProvider` englobe aussi le `DragOverlay` (la
   carte déplacée reste surlignée). Seules les colonnes reçoivent la liste
   filtrée ; le calcul de l'origine et de la cible du drop reste sur
   `state.cards`. Conséquence : une carte déposée dans une colonne dont les
   cartes sont masquées par la recherche va à la fin de la colonne complète,
   ou juste avant la carte visible sur laquelle on la dépose.
8. **Carte ajoutée pendant une recherche (feature 2, mergée pendant la PR)** :
   même règle que pour une carte renommée (décision 4), elle reste affichée
   jusqu'au prochain changement de saisie au lieu de disparaître dès l'ajout.
   Le formulaire d'ajout reste en bas de To Do, sous les cartes filtrées. Au
   rebase, `CLAUDE.md` (réécrit par la feature 2) a été repris tel quel, avec
   en plus les sections *Processus Spec → Plan → Act* et *Garde-fous*.
   Choix fait sans l'autrice de la feature 2 : à confirmer en review.

### Vérifications

- `npm run lint`, `npx tsc --noEmit` et `npm run build` : OK.
- Règles de correspondance : 27 vérifications automatiques lancées à part
  avec Node (les 9 critères + ligatures, apostrophe typographique `’`, tirets,
  accents combinants, saisie vide). Pas de fichier de test ajouté au dépôt :
  le projet n'a pas d'outil de test, et en ajouter un sortirait du contrat de
  fichiers.
- Navigateur (`npm run dev`) : les 9 critères d'acceptation, focus rendu au
  champ après « Effacer ». Aucune erreur console sur la version finale.
- Avec le drag & drop (5 cartes de test chargées dans le `localStorage`,
  retirées ensuite) : filtre et surlignage sur trois colonnes, glisser une
  carte filtrée de To Do vers In Progress (dont la seule carte était masquée)
  puis retour : la carte arrive au bon endroit et reste surlignée. Un premier
  essai, fait avec le glisser simulé de l'outil de test, a déposé la carte
  dans Done ; rejoué à l'identique, il n'a pas été reproduit.
  À revérifier à la souris pendant la review.
- Limite : le glisser au clavier n'a pas été testé avec une recherche active.

### Incident d'environnement (hors code)

`npm run build` a échoué une fois en `EPERM` : OneDrive verrouillait le dossier
de cache `.next`. Supprimer `.next` (ignoré par Git, recréé à chaque build) a
réglé le problème. Garder le dépôt hors d'un dossier synchronisé par OneDrive
évite que ça se reproduise.
