"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { SelectOption } from "./Select";

interface Props<T extends string> {
  /** Nome accessibile: l'etichetta visibile sta nel campo che contiene il menu. */
  ariaLabel: string;
  values: T[];
  options: SelectOption<T>[];
  onChange: (values: T[]) => void;
  /** Prima riga e testo del pulsante quando non c'è niente di scelto, cioè nessun limite. */
  allLabel: string;
  /** Testo del pulsante con più scelte, per esempio n => `${n} tipi di bosco`. */
  summary: (n: number) => string;
}

/**
 * Elenco a tendina con più scelte: come Select, ma un clic sceglie o toglie una voce, che si colora, e il menu resta
 * aperto. La prima riga toglie tutte le scelte.
 */
export default function MultiSelect<T extends string>({ ariaLabel, values, options, onChange, allLabel, summary }: Props<T>) {
  const [open, setOpen] = useState(false);
  // riga 0 = "tutti", poi le opzioni
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const id = useId();
  const chosen = options.filter((o) => values.includes(o.value));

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

  const toggle = (row: number) => {
    if (row === 0) return onChange([]);
    const v = options[row - 1].value;
    // l'ordine resta quello delle opzioni
    onChange(options.map((o) => o.value).filter((x) => (x === v ? !values.includes(v) : values.includes(x))));
  };

  const onKey = (e: KeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        setActive(0);
        setOpen(true);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(options.length, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggle(active);
    } else if (e.key === "Escape") {
      // chiude solo il menu, non il pannello che lo contiene
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  // tutte spuntate = nessun limite
  const all = chosen.length === 0 || chosen.length === options.length;
  const main = all ? allLabel : chosen.length === 1 ? chosen[0].label : summary(chosen.length);
  const hint = all ? undefined : chosen.length > 1 ? chosen.map((o) => o.label).join(", ") : chosen[0]?.hint;

  return (
    <div className={`select multi${open ? " is-open" : ""}`} ref={rootRef}>
      <button
        type="button"
        className="select-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${ariaLabel}: ${main}`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => {
          setActive(0);
          setOpen((o) => !o);
        }}
        onKeyDown={onKey}
      >
        {!all && <span className="multi-swatches">{chosen.slice(0, 4).map((o) => <span key={o.value}>{o.swatch}</span>)}</span>}
        <span className="select-text">
          <span className="select-main">{main}</span>
          {hint && <span className="select-hint">{hint}</span>}
        </span>
        <span className="select-caret" aria-hidden>
          <svg width="12" height="12" viewBox="0 0 12 12">
            <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
      {open && (
        <ul className="select-list" role="listbox" aria-multiselectable="true" aria-label={ariaLabel} ref={listRef}>
          {[{ value: "", label: allLabel } as SelectOption<string>, ...options].map((o, row) => {
            const on = row === 0 ? values.length === 0 : values.includes(o.value as T);
            return (
              <li
                key={row}
                role="option"
                id={`${id}-${row}`}
                data-index={row}
                aria-selected={on}
                className={`select-opt${row === active ? " is-active" : ""}${on ? " is-selected" : ""}${row === 0 ? " is-all" : ""}`}
                onMouseEnter={() => setActive(row)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => toggle(row)}
              >
                {o.swatch}
                <span className="select-text">
                  <span className="select-main">{o.label}</span>
                  {o.hint && <span className="select-hint">{o.hint}</span>}
                </span>
                {o.trail}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
