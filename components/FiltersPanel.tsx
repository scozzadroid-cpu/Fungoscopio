"use client";

import { useState, type CSSProperties, Dispatch, ReactNode, SetStateAction } from "react";
import { FOREST_GROUPS, classesOfKeys } from "@/lib/forest";
import { forestNames } from "@/lib/filterText";
import ForestPicker, { type ForestArea } from "./ForestPicker";
import { speciesById } from "@/lib/species";
import {
  AUTO_LOWER_INDEX,
  ASPECTS,
  ELEV_RANGE,
  DEFAULT_FILTERS,
  MIN_INDEX_STEPS,
  NO_FILTERS,
  PH_CLASSES,
  PH_RANGE,
  RAIN_MAX,
  TEMP_RANGE,
  activeFilters,
  isDefaultFilters,
  matchesHabitat,
  phActive,
  tempActive,
  speciesHabitat,
  type Filters,
} from "@/lib/filters";
import { useI18n } from "@/lib/i18n";
import { scoreInk } from "@/lib/layers";
import Chevron from "./Chevron";

interface Props {
  /** "Altri filtri" aperto: suolo, esposizione e meteo. */
  more: boolean;
  onMore: (v: boolean) => void;
  filters: Filters;
  onChange: Dispatch<SetStateAction<Filters>>;
  /** Su cosa si misura la probabilità minima: previsione del giorno o habitat. */
  indexSource: "forecast" | "habitat";
  weatherReady: boolean;
  /** Superficie che passa i filtri nel giorno scelto, in km². */
  stats: { shown: number; total: number } | null;
  /** Specie spuntate: propongono bosco, quota e pH. */
  species: string[];
  /** La probabilità minima è scesa da sola da Alta a Media perché in Alta c'erano poche zone. */
  lowered: boolean;
  /** Superficie di ogni bosco, per la scelta degli alberi. */
  forestArea: ForestArea | null;
}

/** Un elenco che non occupa mezzo pannello: i primi tre nomi e quanti ne restano. */
const shortList = (names: string[], t: (k: string, v?: Record<string, string | number>) => string) =>
  names.length > 4 ? `${names.slice(0, 3).join(", ")} ${t("e altri {n}", { n: names.length - 3 })}` : names.join(", ");

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

/** Le classi di pH sotto la barra, al centro della loro fascia. */
const PH_MARKS_AT = PH_CLASSES.map((p) => ({
  at: (Math.max(p.min, PH_RANGE[0]) + Math.min(p.max, PH_RANGE[1])) / 2,
  id: p.id,
}));

/** Filtri sulle celle: bosco, suolo, rilievo e meteo, tutti in AND con la probabilità della specie scelta. */
export default function FiltersPanel({ more, onMore, filters: f, onChange, indexSource, weatherReady, stats, species, lowered, forestArea }: Props) {
  const { t, loc } = useI18n();
  const shownMin = lowered ? AUTO_LOWER_INDEX : f.minIndex;
  // aggiornamenti sullo stato più recente: due clic ravvicinati non si sovrascrivono
  /** Filtri attivi dentro "Altri filtri": si contano anche da chiuso. */
  const hidden = [phActive(f), f.aspect.length > 0, f.rainMin > 0, tempActive(f)].filter(Boolean).length;
  const set = (patch: (prev: Filters) => Partial<Filters>) => onChange((prev) => ({ ...prev, ...patch(prev) }));
  const meteoNote = weatherReady ? undefined : t("in attesa del meteo");
  const habitat = speciesHabitat(species.map(speciesById));
  const habitatOn = matchesHabitat(f, habitat);
  const many = species.length > 1;
  // la scelta degli alberi è per chi li conosce: resta chiusa, e si riapre da sola solo in questa visita
  const [woods, setWoods] = useState(false);
  const nWoods = classesOfKeys(f.forests).size;
  // con tante specie l'habitat copre ogni bosco e ogni suolo: non filtrerebbe niente
  const habitatUseless =
    habitat.forests.length === FOREST_GROUPS.length && habitat.ph[0] <= PH_RANGE[0] && habitat.ph[1] >= PH_RANGE[1];
  const phText = (v: number) => v.toLocaleString(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const km2 = (v: number) => Math.round(v).toLocaleString(loc);
  const phMarks = PH_MARKS_AT.map(({ at, id }) => {
    const c = PH_CLASSES.find((p) => p.id === id)!;
    return { at, label: t(c.label).toLowerCase(), hint: `${t(c.label)} · pH ${t(c.hint)}` };
  });

  return (
    <div className="filters">
      <Field
        label={t("Indice minimo")}
        note={
          lowered
            ? t("sceso a Media: poche zone in Alta")
            : indexSource === "forecast"
              ? t("previsione del giorno")
              : t("habitat")
        }
        className="is-key"
      >
        <div className="chips seg" role="radiogroup" aria-label={t("Indice minimo")}>
          {MIN_INDEX_STEPS.map((s) => (
            <button
              key={s.value}
              title={t(s.hint)}
              role="radio"
              aria-checked={shownMin === s.value}
              className={`chip${shownMin === s.value ? " is-on" : ""}`}
              // la classe scelta ha il suo colore della scala, preso a metà classe; «Tutte» resta neutra
              style={s.value > 0 ? ({ "--class-ink": scoreInk(s.value + 0.1) } as CSSProperties) : undefined}
              onClick={() => set(() => ({ minIndex: s.value, autoLower: false }))}
            >
              {t(s.label)}
            </button>
          ))}
        </div>
      </Field>

      <div className="filters-sub">
        <span>{t("Territorio")}</span>
        <button
          type="button"
          className={`chip habitat-chip${habitatOn ? " is-on" : ""}`}
          aria-pressed={habitatOn}
          disabled={habitatUseless && !habitatOn}
          title={
            habitatUseless
              ? t("Le specie spuntate insieme stanno in ogni bosco e su ogni suolo: spuntane meno per restringere")
              : many
                ? t("Bosco, quota e pH ideali per le specie spuntate")
                : t("Bosco, quota e pH ideali per la specie spuntata")
          }
          onClick={() => set((prev) => (matchesHabitat(prev, habitat) ? { forests: [], elev: ELEV_RANGE, ph: PH_RANGE } : habitat))}
        >
          <Leaf />
          {many ? t("Habitat delle specie") : t("Habitat della specie")}
        </button>
      </div>

      <RangeField
        label={t("Quota")}
        min={ELEV_RANGE[0]}
        max={ELEV_RANGE[1]}
        step={100}
        value={f.elev}
        onChange={(elev) => set(() => ({ elev }))}
        format={(v) => `${v.toLocaleString(loc)} m`}
        suited={habitat.elev}
      />

      <button type="button" className="more-btn" aria-expanded={woods} onClick={() => setWoods(!woods)}>
        <span>
          {t("Tipo di bosco")}
          {f.forests.length > 0 && <b className="acc-note">{t(nWoods === 1 ? "{n} scelto" : "{n} scelti", { n: nWoods })}</b>}
          {!woods && <small className="acc-hint">{f.forests.length ? shortList(forestNames(f.forests, t), t) : t("per chi cerca un albero preciso: faggio, larice, nocciolo…")}</small>}
        </span>
        <Chevron up={woods} />
      </button>
      {woods && (
        <ForestPicker
          keys={f.forests}
          share={f.forestShare}
          suited={habitat.forests}
          many={many}
          area={forestArea}
          onChange={(forests, forestShare) => set(() => ({ forests, forestShare }))}
        />
      )}

      <button type="button" className="more-btn" aria-expanded={more} onClick={() => onMore(!more)}>
        <span>
          {t("Altri filtri")}
          {hidden > 0 && <b className="acc-note">{hidden} {t(hidden === 1 ? "attivo" : "attivi")}</b>}
          {!more && <small className="acc-hint">{t("pH del suolo, esposizione, pioggia, temperatura")}</small>}
        </span>
        <Chevron up={more} />
      </button>
      {more && <>
      <RangeField
        label={t("pH del suolo")}
        min={PH_RANGE[0]}
        max={PH_RANGE[1]}
        step={0.1}
        value={f.ph}
        onChange={(ph) => set(() => ({ ph }))}
        format={phText}
        suited={habitat.ph}
        marks={phMarks}
      />

      <Field label={t("Esposizione")} note={f.aspect.length ? undefined : t("tutte")}>
        <div className="chips">
          {ASPECTS.map((a) => (
            <button
              key={a.id}
              title={t(a.hint)}
              aria-pressed={f.aspect.includes(a.id)}
              className={`chip${f.aspect.includes(a.id) ? " is-on" : ""}`}
              onClick={() => set((prev) => ({ aspect: toggle(prev.aspect, a.id) }))}
            >
              {t(a.label)}
            </button>
          ))}
        </div>
      </Field>

      <div className="filters-sub">
        <span>{t("Meteo del giorno scelto")}</span>
      </div>

      <Field
        label={t("Pioggia ultimi 14 giorni")}
        note={meteoNote ?? (f.rainMin > 0 ? t("almeno {n} mm", { n: f.rainMin }) : t("qualsiasi"))}
      >
        <input
          className="filter-slider"
          type="range"
          min={0}
          max={RAIN_MAX}
          step={5}
          value={f.rainMin}
          disabled={!weatherReady}
          onChange={(e) => set(() => ({ rainMin: Number(e.target.value) }))}
          aria-label={t("Pioggia minima negli ultimi 14 giorni")}
          aria-valuetext={f.rainMin > 0 ? t("almeno {n} millimetri", { n: f.rainMin }) : t("qualsiasi")}
        />
      </Field>

      <RangeField
        label={t("Temperatura media 7 giorni")}
        min={TEMP_RANGE[0]}
        max={TEMP_RANGE[1]}
        step={1}
        value={f.temp}
        onChange={(temp) => set(() => ({ temp }))}
        format={(v) => `${v} °C`}
        disabled={!weatherReady}
        note={meteoNote}
      />
      </>}

      <div className="filters-foot">
        <span className="filters-stats">
          {stats ? (
            <>
              <b>{km2(stats.shown)}</b> {t("km² su {total} passano i filtri", { total: km2(stats.total) })}
            </>
          ) : (
            t("Nessun filtro: la mappa mostra tutte le celle.")
          )}
        </span>
        <span className="filters-reset">
          {activeFilters(f) > 0 && (
            <button className="link-btn" onClick={() => onChange(NO_FILTERS)}>
              {t("Togli tutti i filtri")}
            </button>
          )}
          {!isDefaultFilters(f) && (
            <button className="link-btn" onClick={() => onChange(DEFAULT_FILTERS)}>
              {t("Torna alla vista iniziale (indice alto)")}
            </button>
          )}
        </span>
      </div>
    </div>
  );
}

function Field({ label, note, className, children }: { label: string; note?: string; className?: string; children: ReactNode }) {
  return (
    <div className={`filter-field${className ? ` ${className}` : ""}`}>
      <div className="filter-head">
        <span className="select-label">{label}</span>
        {note && <span className="filter-note">{note}</span>}
      </div>
      {children}
    </div>
  );
}

/** Doppio cursore min–max su una sola barra. */
function RangeField(p: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: [number, number];
  onChange: (v: [number, number]) => void;
  format: (v: number) => string;
  disabled?: boolean;
  note?: string;
  /** Fascia ideale per le specie, segnata sotto la barra. */
  suited?: [number, number];
  /** Etichette sotto la barra (per esempio le classi di pH). */
  marks?: { at: number; label: string; hint?: string }[];
}) {
  const { t } = useI18n();
  const [a, b] = p.value;
  const full = a <= p.min && b >= p.max;
  const pos = (v: number) => (v - p.min) / (p.max - p.min);
  // con passi decimali (pH) niente 5,8999…
  const snap = (v: number) => Number((Math.round(v / p.step) * p.step).toFixed(4));
  return (
    <Field label={p.label} note={p.note ?? (full ? t("qualsiasi") : `${p.format(a)} – ${p.format(b)}`)}>
      <div className={`frange${p.disabled ? " is-disabled" : ""}${full ? "" : " is-on"}`} style={{ "--a": pos(a), "--b": pos(b) } as CSSProperties}>
        {p.suited && (
          <span
            className="frange-suited"
            style={{ "--s0": pos(p.suited[0]), "--s1": pos(p.suited[1]) } as CSSProperties}
            title={t("Ideale per le specie: {a} – {b}", { a: p.format(p.suited[0]), b: p.format(p.suited[1]) })}
          />
        )}
        <input
          type="range"
          min={p.min}
          max={p.max}
          step={p.step}
          value={a}
          disabled={p.disabled}
          onChange={(e) => p.onChange([snap(Math.min(Number(e.target.value), b - p.step)), b])}
          aria-label={t("{label}: minimo", { label: p.label })}
          aria-valuetext={p.format(a)}
        />
        <input
          type="range"
          min={p.min}
          max={p.max}
          step={p.step}
          value={b}
          disabled={p.disabled}
          onChange={(e) => p.onChange([a, snap(Math.max(Number(e.target.value), a + p.step))])}
          aria-label={t("{label}: massimo", { label: p.label })}
          aria-valuetext={p.format(b)}
        />
      </div>
      {p.marks && (
        <div className="frange-marks" aria-hidden>
          {p.marks.map((m) => (
            <span key={m.label} style={{ "--m": pos(m.at) } as CSSProperties} title={m.hint}>
              {m.label}
            </span>
          ))}
        </div>
      )}
    </Field>
  );
}

function Leaf() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden>
      <path d="M3 13c0-6 4-10 10-10 0 6-4 10-10 10Zm0 0 6-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
