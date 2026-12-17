import type { BoardAction, BoardState, Card } from "./types";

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
    case "MOVE_CARD":
      return moveCard(state, action);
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

function moveCard(
  state: BoardState,
  action: Extract<BoardAction, { type: "MOVE_CARD" }>,
): BoardState {
  const card = state.cards.find((c) => c.id === action.cardId);
  if (!card) return state;

  const rest = state.cards.filter((c) => c.id !== card.id);
  const dest = rest.filter((c) => c.columnId === action.toColumnId);
  const i = Math.max(0, Math.min(action.toIndex, dest.length));

  if (card.columnId === action.toColumnId) {
    const currentIndex = state.cards
      .filter((c) => c.columnId === card.columnId)
      .findIndex((c) => c.id === card.id);
    if (i === currentIndex) return state;
  }

  const moved = { ...card, columnId: action.toColumnId };
  const cards = [...rest];
  if (i < dest.length) {
    cards.splice(cards.indexOf(dest[i]), 0, moved);
  } else if (dest.length > 0) {
    cards.splice(cards.indexOf(dest[dest.length - 1]) + 1, 0, moved);
  } else {
    cards.push(moved);
  }
  return { ...state, cards };
}
