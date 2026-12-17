import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import {
  KeyboardCode,
  KeyboardSensor,
  PointerSensor,
  type KeyboardSensorOptions,
  type PointerSensorOptions,
} from "@dnd-kit/core";
import { isInteractiveTarget } from "@/board/interactive-target";

// A pointer press inside an input/button must not start a drag (text
// selection while editing a card, future delete button).
export class BoardPointerSensor extends PointerSensor {
  static activators = [
    {
      eventName: "onPointerDown" as const,
      handler: (
        { nativeEvent: event }: ReactPointerEvent,
        { onActivation }: PointerSensorOptions,
      ) => {
        if (!event.isPrimary || event.button !== 0) return false;
        if (isInteractiveTarget(event.target)) return false;
        onActivation?.({ event });
        return true;
      },
    },
  ];
}

// Space starts a keyboard drag from the card itself (the wrapper is not
// focusable); Enter stays free for inline editing, and Space typed in the
// title input never starts a drag.
export class BoardKeyboardSensor extends KeyboardSensor {
  static activators = [
    {
      eventName: "onKeyDown" as const,
      handler: (
        event: ReactKeyboardEvent,
        { keyboardCodes, onActivation }: KeyboardSensorOptions,
        { active }: { active: { node: { current: HTMLElement | null } } },
      ) => {
        const start = keyboardCodes?.start ?? [KeyboardCode.Space];
        if (!start.includes(event.nativeEvent.code as KeyboardCode)) return false;
        const node = active.node.current;
        const target = event.target as Node;
        if (!node || !node.contains(target) || isInteractiveTarget(target)) {
          return false;
        }
        event.preventDefault();
        onActivation?.({ event: event.nativeEvent });
        return true;
      },
    },
  ];
}

export const keyboardCodes = {
  start: [KeyboardCode.Space],
  cancel: [KeyboardCode.Esc],
  // Tab drops the card where it is (dnd-kit's default), so focus never
  // leaves a card that is still being dragged. Enter stays free for editing.
  end: [KeyboardCode.Space, KeyboardCode.Tab],
};
