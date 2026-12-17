# Feature 5 : persistance localStorage

- **Issue** : [#5](https://github.com/BrianRid/ProductBuilderToTheMoon/issues/5)
- **Branche** : `feature/nico-persistance-localstorage`
- **Date** : 2026-12-17

## Objectif

Retrouver ses cartes après un rechargement de la page, et les voir à jour dans
tous les onglets ouverts sur le board. L'utilisateur ne doit pas perdre de carte
sans le savoir quand on peut l'éviter.

**Principe** : le board ne repart jamais de zéro tant que des cartes peuvent être
récupérées, et aucune action ne permet de le vider d'un coup.

## Comportement attendu

Tout se trouve dans le `localStorage` du navigateur (un espace de stockage propre
à chaque site), sous deux clés :

| Clé | Contenu |
|---|---|
| `product-builder-to-the-moon:board` | La sauvegarde : le board complet |
| `product-builder-to-the-moon:board:backup` | La copie de secours : la dernière version correcte de chaque carte |

### Carte correcte, carte abîmée

Une carte est correcte si elle a un `id` (texte non vide), un `title` (texte non
vide) et un `columnId` connu. Sinon, elle est abîmée : bug d'une autre feature,
donnée modifiée à la main, ou colonne créée par une autre version du board.

Les autres champs (label, date, etc.) sont conservés sans être vérifiés : ils
appartiennent aux autres features.

### À l'ouverture

1. Le board affiche l'état de départ.
2. Il lit la sauvegarde et répare les cartes abîmées.
3. Le résultat remplace l'état de départ.

| Situation | Résultat |
|---|---|
| Ni sauvegarde ni copie de secours (première visite) | État de départ |
| Carte abîmée, présente dans la copie de secours | Elle revient à son dernier état correct, à la même place dans la liste |
| Colonne inconnue, sans version correcte | La carte va dans « To Do » avec son titre |
| Carte sans titre ou sans identifiant, sans version correcte | Elle est écartée |
| Sauvegarde absente ou entièrement illisible | Le board revient depuis la copie de secours ; état de départ seulement si elle manque aussi |

Une carte sans `id` ne peut pas être retrouvée dans la copie de secours.

### À chaque changement

- Tout le board est enregistré, puis la copie de secours est mise à jour.
- Une carte abîmée ne remplace jamais sa version correcte dans la copie de
  secours.
- Une carte supprimée du board est aussi retirée de la copie de secours.
- Rien n'est enregistré avant la fin de la lecture initiale, pour ne pas écraser
  la sauvegarde existante.
- Ouvrir le board sans rien modifier n'enregistre rien.

### Statut « Sauvegardé »

Un statut discret, en bas à gauche, indique « Sauvegardé » quand ce qui est affiché
correspond à ce qui est enregistré.

| Moment | Statut |
|---|---|
| Ouverture sans sauvegarde | Rien |
| Ouverture avec une sauvegarde correcte | « Sauvegardé » |
| Ouverture avec des cartes réparées ou écartées | Rien, jusqu'au prochain enregistrement |
| Modification | Le statut disparaît |
| Enregistrement réussi | « Sauvegardé », jusqu'à la prochaine modification |
| Changement reçu d'un autre onglet | « Sauvegardé », sauf si une carte a dû être réparée |
| Enregistrement impossible | Le message d'alerte ci-dessous prend sa place |

L'enregistrement suit immédiatement la modification : la disparition du statut est
donc presque invisible. Aucun délai artificiel n'est ajouté.

### Quand la sauvegarde est impossible

Si le navigateur bloque le stockage ou si celui-ci est plein, le board continue de
fonctionner et affiche ce message :

> Sauvegarde impossible sur ce navigateur : tes changements seront perdus si tu
> fermes ou recharges cette page.

- Il apparaît dès l'ouverture si le stockage est bloqué, sinon au premier
  enregistrement qui échoue.
- Il disparaît dès qu'un enregistrement réussit.
- Il est affiché en bas à gauche, sans bloquer l'utilisation du board, et il est
  annoncé par les lecteurs d'écran.
- Si seule la copie de secours échoue, il n'apparaît pas : les cartes sont bien
  enregistrées.

### Entre onglets

- Un changement fait dans un onglet s'affiche dans les autres, avec la même
  réparation des cartes abîmées qu'à l'ouverture.
- Un onglet ne réenregistre pas ce qu'il vient de recevoir : sinon, deux
  changements rapprochés pourraient s'annuler entre onglets.
- Si deux onglets changent en même temps, le dernier enregistrement l'emporte.
- Si un onglet n'a pas pu enregistrer ses propres changements (alerte affichée), il
  les garde à l'écran au lieu de les remplacer par ceux de l'autre onglet.
- Si la sauvegarde est effacée ou devient illisible dans un autre onglet, les
  cartes affichées restent en place. Le statut « Sauvegardé » disparaît, et tout
  est réenregistré à la prochaine modification.

## Hors périmètre

- Partage entre appareils ou navigateurs, sauvegarde sur un serveur.
- Fusion de changements simultanés, carte par carte.
- Bouton pour vider le board : exclu volontairement, trop risqué pour l'utilisateur.
- Message quand une carte a été réparée ou écartée.

## Limites connues

- Effacer les données du navigateur efface aussi la copie de secours : c'est le seul
  cas courant où les cartes sont perdues, et le board ne peut pas l'empêcher.
- Si une version du board ajoute une colonne, elle la considère comme correcte et
  l'écrit dans la copie de secours. En revenant à une version sans cette colonne,
  la carte va dans « To Do ».
- Une carte abîmée par un bug est réparée à la prochaine ouverture, pas
  immédiatement.

## Approches envisagées

| Approche | Avantage | Inconvénient |
|---|---|---|
| **Lire après le premier affichage, dans `board-context.tsx` (retenue)** | Simple, sans dépendance, un seul fichier | L'état de départ peut apparaître un bref instant |
| Lire dès le premier affichage | Pas de bref affichage de l'état de départ | Le serveur et le navigateur afficheraient des contenus différents, ce que React signale comme une erreur |
| Ajouter une librairie de persistance | Moins de code à écrire | Dépendance de plus pour toute l'équipe, excessive pour ce besoin |

## Fichier modifié

`board/board-context.tsx` uniquement, statut et message d'alerte compris. `board/types.ts`,
`board/reducer.ts`, `package.json` et les composants ne changent pas.

## Points à respecter par les autres features

- **Ajout (2)** : calculer le numéro d'une nouvelle carte à partir des cartes
  existantes, pour éviter les doublons après un rechargement.
- **Suppression (4)** : un rechargement pendant « Annuler » rend la suppression
  définitive.
- **Labels et dates (7)** : champs facultatifs, date en texte `AAAA-MM-JJ`.
- **Nouvelle colonne** : l'ajouter aussi à la vérification des cartes.

## Vérification

`npm run lint` et `npm run build`, puis dans le navigateur :

1. Sans sauvegarde : l'état de départ s'affiche et rien n'est enregistré.
2. Avec une sauvegarde correcte : elle s'affiche, y compris après un rechargement.
3. Après un changement : il est enregistré et survit à un rechargement.
4. Champs supplémentaires (label, date) : conservés après un changement.
5. Carte abîmée avec une version correcte : elle revient à cet état.
6. Colonne inconnue sans version correcte : la carte va dans « To Do ».
7. Carte sans titre ni version correcte : elle est écartée, les autres restent.
8. Sauvegarde absente ou illisible : le board revient depuis la copie de secours ;
   sans copie, état de départ.
9. Carte supprimée : elle ne réapparaît pas après un rechargement.
10. Stockage bloqué ou plein : le message s'affiche et le board reste utilisable ;
    le message disparaît quand l'enregistrement fonctionne à nouveau.
11. Deux onglets : un changement dans l'un s'affiche dans l'autre.
12. Deux changements rapprochés : les deux onglets finissent sur le dernier.
13. Sauvegarde effacée dans un autre onglet : les cartes affichées restent, puis
    sont réenregistrées à la prochaine modification.
14. Onglet avec des changements non enregistrés : ils ne sont pas remplacés par ceux
    d'un autre onglet.
15. Statut : absent à la première ouverture, « Sauvegardé » après un changement et
    après un rechargement, remplacé par l'alerte si l'enregistrement échoue.

L'édition d'une carte (feature 3) est testée avec la vraie action. L'ajout, le
déplacement, la suppression et les labels sont simulés : ces tests seront à refaire
une fois les autres features mergées.
