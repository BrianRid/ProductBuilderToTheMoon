"use client";

import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  type Dispatch,
  type ReactNode,
} from "react";
import { boardReducer, initialBoardState } from "./reducer";
import type { BoardAction, BoardState, Card, ColumnId } from "./types";

const STORAGE_KEY = "product-builder-to-the-moon:board";
const BACKUP_KEY = `${STORAGE_KEY}:backup`;

// A Record, so that adding a ColumnId without listing it here fails the build.
const KNOWN_COLUMNS: Record<ColumnId, true> = {
  todo: true,
  "in-progress": true,
  done: true,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isFilledText(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

// Only checks the base fields: the others belong to the features adding them.
function isValidCard(value: unknown): value is Card {
  return (
    isRecord(value) &&
    isFilledText(value.id) &&
    isFilledText(value.title) &&
    typeof value.columnId === "string" &&
    Object.hasOwn(KNOWN_COLUMNS, value.columnId)
  );
}

function parseBoard(raw: string | null) {
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!isRecord(value) || !Array.isArray(value.cards)) return null;
    return { ...value, cards: value.cards as unknown[] };
  } catch {
    return null;
  }
}

/** Last valid version of the card if there is one, else the card in To Do. */
function repairCard(card: unknown, lastValid: Map<unknown, Card>): Card | null {
  if (isValidCard(card)) return card;
  if (!isRecord(card)) return null;

  const previous = lastValid.get(card.id);
  if (previous) return previous;

  const movedToTodo = { ...card, columnId: "todo" };
  return isValidCard(movedToTodo) ? movedToTodo : null;
}

/** Returns null when there is nothing to restore. May throw if storage is blocked. */
function readBoard(storage: Storage): BoardState | null {
  const backup = parseBoard(storage.getItem(BACKUP_KEY));
  const saved = parseBoard(storage.getItem(STORAGE_KEY)) ?? backup;
  if (!saved) return null;

  const lastValid = new Map<unknown, Card>(
    (backup?.cards ?? []).filter(isValidCard).map((card) => [card.id, card]),
  );
  const cards = saved.cards
    .map((card) => repairCard(card, lastValid))
    .filter((card) => card !== null);

  return { ...saved, cards };
}

type ProviderAction = BoardAction | { type: "LOAD_BOARD"; board: BoardState };

function providerReducer(state: BoardState, action: ProviderAction): BoardState {
  return action.type === "LOAD_BOARD"
    ? action.board
    : boardReducer(state, action);
}

interface BoardContextValue {
  state: BoardState;
  dispatch: Dispatch<BoardAction>;
}

const BoardContext = createContext<BoardContextValue | null>(null);

export function BoardProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(providerReducer, initialBoardState);

  // In an effect, not during render: the server cannot read localStorage, and
  // rendering something else than it did is a hydration error.
  useEffect(() => {
    try {
      const board = readBoard(window.localStorage);
      if (board) dispatch({ type: "LOAD_BOARD", board });
    } catch {
      // Storage is blocked: the board keeps working in memory.
    }
  }, []);

  return (
    <BoardContext.Provider value={{ state, dispatch }}>
      {children}
    </BoardContext.Provider>
  );
}

export function useBoard() {
  const context = useContext(BoardContext);
  if (!context) {
    throw new Error("useBoard must be used within a BoardProvider");
  }
  return context;
}
