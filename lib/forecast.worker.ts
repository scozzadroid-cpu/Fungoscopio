// Calcolo della previsione fuori dal thread della pagina: la mappa resta reattiva mentre lavora.
import { addToZones, zoneSize, type WatchedZone } from "./bestZones";
import { speciesForecast, type CellWeather, type HabitatCells } from "./model";
import { speciesById } from "./species";

export type ForecastRequest =
  | { type: "init"; cells: HabitatCells; cw: CellWeather }
  | { type: "forecast"; id: number; species: string[]; from: number; to: number; partial: boolean; zones: Pick<WatchedZone, "cells" | "species">[] };

/**
 * `done` = false per i risultati parziali: se richiesti (`partial`), il primo arriva appena c'è una specie
 * calcolata, poi al massimo uno ogni PARTIAL_EVERY_MS. Ogni aggiornamento costa un ridisegno della mappa,
 * quindi servono solo finché la mappa è vuota.
 */
export interface ForecastReply {
  id: number;
  out: Float32Array;
  /** Con due specie, i loro indici separati, per il confronto sulla mappa. */
  each?: Float32Array[];
  /** Indici delle celle delle zone conosciute, vedi `addToZones`. Solo a calcolo finito. */
  zones?: Float32Array;
  done: boolean;
}

const scope = self as unknown as {
  onmessage: ((e: MessageEvent<ForecastRequest>) => void) | null;
  postMessage(message: ForecastReply, transfer: Transferable[]): void;
};

/** Con più di 20 specie un aggiornamento per specie rallentava il calcolo stesso: la pagina ridisegnava di continuo. */
const PARTIAL_EVERY_MS = 2000;

let cells: HabitatCells | null = null;
let cw: CellWeather | null = null;

scope.onmessage = (e) => {
  const m = e.data;
  if (m.type === "init") {
    cells = m.cells;
    cw = m.cw;
    return;
  }
  if (!cells || !cw) return;
  const out = new Float32Array(cells.n * (m.to - m.from + 1));
  const span = m.to - m.from + 1;
  const each: Float32Array[] = [];
  const zones = new Float32Array(zoneSize(m.zones, span));
  let lastPost = 0;
  m.species.forEach((id, s) => {
    const t0 = performance.now();
    const v = speciesForecast(speciesById(id), cells!, cw!, m.from, m.to);
    if (m.species.length === 2) each.push(v.slice());
    addToZones(zones, m.zones, id, v, span);
    for (let o = 0; o < out.length; o++) if (v[o] > out[o]) out[o] = v[o];
    const done = s === m.species.length - 1;
    // le specie già in memoria non valgono un aggiornamento intermedio della mappa
    const now = performance.now();
    if (done || (m.partial && now - t0 > 40 && (lastPost === 0 || now - lastPost > PARTIAL_EVERY_MS))) {
      const copy = done ? out : out.slice();
      if (done) scope.postMessage({ id: m.id, out: copy, each: each.length === 2 ? each : undefined, zones, done }, [copy.buffer, zones.buffer, ...each.map((x) => x.buffer)]);
      else scope.postMessage({ id: m.id, out: copy, done }, [copy.buffer]);
      lastPost = now;
    }
  });
};
