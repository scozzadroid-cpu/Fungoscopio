"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { DEFAULT_REGION, REGIONS, TIMELINE_FROM, TIMELINE_TO } from "@/lib/regions";
import { SPECIES, speciesById, type SpeciesGroupId } from "@/lib/species";
import { AUTO_PICK_IDS, inSeason, sameSelection, seasonalSelection, selectionName } from "@/lib/selection";
import { knownZones, watchedZones } from "@/lib/bestZones";
import { compareClasses, comparePair } from "@/lib/compare";
import { layerById, type LayerId } from "@/lib/layers";
import { FOREST_GROUPS, forestGroupIndex, type ForestClass } from "@/lib/forest";
import type { ForestArea } from "./ForestPicker";
import {
  habitatIndex,
  interpolateWeather,
  meanTemp7,
  prepareCells,
  rainSum,
  type Cells,
} from "@/lib/model";
import type { CellsFile, SightingsFile, WeatherPayload, ZonesFile } from "@/lib/types";
import { validateHabitat } from "@/lib/validation";
import { AUTO_LOWER_INDEX, DEFAULT_FILTERS, FOREST_PART, MIN_SHOWN_CELLS, NO_FILTERS, canAutoLower, filterMask, type Filters } from "@/lib/filters";
import { filterParts } from "@/lib/filterText";
import { isolateKeyOfClass } from "./forestTiles";
import type { Place } from "@/lib/places";
import type { Basemap, HoverInfo, MapTarget, SightingPoint } from "./MapView";
import Sidebar from "./Sidebar";
import Logo from "./Logo";
import { useI18n } from "@/lib/i18n";
import { usePersistentState } from "./usePersistentState";
import { MOBILE_QUERY, useIsMobile } from "./useIsMobile";
import { longDate } from "./Timeline";
import Timeline from "./Timeline";
import CellPanel from "./CellPanel";
import HoverCard from "./HoverCard";
import SpeciesSheet from "./SpeciesSheet";
import AboutSheet from "./AboutSheet";
import TipsSheet from "./TipsSheet";
import ZoneSheet from "./ZoneSheet";
import LookalikesSheet, { type LookalikesView } from "./LookalikesSheet";
import type { Answers } from "@/lib/idkey";
import { OpenPairContext } from "./LookalikeMark";
import type { LookalikePair } from "@/lib/lookalikes";
import { rebaseToday, savedWeather, saveWeather, todayInRome } from "@/lib/weatherFallback";
import { ZONE_KEEP, ZONE_MIN_ZOOM, gridBbox, refineWeather, zoneCovered, zoneGrid, zoneQuery, type Bbox } from "@/lib/zoneWeather";
import ToxicSheet from "./ToxicSheet";
import PlaceSearch from "./PlaceSearch";
import PlaceCard from "./PlaceCard";
import Toolbar from "./Toolbar";
import LegendPill, { useTimelineTop } from "./LegendPill";
import MapLegend from "./MapLegend";
import Tour, { tourSeen } from "./Tour";
import SafetyNotice from "./SafetyNotice";
import SlowNotice, { useSlow } from "./SlowNotice";
import Tips from "./Tips";
import { useForecast } from "./useForecast";
import { useFreshVersion } from "./useFreshVersion";
import { hasLayers } from "./useLayer";
import { downloadText, reportCsv, reportHtml, reportName, type ReportInput } from "@/lib/report";

/** Se il meteo preciso non arriva entro questo tempo, si chiede anche la lettura generica. */
const QUICK_AFTER_MS = 1500;
/** Tentativi per il meteo preciso: più lunghi se intanto la mappa ha già un meteo (generico o salvato). */
const PRECISE_TRIES = 3;
const PRECISE_TRIES_SHOWN = 5;
/** Un'app lasciata aperta richiede il meteo quando cambia il giorno e, tornando in primo piano, dopo questo tempo. */
const WEATHER_AGE_MS = 3 * 3600000;

const MapView = dynamic(() => import("./MapView"), { ssr: false });

/** Superficie media di una cella H3 di risoluzione 8, in km². */
export const CELL_AREA_KM2 = 0.737;
export const FAVORABLE = 0.55;
/** Sotto questa parte di territorio le condizioni del giorno si dicono scarse. */
const SCARCE = 0.01;

type Load<T> = { status: "loading" } | { status: "ok"; data: T } | { status: "error"; error: string };

/** Pagina aperta sopra la mappa; `back` è quella da cui si è arrivati, che torna alla chiusura. */
type Sheet = (
  | { kind: "species"; id: string }
  | { kind: "about" }
  | { kind: "tips" }
  | { kind: "lookalikes"; group: SpeciesGroupId; pair?: string; view?: LookalikesView }
  | { kind: "toxic"; focus?: string }
  | { kind: "zone"; id: number }
) & { back?: Sheet };

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    let detail = "";
    try {
      detail = (await res.json()).error ?? "";
    } catch {}
    throw new Error(detail || `HTTP ${res.status}`);
  }
  return res.json();
}

/** Il report è in italiano: riempie solo i segnaposto. */
const fillIt = (s: string, v?: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v?.[k] ?? ""));

export default function App() {
  const { t, loc } = useI18n();
  useFreshVersion();
  const region = REGIONS[DEFAULT_REGION];
  const [cellsLoad, setCellsLoad] = useState<Load<{ cells: Cells; boundary: GeoJSON.Geometry }>>({ status: "loading" });
  const [weatherLoad, setWeatherLoad] = useState<Load<WeatherPayload>>({ status: "loading" });
  /** Lettura generica sulla mappa: "busy" mentre arriva quella precisa, "failed" se non è arrivata. */
  const [refine, setRefine] = useState<"busy" | "failed" | null>(null);
  const [sightingsFile, setSightingsFile] = useState<SightingsFile | null>(null);
  const [zonesFile, setZonesFile] = useState<ZonesFile | null>(null);
  const [showZones, setShowZones] = useState(true);

  // la data esiste solo nel browser: il server parte da tutte le commestibili, poi si tengono quelle di stagione
  const [today, setToday] = useState<string | null>(null);
  // Simulatore: un giorno passato al posto di oggi. La stagione delle specie segue il giorno mostrato.
  const [simDay, setSimDay] = useState<string | null>(null);
  const refDay = simDay ?? today;
  const seasonal = useMemo(() => (refDay ? seasonalSelection(refDay) : AUTO_PICK_IDS), [refDay]);
  const [picked, setPicked] = useState<string[]>(AUTO_PICK_IDS);
  useEffect(() => {
    const d = todayInRome();
    setToday(d);
    setPicked(seasonalSelection(d));
  }, []);
  /** Cresce quando il meteo va richiesto di nuovo. */
  const [weatherRound, setWeatherRound] = useState(0);
  const [layerId, setLayerId] = useState<LayerId>("forecast");
  const [dayOffset, setDayOffset] = useState(0);
  const [isolate, setIsolate] = useState<number | null>(null);
  const [showSightings, setShowSightings] = useState(true);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [terrain3d, setTerrain3d] = useState(false);
  const [columns, setColumns] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  // punto toccato sulla mappa dentro la zona scelta: Google Maps apre lì, non al centro dell'esagono
  const [selectedPoint, setSelectedPoint] = useState<{ lon: number; lat: number } | null>(null);
  const [hover, setHover] = useState<HoverInfo>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  // le risposte della chiave passo passo dei Falsi amici restano finché la pagina è aperta
  const [keyAnswers, setKeyAnswers] = useState<Answers>({});
  const [panelOpen, setPanelOpen] = useState(true);
  const [place, setPlace] = useState<Place | null>(null);
  const [placeOpen, setPlaceOpen] = useState(false);
  const [view, setView] = useState<MapTarget | null>(null);
  const [tour, setTour] = useState<"ask" | "steps" | null>(null);
  const beforeTour = useRef<{ collapsed: boolean; sidebarHidden: boolean; days: "open" | "compact" | "hidden"; legend: boolean | null } | null>(null);
  const isMobile = useIsMobile();
  const [ui, setUi] = usePersistentState(
    "fungoscopio-ui",
    {
      sidebarHidden: false,
      collapsed: false,
      // sezioni del pannello e dettagli: chiusi alla prima visita, poi restano come li si lascia
      zonesOpen: false,
      dataOpen: false,
      moreFilters: false,
      details: false,
      viewOpen: false,
      filtersOpen: false,
      simOpen: false,
      days: "open" as "open" | "compact" | "hidden",
      focus: false,
      basemap: "dark" as Basemap,
      opacity: 0.9,
      // null finché non la si apre: all'inizio la mappa resta libera
      legend: null as boolean | null,
    },
    // al primo avvio su telefono la mappa deve restare libera: pannello ridotto (giorni e meteo restano visibili)
    () => (window.matchMedia(MOBILE_QUERY).matches ? { collapsed: true } : {}),
  );

  // link diretto con tutte le sezioni aperte, per esempio per chi fa ricerca: #completo
  useEffect(() => {
    if (window.location.hash === "#completo")
      setUi({ collapsed: false, filtersOpen: true, moreFilters: true, zonesOpen: true, simOpen: true, viewOpen: true, dataOpen: true, details: true });
  }, [setUi]);

  // H nasconde/mostra tutti i pannelli
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key.toLowerCase() !== "h" || e.ctrlKey || e.metaKey || e.altKey || t.closest("input, textarea, [contenteditable]")) return;
      // con una scheda aperta sparirebbero i pannelli sotto, senza che si veda
      if (e.defaultPrevented || hasLayers()) return;
      setUi({ focus: !ui.focus });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ui.focus, setUi]);

  // i colori del contorno al neon cambiano in qualche minuto: ogni pannello che compare
  // si allinea allo stesso punto del ciclo degli altri invece di ripartire dal primo colore
  useEffect(() => {
    const sync = (root: Document | Element) => {
      const list = root instanceof Element ? root.getAnimations({ subtree: true }) : root.getAnimations();
      for (const a of list)
        if (a instanceof CSSAnimation && a.animationName === "neon-shift" && a.startTime !== 0) a.startTime = 0;
    };
    const onStart = (e: AnimationEvent) => {
      if (e.animationName === "neon-shift") sync(e.target as Element);
    };
    sync(document);
    document.addEventListener("animationstart", onStart);
    return () => document.removeEventListener("animationstart", onStart);
  }, []);

  // app installabile e utilizzabile con poco segnale (solo in produzione, per non intralciare lo sviluppo)
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  useEffect(() => {
    const base = `/data/${region.id}`;
    Promise.all([getJson<CellsFile>(`${base}/cells.json`), getJson<GeoJSON.FeatureCollection>(`${base}/boundary.geojson`)])
      .then(([file, boundary]) =>
        setCellsLoad({ status: "ok", data: { cells: prepareCells(file), boundary: boundary.features[0].geometry } }),
      )
      .catch((e) => setCellsLoad({ status: "error", error: String(e.message ?? e) }));
    getJson<SightingsFile>(`${base}/sightings.json`).then(setSightingsFile).catch(() => setSightingsFile(null));
    getJson<ZonesFile>(`${base}/zones.json`).then(setZonesFile).catch(() => setZonesFile(null));
  }, [region.id]);

  // il meteo di oggi già sulla mappa, per quando lo si richiede con l'app aperta da ore
  const liveWeather = useRef<WeatherPayload | null>(null);
  useEffect(() => {
    liveWeather.current = weatherLoad.status === "ok" ? weatherLoad.data : null;
  }, [weatherLoad]);

  useEffect(() => {
    // Il meteo preciso (archivio di Open-Meteo, 60 giorni per ogni nodo) può metterci un minuto quando non è in
    // cache. Se non arriva subito si chiede anche una lettura generica (griglia larga, un paio di secondi) e la mappa
    // si disegna con quella; il preciso la sostituisce appena arriva, senza bloccare niente. Open-Meteo ogni tanto
    // rifiuta una richiesta: si riprova, più a lungo se intanto c'è già qualcosa da mostrare; se non c'è niente,
    // l'ultima copia salvata nel browser (senza, resta solo l'habitat).
    let alive = true;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let precise = false;
    // a una nuova richiesta resta in vista il meteo di prima, con "oggi" sul giorno giusto
    const before = liveWeather.current?.region === region.id ? liveWeather.current : null;
    const held = before && rebaseToday(before);
    let shown = !!held;
    if (held) setWeatherLoad({ status: "ok", data: held });
    else setWeatherLoad({ status: "loading" });
    setRefine(held?.quick ? "busy" : null);
    // al posto delle fonti di riserva, una copia precisa salvata da meno di due giorni è migliore
    const orSaved = (w: WeatherPayload) => {
      const kept = w.backup ? savedWeather(region.id) : null;
      const recent = kept && Date.now() - Date.parse(kept.generatedAt) < 2 * 86400000;
      return (recent && rebaseToday(kept, "Open-Meteo non risponde")) || w;
    };
    const loadQuick = () =>
      getJson<WeatherPayload>(`/api/weather?region=${region.id}&quick=1`)
        .then((data) => {
          const w = rebaseToday(data);
          if (!alive || precise || !w) return;
          shown = true;
          setRefine("busy");
          setWeatherLoad({ status: "ok", data: orSaved(w) });
        })
        .catch(() => {});
    const quickTimer = held && !held.quick ? undefined : setTimeout(loadQuick, QUICK_AFTER_MS);
    const loadWeather = (attempt: number) =>
      getJson<WeatherPayload>(`/api/weather?region=${region.id}`)
        .then((data) => {
          if (!alive) return;
          // una copia arrivata dalla cache (CDN o service worker) può essere di ieri: "oggi" va riallineato
          const w = rebaseToday(data);
          if (!w) throw new Error("Meteo scaduto");
          // la riserva si mostra, ma il meteo preciso si richiede ancora
          if (w.backup) {
            if (!shown) {
              shown = true;
              setRefine("busy");
              setWeatherLoad({ status: "ok", data: orSaved(w) });
            }
            throw new Error("Meteo di riserva");
          }
          precise = true;
          clearTimeout(quickTimer);
          saveWeather(region.id, w);
          setRefine(null);
          setWeatherLoad({ status: "ok", data: w });
        })
        .catch((e) => {
          if (!alive) return;
          if (!shown) {
            const kept = savedWeather(region.id);
            const saved = kept && rebaseToday(kept, "Open-Meteo non risponde");
            // una volta sola: a ogni nuovo oggetto la previsione si ricalcolerebbe
            if (saved) {
              shown = true;
              setWeatherLoad({ status: "ok", data: saved });
            }
          }
          const tries = shown ? PRECISE_TRIES_SHOWN : PRECISE_TRIES;
          if (attempt < tries - 1) retry = setTimeout(() => loadWeather(attempt + 1), (shown ? 15000 : 5000) * (attempt + 1));
          else if (shown) setRefine((r) => (r ? "failed" : r));
          else setWeatherLoad({ status: "error", error: String(e.message ?? e) });
        });
    loadWeather(0);
    return () => {
      alive = false;
      clearTimeout(retry);
      clearTimeout(quickTimer);
    };
  }, [region.id, weatherRound]);

  // Un'app lasciata aperta oltre la mezzanotte: cambia "oggi", e con lui le specie di stagione se erano quelle scelte
  // da sola. Il giorno guardato resta lo stesso, a meno che non fosse proprio "oggi".
  const loadedAt = useRef(0);
  useEffect(() => {
    loadedAt.current = Date.now();
  }, [weatherRound]);
  useEffect(() => {
    if (!today) return;
    const check = () => {
      if (document.visibilityState !== "visible") return;
      const now = todayInRome();
      if (now !== today) {
        const passed = Math.round((Date.parse(now) - Date.parse(today)) / 86400000);
        if (!simDay) {
          setPicked((p) => (sameSelection(p, seasonalSelection(today)) ? seasonalSelection(now) : p));
          setDayOffset((d) => (d === 0 ? 0 : d - passed));
        }
        setToday(now);
      } else if (Date.now() - loadedAt.current < WEATHER_AGE_MS) return;
      setWeatherRound((n) => n + 1);
    };
    const timer = setInterval(check, 60000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [today, simDay]);

  const cells = cellsLoad.status === "ok" ? cellsLoad.data.cells : null;

  // Simulatore: un giorno passato al posto di oggi, con il meteo osservato allora (archivio di Open-Meteo)
  const [simLoad, setSimLoad] = useState<Load<WeatherPayload>>({ status: "loading" });
  useEffect(() => {
    if (!simDay) return;
    let alive = true;
    setSimLoad({ status: "loading" });
    const load = (attempt: number) =>
      getJson<WeatherPayload>(`/api/weather?region=${region.id}&date=${simDay}`)
        .then((data) => alive && setSimLoad({ status: "ok", data }))
        .catch((e) => {
          if (!alive) return;
          // un 429 di Open-Meteo passa in un minuto: un secondo tentativo, poi l'errore
          if (attempt === 0) setTimeout(() => alive && load(1), 20000);
          else setSimLoad({ status: "error", error: String(e.message ?? e) });
        });
    load(0);
    return () => {
      alive = false;
    };
  }, [simDay, region.id]);

  // il simbolo del sosia mortale, ovunque sia, apre il confronto completo nei Falsi amici
  const openPair = useCallback((p: LookalikePair) => setSheet({ kind: "lookalikes", group: p.group, pair: p.id }), []);

  // al primo avvio, quando la mappa è pronta, si propone il tour (saltabile)
  // a ogni apertura l'avviso del micologo; il tour, la prima volta, arriva dopo averlo chiuso
  const [notice, setNotice] = useState(true);
  // link diretti alle guide (per mail e messaggi): #falsi-amici, #prove, #chiave, #funghi-tossici, #come-cercarli.
  // Chi arriva da un link vede l'avviso del micologo e poi la pagina, senza il tour.
  const fromLink = useRef(false);
  useEffect(() => {
    const h = window.location.hash.slice(1);
    const views: Record<string, LookalikesView> = { "falsi-amici": "coppie", prove: "prove", chiave: "chiave" };
    if (views[h]) setSheet({ kind: "lookalikes", group: species[0].group, view: views[h] });
    else if (h === "funghi-tossici") setSheet({ kind: "toxic" });
    else if (h === "come-cercarli") setSheet({ kind: "tips" });
    else return;
    fromLink.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (cells && !notice && !tourSeen() && !fromLink.current) setTour("ask");
  }, [cells, notice]);
  // finché il giorno simulato non è arrivato (o se non arriva) resta la mappa di oggi con la sua barra del meteo:
  // l'avanzamento e l'eventuale errore si leggono nel pannello del simulatore
  const activeLoad = simDay && simLoad.status === "ok" ? simLoad : weatherLoad;
  const weather = activeLoad.status === "ok" ? activeLoad.data : null;

  const baseCw = useMemo(() => (cells && weather ? interpolateWeather(cells, weather) : null), [cells, weather]);

  // meteo di dettaglio: zone scaricate a richiesta (nodi doppi) e sovrapposte al meteo di base. Un tasto e non un
  // aggiornamento a ogni spostamento: ogni zona costa chiamate a Open-Meteo e un nuovo calcolo della previsione,
  // e la mappa non deve cambiare sotto le dita mentre si esplora.
  const [viewport, setViewport] = useState<{ bbox: Bbox; zoom: number } | null>(null);
  const [detail, setDetail] = useState<WeatherPayload[]>([]);
  const [detailState, setDetailState] = useState<"idle" | "loading" | "error">("idle");
  // Stessa finestra di giorni = stessa "famiglia": il meteo preciso che sostituisce la lettura generica non cancella
  // le zone di dettaglio, e la previsione già sulla mappa resta visibile finché arriva quella nuova.
  const weatherSpan = weather ? `${weather.dates[0]}|${weather.dates.length}|${weather.todayIndex}` : "";
  const weatherFamily = useMemo(() => ({ span: weatherSpan }), [weatherSpan]);
  useEffect(() => {
    // un meteo di base con un'altra finestra di giorni: le zone di prima non servono più
    setDetail([]);
    setDetailState("idle");
  }, [weatherSpan]);
  const cw = useMemo(() => (cells && baseCw ? refineWeather(baseCw, cells, detail) : baseCw), [cells, baseCw, detail]);
  const wantedZone = useMemo(
    // con la lettura generica la griglia è larga: il dettaglio si calcola sulla griglia del meteo preciso
    () => (weather && !weather.quick && !weather.past && viewport && viewport.zoom >= ZONE_MIN_ZOOM ? zoneGrid(weather.grid, viewport.bbox, region.bbox) : null),
    [weather, viewport, region.bbox],
  );
  const detailMode = !wantedZone ? "far" : zoneCovered(wantedZone, detail) ? "covered" : "ready";
  const detailBoxes = useMemo(() => detail.map((z) => gridBbox(z.grid)), [detail]);
  const refineHere = useCallback(async () => {
    if (!wantedZone || detailState === "loading") return;
    setDetailState("loading");
    try {
      const z = await getJson<WeatherPayload>(`/api/weather/zone?${zoneQuery(region.id, wantedZone)}`);
      setDetail((prev) => [...prev, z].slice(-ZONE_KEEP));
      setDetailState("idle");
    } catch {
      setDetailState("error");
    }
  }, [wantedZone, detailState, region.id]);
  const resetDetail = useCallback(() => {
    setDetail([]);
    setDetailState("idle");
  }, []);

  // finestra temporale [from, to] in indici dei giorni meteo
  const from = cw ? Math.max(0, cw.todayIndex + TIMELINE_FROM) : 0;
  const to = cw ? Math.min(cw.nDays - 1, cw.todayIndex + TIMELINE_TO) : 0;
  const span = cw ? to - from + 1 : TIMELINE_TO - TIMELINE_FROM + 1;
  // il giorno scelto resta dentro i dati: un giorno simulato recente ha meno di 7 giorni dopo di sé
  const offset = cw ? Math.max(from - cw.todayIndex, Math.min(to - cw.todayIndex, dayOffset)) : dayOffset;
  const dayIdx = cw ? cw.todayIndex + offset - from : Math.max(0, Math.min(span - 1, offset - TIMELINE_FROM));
  const dayIndexAbs = from + dayIdx;

  const species = useMemo(() => picked.map(speciesById), [picked]);
  const targetGroup: SpeciesGroupId = species[0].group;
  const watched = useMemo(() => (cells && zonesFile ? watchedZones(cells, zonesFile.zones) : []), [cells, zonesFile]);
  const { forecast, each, zoneScores, current, pending: forecastPending, refreshing: forecastRefreshing } = useForecast(species, cells, cw, from, to, cells && baseCw ? weatherFamily : null, watched);
  const habitat = useMemo(() => (cells ? habitatIndex(species, cells) : null), [cells, species]);

  // attesa in corso: dati dei boschi, poi meteo, poi previsione (che senza meteo non parte); le fasi si susseguono
  // senza buchi, così il conteggio dei secondi resta unico
  const waiting =
    cellsLoad.status === "loading"
      ? "cells"
      : activeLoad.status === "loading"
        ? "weather"
        : // un ricalcolo solo per il meteo nuovo (preciso o di dettaglio) avviene con la mappa già visibile: niente avviso
          cw && forecastPending && !forecastRefreshing
          ? "forecast"
          : null;
  const slow = useSlow(waiting !== null);
  const verySlow = useSlow(cellsLoad.status === "loading", 25000);

  const weatherLayers = useMemo(() => {
    if (!cells || !cw) return null;
    const rain = new Float32Array(cells.n * span);
    const temp = new Float32Array(cells.n * span);
    for (let i = 0; i < cells.n; i++)
      for (let k = 0; k < span; k++) {
        rain[i * span + k] = rainSum(cw, i, from + k, 14);
        temp[i * span + k] = meanTemp7(cw, i, from + k);
      }
    return { rain, temp };
  }, [cells, cw, from, span]);

  const layer = layerById(layerId);
  // pulsante "Boschi": accende la Carta dei boschi e, spento, torna alla mappa di prima; il pannello resta com'è
  // (anche ridotto, la legenda non deve riaprirsi a ogni tocco)
  const prevLayerRef = useRef<LayerId>("forecast");
  const toggleForest = () => {
    if (layerId === "forest") setLayerId(prevLayerRef.current);
    else {
      prevLayerRef.current = layerId;
      setLayerId("forest");
    }
    setIsolate(null);
  };
  const changeSimDay = (d: string | null) => {
    setPlaying(false);
    setDayOffset(0);
    // chi ha lasciato le specie "di stagione" vede quelle del giorno scelto
    const day = d ?? today;
    if (day && sameSelection(picked, seasonal)) setPicked(seasonalSelection(day));
    setSimDay(d);
  };
  // il confronto vale per due specie: se poi se ne scelgono di più o di meno si torna alla previsione
  const asked = layerId === "compare" && picked.length !== 2 ? layerById("forecast") : layer;
  const effectiveLayer = asked.needsWeather && !cw ? layerById("habitat") : asked;
  const compared = useMemo(() => (effectiveLayer.id === "compare" && each ? compareClasses(each[0], each[1]) : null), [effectiveLayer.id, each]);
  // pulsante "3D": la Carta dei boschi non ha un valore da alzare, quindi si torna alla mappa di prima
  const toggleColumns = () => {
    if (layerId === "forest") {
      toggleForest();
      setColumns(true);
    } else setColumns(!columns);
  };
  const legendOpen = ui.legend ?? false;
  // km² di ogni bosco: dove prevale nella cella e dove copre almeno un quarto del bosco
  const forestArea = useMemo<ForestArea | null>(() => {
    if (!cells) return null;
    const classes: ForestArea["classes"] = {};
    const groups: ForestArea["groups"] = FOREST_GROUPS.map(() => [0, 0]);
    for (let i = 0; i < cells.n; i++) {
      const main = cells.f1[i];
      const part = new Set<ForestClass>([main]);
      for (const [k, w] of cells.mix?.[i] ?? []) if (w >= FOREST_PART) part.add(k);
      if (cells.grass[i] >= FOREST_PART) part.add("prateria");
      (classes[main] ??= [0, 0])[0] += CELL_AREA_KM2;
      groups[forestGroupIndex(main)][0] += CELL_AREA_KM2;
      for (const k of part) (classes[k] ??= [0, 0])[1] += CELL_AREA_KM2;
      for (const g of new Set([...part].map(forestGroupIndex))) groups[g][1] += CELL_AREA_KM2;
    }
    return { classes, groups };
  }, [cells]);

  const values = useMemo<Float32Array | null>(() => {
    if (!cells) return null;
    switch (effectiveLayer.id) {
      case "forecast":
        return forecast;
      case "compare":
        return compared;
      case "habitat":
        return habitat;
      case "rain":
        return weatherLayers?.rain ?? null;
      case "temp":
        return weatherLayers?.temp ?? null;
      case "ph":
        return cells.ph;
      case "elev":
        return cells.elev;
      case "forest":
        return Float32Array.from(cells.f1, (c) => forestGroupIndex(c));
    }
  }, [cells, effectiveLayer.id, forecast, compared, habitat, weatherLayers]);

  // filtri: la probabilità minima si misura sull'habitat se è il livello mostrato o se manca il meteo
  const filterIndexSource = effectiveLayer.id === "habitat" || !forecast ? "habitat" : "forecast";
  const filterData = useMemo(
    () => ({
      index: filterIndexSource === "forecast" ? forecast : habitat,
      indexDaily: filterIndexSource === "forecast",
      rain: weatherLayers?.rain,
      temp: weatherLayers?.temp,
    }),
    [filterIndexSource, forecast, habitat, weatherLayers],
  );
  const strictMask = useMemo(() => (cells ? filterMask(filters, cells, span, filterData) : null), [filters, cells, span, filterData]);
  // se la probabilità è rimasta su "Alta" e quel giorno passano poche celle, scende da sola a "Media";
  // non prima che i dati siano pronti, per non far lampeggiare la mappa
  const lowered = useMemo(() => {
    if (!cells || !strictMask || waiting !== null || !canAutoLower(filters)) return false;
    let k = 0;
    for (let i = 0; i < cells.n; i++) k += strictMask[i * span + dayIdx];
    return k < MIN_SHOWN_CELLS;
  }, [cells, strictMask, waiting, filters, span, dayIdx]);
  const mask = useMemo(
    () => (lowered && cells ? filterMask({ ...filters, minIndex: AUTO_LOWER_INDEX }, cells, span, filterData) : strictMask),
    [lowered, cells, filters, span, filterData, strictMask],
  );
  // con i filtri attivi la mappa riceve solo il giorno scelto, con le celle escluse vuote
  const shownValues = useMemo(() => {
    if (!cells || !values || !mask) return null;
    const out = new Float32Array(cells.n);
    for (let i = 0; i < cells.n; i++)
      out[i] = mask[i * span + dayIdx] ? (effectiveLayer.daily ? values[i * span + dayIdx] : values[i]) : NaN;
    return out;
  }, [cells, values, mask, span, dayIdx, effectiveLayer.daily]);
  const filterStats = useMemo(() => {
    if (!cells || !mask) return null;
    let k = 0;
    for (let i = 0; i < cells.n; i++) k += mask[i * span + dayIdx];
    return { shown: k * CELL_AREA_KM2, total: cells.n * CELL_AREA_KM2 };
  }, [cells, mask, span, dayIdx]);
  // superficie di ogni classe del confronto nel giorno scelto, dentro i filtri
  const compareStats = useMemo(() => {
    if (!cells || !compared) return null;
    const km2 = [0, 0, 0];
    for (let i = 0; i < cells.n; i++) {
      const v = compared[i * span + dayIdx];
      if (Number.isFinite(v) && (!mask || mask[i * span + dayIdx])) km2[v] += CELL_AREA_KM2;
    }
    return km2;
  }, [cells, compared, mask, span, dayIdx]);
  const mapValues = shownValues ?? values;
  const mapSpan = shownValues ? 1 : span;
  const mapDayIdx = shownValues ? 0 : dayIdx;
  // con la Carta dei boschi gli esagoni non mostrano il bosco ma illuminano le zone di
  // fruttificazione del giorno, con gli stessi filtri (di default da probabilità alta in su); senza meteo, l'habitat
  const forestGlow = useMemo(() => {
    if (effectiveLayer.id !== "forest" || !cells) return null;
    // con un bosco isolato si accendono solo le celle di quel bosco
    const kept = (i: number) => isolate === null || isolateKeyOfClass(cells.f1[i]) === isolate || forestGroupIndex(cells.f1[i]) === isolate;
    const idx = forecast ?? habitat;
    if (!idx) return null;
    const out = new Float32Array(cells.n);
    for (let i = 0; i < cells.n; i++) out[i] = kept(i) && (!mask || mask[i * span + dayIdx]) ? (forecast ? idx[i * span + dayIdx] : idx[i]) : NaN;
    return out;
  }, [effectiveLayer.id, cells, forecast, habitat, mask, span, dayIdx, isolate]);

  // statistiche regionali per il cursore temporale (dentro i filtri, se ce ne sono)
  const timelineStats = useMemo(() => {
    if (!cells || !cw || !forecast) return null;
    const rain: number[] = [];
    const temp: number[] = [];
    for (let d = 0; d < cw.nDays; d++) {
      let s = 0;
      let q = 0;
      for (let i = 0; i < cells.n; i++) {
        s += cw.precip[i * cw.nDays + d];
        q += cw.tmean[i * cw.nDays + d];
      }
      rain.push(s / cells.n);
      temp.push(q / cells.n);
    }
    const area: number[] = [];
    for (let k = 0; k < span; k++) {
      let c = 0;
      for (let i = 0; i < cells.n; i++) if (forecast[i * span + k] >= FAVORABLE && (!mask || mask[i * span + k])) c++;
      area.push(c * CELL_AREA_KM2);
    }
    return { rain, temp, area };
  }, [cells, cw, forecast, span, mask]);
  const timelineTop = useTimelineTop(`${isMobile} ${ui.focus} ${ui.days} ${!!cw && !!timelineStats} ${cellsLoad.status}`);

  // zone conosciute: solo quelle documentate per le specie scelte nel mese mostrato; i filtri sul territorio valgono, quello
  // sull'indice no, perché toglierebbe le celle scarse dalla media della zona
  const landMask = useMemo(
    () => (cells ? filterMask({ ...filters, minIndex: 0 }, cells, span, filterData) : null),
    [filters, cells, span, filterData],
  );
  const shownDate = cw?.dates[dayIndexAbs] ?? "";
  const known = useMemo(
    () => (zoneScores && shownDate ? knownZones(watched, zoneScores, span, dayIdx, picked, shownDate, (i) => !landMask || !!landMask[i * span + dayIdx]) : null),
    [watched, zoneScores, span, dayIdx, picked, shownDate, landMask],
  );
  const bestIds = useMemo(() => (known?.good ?? []).map((b) => b.zone.id), [known]);

  // parte del territorio con condizioni buone, giorno per giorno, senza filtri: è la frase in cima al pannello
  const goodShare = useMemo(() => {
    if (!cells || !forecast) return null;
    const out = new Float32Array(span);
    for (let i = 0; i < cells.n; i++) for (let k = 0; k < span; k++) if (forecast[i * span + k] >= FAVORABLE) out[k]++;
    return out.map((v) => v / cells.n);
  }, [cells, forecast, span]);
  // con condizioni scarse, il giorno migliore da oggi in poi
  const betterDay = useMemo(() => {
    if (!goodShare || !cw || goodShare[dayIdx] >= SCARCE) return null;
    let top = -1;
    for (let k = Math.max(0, cw.todayIndex - from); k < span; k++) if (goodShare[k] >= SCARCE && (top < 0 || goodShare[k] > goodShare[top])) top = k;
    return top < 0 ? null : { offset: from + top - cw.todayIndex, date: cw.dates[from + top] };
  }, [goodShare, cw, dayIdx, from, span]);

  // dati del report: quello che mostra la mappa nel giorno scelto
  const report = useMemo<ReportInput | null>(() => {
    // mentre si ricalcola, i numeri sono ancora delle specie o del meteo di prima
    if (!cells || !cw || !forecast || forecastPending || !timelineStats || !weather) return null;
    return {
      species,
      cells,
      dates: cw.dates,
      todayIndex: cw.todayIndex,
      from,
      to,
      dayIdx,
      forecast,
      rain: timelineStats.rain,
      known: known ?? { documented: 0, good: [] },
      simulated: !!weather.past,
      weatherSource: weather.source,
      weatherNote: weather.degraded,
      cellAreaKm2: CELL_AREA_KM2,
      favorable: FAVORABLE,
      mask,
      landMask,
      filters: filterParts(lowered ? { ...filters, minIndex: AUTO_LOWER_INDEX } : filters, (s, v) => fillIt(s, v), "it-IT"),
    };
  }, [cells, cw, forecast, forecastPending, timelineStats, weather, species, from, to, dayIdx, known, mask, landMask, filters, lowered]);

  const sightings = useMemo<SightingPoint[]>(() => {
    if (!sightingsFile) return [];
    const wanted = new Set(species.map((s) => sightingsFile.species.indexOf(s.id)));
    return sightingsFile.points
      .filter((p) => wanted.has(p[2]))
      .map(([lon, lat, sp, year, month]) => ({ lon, lat, species: sp, year, month }));
  }, [sightingsFile, species]);

  const validation = useMemo(
    () =>
      cells && habitat && sightings.length
        ? validateHabitat(cells, habitat, sightings, species.some((s) => (s.model.hosts.prateria ?? 0) > 0))
        : null,
    [cells, habitat, sightings, species],
  );

  // animazione del cursore: scorre fino all'ultimo giorno e si ferma lì
  const playMin = cw ? from - cw.todayIndex : TIMELINE_FROM;
  const playMax = cw ? to - cw.todayIndex : TIMELINE_TO;
  const [playing, setPlaying] = useState(false);
  const playRef = useRef<number | null>(null);
  useEffect(() => {
    if (!playing) return;
    playRef.current = window.setInterval(() => {
      setDayOffset((d) => Math.max(playMin, Math.min(playMax, d + 1)));
    }, 700);
    return () => {
      if (playRef.current) window.clearInterval(playRef.current);
    };
  }, [playing, playMin, playMax]);
  useEffect(() => {
    if (playing && dayOffset >= playMax) setPlaying(false);
  }, [playing, dayOffset, playMax]);
  const togglePlay = () => {
    if (playing) return setPlaying(false);
    // dall'ultimo giorno riparte dal primo
    if (offset >= playMax) setDayOffset(playMin);
    setPlaying(true);
  };

  // punteggio delle celle per la scheda del luogo: previsione del giorno scelto, o habitat finché manca il meteo
  const placeScore = useMemo(
    () => (forecast ? (i: number) => forecast[i * span + dayIdx] : habitat ? (i: number) => habitat[i] : null),
    [forecast, habitat, span, dayIdx],
  );

  const onSelect = useCallback(
    (i: number | null, point?: { lon: number; lat: number }) => {
      setSelected(i);
      setSelectedPoint(point ?? null);
      if (i === null) return;
      setPanelOpen(true);
      // su telefono il dettaglio della zona sale dal basso: il pannello di controllo si richiude
      if (isMobile) setUi({ collapsed: true });
    },
    [isMobile, setUi],
  );

  if (cellsLoad.status === "error") {
    return (
      <main className="fatal">
        <h1>{t("Dati della regione non disponibili")}</h1>
        <p>{cellsLoad.error}</p>
        <p>
          {t("Genera il dataset con")} <code>npm run data</code> {t("e ricarica.")}
        </p>
      </main>
    );
  }

  return (
    <OpenPairContext.Provider value={openPair}>
    <main className={`app${cells && selected !== null && panelOpen && !ui.focus ? " has-panel" : ""}${ui.focus ? " is-focus" : ""}${ui.sidebarHidden || ui.focus ? " no-sidebar" : ""}`}>
      {cellsLoad.status === "ok" && (
        <MapView
          region={region}
          cells={cellsLoad.data.cells}
          boundary={cellsLoad.data.boundary}
          layer={effectiveLayer}
          values={forestGlow ?? mapValues}
          span={forestGlow ? 1 : mapSpan}
          dayIdx={forestGlow ? 0 : mapDayIdx}
          isolate={effectiveLayer.id === "forest" ? isolate : null}
          sightings={sightings}
          showSightings={showSightings}
          zones={zonesFile?.zones ?? []}
          showZones={showZones}
          bestZones={bestIds}
          onZone={(id) => setSheet({ kind: "zone", id })}
          terrain3d={terrain3d}
          columns={columns}
          basemap={ui.basemap}
          opacity={ui.opacity}
          selected={selected}
          onSelect={onSelect}
          onHover={setHover}
          place={place}
          onPlaceClick={() => setPlaceOpen(true)}
          view={view}
          onViewport={setViewport}
          detailBoxes={detailBoxes}
        />
      )}

      {!ui.focus && (
        <PlaceSearch
          bbox={region.bbox}
          region={region.name}
          place={place}
          onPick={(p) => {
            setPlace(p);
            setPlaceOpen(true);
            setView({ lon: p.lon, lat: p.lat, bbox: p.bbox, cover: "card" });
          }}
          onClear={() => {
            setPlace(null);
            setPlaceOpen(false);
          }}
        />
      )}

      {cells && place && placeOpen && !ui.focus && (
        <PlaceCard
          place={place}
          cells={cells}
          score={placeScore}
          busy={!!forecast && !current}
          scoreLabel={forecast && cw ? t("Previsione di {data}", { data: longDate(cw.dates[dayIndexAbs], loc) }) : t("Habitat")}
          targetLabel={selectionName(picked, seasonal)}
          onZone={(i) => {
            onSelect(i);
            setView({ lon: cells.lon[i], lat: cells.lat[i], cover: "panel" });
            // su telefono il dettaglio della zona sale dal basso e la scheda del luogo lascia libera la mappa
            if (isMobile) setPlaceOpen(false);
          }}
          onClose={() => setPlaceOpen(false)}
        />
      )}

      {cellsLoad.status === "loading" && (
        <div className="loader">
          <div className="loader-logo">
            <Logo size={84} />
          </div>
          <div className="loader-brand">
            Fungo<b>scopio</b>
          </div>
          <span>{t("Carico boschi, suoli e quote…")}</span>
          {slow && (
            <p className="loader-slow" role="status">
              {t(
                "Ci vuole più del solito: la connessione è lenta. La prima volta si scarica circa 1 MB di dati, le volte successive l'app si apre più in fretta.",
              )}
            </p>
          )}
          {verySlow && (
            <button className="link-btn" onClick={() => location.reload()}>
              {t("Ricarica la pagina")}
            </button>
          )}
        </div>
      )}
      {slow && (waiting === "weather" || waiting === "forecast") && <SlowNotice phase={waiting} speciesCount={species.length} />}

      <Toolbar
        focus={ui.focus}
        onFocus={() => setUi({ focus: !ui.focus })}
        onGuide={(g) => setSheet(g === "lookalikes" ? { kind: "lookalikes", group: targetGroup } : { kind: g })}
        legend={legendOpen}
        onLegend={() => setUi({ legend: !legendOpen })}
        forest={layerId === "forest"}
        onForest={toggleForest}
        columns={columns && layerId !== "forest"}
        onColumns={toggleColumns}
        timelineTop={timelineTop}
      />

      {/* su telefono il dettaglio della zona le sta sopra: ne spunterebbe solo una striscia */}
      {legendOpen && !ui.focus && !(isMobile && selected !== null && panelOpen) && (
        <MapLegend
          layer={effectiveLayer}
          opacity={ui.opacity}
          showSightings={showSightings}
          showZones={showZones}
          bottom={isMobile ? timelineTop : null}
          onClose={() => setUi({ legend: false })}
        />
      )}
      {isMobile && cells && !legendOpen && !ui.focus && !(selected !== null && panelOpen) && (
        <LegendPill layer={effectiveLayer} bottom={timelineTop} onOpen={() => setUi({ legend: true })} />
      )}

      {!ui.focus && ui.sidebarHidden && (
        <button className="reopen-btn glass" onClick={() => setUi({ sidebarHidden: false })} aria-label={t("Mostra il pannello di controllo")}>
          <Logo size={26} />
          <span>
            Fungo<b>scopio</b>
          </span>
        </button>
      )}

      {!ui.focus && !ui.sidebarHidden && <Sidebar
        region={region}
        selected={picked}
        onSelected={setPicked}
        seasonal={seasonal}
        today={refDay ?? ""}
        note={
          goodShare && shownDate
            ? {
                species,
                date: shownDate,
                isToday: !weather?.past && offset === 0,
                // finché si calcola, i numeri sulla mappa sono ancora delle specie di prima
                share: current ? goodShare[dayIdx] : null,
                scarce: SCARCE,
                checkedCells: validation?.presenceCells ?? 0,
                othersInSeason: seasonal.filter((id) => !picked.includes(id) && inSeason(speciesById(id), shownDate)).length,
                better: current ? betterDay : null,
                alternatives: AUTO_PICK_IDS.filter((id) => !picked.includes(id) && inSeason(speciesById(id), shownDate)).slice(0, 2),
                onDay: (d) => {
                  setPlaying(false);
                  setDayOffset(d);
                },
                onSpecies: (id) => setPicked([id]),
              }
            : null
        }
        known={
          known && {
            ...known,
            date: shownDate,
            isToday: !weather?.past && offset === 0,
            onZone: (z) => {
              onSelect(z.cell);
              setView({ lon: cells!.lon[z.cell], lat: cells!.lat[z.cell], cover: "panel" });
            },
            onSource: (id) => setSheet({ kind: "zone", id }),
          }
        }
        layerId={effectiveLayer.id}
        compare={effectiveLayer.id === "compare" ? { km2: compareStats, onPick: setPicked } : null}
        onLayer={(id) => {
          if (id === "compare" && picked.length !== 2) setPicked(comparePair(picked));
          setLayerId(id);
          setIsolate(null);
        }}
        weatherState={activeLoad.status}
        weatherError={activeLoad.status === "error" ? activeLoad.error : undefined}
        weatherTime={weather?.generatedAt}
        weatherNote={weather?.degraded}
        weatherBackup={weather?.backup}
        weatherMissingDays={weather?.missingDays}
        weatherRefine={weather?.quick ? refine ?? (weather.backup ? null : "failed") : null}
        sim={{
          day: simDay,
          state: simDay ? simLoad.status : null,
          today: today ?? "",
          onDay: changeSimDay,
          canReport: !!report,
          onReport: (kind) => {
            if (!report) return;
            if (kind === "csv") downloadText(reportName(report, "csv"), reportCsv(report), "text/csv");
            else downloadText(reportName(report, "html"), reportHtml(report), "text/html");
          },
        }}
        forecastPending={forecastPending}
        // il dettaglio si scarica solo sopra il meteo preciso di oggi
        detail={!weather || weather.quick || weather.past ? null : { mode: detailMode, state: detailState, count: detail.length, onRefine: refineHere, onReset: resetDetail }}
        isolate={isolate}
        onIsolate={setIsolate}
        showSightings={showSightings}
        onShowSightings={setShowSightings}
        sightingsCount={sightings.length}
        validation={validation}
        showZones={showZones}
        onShowZones={setShowZones}
        zonesCount={zonesFile?.zones.length ?? 0}
        terrain3d={terrain3d}
        onTerrain3d={setTerrain3d}
        columns={columns}
        onColumns={setColumns}
        forestArea={forestArea}
        basemap={ui.basemap}
        onBasemap={(basemap) => setUi({ basemap })}
        opacity={ui.opacity}
        onOpacity={(opacity) => setUi({ opacity })}
        ui={{ collapsed: ui.collapsed, zonesOpen: ui.zonesOpen, dataOpen: ui.dataOpen, moreFilters: ui.moreFilters, viewOpen: ui.viewOpen, filtersOpen: ui.filtersOpen, simOpen: ui.simOpen }}
        onUi={setUi}
        onHide={() => setUi({ sidebarHidden: true })}
        onSpeciesInfo={(id) => setSheet({ kind: "species", id })}
        cellCount={cells?.n ?? 0}
        filters={filters}
        onFilters={setFilters}
        filterLowered={lowered}
        filterIndexSource={filterIndexSource}
        filterStats={filterStats}
      />}

      {cw && timelineStats && !ui.focus && ui.days === "hidden" && (
        <button className="timeline-pill glass" onClick={() => setUi({ days: "open" })}>
          <span className="timeline-pill-date">{longDate(cw.dates[cw.todayIndex + offset], loc)}</span>
          <span className="muted">{t("mostra la linea del tempo")}</span>
        </button>
      )}

      {cw && timelineStats && !ui.focus && ui.days !== "hidden" && (
        <Timeline
          compact={ui.days === "compact"}
          onCompact={() => setUi({ days: ui.days === "compact" ? "open" : "compact" })}
          onHide={() => setUi({ days: "hidden" })}
          dates={cw.dates}
          todayIndex={cw.todayIndex}
          from={from}
          to={to}
          dayOffset={offset}
          onDayOffset={(d) => {
            setPlaying(false);
            setDayOffset(d);
          }}
          playing={playing}
          onPlay={togglePlay}
          rain={timelineStats.rain}
          temp={timelineStats.temp}
          area={timelineStats.area}
          stale={!current}
          active={effectiveLayer.daily || effectiveLayer.id === "forest"}
          simulated={!!weather?.past}
        />
      )}

      {cells && selected !== null && !ui.focus && (
        <CellPanel
          open={panelOpen}
          details={ui.details}
          onDetails={(details) => setUi({ details })}
          onToggle={() => setPanelOpen((o) => !o)}
          onClose={() => setSelected(null)}
          cells={cells}
          index={selected}
          point={selectedPoint}
          region={region.id}
          species={species}
          cw={cw}
          from={from}
          to={to}
          dayIndex={dayIndexAbs}
          onSpeciesInfo={(id) => setSheet({ kind: "species", id })}
        />
      )}

      {hover && cells && (
        <HoverCard
          hover={hover}
          cells={cells}
          layer={effectiveLayer}
          pair={each && effectiveLayer.id === "compare" ? species.map((s, k) => ({ name: s.name, values: each[k] })) : null}
          values={values}
          span={span}
          dayIdx={dayIdx}
          hidden={!!mask && hover.kind === "cell" && !mask[hover.index * span + dayIdx]}
          sightingSpecies={sightingsFile?.species ?? []}
          zones={zonesFile?.zones ?? []}
        />
      )}

      {sheet?.kind === "species" && (
        <SpeciesSheet
          species={SPECIES.find((s) => s.id === sheet.id)!}
          details={ui.details}
          onSelect={(id) => setSheet({ kind: "species", id, back: sheet.back })}
          onLookalikes={(group) => setSheet({ kind: "lookalikes", group })}
          onPair={(pair) => setSheet({ kind: "lookalikes", group: targetGroup, pair, back: { ...sheet, back: undefined } })}
          onClose={() => setSheet(sheet.back ?? null)}
        />
      )}
      {sheet?.kind === "about" && (
        <AboutSheet
          sources={cells?.raw.sources ?? []}
          onClose={() => setSheet(null)}
          onTour={() => {
            setSheet(null);
            setTour("steps");
          }}
        />
      )}
      {sheet?.kind === "tips" && <TipsSheet onClose={() => setSheet(null)} />}
      {sheet?.kind === "lookalikes" && (
        <LookalikesSheet
          group={sheet.group}
          pair={sheet.pair}
          view={sheet.view}
          answers={keyAnswers}
          onAnswers={setKeyAnswers}
          // la scheda aperta da qui, chiusa, riporta dove si era
          onToxic={(slug, from) => setSheet({ kind: "toxic", focus: slug, back: { ...sheet, ...from, back: undefined } })}
          onSpecies={(id, from) => setSheet({ kind: "species", id, back: { ...sheet, ...from, back: undefined } })}
          onClose={() => setSheet(sheet.back ?? null)}
        />
      )}
      {sheet?.kind === "toxic" && (
        <ToxicSheet
          focus={sheet.focus}
          onPair={(pair) => setSheet({ kind: "lookalikes", group: targetGroup, pair, back: { ...sheet, back: undefined } })}
          onSpecies={(id) => setSheet({ kind: "species", id, back: { ...sheet, back: undefined } })}
          onClose={() => setSheet(sheet.back ?? null)}
        />
      )}
      {sheet?.kind === "zone" && zonesFile && (
        <ZoneSheet zone={zonesFile.zones.find((z) => z.id === sheet.id)!} onClose={() => setSheet(null)} onTips={() => setSheet({ kind: "tips" })} />
      )}
      {/* solo su computer: come si fa lo zoom, sempre visibile accanto alla scala */}
      {!isMobile && (
        <div className="zoom-hint" aria-hidden>
          Zoom: <kbd>+</kbd> <kbd>−</kbd> o rotella del mouse
        </div>
      )}
      {/* suggerimenti a scomparsa: solo a mappa libera, mai sopra avviso, tour o schede */}
      <Tips
        active={!!cells && !notice && !tour && !sheet && !placeOpen && !ui.focus && !(isMobile && !ui.collapsed)}
        mobile={isMobile}
        onAction={(a) =>
          setSheet(
            a === "toxic"
              ? { kind: "toxic" }
              : { kind: "lookalikes", group: targetGroup, view: a === "key" ? "chiave" : a === "tests" ? "prove" : "coppie" },
          )
        }
      />
      {notice && <SafetyNotice onClose={() => setNotice(false)} />}
      {tour && (
        <Tour
          start={tour}
          onPrepare={() => {
            setSheet(null);
            setPlaying(false);
            setSelected(null);
            setPlaceOpen(false);
            // il tour mostra i pannelli come li descrive; alla fine tornano come li si era lasciati
            beforeTour.current ??= { collapsed: ui.collapsed, sidebarHidden: ui.sidebarHidden, days: ui.days, legend: ui.legend };
            setUi({ focus: false, sidebarHidden: false, collapsed: isMobile, days: "open", legend: isMobile ? false : ui.legend });
          }}
          onClose={() => {
            setTour(null);
            if (beforeTour.current) setUi(beforeTour.current);
            beforeTour.current = null;
          }}
        />
      )}
    </main>
    </OpenPairContext.Provider>
  );
}
