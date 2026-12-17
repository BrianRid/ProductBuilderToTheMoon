"use client";

import { useId, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { useBoard } from "@/board/board-context";
import {
  dueHint,
  formatDueDate,
  getDueStatus,
  getLabel,
  isValidDueDate,
  type DueStatus,
} from "@/board/card-details";
import { isInteractiveTarget } from "@/board/interactive-target";
import type { Card as CardType } from "@/board/types";
import { useToday } from "@/board/use-today";
import { CardDetailsPanel, PRIORITY_DOT, PRIORITY_PILL } from "@/components/card-details-panel";

interface CardProps {
  card: CardType;
}

const DUE_TEXT: Record<DueStatus, string> = {
  normal: "text-paper-dim",
  soon: "text-orange-400",
  overdue: "text-red-400",
};

const CARD_BORDER: Record<DueStatus, string> = {
  normal: "border-line hover:border-signal",
  soon: "border-line hover:border-signal",
  overdue: "border-red-400",
};

export function Card({ card }: CardProps) {
  const { dispatch } = useBoard();
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(card.title);
  // Set once the edit is settled (Enter / Escape) so the blur fired when the
  // input unmounts does not save a second time or override a cancel.
  const settledRef = useRef(false);
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const today = useToday();
  const serial = card.id.replace(/\D/g, "").padStart(2, "0");
  const label = card.label ? getLabel(card.label) : undefined;
  const dueDate =
    card.dueDate && isValidDueDate(card.dueDate) ? card.dueDate : null;

  // Before mount (today === null): normal style, no hint.
  const status: DueStatus =
    dueDate && today
      ? getDueStatus(dueDate, today, card.columnId === "done")
      : "normal";
  const hint =
    dueDate && today && status !== "normal"
      ? dueHint(dueDate, today)
      : null;

  function startEditing() {
    settledRef.current = false;
    setDraft(card.title);
    // The details panel listens to Escape on the card: close it so cancelling
    // the title edit cannot also revert labels, team or due date.
    setOpen(false);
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
    // Keys pressed in the details toggle or panel belong to them.
    if (isInteractiveTarget(event.target)) return;
    if (!isEditing && (event.key === "Enter" || event.key === "F2")) {
      event.preventDefault();
      startEditing();
    }
  }

  function handleCardDoubleClick(event: MouseEvent<HTMLDivElement>) {
    if (isInteractiveTarget(event.target)) return;
    startEditing();
  }

  return (
    <div
      data-card-root
      role={isEditing ? undefined : "button"}
      tabIndex={isEditing ? undefined : 0}
      aria-label={isEditing ? undefined : `Modifier la carte « ${card.title} »`}
      title={isEditing ? undefined : "Double-clic pour modifier"}
      onDoubleClick={isEditing ? undefined : handleCardDoubleClick}
      onKeyDown={handleCardKeyDown}
      className={`border-l-2 bg-panel-raised px-3 py-2.5 text-sm text-paper transition-colors outline-none focus-visible:border-signal ${
        isEditing ? "border-signal" : `cursor-text ${CARD_BORDER[status]}`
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
      <button
        ref={toggleRef}
        type="button"
        aria-label="Modifier type, équipe et échéance"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((o) => !o)}
        className="mt-1 flex w-full cursor-pointer flex-wrap items-center gap-x-2 gap-y-1 text-left font-mono text-[11px] text-paper-dim"
      >
        {label && (
          <span
            className={`inline-flex items-center gap-1 rounded-sm border px-1.5 py-px ${PRIORITY_PILL[label.priority]}`}
          >
            <span
              aria-hidden="true"
              className={`size-1.5 rounded-full ${PRIORITY_DOT[label.priority]}`}
            />
            {label.name}
          </span>
        )}
        {card.team && (
          <span className="rounded-sm border border-line px-1.5 py-px text-paper-dim">
            {card.team}
          </span>
        )}
        {dueDate && (
          <span className={DUE_TEXT[status]}>
            {formatDueDate(dueDate)}
            {hint && ` · ${hint}`}
          </span>
        )}
        <span className="ml-auto">#{serial}</span>
      </button>
      {isEditing && (
        <p className="mt-1 font-mono text-[11px] text-paper-dim">
          Entrée pour valider · Échap pour annuler
        </p>
      )}
      {open && (
        <CardDetailsPanel
          card={card}
          id={panelId}
          onClose={(restoreFocus) => {
            setOpen(false);
            if (restoreFocus) toggleRef.current?.focus();
          }}
        />
      )}
    </div>
  );
}
