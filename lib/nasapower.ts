import type { WeatherGrid } from "./regions";

// Seconda fonte del meteo passato, indipendente da Open-Meteo: NASA POWER (rianalisi MERRA-2, pioggia GPM IMERG
// corretta), griglia di 0,5° × 0,625° (circa 50 km in Piemonte), dati pubblici senza chiave. Serve quando Open-Meteo
// non risponde o ha finito le chiamate al minuto. Una richiesta per variabile copre tutta la regione e tutti i giorni
// e risponde in circa un secondo. Gli ultimi 2–4 giorni di solito mancano ancora (valori -999).

const BASE = "https://power.larc.nasa.gov/api/temporal/daily/regional";
const TIMEOUT_MS = 20000;
/** Le richieste regionali vogliono un riquadro di almeno 2° per lato. */
const MIN_SPAN_DEG = 2;
/**
 * POWER non dà le raffiche, solo il vento massimo a 10 m (media su un'ora, m/s): la raffica si stima con un fattore
 * di raffica tarato su ERA5 (ottobre–dicembre 2025, 54 nodi in Piemonte: 1,6 dava raffiche medie di 19 km/h contro 31).
 */
const GUST_FACTOR = 2.5;

export interface PowerSeries {
  time: string[];
  values: {
    precipitation_sum: (number | null)[];
    temperature_2m_mean: (number | null)[];
    temperature_2m_min: (number | null)[];
    temperature_2m_max: (number | null)[];
    et0_fao_evapotranspiration: (number | null)[];
    wind_gusts_10m_max: (number | null)[];
  };
  elevation: number;
}

const PARAMS = ["PRECTOTCORR", "T2M", "T2M_MIN", "T2M_MAX", "WS10M_MAX"] as const;
type Param = (typeof PARAMS)[number];

interface PowerFeature {
  geometry: { coordinates: [number, number, number] };
  properties: { parameter: Record<string, Record<string, number>> };
}

async function fetchParam(param: Param, box: number[], start: string, end: string, revalidate: number) {
  const [latMin, latMax, lonMin, lonMax] = box;
  const q = new URLSearchParams({
    parameters: param,
    community: "AG",
    "latitude-min": latMin.toFixed(2),
    "latitude-max": latMax.toFixed(2),
    "longitude-min": lonMin.toFixed(2),
    "longitude-max": lonMax.toFixed(2),
    start: start.replaceAll("-", ""),
    end: end.replaceAll("-", ""),
    format: "JSON",
  });
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(`${BASE}?${q}`, { next: { revalidate }, signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (res.ok) return ((await res.json()) as { features: PowerFeature[] }).features;
      if (attempt >= 1 || (res.status !== 429 && res.status < 500)) {
        throw new Error(`NASA POWER ${res.status}: ${(await res.text()).slice(0, 200)}`);
      }
    } catch (err) {
      if (attempt >= 1) throw err;
    }
    await new Promise((r) => setTimeout(r, 3000));
  }
}

/** Radiazione extraterrestre giornaliera (mm/giorno di evaporazione equivalente), FAO-56 eq. 21. */
function extraterrestrial(latDeg: number, iso: string): number {
  const doy = Math.round((Date.parse(iso) - Date.parse(iso.slice(0, 4) + "-01-01")) / 86400000) + 1;
  const phi = (latDeg * Math.PI) / 180;
  const dr = 1 + 0.033 * Math.cos((2 * Math.PI * doy) / 365);
  const delta = 0.409 * Math.sin((2 * Math.PI * doy) / 365 - 1.39);
  const ws = Math.acos(Math.max(-1, Math.min(1, -Math.tan(phi) * Math.tan(delta))));
  const ra = ((24 * 60) / Math.PI) * 0.082 * dr * (ws * Math.sin(phi) * Math.sin(delta) + Math.cos(phi) * Math.cos(delta) * Math.sin(ws));
  return 0.408 * ra;
}

/** ET0 di Hargreaves-Samani dalle sole temperature: POWER non dà l'ET0 di Penman-Monteith come Open-Meteo. */
export function hargreaves(lat: number, iso: string, tmean: number | null, tmin: number | null, tmax: number | null) {
  if (tmean === null || tmin === null || tmax === null) return null;
  return Math.max(0, 0.0023 * extraterrestrial(lat, iso) * (tmean + 17.8) * Math.sqrt(Math.max(0, tmax - tmin)));
}

/**
 * Meteo giornaliero dei nodi `flat` di `grid`, dal giorno `start` a `end` compresi. Ogni nodo prende la media pesata
 * (inverso della distanza al quadrato) dei 4 punti POWER più vicini; anche la quota è quella media delle celle POWER,
 * così la correzione delle temperature con la quota parte dalla quota a cui si riferiscono.
 */
export async function loadPowerNodes(
  grid: WeatherGrid,
  flat: number[],
  start: string,
  end: string,
  revalidate: number,
): Promise<PowerSeries[]> {
  const lats = flat.map((f) => grid.lat0 + Math.floor(f / grid.nlon) * grid.step);
  const lons = flat.map((f) => grid.lon0 + (f % grid.nlon) * grid.step);
  const widen = (lo: number, hi: number) => {
    const pad = Math.max(0.5, (MIN_SPAN_DEG - (hi - lo)) / 2);
    return [lo - pad, hi + pad];
  };
  const box = [...widen(Math.min(...lats), Math.max(...lats)), ...widen(Math.min(...lons), Math.max(...lons))];

  const byParam = {} as Record<Param, PowerFeature[]>;
  // una richiesta alla volta: POWER chiede di non mandarne molte insieme
  for (const p of PARAMS) byParam[p] = await fetchParam(p, box, start, end, revalidate);

  const points = byParam.PRECTOTCORR.map((f) => f.geometry.coordinates);
  const keyOf = (c: number[]) => `${c[0].toFixed(3)},${c[1].toFixed(3)}`;
  const index = Object.fromEntries(
    PARAMS.map((p) => [p, new Map(byParam[p].map((f) => [keyOf(f.geometry.coordinates), f.properties.parameter[p]]))]),
  ) as Record<Param, Map<string, Record<string, number>>>;
  const days = Object.keys(byParam.PRECTOTCORR[0]?.properties.parameter.PRECTOTCORR ?? {}).sort();
  if (!points.length || !days.length) throw new Error("NASA POWER: risposta vuota");
  const time = days.map((d) => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`);

  return flat.map((_, n) => {
    const kmLat = 111;
    const kmLon = 111 * Math.cos((lats[n] * Math.PI) / 180);
    const near = points
      .map((c) => ({ c, d2: ((c[1] - lats[n]) * kmLat) ** 2 + ((c[0] - lons[n]) * kmLon) ** 2 }))
      .sort((a, b) => a.d2 - b.d2)
      .slice(0, 4)
      .map(({ c, d2 }) => ({ key: keyOf(c), elev: c[2], w: 1 / Math.max(d2, 1) }));
    const wsum = near.reduce((s, q) => s + q.w, 0);
    const series = (p: Param) =>
      days.map((d) => {
        let v = 0;
        let w = 0;
        for (const q of near) {
          const x = index[p].get(q.key)?.[d];
          if (x === undefined || x <= -990) continue;
          v += x * q.w;
          w += q.w;
        }
        return w ? v / w : null;
      });
    const tmean = series("T2M");
    const tmin = series("T2M_MIN");
    const tmax = series("T2M_MAX");
    const wind = series("WS10M_MAX");
    return {
      time,
      values: {
        precipitation_sum: series("PRECTOTCORR"),
        temperature_2m_mean: tmean,
        temperature_2m_min: tmin,
        temperature_2m_max: tmax,
        et0_fao_evapotranspiration: time.map((t, d) => hargreaves(lats[n], t, tmean[d], tmin[d], tmax[d])),
        wind_gusts_10m_max: wind.map((v) => (v === null ? null : v * 3.6 * GUST_FACTOR)),
      },
      elevation: near.reduce((s, q) => s + q.elev * q.w, 0) / wsum,
    };
  });
}
