"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  GEOCODING_ATTRIBUTION,
  PHOTON_ATTRIBUTION,
  SHORT_MAPS_LINK,
  parseCoordinates,
  parseMapsLink,
  resolveMapsLink,
  searchPlaces,
  type Place,
} from "@/lib/places";
import { useI18n } from "@/lib/i18n";
import { hasLayers } from "./useLayer";
import { useIsNarrow } from "./useIsMobile";

interface Props {
  bbox: [number, number, number, number];
  /** Nome della regione coperta: i suoi luoghi vanno in cima. */
  region: string;
  place: Place | null;
  onPick: (place: Place) => void;
  onClear: () => void;
}

export function SearchIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
      <circle cx="6.9" cy="6.9" r="4.6" />
      <path d="m10.4 10.4 4 4" />
    </svg>
  );
}

/**
 * Casella di ricerca dei luoghi (Photon/OpenStreetMap) con suggerimenti mentre si scrive.
 * Su telefono è un pulsante rotondo che si apre a tutta larghezza quando riceve il fuoco.
 */
export default function PlaceSearch({ bbox, region, place, onPick, onClear }: Props) {
  const { t } = useI18n();
  const narrow = useIsNarrow();
  const [query, setQuery] = useState(place?.name ?? "");
  const [results, setResults] = useState<Place[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "error" | "badlink">("idle");
  const [open, setOpen] = useState(false);
  const [activeIdx, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  const q = query.trim();
  // dopo una scelta la casella mostra il nome del luogo: non serve cercarlo di nuovo
  const searching = q.length >= 2 && q !== place?.name;
  // un link lungo di Google Maps dà il punto o almeno il nome del luogo da cercare
  const link = useMemo(() => (searching ? parseMapsLink(q, bbox) : null), [q, searching, bbox]);
  const shortLink = searching && SHORT_MAPS_LINK.test(q);
  // coordinate e link con coordinate non passano dal servizio di ricerca: il punto è già pronto da scegliere
  const point = useMemo(
    () => (link && typeof link === "object" ? link : searching ? parseCoordinates(q, bbox) : null),
    [link, q, searching, bbox],
  );
  const shown = point ? [point] : results;

  useEffect(() => {
    if (!searching || point) return;
    const ctrl = new AbortController();
    const done = (r: Place[]) => {
      setResults(r);
      setActive(0);
      setStatus("ok");
    };
    const t = window.setTimeout(async () => {
      setStatus("loading");
      try {
        let text = typeof link === "string" ? link : q;
        if (shortLink) {
          const r = await resolveMapsLink(q, bbox, ctrl.signal);
          if (r && typeof r === "object") return done([r]);
          if (!r) {
            setResults([]);
            return setStatus("badlink");
          }
          text = r;
        } else if (!link && /^https?:\/\//i.test(q)) {
          setResults([]);
          return setStatus("badlink");
        }
        done(await searchPlaces(text, bbox, region, ctrl.signal));
      } catch (e) {
        if ((e as Error).name !== "AbortError") setStatus("error");
      }
    }, 280);
    return () => {
      window.clearTimeout(t);
      ctrl.abort();
    };
  }, [q, searching, point, link, shortLink, bbox, region]);

  // "/" porta alla ricerca, come in molti siti di mappe
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || t.closest("input, textarea, [contenteditable]") || hasLayers()) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const listOpen = open && searching && (!!point || status !== "idle");
  const credit = results[0]?.fallback ? GEOCODING_ATTRIBUTION : PHOTON_ATTRIBUTION;
  const active = point ? 0 : activeIdx;

  const choose = (p: Place) => {
    setQuery(p.name);
    setOpen(false);
    onPick(p);
    // su telefono chiude la tastiera e la casella torna un pulsante
    inputRef.current?.blur();
  };

  const clear = () => {
    setQuery("");
    setResults([]);
    setStatus("idle");
    onClear();
    inputRef.current?.focus();
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" && shown.length) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(shown.length - 1, a + 1));
    } else if (e.key === "ArrowUp" && shown.length) {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter" && listOpen && shown[active]) {
      e.preventDefault();
      choose(shown[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (listOpen) setOpen(false);
      else inputRef.current?.blur();
    }
  };

  return (
    <div ref={rootRef} className={`place-search glass${place ? " has-place" : ""}${query ? " has-text" : ""}`}>
      <span className="place-search-icon">
        <SearchIcon />
      </span>
      <input
        ref={inputRef}
        className="place-search-input"
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        placeholder={t(narrow ? "Cerca un luogo" : "Cerca un paese o una valle")}
        aria-label={t("Cerca un luogo sulla mappa")}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={listOpen}
        aria-controls={`${id}-list`}
        aria-activedescendant={listOpen && shown[active] ? `${id}-opt-${active}` : undefined}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKey}
      />
      {query ? (
        // pointerdown senza perdere il fuoco: su telefono la casella resta aperta
        <button className="place-search-clear" onPointerDown={(e) => e.preventDefault()} onClick={clear} aria-label={t("Cancella la ricerca")}>
          ×
        </button>
      ) : (
        <kbd className="place-search-kbd" aria-hidden>
          /
        </kbd>
      )}
      {listOpen && (
        <div className="place-search-pop">
          {!point && status === "loading" && !results.length && (
            <p className="place-search-note">{shortLink ? t("Apro il link di Google Maps…") : t("Cerco…")}</p>
          )}
          {status === "badlink" && (
            <p className="place-search-note">{t("Da questo link non ricavo un luogo: prova a incollare le coordinate.")}</p>
          )}
          {!point && status === "error" && <p className="place-search-note">{t("Ricerca non disponibile: controlla la connessione.")}</p>}
          {!point && status === "ok" && !results.length && <p className="place-search-note">{t("Nessun luogo trovato.")}</p>}
          {shown.length > 0 && (point || status !== "error") && (
            <ul id={`${id}-list`} role="listbox" aria-label={t("Luoghi trovati")} className="place-search-list">
              {shown.map((r, i) => (
                <li
                  key={r.id}
                  id={`${id}-opt-${i}`}
                  role="option"
                  aria-selected={i === active}
                  className={`place-opt${i === active ? " is-active" : ""}${r.inRegion ? "" : " is-outside"}`}
                  onPointerDown={(e) => e.preventDefault()}
                  onPointerEnter={() => setActive(i)}
                  onClick={() => choose(r)}
                >
                  <span className="place-opt-name">{r.name}</span>
                  <span className="place-opt-meta">{[r.kind, ...r.context].filter(Boolean).join(" · ")}</span>
                </li>
              ))}
            </ul>
          )}
          {!point && status !== "badlink" && (
            <a className="place-search-credit" href={credit.url} target="_blank" rel="noreferrer">
              {credit.label}
            </a>
          )}
        </div>
      )}
    </div>
  );
}
