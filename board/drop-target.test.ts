import { test } from "node:test";
import assert from "node:assert/strict";
import { getDropTarget } from "./drop-target.ts";
import { boardReducer } from "./reducer.ts";
import type { BoardState, ColumnId } from "./types.ts";

const s: BoardState = {
  cards: [
    { id: "a", title: "A", columnId: "todo" },
    { id: "b", title: "B", columnId: "todo" },
    { id: "c", title: "C", columnId: "todo" },
    { id: "d", title: "D", columnId: "in-progress" },
    { id: "e", title: "E", columnId: "in-progress" },
  ],
};

const card = (id: string) => {
  const c = s.cards.find((x) => x.id === id)!;
  return { id, type: "card" as const, columnId: c.columnId };
};
const column = (columnId: ColumnId) => ({
  id: columnId,
  type: "column" as const,
  columnId,
});

const drop = (activeId: string, over: Parameters<typeof getDropTarget>[2]) => {
  const t = getDropTarget(s.cards, activeId, over);
  const r = boardReducer(s, {
    type: "MOVE_CARD",
    cardId: activeId,
    toColumnId: t.toColumnId,
    toIndex: t.toIndex,
  });
  return { t, r };
};
const ids = (state: BoardState, col: ColumnId) =>
  state.cards.filter((c) => c.columnId === col).map((c) => c.id);

test("drop on the active card itself keeps its index", () => {
  const { t, r } = drop("b", card("b"));
  assert.deepEqual(t, { toColumnId: "todo", toIndex: 1 });
  assert.equal(r, s);
});

test("moving down: A onto C gives B,C,A", () => {
  const { t, r } = drop("a", card("c"));
  assert.equal(t.toIndex, 2);
  assert.deepEqual(ids(r, "todo"), ["b", "c", "a"]);
});

test("moving up: C onto A gives C,A,B", () => {
  const { r } = drop("c", card("a"));
  assert.deepEqual(ids(r, "todo"), ["c", "a", "b"]);
});

test("hover a card of another column: index of that card", () => {
  const { t, r } = drop("a", card("e"));
  assert.deepEqual(t, { toColumnId: "in-progress", toIndex: 1 });
  assert.deepEqual(ids(r, "in-progress"), ["d", "a", "e"]);
});

test("over a column: end of the column, active excluded", () => {
  const { t, r } = drop("a", column("todo"));
  assert.equal(t.toIndex, 2);
  assert.deepEqual(ids(r, "todo"), ["b", "c", "a"]);
  assert.equal(drop("a", column("in-progress")).t.toIndex, 2);
});

test("over an empty column: index 0", () => {
  const { t, r } = drop("a", column("done"));
  assert.deepEqual(t, { toColumnId: "done", toIndex: 0 });
  assert.deepEqual(ids(r, "done"), ["a"]);
});

import { keyboardTargets } from "./drop-target.ts";

test("keyboardTargets keeps cards and only empty columns", () => {
  const mk = (id: string, type: string, columnId: string) => ({
    id,
    data: { current: { type, columnId } },
  });
  const all = [
    mk("todo", "column", "todo"),
    mk("done", "column", "done"),
    mk("a", "card", "todo"),
    mk("b", "card", "todo"),
  ];
  assert.deepEqual(
    keyboardTargets(all).map((c) => c.id),
    ["done", "a", "b"],
  );
});
