import type { Card, ColumnId } from "./types.ts";

export interface DropOver {
  id: string;
  type: "card" | "column";
  columnId: ColumnId;
}

/**
 * Translates a dnd-kit `over` into a MOVE_CARD destination.
 * Card: index in the destination column's list INCLUDING the active card
 * (arrayMove convention; equals the reducer's "active excluded" index).
 * Column: end of the column, active card excluded.
 */
export function getDropTarget(
  cards: Card[],
  activeId: string,
  over: DropOver,
): { toColumnId: ColumnId; toIndex: number } {
  const columnCards = cards.filter((c) => c.columnId === over.columnId);
  if (over.type === "column") {
    return {
      toColumnId: over.columnId,
      toIndex: columnCards.filter((c) => c.id !== activeId).length,
    };
  }
  const index = columnCards.findIndex((c) => c.id === over.id);
  return {
    toColumnId: over.columnId,
    toIndex: index === -1 ? columnCards.length : index,
  };
}
