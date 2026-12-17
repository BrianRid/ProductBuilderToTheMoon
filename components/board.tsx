"use client";

import { useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  rectIntersection,
  type CollisionDetection,
  type KeyboardCoordinateGetter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type Over,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useBoard } from "@/board/board-context";
import type { ColumnId } from "@/board/types";
import { getDropTarget, keyboardTargets } from "@/board/drop-target";
import { AddCardForm } from "./add-card-form";
import { Card } from "./card";
import { Column } from "./column";
import {
  BoardKeyboardSensor,
  BoardPointerSensor,
  keyboardCodes,
} from "./drag-sensors";

const COLUMNS: { id: ColumnId; title: string; indicatorClassName: string }[] = [
  { id: "todo", title: "To Do", indicatorClassName: "bg-line" },
  { id: "in-progress", title: "In Progress", indicatorClassName: "bg-signal" },
  { id: "done", title: "Done", indicatorClassName: "bg-complete" },
];

// Prefer card targets: pick the column under the dragged card, then the
// closest card of that column; the column itself only when it has no card.
const collisionDetection: CollisionDetection = (args) => {
  const columns = args.droppableContainers.filter(
    (c) => c.data.current?.type === "column",
  );
  const [column] = rectIntersection({ ...args, droppableContainers: columns });
  // Outside every column: no target, so a drop cancels and restores the origin.
  if (!column) return [];
  const cards = args.droppableContainers.filter(
    (c) =>
      c.data.current?.type === "card" &&
      c.data.current.columnId === column.id,
  );
  if (cards.length === 0) return [column];
  return closestCorners({ ...args, droppableContainers: cards });
};

const keyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
  const { droppableContainers } = args.context;
  const targets = keyboardTargets(droppableContainers.getEnabled());
  return sortableKeyboardCoordinates(event, {
    ...args,
    context: {
      ...args.context,
      // sortableKeyboardCoordinates only calls `get` and `getEnabled`.
      droppableContainers: {
        get: (id: UniqueIdentifier) => droppableContainers.get(id),
        getEnabled: () => targets,
      } as typeof droppableContainers,
    },
  });
};

export function Board() {
  const { state, dispatch } = useBoard();
  const [activeId, setActiveId] = useState<string | null>(null);
  const origin = useRef<{ columnId: ColumnId; index: number } | null>(null);

  const sensors = useSensors(
    useSensor(BoardPointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(BoardKeyboardSensor, {
      coordinateGetter: keyboardCoordinates,
      keyboardCodes,
    }),
  );

  const activeCard = state.cards.find((card) => card.id === activeId) ?? null;

  function targetOf(over: Over, cardId: string) {
    const columnId = over.data.current?.columnId as ColumnId | undefined;
    const type = over.data.current?.type as "card" | "column" | undefined;
    if (!columnId || !type) return null;
    return getDropTarget(state.cards, cardId, {
      id: String(over.id),
      type,
      columnId,
    });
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
    const target = targetOf(over, id);
    if (!card || !target || card.columnId === target.toColumnId) return;
    dispatch({ type: "MOVE_CARD", cardId: id, ...target });
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    const id = String(active.id);
    const target = over ? targetOf(over, id) : null;
    if (!target) {
      cancel(id);
      return;
    }
    dispatch({ type: "MOVE_CARD", cardId: id, ...target });
    origin.current = null;
    setActiveId(null);
  }

  return (
    <DndContext
      id="board-dnd"
      sensors={sensors}
      collisionDetection={collisionDetection}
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
            footer={column.id === "todo" ? <AddCardForm /> : undefined}
          />
        ))}
      </div>
      <DragOverlay>{activeCard ? <Card card={activeCard} /> : null}</DragOverlay>
    </DndContext>
  );
}
