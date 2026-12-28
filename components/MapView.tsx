"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl, {
  type ExpressionSpecification,
  type FilterSpecification,
  type GeoJSONSource,
  type Map as MLMap,
  type MapLayerMouseEvent,
  type StyleSpecification,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { cellToBoundary } from "h3-js";
import type { Cells } from "@/lib/model";
import { GLOW_STOPS, type LayerDef } from "@/lib/layers";
import type { RegionConfig } from "@/lib/regions";
import type { Zone } from "@/lib/types";
import type { Place } from "@/lib/places";
import type { ForestClass } from "@/lib/forest";
import { useI18n } from "@/lib/i18n";
import { COMPACT_QUERY, MOBILE_QUERY, UI_ZOOM_COMPACT } from "./useIsMobile";
import { FOREST_ATTRIBUTION, FOREST_TILES_MAXZOOM, FOREST_TILES_MINZOOM, forestClassAt, forestTilesUrl, registerForestProtocol } from "./forestTiles";

const STYLE_URL = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";
/** Ripieghi della mappa di base, in ordine: OpenFreeMap (anch'essa scura), poi solo lo sfondo con celle e confini. */
const GLYPHS = "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";
const STYLES: (string | StyleSpecification)[] = [
  STYLE_URL,
  "https://tiles.openfreemap.org/styles/dark",
  { version: 8, glyphs: GLYPHS, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": "#0b0918" } }] },
];
/** Se lo stile non arriva entro questo tempo si passa al ripiego successivo. */
const STYLE_TIMEOUT_MS = 10000;
const TERRARIUM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
const DEM_ATTRIBUTION =
  '<a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noreferrer">Terrain Tiles</a> (Mapzen, SRTM, EU-DEM)';
const COLUMN_HEIGHT = 2600;
const SIGHTING_COLOR = "#6f8dff";

export type Basemap = "dark" | "satellite" | "topo";

const SATELLITE_TILES = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg";
const SATELLITE_ATTRIBUTION =
  '<a href="https://s2maps.eu" target="_blank" rel="noreferrer">Sentinel-2 cloudless 2020</a> di EOX (dati Copernicus Sentinel modificati)';
const TOPO_TILES = ["a", "b", "c"].map((s) => `https://${s}.tile.opentopomap.org/{z}/{x}/{y}.png`);
const TOPO_ATTRIBUTION =
  '© <a href="https://opentopomap.org" target="_blank" rel="noreferrer">OpenTopoMap</a> (CC-BY-SA), dati © OpenStreetMap';

export type HoverInfo =
  /** `forest`: con la Carta dei boschi, la classe nel punto (null fuori dal bosco, undefined se non ancora nota). */
  | { kind: "cell"; index: number; x: number; y: number; forest?: ForestClass | null }
  | { kind: "sighting"; species: number; year: number; month: number; x: number; y: number }
  | { kind: "zone"; id: number; x: number; y: number }
  | null;

/** Dove portare la vista: un punto oppure un'area. */
export interface MapTarget {
  lon: number;
  lat: number;
  bbox?: [number, number, number, number];
  /** Sta per aprirsi il dettaglio della zona o la scheda del luogo, che coprono parte della mappa. */
  cover?: "panel" | "card";
}

/** Margini della vista lasciati liberi da pannello laterale, linea del tempo, dettaglio della zona e scheda del luogo. */
function viewPadding(cover?: MapTarget["cover"]) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (!window.matchMedia(MOBILE_QUERY).matches) {
    // su telefono in orizzontale i pannelli sono quelli da computer, rimpiccioliti
    const k = window.matchMedia(COMPACT_QUERY).matches ? UI_ZOOM_COMPACT : 1;
    const right = cover === "panel" ? Math.max(70, Math.min(480, w / k - 380 - 240)) : 70;
    return { left: 380 * k, right: right * k, top: 30 * k, bottom: 200 * k };
  }
  // su telefono il dettaglio sale dal basso, la scheda del luogo scende dall'alto sotto la ricerca
  return { left: 12, right: 12, top: cover === "card" ? Math.round(h * 0.5) : 140, bottom: cover === "panel" ? Math.round(h * 0.6) : 190 };
}

export interface SightingPoint {
  lon: number;
  lat: number;
  species: number;
  year: number;
  month: number;
}

interface Props {
  region: RegionConfig;
  cells: Cells;
  boundary: GeoJSON.Geometry;
  layer: LayerDef;
  /**
   * Matrice nCelle × span (livelli giornalieri) oppure vettore nCelle. Con la Carta dei boschi: l'indice di
   * fruttificazione del giorno, che illumina le celle sopra i boschi.
   */
  values: Float32Array | null;
  span: number;
  dayIdx: number;
  isolate: number | null;
  sightings: SightingPoint[];
  showSightings: boolean;
  zones: Zone[];
  /** Zone migliori del giorno, dalla prima: accese e numerate, le altre restano tenui. */
  bestZones: number[];
  showZones: boolean;
  onZone: (id: number) => void;
  terrain3d: boolean;
  basemap: Basemap;
  /** Moltiplicatore dell'opacità degli esagoni (0..1). */
  opacity: number;
  columns: boolean;
  selected: number | null;
  /** Zona toccata e punto esatto del tocco (la zona è larga quasi un chilometro). */
  onSelect: (index: number | null, point?: { lon: number; lat: number }) => void;
  onHover: (info: HoverInfo) => void;
  /** Luogo cercato, segnato con uno spillo. */
  place: Place | null;
  onPlaceClick: () => void;
  /** Ogni nuovo oggetto sposta la vista. */
  view: MapTarget | null;
  /** Riquadro [ovest, sud, est, nord] della mappa libera dai pannelli e zoom, a ogni fine movimento. */
  onViewport?: (v: { bbox: [number, number, number, number]; zoom: number }) => void;
}

// I valori delle celle stanno nel feature-state "v": cambiare livello, specie o giorno
// non richiede di ritassellare le geometrie nel worker.
const NO_VALUE = -9999;
const V = ["coalesce", ["feature-state", "v"], NO_VALUE];
const HAS_V = ["!=", V, NO_VALUE];

function colorExpr(layer: LayerDef): ExpressionSpecification {
  if (layer.kind === "categorical") {
    const pairs = layer.stops.flatMap((s) => [s.value, s.color]);
    return ["match", V, ...pairs, "#555555"] as unknown as ExpressionSpecification;
  }
  const stops = layer.stops.flatMap((s) => [s.value, s.color]);
  return ["interpolate", ["linear"], ["case", HAS_V, V, layer.stops[0].value], ...stops] as unknown as ExpressionSpecification;
}

function opacityExpr(layer: LayerDef, isolate: number | null): ExpressionSpecification {
  if (layer.kind === "categorical" && isolate !== null) {
    return ["case", ["==", V, isolate], 0.88, HAS_V, 0.06, 0] as unknown as ExpressionSpecification;
  }
  if (typeof layer.opacity === "number" || layer.opacity === undefined) {
    return ["case", HAS_V, layer.opacity ?? 0.8, 0] as unknown as ExpressionSpecification;
  }
  const stops = layer.opacity.flatMap((s) => [s.value, Number(s.color)]);
  return ["case", HAS_V, ["interpolate", ["linear"], V, ...stops], 0] as unknown as ExpressionSpecification;
}

// Carta dei boschi: le zone di fruttificazione si schiariscono sopra i boschi, appena sulle probabilità medie e
// sempre di più su alte e ottime, così risaltano le migliori e i colori dei boschi restano leggibili;
// il colore va dal rosa chiaro al bianco: il campione della legenda prende gli stessi valori
const GLOW_COLOR = ["interpolate", ["linear"], V, ...GLOW_STOPS.flatMap((s) => [s.value, s.color])] as unknown as ExpressionSpecification;
const GLOW_OPACITY = ["case", HAS_V, ["interpolate", ["linear"], V, 0.3, 0, 0.4, 0.08, 0.55, 0.32, 0.8, 0.62], 0] as unknown as ExpressionSpecification;

function heightExpr(layer: LayerDef): ExpressionSpecification {
  const lo = layer.stops[0].value;
  const hi = layer.stops[layer.stops.length - 1].value;
  if (layer.kind === "categorical") return ["case", HAS_V, 300, 0] as unknown as ExpressionSpecification;
  return ["case", HAS_V, ["*", ["max", 0, ["-", V, lo]], COLUMN_HEIGHT / (hi - lo)], 0] as unknown as ExpressionSpecification;
}

function maskGeometry(boundary: GeoJSON.Geometry): GeoJSON.Feature {
  const world = [
    [-180, -85],
    [180, -85],
    [180, 85],
    [-180, 85],
    [-180, -85],
  ];
  const outers =
    boundary.type === "Polygon"
      ? [boundary.coordinates[0]]
      : boundary.type === "MultiPolygon"
        ? boundary.coordinates.map((p) => p[0])
        : [];
  return {
    type: "Feature",
    properties: {},
    geometry: { type: "Polygon", coordinates: [world, ...outers.map((r) => [...r].reverse())] },
  };
}

export default function MapView(props: Props) {
  const {
    region, cells, boundary, layer, values, span, dayIdx, isolate,
    sightings, showSightings, zones, showZones, bestZones, onZone, terrain3d, columns, basemap, opacity, selected, onSelect, onHover,
    place, onPlaceClick, view, onViewport,
  } = props;
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const featuresRef = useRef<GeoJSON.Feature<GeoJSON.Polygon>[] | null>(null);
  const hoverRef = useRef<number | null>(null);
  const baseSymbolsRef = useRef<string[]>([]);
  const handlersRef = useRef({ onSelect, onHover, onZone, onPlaceClick, onViewport });
  const layerIdRef = useRef(layer.id);
  const [ready, setReady] = useState(false);
  handlersRef.current = { onSelect, onHover, onZone, onPlaceClick, onViewport };

  // --- inizializzazione -------------------------------------------------------
  useEffect(() => {
    if (!containerRef.current) return;
    registerForestProtocol();
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLES[0],
      bounds: region.bbox,
      // lascia spazio a sidebar e timeline
      fitBoundsOptions: { padding: viewPadding() },
      minZoom: 5,
      maxZoom: 15.5,
      maxPitch: 75,
      attributionControl: { compact: true },
    });
    mapRef.current = map;
    if (process.env.NODE_ENV !== "production") (window as unknown as { __map: MLMap }).__map = map;
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
    map.addControl(
      new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: false }),
      "top-right",
    );
    map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-left");
    // + e − funzionano anche senza aver prima cliccato la mappa (con la mappa attiva ci pensa MapLibre)
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t.closest?.("input, textarea, select, [contenteditable]") || containerRef.current?.contains(t)) return;
      if (e.key === "+" || e.key === "=") map.zoomIn();
      else if (e.key === "-" || e.key === "_") map.zoomOut();
    };
    window.addEventListener("keydown", onKey);

    // se lo stile della mappa di base non arriva (errore o attesa troppo lunga) si passa al ripiego successivo
    let styleIdx = 0;
    let styleLoaded = false;
    const nextStyle = () => {
      clearTimeout(styleTimer);
      if (styleLoaded || styleIdx >= STYLES.length - 1) return;
      map.setStyle(STYLES[++styleIdx], { diff: false });
      styleTimer = setTimeout(nextStyle, STYLE_TIMEOUT_MS);
    };
    let styleTimer = setTimeout(nextStyle, STYLE_TIMEOUT_MS);
    map.on("error", (e) => {
      if (!styleLoaded && !("sourceId" in e) && !("tile" in e)) nextStyle();
    });
    // basta che arrivi lo stile: su una rete lenta le prime tessere possono metterci più del limite, senza bisogno di ripieghi
    map.on("style.load", () => {
      styleLoaded = true;
      clearTimeout(styleTimer);
    });

    map.on("load", () => {
      styleLoaded = true;
      clearTimeout(styleTimer);
      const styleLayers = map.getStyle().layers ?? [];
      const firstSymbol = styleLayers.find((l) => l.type === "symbol")?.id;
      baseSymbolsRef.current = styleLayers.filter((l) => l.type === "symbol").map((l) => l.id);
      const uprightFont = styleLayers
        .map((l) => (l.type === "symbol" ? (l.layout?.["text-font"] as string[] | undefined) : undefined))
        .find((f) => Array.isArray(f) && !String(f[0]).includes("Italic"));

      map.addSource("dem", { type: "raster-dem", tiles: [TERRARIUM], tileSize: 256, encoding: "terrarium", maxzoom: 14, attribution: DEM_ATTRIBUTION });
      map.addSource("dem-terrain", { type: "raster-dem", tiles: [TERRARIUM], tileSize: 256, encoding: "terrarium", maxzoom: 14 });
      map.addLayer(
        {
          id: "hillshade",
          type: "hillshade",
          source: "dem",
          paint: {
            "hillshade-exaggeration": 0.5,
            "hillshade-shadow-color": "#000000",
            "hillshade-highlight-color": "#3e3a55",
            "hillshade-accent-color": "#0b0914",
          },
        },
        firstSymbol,
      );

      map.addSource("satellite", { type: "raster", tiles: [SATELLITE_TILES], tileSize: 256, maxzoom: 15, attribution: SATELLITE_ATTRIBUTION });
      map.addSource("topo", { type: "raster", tiles: TOPO_TILES, tileSize: 256, maxzoom: 17, attribution: TOPO_ATTRIBUTION });
      map.addLayer(
        { id: "base-satellite", type: "raster", source: "satellite", layout: { visibility: "none" }, paint: { "raster-brightness-max": 0.82, "raster-saturation": -0.15 } },
        "hillshade",
      );
      map.addLayer({ id: "base-topo", type: "raster", source: "topo", layout: { visibility: "none" }, paint: { "raster-brightness-max": 0.92 } }, "hillshade");

      map.addSource("mask", { type: "geojson", data: maskGeometry(boundary) });
      map.addLayer({ id: "mask", type: "fill", source: "mask", paint: { "fill-color": "#05030a", "fill-opacity": 0.55 } }, firstSymbol);

      map.addSource("cells", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({ id: "cells-fill", type: "fill", source: "cells", paint: { "fill-color": "#000", "fill-opacity": 0 } }, firstSymbol);
      // Carta dei boschi: il bosco reale sotto gli esagoni, che restano trasparenti ma rispondono a mouse e clic.
      // "nearest": le classi non si mescolano ai bordi quando si ingrandisce oltre le tessere
      map.addSource("forest-map", {
        type: "raster",
        tiles: [forestTilesUrl(null)],
        tileSize: 512,
        minzoom: FOREST_TILES_MINZOOM,
        maxzoom: FOREST_TILES_MAXZOOM,
        bounds: region.bbox,
        attribution: FOREST_ATTRIBUTION,
      });
      map.addLayer(
        {
          id: "forest-map",
          type: "raster",
          source: "forest-map",
          layout: { visibility: "none" },
          paint: { "raster-resampling": "nearest", "raster-fade-duration": 0 },
        },
        "cells-fill",
      );
      map.addLayer(
        {
          id: "cells-3d",
          type: "fill-extrusion",
          source: "cells",
          layout: { visibility: "none" },
          paint: { "fill-extrusion-color": "#000", "fill-extrusion-height": 0, "fill-extrusion-opacity": 0.92 },
        },
        firstSymbol,
      );
      map.addLayer(
        {
          id: "cells-grid",
          type: "line",
          source: "cells",
          minzoom: 11,
          paint: { "line-color": "#ffffff", "line-opacity": 0.07, "line-width": 0.6 },
        },
        firstSymbol,
      );
      map.addLayer({
        id: "cells-hover",
        type: "line",
        source: "cells",
        paint: {
          "line-color": "#ffffff",
          "line-width": 1.5,
          "line-opacity": ["case", ["boolean", ["feature-state", "hover"], false], 0.85, 0],
        },
      });

      map.addSource("outline", { type: "geojson", data: { type: "Feature", properties: {}, geometry: boundary } });
      map.addLayer({ id: "outline-glow", type: "line", source: "outline", paint: { "line-color": "#6f8dff", "line-width": 7, "line-blur": 6, "line-opacity": 0.18 } });
      map.addLayer({ id: "outline", type: "line", source: "outline", paint: { "line-color": "#bccaff", "line-width": 1, "line-opacity": 0.55 } });

      map.addSource("sightings", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "sightings-glow",
        type: "circle",
        source: "sightings",
        paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 6, 12, 12], "circle-color": SIGHTING_COLOR, "circle-blur": 1, "circle-opacity": 0.28 },
      });
      map.addLayer({
        id: "sightings",
        type: "circle",
        source: "sightings",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 2.6, 12, 5],
          "circle-color": SIGHTING_COLOR,
          "circle-stroke-color": "#0a0f2e",
          "circle-stroke-width": 1,
        },
      });

      map.addSource("zones", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      // senza mappa di base (ultimo ripiego) i caratteri vengono da OpenFreeMap, che ha Noto Sans
      const font = uprightFont ?? ["Noto Sans Regular"];
      // alone scuro sotto gli anelli: senza, il rosso e il bianco sparivano sulle celle chiare della previsione
      map.addLayer({
        id: "zones-halo",
        type: "circle",
        source: "zones",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 4.7, 11, 9.7],
          "circle-color": "rgba(0,0,0,0)",
          "circle-stroke-color": "#06040d",
          "circle-stroke-width": ["case", ["get", "r"], 4.2, ["match", ["get", "a"], "alta", 5, "media", 4.2, 3.7]],
          "circle-stroke-opacity": ["interpolate", ["linear"], ["zoom"], 8.5, ["match", ["get", "a"], "bassa", 0.45, 0.7], 10.5, ["case", ["get", "r"], 0.9, ["match", ["get", "a"], "bassa", 0.6, 0.9]]],
        },
      });
      map.addLayer({
        id: "zones-ring",
        type: "circle",
        source: "zones",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 6, 11, 11],
          "circle-color": "rgba(0,0,0,0)",
          "circle-stroke-color": ["case", ["get", "r"], "#ff3355", "#f4f0ff"],
          // affidabilità delle fonti: anello più spesso e acceso se alta, tenue se bassa; le aree vietate restano sempre ben visibili
          "circle-stroke-width": ["case", ["get", "r"], 1.6, ["match", ["get", "a"], "alta", 2.4, "media", 1.6, 1.1]],
          // da lontano un poco più tenui, per non coprire la previsione; avvicinandosi si accendono
          "circle-stroke-opacity": [
            "interpolate", ["linear"], ["zoom"],
            8.5, ["case", ["get", "r"], 0.8, ["match", ["get", "a"], "alta", 0.85, "media", 0.65, 0.4]],
            10.5, ["case", ["get", "r"], 0.9, ["match", ["get", "a"], "alta", 1, "media", 0.85, 0.5]],
          ],
        },
      });
      map.addLayer({
        id: "zones-dot",
        type: "circle",
        source: "zones",
        paint: {
          "circle-radius": 2,
          "circle-color": ["case", ["get", "r"], "#ff3355", "#f4f0ff"],
          "circle-opacity": ["interpolate", ["linear"], ["zoom"], 8.5, 0.6, 10.5, ["case", ["get", "r"], 1, ["match", ["get", "a"], "bassa", 0.5, 1]]],
        },
      });
      map.addLayer({
        id: "zones-label",
        type: "symbol",
        source: "zones",
        minzoom: 7.6,
        layout: {
          "text-field": ["get", "label"],
          "text-font": font,
          "text-size": 11,
          "text-offset": [0, 1.3],
          "text-anchor": "top",
          "text-max-width": 9,
          "text-optional": true,
        },
        paint: { "text-color": "#ece8fb", "text-halo-color": "#06040d", "text-halo-width": 1.4 },
      });
      // zone conosciute con buone condizioni: cerchio bianco pieno, senza graduatoria (il verde è della previsione)
      map.addLayer({
        id: "zones-best",
        type: "circle",
        source: "zones",
        filter: ["get", "k"],
        paint: { "circle-radius": 6.5, "circle-color": "#f4f0ff", "circle-stroke-color": "#06040d", "circle-stroke-width": 3 },
      });

      map.addSource("selected", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({ id: "selected-glow", type: "line", source: "selected", paint: { "line-color": "#6f8dff", "line-width": 8, "line-blur": 6, "line-opacity": 0.6 } });
      map.addLayer({ id: "selected-line", type: "line", source: "selected", paint: { "line-color": "#ffffff", "line-width": 2 } });

      map.setSky({
        "sky-color": "#120a24",
        "sky-horizon-blend": 0.6,
        "horizon-color": "#2a1240",
        "horizon-fog-blend": 0.7,
        "fog-color": "#06040d",
        "fog-ground-blend": 0.5,
        "atmosphere-blend": 0.4,
      });

      const setHover = (id: number | null) => {
        if (hoverRef.current !== null) map.setFeatureState({ source: "cells", id: hoverRef.current }, { hover: false });
        hoverRef.current = id;
        if (id !== null) map.setFeatureState({ source: "cells", id }, { hover: true });
      };
      const onCellMove = (e: MapLayerMouseEvent) => {
        const f = e.features?.[0];
        if (!f || typeof f.id !== "number") return;
        if (f.id !== hoverRef.current) setHover(f.id);
        map.getCanvas().style.cursor = "pointer";
        handlersRef.current.onHover({
          kind: "cell",
          index: f.id,
          x: e.point.x,
          y: e.point.y,
          forest: layerIdRef.current === "forest" ? forestClassAt(e.lngLat.lng, e.lngLat.lat, map.getZoom()) : undefined,
        });
      };
      const onCellLeave = () => {
        setHover(null);
        map.getCanvas().style.cursor = "";
        handlersRef.current.onHover(null);
      };
      for (const id of ["cells-fill", "cells-3d"]) {
        map.on("mousemove", id, onCellMove);
        map.on("mouseleave", id, onCellLeave);
      }
      map.on("mousemove", "sightings", (e) => {
        const p = e.features?.[0]?.properties;
        if (!p) return;
        handlersRef.current.onHover({ kind: "sighting", species: p.s, year: p.y, month: p.m, x: e.point.x, y: e.point.y });
      });
      map.on("mousemove", "zones-ring", (e) => {
        const p = e.features?.[0]?.properties;
        if (!p) return;
        map.getCanvas().style.cursor = "pointer";
        handlersRef.current.onHover({ kind: "zone", id: p.id, x: e.point.x, y: e.point.y });
      });
      map.on("mouseleave", "zones-ring", () => {
        map.getCanvas().style.cursor = "";
        handlersRef.current.onHover(null);
      });
      map.on("click", (e) => {
        if (map.getLayoutProperty("zones-ring", "visibility") !== "none") {
          const z = map.queryRenderedFeatures(e.point, { layers: ["zones-ring"] })[0];
          if (z) {
            handlersRef.current.onZone(z.properties.id);
            return;
          }
        }
        const hits = map.queryRenderedFeatures(e.point, { layers: ["cells-fill", "cells-3d"].filter((l) => map.getLayoutProperty(l, "visibility") !== "none") });
        const f = hits.find((h) => typeof h.id === "number");
        handlersRef.current.onSelect(f ? (f.id as number) : null, { lon: e.lngLat.lng, lat: e.lngLat.lat });
      });

      const reportViewport = () => {
        // conta la parte libera dai pannelli: sotto la linea del tempo e il pannello non si vede niente
        const b = map.getBounds();
        const box = map.getContainer().getBoundingClientRect();
        const phone = window.matchMedia(MOBILE_QUERY).matches;
        const side = phone ? null : document.querySelector(".sidebar")?.getBoundingClientRect();
        const below = document.querySelector(".timeline")?.getBoundingClientRect();
        const left = Math.min(box.width * 0.6, Math.max(0, (side?.right ?? 0) - box.left));
        const bottom = Math.max(box.height * 0.4, Math.min(box.height, (below?.top ?? box.bottom) - box.top));
        const top = phone ? Math.min(130, bottom / 3) : 0;
        const pts = [[left, top], [box.width, top], [left, bottom], [box.width, bottom]].map(([x, y]) => map.unproject([x, y]));
        const lon = pts.map((p) => p.lng);
        const lat = pts.map((p) => p.lat);
        handlersRef.current.onViewport?.({
          bbox: [Math.max(b.getWest(), Math.min(...lon)), Math.max(b.getSouth(), Math.min(...lat)), Math.min(b.getEast(), Math.max(...lon)), Math.min(b.getNorth(), Math.max(...lat))],
          zoom: map.getZoom(),
        });
      };
      map.on("moveend", reportViewport);
      reportViewport();

      setReady(true);
    });

    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(styleTimer);
      map.remove();
      mapRef.current = null;
    };
    // la mappa si crea una volta sola; i dati arrivano dagli effetti sotto
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- geometrie degli esagoni (una volta per dataset) --------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    featuresRef.current = cells.h3.map((h, i) => ({
      type: "Feature",
      id: i,
      properties: {},
      geometry: { type: "Polygon", coordinates: [cellToBoundary(h, true)] },
    }));
    (map.getSource("cells") as GeoJSONSource).setData({ type: "FeatureCollection", features: featuresRef.current });
  }, [ready, cells]);

  // --- valori del giorno/livello → feature-state ------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    for (let i = 0; i < cells.n; i++) {
      const v = values ? (layer.daily ? values[i * span + dayIdx] : values[i]) : NaN;
      map.setFeatureState({ source: "cells", id: i }, { v: Number.isFinite(v) ? v : null });
    }
  }, [ready, cells, values, layer, span, dayIdx]);

  // --- colonne: solo le celle con un valore ------------------------------------
  // L'opacità delle colonne vale per tutto il livello: senza questo filtro le celle escluse resterebbero disegnate a terra
  // nel colore più basso, come se fossero poco favorevoli invece che fuori dai filtri.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !columns) return;
    const ids: number[] = [];
    for (let i = 0; i < cells.n; i++) if (values && Number.isFinite(layer.daily ? values[i * span + dayIdx] : values[i])) ids.push(i);
    map.setFilter("cells-3d", ids.length === cells.n ? null : ids.length ? (["match", ["id"], ids, true, false] as unknown as FilterSpecification) : ["==", ["id"], -1]);
  }, [ready, cells, values, layer, span, dayIdx, columns]);

  // --- stile in funzione del livello ------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    layerIdRef.current = layer.id;
    // col tipo di bosco si vede la Carta dei boschi al posto degli esagoni (e niente colonne 3D)
    const forestMap = layer.id === "forest";
    map.setLayoutProperty("forest-map", "visibility", forestMap ? "visible" : "none");
    // all'opacità di default (0,9) i colori dei boschi sono quelli verificati con il validatore
    map.setPaintProperty("forest-map", "raster-opacity", opacity);
    map.setPaintProperty("cells-fill", "fill-color", forestMap ? GLOW_COLOR : colorExpr(layer));
    map.setPaintProperty(
      "cells-fill",
      "fill-opacity",
      ["*", opacity, forestMap ? GLOW_OPACITY : opacityExpr(layer, isolate)] as unknown as ExpressionSpecification,
    );
    map.setPaintProperty("cells-3d", "fill-extrusion-opacity", 0.92 * opacity);
    map.setPaintProperty("cells-3d", "fill-extrusion-color", colorExpr(layer));
    map.setPaintProperty("cells-3d", "fill-extrusion-height", heightExpr(layer));
    map.setLayoutProperty("cells-3d", "visibility", columns && !forestMap ? "visible" : "none");
    map.setLayoutProperty("cells-fill", "visibility", columns && !forestMap ? "none" : "visible");
    map.setLayoutProperty("cells-grid", "visibility", forestMap ? "none" : "visible");
  }, [ready, layer, isolate, columns, opacity]);

  // isolando una classe o un gruppo dalla legenda, le tessere della Carta dei boschi si ricolorano
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.getSource<maplibregl.RasterTileSource>("forest-map")?.setTiles([forestTilesUrl(layer.id === "forest" ? isolate : null)]);
  }, [ready, layer.id, isolate]);

  // --- sfondo -----------------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.setLayoutProperty("base-satellite", "visibility", basemap === "satellite" ? "visible" : "none");
    map.setLayoutProperty("base-topo", "visibility", basemap === "topo" ? "visible" : "none");
    // OpenTopoMap ha già rilievo ed etichette proprie
    map.setLayoutProperty("hillshade", "visibility", basemap === "topo" ? "none" : "visible");
    map.setPaintProperty("hillshade", "hillshade-exaggeration", basemap === "satellite" ? 0.25 : 0.5);
    for (const id of baseSymbolsRef.current) map.setLayoutProperty(id, "visibility", basemap === "topo" ? "none" : "visible");
    map.setPaintProperty("mask", "fill-opacity", basemap === "dark" ? 0.55 : 0.4);
  }, [ready, basemap]);

  // --- avvistamenti -----------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    (map.getSource("sightings") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: sightings.map((s) => ({
        type: "Feature",
        properties: { s: s.species, y: s.year, m: s.month },
        geometry: { type: "Point", coordinates: [s.lon, s.lat] },
      })),
    });
    for (const id of ["sightings", "sightings-glow"]) map.setLayoutProperty(id, "visibility", showSightings ? "visible" : "none");
  }, [ready, sightings, showSightings]);

  // --- zone note -------------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    (map.getSource("zones") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: zones.map((z) => ({
        type: "Feature",
        properties: { id: z.id, k: bestZones.includes(z.id), r: z.restricted, a: z.reliability, label: z.name.split(" (")[0].split(" / ")[0] },
        geometry: { type: "Point", coordinates: [z.lon, z.lat] },
      })),
    });
    for (const id of ["zones-halo", "zones-ring", "zones-dot", "zones-label", "zones-best"]) map.setLayoutProperty(id, "visibility", showZones ? "visible" : "none");
  }, [ready, zones, showZones, bestZones]);

  // --- selezione --------------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const feats = featuresRef.current;
    const f = selected !== null && feats ? feats[selected] : null;
    (map.getSource("selected") as GeoJSONSource).setData({ type: "FeatureCollection", features: f ? [f] : [] });
  }, [ready, selected]);

  // --- luogo cercato ------------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !place) return;
    const el = document.createElement("button");
    el.className = "place-pin";
    el.setAttribute("aria-label", `Scheda del luogo: ${place.name}`);
    const label = document.createElement("span");
    label.className = "place-pin-label";
    label.textContent = place.name;
    const dot = document.createElement("span");
    dot.className = "place-pin-dot";
    el.append(label, dot);
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      handlersRef.current.onPlaceClick();
    });
    // il centro del punto luminoso (14 px) cade sulle coordinate
    const pin = new maplibregl.Marker({ element: el, anchor: "bottom", offset: [0, 7] }).setLngLat([place.lon, place.lat]).addTo(map);
    return () => {
      pin.remove();
    };
  }, [ready, place]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !view) return;
    // un punto diventa un riquadro di ~1 km: maxZoom fissa lo zoom, il margine evita i pannelli
    const b = view.bbox ?? [view.lon - 0.006, view.lat - 0.004, view.lon + 0.006, view.lat + 0.004];
    map.fitBounds(b, { padding: viewPadding(view.cover), maxZoom: 13, duration: 1600 });
  }, [ready, view]);

  // --- rilievo 3D -------------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    if (terrain3d) {
      map.setTerrain({ source: "dem-terrain", exaggeration: 1.35 });
      if (map.getPitch() < 30) map.easeTo({ pitch: 58, duration: 900 });
    } else {
      map.setTerrain(null);
      if (!columns) map.easeTo({ pitch: 0, duration: 700 });
    }
  }, [ready, terrain3d, columns]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !columns) return;
    if (map.getPitch() < 30) map.easeTo({ pitch: 50, bearing: -12, duration: 900 });
  }, [ready, columns]);

  // nomi per chi usa un lettore di schermo (e suggerimenti dei pulsanti) nella lingua scelta: MapLibre li mette in inglese
  useEffect(() => {
    const root = containerRef.current;
    if (!ready || !root) return;
    root.querySelector(".maplibregl-canvas")?.setAttribute(
      "aria-label",
      t("Mappa di previsione dei funghi, {r}. Frecce per spostarla, + e − per lo zoom. Per andare in un luogo usa la ricerca.", { r: region.name }),
    );
    const names: [string, string][] = [
      [".maplibregl-ctrl-zoom-in", t("Ingrandisci")],
      [".maplibregl-ctrl-zoom-out", t("Rimpicciolisci")],
      [".maplibregl-ctrl-compass", t("Trascina per ruotare la mappa, tocca per rimettere il nord in alto")],
      [".maplibregl-ctrl-geolocate:not(:disabled)", t("Trova la mia posizione")],
      [".maplibregl-ctrl-attrib-button", t("Fonti della mappa")],
    ];
    for (const [sel, name] of names) {
      const el = root.querySelector<HTMLElement>(sel);
      el?.setAttribute("aria-label", name);
      if (el) el.title = name;
    }
  }, [ready, t, region]);

  return <div ref={containerRef} className="map" />;
}
