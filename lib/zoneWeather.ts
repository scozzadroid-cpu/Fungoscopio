// Meteo preciso da vicino: avvicinandosi si scaricano nodi più fitti della griglia di base, a riquadri fissi, e si
// sovrappongono al meteo di base sulle celle che vi ricadono.
import { LAPSE_RATE, southExposure, type CellWeather, type Cells } from "./model";
import type { WeatherGrid } from "./regions";
import type { WeatherTile } from "./types";

export type Bbox = [number, number, number, number];

/**
 * Livelli di dettaglio: il passo di base diviso per `divisor`, dallo zoom `zoom` in su. Errore medio rispetto al
 * modello a 2 km su 240 punti e 14 giorni (27/12/2026): base 5,3 mm e 0,95 °C, metà passo 3,5 mm e 0,73 °C, un quarto
 * 2,8 mm e 0,50 °C.
 */
export const ZONE_LEVELS = [
  { divisor: 2, zoom: 9, km: 6 },
  { divisor: 4, zoom: 10.5, km: 3 },
] as const;
export const ZONE_MIN_ZOOM = ZONE_LEVELS[0].zoom;

/** Nodi per lato di un riquadro: piccolo, così si scarica poco oltre la vista e chi guarda la stessa valle riusa la cache. */
export const TILE_NODES = 4;
/**
 * Riquadri per vista al massimo, dal centro in fuori. Un riquadro mai scaricato vale circa 45 delle 600 chiamate al
 * minuto gratuite di Open-Meteo (16 nodi, 6 variabili, due mesi scarsi): 12 stanno sotto il limite.
 */
export const VIEW_MAX_TILES = 12;
/** Riquadri tenuti insieme: escono quelli guardati da più tempo. */
export const TILES_KEEP = 60;

export interface TileId {
  level: number;
  /** Riga e colonna del riquadro, contate dall'origine della griglia di base. */
  i: number;
  j: number;
}
export const tileKey = (t: TileId) => `${t.level}/${t.i}/${t.j}`;

export const zoneLevel = (zoom: number) => ZONE_LEVELS.findLastIndex((l) => zoom >= l.zoom);
export const levelStep = (base: WeatherGrid, level: number) => base.step / ZONE_LEVELS[level].divisor;

/** I 16 nodi di un riquadro, come griglia. */
export function tileGrid(base: WeatherGrid, { level, i, j }: TileId): WeatherGrid {
  const step = levelStep(base, level);
  return { lat0: base.lat0 + i * TILE_NODES * step, lon0: base.lon0 + j * TILE_NODES * step, step, nlat: TILE_NODES, nlon: TILE_NODES };
}

const tileOf = (node: number) => Math.floor(node / TILE_NODES);

/** Riquadri che servono almeno a una cella della regione: gli altri non si chiedono mai. */
export function regionTiles(base: WeatherGrid, cells: Pick<Cells, "n" | "lat" | "lon">, level: number): Set<string> {
  const step = levelStep(base, level);
  const out = new Set<string>();
  for (let c = 0; c < cells.n; c++) {
    const i0 = Math.floor((cells.lat[c] - base.lat0) / step);
    const j0 = Math.floor((cells.lon[c] - base.lon0) / step);
    for (const i of [i0, i0 + 1]) for (const j of [j0, j0 + 1]) out.add(tileKey({ level, i: tileOf(i), j: tileOf(j) }));
  }
  return out;
}

/** Riquadri della vista, dal centro in fuori. */
export function viewTiles(base: WeatherGrid, view: Bbox, level: number, region: Set<string>): TileId[] {
  const step = levelStep(base, level);
  const [w, s, e, n] = view;
  if (!(e > w && n > s)) return [];
  const range = (lo: number, hi: number, origin: number) => [tileOf(Math.floor((lo - origin) / step)), tileOf(Math.ceil((hi - origin) / step))];
  const [i0, i1] = range(s, n, base.lat0);
  const [j0, j1] = range(w, e, base.lon0);
  const ci = ((s + n) / 2 - base.lat0) / step / TILE_NODES - 0.5;
  const cj = ((w + e) / 2 - base.lon0) / step / TILE_NODES - 0.5;
  const out: TileId[] = [];
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (region.has(tileKey({ level, i, j }))) out.push({ level, i, j });
  const far = (t: TileId) => (t.i - ci) ** 2 + ((t.j - cj) * 0.7) ** 2;
  return out.sort((a, b) => far(a) - far(b)).slice(0, VIEW_MAX_TILES);
}

/** Parametri della richiesta: gli stessi per tutti, quindi la stessa cache. */
export const tileQuery = (region: string, t: TileId) => `region=${region}&level=${t.level}&i=${t.i}&j=${t.j}`;

/**
 * Meteo di base con i nodi fitti sopra, un livello alla volta. Un nodo conta solo se ha intorno tutti i suoi vicini:
 * sul bordo della parte scaricata il valore sfuma in quello di sotto, e sulla mappa non restano gradini. I vicini fuori
 * regione (`regions`) non arriveranno mai e non si aspettano. I giorni si abbinano per data; un giorno che il riquadro non ha resta quello di base.
 */
export function refineWeather(base: CellWeather, cells: Cells, grid: WeatherGrid, tiles: WeatherTile[], regions: Set<string>[]): CellWeather {
  if (!tiles.length) return base;
  const nd = base.nDays;
  const out: CellWeather = {
    ...base,
    precip: base.precip.slice(),
    tmean: base.tmean.slice(),
    tmin: base.tmin.slice(),
    tmax: base.tmax.slice(),
    et0: base.et0.slice(),
    gust: base.gust?.slice(),
  };
  ZONE_LEVELS.forEach((_, level) => {
    const loaded = new Map<number, { tile: WeatherTile; days: Int16Array }>();
    const id = (ti: number, tj: number) => ti * 1000 + tj;
    let [iMin, iMax, jMin, jMax] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const tile of tiles) {
      if (tile.level !== level) continue;
      loaded.set(id(tile.i, tile.j), { tile, days: Int16Array.from(base.dates, (d) => tile.dates.indexOf(d)) });
      iMin = Math.min(iMin, tile.i * TILE_NODES);
      iMax = Math.max(iMax, (tile.i + 1) * TILE_NODES);
      jMin = Math.min(jMin, tile.j * TILE_NODES);
      jMax = Math.max(jMax, (tile.j + 1) * TILE_NODES);
    }
    if (!loaded.size) return;
    const step = levelStep(grid, level);
    const at = (i: number, j: number) => loaded.get(id(tileOf(i), tileOf(j)));
    const solid = new Map<number, boolean>();
    const inner = (i: number, j: number) => {
      const node = i * 100000 + j;
      let ok = solid.get(node);
      if (ok === undefined) {
        ok = true;
        for (let a = -1; a <= 1 && ok; a++)
          for (let b = -1; b <= 1 && ok; b++) ok = !!at(i + a, j + b) || ((a !== 0 || b !== 0) && !regions[level].has(`${level}/${tileOf(i + a)}/${tileOf(j + b)}`));
        solid.set(node, ok);
      }
      return ok;
    };
    for (let c = 0; c < cells.n; c++) {
      const gi = (cells.lat[c] - grid.lat0) / step;
      const gj = (cells.lon[c] - grid.lon0) / step;
      if (gi < iMin - 1 || gi > iMax || gj < jMin - 1 || gj > jMax) continue;
      const i0 = Math.floor(gi);
      const j0 = Math.floor(gj);
      if (!at(i0, j0) && !at(i0 + 1, j0) && !at(i0, j0 + 1) && !at(i0 + 1, j0 + 1)) continue;
      const fi = gi - i0;
      const fj = gj - j0;
      const corners: { tile: WeatherTile; days: Int16Array; k: number; w: number; dt: number }[] = [];
      for (const [i, j, w] of [
        [i0, j0, (1 - fi) * (1 - fj)],
        [i0, j0 + 1, (1 - fi) * fj],
        [i0 + 1, j0, fi * (1 - fj)],
        [i0 + 1, j0 + 1, fi * fj],
      ]) {
        const hit = at(i, j);
        if (!hit || w <= 0 || !inner(i, j)) continue;
        const k = (i - hit.tile.i * TILE_NODES) * TILE_NODES + (j - hit.tile.j * TILE_NODES);
        corners.push({ ...hit, k, w, dt: (hit.tile.elev[k] - cells.elev[c]) * LAPSE_RATE + southExposure(cells.slope[c], cells.aspect[c]) });
      }
      if (!corners.length) continue;
      for (let d = 0; d < nd; d++) {
        const x = c * nd + d;
        let rest = 1;
        let p = 0, tm = 0, tn = 0, tx = 0, e = 0, g = 0;
        for (const { tile, days, k, w, dt } of corners) {
          const q = days[d];
          if (q < 0) continue;
          rest -= w;
          p += tile.precip[k][q] * w;
          tm += (tile.tmean[k][q] + dt) * w;
          tn += (tile.tmin[k][q] + dt) * w;
          tx += (tile.tmax[k][q] + dt) * w;
          e += tile.et0[k][q] * w;
          g += tile.gust[k][q] * w;
        }
        if (rest === 1) continue;
        rest = Math.max(0, rest);
        out.precip[x] = p + out.precip[x] * rest;
        out.tmean[x] = tm + out.tmean[x] * rest;
        out.tmin[x] = tn + out.tmin[x] * rest;
        out.tmax[x] = tx + out.tmax[x] * rest;
        out.et0[x] = e + out.et0[x] * rest;
        if (out.gust) out.gust[x] = g + out.gust[x] * rest;
      }
    }
  });
  return out;
}
