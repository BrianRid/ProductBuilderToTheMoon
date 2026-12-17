import type { LabelId, TeamId } from "./card-details";

export type ColumnId = "todo" | "in-progress" | "done";

export interface Card {
  id: string;
  title: string;
  columnId: ColumnId;
  label?: LabelId;
  team?: TeamId;
  dueDate?: string; // YYYY-MM-DD
}

export interface BoardState {
  cards: Card[];
}

export interface CardDetailsPatch {
  label?: LabelId | null;
  team?: TeamId | null;
  dueDate?: string | null;
}

// Extension seam: each workshop feature adds its own variant here.
export type BoardAction =
  | { type: "NOOP" }
  | { type: "EDIT_CARD"; id: string; title: string }
  | { type: "MOVE_CARD"; cardId: string; toColumnId: ColumnId; toIndex: number }
  | { type: "ADD_CARD"; title: string }
  | { type: "SET_CARD_DETAILS"; id: string; details: CardDetailsPatch }
  | { type: "DELETE_CARD"; id: string }
  | { type: "RESTORE_CARD"; card: Card; order: string[] };
