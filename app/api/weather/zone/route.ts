import { NextResponse } from "next/server";
import { REGIONS, type WeatherGrid } from "@/lib/regions";
import { loadWeather } from "@/lib/openmeteo";
import { ZONE_DIVISOR, ZONE_MAX_NODES } from "@/lib/zoneWeather";
import piemonteNodes from "@/data/piemonte/weather-nodes.json";

// Griglia di base di ogni regione: il dettaglio ne dimezza il passo e ne resta sul reticolo.
const BASE_GRIDS: Record<string, WeatherGrid> = {
  piemonte: piemonteNodes.grid,
};

/** Un numero dei parametri, o NaN. */
const num = (v: string | null) => (v === null || v.trim() === "" ? NaN : Number(v));
/** Distanza dal reticolo, in passi: 0 se il valore cade su un nodo. */
const offLattice = (x: number, origin: number, step: number) => Math.abs((x - origin) / step - Math.round((x - origin) / step));

/**
 * Meteo di dettaglio per una zona: i nodi sono quelli del reticolo fitto contenuti nel riquadro richiesto. I parametri
 * si controllano uno a uno, perché ogni nodo costa a Open-Meteo: sul reticolo, dentro la regione, entro ZONE_MAX_NODES.
 */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const region = q.get("region") ?? "piemonte";
  const cfg = REGIONS[region];
  const base = BASE_GRIDS[region];
  if (!cfg || !base) return NextResponse.json({ error: `Regione non disponibile: ${region}` }, { status: 404 });

  const step = base.step / ZONE_DIVISOR;
  const lat0 = num(q.get("lat0"));
  const lon0 = num(q.get("lon0"));
  const nlat = num(q.get("nlat"));
  const nlon = num(q.get("nlon"));
  const [west, south, east, north] = cfg.bbox;
  const valid =
    [lat0, lon0, nlat, nlon].every(Number.isFinite) &&
    Number.isInteger(nlat) &&
    Number.isInteger(nlon) &&
    nlat >= 2 &&
    nlon >= 2 &&
    nlat * nlon <= ZONE_MAX_NODES &&
    offLattice(lat0, base.lat0, step) < 1e-3 &&
    offLattice(lon0, base.lon0, step) < 1e-3 &&
    lat0 >= south - 2 * step &&
    lon0 >= west - 2 * step &&
    lat0 + (nlat - 1) * step <= north + 2 * step &&
    lon0 + (nlon - 1) * step <= east + 2 * step;
  if (!valid) return NextResponse.json({ error: "Zona non valida" }, { status: 400 });

  // gli estremi si ribattono sul reticolo, così l'indirizzo di ogni nodo (e la sua cache) è sempre lo stesso
  const grid: WeatherGrid = {
    lat0: base.lat0 + Math.round((lat0 - base.lat0) / step) * step,
    lon0: base.lon0 + Math.round((lon0 - base.lon0) / step) * step,
    step,
    nlat,
    nlon,
  };
  try {
    const payload = await loadWeather(region, grid, Array.from({ length: nlat * nlon }, (_, k) => k));
    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": payload.degraded
          ? "public, s-maxage=600"
          : "public, s-maxage=3600, stale-while-revalidate=21600, stale-if-error=86400",
      },
    });
  } catch (err) {
    console.error("meteo di dettaglio non disponibile:", err);
    return NextResponse.json({ error: "Meteo di dettaglio non disponibile", detail: String(err) }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
