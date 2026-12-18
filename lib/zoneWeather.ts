// Meteo di dettaglio per la zona che si sta guardando: la griglia di base (circa 10 km) dimezza il passo e si
// scarica solo dove serve, poi sostituisce il meteo di base sulle celle che ricadono nella zona.
import { interpolateWeather, type CellWeather, type Cells } from "./model";
import type { WeatherGrid } from "./regions";
import type { WeatherPayload } from "./types";

export type Bbox = [number, number, number, number];

/** Il passo di dettaglio è quello della griglia di base diviso per questo numero (nodi ogni ~7 km). */
export const ZONE_DIVISOR = 2;
/**
 * Nodi per zona. Ogni nodo costa a Open-Meteo 60 giorni di storico più la previsione: con questo tetto una zona
 * richiede come un terzo del meteo di tutto il Piemonte, e resta nei limiti gratuiti.
 */
export const ZONE_MAX_NODES = 150;
/** Più lontano di così la vista è troppo larga e il meteo di dettaglio ne coprirebbe solo il centro. */
export const ZONE_MIN_ZOOM = 9;

/** Zone caricate insieme al massimo: le più vecchie escono (la memoria è ~40 MB per il meteo di tutte le celle). */
export const ZONE_KEEP = 6;

/**
 * Griglia di dettaglio per una vista: nodi sul reticolo che suddivide la griglia di base (richieste uguali finiscono
 * nella stessa cache), un nodo di margine tutto intorno e al massimo ZONE_MAX_NODES attorno al centro della vista.
 * `limit` è il riquadro della regione: fuori non ci sono celle.
 */
export function zoneGrid(base: WeatherGrid, view: Bbox, limit: Bbox): WeatherGrid | null {
  const step = base.step / ZONE_DIVISOR;
  const [w, s, e, n] = view;
  if (!(e > w && n > s)) return null;
  let nlon = Math.ceil((e - w) / step) + 2;
  let nlat = Math.ceil((n - s) / step) + 2;
  // il riquadro della regione, in nodi
  const iMin = Math.floor((limit[1] - base.lat0) / step);
  const iMax = Math.ceil((limit[3] - base.lat0) / step);
  const jMin = Math.floor((limit[0] - base.lon0) / step);
  const jMax = Math.ceil((limit[2] - base.lon0) / step);
  nlat = Math.min(nlat, iMax - iMin + 1);
  nlon = Math.min(nlon, jMax - jMin + 1);
  if (nlat * nlon > ZONE_MAX_NODES) {
    const k = Math.sqrt(ZONE_MAX_NODES / (nlat * nlon));
    nlat = Math.max(3, Math.floor(nlat * k));
    nlon = Math.max(3, Math.floor(nlon * k));
  }
  const place = (center: number, lat0: number, count: number, lo: number, hi: number) => {
    const first = Math.round((center - lat0) / step - (count - 1) / 2);
    return Math.max(lo, Math.min(hi - count + 1, first));
  };
  const i0 = place((s + n) / 2, base.lat0, nlat, iMin, iMax);
  const j0 = place((w + e) / 2, base.lon0, nlon, jMin, jMax);
  return { lat0: base.lat0 + i0 * step, lon0: base.lon0 + j0 * step, step, nlat, nlon };
}

/** Riquadro coperto dai nodi di una griglia. */
export const gridBbox = (g: WeatherGrid): Bbox => [g.lon0, g.lat0, g.lon0 + (g.nlon - 1) * g.step, g.lat0 + (g.nlat - 1) * g.step];

const inside = (inner: Bbox, outer: Bbox) => inner[0] >= outer[0] - 1e-9 && inner[1] >= outer[1] - 1e-9 && inner[2] <= outer[2] + 1e-9 && inner[3] <= outer[3] + 1e-9;

/** La zona che si caricherebbe adesso è già dentro una delle zone caricate. */
export const zoneCovered = (want: WeatherGrid, loaded: WeatherPayload[]) =>
  loaded.some((z) => z.grid.step === want.step && inside(gridBbox(want), gridBbox(z.grid)));

/** Parametri della richiesta: sempre sul reticolo e senza decimali in più, per avere lo stesso indirizzo (e la stessa cache). */
export const zoneQuery = (region: string, g: WeatherGrid) =>
  `region=${region}&lat0=${g.lat0.toFixed(5)}&lon0=${g.lon0.toFixed(5)}&nlat=${g.nlat}&nlon=${g.nlon}`;

/**
 * Meteo di base con le zone di dettaglio sopra: le celle dentro ogni zona prendono i valori interpolati sui nodi
 * fitti, le altre restano uguali. Le zone si applicano in ordine, l'ultima prevale dove si sovrappongono. I giorni
 * si abbinano per data, così una zona scaricata con una finestra diversa dal meteo di base non lo sposta.
 */
export function refineWeather(base: CellWeather, cells: Cells, zones: WeatherPayload[]): CellWeather {
  if (!zones.length) return base;
  const n = base.nDays;
  const out: CellWeather = {
    ...base,
    precip: base.precip.slice(),
    tmean: base.tmean.slice(),
    tmin: base.tmin.slice(),
    tmax: base.tmax.slice(),
    et0: base.et0.slice(),
    gust: base.gust?.slice(),
    etFactor: base.etFactor.slice(),
  };
  for (const z of zones) {
    const dayMap = base.dates.map((d) => z.dates.indexOf(d));
    if (dayMap.every((k) => k < 0)) continue;
    const [w, s, e, nn] = gridBbox(z.grid);
    const idx: number[] = [];
    for (let i = 0; i < cells.n; i++) if (cells.lat[i] >= s && cells.lat[i] <= nn && cells.lon[i] >= w && cells.lon[i] <= e) idx.push(i);
    if (!idx.length) continue;
    const sub = {
      n: idx.length,
      lat: Float64Array.from(idx, (i) => cells.lat[i]),
      lon: Float64Array.from(idx, (i) => cells.lon[i]),
      elev: Float32Array.from(idx, (i) => cells.elev[i]),
      slope: Float32Array.from(idx, (i) => cells.slope[i]),
      aspect: Float32Array.from(idx, (i) => cells.aspect[i]),
    };
    const fine = interpolateWeather(sub, z);
    const zn = fine.nDays;
    const copy = (to: Float32Array, from: Float32Array, k: number, ci: number) => {
      for (let d = 0; d < n; d++) if (dayMap[d] >= 0) to[ci * n + d] = from[k * zn + dayMap[d]];
    };
    idx.forEach((ci, k) => {
      copy(out.precip, fine.precip, k, ci);
      copy(out.tmean, fine.tmean, k, ci);
      copy(out.tmin, fine.tmin, k, ci);
      copy(out.tmax, fine.tmax, k, ci);
      copy(out.et0, fine.et0, k, ci);
      if (out.gust && fine.gust) copy(out.gust, fine.gust, k, ci);
      out.etFactor[ci] = fine.etFactor[k];
    });
  }
  return out;
}
