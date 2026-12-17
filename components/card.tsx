"use client";

import {
  dueHint,
  formatDueDate,
  getDueStatus,
  getLabel,
  type DueStatus,
  type Priority,
} from "@/board/card-details";
import type { Card as CardType } from "@/board/types";
import { useToday } from "@/board/use-today";

interface CardProps {
  card: CardType;
}

const PRIORITY_PILL: Record<Priority, string> = {
  critical: "border-red-400/40 bg-red-400/10 text-red-300",
  high: "border-orange-400/40 bg-orange-400/10 text-orange-300",
  normal: "border-sky-400/40 bg-sky-400/10 text-sky-300",
  low: "border-stone-400/40 bg-stone-400/10 text-stone-300",
};

const PRIORITY_DOT: Record<Priority, string> = {
  critical: "bg-red-400",
  high: "bg-orange-400",
  normal: "bg-sky-400",
  low: "bg-stone-400",
};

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
  const today = useToday();
  const serial = card.id.replace(/\D/g, "").padStart(2, "0");
  const label = card.label ? getLabel(card.label) : null;

  // Before mount (today === null): normal style, no hint.
  const status: DueStatus =
    card.dueDate && today
      ? getDueStatus(card.dueDate, today, card.columnId === "done")
      : "normal";
  const hint =
    card.dueDate && today && status !== "normal"
      ? dueHint(card.dueDate, today)
      : null;

  return (
    <div
      className={`border-l-2 bg-panel-raised px-3 py-2.5 text-sm text-paper transition-colors ${CARD_BORDER[status]}`}
    >
      <p>{card.title}</p>
      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-paper-dim">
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
        {card.dueDate && (
          <span className={DUE_TEXT[status]}>
            {formatDueDate(card.dueDate)}
            {hint && ` · ${hint}`}
          </span>
        )}
        <span className="ml-auto">#{serial}</span>
      </div>
    </div>
  );
}
