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

// Feature 4 — suppression + undo

const all = (state: BoardState) => state.cards.map((c) => c.id);
const card = (id: string) => s.cards.find((c) => c.id === id)!;
const del = (state: BoardState, id: string) =>
  boardReducer(state, { type: "DELETE_CARD", id });
const restore = (state: BoardState, id: string, order: string[]) =>
  boardReducer(state, { type: "RESTORE_CARD", card: card(id), order });

test("deletes a card", () => {
  assert.deepEqual(all(del(s, "b")), ["a", "c", "d"]);
});

test("deleting an unknown card changes nothing", () => {
  assert.deepEqual(all(del(s, "nope")), ["a", "b", "c", "d"]);
});

test("restores a card at its original place", () => {
  assert.deepEqual(all(restore(del(s, "b"), "b", all(s))), ["a", "b", "c", "d"]);
});

test("restores in the original order whatever the undo order", () => {
  const orderA = all(s);
  const afterA = del(s, "a");
  const orderB = all(afterA);
  const afterB = del(afterA, "b");
  assert.deepEqual(all(restore(restore(afterB, "a", orderA), "b", orderB)), all(s));
  assert.deepEqual(all(restore(restore(afterB, "b", orderB), "a", orderA)), all(s));
});

test("restores after its left neighbour when every card after it is gone", () => {
  const empty = { cards: [card("a")] };
  assert.deepEqual(all(restore(empty, "b", ["a", "b", "c"])), ["a", "b"]);
});

test("restores at the end when none of its neighbours is left", () => {
  assert.deepEqual(all(restore({ cards: [] }, "b", ["a", "b", "c"])), ["b"]);
});

test("restoring a card that is already there adds no duplicate", () => {
  assert.equal(restore(s, "b", all(s)), s);
});
