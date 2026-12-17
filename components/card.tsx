"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { useBoard } from "@/board/board-context";
import type { Card as CardType } from "@/board/types";
import { HighlightedText } from "./highlight";

interface CardProps {
  card: CardType;
}

const SAVED_FEEDBACK_MS = 1500;

export function Card({ card }: CardProps) {
  const { dispatch } = useBoard();
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(card.title);
  const [justSaved, setJustSaved] = useState(false);
  // Set once the edit is settled so the blur fired when the field unmounts
  // does not save a second time or override a cancel.
  const settledRef = useRef(false);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const serial = card.id.replace(/\D/g, "").padStart(2, "0");
  const isDraftEmpty = draft.trim() === "";

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  function startEditing() {
    settledRef.current = false;
    setDraft(card.title);
    setJustSaved(false);
    setIsEditing(true);
  }

  function stopEditing({ restoreFocus }: { restoreFocus: boolean }) {
    settledRef.current = true;
    setIsEditing(false);
    // Keyboard users land back on the card, not on <body>.
    if (restoreFocus) requestAnimationFrame(() => cardRef.current?.focus());
  }

  function save({ restoreFocus }: { restoreFocus: boolean }) {
    if (settledRef.current) return;
    const title = draft.trim();
    if (title && title !== card.title) {
      dispatch({ type: "EDIT_CARD", id: card.id, title });
      setJustSaved(true);
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
      savedTimerRef.current = setTimeout(() => setJustSaved(false), SAVED_FEEDBACK_MS);
    }
    stopEditing({ restoreFocus });
  }

  function cancel() {
    if (settledRef.current) return;
    stopEditing({ restoreFocus: true });
  }

  function handleFieldKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter") {
      // A title is a single line: Enter validates, it never inserts a newline.
      event.preventDefault();
      if (!isDraftEmpty) save({ restoreFocus: true });
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancel();
    }
  }

  // Keep focus in the field while clicking the action buttons, otherwise the
  // blur would save before "Annuler" gets a chance to run.
  function keepFieldFocus(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
  }

  if (isEditing) {
    return (
      <div className="rounded-sm border-l-2 border-signal bg-ink px-3 py-2.5 text-sm text-paper shadow-[0_0_0_1px_rgb(255_180_84/0.45),0_8px_24px_-8px_rgb(0_0_0/0.7)]">
        <label
          htmlFor={`card-title-${card.id}`}
          className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-signal"
        >
          Titre · #{serial}
        </label>
        <textarea
          id={`card-title-${card.id}`}
          ref={(field) => {
            if (field && document.activeElement !== field) {
              field.focus();
              field.select();
            }
          }}
          rows={1}
          value={draft}
          onChange={(event) => setDraft(event.target.value.replace(/\n/g, " "))}
          onKeyDown={handleFieldKeyDown}
          onBlur={() => save({ restoreFocus: false })}
          aria-invalid={isDraftEmpty}
          aria-describedby={`card-title-hint-${card.id}`}
          className="block w-full resize-none bg-transparent text-sm leading-snug text-paper outline-none [field-sizing:content] selection:bg-signal/30"
        />
        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-line pt-2">
          <p
            id={`card-title-hint-${card.id}`}
            aria-live="polite"
            className={`text-[11px] ${isDraftEmpty ? "text-signal" : "text-paper-dim"}`}
          >
            {isDraftEmpty ? "Le titre ne peut pas être vide" : "Échap pour annuler"}
          </p>
          <div className="flex gap-1.5">
            <button
              type="button"
              onMouseDown={keepFieldFocus}
              onClick={cancel}
              className="rounded-sm px-2 py-1 text-[11px] text-paper-dim transition-colors hover:bg-panel-raised hover:text-paper"
            >
              Annuler
            </button>
            <button
              type="button"
              onMouseDown={keepFieldFocus}
              onClick={() => save({ restoreFocus: true })}
              disabled={isDraftEmpty}
              className="flex items-center gap-1.5 rounded-sm bg-signal px-2 py-1 text-[11px] font-medium text-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Valider
              <kbd className="font-mono text-[10px] opacity-70">↵</kbd>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // The card itself is the keyboard tab stop: Enter / F2 edit it, Space is
  // left to the drag & drop keyboard sensor (feature 1, drag-sensors.ts),
  // which ignores buttons — so the pencil cannot be the tab stop.
  function handleCardKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === "F2") {
      event.preventDefault();
      startEditing();
    }
  }

  return (
    <div
      ref={cardRef}
      tabIndex={0}
      aria-label={`Carte « ${card.title} ». Entrée pour modifier le titre, Espace pour déplacer.`}
      onDoubleClick={startEditing}
      onKeyDown={handleCardKeyDown}
      className="group relative rounded-sm border-l-2 border-line bg-panel-raised px-3 py-2.5 pr-9 text-sm text-paper outline-none transition-colors hover:border-signal focus-visible:border-signal focus-visible:ring-1 focus-visible:ring-signal/60"
    >
      <p className="leading-snug">
        <HighlightedText text={card.title} />
      </p>
      <p className="mt-1 flex items-center gap-2 font-mono text-[11px] text-paper-dim">
        #{serial}
        {justSaved && (
          <span role="status" className="flex items-center gap-1 text-complete">
            <svg aria-hidden viewBox="0 0 12 12" className="h-3 w-3">
              <path
                d="M2.5 6.5l2.2 2.2L9.5 3.8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Modifié
          </span>
        )}
      </p>
      <button
        type="button"
        tabIndex={-1}
        onClick={startEditing}
        aria-label={`Modifier le titre de « ${card.title} »`}
        title="Modifier (ou double-clic)"
        className="absolute right-1.5 top-1.5 rounded-sm p-1.5 text-paper-dim opacity-0 transition-opacity hover:bg-panel hover:text-signal group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5">
          <path
            d="M10.8 2.7l2.5 2.5M3 13l.6-3L10.8 2.7l2.5 2.5L6 12.4 3 13z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}
