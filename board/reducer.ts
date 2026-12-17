import type { BoardAction, BoardState } from "./types";

export const initialBoardState: BoardState = {
  cards: [{ id: "card-1", title: "Carte d'exemple", columnId: "todo" }],
};

// Extension seam: each workshop feature adds its own case here.
export function boardReducer(state: BoardState, action: BoardAction): BoardState {
  switch (action.type) {
    case "NOOP":
      return state;
    case "EDIT_CARD": {
      const title = action.title.trim();
      // A card never ends up with an empty title: the edit is ignored.
      if (!title) return state;
      return {
        ...state,
        cards: state.cards.map((card) =>
          card.id === action.id ? { ...card, title } : card,
        ),
      };
    }
    default:
      return state;
  }
}
