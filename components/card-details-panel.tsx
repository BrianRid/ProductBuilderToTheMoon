"use client";

import { useEffect, useRef } from "react";
import { LABELS, TEAMS, type Priority } from "@/board/card-details";
import { useBoard } from "@/board/board-context";
import type { Card } from "@/board/types";

export const PRIORITY_PILL: Record<Priority, string> = {
  critical: "border-red-400/40 bg-red-400/10 text-red-300",
  high: "border-orange-400/40 bg-orange-400/10 text-orange-300",
  normal: "border-sky-400/40 bg-sky-400/10 text-sky-300",
  low: "border-stone-400/40 bg-stone-400/10 text-stone-300",
};

export const PRIORITY_DOT: Record<Priority, string> = {
  critical: "bg-red-400",
  high: "bg-orange-400",
  normal: "bg-sky-400",
  low: "bg-stone-400",
};

const SELECTED = "ring-1 ring-paper font-semibold";
const BTN = "rounded-sm border px-1.5 py-px transition-colors";

interface CardDetailsPanelProps {
  card: Card;
  onClose: () => void;
}

export function CardDetailsPanel({ card, onClose }: CardDetailsPanelProps) {
  const { dispatch } = useBoard();
  const rootRef = useRef<HTMLDivElement>(null);
  const initial = useRef({
    label: card.label ?? null,
    team: card.team ?? null,
    dueDate: card.dueDate ?? null,
  });
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      dispatch({
        type: "SET_CARD_DETAILS",
        id: card.id,
        details: initial.current,
      });
      onCloseRef.current();
    };
    const onPointerDown = (e: PointerEvent) => {
      const cardRoot = rootRef.current?.closest("[data-card-root]");
      if (cardRoot && !cardRoot.contains(e.target as Node)) {
        onCloseRef.current();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [dispatch, card.id]);

  return (
    <div
      ref={rootRef}
      className="mt-2 space-y-2 border-t border-line pt-2 font-mono text-[11px] text-paper-dim"
    >
      <div className="flex flex-wrap items-center gap-1">
        <span className="w-14 shrink-0">Type</span>
        {LABELS.map((l) => {
          const active = card.label === l.id;
          return (
            <button
              key={l.id}
              type="button"
              aria-pressed={active}
              onClick={() =>
                dispatch({
                  type: "SET_CARD_DETAILS",
                  id: card.id,
                  details: { label: active ? null : l.id },
                })
              }
              className={`${BTN} inline-flex items-center gap-1 ${PRIORITY_PILL[l.priority]} ${active ? SELECTED : ""}`}
            >
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${PRIORITY_DOT[l.priority]}`}
              />
              {l.name}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <span className="w-14 shrink-0">Équipe</span>
        {TEAMS.map((t) => {
          const active = card.team === t;
          return (
            <button
              key={t}
              type="button"
              aria-pressed={active}
              onClick={() =>
                dispatch({
                  type: "SET_CARD_DETAILS",
                  id: card.id,
                  details: { team: active ? null : t },
                })
              }
              className={`${BTN} border-line text-paper-dim hover:border-paper-dim ${active ? `${SELECTED} text-paper` : ""}`}
            >
              {t}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={`due-${card.id}`} className="w-14 shrink-0">
          Échéance
        </label>
        <input
          id={`due-${card.id}`}
          type="date"
          value={card.dueDate ?? ""}
          onChange={(e) =>
            dispatch({
              type: "SET_CARD_DETAILS",
              id: card.id,
              details: { dueDate: e.target.value || null },
            })
          }
          className="rounded-sm border border-line bg-panel px-1.5 py-px text-paper [color-scheme:dark]"
        />
        <button
          type="button"
          onClick={() =>
            dispatch({
              type: "SET_CARD_DETAILS",
              id: card.id,
              details: { dueDate: null },
            })
          }
          className={`${BTN} border-line hover:border-paper-dim`}
        >
          Retirer
        </button>
      </div>
    </div>
  );
}
