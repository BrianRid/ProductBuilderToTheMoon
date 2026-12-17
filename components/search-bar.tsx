"use client";

import { useRef } from "react";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  // Vrai quand la saisie filtre réellement (au moins un mot reconnu).
  isActive: boolean;
}

export function SearchBar({ value, onChange, isActive }: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex items-center gap-2 border-b border-line px-6 py-3">
      <label htmlFor="card-search" className="sr-only">
        Rechercher une carte
      </label>
      <input
        ref={inputRef}
        id="card-search"
        type="text"
        role="searchbox"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") onChange("");
        }}
        placeholder="Rechercher une carte…"
        autoComplete="off"
        className="w-full max-w-sm rounded-md border border-line bg-panel-raised px-3 py-1.5 text-sm text-paper placeholder:text-paper-dim focus:border-signal focus:outline-none focus:ring-2 focus:ring-signal/30"
      />
      {isActive && (
        <button
          type="button"
          onClick={() => {
            onChange("");
            inputRef.current?.focus();
          }}
          className="font-mono text-xs text-paper-dim transition-colors hover:text-signal"
        >
          Effacer
        </button>
      )}
    </div>
  );
}
