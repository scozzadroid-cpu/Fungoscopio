import type { WeatherGrid } from "./regions";
import { hargreaves, type PowerSeries } from "./nasapower";

// Previsione di riserva, indipendente da Open-Meteo: MET Norway Locationforecast 2.0 (istituto meteorologico
// norvegese, modello ECMWF per l'Europa del sud, dati CC BY 4.0, senza chiave). Una richiesta per punto, circa 0,3 s;
// le condizioni d'uso chiedono un User-Agent che identifichi l'applicazione e al massimo 20 richieste al secondo.

const BASE = "https://api.met.no/weatherapi/locationforecast/2.0/compact";
const USER_AGENT = "Fungoscopio/1.0 github.com/scozzadroid-cpu/Fungoscopio";
const TIMEOUT_MS = 10000;
const PARALLEL = 6;
/**
 * Dal vento a 10 m alla raffica massima con lo stesso fattore di NASA POWER. Non è tarato su MET, che dà il vento a
 * passi di 1 e poi 6 ore: le raffiche forti risultano quasi sempre sottostimate.
 */
const GUST_FACTOR = 2.5;

interface MetStep {
  time: string;
  data: {
    instant: { details: { air_temperature?: number; wind_speed?: number } };
    next_1_hours?: { details: { precipitation_amount?: number } };
    next_6_hours?: { details: { precipitation_amount?: number } };
  };
}

const romeDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" });

async function fetchPoint(lat: number, lon: number, revalidate: number) {
  const url = `${BASE}?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`;
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": USER_AGENT },
        next: { revalidate },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (res.ok) {
        const json = (await res.json()) as { geometry: { coordinates: number[] }; properties: { timeseries: MetStep[] } };
        return { elevation: json.geometry.coordinates[2] ?? 0, steps: json.properties.timeseries };
      }
      if (attempt >= 1 || (res.status !== 429 && res.status < 500)) throw new Error(`MET Norway ${res.status}`);
    } catch (err) {
      if (attempt >= 1) throw err;
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
}

/**
 * Previsione giornaliera (giorni di Roma in `days`) per i nodi `flat` di `grid`. Pioggia: somme orarie finché ci sono,
 * poi a passi di 6 ore; temperature dai valori istantanei; ET0 di Hargreaves. La quota è quella del punto per MET.
 */
export async function loadMetNoForecast(grid: WeatherGrid, flat: number[], days: string[], revalidate: number): Promise<PowerSeries[]> {
  const out = new Array<PowerSeries>(flat.length);
  let next = 0;
  const worker = async () => {
    while (next < flat.length) {
      const n = next++;
      const lat = grid.lat0 + Math.floor(flat[n] / grid.nlon) * grid.step;
      const lon = grid.lon0 + (flat[n] % grid.nlon) * grid.step;
      const { elevation, steps } = await fetchPoint(lat, lon, revalidate);
      const acc = new Map(days.map((d) => [d, { rain: 0, rainSeen: false, temps: [] as number[], wind: 0 }]));
      let coveredUntil = 0; // la pioggia di ogni ora si conta una volta sola
      for (const s of steps) {
        const t = Date.parse(s.time);
        const day = acc.get(romeDay.format(new Date(t)));
        if (!day) continue;
        const det = s.data.instant.details;
        if (det.air_temperature !== undefined) day.temps.push(det.air_temperature);
        if (det.wind_speed !== undefined) day.wind = Math.max(day.wind, det.wind_speed);
        if (t < coveredUntil) continue;
        const h1 = s.data.next_1_hours?.details.precipitation_amount;
        const h6 = s.data.next_6_hours?.details.precipitation_amount;
        if (h1 !== undefined) {
          day.rain += h1;
          coveredUntil = t + 3600000;
        } else if (h6 !== undefined) {
          day.rain += h6;
          coveredUntil = t + 6 * 3600000;
        } else continue;
        day.rainSeen = true;
      }
      const v = days.map((d) => acc.get(d)!);
      // La serie parte dall'ora in corso: di oggi restano solo alcune ore, e minima, media e massima di quelle sole
      // ingannano. Temperature e vento di oggi si prendono da domani; la pioggia resta quella delle ore che mancano.
      const first = steps.length ? Date.parse(steps[0].time) : NaN;
      if (v.length > 1 && v[1].temps.length && romeDay.format(new Date(first)) === days[0] && romeDay.format(new Date(first - 3600000)) === days[0]) {
        v[0].temps = v[1].temps;
        v[0].wind = Math.max(v[0].wind, v[1].wind);
      }
      const tmean = v.map((x) => (x.temps.length ? x.temps.reduce((a, b) => a + b, 0) / x.temps.length : null));
      const tmin = v.map((x) => (x.temps.length ? Math.min(...x.temps) : null));
      const tmax = v.map((x) => (x.temps.length ? Math.max(...x.temps) : null));
      out[n] = {
        time: days,
        values: {
          precipitation_sum: v.map((x) => (x.rainSeen ? x.rain : null)),
          temperature_2m_mean: tmean,
          temperature_2m_min: tmin,
          temperature_2m_max: tmax,
          et0_fao_evapotranspiration: days.map((d, k) => hargreaves(lat, d, tmean[k], tmin[k], tmax[k])),
          wind_gusts_10m_max: v.map((x) => (x.temps.length ? x.wind * 3.6 * GUST_FACTOR : null)),
        },
        elevation,
      };
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL, flat.length) }, worker));
  return out;
}
