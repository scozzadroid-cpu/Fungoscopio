"use client";

import { useEffect, useRef, useState } from "react";
import { forecastScores, speciesForecast, type CellWeather, type Cells } from "@/lib/model";
import { speciesById, type Species } from "@/lib/species";
import { addToZones, zoneSize, type WatchedZone } from "@/lib/bestZones";
import type { ForecastReply, ForecastRequest } from "@/lib/forecast.worker";

let seq = 0;
const NONE: WatchedZone[] = [];

interface Result {
  ids: string;
  cw: CellWeather;
  family: object | null;
  from: number;
  to: number;
  data: Float32Array;
  each?: Float32Array[];
  zones?: Float32Array;
  done: boolean;
}

/**
 * Previsione per le specie scelte, calcolata in un worker per non bloccare la mappa.
 * Cambiando specie resta visibile il calcolo precedente finché arriva il nuovo (`pending`);
 * le specie lunghe da calcolare arrivano a pezzi, una alla volta.
 * `family`: un oggetto che resta lo stesso finché resta la stessa finestra di giorni. Un `cw` con il meteo di dettaglio
 * di una zona, o il meteo preciso che sostituisce la lettura generica, resta della stessa famiglia, e il calcolo di
 * prima si tiene sulla mappa finché arriva quello nuovo.
 */
export function useForecast(species: Species[], cells: Cells | null, cw: CellWeather | null, from: number, to: number, family: object | null = cw, watched: WatchedZone[] = NONE) {
  const ids = species.map((s) => s.id).join(",");
  const workerRef = useRef<Worker | null>(null);
  const [broken, setBroken] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  // un calcolo su un altro meteo o un'altra finestra non è utilizzabile nemmeno in attesa del nuovo
  const usable = !!result && result.family === family && result.from === from && result.to === to;
  const usableRef = useRef(usable);
  // aggiornato prima dell'effetto che manda la richiesta (gli effetti girano nell'ordine in cui sono scritti)
  useEffect(() => {
    usableRef.current = usable;
  });

  useEffect(() => {
    if (!cells || !cw || broken) return;
    let w: Worker;
    try {
      w = new Worker(new URL("../lib/forecast.worker.ts", import.meta.url), { type: "module" });
    } catch {
      setBroken(true);
      return;
    }
    w.addEventListener("error", () => setBroken(true));
    const { n, elev, slope, ph, f1, f2, s1, cover, grass, mix } = cells;
    w.postMessage({ type: "init", cells: { n, elev, slope, ph, f1, f2, s1, cover, grass, mix }, cw } satisfies ForecastRequest);
    workerRef.current = w;
    return () => {
      w.terminate();
      workerRef.current = null;
    };
  }, [cells, cw, broken]);

  useEffect(() => {
    if (!cells || !cw) return;
    const list = ids.split(",");
    const w = workerRef.current;
    if (!w) {
      // senza worker si calcola qui, e la pagina si ferma per un attimo
      const zones = new Float32Array(zoneSize(watched, to - from + 1));
      for (const id of list) addToZones(zones, watched, id, speciesForecast(speciesById(id), cells, cw, from, to), to - from + 1);
      setResult({ ids, cw, family, from, to, zones, data: forecastScores(list.map(speciesById), cells, cw, from, to), each: list.length === 2 ? list.map((id) => speciesForecast(speciesById(id), cells, cw, from, to)) : undefined, done: true });
      return;
    }
    const id = ++seq;
    const onMessage = (e: MessageEvent<ForecastReply>) => {
      if (e.data.id === id) setResult({ ids, cw, family, from, to, data: e.data.out, each: e.data.each, zones: e.data.zones, done: e.data.done });
    };
    w.addEventListener("message", onMessage);
    // a pezzi solo se la mappa non ha ancora niente da mostrare
    w.postMessage({ type: "forecast", id, species: list, from, to, partial: !usableRef.current, zones: watched.map(({ cells, species }) => ({ cells, species })) } satisfies ForecastRequest);
    return () => w.removeEventListener("message", onMessage);
  }, [ids, cells, cw, family, from, to, broken, watched]);

  return {
    forecast: usable ? result!.data : null,
    /** Gli indici separati quando le specie sono due, nell'ordine in cui sono scelte. */
    each: usable && result!.ids === ids ? (result!.each ?? null) : null,
    /** La previsione è delle specie scelte adesso: mentre si calcola resta sulla mappa quella di prima. */
    current: usable && result!.ids === ids && result!.done,
    /** Indici nelle zone conosciute, nell'ordine di `watched`. */
    zoneScores: usable && result!.ids === ids && result!.zones?.length === zoneSize(watched, to - from + 1) ? result!.zones : null,
    pending: !usable || result!.cw !== cw || result!.ids !== ids || !result!.done,
    /** Si ricalcola solo perché è cambiato il meteo (stessa famiglia, stesse specie): la mappa mostra il calcolo di prima. */
    refreshing: usable && result!.ids === ids && result!.cw !== cw,
  };
}
