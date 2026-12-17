import test from "node:test";
import assert from "node:assert/strict";
import {
  LABELS,
  TEAMS,
  getLabel,
  toISODate,
  daysUntil,
  getDueStatus,
  dueHint,
  formatDueDate,
  isValidDueDate,
} from "./card-details.ts";

test("LABELS et getLabel", () => {
  assert.equal(LABELS.length, 8);
  const l = getLabel("a-traiter")!;
  assert.equal(l.name, "À traiter");
  assert.equal(l.priority, "high");
  assert.equal(getLabel("discovery")!.priority, "low");
  assert.equal(getLabel("bug")!.priority, "critical");
});

test("TEAMS", () => {
  assert.deepEqual(
    [...TEAMS],
    ["EC", "EF", "ROC", "SMB", "RCU", "CDP", "Arlequi", "Dynamics"],
  );
});

test("toISODate utilise la date locale", () => {
  assert.equal(toISODate(new Date(2026, 0, 5)), "2026-01-05");
});

test("daysUntil", () => {
  assert.equal(daysUntil("2026-12-17", "2026-12-17"), 0);
  assert.equal(daysUntil("2026-12-19", "2026-12-17"), 2);
  assert.equal(daysUntil("2026-12-16", "2026-12-17"), -1);
  assert.equal(daysUntil("2027-01-02", "2026-12-31"), 2);
});

test("getDueStatus", () => {
  const t = "2026-12-17";
  assert.equal(getDueStatus("2026-12-20", t, false), "normal");
  assert.equal(getDueStatus("2026-12-19", t, false), "soon");
  assert.equal(getDueStatus("2026-12-17", t, false), "soon");
  assert.equal(getDueStatus("2026-12-16", t, false), "overdue");
  assert.equal(getDueStatus("2026-12-16", t, true), "normal");
});

test("dueHint", () => {
  const t = "2026-12-17";
  assert.equal(dueHint("2026-12-17", t), "aujourd'hui");
  assert.equal(dueHint("2026-12-18", t), "demain");
  assert.equal(dueHint("2026-12-19", t), "dans 2 j");
  assert.equal(dueHint("2026-12-16", t), "en retard");
  assert.equal(dueHint("2026-12-20", t), null);
});

test("formatDueDate", () => {
  assert.equal(formatDueDate("2026-12-12"), "12 déc.");
  assert.equal(formatDueDate("2026-12-01"), "1 déc.");
});

test("getLabel retourne undefined pour un id inconnu", () => {
  assert.equal(getLabel("nope"), undefined);
});

test("isValidDueDate", () => {
  assert.equal(isValidDueDate("2026-12-12"), true);
  assert.equal(isValidDueDate(""), false);
  assert.equal(isValidDueDate("2026-13-40"), false);
  assert.equal(isValidDueDate("0002-01-01"), false);
  assert.equal(isValidDueDate("2026-02-30"), false);
  assert.equal(isValidDueDate("12/12/2026"), false);
});
