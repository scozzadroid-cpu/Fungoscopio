"use client";

import { useEffect, useState } from "react";
import { SYNDROMES } from "@/lib/edibility";
import { FOREST_INFO, type ForestClass } from "@/lib/forest";
import { GROUPS, SPECIES, type Species, type SpeciesGroupId, type Trapezoid } from "@/lib/species";
import { autoPick } from "@/lib/selection";
import { deadlyLookalikes, LOOKALIKE_PAIRS, lookalikePhoto, photosOf, thumbOf } from "@/lib/lookalikes";
import { ID_CARDS } from "@/lib/idcards";
import { EdibilityBadge, EdibilityIcon, ToxicityPanel, ToxTrail, TwinsIcon } from "./Edibility";
import IdCardView from "./IdCardView";
import LookalikeMark from "./LookalikeMark";
import TestIcon from "./TestIcon";
import { PhotoZoom, type Zoom } from "./LookalikesSheet";
import Select, { type SelectOption } from "./Select";

const MONTHS = ["G", "F", "M", "A", "M", "G", "L", "A", "S", "O", "N", "D"];

/** Tutte le specie per il menu della scheda, nell'ordine dei gruppi, con la miniatura e i contrassegni. */
const SPECIES_OPTIONS: SelectOption<string>[] = GROUPS.flatMap((g) =>
  SPECIES.filter((s) => s.group === g.id).map((s) => {
    const t = thumbOf(s.id);
    return {
      value: s.id,
      label: s.name,
      hint: s.scientific,
      group: g.label,
      indent: true,
      swatch: t ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="select-thumb" src={t.src} alt="" width={30} height={30} loading="lazy" decoding="async" style={{ borderColor: s.color }} />
      ) : (
        <i className="swatch-dot" style={{ background: s.color }} />
      ),
      trail: (
        <>
          <ToxTrail edibility={s.edibility} syndrome={s.syndrome} size={12} />
          <LookalikeMark species={s} size={12} interactive={false} />
        </>
      ),
    };
  }),
);

export function useEscape(onClose: () => void) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
}

/** Le foto della specie: il fungo intero e il carattere decisivo, con autore e licenza. Un clic ingrandisce la foto. */
function SpeciesPhotos({ species: sp, photoKey, onZoom }: { species: Species; photoKey?: string; onZoom: (z: Zoom) => void }) {
  const photos = photosOf(photoKey ?? sp.id);
  if (!photos.length) return null;
  return (
    <div className="species-photos">
      {photos.map((p) => (
        <figure key={p.src}>
          <button type="button" onClick={() => onZoom({ photo: p, mushroom: sp })} aria-label={`Ingrandisci: ${p.alt}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.src} alt={p.alt} width={p.width} height={p.height} decoding="async" />
          </button>
          <figcaption>
            <b>{p.label ?? (p.view === "insieme" ? "Intero" : "Il dettaglio")}</b>{" "}
            <a href={p.source} target="_blank" rel="noreferrer">
              {p.author}
            </a>{" "}
            · {p.license}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

export default function SpeciesSheet({
  species: sp,
  details,
  onSelect,
  onLookalikes,
  onPair,
  onClose,
}: {
  species: Species;
  /** Parametri del modello già aperti, se si sono aperti valori e grafici delle zone. */
  details: boolean;
  onSelect: (id: string) => void;
  onLookalikes: (group: SpeciesGroupId) => void;
  /** apre il confronto di una coppia dei falsi amici */
  onPair: (pairId: string) => void;
  onClose: () => void;
}) {
  const [zoom, setZoom] = useState<Zoom | null>(null);
  useEscape(zoom ? () => setZoom(null) : onClose);
  const hosts = Object.entries(sp.model.hosts)
    .filter(([, v]) => (v ?? 0) >= 0.5)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)) as [ForestClass, number][];
  // le coppie in cui compare, da una parte o dall'altra; l'altro fungo è quello da escludere
  // anche quelle delle specie unite in questa voce (le giallarelle ametista e pallida)
  const mine = [sp.id, ...(sp.includes ?? [])];
  const pairs = LOOKALIKE_PAIRS.filter((p) => mine.includes(p.edible.slug) || mine.includes(p.lookalike.slug));

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <article className="sheet glass" onClick={(e) => e.stopPropagation()} aria-label={`Scheda ${sp.name}`}>
        <header className="sheet-head">
          <div>
            <h2>
              <i className="species-dot" style={{ background: sp.color }} />
              {sp.name}
              <LookalikeMark species={sp} size={18} />
            </h2>
            <div className="sci">
              {sp.scientific} · {sp.aliases.join(", ")}
            </div>
            <EdibilityBadge edibility={sp.edibility} syndrome={sp.syndrome} />
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Chiudi">
            ×
          </button>
        </header>

        <div className="species-switch">
          <Select label="Altre specie" value={sp.id} options={SPECIES_OPTIONS} onChange={onSelect} />
        </div>
        <SpeciesPhotos species={sp} onZoom={setZoom} />

        <p className="lead">{sp.summary}</p>
        {sp.fewSightings && (
          <p className="few-sightings" role="note">
            Pochi avvistamenti in Piemonte: meno di 5 nelle banche dati (GBIF). La previsione sulla mappa poggia su pochi
            dati, prendila come un&apos;indicazione di massima. Per questo la specie non si spunta da sola.
          </p>
        )}
        <ToxicityPanel edibility={sp.edibility} syndrome={sp.syndrome} warning={sp.warning} slug={sp.id} />

        <section className="sheet-grid">
          <div>
            <h3>Riconoscimento</h3>
            <ul className="bullets">
              {sp.identification.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Dove e quando</h3>
            <dl className="dl">
              <dt>Habitat</dt>
              <dd>{sp.habitat}</dd>
              <dt>Alberi</dt>
              <dd>{sp.hostsText}</dd>
              <dt>Suolo</dt>
              <dd>{sp.soil}</dd>
              <dt>Quota</dt>
              <dd>{sp.altitude}</dd>
              <dt>Stagione</dt>
              <dd>{sp.seasonText}</dd>
              <dt>Meteo</dt>
              <dd>{sp.weather}</dd>
            </dl>
          </div>
        </section>

        {sp.deepDive && (
          <section className="deep-dive">
            <h3>Approfondimento</h3>
            {sp.deepDive.photos && <SpeciesPhotos species={sp} photoKey={sp.deepDive.photos} onZoom={setZoom} />}
            {sp.deepDive.sections.map((s) => (
              <div key={s.title}>
                <h4>{s.title}</h4>
                {s.text.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            ))}
          </section>
        )}

        {ID_CARDS[sp.id] && (
          <section>
            <h3>Carta d&apos;identità</h3>
            <IdCardView slug={sp.id} />
          </section>
        )}

        <section>
          <h3>Parametri del modello</h3>
          <details className="toxin-details" open={details || undefined}>
            <summary>Suolo, quota, temperatura, pioggia e stagione usati per calcolare l&apos;indice</summary>
          <div className="param-grid">
            <RangeBar label="pH del suolo" t={sp.model.ph} min={3} max={8.5} fmt={(v) => v.toFixed(1)} />
            <RangeBar label="Quota (m)" t={sp.model.elevation} min={0} max={2500} fmt={(v) => `${v}`} />
            <RangeBar label={`Temperatura media ${sp.model.tempDays} gg (°C)`} t={sp.model.temp} min={0} max={32} fmt={(v) => `${v}`} />
            <div className="param">
              <div className="param-label">Stagionalità</div>
              <div className="months">
                {sp.model.season.map((w, m) => (
                  <div key={m} className="month" title={`${Math.round(w * 100)}%`}>
                    <span style={{ height: `${Math.max(4, w * 100)}%`, background: sp.color, opacity: 0.25 + w * 0.75 }} />
                    <em>{MONTHS[m]}</em>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="param-note">
            Innesco: {sp.model.rain.opt} mm di pioggia in 3 giorni (inizia a contare da {sp.model.rain.min} mm), carpofori dopo{" "}
            {sp.model.lag.min}–{sp.model.lag.max} giorni (picco a {sp.model.lag.peak}). Pioggia di fondo ideale: {sp.model.cumulative.opt} mm e almeno{" "}
            {sp.model.cumulative.rainyDays} giorni piovosi in {sp.model.cumulative.days} giorni. Shock termico: {Math.round(sp.model.shock * 100)}%.
            Blocco oltre {sp.model.heatLimit} °C di massima.
          </p>
          <div className="host-tags">
            {hosts.map(([k, v]) => (
              <span key={k} className="host-tag" style={{ opacity: 0.45 + v * 0.55 }}>
                {FOREST_INFO[k].label} <b>{Math.round(v * 100)}</b>
              </span>
            ))}
          </div>
          </details>
        </section>

        <section>
          <h3>Attenzione ai sosia</h3>
          {deadlyLookalikes(sp).length > 0 && (
            <p className="twin-note">
              <span className="tox-twin">
                <TwinsIcon size={15} />
              </span>
              <span>
                Ha un sosia mortale ({deadlyLookalikes(sp).join(", ")}){autoPick(sp) ? "" : ": non si spunta da sola tra le specie da cercare"}. Confrontali con le foto qui sotto.
              </span>
            </p>
          )}
          {pairs.length > 0 && (
            <ul className="species-pairs">
              {pairs.map((p) => {
                const other = mine.includes(p.edible.slug) ? p.lookalike : p.edible;
                const first = p.tests[0];
                return (
                  <li key={p.id}>
                    <button type="button" onClick={() => onPair(p.id)}>
                      <span className="species-pair-name">
                        <EdibilityIcon edibility={other.edibility} syndrome={other.syndrome} size={13} />
                        <b>
                          {p.edible.name} o {p.lookalike.name}
                        </b>
                        <span className="species-pair-go" aria-hidden>
                          →
                        </span>
                      </span>
                      {first && (
                        <span className="species-pair-test">
                          <TestIcon test={first.test} size={14} />
                          {first.do}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <ul className="lookalikes">
            {sp.lookalikes.map((l) => {
              const ph = lookalikePhoto(l);
              return (
                <li key={l.name} className={ph ? "has-photo" : undefined}>
                  {ph && (
                    <button
                      type="button"
                      className="lookalike-photo"
                      onClick={() => setZoom({ photo: ph.full, mushroom: { name: l.name, scientific: "" } })}
                      aria-label={`Ingrandisci: ${ph.full.alt}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={ph.thumb} alt={ph.full.alt} width={64} height={64} loading="lazy" decoding="async" />
                    </button>
                  )}
                  <EdibilityBadge edibility={l.edibility} syndrome={l.syndrome} />
                  <b>{l.name}</b>
                  <span>
                    {l.syndrome && <em className="syndrome">{SYNDROMES[l.syndrome].name}. </em>}
                    {l.note}
                    {ph && (
                      <small className="photo-credit">
                        {" "}
                        Foto:{" "}
                        <a href={ph.full.source} target="_blank" rel="noreferrer">
                          {ph.full.author}
                        </a>{" "}
                        ({ph.full.license})
                      </small>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
          <button className="link-btn" onClick={() => onLookalikes(sp.group)}>
            Tutti i falsi amici del gruppo →
          </button>
          <p className="fineprint">
            Le schede servono a capire l&apos;ecologia della specie, non a identificarla: fai sempre controllare il raccolto, gratis, all&apos;ispettorato
            micologico della tua ASL.
          </p>
        </section>
      </article>

      {zoom && <PhotoZoom zoom={zoom} onClose={() => setZoom(null)} />}
    </div>
  );
}

function RangeBar({ label, t, min, max, fmt }: { label: string; t: Trapezoid; min: number; max: number; fmt: (v: number) => string }) {
  const pos = (v: number) => `${((Math.max(min, Math.min(max, v)) - min) / (max - min)) * 100}%`;
  return (
    <div className="param">
      <div className="param-label">{label}</div>
      <div className="range">
        <span className="range-tol" style={{ left: pos(t[0]), right: `calc(100% - ${pos(t[3])})` }} />
        <span className="range-opt" style={{ left: pos(t[1]), right: `calc(100% - ${pos(t[2])})` }} />
      </div>
      <div className="range-labels">
        <span style={{ left: pos(t[1]) }}>{fmt(t[1])}</span>
        <span style={{ left: pos(t[2]) }}>{fmt(t[2])}</span>
      </div>
    </div>
  );
}
