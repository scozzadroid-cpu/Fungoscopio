"use client";

import { Fragment, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { GLOW_STOPS, LAYERS, colorAt, layerById, type LayerDef, type LayerId, type Stop } from "@/lib/layers";
import { FOREST_CLASSES, FOREST_GROUPS, FOREST_INFO } from "@/lib/forest";
import { isolateKeyOfClass } from "./forestTiles";
import { GROUPS, SPECIES, speciesById } from "@/lib/species";
import type { RegionConfig } from "@/lib/regions";
import type { Validation } from "@/lib/validation";
import { NO_FILTERS, activeFilters, canAutoLower, isDefaultFilters, type Filters } from "@/lib/filters";
import { filterParts } from "@/lib/filterText";
import { INDEX_CLASSES } from "@/lib/model";
import { useI18n } from "@/lib/i18n";
import Logo from "./Logo";
import { useCallout } from "./useCallout";
import type { ZoneState } from "./useZoneWeather";
import Select, { type SelectOption } from "./Select";
import Chevron from "./Chevron";
import InstallButton from "./InstallButton";
import type { Basemap } from "./MapView";
import SpeciesPicker from "./SpeciesPicker";
import type { ForestArea } from "./ForestPicker";
import { useIsMobile } from "./useIsMobile";
import FiltersPanel from "./FiltersPanel";
import KnownZones, { zonesHint, type KnownZonesProps } from "./KnownZones";
import DayNote, { type DayNoteProps } from "./DayNote";

export interface SidebarUi {
  collapsed: boolean;
  zonesOpen: boolean;
  dataOpen: boolean;
  moreFilters: boolean;
  viewOpen: boolean;
  filtersOpen: boolean;
  simOpen: boolean;
}

/** Simulatore dei giorni passati e report scaricabili. */
export interface SimProps {
  /** Giorno simulato (AAAA-MM-GG), null = oggi. */
  day: string | null;
  state: "loading" | "ok" | "error" | null;
  today: string;
  onDay: (day: string | null) => void;
  canReport: boolean;
  onReport: (kind: "html" | "csv") => void;
}

interface Props {
  region: RegionConfig;
  /** Specie spuntate, sempre almeno una. */
  selected: string[];
  onSelected: (ids: string[]) => void;
  /** Specie di stagione oggi, e la data di oggi (AAAA-MM-GG). */
  seasonal: string[];
  today: string;
  /** Cosa vuol dire la mappa oggi, con i suoi limiti; null senza meteo. */
  note: DayNoteProps | null;
  /** Zone documentate con buone condizioni; null senza meteo. */
  known: KnownZonesProps | null;
  layerId: LayerId;
  onLayer: (id: LayerId) => void;
  weatherState: "loading" | "ok" | "error";
  weatherError?: string;
  weatherTime?: string;
  /** Meteo vecchio o di riserva: il motivo, da mostrare al posto della fonte. */
  weatherNote?: string;
  /** Meteo di NASA POWER e MET Norway perché Open-Meteo non risponde. */
  weatherBackup?: boolean;
  /** Giorni di cui la fonte di riserva non ha ancora la pioggia. */
  weatherMissingDays?: number;
  /** Lettura generica sulla mappa: "busy" mentre arriva il meteo preciso, "failed" se non è arrivato. */
  weatherRefine?: "busy" | "failed" | null;
  /** Il worker sta ancora calcolando la previsione per la selezione attuale. */
  forecastPending: boolean;
  /** Meteo preciso della zona inquadrata (`km`: distanza tra i punti); null se qui non c'è. */
  zone: { state: ZoneState; km: number } | null;
  /** Confronto tra due specie acceso: i km² di prima, simili e seconda. */
  compare: { km2: number[] | null; onPick: (ids: string[]) => void } | null;
  isolate: number | null;
  onIsolate: (i: number | null) => void;
  showSightings: boolean;
  onShowSightings: (v: boolean) => void;
  sightingsCount: number;
  validation: Validation | null;
  showZones: boolean;
  onShowZones: (v: boolean) => void;
  zonesCount: number;
  terrain3d: boolean;
  onTerrain3d: (v: boolean) => void;
  columns: boolean;
  onColumns: (v: boolean) => void;
  /** Superficie di ogni bosco, per la scelta degli alberi nei filtri. */
  forestArea: ForestArea | null;
  basemap: Basemap;
  onBasemap: (b: Basemap) => void;
  opacity: number;
  onOpacity: (v: number) => void;
  /** Rimette sfondo, simboli, opacità e 3D come alla prima apertura. */
  onResetView: () => void;
  ui: SidebarUi;
  onUi: (patch: Partial<SidebarUi>) => void;
  onHide: () => void;
  onSpeciesInfo: (id: string) => void;
  cellCount: number;
  filters: Filters;
  onFilters: Dispatch<SetStateAction<Filters>>;
  filterIndexSource: "forecast" | "habitat";
  filterStats: { shown: number; total: number } | null;
  filterLowered: boolean;
  sim: SimProps;
}

/** Opacità delle celle alla prima apertura. */
export const DEFAULT_OPACITY = 0.9;

/** Opacità del riempimento di un indice a quel valore, come sulla mappa. */
function opacityAt(stops: Stop[], v: number): number {
  const k = stops.findIndex((s) => s.value >= v);
  if (k <= 0) return Number(stops[k < 0 ? stops.length - 1 : 0].color);
  const a = stops[k - 1];
  const b = stops[k];
  return Number(a.color) + ((v - a.value) / (b.value - a.value)) * (Number(b.color) - Number(a.color));
}

/**
 * Sfumatura della legenda. Con `fade` (l'opacità scelta) gli indici si sbiadiscono come sulla mappa, dove le
 * celle "scarse" sono quasi trasparenti: a colori pieni la legenda le faceva sembrare ben visibili.
 */
export const layerGradient = (l: LayerDef, fade?: number) => {
  if (l.kind === "categorical") {
    const n = l.stops.length;
    return `linear-gradient(90deg, ${l.stops.map((s, i) => `${s.color} ${(i / n) * 100}% ${((i + 1) / n) * 100}%`).join(", ")})`;
  }
  const lo = l.stops[0].value;
  const hi = l.stops[l.stops.length - 1].value;
  const fading = fade !== undefined && Array.isArray(l.opacity) ? l.opacity : null;
  const alpha = (v: number) => Math.round(Math.min(1, Math.max(0, opacityAt(fading!, v) * fade!)) * 255);
  const color = (s: Stop) => (fading ? `${s.color}${alpha(s.value).toString(16).padStart(2, "0")}` : s.color);
  // con l'opacità servono anche i suoi gradini, che cadono sui limiti delle classi
  const stops = fading ? [...new Set([...l.stops, ...fading].map((s) => s.value))].sort((a, b) => a - b).map((value) => ({ value, color: colorAt(l.stops, value) })) : l.stops;
  return `linear-gradient(90deg, ${stops.map((s) => `${color(s)} ${((s.value - lo) / (hi - lo)) * 100}%`).join(", ")})`;
};

/** L'AUC in una parola: 0,5 è come il caso, 1 è perfetto. */
const aucWord = (auc: number) => (auc >= 0.8 ? "buona" : auc >= 0.7 ? "discreta" : auc >= 0.6 ? "modesta" : "scarsa");

export default function Sidebar(p: Props) {
  const { t, loc } = useI18n();
  const mobile = useIsMobile();
  const layer = layerById(p.layerId);
  const basemapOptions: SelectOption<Basemap>[] = [
    { value: "dark", label: t("Scura"), hint: t("fa risaltare i dati"), swatch: <i className="swatch-tile tile-dark" /> },
    { value: "satellite", label: t("Satellite"), hint: t("Sentinel-2: boschi e radure"), swatch: <i className="swatch-tile tile-sat" /> },
    { value: "topo", label: t("Topografica"), hint: t("OpenTopoMap: sentieri e curve"), swatch: <i className="swatch-tile tile-topo" /> },
  ];
  const layerOptions: SelectOption<LayerId>[] = LAYERS.map((l) => ({
    value: l.id,
    label: t(l.label),
    hint: l.needsWeather && p.weatherState !== "ok" ? t("in attesa del meteo") : l.daily ? t("cambia col giorno") : t("dato fisso"),
    swatch: <i className="swatch-bar" style={{ background: layerGradient(l) }} />,
    group: l.id === "forecast" || l.id === "compare" || l.id === "habitat" ? t("Funghi") : l.needsWeather ? t("Meteo") : t("Territorio"),
  }));

  const speciesPicker = (
    <div className="field-row">
      <SpeciesPicker
        label={mobile ? undefined : t("Specie")}
        selected={p.selected}
        onChange={p.onSelected}
        seasonal={p.seasonal}
        date={p.today}
        onInfo={p.onSpeciesInfo}
      />
      <button
        className="icon-btn info-btn"
        onClick={() => p.onSpeciesInfo(p.selected[0])}
        aria-label={t("Scheda della specie")}
        title={t("Scheda della specie")}
      >
        i
      </button>
    </div>
  );

  // su telefono il pannello chiuso nasconde filtri e opzioni: il pulsante per aprirlo pulsa finché non lo si usa
  const [calling, called] = useCallout("fungoscopio-panel-seen");

  // l'indice minimo dell'apertura non l'ha messo l'utente: non si conta
  const custom = !isDefaultFilters(p.filters);
  const activeCount = activeFilters(p.filters) - (canAutoLower(p.filters) ? 1 : 0);
  const none = p.filterStats?.shown === 0;
  /** Telefono a pannello ridotto: una riga al massimo. */
  const short = mobile && p.ui.collapsed;
  const parts = filterParts(p.filters, t, loc);

  // aspetto cambiato rispetto alla prima apertura: lo sfondo resta salvato, quindi serve un modo rapido per tornare indietro
  const changed = [
    p.basemap !== "dark" && t("sfondo {nome}", { nome: (basemapOptions.find((o) => o.value === p.basemap)?.label ?? "").toLowerCase() }),
    !p.showZones && t("zone note nascoste"),
    !p.showSightings && t("avvistamenti nascosti"),
    p.terrain3d && t("rilievo 3D"),
    p.columns && t("colonne 3D"),
    p.opacity !== DEFAULT_OPACITY && t("opacità {n}%", { n: Math.round(p.opacity * 100) }),
  ].filter(Boolean);

  // a pannello ridotto su telefono la scelta della mappa serve solo a dire che non è quella dell'indice
  const showLayerSelect = !(mobile && p.ui.collapsed && layer.id === "forecast");

  // su telefono la specie sale nella testata al posto del nome: da chiuso il pannello è alto due righe
  return (
    <aside className={`sidebar glass${p.ui.collapsed ? " is-collapsed" : ""}${mobile ? " is-mobile" : ""}`} aria-label={t("Controlli della mappa")}>
      <header className="brand">
        <Logo size={mobile ? 30 : 34} />
        {mobile ? (
          <>
            <h1 className="sr-only">Fungoscopio</h1>
            {speciesPicker}
          </>
        ) : (
          <div className="brand-text">
            <h1>
              Fungo<span>scopio</span>
            </h1>
            <div className="brand-sub">{p.region.name}</div>
          </div>
        )}
        <div className="panel-actions">
          <button
            className={`icon-btn has-cap${mobile && p.ui.collapsed && calling ? " is-calling" : ""}`}
            onClick={() => {
              p.onUi({ collapsed: !p.ui.collapsed });
              if (p.ui.collapsed) called();
            }}
            aria-label={p.ui.collapsed ? t("Espandi il pannello") : t("Riduci il pannello")}
            title={p.ui.collapsed ? t("Espandi") : t("Riduci")}
          >
            <Chevron up={!p.ui.collapsed} />
            <span className="cap">{p.ui.collapsed ? t("Espandi") : t("Riduci")}</span>
          </button>
          {!mobile && (
            <button className="icon-btn" onClick={p.onHide} aria-label={t("Nascondi il pannello")} title={t("Nascondi (H nasconde tutti i pannelli)")}>
              <EyeOff />
            </button>
          )}
        </div>
      </header>

      <div className="sidebar-body">
        {!mobile && speciesPicker}
        {/* sul telefono, a pannello ridotto, lo spazio è della mappa: i km² del giorno sono già nel pannello in basso */}
        {p.note && !short && <DayNote {...p.note} />}
        {/* sempre in vista, anche a pannello ridotto: perché la mappa mostra solo quelle celle */}
        {custom && parts.length > 0 ? (
          <div className={`filter-line${none ? " is-empty" : ""}`} role="status">
            <span>
              {short ? (
                <b>{none ? t("Nessuna zona passa i filtri") : activeCount === 1 ? t("1 filtro attivo") : t("{n} filtri attivi", { n: activeCount })}</b>
              ) : (
                <>
                  <b>{none ? t("Nessuna zona passa i filtri:") : t("Mostro solo:")}</b> {parts.join(" · ")}
                  {p.filterLowered && !none && ` (${t("sceso a Media: poche zone in Alta")})`}
                </>
              )}
            </span>
            <button className="link-btn" onClick={() => p.onFilters(NO_FILTERS)}>
              {t("Togli i filtri")}
            </button>
          </div>
        ) : (
          p.filterLowered && !none && !short && (
            <div className="filter-line" role="status">
              <span>{t("Mostro da Media in su: in Alta ci sono meno di 75 km².")}</span>
            </div>
          )
        )}

        {showLayerSelect && <Select
          label={mobile ? undefined : t("Mappa")}
          ariaLabel={t("Mappa")}
          value={p.layerId}
          options={layerOptions}
          onChange={(id) => {
            if (layerById(id).needsWeather && p.weatherState !== "ok") return;
            p.onLayer(id);
          }}
        />}
        {/* a pannello ridotto solo lo sfondo, che resta salvato: il 3D ha già il suo pulsante */}
        {changed.length > 0 && (!short || p.basemap !== "dark") && (
          <div className="filter-line" role="status">
            <span>
              <b>{t("Aspetto:")}</b> {short ? changed[0] : changed.join(" · ")}
            </span>
            <button className="link-btn" onClick={p.onResetView}>
              {t("Vista iniziale")}
            </button>
          </div>
        )}
        {p.ui.collapsed && p.compare && (
          <ul className="compare-key">
            {[t(speciesById(p.selected[0]).name), t("simili"), t(speciesById(p.selected[1]).name)].map((name, k) => (
              <li key={k}>
                <i style={{ background: layer.stops[k].color }} />
                {name}
              </li>
            ))}
          </ul>
        )}
        {p.ui.collapsed && layer.id === "forest" && <ForestStrip isolate={p.isolate} onIsolate={p.onIsolate} />}

        <div className="detail">
          <p className="layer-desc">{t(layer.description)}</p>
          {p.compare ? <CompareLegend layer={layer} ids={p.selected} {...p.compare} /> : <Legend layer={layer} isolate={p.isolate} onIsolate={p.onIsolate} opacity={p.opacity} />}

          <div className="acc-list">
          {p.known && (
            <Section title={t("Zone conosciute")} hint={zonesHint(p.known, t)} open={p.ui.zonesOpen} onToggle={() => p.onUi({ zonesOpen: !p.ui.zonesOpen })}>
              <KnownZones {...p.known} />
            </Section>
          )}

          <Section
            title={t("Filtri")}
            hint={t("indice, bosco, quota, suolo, meteo")}
            note={activeCount ? `${activeCount} ${t(activeCount === 1 ? "attivo" : "attivi")}` : undefined}
            open={p.ui.filtersOpen}
            onToggle={() => p.onUi({ filtersOpen: !p.ui.filtersOpen })}
          >
            <FiltersPanel
              more={p.ui.moreFilters}
              onMore={(moreFilters) => p.onUi({ moreFilters })}
              filters={p.filters}
              onChange={p.onFilters}
              indexSource={p.filterIndexSource}
              weatherReady={p.weatherState === "ok"}
              stats={p.filterStats}
              species={p.selected}
              lowered={p.filterLowered}
              forestArea={p.forestArea}
            />
          </Section>

          <Section
            title={t("Giorni passati e report")}
            hint={t("la mappa di una data, dati da scaricare")}
            note={p.sim.day ? t("giorno passato") : undefined}
            open={p.ui.simOpen}
            onToggle={() => p.onUi({ simOpen: !p.ui.simOpen })}
          >
            <SimPanel {...p.sim} />
          </Section>

          <Section
            title={t("Aspetto della mappa")}
            hint={t("sfondo, simboli, opacità, 3D")}
            open={p.ui.viewOpen}
            onToggle={() => p.onUi({ viewOpen: !p.ui.viewOpen })}
          >
            <Select label={t("Sfondo")} value={p.basemap} options={basemapOptions} onChange={p.onBasemap} />
            <Toggle
              checked={p.showZones}
              onChange={p.onShowZones}
              label={t("Zone note dei cercatori")}
              note={`${p.zonesCount}`}
              icon={<i className="zone-ring" />}
            />
            <Toggle
              checked={p.showSightings}
              onChange={p.onShowSightings}
              label={t("Avvistamenti GBIF")}
              note={`${p.sightingsCount}`}
              icon={<i className="sighting-dot" />}
            />
            <Toggle checked={p.terrain3d} onChange={p.onTerrain3d} label={t("Rilievo 3D")} />
            <Toggle checked={p.columns} onChange={p.onColumns} label={t("Colonne 3D")} />
            <label className="slider">
              <span>{t("Opacità")}</span>
              <input
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={p.opacity}
                onChange={(e) => p.onOpacity(Number(e.target.value))}
                aria-label={t("Opacità del livello")}
              />
              <span className="slider-val">{Math.round(p.opacity * 100)}%</span>
            </label>
          </Section>

          <Section
            title={t("Dati e affidabilità")}
            hint={t("verifica del modello, meteo da vicino")}
            open={p.ui.dataOpen}
            onToggle={() => p.onUi({ dataOpen: !p.ui.dataOpen })}
          >
            {p.validation && (
              <div
                className="validation"
                title={t("Quanto l'indice di habitat distingue le celle con avvistamenti GBIF dalle altre celle dello stesso ambiente, bosco o prato (0,5 = come il caso, 1 = perfetto).")}
              >
                <span className="validation-auc">
                  AUC {p.validation.auc.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span>
                  {t("affidabilità {q}: verifica dell'habitat su {n} celle con avvistamenti", { q: t(aucWord(p.validation.auc)), n: p.validation.presenceCells })}
                </span>
              </div>
            )}
            {p.weatherState === "ok" && p.zone ? <ZoneWeather {...p.zone} /> : <p className="fineprint">{t("Il meteo preciso da vicino non c'è nel simulatore e con il meteo di riserva.")}</p>}
          </Section>
          </div>

          <footer className="sidebar-foot">
            <WeatherStatus state={p.weatherState} error={p.weatherError} time={p.weatherTime} note={p.weatherNote} backup={p.weatherBackup} missingDays={p.weatherMissingDays} computing={p.forecastPending} refine={p.weatherRefine} />
            <InstallButton />
            <p className="fineprint">
              {t(
                "Indice sperimentale su {n} celle di bosco e di prato: non garantisce i funghi. Fai controllare il raccolto all'ispettorato micologico ASL.",
                { n: p.cellCount.toLocaleString(loc) },
              )}
            </p>
          </footer>
        </div>
      </div>
    </aside>
  );
}

function Section({ title, hint, note, open, onToggle, children }: { title: string; /** Cosa c'è dentro: si legge senza aprire. */ hint: string; note?: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <section className={`acc${open ? " is-open" : ""}`}>
      {/* un titolo vero: chi usa un lettore di schermo salta da una sezione all'altra */}
      <div role="heading" aria-level={2}>
        <button className="acc-head" onClick={onToggle} aria-expanded={open}>
          <span>
            {title}
            {note && <b className="acc-note">{note}</b>}
            {!open && <small className="acc-hint">{hint}</small>}
          </span>
          <Chevron up={open} />
        </button>
      </div>
      {open && <div className="acc-body">{children}</div>}
    </section>
  );
}

/** Primo giorno accettato dal simulatore (lo stesso controllo è sul server). */
const SIM_FIRST_DAY = "2022-03-15";

function SimPanel({ day, state, today, onDay, canReport, onReport }: SimProps) {
  const { t, loc } = useI18n();
  const yesterday = today ? new Date(Date.parse(today + "T12:00:00Z") - 86400000).toISOString().slice(0, 10) : "";
  const label = (iso: string) =>
    new Intl.DateTimeFormat(loc, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso + "T12:00:00Z"));
  return (
    <div className="sim">
      <p className="fineprint">
        {t("Scegli un giorno passato: la mappa mostra la previsione ricalcolata con il meteo di allora.")}{" "}
        {t("Il meteo dei giorni passati è più grezzo di quello di oggi (un punto ogni 35 km circa): guarda le zone, non la singola cella.")}
      </p>
      <label className="sim-day">
        <span>{t("Giorno")}</span>
        <input
          type="date"
          min={SIM_FIRST_DAY}
          max={yesterday}
          value={day ?? ""}
          onChange={(e) => {
            const v = e.target.value;
            if (v && v >= SIM_FIRST_DAY && v <= yesterday) onDay(v);
          }}
        />
      </label>
      {day && state === "loading" && <div className="status is-loading">{t("Scarico il meteo del {d}…", { d: label(day) })}</div>}
      {day && state === "error" && <div className="status is-error">{t("Meteo di quel giorno non disponibile: riprova tra un minuto.")}</div>}
      {day && state === "ok" && <div className="status is-ok">{t("Mappa al {d}, con il meteo di allora", { d: label(day) })}</div>}
      {day && (
        <button className="link-btn" onClick={() => onDay(null)}>
          {t("Torna a oggi")}
        </button>
      )}
      <div className="sim-report">
        <button className="install-btn is-ghost" disabled={!canReport} onClick={() => onReport("html")}
          title={t("Pagina da leggere, stampare o salvare in PDF: superficie favorevole, pioggia, zone note")}>
          {t("Scarica il report")}
        </button>
        <button className="link-btn" disabled={!canReport} onClick={() => onReport("csv")}
          title={t("L'indice di ogni cella per ogni giorno della linea del tempo")}>
          {t("Dati delle celle (CSV)")}
        </button>
      </div>
    </div>
  );
}

function WeatherStatus({
  state,
  error,
  time,
  note,
  backup,
  missingDays,
  computing,
  refine,
}: {
  state: Props["weatherState"];
  error?: string;
  time?: string;
  note?: string;
  backup?: boolean;
  missingDays?: number;
  computing: boolean;
  refine?: Props["weatherRefine"];
}) {
  const { t, loc } = useI18n();
  if (state === "loading") return <div className="status is-loading">{t("Scarico pioggia e temperature…")}</div>;
  if (state === "ok" && computing) return <div className="status is-loading">{t("Calcolo la previsione…")}</div>;
  // fonti di riserva: il messaggio si compone qui per poterlo tradurre
  const missing = missingDays ? ` ${t("Manca ancora la pioggia di {n} giorni: nella mappa vale zero.", { n: missingDays })}` : "";
  if (state === "ok" && backup)
    return (
      <div className="status is-warn">
        {t("Meteo di riserva: Open-Meteo non risponde. Giorni passati da NASA POWER, previsione da MET Norway, un punto ogni 35 km circa. Tende a mostrare meno zone favorevoli. Di oggi la pioggia conta solo le ore che restano e le temperature sono quelle di domani.")}
        {missing}
        {refine === "busy" && ` ${t("Intanto riprovo col meteo preciso…")}`}
      </div>
    );
  // lettura generica: discreta, la mappa si usa già; il meteo preciso la sostituisce da solo
  if (state === "ok" && refine === "busy")
    return (
      <div className="status is-loading" title={t("La mappa usa un meteo più generico (un punto ogni 35 km circa) finché arriva quello preciso.")}>
        {t("Meteo generico, sto affinando…")}
      </div>
    );
  if (state === "ok" && refine === "failed")
    return (
      <div className="status is-warn">
        {t("Meteo generico: quello preciso non è arrivato, riprova più tardi.")}
        {note && ` ${t(note)}`}
      </div>
    );
  if (state === "ok" && note)
    return (
      <div className="status is-warn">
        {missing ? t("Meteo di riserva: NASA POWER, più grezzo; tende a mostrare meno zone favorevoli.") : t(note)}
        {missing}
      </div>
    );
  if (state === "error")
    return (
      <div className="status is-error" title={error}>
        {t("Meteo non disponibile: mostro solo l'habitat.")}
      </div>
    );
  const d = time ? new Date(time) : null;
  return (
    <div className="status is-ok">
      {t("Meteo Open-Meteo")}
      {d ? ` · ${d.toLocaleString(loc, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : ""}
    </div>
  );
}

/** Meteo preciso della zona inquadrata: parte da solo avvicinandosi, qui si legge a che punto è. */
function ZoneWeather({ state, km }: NonNullable<Props["zone"]>) {
  const { t } = useI18n();
  if (state === "loading") return <div className="status is-loading">{t("Carico il meteo preciso della zona…")}</div>;
  if (state === "on") return <div className="status is-ok">{t("Meteo preciso attivo: un punto ogni {km} km circa", { km })}</div>;
  if (state === "error") return <div className="status is-error">{t("Meteo preciso non disponibile ora: resta quello di base")}</div>;
  return <p className="fineprint">{t("Avvicina la mappa: il meteo diventa più preciso da solo.")}</p>;
}

function Toggle({ checked, onChange, label, note, icon }: { checked: boolean; onChange: (v: boolean) => void; label: string; note?: string; icon?: ReactNode }) {
  return (
    <label className="toggle">
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle-track" aria-hidden />
      <span className="toggle-label">
        {icon}
        {label}
      </span>
      {note && <span className="toggle-note">{note}</span>}
    </label>
  );
}

/** Classi della Carta dei boschi (prati e "altro" vengono da altre fonti e non sono nella carta). */
const MAP_FOREST_CLASSES = FOREST_CLASSES.filter((c) => c !== "prateria" && c !== "altro");

/** Stato di un pulsante della legenda dei boschi mentre un gruppo o una classe è isolato. */
const isolateState = (isolate: number | null, key: number, group?: number) =>
  isolate === null ? "" : isolate === key || (group !== undefined && isolate === group) ? "is-on" : "is-dim";

/**
 * La legenda dei boschi a pannello ridotto (sul telefono il pulsante Boschi non apre il pannello): i colori in
 * una striscia da scorrere, nell'ordine della legenda; un tocco isola il tipo di bosco, il nome intero e gli
 * alberi sono nel pannello aperto.
 */
function ForestStrip({ isolate, onIsolate }: { isolate: number | null; onIsolate: (i: number | null) => void }) {
  const { t } = useI18n();
  const classes = FOREST_GROUPS.flatMap((g, gi) => MAP_FOREST_CLASSES.filter((c) => FOREST_INFO[c].group === g.id).map((c) => [c, gi] as const));
  return (
    <ul className="forest-strip" aria-label={t("Tipi di bosco")}>
      {classes.map(([c, gi]) => {
        const key = isolateKeyOfClass(c);
        return (
          <li key={c}>
            <button
              className={isolateState(isolate, key, gi)}
              aria-pressed={isolate === key}
              title={t(FOREST_INFO[c].trees)}
              onClick={() => onIsolate(isolate === key ? null : key)}
            >
              <i style={{ background: FOREST_INFO[c].color }} />
              {t(FOREST_INFO[c].label)}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Legenda della Carta dei boschi: le classi raggruppate come nei filtri, ognuna con gli alberi che la formano
 * (richiesta: riconoscere castagno, tiglio, frassino…). Un clic isola una classe o un gruppo.
 */
function ForestLegend({ isolate, onIsolate }: { isolate: number | null; onIsolate: (i: number | null) => void }) {
  const { t } = useI18n();
  const toggle = (key: number) => onIsolate(isolate === key ? null : key);
  const state = (key: number, group?: number) => isolateState(isolate, key, group);
  return (
    <ul className="legend-forest">
      {FOREST_GROUPS.map((g, gi) => {
        const classes = MAP_FOREST_CLASSES.filter((c) => FOREST_INFO[c].group === g.id);
        const many = classes.length > 1;
        return (
          <Fragment key={g.id}>
            {many && (
              <li className="legend-forest-group">
                <button className={state(gi)} aria-pressed={isolate === gi} onClick={() => toggle(gi)}>
                  {t(g.label)}
                </button>
              </li>
            )}
            {classes.map((c) => {
              const key = isolateKeyOfClass(c);
              return (
                <li key={c} className={many ? "is-indent" : undefined}>
                  <button className={state(key, many ? gi : undefined)} aria-pressed={isolate === key} onClick={() => toggle(key)}>
                    <i style={{ background: FOREST_INFO[c].color }} />
                    <span>
                      {t(FOREST_INFO[c].label)}
                      <small>{t(FOREST_INFO[c].trees)}</small>
                    </span>
                  </button>
                </li>
              );
            })}
          </Fragment>
        );
      })}
      <li className="legend-hint">
        <span className="legend-glow" style={{ background: `linear-gradient(90deg, ${GLOW_STOPS.map((s) => s.color).join(", ")})` }} aria-hidden />
        {t("Le zone schiarite sono quelle di fruttificazione del giorno, più chiare dove la previsione è più alta.")}
      </li>
      <li className="legend-hint">{isolate === null ? t("Clicca un bosco o un gruppo per isolarlo") : t("Clicca di nuovo per vederli tutti")}</li>
    </ul>
  );
}

export function Legend({
  layer,
  isolate,
  onIsolate,
  opacity,
}: {
  layer: LayerDef;
  isolate: number | null;
  onIsolate: (i: number | null) => void;
  opacity: number;
}) {
  const { t } = useI18n();
  if (layer.id === "forest") return <ForestLegend isolate={isolate} onIsolate={onIsolate} />;
  if (layer.kind === "categorical") {
    return (
      <ul className="legend-cat">
        {FOREST_GROUPS.map((g, i) => (
          <li key={g.id}>
            <button className={isolate === i ? "is-on" : isolate !== null ? "is-dim" : ""} onClick={() => onIsolate(isolate === i ? null : i)}>
              <i style={{ background: g.color }} />
              {t(g.label)}
            </button>
          </li>
        ))}
        <li className="legend-hint">{isolate === null ? t("Clicca una voce per isolarla") : t("Clicca di nuovo per vederle tutte")}</li>
      </ul>
    );
  }
  const lo = layer.stops[0].value;
  const hi = layer.stops[layer.stops.length - 1].value;
  const isIndex = layer.id === "forecast" || layer.id === "habitat";
  if (isIndex) {
    // le stesse cinque classi dei filtri, della lista e del report, con i loro limiti
    const classes = [...INDEX_CLASSES].reverse();
    return (
      <div className="legend">
        <div className="legend-bar" style={{ background: layerGradient(layer, opacity) }} />
        <ul className="legend-classes">
          {classes.map((c, k) => {
            const top = k + 1 < classes.length ? Math.round(classes[k + 1].min * 100) - 1 : 100;
            return (
              <li key={c.label} style={{ flexGrow: top + 1 - Math.round(c.min * 100) }}>
                <b>{t(c.label.toLowerCase())}</b>
                <span>
                  {Math.round(c.min * 100)}–{top}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="fineprint">{t("Indice da 0 a 100: più è alto, più le condizioni sono favorevoli. Non è una percentuale di riuscita.")}</p>
      </div>
    );
  }
  const ticks = [0, 1 / 3, 2 / 3, 1].map((f) => ({ v: lo + f * (hi - lo), t: layer.format(lo + f * (hi - lo)) }));
  return (
    <div className="legend">
      <div className="legend-bar" style={{ background: layerGradient(layer, opacity) }} />
      <div className="legend-ticks">
        {ticks.map((tk, i) => (
          <span key={i} style={{ left: `${((tk.v - lo) / (hi - lo)) * 100}%` }} className={i === 0 ? "is-first" : i === ticks.length - 1 ? "is-last" : ""}>
            {tk.t}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Le due specie da confrontare e cosa vuol dire ogni colore, con i km² del giorno. */
function CompareLegend({ layer, ids, km2, onPick }: { layer: LayerDef; ids: string[]; km2: number[] | null; onPick: (ids: string[]) => void }) {
  const { t, loc } = useI18n();
  const options = (other: string): SelectOption<string>[] =>
    GROUPS.flatMap((g) => SPECIES.filter((s) => s.group === g.id && s.id !== other).map((s) => ({ value: s.id, label: t(s.name), hint: s.scientific, group: g.label })));
  const names = ids.map((id) => t(speciesById(id).name));
  const rows = [t("Meglio: {s}", { s: names[0] }), t("Simili: meno di 10 punti di differenza"), t("Meglio: {s}", { s: names[1] })];
  return (
    <div className="compare">
      <Select label={t("Prima specie")} value={ids[0]} options={options(ids[1])} onChange={(id) => onPick([id, ids[1]])} />
      <Select label={t("Seconda specie")} value={ids[1]} options={options(ids[0])} onChange={(id) => onPick([ids[0], id])} />
      <ul className="compare-rows">
        {rows.map((r, k) => (
          <li key={k}>
            <i style={{ background: layer.stops[k].color }} />
            <span>{r}</span>
            <b>{km2 ? `${Math.round(km2[k]).toLocaleString(loc)} km²` : "…"}</b>
          </li>
        ))}
      </ul>
      <p className="fineprint">
        {t("Vuota dove tutte e due hanno un indice scarso (sotto 15) o fuori dai filtri. Dice dove le condizioni sono migliori, non quale fungo hai trovato.")}
      </p>
    </div>
  );
}

export function EyeOff() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden>
      <path d="M2 8s2.3-4.5 6-4.5S14 8 14 8s-2.3 4.5-6 4.5S2 8 2 8Z" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="8" cy="8" r="1.9" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M2.5 13.5 13.5 2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function Eye() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden>
      <path d="M2 8s2.3-4.5 6-4.5S14 8 14 8s-2.3 4.5-6 4.5S2 8 2 8Z" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="8" cy="8" r="1.9" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}
