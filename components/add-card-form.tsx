"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useBoard } from "@/board/board-context";

const MAX_TITLE_LENGTH = 120;
const EMPTY_TITLE_ERROR = "Un titre est nécessaire pour créer la carte.";

// One complete class string per state: never stack two competing colour
// utilities on the same element.
const FIELD_BASE =
  "w-full border bg-panel-raised px-3 py-2 text-sm text-paper placeholder:text-paper-dim focus:outline-none";
const FIELD_RESTING = `${FIELD_BASE} border-line focus:border-signal`;
const FIELD_ERROR = `${FIELD_BASE} border-abort focus:border-abort`;

export function AddCardForm() {
  const { dispatch } = useBoard();
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const returnFocusToButton = useRef(false);
  const inputId = useId();
  const errorId = useId();

  // Focus the field when the form opens, and hand focus back to the
  // opening button after Escape (both elements only exist after render).
  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    } else if (returnFocusToButton.current) {
      returnFocusToButton.current = false;
      openButtonRef.current?.focus();
    }
  }, [isOpen]);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setTitle(event.target.value);
    setError(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();

    if (!cleanTitle) {
      setError(EMPTY_TITLE_ERROR);
      inputRef.current?.focus();
      return;
    }

    dispatch({ type: "ADD_CARD", title: cleanTitle });
    setTitle("");
    setError(null);
    inputRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    returnFocusToButton.current = true;
    setIsOpen(false);
    setTitle("");
    setError(null);
  }

  if (!isOpen) {
    return (
      <button
        ref={openButtonRef}
        type="button"
        onClick={() => setIsOpen(true)}
        className="w-full px-3 py-2 text-left text-sm text-paper-dim transition-colors hover:bg-panel-raised hover:text-paper focus-visible:text-paper focus-visible:outline focus-visible:outline-1 focus-visible:outline-signal"
      >
        + Ajouter une carte
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
      noValidate
      className="flex flex-col gap-2"
    >
      <label htmlFor={inputId} className="sr-only">
        Titre de la nouvelle carte
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="text"
        value={title}
        onChange={handleChange}
        maxLength={MAX_TITLE_LENGTH}
        placeholder="Titre de la carte…"
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={error ? FIELD_ERROR : FIELD_RESTING}
      />
      {error && (
        <p id={errorId} role="alert" className="text-xs text-abort">
          {error}
        </p>
      )}
      <div className="flex items-center justify-between">
        <button
          type="submit"
          className="bg-signal px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-signal/90 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-signal"
        >
          Ajouter
        </button>
        <span className="font-mono text-[11px] text-paper-dim">
          <kbd>Échap</kbd> pour fermer
        </span>
      </div>
    </form>
  );
}
