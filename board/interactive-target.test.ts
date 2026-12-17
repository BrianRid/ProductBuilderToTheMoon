import { test } from "node:test";
import assert from "node:assert/strict";
import { INTERACTIVE_SELECTOR, isInteractiveTarget } from "./interactive-target.ts";

const fake = (matches: boolean) => ({
  closest: (selector: string) => {
    assert.equal(selector, INTERACTIVE_SELECTOR);
    return matches ? {} : null;
  },
});

test("target inside an interactive element", () => {
  assert.equal(isInteractiveTarget(fake(true)), true);
});

test("plain target", () => {
  assert.equal(isInteractiveTarget(fake(false)), false);
});

test("null or non-element target", () => {
  assert.equal(isInteractiveTarget(null), false);
  assert.equal(isInteractiveTarget({}), false);
});
