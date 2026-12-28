"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Cells } from "@/lib/model";
import type { WeatherGrid } from "@/lib/regions";
import type { WeatherTile } from "@/lib/types";
import { TILES_KEEP, ZONE_LEVELS, regionTiles, tileKey, tileQuery, viewTiles, zoneLevel, type Bbox } from "@/lib/zoneWeather";

/** La mappa deve stare ferma almeno questo tempo prima di chiedere i nodi fitti: mentre si esplora non parte niente. */
const SETTLE_MS = 700;
/** Richieste insieme: di più e Open-Meteo risponde 429 "Too many concurrent requests". */
const PARALLEL = 3;
/** Dopo un errore si riprova da soli, passato il minuto del limite gratuito, non per sempre. */
const RETRY_MS = 65000;
const MAX_RETRIES = 2;
/** Un riquadro più vecchio si richiede quando lo si guarda di nuovo. */
const TILE_AGE_MS = 3 * 3600000;

export type ZoneState = "off" | "loading" | "on" | "error";
const NONE: WeatherTile[] = [];

/**
 * Meteo preciso della zona inquadrata: parte da solo quando la mappa si ferma da vicino. I riquadri di una vista entrano
 * tutti insieme, così la previsione si ricalcola una volta sola. `grid` è la griglia del meteo di base, null se il
 * dettaglio non ha senso (lettura generica, simulatore); `span` identifica la finestra di giorni.
 */
export function useZoneWeather(region: string, cells: Cells | null, grid: WeatherGrid | null, view: { bbox: Bbox; zoom: number } | null, span: string) {
  const [tiles, setTiles] = useState<{ span: string; list: WeatherTile[] }>({ span: "", list: NONE });
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState({ key: "", n: 0 });
  const got = useRef(new Map<string, { tile: WeatherTile; at: number }>());
  const lastSpan = useRef(span);

  const gridKey = grid ? `${grid.lat0}/${grid.lon0}/${grid.step}` : "";
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const regions = useMemo(() => (cells && grid ? ZONE_LEVELS.map((_, l) => regionTiles(grid, cells, l)) : null), [cells, gridKey]);
  const level = view ? zoneLevel(view.zoom) : -1;
  const wanted = useMemo(
    () => (regions && grid && view && level >= 0 ? viewTiles(grid, view.bbox, level, regions[level]) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [regions, view, level],
  );
  const wantedKey = wanted.map(tileKey).join(" ");
  const tries = retry.key === wantedKey ? retry.n : 0;

  useEffect(() => {
    // un'altra finestra di giorni (è passata la mezzanotte): i riquadri di prima non bastano più
    if (lastSpan.current !== span) {
      lastSpan.current = span;
      got.current.clear();
    }
    setFailed(false);
    if (!wanted.length) return;
    const fresh = (k: string) => Date.now() - (got.current.get(k)?.at ?? 0) < TILE_AGE_MS;
    const todo = wanted.filter((id) => !fresh(tileKey(id)));
    const stop = new AbortController();
    let again: ReturnType<typeof setTimeout> | undefined;

    const show = () => {
      // i riquadri in vista passano in fondo: a uscire sono quelli guardati da più tempo
      for (const id of wanted) {
        const k = tileKey(id);
        const v = got.current.get(k);
        if (v) {
          got.current.delete(k);
          got.current.set(k, v);
        }
      }
      for (const k of [...got.current.keys()].slice(0, Math.max(0, got.current.size - TILES_KEEP))) got.current.delete(k);
      const list = [...got.current.values()].map((v) => v.tile);
      setTiles((prev) => {
        const before = new Set(prev.list);
        return prev.span === span && prev.list.length === list.length && list.every((x) => before.has(x)) ? prev : { span, list };
      });
    };

    const timer = setTimeout(
      async () => {
        let errors = 0;
        let next = 0;
        const worker = async () => {
          while (next < todo.length && !stop.signal.aborted && !errors) {
            const id = todo[next++];
            try {
              const res = await fetch(`/api/weather/zone?${tileQuery(region, id)}`, { signal: stop.signal });
              if (!res.ok) throw new Error(`HTTP ${res.status}`);
              got.current.set(tileKey(id), { tile: await res.json(), at: Date.now() });
            } catch {
              errors++;
            }
          }
        };
        await Promise.all(Array.from({ length: PARALLEL }, worker));
        if (stop.signal.aborted) return;
        show();
        if (!errors) return;
        setFailed(true);
        if (tries < MAX_RETRIES) again = setTimeout(() => setRetry({ key: wantedKey, n: tries + 1 }), RETRY_MS);
      },
      todo.length ? SETTLE_MS : 0,
    );
    return () => {
      stop.abort();
      clearTimeout(timer);
      clearTimeout(again);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [region, wantedKey, span, tries]);

  const list = tiles.span === span ? tiles.list : NONE;
  const shown = useMemo(() => new Set(list.map(tileKey)), [list]);
  const state: ZoneState = !wanted.length ? "off" : wanted.every((id) => shown.has(tileKey(id))) ? "on" : failed ? "error" : "loading";
  return { tiles: list, regions, state, km: level >= 0 ? ZONE_LEVELS[level].km : 0, close: level >= 0 && wanted.length > 0 };
}
