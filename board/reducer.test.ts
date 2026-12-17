import { test } from "node:test";
import assert from "node:assert/strict";
import { boardReducer } from "./reducer.ts";
import type { BoardState, ColumnId } from "./types.ts";

const s: BoardState = {
  cards: [
    { id: "a", title: "A", columnId: "todo" },
    { id: "b", title: "B", columnId: "todo" },
    { id: "c", title: "C", columnId: "todo" },
    { id: "d", title: "D", columnId: "in-progress" },
  ],
};

const move = (cardId: string, toColumnId: ColumnId, toIndex: number) =>
  boardReducer(s, { type: "MOVE_CARD", cardId, toColumnId, toIndex });

const ids = (state: BoardState, col: ColumnId) =>
  state.cards.filter((c) => c.columnId === col).map((c) => c.id);

test("moves a card to the end of another column", () => {
  const r = move("a", "in-progress", 99);
  assert.deepEqual(ids(r, "in-progress"), ["d", "a"]);
  assert.deepEqual(ids(r, "todo"), ["b", "c"]);
  assert.equal(r.cards.find((c) => c.id === "a")?.columnId, "in-progress");
});

test("inserts at the top of another column", () => {
  assert.deepEqual(ids(move("a", "in-progress", 0), "in-progress"), ["a", "d"]);
});

test("moves a card into an empty column", () => {
  const r = move("b", "done", 0);
  assert.deepEqual(ids(r, "done"), ["b"]);
  assert.deepEqual(ids(r, "todo"), ["a", "c"]);
});

test("reorders a card down within its column", () => {
  assert.deepEqual(ids(move("a", "todo", 2), "todo"), ["b", "c", "a"]);
});

test("reorders a card up within its column", () => {
  assert.deepEqual(ids(move("c", "todo", 0), "todo"), ["c", "a", "b"]);
});

test("clamps a negative index to 0", () => {
  assert.deepEqual(ids(move("d", "todo", -3), "todo"), ["d", "a", "b", "c"]);
});

test("returns the same state for an unknown card", () => {
  assert.equal(move("zzz", "done", 0), s);
});

test("returns the same state when nothing moves", () => {
  assert.equal(move("b", "todo", 1), s);
});

test("does not mutate the input state", () => {
  const copy = structuredClone(s);
  move("a", "done", 0);
  assert.deepEqual(s, copy);
});

test("keeps the order of untouched columns", () => {
  assert.deepEqual(ids(move("d", "done", 0), "todo"), ["a", "b", "c"]);
});
