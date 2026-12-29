import { FOREST_GROUPS } from "./forest";

export type LayerId = "forecast" | "compare" | "habitat" | "rain" | "temp" | "ph" | "forest" | "elev";

export interface Stop {
  value: number;
  color: string;
}

export interface LayerDef {
  id: LayerId;
  label: string;
  short: string;
  description: string;
  /** true se il valore cambia con il giorno selezionato. */
  daily: boolean;
  needsWeather: boolean;
  kind: "sequential" | "diverging" | "categorical";
  stops: Stop[];
  unit?: string;
  format: (v: number) => string;
  /** Opacità del riempimento in funzione del valore (solo per gli indici). */
  opacity?: Stop[] | number;
}

// Indice: come un semaforo, dal rosso spento al giallo al verde. Il verde più vivo resta alle celle ottime; chi non
// distingue rosso e verde ha l'opacità, che sale a ogni classe, e il verde delle ottime, molto più luminoso.
export const INDEX_STOPS: Stop[] = [
  { value: 0, color: "#7a3b3b" },
  { value: 0.15, color: "#b2563c" },
  { value: 0.35, color: "#d9942e" },
  { value: 0.549, color: "#dcc23f" },
  { value: 0.55, color: "#b4c944" },
  { value: 0.65, color: "#7cc64c" },
  { value: 0.749, color: "#4cc65a" },
  { value: 0.75, color: "#19e676" },
  { value: 1, color: "#7dffb8" },
];

/** L'opacità sale con l'indice e fa un gradino a ogni classe, così le classi si contano anche a colpo d'occhio. */
const INDEX_OPACITY: Stop[] = [
  { value: 0, color: "0" },
  { value: 0.04, color: "0.08" },
  { value: 0.149, color: "0.14" },
  { value: 0.15, color: "0.22" },
  { value: 0.349, color: "0.3" },
  { value: 0.35, color: "0.38" },
  { value: 0.549, color: "0.46" },
  { value: 0.55, color: "0.62" },
  { value: 0.749, color: "0.78" },
  { value: 0.75, color: "0.94" },
  { value: 1, color: "1" },
];

/** Il colore del numero dell'indice: segue la scala, ma schiarito dove sul fondo scuro non si leggerebbe. */
const SCORE_INK: Stop[] = [
  { value: 0, color: "#d99590" },
  { value: 0.15, color: "#ee9070" },
  { value: 0.35, color: "#f0b04c" },
  { value: 0.549, color: "#ead252" },
  { value: 0.55, color: "#c6dc5a" },
  { value: 0.65, color: "#93db66" },
  { value: 0.749, color: "#66db76" },
  { value: 0.75, color: "#2ef08a" },
  { value: 1, color: "#8dffc2" },
];
export const scoreInk = (v: number): string => colorAt(SCORE_INK, v);

/** Carta dei boschi: il colore che schiarisce le zone di fruttificazione, dagli indici medi a quelli ottimi. */
export const GLOW_STOPS: Stop[] = [
  { value: 0.35, color: "#ffb3dc" },
  { value: 0.8, color: "#ffffff" },
];

/**
 * L'indice da 0 a 100, come si scrive ovunque. Si arrotonda per difetto, così il numero sta sempre nella classe scritta accanto:
 * 0,349 è «34 · bassa», non «35 · bassa». Il margine toglie gli errori di virgola mobile (0,55 × 100 = 55,000000000000007).
 */
export const score100 = (v: number): number => Math.floor(v * 100 + 1e-6);
const pct = (v: number) => `${score100(v)}`;

export const LAYERS: LayerDef[] = [
  {
    id: "forecast",
    label: "Previsione di fruttificazione",
    short: "Previsione",
    description: "Habitat (bosco, pH, quota, pendenza) × stagione × meteo del giorno selezionato.",
    daily: true,
    needsWeather: true,
    kind: "sequential",
    stops: INDEX_STOPS,
    opacity: INDEX_OPACITY,
    format: pct,
  },
  {
    id: "compare",
    label: "Confronto tra due specie",
    short: "Confronto",
    description: "Dove una delle due ha condizioni migliori nel giorno selezionato, cella per cella.",
    daily: true,
    needsWeather: true,
    kind: "categorical",
    // viola, chiaro e arancio: si distinguono anche per chi vede male rosso e verde, e il blu è degli avvistamenti
    stops: [
      { value: 0, color: "#a57bff" },
      { value: 1, color: "#e8e6f0" },
      { value: 2, color: "#ff9f43" },
    ],
    opacity: 0.82,
    format: (v) => ["prima specie", "simili", "seconda specie"][v] ?? "—",
  },
  {
    id: "habitat",
    label: "Habitat potenziale",
    short: "Habitat",
    description: "Dove la specie può crescere: bosco, pH, quota, pendenza. Senza meteo.",
    daily: false,
    needsWeather: false,
    kind: "sequential",
    stops: INDEX_STOPS,
    opacity: INDEX_OPACITY,
    format: pct,
  },
  {
    id: "rain",
    label: "Pioggia ultimi 14 giorni",
    short: "Pioggia 14 gg",
    description: "Precipitazione cumulata nei 14 giorni fino al giorno selezionato.",
    daily: true,
    needsWeather: true,
    kind: "sequential",
    unit: "mm",
    stops: [
      // il blu più scuro spariva nel fondo della mappa: anche 0 mm deve restare leggibile
      { value: 0, color: "#1452a6" },
      { value: 10, color: "#196cc8" },
      { value: 30, color: "#1e89e2" },
      { value: 60, color: "#22a6fc" },
      { value: 100, color: "#62c4fe" },
      { value: 160, color: "#9fdcfb" },
      { value: 250, color: "#d9f4fe" },
    ],
    opacity: 0.9,
    format: (v) => `${Math.round(v)} mm`,
  },
  {
    id: "temp",
    label: "Temperatura media 7 giorni",
    short: "Temperatura",
    description: "Media dell'aria sui 7 giorni, corretta per quota ed esposizione.",
    daily: true,
    needsWeather: true,
    kind: "diverging",
    unit: "°C",
    stops: [
      { value: -4, color: "#a3ecfe" },
      { value: 2, color: "#20bbef" },
      { value: 8, color: "#127bc9" },
      { value: 13, color: "#4f4f56" },
      { value: 18, color: "#c35410" },
      { value: 23, color: "#f28f1b" },
      { value: 28, color: "#fed899" },
    ],
    opacity: 0.8,
    format: (v) => `${v.toFixed(1).replace(".", ",")} °C`,
  },
  {
    id: "ph",
    label: "pH del suolo",
    short: "pH suolo",
    description: "pH in acqua dello strato superficiale (0–15 cm). Viola = acido, verde = basico.",
    daily: false,
    needsWeather: false,
    kind: "diverging",
    stops: [
      { value: 4.2, color: "#d9d0ff" },
      { value: 4.9, color: "#9a85ff" },
      { value: 5.7, color: "#5a36c9" },
      // grigio neutro a metà della classe "Neutro" (6,5–7,3); basico in verde lime: il ciano di prima si
      // confondeva con l'acido per chi distingue male rosso e verde
      { value: 6.9, color: "#4f4f56" },
      { value: 7.4, color: "#607e15" },
      { value: 7.9, color: "#8eb533" },
      { value: 8.3, color: "#c7ef7b" },
    ],
    opacity: 0.8,
    format: (v) => v.toFixed(1).replace(".", ","),
  },
  {
    id: "forest",
    label: "Tipo di bosco",
    short: "Bosco",
    description: "Il bosco reale dalla Carta forestale del Piemonte (2025), con gli alberi che lo formano. Clicca una voce della legenda per isolarla.",
    daily: false,
    needsWeather: false,
    kind: "categorical",
    stops: FOREST_GROUPS.map((g, i) => ({ value: i, color: g.color })),
    opacity: 0.78,
    format: (v) => FOREST_GROUPS[v]?.label ?? "—",
  },
  {
    id: "elev",
    label: "Quota",
    short: "Quota",
    description: "Quota media della cella.",
    daily: false,
    needsWeather: false,
    kind: "sequential",
    unit: "m",
    stops: [
      // il viola più scuro spariva nel fondo della mappa
      { value: 100, color: "#5d5588" },
      { value: 500, color: "#7770a4" },
      { value: 1000, color: "#928cc1" },
      { value: 1500, color: "#afa8e0" },
      { value: 2000, color: "#cbc5fe" },
      { value: 2600, color: "#eae8fe" },
    ],
    opacity: 0.8,
    format: (v) => `${Math.round(v)} m`,
  },
];

export const layerById = (id: LayerId) => LAYERS.find((l) => l.id === id)!;

/** Colore di un valore lungo una scala (per legende, tooltip e grafici). */
export function colorAt(stops: Stop[], v: number): string {
  if (v <= stops[0].value) return stops[0].color;
  for (let i = 1; i < stops.length; i++) {
    if (v <= stops[i].value) {
      const a = stops[i - 1], b = stops[i];
      const t = (v - a.value) / (b.value - a.value);
      return mix(a.color, b.color, t);
    }
  }
  return stops[stops.length - 1].color;
}

function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (p: number, s: number) => (p >> s) & 255;
  const c = (s: number) => Math.round(ch(pa, s) + (ch(pb, s) - ch(pa, s)) * t);
  return `#${((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1)}`;
}
