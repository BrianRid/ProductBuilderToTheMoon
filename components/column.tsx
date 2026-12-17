"use client";

import type { ReactNode } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import type { Card as CardType, ColumnId } from "@/board/types";
import { SortableCard } from "./sortable-card";

interface ColumnProps {
  id: ColumnId;
  title: string;
  cards: CardType[];
  indicatorClassName: string;
  footer?: ReactNode;
}

export function Column({
  id,
  title,
  cards,
  indicatorClassName,
  footer,
}: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id,
    data: { type: "column", columnId: id },
  });

  return (
    <div className="flex min-w-[240px] flex-1 flex-col bg-panel">
      <div className={`h-0.5 ${indicatorClassName}`} />
      <div className="flex items-baseline justify-between px-4 py-3">
        <h2 className="text-sm font-medium text-paper">{title}</h2>
        <span className="font-mono text-xs tabular-nums text-paper-dim">
          {String(cards.length).padStart(2, "0")}
        </span>
      </div>
      <div
        ref={setNodeRef}
        className={`flex flex-1 flex-col gap-2 px-4 pb-4 ${isOver ? "bg-signal/5" : ""}`}
      >
        <SortableContext
          id={id}
          items={cards.map((card) => card.id)}
          strategy={verticalListSortingStrategy}
        >
          {cards.map((card) => (
            <SortableCard key={card.id} card={card} />
          ))}
        </SortableContext>
        {footer}
      </div>
    </div>
  );
}
