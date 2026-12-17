// Règles de recherche de la feature 6 (voir docs/specs/2026-12-17-recherche-filtre-cartes.md).
// Fonctions pures, sans React : faciles à relire et à tester.

const WORD_CHAR = /[\p{L}\p{N}\p{M}]/u;

// Normalise un caractère : minuscule, sans accent, ligatures œ/æ éclatées.
function normalizeChar(char: string): string {
  const lower = char.toLocaleLowerCase("fr");
  if (lower === "œ") return "oe";
  if (lower === "æ") return "ae";
  return lower.normalize("NFD").replace(/\p{M}/gu, "");
}

interface TitleWord {
  // Position du mot dans le titre (en unités de chaîne JavaScript).
  start: number;
  // Forme normalisée du mot, comparée aux mots saisis.
  normalized: string;
  // Pour chaque caractère de `normalized`, position de fin dans le titre du
  // caractère d'origine qui l'a produit.
  ends: number[];
}

// Découpe un titre en mots, en gardant le lien avec le texte d'origine.
function splitTitle(title: string): TitleWord[] {
  const words: TitleWord[] = [];
  let current: TitleWord | null = null;
  let offset = 0;

  for (const char of title) {
    const end = offset + char.length;
    if (WORD_CHAR.test(char)) {
      current ??= { start: offset, normalized: "", ends: [] };
      for (const normalizedChar of normalizeChar(char)) {
        current.normalized += normalizedChar;
        current.ends.push(end);
      }
    } else if (current) {
      words.push(current);
      current = null;
    }
    offset = end;
  }
  if (current) words.push(current);

  return words.filter((word) => word.normalized !== "");
}

// Normalise le titre en NFC pour que les accents saisis en deux caractères
// (lettre + accent combinant) soient traités comme un seul caractère.
export function toDisplayTitle(title: string): string {
  return title.normalize("NFC");
}

// Transforme la saisie en liste de mots normalisés. Saisie vide → [].
export function parseQuery(query: string): string[] {
  return splitTitle(toDisplayTitle(query)).map((word) => word.normalized);
}

// Vrai si chaque mot saisi est le début d'au moins un mot du titre,
// dans n'importe quel ordre. Aucun mot saisi → tout correspond.
export function matchesQuery(title: string, queryWords: string[]): boolean {
  const titleWords = splitTitle(toDisplayTitle(title));
  return queryWords.every((queryWord) =>
    titleWords.some((titleWord) => titleWord.normalized.startsWith(queryWord)),
  );
}

// Plages [début, fin[ du titre (forme NFC) à surligner : pour chaque mot du
// titre, le plus long mot saisi qui en est le début.
export function highlightRanges(
  title: string,
  queryWords: string[],
): [number, number][] {
  if (queryWords.length === 0) return [];

  const ranges: [number, number][] = [];
  for (const titleWord of splitTitle(toDisplayTitle(title))) {
    let longest = 0;
    for (const queryWord of queryWords) {
      if (
        queryWord.length > longest &&
        titleWord.normalized.startsWith(queryWord)
      ) {
        longest = queryWord.length;
      }
    }
    if (longest > 0) {
      ranges.push([titleWord.start, titleWord.ends[longest - 1]]);
    }
  }
  return ranges;
}
