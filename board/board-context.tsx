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

function indexValidCards(cards: unknown[]): Map<unknown, Card> {
  return new Map(cards.filter(isValidCard).map((card) => [card.id, card]));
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

interface StoredBoard {
  board: BoardState;
  // False when the board had to be repaired or comes from the backup.
  intact: boolean;
}

/** Returns null when there is nothing to restore. May throw if storage is blocked. */
function readBoard(storage: Storage): StoredBoard | null {
  const backup = parseBoard(storage.getItem(BACKUP_KEY));
  const main = parseBoard(storage.getItem(STORAGE_KEY));
  const saved = main ?? backup;
  if (!saved) return null;

  const lastValid = indexValidCards(backup?.cards ?? []);
  const cards = saved.cards
    .map((card) => repairCard(card, lastValid))
    .filter((card) => card !== null);

  return {
    board: { ...saved, cards },
    intact: main !== null && main.cards.every(isValidCard),
  };
}

/** Throws if the board cannot be saved. */
function writeBoard(storage: Storage, board: BoardState) {
  storage.setItem(STORAGE_KEY, JSON.stringify(board));

  try {
    const backup = parseBoard(storage.getItem(BACKUP_KEY));
    const lastValid = indexValidCards(backup?.cards ?? []);
    // A broken card must not overwrite its last valid version.
    const cards = board.cards
      .map((card) => {
        const { id } = card;
        return isValidCard(card) ? card : lastValid.get(id);
      })
      .filter((card) => card !== undefined);
    storage.setItem(BACKUP_KEY, JSON.stringify({ ...board, cards }));
  } catch {
    // The board itself is saved: failing to refresh the backup is not critical.
  }
}

interface ProviderState {
  board: BoardState;
  // The last board that does not need saving: initial, loaded or already saved.
  settledBoard: BoardState;
  // Whether the settled board is exactly what is in storage.
  stored: boolean;
  saveFailed: boolean;
}

type ProviderAction =
  | BoardAction
  | { type: "BOARD_LOADED"; board: BoardState; intact: boolean }
  | { type: "BOARD_SAVED"; board: BoardState }
  | { type: "STORAGE_FAILED" }
  | { type: "STORAGE_LOST" };

const initialProviderState: ProviderState = {
  board: initialBoardState,
  settledBoard: initialBoardState,
  stored: false,
  saveFailed: false,
};

function providerReducer(
  state: ProviderState,
  action: ProviderAction,
): ProviderState {
  switch (action.type) {
    case "BOARD_LOADED":
      // Changes not saved yet win over what another tab has just saved.
      if (state.board !== state.settledBoard) return state;
      return {
        board: action.board,
        settledBoard: action.board,
        stored: action.intact,
        saveFailed: false,
      };
    case "BOARD_SAVED":
      return {
        ...state,
        settledBoard: action.board,
        stored: true,
        saveFailed: false,
      };
    case "STORAGE_FAILED":
      return { ...state, saveFailed: true };
    case "STORAGE_LOST":
      return { ...state, stored: false };
    default:
      return { ...state, board: boardReducer(state.board, action) };
  }
}

function SaveStatus({ saved, failed }: { saved: boolean; failed: boolean }) {
  if (failed) {
    return (
      <p
        role="alert"
        className="pointer-events-none fixed bottom-4 left-16 right-4 z-10 max-w-md border border-signal bg-panel-raised px-3 py-2 text-sm text-paper"
      >
        Sauvegarde impossible sur ce navigateur : tes changements seront perdus
        si tu fermes ou recharges cette page.
      </p>
    );
  }
  if (!saved) return null;
  return (
    <p className="pointer-events-none fixed bottom-4 left-16 z-10 flex items-center gap-2 rounded-full border border-line bg-panel-raised px-3 py-1 text-xs text-paper-dim">
      <span className="h-1.5 w-1.5 rounded-full bg-complete" />
      Sauvegardé
    </p>
  );
}

interface BoardContextValue {
  state: BoardState;
  dispatch: Dispatch<BoardAction>;
}

const BoardContext = createContext<BoardContextValue | null>(null);

export function BoardProvider({ children }: { children: ReactNode }) {
  const [{ board: state, settledBoard, stored, saveFailed }, dispatch] =
    useReducer(providerReducer, initialProviderState);

  // In an effect, not during render: the server cannot read localStorage, and
  // rendering something else than it did is a hydration error.
  useEffect(() => {
    try {
      const loaded = readBoard(window.localStorage);
      if (loaded) dispatch({ type: "BOARD_LOADED", ...loaded });
    } catch {
      // Storage is blocked: the board keeps working in memory.
      dispatch({ type: "STORAGE_FAILED" });
    }
  }, []);

  useEffect(() => {
    if (state === settledBoard) return;
    try {
      writeBoard(window.localStorage, state);
      dispatch({ type: "BOARD_SAVED", board: state });
    } catch {
      // Storage is blocked or full: the board keeps working in memory, and the
      // next change tries again.
      dispatch({ type: "STORAGE_FAILED" });
    }
  }, [state, settledBoard]);

  // Only fires for changes made by other tabs.
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      // The key is null when the whole storage is cleared.
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      try {
        // Not event.newValue: it may already be outdated, and tabs changing at
        // the same time would end up showing different boards.
        const storage = window.localStorage;
        const readable = parseBoard(storage.getItem(STORAGE_KEY)) !== null;
        const loaded = readable ? readBoard(storage) : null;
        // Erased or unreadable: keep the cards on screen.
        dispatch(
          loaded
            ? { type: "BOARD_LOADED", ...loaded }
            : { type: "STORAGE_LOST" },
        );
      } catch {
        dispatch({ type: "STORAGE_FAILED" });
      }
    }

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  return (
    <BoardContext.Provider value={{ state, dispatch }}>
      {children}
      <SaveStatus
        saved={stored && state === settledBoard}
        failed={saveFailed}
      />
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
