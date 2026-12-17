import { test } from "node:test";
import assert from "node:assert/strict";
import { boardReducer, initialBoardState } from "./reducer.ts";
import type { BoardState } from "./types.ts";

const add = (state: BoardState, title: string) =>
  boardReducer(state, { type: "ADD_CARD", title });

test("adds the card at the end of To Do with the next serial", () => {
  const r = add(initialBoardState, "Préparer la démo");
  assert.deepEqual(r.cards.at(-1), {
    id: "card-2",
    title: "Préparer la démo",
    columnId: "todo",
  });
  assert.equal(r.cards.length, 2);
});

test("keeps numbering continuous across several additions", () => {
  const r = add(add(add(initialBoardState, "A"), "B"), "C");
  assert.deepEqual(
    r.cards.map((c) => c.id),
    ["card-1", "card-2", "card-3", "card-4"],
  );
});

test("numbers from the highest serial, wherever that card is", () => {
  const s: BoardState = {
    cards: [
      { id: "card-7", title: "Moved away", columnId: "done" },
      { id: "card-2", title: "Old", columnId: "todo" },
    ],
  };
  assert.equal(add(s, "New").cards.at(-1)?.id, "card-8");
});

test("starts at card-1 on an empty board", () => {
  assert.equal(add({ cards: [] }, "First").cards[0].id, "card-1");
});

test("allows two cards with the same title", () => {
  const r = add(add(initialBoardState, "Same"), "Same");
  assert.deepEqual(
    r.cards.filter((c) => c.title === "Same").map((c) => c.id),
    ["card-2", "card-3"],
  );
});

test("does not mutate the input state", () => {
  const before = structuredClone(initialBoardState);
  add(initialBoardState, "X");
  assert.deepEqual(initialBoardState, before);
});
