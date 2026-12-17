"use client";

import { createContext, useContext, type ReactNode } from "react";
import { highlightRanges, toDisplayTitle } from "./search-matching";

// Mots de la recherche en cours, partagés par Board avec les cartes.
// Valeur par défaut [] : hors d'un SearchQueryProvider, rien n'est surligné.
const SearchQueryContext = createContext<string[]>([]);

export function SearchQueryProvider({
  queryWords,
  children,
}: {
  queryWords: string[];
  children: ReactNode;
}) {
  return (
    <SearchQueryContext.Provider value={queryWords}>
      {children}
    </SearchQueryContext.Provider>
  );
}

// Affiche un texte en surlignant les débuts de mots qui correspondent à la
// recherche en cours.
export function HighlightedText({ text }: { text: string }) {
  const queryWords = useContext(SearchQueryContext);
  const ranges = highlightRanges(text, queryWords);
  if (ranges.length === 0) return text;

  const displayText = toDisplayTitle(text);
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const [start, end] of ranges) {
    if (start > cursor) parts.push(displayText.slice(cursor, start));
    parts.push(
      <mark key={start} className="rounded-sm bg-signal/25 text-paper">
        {displayText.slice(start, end)}
      </mark>,
    );
    cursor = end;
  }
  if (cursor < displayText.length) parts.push(displayText.slice(cursor));

  return parts;
}
