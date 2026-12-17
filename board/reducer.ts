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
    case "MOVE_CARD":
      return moveCard(state, action);
    case "ADD_CARD": {
      // The card serial shown on screen (#01, #02…) is read from the digits
      // of the id, so ids keep a continuous card-N sequence.
      const lastSerial = state.cards.reduce((max, card) => {
        const serial = Number(card.id.replace(/\D/g, ""));
        return Number.isFinite(serial) && serial > max ? serial : max;
      }, 0);

      return {
        ...state,
        cards: [
          ...state.cards,
          { id: `card-${lastSerial + 1}`, title: action.title, columnId: "todo" },
        ],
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
