"use client";

import { useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type Over,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useBoard } from "@/board/board-context";
import type { ColumnId } from "@/board/types";
import { Card } from "./card";
import { Column } from "./column";

const COLUMNS: { id: ColumnId; title: string; indicatorClassName: string }[] = [
  { id: "todo", title: "To Do", indicatorClassName: "bg-line" },
  { id: "in-progress", title: "In Progress", indicatorClassName: "bg-signal" },
  { id: "done", title: "Done", indicatorClassName: "bg-complete" },
];

export function Board() {
  const { state, dispatch } = useBoard();
  const [activeId, setActiveId] = useState<string | null>(null);
  const origin = useRef<{ columnId: ColumnId; index: number } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const activeCard = state.cards.find((card) => card.id === activeId) ?? null;

  function columnOf(over: Over): ColumnId {
    return over.data.current?.columnId as ColumnId;
  }

  // Index in the destination column, the active card being excluded.
  function indexOf(over: Over, columnId: ColumnId, cardId: string): number {
    const columnCards = state.cards.filter(
      (card) => card.columnId === columnId && card.id !== cardId,
    );
    if (over.data.current?.type === "column") return columnCards.length;
    return columnCards.findIndex((card) => card.id === over.id);
  }

  function cancel(cardId: string) {
    if (origin.current) {
      dispatch({
        type: "MOVE_CARD",
        cardId,
        toColumnId: origin.current.columnId,
        toIndex: origin.current.index,
      });
    }
    origin.current = null;
    setActiveId(null);
  }

  function handleDragStart({ active }: DragStartEvent) {
    const id = String(active.id);
    const card = state.cards.find((c) => c.id === id);
    if (!card) return;
    const index = state.cards
      .filter((c) => c.columnId === card.columnId)
      .findIndex((c) => c.id === id);
    origin.current = { columnId: card.columnId, index };
    setActiveId(id);
  }

  function handleDragOver({ active, over }: DragOverEvent) {
    if (!over) return;
    const id = String(active.id);
    const card = state.cards.find((c) => c.id === id);
    const toColumnId = columnOf(over);
    if (!card || !toColumnId || card.columnId === toColumnId) return;
    dispatch({
      type: "MOVE_CARD",
      cardId: id,
      toColumnId,
      toIndex: indexOf(over, toColumnId, id),
    });
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    const id = String(active.id);
    if (!over) {
      cancel(id);
      return;
    }
    const toColumnId = columnOf(over);
    if (toColumnId) {
      dispatch({
        type: "MOVE_CARD",
        cardId: id,
        toColumnId,
        toIndex: indexOf(over, toColumnId, id),
      });
    }
    origin.current = null;
    setActiveId(null);
  }

  return (
    <DndContext
      id="board-dnd"
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={({ active }) => cancel(String(active.id))}
    >
      <div className="flex flex-1 gap-px overflow-x-auto bg-line">
        {COLUMNS.map((column) => (
          <Column
            key={column.id}
            id={column.id}
            title={column.title}
            indicatorClassName={column.indicatorClassName}
            cards={state.cards.filter((card) => card.columnId === column.id)}
          />
        ))}
      </div>
      <DragOverlay>{activeCard ? <Card card={activeCard} /> : null}</DragOverlay>
    </DndContext>
  );
}
