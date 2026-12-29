"use client";

import { useMemo, useState } from "react";
import { FOREST_INFO } from "@/lib/forest";
import { SPECIES, type Species } from "@/lib/species";
import {
  habitatBreakdown,
  indexClass,
  seasonWeight,
  toIndex,
  weatherSeries,
  type CellWeather,
  type Cells,
  type DayDiagnostics,
} from "@/lib/model";
import { score100, scoreInk } from "@/lib/layers";
import { useI18n } from "@/lib/i18n";
import { IndexChart, RainChart, TempChart, shortDate } from "./charts";
import { toxMark } from "@/lib/edibility";
import { ToxTrail } from "./Edibility";
import LookalikeMark from "./LookalikeMark";
import { thumbOf } from "@/lib/lookalikes";
import CarAccess from "./CarAccess";

interface Props {
  open: boolean;
  /** Valori e grafici aperti: la scelta vale per tutte le zone e si ricorda. */
  details: boolean;
  onDetails: (v: boolean) => void;
  onToggle: () => void;
  onClose: () => void;
  cells: Cells;
  index: number;
  /** Regione dei dati: i parcheggi stanno in public/data/<regione>/parking.json. */
  region: string;
  /** Punto toccato sulla mappa; senza (zona scelta dalla scheda del luogo) vale il centro della zona. */
  point?: { lon: number; lat: number } | null;
  /** Specie spuntate: in cima con il grafico, e il "perché" spiega la migliore fra loro. */
  species: Species[];
  cw: CellWeather | null;
  from: number;
  to: number;
  dayIndex: number;
  onSpeciesInfo: (id: string) => void;
}

/** Nome della specie (apre la scheda) con miniatura e contrassegni, e il suo indice nel giorno scelto. */
function SpeciesHead({ sp, v, onInfo, small }: { sp: Species; v: number; onInfo: (id: string) => void; small?: boolean }) {
  const { t } = useI18n();
  const thumb = thumbOf(sp.id);
  const size = small ? 22 : 28;
  return (
    <div className="species-row-head">
      <button
        className="species-name"
        onClick={() => onInfo(sp.id)}
        title={`${t("Scheda: {nome}", { nome: sp.name })}${thumb ? ` · ${thumb.credit}` : ""}`}
      >
        {thumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="species-mini" src={thumb.src} alt="" width={size} height={size} loading="lazy" decoding="async" style={{ borderColor: sp.color }} />
        ) : (
          <i style={{ background: sp.color }} />
        )}
        {sp.name} <em>{sp.scientific}</em>
        <ToxTrail edibility={sp.edibility} syndrome={sp.syndrome} />
        <LookalikeMark species={sp} size={13} />
      </button>
      <span className="species-score">
        <b style={{ color: scoreInk(v) }}>{score100(v)}</b>/100 · <span style={{ color: scoreInk(v) }}>{t(indexClass(v).toLowerCase())}</span>
      </span>
      {/* l'indice dice se può esserci; se si può mangiare lo dice questa parola, mai solo un'icona */}
      <span className={`species-edib is-${sp.edibility === "commestibile" ? "ok" : toxMark(sp.edibility, sp.syndrome) ?? "no"}`}>{t(sp.edibility)}</span>
    </div>
  );
}

const ASPECTS = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];

/** Contesto mostrato nei grafici: 3 settimane prima della finestra fino all'ultima previsione. */
const CONTEXT_DAYS = 16;
/** Altre specie elencate prima di "Mostra tutte". */
const OTHERS_SHOWN = 10;

export default function CellPanel(p: Props) {
  const { t, loc } = useI18n();
  const { cells, index: i, species, cw } = p;
  const f1 = cells.f1[i];
  const f2 = cells.f2[i];
  const aspectLabel = (a: number) => (a < 0 ? t("in piano") : t(ASPECTS[Math.round(a / 45) % 8]));

  // tutte le specie: le spuntate in cima, le altre sotto dalla più probabile
  const perSpecies = useMemo(
    () =>
      SPECIES.map((sp) => {
        const hab = habitatBreakdown(sp, cells, i);
        if (!cw) return { sp, hab, series: null as number[] | null, diag: null as DayDiagnostics | null };
        const span = p.to - p.from + 1;
        const out = new Float32Array(span);
        const diags: DayDiagnostics[] = [];
        const seasons = cw.dates.map((d) => seasonWeight(sp, d));
        weatherSeries(sp, cw, i, p.from, p.to, out, 0, diags, seasons);
        const series = Array.from(out, (w, k) => toIndex(hab.total * seasons[p.from + k] * w));
        return { sp, hab, series, diag: diags[p.dayIndex - p.from] };
      }),
    [cells, i, cw, p.from, p.to, p.dayIndex],
  );

  const scoreOf = (r: (typeof perSpecies)[number]) => (r.series ? r.series[p.dayIndex - p.from] : toIndex(r.hab.total));
  const picked = new Set(species.map((s) => s.id));
  const mine = perSpecies.filter((r) => picked.has(r.sp.id));
  const others = perSpecies.filter((r) => !picked.has(r.sp.id)).sort((a, b) => scoreOf(b) - scoreOf(a));
  // il "perché" spiega la migliore fra le spuntate, non una specie che non si sta cercando
  const best = mine.reduce((a, b) => (scoreOf(b) > scoreOf(a) ? b : a));
  // con più specie la più probabile nel giorno scelto va in cima
  const ranked = [...mine].sort((a, b) => scoreOf(b) - scoreOf(a));

  const [kind, setKind] = useState<"tutte" | "commestibili" | "evitare">("tutte");
  const [showAll, setShowAll] = useState(false);
  const full = p.details;
  const wanted = others.filter((r) => kind === "tutte" || (r.sp.edibility === "commestibile") === (kind === "commestibili"));
  const shownOthers = showAll ? wanted : wanted.filter((r) => scoreOf(r) >= 0.005).slice(0, OTHERS_SHOWN);

  const ctxFrom = Math.max(0, p.from - CONTEXT_DAYS);
  const weatherCtx = useMemo(() => {
    if (!cw) return null;
    const row = i * cw.nDays;
    const slice = (arr: Float32Array) => Array.from(arr.subarray(row + ctxFrom, row + cw.nDays));
    return {
      dates: cw.dates.slice(ctxFrom),
      precip: slice(cw.precip),
      tmean: slice(cw.tmean),
      tmin: slice(cw.tmin),
      tmax: slice(cw.tmax),
      today: cw.todayIndex - ctxFrom,
      marker: p.dayIndex - ctxFrom,
    };
  }, [cw, i, ctxFrom, p.dayIndex]);

  const lat = p.point?.lat ?? cells.lat[i];
  const lon = p.point?.lon ?? cells.lon[i];
  const latS = lat.toFixed(5);
  const lonS = lon.toFixed(5);

  return (
    <aside className={`cell-panel glass${p.open ? "" : " is-collapsed"}`} aria-label={t("Dettaglio della zona")}>
      <header className="cell-head">
        <div>
          <h2>{FOREST_INFO[f1] ? t(FOREST_INFO[f1].label) : f1}</h2>
          <div className="cell-sub">
            {f2 && f2 !== f1 && FOREST_INFO[f2] ? `${t("con {bosco} · ", { bosco: t(FOREST_INFO[f2].label).toLowerCase() })}` : ""}
            {[
              cells.cover[i] > 0 && t("{n}% bosco", { n: Math.round(cells.cover[i] * 100) }),
              cells.grass[i] > 0 && t("{n}% prato", { n: Math.round(cells.grass[i] * 100) }),
            ]
              .filter(Boolean)
              .join(" · ")}
          </div>
        </div>
        <div className="cell-head-actions">
          <button className="icon-btn has-cap" onClick={p.onToggle} aria-label={p.open ? t("Riduci") : t("Espandi")}>
            {p.open ? "▾" : "▴"}
            <span className="cap">{p.open ? t("Riduci") : t("Espandi")}</span>
          </button>
          <button className="icon-btn" onClick={p.onClose} aria-label={t("Chiudi")}>
            ×
          </button>
        </div>
      </header>

      <div className="cell-body">
        <div className="facts">
          <Fact label={t("Quota")} value={`${Math.round(cells.elev[i])} m`} />
          <Fact label={t("Pendenza")} value={`${Math.round(cells.slope[i])}°`} />
          <Fact label={t("Esposizione")} value={aspectLabel(cells.aspect[i])} />
          <Fact label={t("pH suolo")} value={cells.ph[i].toLocaleString(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} />
        </div>

        <CarAccess region={p.region} lat={lat} lon={lon} exact={!!p.point} />

        <section>
          <h3>{t("Indice per specie")}</h3>
          {ranked.map((r) => (
            <div key={r.sp.id} className="species-row">
              <SpeciesHead sp={r.sp} v={scoreOf(r)} onInfo={p.onSpeciesInfo} />
              {r.series && cw && (
                <IndexChart
                  dates={cw.dates.slice(p.from, p.to + 1)}
                  values={r.series}
                  todayIndex={cw.todayIndex - p.from}
                  markerIndex={p.dayIndex - p.from}
                  color={r.sp.color}
                  label={r.sp.name}
                />
              )}
            </div>
          ))}
        </section>

        <section>
          <h3>
            {t("Perché:")} <span className="accent">{best.sp.name}</span>
          </h3>
          <Narrative sp={best.sp} diag={best.diag} cw={cw} i={i} />
          <button type="button" className="link-btn" aria-expanded={full} onClick={() => p.onDetails(!full)}>
            {full ? t("Nascondi valori e grafici") : t("Mostra valori e grafici")}
          </button>
          {full && (
            <div className="factors">
              <Factor head label={t("Bosco e terreno")} value={best.hab.total} />
              <Factor label={t("Alberi adatti")} value={best.hab.host} hint={FOREST_INFO[f1] ? t(FOREST_INFO[f1].label).toLowerCase() : undefined} />
              <Factor
                label={t("pH del suolo")}
                value={best.hab.ph}
                hint={t("ideale {a}–{b}", { a: best.sp.model.ph[1].toLocaleString(loc), b: best.sp.model.ph[2].toLocaleString(loc) })}
              />
              <Factor
                label={t("Quota")}
                value={best.hab.elevation}
                hint={t("ideale {a}–{b} m", { a: Math.max(0, best.sp.model.elevation[1]), b: best.sp.model.elevation[2] })}
              />
              <Factor label={t("Copertura e pendenza")} value={best.hab.cover * best.hab.slope} />
              {best.diag && (
                <>
                  <Factor head label={t("Stagione")} value={best.diag.season} />
                  <Factor head label={t("Meteo")} value={best.diag.weather} />
                  <Factor
                    label={t("Pioggia utile")}
                    value={best.diag.trigger}
                    hint={t("{a}–{b} giorni prima", { a: best.sp.model.lag.min, b: best.sp.model.lag.max })}
                  />
                  <Factor
                    label={t("Pioggia di fondo")}
                    value={best.diag.cumulative}
                    hint={t("{mm} mm in {d} giorni", { mm: Math.round(best.diag.rainCum), d: best.sp.model.cumulative.days })}
                  />
                  <Factor label={t("Umidità del suolo")} value={best.diag.moisture} hint={`${Math.round(best.diag.soilWater)} mm`} />
                  <Factor
                    label={t("Temperatura")}
                    value={best.diag.temperature * best.diag.frost * best.diag.heat}
                    hint={t("media {t} °C", { t: best.diag.tAvg.toLocaleString(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) })}
                  />
                  {cw?.gust && best.diag.gustMax > 0 && <Wind cw={cw} i={i} day={p.dayIndex} />}
                </>
              )}
            </div>
          )}
        </section>

        {others.length > 0 && (
          <section>
            <h3>{t("Le altre specie, dalla più probabile")}</h3>
            <p className="chart-note">{t("L'indice dice se il fungo può esserci, non se si può mangiare.")}</p>
            <div className="chips others-kind" role="group" aria-label={t("Quali specie")}>
              {(
                [
                  ["tutte", "Tutte"],
                  ["commestibili", "Commestibili"],
                  ["evitare", "Tossiche o non commestibili"],
                ] as const
              ).map(([k, label]) => (
                <button key={k} type="button" aria-pressed={kind === k} className={`chip${kind === k ? " is-on" : ""}`} onClick={() => setKind(k)}>
                  {t(label)}
                </button>
              ))}
            </div>
            {shownOthers.map((r) => (
              <div key={r.sp.id} className="species-row is-compact">
                <SpeciesHead sp={r.sp} v={scoreOf(r)} onInfo={p.onSpeciesInfo} small />
              </div>
            ))}
            {shownOthers.length === 0 && <p className="chart-note">{t("Nessuna in questo giorno.")}</p>}
            {wanted.length > shownOthers.length && (
              <button type="button" className="link-btn" onClick={() => setShowAll(true)}>
                {t("Mostra tutte ({n})", { n: wanted.length })}
              </button>
            )}
          </section>
        )}

        {full && weatherCtx && (
          <section>
            <h3>{t("Pioggia giornaliera")}</h3>
            <RainChart
              dates={weatherCtx.dates}
              values={weatherCtx.precip}
              todayIndex={weatherCtx.today}
              markerIndex={weatherCtx.marker}
              highlight={best.diag && best.diag.bestRainDay >= 0 ? best.diag.bestRainDay - ctxFrom : undefined}
            />
            <h3>{t("Temperatura")}</h3>
            <TempChart
              dates={weatherCtx.dates}
              mean={weatherCtx.tmean}
              min={weatherCtx.tmin}
              max={weatherCtx.tmax}
              todayIndex={weatherCtx.today}
              markerIndex={weatherCtx.marker}
              band={[best.sp.model.temp[1], best.sp.model.temp[2]]}
            />
            <p className="chart-note">
              {t("Fascia chiara: temperatura media ideale per {specie}. Area ombreggiata: giorni di previsione.", {
                specie: best.sp.name.toLowerCase(),
              })}
            </p>
          </section>
        )}

        <footer className="cell-foot">
          <span className="coords">
            {latS}, {lonS}
          </span>
          <a href={`https://www.openstreetmap.org/?mlat=${latS}&mlon=${lonS}#map=15/${latS}/${lonS}`} target="_blank" rel="noreferrer">
            OSM
          </a>
        </footer>
      </div>
    </aside>
  );
}

/** Una riga dei valori: chi frena l'indice prende il colore della scala, chi va bene resta neutro. */
function Factor({ label, value, hint, head }: { label: string; value: number; hint?: string; head?: boolean }) {
  const v = Math.max(0, Math.min(1, value));
  const ink = v < 0.55 ? scoreInk(v) : undefined;
  return (
    <div className={`factor${head ? " is-head" : ""}`}>
      <span className="factor-name">
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <i className="factor-track" aria-hidden="true">
        <i style={{ width: `${v * 100}%`, background: ink }} />
      </i>
      <b style={{ color: ink }}>{Math.round(v * 100)}%</b>
    </div>
  );
}

/** Raffiche degli ultimi 7 giorni: un'informazione per chi conosce il posto, non entra nell'indice. */
function Wind({ cw, i, day }: { cw: CellWeather; i: number; day: number }) {
  const { t } = useI18n();
  const from = Math.max(0, day - 6);
  const row = i * cw.nDays;
  const g = Array.from(cw.gust!.subarray(row + from, row + day + 1));
  const top = Math.max(...g);
  const k = g.indexOf(top);
  return (
    <>
      <div className="factor is-info">
        <span className="factor-name">
          {t("Vento")}
          <small>{t("raffica più forte, {data}", { data: shortDate(cw.dates[from + k]) })}</small>
        </span>
        <i className="factor-days" aria-hidden="true">
          {g.map((v, n) => (
            <i key={n} className={n === k ? "is-top" : ""} style={{ height: `${Math.max(12, (v / Math.max(60, top)) * 100)}%` }} />
          ))}
        </i>
        <b>
          {Math.round(top)}
          <small> km/h</small>
        </b>
      </div>
      <p className="factor-note">
        {t("Il vento non cambia l'indice. Nella prova sui dati svizzeri 2016–2025 contarlo ha migliorato la previsione in 3 anni (2017, 2018 e 2019), negli altri 7 no.")}
      </p>
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="fact">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

function Narrative({ sp, diag, cw, i }: { sp: Species; diag: DayDiagnostics | null; cw: CellWeather | null; i: number }) {
  const { t } = useI18n();
  if (!diag || !cw) return <p className="narrative">{t("Senza dati meteo valuto solo l'habitat.")}</p>;
  const parts: string[] = [];
  if (diag.bestRainDay >= 0 && diag.trigger > 0.15) {
    const row = i * cw.nDays;
    const d = diag.bestRainDay;
    const r3 = cw.precip[row + d] + cw.precip[row + d - 1] + cw.precip[row + d - 2];
    parts.push(t("Perturbazione utile con {mm} mm in 3 giorni fino al {data}.", { mm: Math.round(r3), data: shortDate(cw.dates[d]) }));
  } else {
    parts.push(t("Nessuna pioggia abbondante tra {max} e {min} giorni prima: manca l'innesco.", { max: sp.model.lag.max, min: sp.model.lag.min }));
  }
  parts.push(
    t("{mm} mm e {n} giorni piovosi nelle ultime {w} settimane.", {
      mm: Math.round(diag.rainCum),
      n: diag.rainyDays,
      w: Math.round(sp.model.cumulative.days / 7),
    }),
  );
  const [, lo, hi] = sp.model.temp;
  const tm = t("{t} °C di media su {d} giorni", { t: diag.tAvg.toFixed(0), d: sp.model.tempDays });
  if (diag.tAvg < lo) parts.push(t("Fa fresco per la specie ({t}).", { t: tm }));
  else if (diag.tAvg > hi) parts.push(t("Fa caldo per la specie ({t}).", { t: tm }));
  else parts.push(t("Temperature nella fascia ideale ({t}).", { t: tm }));
  // il freno parte già poco sopra lo zero: si parla di gelate solo se c'è stata
  if (diag.frost < 1) parts.push(diag.tminMin < 0 ? t("Gelate notturne recenti.") : t("Notti fredde, vicine a zero, negli ultimi giorni."));
  if (diag.heat < 1) parts.push(t("Picchi di caldo che frenano la crescita."));
  if (diag.moisture < 0.35) parts.push(t("Suolo asciutto."));
  if (diag.season < 0.2) parts.push(t("Fuori stagione."));
  return <p className="narrative">{parts.join(" ")}</p>;
}
