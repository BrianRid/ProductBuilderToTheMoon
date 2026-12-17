export const INTERACTIVE_SELECTOR =
  "input, textarea, select, button, [contenteditable]";

interface ClosestLike {
  closest?: (selector: string) => unknown;
}

/** True when the event target is, or sits inside, an editable/interactive element. */
export function isInteractiveTarget(target: unknown): boolean {
  const el = target as ClosestLike | null;
  return typeof el?.closest === "function"
    ? el.closest(INTERACTIVE_SELECTOR) != null
    : false;
}
