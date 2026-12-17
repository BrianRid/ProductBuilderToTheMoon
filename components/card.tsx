"use client";

import {
  dueHint,
  formatDueDate,
  getDueStatus,
  getLabel,
  isValidDueDate,
  type DueStatus,
} from "@/board/card-details";
import { useId, useRef, useState } from "react";
import type { Card as CardType } from "@/board/types";
import { CardDetailsPanel, PRIORITY_DOT, PRIORITY_PILL } from "@/components/card-details-panel";
import { useToday } from "@/board/use-today";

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

  return (
    <div
      data-card-root
      className={`border-l-2 bg-panel-raised px-3 py-2.5 text-sm text-paper transition-colors ${CARD_BORDER[status]}`}
    >
      <p>{card.title}</p>
      <button
        ref={toggleRef}
        type="button"
        aria-label="Modifier type, équipe et échéance"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((o) => !o)}
        className="mt-1 flex w-full flex-wrap items-center gap-x-2 gap-y-1 text-left font-mono text-[11px] text-paper-dim"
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
