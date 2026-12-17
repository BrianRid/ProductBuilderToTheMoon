import { test } from "node:test";
import assert from "node:assert/strict";
import { boardReducer } from "./reducer.ts";
import type { BoardState } from "./types.ts";

const base = (): BoardState => ({
  cards: [
    { id: "card-1", title: "A", columnId: "todo" },
    { id: "card-2", title: "B", columnId: "todo" },
  ],
});

test("pose label, team et dueDate sur la bonne carte uniquement", () => {
  const state = base();
  const next = boardReducer(state, {
    type: "SET_CARD_DETAILS",
    id: "card-1",
    details: { label: "bug", team: "ROC", dueDate: "2026-12-20" },
  });
  assert.equal(next.cards[0].label, "bug");
  assert.equal(next.cards[0].team, "ROC");
  assert.equal(next.cards[0].dueDate, "2026-12-20");
  assert.equal(next.cards[1], state.cards[1]);
});

test("un patch partiel laisse les autres champs inchangés", () => {
  const state: BoardState = { cards: [{ id: "card-1", title: "A", columnId: "todo", label: "fix" }] };
  const next = boardReducer(state, { type: "SET_CARD_DETAILS", id: "card-1", details: { team: "EC" } });
  assert.equal(next.cards[0].label, "fix");
  assert.equal(next.cards[0].team, "EC");
});

test("label null retire la clé", () => {
  const state: BoardState = { cards: [{ id: "card-1", title: "A", columnId: "todo", label: "fix" }] };
  const next = boardReducer(state, { type: "SET_CARD_DETAILS", id: "card-1", details: { label: null } });
  assert.ok(!("label" in next.cards[0]));
});

test("dueDate vide retire la clé", () => {
  const state: BoardState = { cards: [{ id: "card-1", title: "A", columnId: "todo", dueDate: "2026-12-20" }] };
  const next = boardReducer(state, { type: "SET_CARD_DETAILS", id: "card-1", details: { dueDate: "" } });
  assert.ok(!("dueDate" in next.cards[0]));
});

test("id inconnu retourne le même state", () => {
  const state = base();
  const next = boardReducer(state, { type: "SET_CARD_DETAILS", id: "nope", details: { label: "bug" } });
  assert.equal(next, state);
});
