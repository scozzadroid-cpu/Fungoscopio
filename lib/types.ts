import type { ForestClass } from "./forest";
import type { WeatherGrid } from "./regions";

/** Dataset statico di una regione, prodotto da scripts/build-region.mjs (formato a colonne). */
export interface CellsFile {
  region: string;
  res: number;
  generatedAt: string;
  sources: { label: string; url: string }[];
  /** Vocabolario delle classi forestali referenziate da f1/f2. */
  forestClasses: ForestClass[];
  h3: string[];
  /** Quota media (m). */
  elev: number[];
  /** Pendenza media (gradi). */
  slope: number[];
  /** Esposizione (gradi da nord, -1 = pianeggiante). */
  aspect: number[];
  /** pH del suolo superficiale ×10. */
  ph: number[];
  /** Classe forestale dominante (indice in forestClasses). */
  f1: number[];
  /** Classe secondaria, -1 se assente. */
  f2: number[];
  /** Quota della classe dominante sui punti boscati (%). */
  s1: number[];
  /** Copertura boscata della cella (%); 0 nelle celle di solo prato, dove f1 = "prateria". */
  cover: number[];
  /** Prati e pascoli fuori dal bosco (%). */
  grass: number[];
  /**
   * Composizione del bosco: per ogni cella [classe, punti, classe, punti, …] (classe = indice in forestClasses) sui
   * punti boscati del campionamento, dalla più frequente; vuoto senza bosco. Assente nei file più vecchi.
   */
  mix?: number[][];
}

export interface SightingsFile {
  generatedAt: string;
  source: string;
  species: string[];
  /** [lon, lat, indice specie, anno, mese] */
  points: [number, number, number, number, number][];
}

/** Zona nota ai cercatori, da fonti pubbliche (riviste, stampa locale, parchi). */
export interface Zone {
  id: number;
  name: string;
  province: string;
  lat: number;
  lon: number;
  forest: string;
  altitude: string;
  /** Vuoto se le fonti non indicano la specie. */
  species: ("porcini" | "giallarelle")[];
  months: string;
  notes: string;
  source: string;
  /** Raccolta limitata o vietata. */
  restricted: boolean;
  /** Quanto le fonti confermano funghi nella zona; criteri nella nota di zones.json. */
  reliability: "alta" | "media" | "bassa";
}

export interface ZonesFile {
  generatedAt: string;
  note: string;
  zones: Zone[];
}

/** Risposta di /api/weather: serie giornaliere per i nodi della griglia meteo. */
export interface WeatherPayload {
  region: string;
  generatedAt: string;
  source: string;
  dates: string[];
  todayIndex: number;
  grid: WeatherGrid;
  /** Indice piatto i*nlon+j di ogni nodo restituito. */
  nodes: number[];
  /** Quota del modello per ogni nodo (m). */
  elev: number[];
  precip: number[][];
  tmean: number[][];
  tmin: number[][];
  tmax: number[][];
  et0: number[][];
  /** Raffica massima giornaliera (km/h). Facoltativa: le copie salvate prima non l'hanno. */
  gust?: number[][];
  /** Presente se il meteo è una copia vecchia o viene da una fonte di riserva: lo spiega all'utente. */
  degraded?: string;
  /** Meteo di NASA POWER e MET Norway perché Open-Meteo non risponde (ha anche `quick`: griglia larga). */
  backup?: boolean;
  /** Giorni di cui NASA POWER non ha ancora la pioggia (nella serie valgono 0). */
  missingDays?: number;
  /** Lettura generica (griglia larga), mostrata subito mentre arriva quella precisa: mai salvata come copia buona. */
  quick?: boolean;
  /** Simulatore: il giorno passato che fa da "oggi" (AAAA-MM-GG); il meteo è quello osservato allora. */
  past?: string;
}

/** Un riquadro di meteo preciso (lib/zoneWeather.ts): 16 nodi, solo i giorni che il modello a 2 km ha per tutti. */
export interface WeatherTile {
  level: number;
  i: number;
  j: number;
  dates: string[];
  elev: number[];
  precip: number[][];
  tmean: number[][];
  tmin: number[][];
  tmax: number[][];
  et0: number[][];
  gust: number[][];
}
