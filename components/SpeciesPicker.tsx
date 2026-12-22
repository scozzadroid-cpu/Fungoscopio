"use client";

import { Fragment, useEffect, useId, useRef, useState } from "react";
import { thumbOf } from "@/lib/lookalikes";
import { GROUPS, SPECIES, type Species, type SpeciesGroup } from "@/lib/species";
import { EDIBLE_IDS, autoPick, inSeason, sameSelection, selectionName } from "@/lib/selection";
import { useI18n } from "@/lib/i18n";
import { ToxTrail, TwinsIcon } from "./Edibility";
import LookalikeMark from "./LookalikeMark";
import { useMenuRoom } from "./useMenuRoom";

/** I quattro porcini, senza gli altri boleti del gruppo. */
const PORCINI_IDS = ["boletus-edulis", "boletus-aereus", "boletus-reticulatus", "boletus-pinophilus"];

interface Props {
  label?: string;
  selected: string[];
  onChange: (ids: string[]) => void;
  /** Selezione automatica di oggi: specie di stagione. */
  seasonal: string[];
  /** Data per le note "fuori stagione", AAAA-MM-GG. */
  date: string;
  /** Apre la scheda della specie dalla miniatura. */
  onInfo?: (id: string) => void;
}

/**
 * Menu delle specie: un tocco sulla riga sceglie o toglie la specie, che si colora (la casella resta nascosta per
 * tastiera e lettori di schermo). L'indice sulla mappa è il migliore tra le specie scelte; ne resta sempre almeno una.
 */
export default function SpeciesPicker({ label, selected, onChange, seasonal, date, onInfo }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const id = useId();
  useMenuRoom(rootRef, open);
  const isSeasonal = sameSelection(selected, seasonal);
  const names = SPECIES.filter((s) => selected.includes(s.id)).map((s) => s.name);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element;
      // il riquadro dei sosia sta fuori dal menu (in fondo alla pagina) ma gli appartiene; la scheda aperta da una
      // miniatura gli sta sopra: chiusa la scheda, il menu resta aperto dove lo si era lasciato
      if (!rootRef.current?.contains(target) && !target.closest?.(".twin-pop, .sheet-backdrop")) setOpen(false);
    };
    // Esc chiude il menu anche se il fuoco è andato perso (il tasto «solo» sparisce appena usato)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector(".sheet-backdrop")) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = (sid: string) => {
    if (!selected.includes(sid)) onChange([...selected, sid]);
    else if (selected.length > 1) onChange(selected.filter((x) => x !== sid));
  };
  const toggleGroup = (g: SpeciesGroup) => {
    const all = g.species.every((sid) => selected.includes(sid));
    const rest = selected.filter((sid) => !g.species.includes(sid));
    if (!all) onChange([...selected, ...g.species.filter((sid) => !selected.includes(sid))]);
    else if (rest.length) onChange(rest);
  };

  return (
    <div
      className={`select species-picker${open ? " is-open" : ""}`}
      ref={rootRef}
      onKeyDown={(e) => {
        // con una scheda aperta Esc chiude solo quella (il fuoco è rimasto sulla miniatura)
        if (e.key === "Escape" && open && !document.querySelector(".sheet-backdrop")) {
          e.preventDefault();
          setOpen(false);
          rootRef.current?.querySelector<HTMLElement>(".select-btn")?.focus();
        }
      }}
    >
      {label && (
        <div className="select-label" id={`${id}-label`}>
          {label}
        </div>
      )}
      <button
        type="button"
        className="select-btn"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={t("Specie: {nome}", { nome: selectionName(selected, seasonal) })}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span className="species-dots" aria-hidden>
          {SPECIES.filter((s) => selected.includes(s.id))
            .slice(0, 4)
            .map((s) => (
              <i key={s.id} className="swatch-dot" style={{ background: s.color }} />
            ))}
        </span>
        <span className="select-text">
          <span className="select-main">{selectionName(selected, seasonal)}</span>
          <span className="select-hint">{selected.length === 1 ? SPECIES.find((s) => s.id === selected[0])!.scientific : names.length > 2 ? t("{n} specie", { n: names.length }) : names.join(", ")}</span>
        </span>
        <span className="select-caret" aria-hidden>
          <svg width="12" height="12" viewBox="0 0 12 12">
            <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
      {open && (
        <div className="select-list species-list" id={`${id}-list`} role="group" aria-label={t("Specie da cercare")}>
          <div className="species-list-head">
            <span>{t("Tocca le specie da cercare, o «solo» per tenerne una")}</span>
            <div className="chips species-presets">
              <button type="button" className={`chip${isSeasonal ? " is-on" : ""}`} aria-pressed={isSeasonal} onClick={() => onChange(seasonal)}>
                {t("Di stagione")}
              </button>
              <button
                type="button"
                className={`chip${sameSelection(selected, EDIBLE_IDS) ? " is-on" : ""}`}
                aria-pressed={sameSelection(selected, EDIBLE_IDS)}
                onClick={() => onChange(EDIBLE_IDS)}
              >
                {t("Tutte le commestibili")}
              </button>
              <button
                type="button"
                className={`chip${sameSelection(selected, PORCINI_IDS) ? " is-on" : ""}`}
                aria-pressed={sameSelection(selected, PORCINI_IDS)}
                onClick={() => onChange(PORCINI_IDS)}
              >
                {t("Porcini (4 specie)")}
              </button>
            </div>
          </div>
          {GROUPS.map((g) => {
            const members = SPECIES.filter((s) => s.group === g.id);
            const n = members.filter((s) => selected.includes(s.id)).length;
            return (
              <Fragment key={g.id}>
                {members.length > 1 ? (
                  <label className={`select-group species-group${n === members.length ? " is-selected" : n > 0 ? " is-partial" : ""}`}>
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={n === members.length}
                      ref={(el) => {
                        if (el) el.indeterminate = n > 0 && n < members.length;
                      }}
                      disabled={n === selected.length && n === members.length}
                      onChange={() => toggleGroup(g)}
                    />
                    {g.label}
                    <span className="species-count">
                      {n}/{members.length}
                    </span>
                    {!sameSelection(selected, g.species) && <Only label={g.label} onClick={() => onChange(g.species)} />}
                  </label>
                ) : (
                  <div className="select-group">{g.label}</div>
                )}
                {members.map((s) => {
                  const on = selected.includes(s.id);
                  const seasonOk = !date || inSeason(s, date);
                  return (
                    <label key={s.id} className={`select-opt species-opt${on ? " is-selected" : ""}${members.length > 1 ? " is-indent" : ""}`}>
                      <input type="checkbox" className="sr-only" checked={on} disabled={on && selected.length === 1} onChange={() => toggle(s.id)} />
                      {onInfo ? <SpeciesThumb s={s} onInfo={onInfo} /> : <i className="swatch-dot" style={{ background: s.color }} />}
                      <span className="select-text">
                        <span className="select-main">{s.name}</span>
                        <span className="select-hint">{s.scientific}</span>
                        <span className="species-flags">
                          {(!seasonOk || !autoPick(s)) && <span className={seasonOk ? "season-tag" : "season-off"}>{seasonOk ? t("di stagione") : t("fuori stagione")}</span>}
                          <ToxTrail edibility={s.edibility} syndrome={s.syndrome} size={14} />
                          <LookalikeMark species={s} />
                        </span>
                      </span>
                      {!(on && selected.length === 1) && <Only label={s.name} onClick={() => onChange([s.id])} />}
                    </label>
                  );
                })}
              </Fragment>
            );
          })}
          <p className="species-list-foot">
            {t("Non si spuntano da soli tossici, allucinogeni, spugnole, chiodini e, tranne giallarelle e pleuroto, i funghi con un sosia mortale")}{" "}
            <span className="tox-twin">
              <TwinsIcon size={13} />
            </span>
            {t(": sceglili apposta, dopo aver guardato i Falsi amici. Il pé bleu si spunta quando è di stagione, ma da crudo è tossico: va cotto bene. Sulla mappa vale la specie più probabile tra quelle spuntate.")}
          </p>
        </div>
      )}
    </div>
  );
}

/** Dentro l'etichetta della riga: il clic apre la scheda e non sceglie la specie. */
function openInfo(e: { preventDefault(): void; stopPropagation(): void }, id: string, onInfo: (id: string) => void) {
  e.preventDefault();
  e.stopPropagation();
  onInfo(id);
}

/** Miniatura della specie, cornice nel suo colore: apre la scheda. Si scarica solo quando il menu è aperto. */
function SpeciesThumb({ s, onInfo }: { s: Species; onInfo: (id: string) => void }) {
  const { t } = useI18n();
  const thumb = thumbOf(s.id);
  return (
    <button
      type="button"
      className="species-thumb"
      style={{ borderColor: s.color }}
      aria-label={t("Scheda: {nome}", { nome: s.name })}
      title={`${t("Scheda: {nome}", { nome: s.name })}${thumb ? ` · ${thumb.credit}` : ""}`}
      onClick={(e) => openInfo(e, s.id, onInfo)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {thumb ? <img src={thumb.src} alt="" width={44} height={44} loading="lazy" decoding="async" /> : <i style={{ background: s.color }} />}
    </button>
  );
}

/** Tiene spuntata solo questa specie o questo gruppo. Dentro l'etichetta: non deve cambiare la casella. */
function Only({ label, onClick }: { label: string; onClick: () => void }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      className="only-btn"
      aria-label={t("Solo {nome}", { nome: label })}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
    >
      {t("solo")}
    </button>
  );
}
