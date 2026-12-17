"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Card as CardType } from "@/board/types";
import { Card } from "./card";

export function SortableCard({ card }: { card: CardType }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    data: { type: "card", columnId: card.columnId },
  });

  // One tab stop per card: the inner Card is the focusable element, so the
  // wrapper keeps only the screen reader instructions from `attributes`.
  const describedBy = attributes["aria-describedby"];

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={isDragging ? "opacity-40" : undefined}
      aria-describedby={describedBy}
      // While dragging, Enter/F2 must not start inline editing on the card.
      onKeyDownCapture={(event) => {
        if (isDragging && (event.key === "Enter" || event.key === "F2")) {
          event.stopPropagation();
        }
      }}
      {...listeners}
    >
      <Card card={card} />
    </div>
  );
}
