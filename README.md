# Product Builder To The Moon

Kanban board Next.js, construit collectivement lors d'un atelier
Git/GitHub : un socle + 7 features (une par participant·e), chacune livrée
via une pull request.

Toutes les instructions de l'atelier (setup, convention de branche, liste des
features, ordre de merge, résolution de conflits) sont dans
[`WORKSHOP.md`](./WORKSHOP.md).

## Démarrage rapide

```bash
npm install
npm run dev
```

Ouvre [http://localhost:3000](http://localhost:3000).

## Processus par feature : Spec → Plan → Act

Chaque feature suit trois étapes, chacune validée avant la suivante :

1. **Spec** — quoi et pourquoi : comportement attendu, hors périmètre,
   critères d'acceptation.
2. **Plan** — comment : fichiers touchés (conformes à `WORKSHOP.md`), étapes,
   conflits Git attendus.
3. **Act** — implémentation, puis vérification (`npm run lint`,
   `npm run build`, test dans le navigateur).

Les trois étapes sont consignées dans la spec de la feature, dans
[`docs/specs/`](./docs/specs/README.md) (`docs/specs/YYYY-MM-DD-<slug>.md`),
qui liste les specs de toutes les features. Le détail du processus est dans
[`CLAUDE.md`](./CLAUDE.md).
