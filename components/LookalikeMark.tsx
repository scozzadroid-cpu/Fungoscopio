"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { LOOKALIKE_PAIRS, deadlyLookalikes, pairPhotosOf, type LookalikePair, type Mushroom } from "@/lib/lookalikes";
import type { Species } from "@/lib/species";
import { toxMark } from "@/lib/edibility";
import { EdibilityIcon, TwinsIcon } from "./Edibility";
import { useLayer } from "./useLayer";

/** Apre i Falsi amici su una coppia. Lo fornisce App, così il simbolo funziona in ogni pannello. */
export const OpenPairContext = createContext<((pair: LookalikePair) => void) | null>(null);

const deadlyPair = (sp: Species) => LOOKALIKE_PAIRS.find((p) => p.edible.slug === sp.id && p.lookalike.edibility === "mortale") ?? null;

const GAP = 8;
const CLOSE_DELAY_MS = 180;

/**
 * Simbolo giallo accanto a un fungo che si raccoglie e ha un sosia mortale (l'ovolo buono e la tignosa
 * verdognola, la semilanceata e la Pholiotina). Al passaggio del mouse, o al tocco su telefono, apre un riquadro con le due foto a
 * confronto: le foto si scaricano solo quando il riquadro si apre. `interactive={false}` lascia solo il
 * simbolo, per i posti dove sta dentro un altro pulsante piccolo (le schede delle specie).
 */
export default function LookalikeMark({ species, size = 14, interactive = true }: { species: Species; size?: number; interactive?: boolean }) {
  // "hover": aperto dal mouse, si chiude uscendo; "pin": aperto con un clic o un tocco, resta finché non si tocca fuori
  const [open, setOpen] = useState<false | "hover" | "pin">(false);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const openPair = useContext(OpenPairContext);
  const deadly = deadlyLookalikes(species);
  const pair = deadlyPair(species);

  const keep = () => clearTimeout(timer.current);
  const leave = () => {
    keep();
    timer.current = setTimeout(() => setOpen((o) => (o === "hover" ? false : o)), CLOSE_DELAY_MS);
  };
  useEffect(() => keep, []);

  // posizione: sotto il simbolo se c'è spazio, altrimenti sopra; sempre dentro lo schermo
  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    const a = anchorRef.current?.getBoundingClientRect();
    const p = popRef.current;
    if (!a || !p) return;
    const w = p.offsetWidth;
    const h = p.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const left = Math.min(Math.max(GAP, a.left + a.width / 2 - w / 2), vw - w - GAP);
    const below = a.bottom + GAP;
    const above = a.top - GAP - h;
    const top = below + h <= vh - GAP ? below : above >= GAP ? above : Math.max(GAP, vh - h - GAP);
    setPos({ left, top });
  }, [open]);

  // aperto col mouse non prende il fuoco; con un clic o da tastiera sì
  useLayer(popRef, () => setOpen(false), { open: !!open, level: 2, focus: open === "pin" });

  // si chiude toccando fuori o se sotto scorre qualcosa (il riquadro resterebbe sospeso nel vuoto)
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      const t = e.target as Node;
      if (!anchorRef.current?.contains(t) && !popRef.current?.contains(t)) setOpen(false);
    };
    const onResize = () => setOpen(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("scroll", outside, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("scroll", outside, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  if (!deadly.length) return null;
  const title = `Ha un sosia mortale: ${deadly.join(", ")}`;
  if (!interactive || !pair)
    return (
      <span className="select-tox tox-twin" title={title}>
        <TwinsIcon size={size} />
        <span className="sr-only">ha un sosia mortale</span>
      </span>
    );

  // dentro le etichette del menu e nei pulsanti: il clic non deve spuntare la specie né aprire la scheda
  const toggle = (e: MouseEvent | KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    keep();
    setOpen((o) => (o === "pin" ? false : "pin"));
  };

  return (
    <>
      <span
        ref={anchorRef}
        role="button"
        tabIndex={0}
        aria-expanded={!!open}
        aria-label={`${title}. Mostra il confronto`}
        title={open ? undefined : title}
        className={`select-tox tox-twin twin-btn${open ? " is-open" : ""}`}
        onPointerEnter={(e) => {
          if (e.pointerType !== "mouse") return;
          keep();
          setOpen((o) => o || "hover");
        }}
        onPointerLeave={(e) => e.pointerType === "mouse" && leave()}
        onClick={toggle}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && toggle(e)}
      >
        <TwinsIcon size={size} />
      </span>
      {open &&
        createPortal(
          <div
            ref={popRef}
            className="twin-pop glass"
            role="dialog"
            aria-modal={open === "pin" || undefined}
            tabIndex={-1}
            aria-label={`${pair.edible.name} o ${pair.lookalike.name}`}
            style={pos ?? { left: 0, top: 0, opacity: 0 }}
            onPointerEnter={(e) => e.pointerType === "mouse" && keep()}
            onPointerLeave={(e) => e.pointerType === "mouse" && leave()}
            // nell'albero di React il riquadro sta dentro il pulsante della specie: i clic non devono risalire
            onClick={(e) => e.stopPropagation()}
          >
            <div className="twin-pop-head">
              <TwinsIcon size={14} />
              Sosia mortale
            </div>
            <div className="twin-pop-grid">
              <Shot m={pair.edible} />
              <Shot m={pair.lookalike} />
            </div>
            <p className="twin-pop-quick">{pair.quick}</p>
            {openPair && (
              <button
                className="link-btn"
                onClick={() => {
                  setOpen(false);
                  openPair(pair);
                }}
              >
                Confronto completo nei Falsi amici →
              </button>
            )}
            <Credits pair={pair} />
          </div>,
          document.body,
        )}
    </>
  );
}

const photoOf = (m: Mushroom) => {
  const all = pairPhotosOf(m);
  return all.find((p) => p.view === "insieme") ?? all[0] ?? null;
};

function Shot({ m }: { m: Mushroom }) {
  const ph = photoOf(m);
  const mark = m.edibility === "commestibile" ? "ok" : (toxMark(m.edibility, m.syndrome) ?? "other");
  return (
    <figure className={`twin-shot is-${mark}`}>
      {/* montata solo a riquadro aperto: la foto si scarica adesso, non prima */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {ph ? <img src={ph.src} alt={ph.alt} width={ph.width} height={ph.height} decoding="async" /> : <span className="twin-shot-empty">{m.name}</span>}
      <figcaption>
        <b>
          <EdibilityIcon edibility={m.edibility} syndrome={m.syndrome} size={12} /> {m.name}
        </b>
        <i>{m.scientific}</i>
      </figcaption>
    </figure>
  );
}

function Credits({ pair }: { pair: LookalikePair }) {
  const photos = [photoOf(pair.edible), photoOf(pair.lookalike)].filter((p) => p !== null);
  if (!photos.length) return null;
  return (
    <p className="twin-pop-credit">
      Foto:{" "}
      {photos.map((p, i) => (
        <span key={p.src}>
          {i > 0 && ", "}
          <a href={p.source} target="_blank" rel="noreferrer">
            {p.author}
          </a>{" "}
          ({p.license})
        </span>
      ))}
      , Wikimedia Commons
    </p>
  );
}
