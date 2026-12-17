"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { useBoard } from "@/board/board-context";
import type { Card as CardType } from "@/board/types";

interface CardProps {
  card: CardType;
}

export function Card({ card }: CardProps) {
  const { dispatch } = useBoard();
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(card.title);
  // Set once the edit is settled (Enter / Escape) so the blur fired when the
  // input unmounts does not save a second time or override a cancel.
  const settledRef = useRef(false);
  const serial = card.id.replace(/\D/g, "").padStart(2, "0");

  function startEditing() {
    settledRef.current = false;
    setDraft(card.title);
    setIsEditing(true);
  }

  function finishEditing(save: boolean) {
    if (settledRef.current) return;
    settledRef.current = true;
    const title = draft.trim();
    // Empty or unchanged title: leave the card as it was.
    if (save && title && title !== card.title) {
      dispatch({ type: "EDIT_CARD", id: card.id, title });
    }
    setIsEditing(false);
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      finishEditing(true);
    } else if (event.key === "Escape") {
      event.preventDefault();
      finishEditing(false);
    }
  }

  function handleCardKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!isEditing && (event.key === "Enter" || event.key === "F2")) {
      event.preventDefault();
      startEditing();
    }
  }

  return (
    <div
      role={isEditing ? undefined : "button"}
      tabIndex={isEditing ? undefined : 0}
      aria-label={isEditing ? undefined : `Modifier la carte « ${card.title} »`}
      title={isEditing ? undefined : "Double-clic pour modifier"}
      onDoubleClick={isEditing ? undefined : startEditing}
      onKeyDown={handleCardKeyDown}
      className={`border-l-2 bg-panel-raised px-3 py-2.5 text-sm text-paper transition-colors outline-none focus-visible:border-signal ${
        isEditing ? "border-signal" : "cursor-text border-line hover:border-signal"
      }`}
    >
      {isEditing ? (
        <input
          ref={(input) => {
            if (input && document.activeElement !== input) {
              input.focus();
              input.select();
            }
          }}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleInputKeyDown}
          onBlur={() => finishEditing(true)}
          aria-label="Titre de la carte"
          className="w-full border-b border-signal bg-transparent text-sm text-paper outline-none"
        />
      ) : (
        <p>{card.title}</p>
      )}
      <p className="mt-1 font-mono text-[11px] text-paper-dim">
        #{serial}
        {isEditing && (
          <span className="ml-2">Entrée pour valider · Échap pour annuler</span>
        )}
      </p>
    </div>
  );
}
