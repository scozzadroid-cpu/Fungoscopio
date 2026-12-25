"use client";

import { Fragment, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useMenuRoom } from "./useMenuRoom";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
  swatch?: ReactNode;
  /** Intestazione mostrata quando cambia rispetto all'opzione precedente. */
  group?: string;
  indent?: boolean;
  /** Elemento dopo il testo (es. icona di tossicità). */
  trail?: ReactNode;
}

interface Props<T extends string> {
  label?: string;
  /** Nome accessibile quando l'etichetta visibile manca. */
  ariaLabel?: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
}

/** Elenco a tendina accessibile: frecce, Invio, Esc, clic fuori per chiudere. */
export default function Select<T extends string>({ label, ariaLabel, value, options, onChange }: Props<T>) {
  const [open, setOpen] = useState(false);
  const selectedIndex = Math.max(0, options.findIndex((o) => o.value === value));
  const [active, setActive] = useState(selectedIndex);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const id = useId();
  const current = options[selectedIndex];
  // lettere battute di fila: si cerca la voce che comincia così, come nelle tendine del browser
  const typed = useRef({ text: "", at: 0 });
  useMenuRoom(rootRef, open);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  useEffect(() => {
    if (open) listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const choose = (i: number) => {
    onChange(options[i].value);
    setOpen(false);
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // la lettera serve a cercare la voce: non deve valere anche come scorciatoia della mappa (H, /)
      e.preventDefault();
      e.stopPropagation();
      const now = Date.now();
      typed.current = { text: (now - typed.current.at > 700 ? "" : typed.current.text) + e.key.toLowerCase(), at: now };
      const text = typed.current.text;
      // la stessa lettera ripetuta passa alla voce dopo
      const same = [...text].every((c) => c === text[0]);
      const from = open ? active : selectedIndex;
      const order = options.map((_, k) => (from + (same ? 1 : 0) + k) % options.length);
      const hit = order.find((k) => options[k].label.toLowerCase().startsWith(same ? text[0] : text));
      if (hit !== undefined) {
        setActive(hit);
        setOpen(true);
      }
      return;
    }
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        setActive(selectedIndex);
        setOpen(true);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(options.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      setActive(e.key === "Home" ? 0 : options.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(active);
    } else if (e.key === "Escape") {
      // chiude solo il menu, non la scheda che lo contiene
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div className={`select${open ? " is-open" : ""}`} ref={rootRef}>
      {label && (
        <div className="select-label" id={`${id}-label`}>
          {label}
        </div>
      )}
      <button
        type="button"
        className="select-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-labelledby={label ? `${id}-label ${id}-btn` : undefined}
        aria-label={!label && ariaLabel ? `${ariaLabel}: ${current?.label}` : undefined}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        id={`${id}-btn`}
        onClick={() => {
          setActive(selectedIndex);
          setOpen((o) => !o);
        }}
        onKeyDown={onKey}
      >
        {current?.swatch}
        <span className="select-text">
          <span className="select-main">{current?.label}</span>
          {current?.hint && <span className="select-hint">{current.hint}</span>}
        </span>
        {current?.trail}
        <span className="select-caret" aria-hidden>
          <svg width="12" height="12" viewBox="0 0 12 12">
            <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
      {open && (
        <ul
          className="select-list"
          id={`${id}-list`}
          role="listbox"
          ref={listRef}
          aria-labelledby={label ? `${id}-label` : undefined}
          aria-label={label ? undefined : ariaLabel}
        >
          {options.map((o, i) => (
            <Fragment key={o.value}>
              {o.group && options[i - 1]?.group !== o.group && (
                <li className="select-group" role="presentation">
                  {o.group}
                </li>
              )}
              <li
                role="option"
                id={`${id}-${i}`}
                data-index={i}
                aria-selected={o.value === value}
                className={`select-opt${i === active ? " is-active" : ""}${o.value === value ? " is-selected" : ""}${o.indent ? " is-indent" : ""}`}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(i)}
              >
                {o.swatch}
                <span className="select-text">
                  <span className="select-main">{o.label}</span>
                  {o.hint && <span className="select-hint">{o.hint}</span>}
                </span>
                {o.trail}
                {o.value === value && (
                  <svg className="select-check" width="14" height="14" viewBox="0 0 14 14" aria-hidden>
                    <path d="M3 7.5 5.8 10 11 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </li>
            </Fragment>
          ))}
        </ul>
      )}
    </div>
  );
}
