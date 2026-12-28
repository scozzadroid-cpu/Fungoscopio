import { NextResponse } from "next/server";
import { REGIONS, type WeatherGrid } from "@/lib/regions";
import { loadWeatherTile } from "@/lib/openmeteo";
import { ZONE_LEVELS, tileGrid } from "@/lib/zoneWeather";
import piemonteNodes from "@/data/piemonte/weather-nodes.json";

// Griglia di base di ogni regione: i riquadri si contano dalla sua origine.
const BASE_GRIDS: Record<string, WeatherGrid> = {
  piemonte: piemonteNodes.grid,
};

/** Un intero dei parametri, o NaN. */
const int = (v: string | null) => (v !== null && /^\d{1,3}$/.test(v) ? Number(v) : NaN);

/**
 * Un riquadro di meteo preciso: 16 nodi sul reticolo fitto del livello chiesto. I parametri sono tre interi dentro la
 * regione: gli indirizzi possibili sono pochi e uguali per tutti, e una vista già guardata da altri esce dalla cache.
 */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const region = q.get("region") ?? "piemonte";
  const cfg = REGIONS[region];
  const base = BASE_GRIDS[region];
  if (!cfg || !base) return NextResponse.json({ error: `Regione non disponibile: ${region}` }, { status: 404 });

  const id = { level: int(q.get("level")), i: int(q.get("i")), j: int(q.get("j")) };
  const grid = ZONE_LEVELS[id.level] && !Number.isNaN(id.i + id.j) ? tileGrid(base, id) : null;
  const [west, south, east, north] = cfg.bbox;
  const size = grid ? grid.step * grid.nlat : 0;
  if (!grid || grid.lat0 > north + size || grid.lat0 + size < south - size || grid.lon0 > east + size || grid.lon0 + size < west - size)
    return NextResponse.json({ error: "Zona non valida" }, { status: 400 });

  try {
    return NextResponse.json(await loadWeatherTile(grid, id), {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=21600, stale-if-error=86400" },
    });
  } catch (err) {
    console.error("meteo preciso non disponibile:", err);
    return NextResponse.json({ error: "Meteo preciso non disponibile" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
