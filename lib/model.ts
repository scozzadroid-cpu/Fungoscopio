// Motore del modello di idoneità e fruttificazione.
//
//   indice(giorno) = (habitat × stagione(giorno) × meteo(giorno))^0,8
//
// habitat: simbionti (tipo di bosco, o prato-pascolo per le specie dei prati) × pH × quota
//          × copertura × pendenza
// meteo:   pioggia = innesco con ritardo specie-specifico (+ shock termico)
//                    + pioggia di fondo (mm e giorni piovosi su 3-6 settimane)
//          × umidità del suolo (bilancio idrico pioggia − evapotraspirazione)
//          × temperatura media su 10-20 giorni × penalità gelo / caldo
//
// Riferimenti: Salerni et al. 2002 (pioggia dei 30 giorni precedenti), Karavani et al.
// 2018 (ritardo di ~1 mese, giorni piovosi più dei mm), Brejon Lamartinière & Hoffman
// 2025 (ottimo ~13 °C sui 20 giorni, pioggia cumulata su 26 giorni), Salerni et al. 2023
// (in abetine fitte i picchi di Tmax sopprimono la fruttificazione), Pinna et al. 2010 (shock
// termico), Straatsma & Egli 2001 (luglio caldo e giugno secco penalizzano i cantarelli).
//
// Tutte le funzioni lavorano su array a colonne per restare veloci su decine di
// migliaia di celle.

import { cellToLatLng } from "h3-js";
import type { ForestClass } from "./forest";
import type { Species, Trapezoid } from "./species";
import type { CellsFile, WeatherPayload } from "./types";

export const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);

export function trapezoid(x: number, [a, b, c, d]: Trapezoid): number {
  if (x <= a || x >= d) return 0;
  if (x < b) return (x - a) / (b - a);
  if (x <= c) return 1;
  return (d - x) / (d - c);
}

export function smoothstep(x: number, e0: number, e1: number): number {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Trasforma il prodotto dei fattori in un indice 0..1 più leggibile sulla mappa. */
export const toIndex = (x: number) => Math.pow(clamp(x, 0, 1), 0.8);

export const INDEX_CLASSES = [
  { min: 0.75, label: "Ottima" },
  { min: 0.55, label: "Alta" },
  { min: 0.35, label: "Media" },
  { min: 0.15, label: "Bassa" },
  { min: 0, label: "Scarsa" },
];
export const indexClass = (v: number) => INDEX_CLASSES.find((c) => v >= c.min)!.label;

// ---------------------------------------------------------------------------
// Celle statiche

export interface Cells {
  n: number;
  h3: string[];
  lat: Float64Array;
  lon: Float64Array;
  elev: Float32Array;
  slope: Float32Array;
  aspect: Float32Array;
  ph: Float32Array;
  f1: ForestClass[];
  f2: (ForestClass | null)[];
  s1: Float32Array;
  cover: Float32Array;
  grass: Float32Array;
  /** Composizione del bosco della cella: [classe, quota dei punti boscati]; null se il file non la contiene. */
  mix: [ForestClass, number][][] | null;
  raw: CellsFile;
}

export function prepareCells(file: CellsFile): Cells {
  const n = file.h3.length;
  const lat = new Float64Array(n);
  const lon = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const [la, lo] = cellToLatLng(file.h3[i]);
    lat[i] = la;
    lon[i] = lo;
  }
  return {
    n,
    h3: file.h3,
    lat,
    lon,
    elev: Float32Array.from(file.elev),
    slope: Float32Array.from(file.slope),
    aspect: Float32Array.from(file.aspect),
    ph: Float32Array.from(file.ph, (v) => v / 10),
    f1: file.f1.map((k) => file.forestClasses[k]),
    f2: file.f2.map((k) => (k >= 0 ? file.forestClasses[k] : null)),
    s1: Float32Array.from(file.s1, (v) => v / 100),
    cover: Float32Array.from(file.cover, (v) => v / 100),
    grass: file.grass ? Float32Array.from(file.grass, (v) => v / 100) : new Float32Array(n),
    mix: file.mix ? file.mix.map(decodeMix(file.forestClasses)) : null,
    raw: file,
  };
}

const decodeMix = (vocab: ForestClass[]) => (flat: number[]): [ForestClass, number][] => {
  let tot = 0;
  for (let k = 1; k < flat.length; k += 2) tot += flat[k];
  const out: [ForestClass, number][] = [];
  for (let k = 0; k < flat.length; k += 2) out.push([vocab[flat[k]], flat[k + 1] / tot]);
  return out;
};

/** I campi delle celle che servono al calcolo dell'indice: è ciò che riceve il worker. */
export type HabitatCells = Pick<Cells, "n" | "elev" | "slope" | "ph" | "f1" | "f2" | "s1" | "cover" | "grass" | "mix">;

export interface HabitatBreakdown {
  host: number;
  ph: number;
  elevation: number;
  cover: number;
  slope: number;
  total: number;
}

/** I margini sono spesso produttivi: basta il 60% di copertura per il massimo. */
const coverFactor = (share: number) => 0.55 + 0.45 * Math.min(1, share / 0.6);

export function habitatBreakdown(sp: Species, c: HabitatCells, i: number): HabitatBreakdown {
  const m = sp.model;
  let host = 0;
  let cover = 0;
  if (c.cover[i] > 0) {
    const mix = c.mix?.[i];
    if (mix?.length) {
      // media dei simbionti su tutto il bosco della cella
      for (const [k, w] of mix) host += w * (m.hosts[k] ?? 0);
    } else {
      // file senza composizione: le prime due classi
      const h1 = m.hosts[c.f1[i]] ?? 0;
      const f2 = c.f2[i];
      const h2 = f2 ? (m.hosts[f2] ?? 0) : h1;
      host = c.s1[i] * h1 + (1 - c.s1[i]) * h2;
    }
    cover = coverFactor(c.cover[i]);
  }
  // prato-pascolo: conta solo per le specie che lo hanno tra gli habitat, e vince se rende di più del bosco
  const grassHost = m.hosts.prateria ?? 0;
  if (grassHost > 0 && c.grass[i] > 0 && grassHost * coverFactor(c.grass[i]) > host * cover) {
    host = grassHost;
    cover = coverFactor(c.grass[i]);
  }
  // il pH delle carte (Carta dei suoli, OpenLandMap) ha un'incertezza di circa ±0,5: non azzera mai del tutto
  const ph = 0.15 + 0.85 * trapezoid(c.ph[i], m.ph);
  const elevation = trapezoid(c.elev[i], m.elevation);
  const slope = c.slope[i] <= 25 ? 1 : Math.max(0.45, 1 - ((c.slope[i] - 25) / 20) * 0.55);
  return { host, ph, elevation, cover, slope, total: host * ph * elevation * cover * slope };
}

export function habitatScores(sp: Species, c: HabitatCells): Float32Array {
  const out = new Float32Array(c.n);
  for (let i = 0; i < c.n; i++) out[i] = habitatBreakdown(sp, c, i).total;
  return out;
}

// ---------------------------------------------------------------------------
// Meteo per cella

export interface CellWeather {
  nDays: number;
  dates: string[];
  todayIndex: number;
  /** Matrici nCelle × nGiorni, riga per cella. */
  precip: Float32Array;
  tmean: Float32Array;
  tmin: Float32Array;
  tmax: Float32Array;
  et0: Float32Array;
  /** Raffica massima del giorno (km/h); manca nelle copie del meteo salvate prima che ci fosse. */
  gust?: Float32Array;
  /** Coefficiente di evapotraspirazione per esposizione (nord < 1 < sud). */
  etFactor: Float32Array;
}

export const LAPSE_RATE = 0.0065; // °C/m

/** Correzione della temperatura per l'esposizione (°C): fino a +2 su un versante ripido a sud, −2 a nord. */
export const southExposure = (slope: number, aspect: number) =>
  aspect < 0 ? 0 : 2 * Math.sin((slope * Math.PI) / 180) * Math.cos(((aspect - 180) * Math.PI) / 180);

/**
 * Interpola bilinearmente i nodi meteo su ogni cella, corregge la temperatura per
 * quota (gradiente termico) ed esposizione (versanti a sud più caldi e asciutti).
 */
export function interpolateWeather(c: Pick<Cells, "n" | "lat" | "lon" | "elev" | "slope" | "aspect">, w: WeatherPayload): CellWeather {
  const nDays = w.dates.length;
  const { lat0, lon0, step, nlon } = w.grid;
  const nodeIdx = new Map<number, number>();
  w.nodes.forEach((flat, k) => nodeIdx.set(flat, k));

  const precip = new Float32Array(c.n * nDays);
  const tmean = new Float32Array(c.n * nDays);
  const tmin = new Float32Array(c.n * nDays);
  const tmax = new Float32Array(c.n * nDays);
  const et0 = new Float32Array(c.n * nDays);
  const gust = w.gust ? new Float32Array(c.n * nDays) : undefined;
  const etFactor = new Float32Array(c.n);

  const ks: number[] = [];
  const ws: number[] = [];
  for (let i = 0; i < c.n; i++) {
    const gi = (c.lat[i] - lat0) / step;
    const gj = (c.lon[i] - lon0) / step;
    const i0 = Math.floor(gi);
    const j0 = Math.floor(gj);
    const fi = gi - i0;
    const fj = gj - j0;
    ks.length = 0;
    ws.length = 0;
    const corners: [number, number, number][] = [
      [i0, j0, (1 - fi) * (1 - fj)],
      [i0, j0 + 1, (1 - fi) * fj],
      [i0 + 1, j0, fi * (1 - fj)],
      [i0 + 1, j0 + 1, fi * fj],
    ];
    let wsum = 0;
    for (const [a, b, wt] of corners) {
      const k = nodeIdx.get(a * nlon + b);
      if (k === undefined || wt <= 0) continue;
      ks.push(k);
      ws.push(wt);
      wsum += wt;
    }
    if (wsum === 0) {
      // fuori griglia: nodo più vicino
      let best = 0;
      let bd = Infinity;
      w.nodes.forEach((flat, k) => {
        const ni = Math.floor(flat / nlon);
        const nj = flat % nlon;
        const d = (ni - gi) ** 2 + (nj - gj) ** 2;
        if (d < bd) {
          bd = d;
          best = k;
        }
      });
      ks.push(best);
      ws.push(1);
      wsum = 1;
    }
    let nodeElev = 0;
    for (let q = 0; q < ks.length; q++) nodeElev += (w.elev[ks[q]] * ws[q]) / wsum;

    const exposure = southExposure(c.slope[i], c.aspect[i]);
    const tOffset = (nodeElev - c.elev[i]) * LAPSE_RATE + exposure;
    etFactor[i] = 1 + 0.15 * exposure;

    const row = i * nDays;
    for (let d = 0; d < nDays; d++) {
      let p = 0,
        tm = 0,
        tn = 0,
        tx = 0,
        e = 0,
        g = 0;
      for (let q = 0; q < ks.length; q++) {
        const k = ks[q];
        const wt = ws[q] / wsum;
        p += w.precip[k][d] * wt;
        tm += w.tmean[k][d] * wt;
        tn += w.tmin[k][d] * wt;
        tx += w.tmax[k][d] * wt;
        e += w.et0[k][d] * wt;
        if (w.gust) g += w.gust[k][d] * wt;
      }
      precip[row + d] = p;
      tmean[row + d] = tm + tOffset;
      tmin[row + d] = tn + tOffset;
      tmax[row + d] = tx + tOffset;
      et0[row + d] = e;
      if (gust) gust[row + d] = g;
    }
  }
  return { nDays, dates: w.dates, todayIndex: w.todayIndex, precip, tmean, tmin, tmax, et0, gust, etFactor };
}

// ---------------------------------------------------------------------------
// Stagionalità

/** Peso stagionale interpolato tra i centri dei mesi. */
export function seasonWeight(sp: Species, isoDate: string): number {
  const d = new Date(isoDate + "T12:00:00Z");
  const month = d.getUTCMonth();
  const daysInMonth = new Date(Date.UTC(d.getUTCFullYear(), month + 1, 0)).getUTCDate();
  const pos = month + (d.getUTCDate() - 0.5) / daysInMonth - 0.5; // 0 = metà gennaio
  const m0 = Math.floor(pos);
  const t = pos - m0;
  const s = sp.model.season;
  return s[(m0 + 12) % 12] * (1 - t) + s[(m0 + 13) % 12] * t;
}

// ---------------------------------------------------------------------------
// Fruttificazione giornaliera

export interface DayDiagnostics {
  trigger: number;
  /** Pioggia di fondo 0..1, mm cumulati e giorni piovosi nella finestra. */
  cumulative: number;
  rainCum: number;
  rainyDays: number;
  rain: number;
  moisture: number;
  temperature: number;
  frost: number;
  /** Minima più bassa degli ultimi 4 giorni (°C): il freno del gelo parte già sotto 1,5 °C. */
  tminMin: number;
  heat: number;
  /** Freno del vento 0..1 e raffica più forte degli ultimi 7 giorni (km/h; 0 senza dati). */
  wind: number;
  gustMax: number;
  weather: number;
  season: number;
  tAvg: number;
  soilWater: number;
  bestRainDay: number;
}

/**
 * Vento: le raffiche forti degli ultimi 7 giorni seccano lettiera e funghi appena nati. Freno da 0 a -40% tra 40 e
 * 80 km/h di raffica massima. Provato su iNaturalist (2025 per scegliere, 2026 per controllare): correlazione
 * settimanale 0,73 → 0,76 e 0,70 → 0,80; le raffiche di 3-7 giorni prima aiutano quasi quanto tutte, quelle del
 * giorno stesso no: non è solo meno gente nel bosco. Il vento medio non aiuta.
 */
const GUST_DAYS = 7;
const GUST_FROM = 40;
const GUST_TO = 80;
const WIND_BRAKE = 0.4;

const BUCKET_MAX = 60; // mm d'acqua disponibile nello strato superficiale
const BUCKET_START = 20;

/** Ritardo pioggia→carpofori: peso 1 al picco, che sfuma verso gli estremi. */
function lagKernel(sp: Species, lag: number): number {
  const { min, peak, max } = sp.model.lag;
  if (lag < min || lag > max) return 0;
  if (lag <= peak) return 0.3 + (0.7 * (lag - min)) / Math.max(1, peak - min);
  const tail = 0.3 + 0.55 * sp.model.persistence;
  return 1 - ((1 - tail) * (lag - peak)) / Math.max(1, max - peak);
}

const kernels = new WeakMap<Species, Float64Array>();
function lagKernels(sp: Species): Float64Array {
  let k = kernels.get(sp);
  if (!k) {
    k = new Float64Array(sp.model.lag.max + 1);
    for (let L = sp.model.lag.min; L <= sp.model.lag.max; L++) k[L] = lagKernel(sp, L);
    kernels.set(sp, k);
  }
  return k;
}

// memoria di lavoro riusata a ogni chiamata (weatherSeries non è rientrante): niente allocazioni per cella
let soilBuf = new Float32Array(0);
let strengthBuf = new Float64Array(0);
let bonusBuf = new Float64Array(0);
// somme cumulative di pioggia, giorni piovosi e temperatura media: finestre in tempo costante
let cumRainBuf = new Float64Array(0);
let cumRainyBuf = new Float64Array(0);
let cumTempBuf = new Float64Array(0);

/**
 * Calcola il fattore meteo per i giorni [from, to] di una cella e, opzionalmente,
 * le diagnostiche. Scrive in `out[offset + (d - from)]`.
 */
export function weatherSeries(
  sp: Species,
  cw: CellWeather,
  i: number,
  from: number,
  to: number,
  out: Float32Array,
  offset: number,
  diag?: DayDiagnostics[],
  seasons?: number[],
) {
  const m = sp.model;
  const nd = cw.nDays;
  const row = i * nd;
  const P = cw.precip, TM = cw.tmean, TN = cw.tmin, TX = cw.tmax, ET = cw.et0;
  const kEt = cw.etFactor[i] * 0.85;

  if (soilBuf.length < nd) {
    soilBuf = new Float32Array(nd);
    strengthBuf = new Float64Array(nd);
    bonusBuf = new Float64Array(nd);
    cumRainBuf = new Float64Array(nd + 1);
    cumRainyBuf = new Float64Array(nd + 1);
    cumTempBuf = new Float64Array(nd + 1);
  }
  const kernel = lagKernels(sp);

  // bilancio idrico a secchio
  const soil = soilBuf;
  const cumRain = cumRainBuf;
  const cumRainy = cumRainyBuf;
  const cumTemp = cumTempBuf;
  let s = BUCKET_START;
  for (let d = 0; d < nd; d++) {
    s = clamp(s + P[row + d] - kEt * ET[row + d], 0, BUCKET_MAX);
    soil[d] = s;
    cumRain[d + 1] = cumRain[d] + P[row + d];
    cumRainy[d + 1] = cumRainy[d] + (P[row + d] >= 1 ? 1 : 0);
    cumTemp[d + 1] = cumTemp[d] + TM[row + d];
  }

  // forza di ogni evento di pioggia e bonus dello shock termico: ogni giorno serve a più giorni della finestra
  const strength = strengthBuf;
  const bonus = bonusBuf;
  for (let d = Math.max(2, from - m.lag.max); d <= to - m.lag.min; d++) {
    const r3 = P[row + d] + P[row + d - 1] + P[row + d - 2];
    strength[d] = smoothstep(r3, m.rain.min, m.rain.opt);
    let b = 1;
    if (m.shock > 0 && d >= 4 && d + 2 < nd) {
      const before = (TM[row + d - 4] + TM[row + d - 3] + TM[row + d - 2]) / 3;
      const after = (TM[row + d] + TM[row + d + 1] + TM[row + d + 2]) / 3;
      b += 0.3 * m.shock * smoothstep(before - after, 1, 5);
    }
    bonus[d] = b;
  }

  for (let D = from; D <= to; D++) {
    // innesco: il miglior evento di pioggia (3 giorni) nella finestra di ritardo
    let trigger = 0;
    let bestRainDay = -1;
    for (let L = m.lag.min; L <= m.lag.max; L++) {
      const d = D - L;
      if (d < 2) break;
      if (strength[d] <= 0) continue;
      const v = strength[d] * kernel[L] * bonus[d];
      if (v > trigger) {
        trigger = v;
        bestRainDay = d;
      }
    }
    trigger = Math.min(1, trigger);

    // pioggia di fondo: gli ultimi 3 giorni non contano ancora
    const cum = m.cumulative;
    const lo = Math.max(0, D - cum.days);
    const hi = Math.max(lo, D - 2);
    const rainCum = cumRain[hi] - cumRain[lo];
    const rainyDays = cumRainy[hi] - cumRainy[lo];
    const cumulative = 0.6 * smoothstep(rainCum, cum.min, cum.opt) + 0.4 * smoothstep(rainyDays, 1, cum.rainyDays);
    const rain = Math.min(1, 0.6 * trigger + 0.5 * cumulative);

    const sw = (soil[D] + soil[Math.max(0, D - 1)] + soil[Math.max(0, D - 2)]) / 3;
    const moisture = smoothstep(sw, 4, 28);

    const t0 = Math.max(0, D - m.tempDays + 1);
    const tAvg = (cumTemp[D + 1] - cumTemp[t0]) / (D - t0 + 1);
    let tminMin = Infinity;
    let tmaxMax = -Infinity;
    for (let d = Math.max(0, D - 6); d <= D; d++) if (TX[row + d] > tmaxMax) tmaxMax = TX[row + d];
    for (let d = Math.max(0, D - 3); d <= D; d++) if (TN[row + d] < tminMin) tminMin = TN[row + d];
    const temperature = trapezoid(tAvg, m.temp);
    const frost = 1 - (m.frostSensitivity ?? 1) * (1 - (tminMin < -1 ? 0.3 : tminMin < 1.5 ? 0.65 : 1));
    const heat = tmaxMax > m.heatLimit ? 0.5 : tmaxMax > m.heatLimit - 2 ? 0.8 : 1;

    let gustMax = 0;
    if (cw.gust) for (let d = Math.max(0, D - GUST_DAYS + 1); d <= D; d++) if (cw.gust[row + d] > gustMax) gustMax = cw.gust[row + d];
    const wind = 1 - WIND_BRAKE * smoothstep(gustMax, GUST_FROM, GUST_TO);

    const weather = rain * (0.3 + 0.7 * moisture) * temperature * frost * heat * wind;
    out[offset + D - from] = weather;
    if (diag) {
      diag.push({
        trigger,
        cumulative,
        rainCum,
        rainyDays,
        rain,
        moisture,
        temperature,
        frost,
        heat,
        wind,
        gustMax,
        weather,
        season: seasons ? seasons[D] : 0,
        tAvg,
        soilWater: sw,
        tminMin,
        bestRainDay,
      });
    }
  }
}

const forecastCache = new WeakMap<CellWeather, Map<string, Float32Array>>();

/**
 * Indice di fruttificazione di una specie, matrice nCelle × nGiorniFinestra.
 * Resta in memoria finché non cambia il meteo: cambiare specie o gruppo non lo ricalcola.
 */
export function speciesForecast(sp: Species, c: HabitatCells, cw: CellWeather, from: number, to: number): Float32Array {
  let byKey = forecastCache.get(cw);
  if (!byKey) forecastCache.set(cw, (byKey = new Map()));
  const key = `${sp.id}:${from}:${to}`;
  const hit = byKey.get(key);
  if (hit) return hit;

  const span = to - from + 1;
  const out = new Float32Array(c.n * span);
  const seasons = cw.dates.map((d) => seasonWeight(sp, d));
  // fuori stagione in tutta la finestra l'indice è zero ovunque: niente meteo da calcolare
  if (seasons.slice(from, to + 1).some((s) => s > 0)) {
    const hab = habitatScores(sp, c);
    const tmp = new Float32Array(span);
    for (let i = 0; i < c.n; i++) {
      if (hab[i] <= 0.001) continue;
      weatherSeries(sp, cw, i, from, to, tmp, 0);
      for (let k = 0; k < span; k++) out[i * span + k] = toIndex(hab[i] * seasons[from + k] * tmp[k]);
    }
  }
  byKey.set(key, out);
  return out;
}

/**
 * Indice di fruttificazione per tutte le celle e i giorni [from, to].
 * Restituisce una matrice nCelle × nGiorniFinestra con valori indice 0..1.
 * Per un gruppo di specie prende il massimo tra le specie.
 */
export function forecastScores(
  species: Species[],
  c: HabitatCells,
  cw: CellWeather,
  from: number,
  to: number,
): Float32Array {
  if (species.length === 1) return speciesForecast(species[0], c, cw, from, to);
  const out = new Float32Array(c.n * (to - from + 1));
  for (const sp of species) {
    const v = speciesForecast(sp, c, cw, from, to);
    for (let o = 0; o < out.length; o++) if (v[o] > out[o]) out[o] = v[o];
  }
  return out;
}

/** Indice di habitat potenziale (senza meteo né stagione), massimo sul gruppo. */
export function habitatIndex(species: Species[], c: Cells): Float32Array {
  const out = new Float32Array(c.n);
  for (const sp of species) {
    const h = habitatScores(sp, c);
    for (let i = 0; i < c.n; i++) {
      const v = toIndex(h[i]);
      if (v > out[i]) out[i] = v;
    }
  }
  return out;
}

/** Pioggia cumulata sui `n` giorni fino a D incluso. */
export function rainSum(cw: CellWeather, i: number, D: number, n: number): number {
  const row = i * cw.nDays;
  let s = 0;
  for (let d = Math.max(0, D - n + 1); d <= D; d++) s += cw.precip[row + d];
  return s;
}

/** Temperatura media sui 7 giorni fino a D incluso. */
export function meanTemp7(cw: CellWeather, i: number, D: number): number {
  const row = i * cw.nDays;
  let s = 0;
  let k = 0;
  for (let d = Math.max(0, D - 6); d <= D; d++, k++) s += cw.tmean[row + d];
  return s / k;
}
