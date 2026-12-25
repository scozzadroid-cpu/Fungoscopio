"use client";

import { useEffect, useMemo, useState } from "react";
import { FOREST_INFO } from "@/lib/forest";
import { colorAt, layerById, scoreInk } from "@/lib/layers";
import { indexClass, type Cells } from "@/lib/model";
import { elevationAt, googleMapsUrl, surroundings, type NearbyCell, type Place } from "@/lib/places";
import { useI18n } from "@/lib/i18n";
import MapsLink from "./MapsLink";

interface Props {
  place: Place;
  cells: Cells;
  /** Punteggio della cella per la specie e il giorno scelti (previsione, o habitat senza meteo). */
  score: ((i: number) => number) | null;
  /** Si sta calcolando per le specie appena scelte: i punteggi sono ancora di quelle di prima. */
  busy: boolean;
  scoreLabel: string;
  targetLabel: string;
  onZone: (index: number) => void;
  onClose: () => void;
}

const RADIUS_KM = 5;

/** Scheda del luogo cercato: dove si trova, quota, boschi e previsione nei dintorni, collegamenti a Google Maps. */
export default function PlaceCard({ place, cells, score, busy, scoreLabel, targetLabel, onZone, onClose }: Props) {
  const { t, loc } = useI18n();
  const [elev, setElev] = useState<{ id: string; m: number | null } | null>(null);
  const km = (v: number) =>
    v < 1
      ? t("{n} m", { n: Math.round(v * 1000) })
      : t("{n} km", { n: v.toLocaleString(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) });

  useEffect(() => {
    const ctrl = new AbortController();
    elevationAt(place.lon, place.lat, ctrl.signal)
      .then((m) => setElev({ id: place.id, m }))
      .catch(() => !ctrl.signal.aborted && setElev({ id: place.id, m: null }));
    return () => ctrl.abort();
  }, [place.id, place.lon, place.lat]);

  const around = useMemo(
    () => (score ? surroundings(cells, place.lon, place.lat, score, RADIUS_KM) : null),
    [cells, place.lon, place.lat, score],
  );

  // se il servizio della quota non risponde: quella della ricerca, se c'è, o in ultimo la media della cella vicina
  const got = elev?.id === place.id ? elev : null;
  const nearCell = around && around.nearest.km < 1 ? cells.elev[around.nearest.index] : null;
  const quota = got ? (got.m ?? place.elevation ?? nearCell) : null;
  const approx = !!got && got.m === null && place.elevation === undefined;
  const coords = `${place.lat.toFixed(5)}, ${place.lon.toFixed(5)}`;
  const layer = layerById("forecast");

  const row = (label: string, c: NearbyCell, where: string) => (
    <li className="place-zone">
      <i style={{ background: colorAt(layer.stops, c.score) }} aria-hidden />
      <div>
        <div className="place-zone-label">{label}</div>
        <div className="place-zone-val">
          <b style={{ color: scoreInk(c.score) }}>
            {layer.format(c.score)} {t(indexClass(c.score).toLowerCase())}
          </b>
          <span className="muted"> · {where}</span>
        </div>
        <div className="muted small">
          {FOREST_INFO[cells.f1[c.index]] ? t(FOREST_INFO[cells.f1[c.index]].label) : cells.f1[c.index]} · {Math.round(cells.elev[c.index])} m
        </div>
      </div>
      <button className="install-btn is-ghost place-zone-btn" onClick={() => onZone(c.index)}>
        {t("Dettagli")}
      </button>
    </li>
  );

  return (
    <aside className="place-card glass" aria-label={t("Luogo: {nome}", { nome: place.name })}>
      <header className="place-card-head">
        <div>
          <div className="eyebrow">{place.kind ? t("Luogo cercato · {tipo}", { tipo: place.kind }) : t("Luogo cercato")}</div>
          <h2>{place.name}</h2>
          {place.context.length > 0 && <div className="cell-sub">{place.context.join(" · ")}</div>}
        </div>
        <div className="cell-head-actions">
          <MapsLink variant="icon" href={googleMapsUrl([place.name, ...place.context].join(", "))} label={t("Cerca su Google Maps")} />
          <button className="icon-btn" onClick={onClose} aria-label={t("Chiudi la scheda del luogo")}>
            ×
          </button>
        </div>
      </header>

      <div className="place-facts">
        <a href={googleMapsUrl(coords)} target="_blank" rel="noreferrer" title={t("Apri il punto esatto in Google Maps")}>
          {coords}
        </a>
        {quota !== null && (
          <span title={approx ? t("Quota media della zona: il servizio della quota esatta non risponde") : undefined}>
            {approx ? t("circa") + " " : ""}
            {t("{n} m s.l.m.", { n: Math.round(quota) })}
          </span>
        )}
      </div>

      {score && (
        <div className="place-around">
          <div className="eyebrow">
            {scoreLabel} · {targetLabel}
          </div>
          {busy ? (
            <p className="muted small">{t("Calcolo la previsione…")}</p>
          ) : around ? (
            <ul>
              {row(
                around.nearest.km < 0.6 ? t("Qui") : t("Bosco più vicino"),
                around.nearest,
                around.nearest.km < 0.6 ? t("zona del luogo") : t("{km} a {dir}", { km: km(around.nearest.km), dir: around.nearest.dir }),
              )}
              {around.best.index !== around.nearest.index &&
                row(t("Migliore entro {r} km", { r: RADIUS_KM }), around.best, t("{km} a {dir}", { km: km(around.best.km), dir: around.best.dir }))}
            </ul>
          ) : (
            <p className="muted small">
              {place.inRegion
                ? t("Nessun bosco o prato mappato entro {r} km.", { r: RADIUS_KM })
                : t("Fuori dalla zona coperta dalla mappa.")}
            </p>
          )}
        </div>
      )}
    </aside>
  );
}
