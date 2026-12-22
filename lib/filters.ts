import { classesOfKeys, keysOfClasses, withInheritedHosts, type ForestClass } from "./forest";
import type { Cells } from "./model";
import type { Species } from "./species";

/**
 * Filtri sulle celle: nascondono dalla mappa quelle che non rispettano tutte le condizioni.
 * Si combinano con qualsiasi livello, così si vede per esempio il pH solo dove i porcini sono probabili.
 */
export interface Filters {
  /** Indice minimo della specie scelta (previsione del giorno o habitat); 0 = spento. */
  minIndex: number;
  /** Boschi scelti, come chiavi di `lib/forest.ts`: un gruppo intero o una classe sola. Vuoto = tutti. */
  forests: number[];
  /** "main": solo dove il bosco scelto prevale nella cella; "part": anche dove copre almeno un quarto del bosco. */
  forestShare: "main" | "part";
  /** Quota in metri [min, max]. */
  elev: [number, number];
  /** pH del suolo [min, max]. */
  ph: [number, number];
  /** Esposizioni ammesse; vuoto = tutte. */
  aspect: AspectId[];
  /** Pioggia minima dei 14 giorni fino al giorno scelto, in mm; 0 = spento. */
  rainMin: number;
  /** Temperatura media dei 7 giorni fino al giorno scelto, in °C [min, max]. */
  temp: [number, number];
  /**
   * Se resta su "Alta" e quel giorno passano meno di `MIN_SHOWN_CELLS` celle, la mappa scende da sola a
   * "Media". Si spegne appena si sceglie a mano una probabilità.
   */
  autoLower: boolean;
}

export const ELEV_RANGE: [number, number] = [0, 3000];
/** I suoli del Piemonte vanno da 4,0 a 8,7. */
export const PH_RANGE: [number, number] = [4, 9];
export const TEMP_RANGE: [number, number] = [-5, 30];
export const RAIN_MAX = 150;

export const MIN_INDEX_STEPS = [
  { value: 0, label: "Tutte", hint: "nessun limite" },
  { value: 0.15, label: "Bassa", hint: "da bassa in su" },
  { value: 0.35, label: "Media", hint: "da media in su" },
  { value: 0.55, label: "Alta", hint: "da alta in su" },
  { value: 0.75, label: "Ottima", hint: "solo ottima" },
];

/** Classi di pH: le etichette sotto la barra del filtro. */
export type PhClassId = "acido" | "subacido" | "neutro" | "basico";
export const PH_CLASSES: { id: PhClassId; label: string; hint: string; min: number; max: number }[] = [
  { id: "acido", label: "Acido", hint: "sotto 5,5", min: -Infinity, max: 5.5 },
  { id: "subacido", label: "Subacido", hint: "5,5–6,5", min: 5.5, max: 6.5 },
  { id: "neutro", label: "Neutro", hint: "6,5–7,3", min: 6.5, max: 7.3 },
  { id: "basico", label: "Basico", hint: "sopra 7,3", min: 7.3, max: Infinity },
];

export type AspectId = "N" | "E" | "S" | "O" | "piano";
export const ASPECTS: { id: AspectId; label: string; hint: string }[] = [
  { id: "N", label: "Nord", hint: "versanti da nord-ovest a nord-est" },
  { id: "E", label: "Est", hint: "versanti da nord-est a sud-est" },
  { id: "S", label: "Sud", hint: "versanti da sud-est a sud-ovest" },
  { id: "O", label: "Ovest", hint: "versanti da sud-ovest a nord-ovest" },
  { id: "piano", label: "Piano", hint: "pendenza sotto i 2°" },
];

export const NO_FILTERS: Filters = {
  minIndex: 0,
  forests: [],
  forestShare: "main",
  elev: ELEV_RANGE,
  ph: PH_RANGE,
  aspect: [],
  rainMin: 0,
  temp: TEMP_RANGE,
  autoLower: false,
};

/** All'apertura la mappa mostra le celle da probabilità alta in su (prima era media). */
export const DEFAULT_FILTERS: Filters = { ...NO_FILTERS, minIndex: 0.55, autoLower: true };

/** Sotto questo numero di celle (circa 75 km²) "Alta" scende da sola a "Media". */
export const MIN_SHOWN_CELLS = 100;
export const AUTO_LOWER_INDEX = 0.35;

/** Il filtro è ancora su "Alta" scelta dall'apertura: può scendere da solo. */
export const canAutoLower = (f: Filters) => f.autoLower && f.minIndex === DEFAULT_FILTERS.minIndex;

const sameFilters = (a: Filters, b: Filters) => JSON.stringify(a) === JSON.stringify(b);
export const isDefaultFilters = (f: Filters) => sameFilters(f, DEFAULT_FILTERS);

export const elevActive = (f: Filters) => f.elev[0] > ELEV_RANGE[0] || f.elev[1] < ELEV_RANGE[1];
export const tempActive = (f: Filters) => f.temp[0] > TEMP_RANGE[0] || f.temp[1] < TEMP_RANGE[1];
export const phActive = (f: Filters) => f.ph[0] > PH_RANGE[0] || f.ph[1] < PH_RANGE[1];

/** Quanti filtri sono attivi (per il contatore sul titolo della sezione). */
export function activeFilters(f: Filters): number {
  return (
    Number(f.minIndex > 0) +
    Number(f.forests.length > 0) +
    Number(elevActive(f)) +
    Number(phActive(f)) +
    Number(f.aspect.length > 0) +
    Number(f.rainMin > 0) +
    Number(tempActive(f))
  );
}

/** Idoneità minima di un bosco perché conti come adatto a una specie. */
const SUITED_HOST = 0.6;

/**
 * Bosco, quota e pH ideali per le specie scelte: l'unione dei loro habitat (boschi con idoneità
 * di almeno 0,6, plateau di quota e di pH del modello). È la proposta del pulsante "Habitat delle specie".
 */
export function speciesHabitat(species: Species[]): Pick<Filters, "forests" | "elev" | "ph"> {
  // per classe e non per gruppo: chi cresce nei betuleti non per questo cresce nei robinieti
  const forests = new Set<ForestClass>();
  let lo = Infinity, hi = -Infinity, phLo = Infinity, phHi = -Infinity;
  for (const s of species) {
    const m = s.model;
    for (const [c, v] of Object.entries(withInheritedHosts(m.hosts))) if ((v ?? 0) >= SUITED_HOST && c !== "altro") forests.add(c as ForestClass);
    lo = Math.min(lo, m.elevation[1]);
    hi = Math.max(hi, m.elevation[2]);
    phLo = Math.min(phLo, m.ph[1]);
    phHi = Math.max(phHi, m.ph[2]);
  }
  const step = 100;
  return {
    forests: keysOfClasses(forests),
    elev: [Math.max(ELEV_RANGE[0], Math.floor(lo / step) * step), Math.min(ELEV_RANGE[1], Math.ceil(hi / step) * step)],
    ph: [Math.max(PH_RANGE[0], Math.floor(phLo * 10 + 1e-6) / 10), Math.min(PH_RANGE[1], Math.ceil(phHi * 10 - 1e-6) / 10)],
  };
}

const sameSet = <T,>(a: T[], b: T[]) => a.length === b.length && a.every((x) => b.includes(x));

/** I filtri di bosco, quota e pH coincidono già con l'habitat proposto. */
export const matchesHabitat = (f: Filters, h: ReturnType<typeof speciesHabitat>) =>
  sameSet(f.forests, h.forests) && f.elev[0] === h.elev[0] && f.elev[1] === h.elev[1] && f.ph[0] === h.ph[0] && f.ph[1] === h.ph[1];

function aspectOf(deg: number): AspectId {
  if (deg < 0) return "piano";
  if (deg >= 315 || deg < 45) return "N";
  if (deg < 135) return "E";
  if (deg < 225) return "S";
  return "O";
}

/** Sotto questa parte del bosco di una cella una classe non conta come presente. */
export const FOREST_PART = 0.25;

/** Una delle classi scelte copre almeno un quarto del bosco della cella (o dei suoi prati, per il prato-pascolo). */
function hasShare(c: Cells, i: number, classes: Set<ForestClass>): boolean {
  if (classes.has("prateria") && c.grass[i] >= FOREST_PART) return true;
  return !!c.mix?.[i]?.some(([k, w]) => w >= FOREST_PART && classes.has(k));
}

export interface FilterData {
  /** Indice della specie scelta: matrice nCelle × span se `indexDaily`, altrimenti vettore nCelle. */
  index: Float32Array | null;
  indexDaily: boolean;
  /** Pioggia 14 giorni e temperatura 7 giorni, nCelle × span; assenti finché manca il meteo. */
  rain?: Float32Array;
  temp?: Float32Array;
}

/**
 * Maschera nCelle × span (1 = la cella passa i filtri in quel giorno), oppure null se nessun
 * filtro è attivo. I filtri meteo valgono solo quando il meteo è disponibile.
 */
export function filterMask(f: Filters, c: Cells, span: number, d: FilterData): Uint8Array | null {
  if (!activeFilters(f)) return null;
  const forests = f.forests.length ? classesOfKeys(f.forests) : null;
  const part = f.forestShare === "part";
  const ph = phActive(f);
  const aspect = f.aspect.length ? new Set(f.aspect) : null;
  const elev = elevActive(f);
  const index = f.minIndex > 0 ? d.index : null;
  const rain = f.rainMin > 0 ? d.rain : undefined;
  const temp = tempActive(f) ? d.temp : undefined;

  const out = new Uint8Array(c.n * span);
  for (let i = 0; i < c.n; i++) {
    if (forests && !forests.has(c.f1[i]) && !(part && hasShare(c, i, forests))) continue;
    if (elev && (c.elev[i] < f.elev[0] || c.elev[i] > f.elev[1])) continue;
    // il pH delle celle è un Float32 (6,1 vale 6,0999…): una piccola tolleranza tiene dentro gli estremi
    if (ph && (c.ph[i] < f.ph[0] - 1e-4 || c.ph[i] > f.ph[1] + 1e-4)) continue;
    if (aspect && !aspect.has(aspectOf(c.aspect[i]))) continue;
    for (let k = 0; k < span; k++) {
      const o = i * span + k;
      if (index && (d.indexDaily ? index[o] : index[i]) < f.minIndex) continue;
      if (rain && rain[o] < f.rainMin) continue;
      if (temp && (temp[o] < f.temp[0] || temp[o] > f.temp[1])) continue;
      out[o] = 1;
    }
  }
  return out;
}
