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

// Extension seam: each workshop feature adds its own variant here.
export interface CardDetailsPatch {
  label?: LabelId | null;
  team?: TeamId | null;
  dueDate?: string | null;
}

export type BoardAction =
  | { type: "NOOP" }
  | { type: "SET_CARD_DETAILS"; id: string; details: CardDetailsPatch };
