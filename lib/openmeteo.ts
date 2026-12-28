import { WEATHER_FORECAST_DAYS, WEATHER_PAST_DAYS, type WeatherGrid } from "./regions";
import type { WeatherPayload, WeatherTile } from "./types";
import { loadMetNoForecast } from "./metno";
import { loadPowerNodes } from "./nasapower";
import { todayInRome } from "./weatherFallback";

// Scarico del meteo da Open-Meteo per un insieme di nodi di una griglia: lo usano /api/weather (tutta la regione,
// precisa o generica) e /api/weather/zone (i riquadri di meteo preciso da vicino).

const DAILY = [
  "precipitation_sum",
  "temperature_2m_mean",
  "temperature_2m_min",
  "temperature_2m_max",
  "et0_fao_evapotranspiration",
  "wind_gusts_10m_max",
] as const;
type Daily = (typeof DAILY)[number];

// ItaliaMeteo-ARPAE ICON-2I (2 km, tutta Italia) dove c'è: nel 2025 in Val Sangone ha seguito il Fungometro
// meglio di best_match (Spearman 0,89 contro 0,66 su 16 quindicine). Copre circa 3 giorni di previsione;
// per i giorni senza ICON-2I, valore per valore, resta best_match.
const MODELS = ["italia_meteo_arpae_icon_2i", "best_match"] as const;
/** Se la richiesta con ICON-2I fallisce (modello non disponibile), si riprova col solo best_match. */
const FALLBACK_MODELS = ["best_match"] as const;
type Models = readonly string[];

/** Nodi per richiesta all'API di previsione, che risponde in meno di un secondo anche con 80 nodi. */
const BATCH = 80;
/**
 * L'archivio delle previsioni è lento: il 17/12/2026 una richiesta da 80 nodi e 60 giorni impiegava 70–100 s, oltre
 * il timeout, e tutta la regione finiva sullo storico di riserva. Il tempo cresce coi nodi e coi giorni (10 nodi e
 * 60 giorni ~7 s): lo storico va a gruppi piccoli e a blocchi di giorni, pochi alla volta.
 */
const HISTORY_BATCH = 20;
const HISTORY_PARALLEL = 4;
/**
 * Blocchi di 14 giorni fissi sul calendario (contati dal 1/1/1970): l'indirizzo di un blocco già chiuso non cambia
 * da un giorno all'altro, quindi resta nella Data Cache e ogni mattina si scarica solo il blocco in corso. 14 giorni
 * sono anche la soglia oltre cui Open-Meteo conta una richiesta come più chiamate (limite gratuito: 600 al minuto).
 */
const BLOCK_DAYS = 14;
/** Open-Meteo a volte risponde 429 (limite al minuto) o 5xx: si riprova dopo queste pause. */
const RETRY_DELAYS_MS = [2000, 6000];
/** Sull'archivio un 429 vuol dire "riprova fra un minuto": una pausa lunga, poi si passa alla riserva del gruppo. */
const HISTORY_RETRY_DELAYS_MS = [15000];
/**
 * Il 429 di Open-Meteo dice "riprova fra un minuto" (limite gratuito di 600 chiamate al minuto, contate per nodo,
 * per giorni e per variabili): sul meteo preciso si aspetta almeno questo prima di riprovare. La lettura generica no:
 * serve solo se arriva subito.
 */
const RATE_LIMIT_WAIT_MS = 20000;
const QUICK_RETRY = { delays: [1000], rateLimitWaitMs: 0 };
/**
 * Riquadri da vicino: tanti piccoli insieme, quindi capita il 429 "Too many concurrent requests", che passa in un
 * attimo. Sul limite al minuto si rinuncia subito: la mappa ha già il meteo di base e il browser riprova più tardi.
 */
const TILE_RETRY = { delays: [500, 1500, 3000], rateLimitWaitMs: 0 };
/**
 * Simulatore: un giorno non in cache vale circa 270 delle 600 chiamate al minuto gratuite (54 nodi per 5 blocchi di
 * 14 giorni). Pause per gli errori passeggeri: troppe richieste insieme, rete, 5xx.
 */
const PAST_RETRY_DELAYS_MS = [4000, 10000];
/**
 * Sul limite al minuto non si aspetta: lo stesso limite vale per tutti gli indirizzi di Open-Meteo, quindi conviene
 * passare subito a NASA POWER, che è un altro servizio.
 */
const PAST_RATE_LIMIT_WAIT_MS = 0;
/** Una richiesta bloccata non deve tenere ferma la mappa: oltre questo tempo si passa al tentativo successivo. */
const TIMEOUT_MS = 15000;
const HISTORY_TIMEOUT_MS = 30000;
/** Open-Meteo aggiorna i modelli ogni poche ore: 6 ore di Data Cache bastano e restano nei limiti gratuiti. */
const REVALIDATE_SECONDS = 21600;
/** Il blocco in corso cambia indirizzo ogni giorno (finisce ieri): 24 ore. */
const HISTORY_REVALIDATE_SECONDS = 86400;
/** Un blocco chiuso non cambia più: una settimana. */
const CLOSED_BLOCK_REVALIDATE_SECONDS = 604800;
/** Lettura generica: 3 ore, il tempo che serve perché quella precisa sia in cache. */
const QUICK_REVALIDATE_SECONDS = 10800;
/**
 * Lettura generica: un nodo ogni tre in latitudine e longitudine (passo triplo, ~35 km in Piemonte, 54 nodi). Con
 * passo doppio (93 nodi) bastava la sola lettura generica a superare il limite al minuto di Open-Meteo.
 */
const QUICK_STRIDE = 3;

interface OpenMeteoLocation {
  elevation: number;
  daily: Record<string, (number | null)[] | string[]>;
}

type Host = "archive" | "forecast" | "era5";
type Span = { start: string; end: string };

const DAY_MS = 86400000;
const dayNum = (iso: string) => Math.round(Date.parse(iso + "T00:00:00Z") / DAY_MS);
const isoOf = (n: number) => new Date(n * DAY_MS).toISOString().slice(0, 10);

/** Sostituisce i null: pioggia → 0, temperature e raffiche → valore precedente, ET0 → 2 mm. */
function clean(values: (number | null)[], kind: "precip" | "temp" | "et0" | "gust"): number[] {
  let last = values.find((v) => v !== null) ?? 10;
  return values.map((v) => {
    if (v === null || Number.isNaN(v)) return kind === "precip" ? 0 : kind === "et0" ? 2 : last;
    last = Math.round(v * 10) / 10;
    return last;
  });
}

/**
 * Una richiesta per un gruppo di nodi. I giorni passati vengono dall'archivio delle previsioni (completo), quelli
 * da oggi in poi dall'API di previsione, che con start_date/end_date dà anche i giorni passati (la riserva dello
 * storico e la lettura generica).
 */
async function fetchNodes(
  host: Host,
  grid: WeatherGrid,
  flat: number[],
  models: Models,
  span: Span,
  revalidate: number,
  retry?: { delays: number[]; rateLimitWaitMs: number },
): Promise<OpenMeteoLocation[]> {
  const lats = flat.map((f) => (grid.lat0 + Math.floor(f / grid.nlon) * grid.step).toFixed(4));
  const lons = flat.map((f) => (grid.lon0 + (f % grid.nlon) * grid.step).toFixed(4));
  const key = process.env.OPEN_METEO_API_KEY;
  const name =
    host === "era5" ? "archive-api.open-meteo.com/v1/archive"
    : host === "archive" ? "historical-forecast-api.open-meteo.com/v1/forecast"
    : "api.open-meteo.com/v1/forecast";
  const base = `https://${key ? "customer-" : ""}${name}`;
  const params = new URLSearchParams({
    latitude: lats.join(","),
    longitude: lons.join(","),
    daily: DAILY.join(","),
    timezone: "Europe/Rome",
  });
  if (models.length) params.set("models", models.join(","));
  params.set("start_date", span.start);
  params.set("end_date", span.end);
  if (key) params.set("apikey", key);
  const archive = host === "archive";
  const json = await fetchRetrying(
    `${base}?${params}`,
    revalidate,
    archive ? HISTORY_TIMEOUT_MS : TIMEOUT_MS,
    retry ? retry.delays : archive ? HISTORY_RETRY_DELAYS_MS : host === "era5" ? PAST_RETRY_DELAYS_MS : RETRY_DELAYS_MS,
    retry ? retry.rateLimitWaitMs : host === "era5" ? PAST_RATE_LIMIT_WAIT_MS : RATE_LIMIT_WAIT_MS,
  );
  const out = Array.isArray(json) ? json : [json];
  if (out.length !== flat.length) throw new Error(`Open-Meteo: ${out.length} nodi invece di ${flat.length}`);
  return out;
}

/** Riprova sugli errori di rete, sui timeout, sul 429 e sui 5xx; gli altri errori non cambiano riprovando. */
async function fetchRetrying(
  url: string,
  revalidate: number,
  timeoutMs: number,
  delays: number[],
  rateLimitWaitMs: number,
): Promise<OpenMeteoLocation | OpenMeteoLocation[]> {
  for (let attempt = 0; ; attempt++) {
    const last = attempt >= delays.length;
    let res: Response | null = null;
    try {
      res = await fetch(url, { next: { revalidate }, signal: AbortSignal.timeout(timeoutMs) });
    } catch (err) {
      if (last) throw err;
    }
    if (res?.ok) return res.json();
    if (res && (last || (res.status !== 429 && res.status < 500))) {
      throw new Error(`Open-Meteo ${res.status}: ${(await res.text()).slice(0, 200)}`);
    }
    // "Too many concurrent requests" passa in pochi secondi; il limite al minuto no: o si aspetta, o si rinuncia subito
    let wait = delays[attempt];
    if (res?.status === 429) {
      const reason = await res.text();
      if (!reason.includes("concurrent")) {
        if (rateLimitWaitMs === 0) throw new Error(`Open-Meteo 429: ${reason.slice(0, 200)}`);
        wait = Math.max(wait, rateLimitWaitMs);
      }
    }
    await new Promise((r) => setTimeout(r, wait));
  }
}

/** Esegue i lavori con al massimo `limit` in corso insieme, mantenendo l'ordine dei risultati. */
async function pooled<T>(jobs: (() => Promise<T>)[], limit: number): Promise<T[]> {
  const out = new Array<T>(jobs.length);
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const i = next++;
      out[i] = await jobs[i]();
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, jobs.length) }, worker));
  return out;
}

function chunks<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** Valori di un nodo: ICON-2I dove c'è, altrimenti best_match (con un solo modello le chiavi non hanno suffisso). */
function merged(loc: OpenMeteoLocation, k: Daily): (number | null)[] {
  const byModel = MODELS.map((m) => loc.daily[`${k}_${m}`] as (number | null)[] | undefined).filter((s) => s !== undefined);
  const series = byModel.length ? byModel : [(loc.daily[k] ?? []) as (number | null)[]];
  return (loc.daily.time as string[]).map((_, d) => series.reduce<number | null>((v, s) => v ?? s[d] ?? null, null));
}

/** Serie già unite per modello, giorno per giorno, di un nodo. */
interface NodeSeries {
  time: string[];
  values: Record<Daily, (number | null)[]>;
  elevation: number;
}

function seriesOf(loc: OpenMeteoLocation): NodeSeries {
  const values = {} as Record<Daily, (number | null)[]>;
  for (const k of DAILY) values[k] = merged(loc, k);
  return { time: loc.daily.time as string[], values, elevation: loc.elevation };
}

/** Unisce blocchi consecutivi di un nodo e tiene solo i giorni da `from` a `to` compresi. */
function joinSeries(parts: NodeSeries[], from: string, to: string): NodeSeries {
  const time: string[] = [];
  const values = Object.fromEntries(DAILY.map((k) => [k, [] as (number | null)[]])) as Record<Daily, (number | null)[]>;
  for (const p of parts) {
    p.time.forEach((t, d) => {
      if (t < from || t > to || (time.length && t <= time[time.length - 1])) return;
      time.push(t);
      for (const k of DAILY) values[k].push(p.values[k][d] ?? null);
    });
  }
  return { time, values, elevation: parts[parts.length - 1].elevation };
}

function payloadOf(
  region: string,
  grid: WeatherGrid,
  nodes: number[],
  series: NodeSeries[],
  elev: number[],
  today: string,
  notes: string[],
  extra: Partial<WeatherPayload> = {},
): WeatherPayload {
  const dates = series[0].time;
  if (series.some((s) => s.time.length !== dates.length)) throw new Error("Risposta Open-Meteo incompleta");
  const todayIndex = dates.indexOf(today);
  if (todayIndex < 0) throw new Error(`Risposta meteo senza il ${today}`);
  const pick = (k: Daily, kind: "precip" | "temp" | "et0" | "gust") => series.map((s) => clean(s.values[k], kind));
  return {
    region,
    generatedAt: new Date().toISOString(),
    source: "Open-Meteo: ItaliaMeteo-ARPAE ICON-2I (2 km) dove disponibile, altrimenti best_match; CC BY 4.0",
    dates,
    todayIndex,
    grid,
    nodes,
    elev: elev.map((e) => Math.round(e)),
    precip: pick("precipitation_sum", "precip"),
    tmean: pick("temperature_2m_mean", "temp"),
    tmin: pick("temperature_2m_min", "temp"),
    tmax: pick("temperature_2m_max", "temp"),
    et0: pick("et0_fao_evapotranspiration", "et0"),
    gust: pick("wind_gusts_10m_max", "gust"),
    degraded: notes.length ? `Meteo di riserva: ${[...new Set(notes)].join("; ")}.` : undefined,
    ...extra,
  };
}

/** Meteo preciso: storico dall'archivio (a blocchi e a gruppi), previsione dall'API di previsione. */
export async function loadWeather(region: string, grid: WeatherGrid, nodes: number[]): Promise<WeatherPayload> {
  const today = todayInRome();
  const first = dayNum(today) - WEATHER_PAST_DAYS;
  const yesterday = dayNum(today) - 1;
  const notes: string[] = [];

  const blocks: { start: number; end: number }[] = [];
  for (let b = Math.floor(first / BLOCK_DAYS); b <= Math.floor(yesterday / BLOCK_DAYS); b++) {
    blocks.push({ start: b * BLOCK_DAYS, end: Math.min(b * BLOCK_DAYS + BLOCK_DAYS - 1, yesterday) });
  }

  // Ogni gruppo di nodi (e ogni blocco) ha la sua riserva: prima senza ICON-2I, poi, per lo storico, dall'API di
  // previsione. Un gruppo lento non trascina più sulla riserva tutta la regione, e i gruppi riusciti restano in cache.
  const history = async (batch: number[], block: { start: number; end: number }) => {
    const span = { start: isoOf(block.start), end: isoOf(block.end) };
    const revalidate = block.end < yesterday ? CLOSED_BLOCK_REVALIDATE_SECONDS : HISTORY_REVALIDATE_SECONDS;
    try {
      return await fetchNodes("archive", grid, batch, MODELS, span, revalidate);
    } catch (err) {
      console.error(`meteo storico ${span.start}: archivio con ICON-2I non disponibile per ${batch.length} nodi:`, err);
    }
    try {
      const out = await fetchNodes("archive", grid, batch, FALLBACK_MODELS, span, revalidate);
      notes.push("storico di alcune zone senza il modello ICON-2I");
      return out;
    } catch (err) {
      console.error("meteo storico: archivio non disponibile, uso l'API di previsione:", err);
    }
    const out = await fetchNodes("forecast", grid, batch, MODELS, span, REVALIDATE_SECONDS);
    notes.push("storico di alcune zone preso dalla previsione");
    return out;
  };
  const forecast = async (batch: number[]) => {
    // con le date l'indirizzo cambia ogni giorno: una copia di ieri rimasta nella Data Cache non può accorciare la serie
    const span = { start: today, end: isoOf(dayNum(today) + WEATHER_FORECAST_DAYS - 1) };
    try {
      return await fetchNodes("forecast", grid, batch, MODELS, span, REVALIDATE_SECONDS);
    } catch (err) {
      console.error(`meteo previsione: ICON-2I non disponibile per ${batch.length} nodi, riprovo con best_match:`, err);
    }
    const out = await fetchNodes("forecast", grid, batch, FALLBACK_MODELS, span, REVALIDATE_SECONDS);
    notes.push("senza il modello ICON-2I");
    return out;
  };

  const historyBatches = chunks(nodes, HISTORY_BATCH);
  const jobs = historyBatches.flatMap((batch) => blocks.map((block) => () => history(batch, block)));
  const [past, next] = await Promise.all([
    pooled(jobs, HISTORY_PARALLEL),
    Promise.all(chunks(nodes, BATCH).map(forecast)).then((r) => r.flat()),
  ]);
  if (next.length !== nodes.length) throw new Error("Risposta Open-Meteo incompleta");

  // past: per ogni gruppo, un risultato per blocco; si ricompone nodo per nodo
  const series: NodeSeries[] = [];
  historyBatches.forEach((batch, bi) => {
    const perBlock = past.slice(bi * blocks.length, (bi + 1) * blocks.length);
    batch.forEach((_, k) => {
      const n = series.length;
      const parts = [...perBlock.map((r) => seriesOf(r[k])), seriesOf(next[n])];
      series.push(joinSeries(parts, isoOf(first), "9999-12-31"));
    });
  });
  return payloadOf(region, grid, nodes, series, next.map((r) => r.elevation), today, notes);
}

/**
 * Lettura generica, per disegnare subito la mappa mentre arriva quella precisa: un nodo ogni tre in ogni direzione
 * e tutti i giorni in una richiesta sola all'API di previsione, che risponde in un paio di secondi.
 * Stessi giorni e stesso "oggi" della lettura precisa, così la previsione già calcolata resta valida finché arriva.
 */
export async function loadQuickWeather(region: string, grid: WeatherGrid, nodes: number[]): Promise<WeatherPayload> {
  const today = todayInRome();
  const { coarse, quickNodes } = coarseGrid(grid, nodes);
  const span = { start: isoOf(dayNum(today) - WEATHER_PAST_DAYS), end: isoOf(dayNum(today) + WEATHER_FORECAST_DAYS - 1) };
  const notes: string[] = [];
  const load = async (batch: number[]) => {
    try {
      return await fetchNodes("forecast", coarse, batch, MODELS, span, QUICK_REVALIDATE_SECONDS, QUICK_RETRY);
    } catch (err) {
      console.error("meteo generico: ICON-2I non disponibile, riprovo con best_match:", err);
    }
    const out = await fetchNodes("forecast", coarse, batch, FALLBACK_MODELS, span, QUICK_REVALIDATE_SECONDS, QUICK_RETRY);
    notes.push("senza il modello ICON-2I");
    return out;
  };
  const locs = (await Promise.all(chunks(quickNodes, BATCH).map(load))).flat();
  const series = locs.map(seriesOf);
  return payloadOf(region, coarse, quickNodes, series, locs.map((l) => l.elevation), today, notes, {
    quick: true,
    source: "Open-Meteo: lettura generica su una griglia di circa 35 km (ItaliaMeteo-ARPAE ICON-2I dove disponibile, altrimenti best_match); CC BY 4.0",
  });
}

/**
 * Blocchi chiusi di un riquadro: 42 giorni più quello in corso. Il modello guarda fino a ~40 giorni indietro; per i giorni
 * prima resta il meteo di base, e ogni riquadro costa un terzo di chiamate in meno.
 */
const TILE_CLOSED_BLOCKS = 3;
/** Giorni passati che un riquadro deve avere: sotto, il modello ha un buco e resta il meteo di base. */
const TILE_MIN_DAYS = 40;

/**
 * Un riquadro di meteo preciso, dal solo ICON-2I: niente riserve, perché un modello più grezzo peggiorerebbe il meteo di
 * base invece di affinarlo. I giorni che ICON-2I non ha (dal quarto di previsione) mancano e resta la base.
 * Anche i giorni passati vengono dall'API di previsione: il 27/12/2026 dava gli stessi valori dell'archivio (0 differenze
 * su tre zone intere) in 1–3 s invece di 13–84. I blocchi già chiusi si chiedono a parte: restano in cache una settimana.
 */
export async function loadWeatherTile(grid: WeatherGrid, id: { level: number; i: number; j: number }): Promise<WeatherTile> {
  const today = dayNum(todayInRome());
  const open = Math.floor((today - 1) / BLOCK_DAYS) * BLOCK_DAYS;
  const first = open - TILE_CLOSED_BLOCKS * BLOCK_DAYS;
  const nodes = Array.from({ length: grid.nlat * grid.nlon }, (_, k) => k);
  const load = (start: number, end: number, revalidate: number) =>
    fetchNodes("forecast", grid, nodes, [MODELS[0]], { start: isoOf(start), end: isoOf(end) }, revalidate, TILE_RETRY);
  const [closed, recent] = await Promise.all([load(first, open - 1, CLOSED_BLOCK_REVALIDATE_SECONDS), load(open, today + 3, REVALIDATE_SECONDS)]);
  const series = nodes.map((k) => joinSeries([seriesOf(closed[k]), seriesOf(recent[k])], isoOf(first), "9999-12-31"));
  const kept = series[0].time.map((_, d) => d).filter((d) => series.every((s) => DAILY.every((k) => Number.isFinite(s.values[k][d] ?? NaN))));
  if (kept.filter((d) => dayNum(series[0].time[d]) < today).length < TILE_MIN_DAYS) throw new Error("ICON-2I senza troppi giorni passati");
  const pick = (k: Daily) => series.map((s) => kept.map((d) => Math.round(s.values[k][d]! * 10) / 10));
  return {
    ...id,
    dates: kept.map((d) => series[0].time[d]),
    elev: recent.map((l) => Math.round(l.elevation)),
    precip: pick("precipitation_sum"),
    tmean: pick("temperature_2m_mean"),
    tmin: pick("temperature_2m_min"),
    tmax: pick("temperature_2m_max"),
    et0: pick("et0_fao_evapotranspiration"),
    gust: pick("wind_gusts_10m_max"),
  };
}

/**
 * Meteo di riserva quando Open-Meteo non risponde del tutto: i giorni passati da NASA POWER, oggi e la previsione da
 * MET Norway, sulla griglia larga. Le temperature di POWER (riferite alla quota media delle sue celle da ~50 km) si
 * portano alla quota dei punti MET con il gradiente standard, così ogni nodo ha una quota sola. POWER di solito non ha
 * ancora gli ultimi 2–4 giorni: lì la pioggia manca (vale 0) e il messaggio lo dice.
 */
export async function loadBackupWeather(region: string, grid: WeatherGrid, nodes: number[]): Promise<WeatherPayload> {
  const today = todayInRome();
  const { coarse, quickNodes } = coarseGrid(grid, nodes);
  const from = isoOf(dayNum(today) - WEATHER_PAST_DAYS);
  const days = Array.from({ length: WEATHER_FORECAST_DAYS }, (_, k) => isoOf(dayNum(today) + k));
  const [past, next] = await Promise.all([
    loadPowerNodes(coarse, quickNodes, from, isoOf(dayNum(today) - 1), HISTORY_REVALIDATE_SECONDS),
    loadMetNoForecast(coarse, quickNodes, days, 3600),
  ]);
  const missing = past[0].values.precipitation_sum.filter((v) => v === null).length;
  const series = past.map((p, n) => {
    const m = next[n];
    const shift = (p.elevation - m.elevation) * 0.0065;
    const temp = (v: (number | null)[]) => v.map((x) => (x === null ? null : x + shift));
    const fixed: NodeSeries = {
      time: p.time,
      values: {
        ...p.values,
        temperature_2m_mean: temp(p.values.temperature_2m_mean),
        temperature_2m_min: temp(p.values.temperature_2m_min),
        temperature_2m_max: temp(p.values.temperature_2m_max),
      },
      elevation: m.elevation,
    };
    return joinSeries([fixed, { ...m, elevation: m.elevation }], from, days[days.length - 1]);
  });
  const notes = ["Meteo di riserva: Open-Meteo non risponde, passato da NASA POWER e previsione da MET Norway (griglia larga)"];
  notes.push("di oggi la pioggia conta solo le ore che restano e le temperature sono quelle di domani");
  if (missing) notes.push(missingRainNote(missing));
  return payloadOf(region, coarse, quickNodes, series, series.map((x) => Math.round(x.elevation)), today, [], {
    quick: true,
    backup: true,
    missingDays: missing || undefined,
    degraded: notes.join("; ") + ".",
    source: "NASA POWER (MERRA-2, GPM IMERG) e MET Norway Locationforecast (CC BY 4.0), griglia di circa 35 km",
  });
}

const missingRainNote = (n: number) => `manca ancora la pioggia di ${n} giorni, che vale zero`;

/** La griglia larga della lettura generica (un nodo ogni tre) e i suoi nodi intorno ai nodi attivi. */
function coarseGrid(grid: WeatherGrid, nodes: number[]) {
  const s = QUICK_STRIDE;
  const coarse: WeatherGrid = {
    lat0: grid.lat0,
    lon0: grid.lon0,
    step: grid.step * s,
    nlat: Math.ceil((grid.nlat - 1) / s) + 1,
    nlon: Math.ceil((grid.nlon - 1) / s) + 1,
  };
  // i nodi della griglia larga intorno a ogni nodo attivo, così ogni cella ha i suoi quattro angoli
  const set = new Set<number>();
  for (const f of nodes) {
    const i = Math.floor(f / grid.nlon);
    const j = f % grid.nlon;
    for (const a of [Math.floor(i / s), Math.ceil(i / s)])
      for (const b of [Math.floor(j / s), Math.ceil(j / s)]) set.add(a * coarse.nlon + b);
  }
  const quickNodes = [...set].sort((a, b) => a - b);
  return { coarse, quickNodes };
}

/**
 * Primo giorno che il simulatore accetta. L'archivio storico andrebbe molto più indietro; si resta sugli anni in cui
 * il modello è stato confrontato con i ritrovamenti (servono anche i 60 giorni prima).
 */
export const PAST_FIRST_DAY = "2022-03-15";
/** I blocchi del simulatore sono tutti chiusi (giorni passati): restano in cache un mese. */
const PAST_REVALIDATE_SECONDS = 2592000;
/**
 * Più di 4 richieste insieme e Open-Meteo risponde 429 "Too many concurrent requests" (provato il 19/12/2026); il
 * 21/12/2026 su Vercel il 429 arrivava già con 2, perché l'uscita di rete è condivisa (anche col meteo di oggi): una
 * richiesta alla volta, ognuna risponde in 1–2 s.
 */
const PAST_PARALLEL = 1;

/**
 * Meteo di un giorno passato per il simulatore: i 60 giorni prima e fino a 7 dopo (non oltre ieri), tutti
 * dall'archivio storico, sulla griglia larga della lettura generica. Con la griglia precisa un giorno
 * non in cache costerebbe circa 400 delle 600 chiamate al minuto gratuite di Open-Meteo, con quella larga 270;
 * i blocchi di 14 giorni sono fissi sul calendario, così due giorni vicini ne condividono quasi tutti.
 * Dall'archivio storico (rianalisi ERA5/ERA5-Land, archive-api), non dall'archivio delle previsioni: il 21/12/2026
 * quest'ultimo, anche col solo best_match, impiegava fino a 70–100 s per 20 nodi (i giorni vecchi più dei recenti),
 * oltre il timeout, e i giorni non ancora in cache davano "non disponibile". L'archivio storico risponde in 1–4 s per
 * 20 nodi e 68 giorni e arriva fino a ieri. Per un giorno passato è anche il dato più vicino al meteo osservato.
 */
export async function loadPastWeather(region: string, grid: WeatherGrid, nodes: number[], day: string): Promise<WeatherPayload> {
  const { coarse, quickNodes } = coarseGrid(grid, nodes);
  const yesterday = dayNum(todayInRome()) - 1;
  const first = dayNum(day) - WEATHER_PAST_DAYS;
  const last = Math.min(dayNum(day) + WEATHER_FORECAST_DAYS - 1, yesterday);
  const blocks: { start: number; end: number }[] = [];
  for (let b = Math.floor(first / BLOCK_DAYS); b <= Math.floor(last / BLOCK_DAYS); b++) {
    blocks.push({ start: b * BLOCK_DAYS, end: Math.min(b * BLOCK_DAYS + BLOCK_DAYS - 1, yesterday) });
  }
  const from = isoOf(first);
  const to = isoOf(last);
  const batches = chunks(quickNodes, HISTORY_BATCH);

  // Open-Meteo a blocchi fissi di 14 giorni (restano in cache e due giorni vicini li condividono)
  const openMeteo = async (host: Host, models: Models) => {
    const past = await pooled(
      batches.flatMap((batch) =>
        blocks.map((block) => () => {
          const span = { start: isoOf(block.start), end: isoOf(block.end) };
          const revalidate = block.end < yesterday ? PAST_REVALIDATE_SECONDS : HISTORY_REVALIDATE_SECONDS;
          return fetchNodes(host, coarse, batch, models, span, revalidate);
        }),
      ),
      PAST_PARALLEL,
    );
    return batches.flatMap((batch, bi) =>
      batch.map((_, k) => joinSeries(past.slice(bi * blocks.length, (bi + 1) * blocks.length).map((r) => seriesOf(r[k])), from, to)),
    );
  };

  // Le fonti in ordine: se una non risponde (o ha finito le chiamate) si passa da sola alla successiva.
  // POWER ha in ritardo gli ultimi giorni: una risposta recente non va tenuta un mese
  const powerRevalidate = last > yesterday - 7 ? HISTORY_REVALIDATE_SECONDS : PAST_REVALIDATE_SECONDS;
  let missing = 0;
  const sources: { load: () => Promise<NodeSeries[]>; source: string; degraded?: string }[] = [
    {
      load: () => openMeteo("era5", []),
      source: "Open-Meteo, archivio storico (rianalisi ERA5 e ERA5-Land di Copernicus), griglia di circa 35 km; CC BY 4.0",
    },
    {
      load: async () => {
        const series = await loadPowerNodes(coarse, quickNodes, from, to, powerRevalidate);
        missing = series[0].values.precipitation_sum.filter((v) => v === null).length;
        return series;
      },
      source: "NASA POWER (rianalisi MERRA-2, pioggia GPM IMERG), griglia di circa 50 km; ET0 di Hargreaves, raffiche stimate",
      degraded: "Meteo di riserva: NASA POWER, più grezzo; tende a mostrare meno zone favorevoli.",
    },
    {
      load: () => openMeteo("archive", FALLBACK_MODELS),
      source: "Open-Meteo, archivio delle previsioni (best_match), griglia di circa 35 km; CC BY 4.0",
      degraded: "Meteo di riserva: archivio delle previsioni di Open-Meteo.",
    },
  ];
  const errors: unknown[] = [];
  for (const src of sources) {
    try {
      missing = 0;
      const series = (await src.load()).map((s) => joinSeries([s], from, to));
      if (series.some((x) => x.time.length !== series[0].time.length || !x.time.length)) throw new Error("serie incomplete");
      return payloadOf(region, coarse, quickNodes, series, series.map((x) => Math.round(x.elevation)), day, [], {
        past: day,
        source: src.source,
        degraded: missing && src.degraded ? `${src.degraded.slice(0, -1)}; ${missingRainNote(missing)}.` : src.degraded,
        missingDays: missing || undefined,
      });
    } catch (err) {
      console.error(`meteo del ${day}: ${src.source.split(",")[0]} non disponibile, passo alla fonte successiva:`, err);
      errors.push(err);
    }
  }
  throw new AggregateError(errors, `Nessuna fonte meteo per il ${day}`);
}
