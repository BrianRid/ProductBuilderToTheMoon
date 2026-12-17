import type { BoardAction, BoardState, Card } from "./types";

export const initialBoardState: BoardState = {
  cards: [{ id: "card-1", title: "Carte d'exemple", columnId: "todo" }],
};

// Extension seam: each workshop feature adds its own case here.
export function boardReducer(state: BoardState, action: BoardAction): BoardState {
  switch (action.type) {
    case "NOOP":
      return state;
    case "SET_CARD_DETAILS": {
      if (!state.cards.some((c) => c.id === action.id)) return state;
      return {
        ...state,
        cards: state.cards.map((card) => {
          if (card.id !== action.id) return card;
          const next: Record<string, unknown> = { ...card };
          for (const [key, value] of Object.entries(action.details)) {
            if (value === null || value === "") delete next[key];
            else next[key] = value;
          }
          return next as unknown as Card;
        }),
      };
    }
    default:
      return state;
  }
}
