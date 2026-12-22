import { gridDisk, latLngToCell } from "h3-js";
import type { Cells } from "./model";
import type { Zone } from "./types";

/**
 * Zone conosciute: dove le fonti documentano una specie E le condizioni del giorno sono buone. Una zona entra solo se
 * - la fonte nomina una delle specie scelte e il periodo comprende il giorno mostrato;
 * - l'affidabilità è alta o media: quelle a bassa affidabilità non si distinguono da un bosco qualsiasi (docs/VERIFICHE.md);
 * - la raccolta è permessa;
 * - l'indice medio della zona, non quello della cella migliore, è almeno `GOOD`, e lo è almeno metà delle celle.
 */
export interface WatchedZone {
  zone: Zone;
  /** Celle entro 2 anelli (circa 2 km) dal punto della zona. */
  cells: number[];
  /** Specie documentate dalle fonti. */
  species: string[];
  /** Mesi del periodo indicato, da 1 a 12. */
  months: number[];
}

export interface KnownZone {
  zone: Zone;
  /** Cella da mostrare: la più vicina alla media tra quelle favorevoli. */
  cell: number;
  mean: number;
  /** Parte di celle con indice favorevole, da 0 a 1. */
  share: number;
}

export const GOOD = 0.55;
const MIN_SHARE = 0.5;
const RINGS = 2;

/** Come le fonti chiamano le specie. */
const NAMED: Record<string, string[]> = {
  porcini: ["boletus-edulis", "boletus-aereus", "boletus-reticulatus", "boletus-pinophilus"],
  giallarelle: ["cantharellus-cibarius"],
};

const MONTHS = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];

/** I mesi di un periodo scritto a parole: "mag-giu; ago-ott (stima)" → 5, 6, 8, 9, 10. */
export function monthsOf(text: string): number[] {
  const m = `(${MONTHS.join("|")})[a-z]*`;
  const out = new Set<number>();
  for (const [, a, b] of text.toLowerCase().matchAll(new RegExp(`\\b${m}(?:\\s*(?:-|a)\\s*(?:fine |metà )?${m})?`, "g"))) {
    const from = MONTHS.indexOf(a);
    const to = b ? MONTHS.indexOf(b) : from;
    for (let k = from; ; k = (k + 1) % 12) {
      out.add(k + 1);
      if (k === to) break;
    }
  }
  return [...out].sort((x, y) => x - y);
}

export function watchedZones(cells: Cells, zones: Zone[]): WatchedZone[] {
  const where = new Map(cells.h3.map((h, i) => [h, i]));
  return zones
    .filter((z) => !z.restricted && z.reliability !== "bassa")
    .map((zone) => ({
      zone,
      species: zone.species.flatMap((s) => NAMED[s] ?? []),
      months: monthsOf(zone.months),
      cells: gridDisk(latLngToCell(zone.lat, zone.lon, cells.raw.res), RINGS)
        .map((h) => where.get(h))
        .filter((i): i is number => i !== undefined),
    }))
    .filter((z) => z.cells.length > 0 && z.species.length > 0 && z.months.length > 0);
}

/**
 * Indici delle celle delle zone, una zona dopo l'altra, giorno per giorno: per ogni zona vale la migliore tra le specie
 * che lì sono documentate, non tra tutte quelle scelte. Si chiama una volta per specie.
 */
export function addToZones(out: Float32Array, watched: Pick<WatchedZone, "cells" | "species">[], id: string, scores: Float32Array, span: number) {
  let o = 0;
  for (const z of watched) {
    if (z.species.includes(id))
      z.cells.forEach((i, c) => {
        for (let k = 0; k < span; k++) {
          const v = scores[i * span + k];
          if (v > out[o + c * span + k]) out[o + c * span + k] = v;
        }
      });
    o += z.cells.length * span;
  }
}
export const zoneSize = (watched: Pick<WatchedZone, "cells">[], span: number) => watched.reduce((n, z) => n + z.cells.length * span, 0);

/** Le zone documentate per le specie scelte nel mese del giorno mostrato, e quelle con buone condizioni. */
export function knownZones(
  watched: WatchedZone[],
  scores: Float32Array,
  span: number,
  k: number,
  selected: string[],
  isoDate: string,
  keep: (cell: number) => boolean,
): { documented: number; good: KnownZone[] } {
  const month = Number(isoDate.slice(5, 7));
  const good: KnownZone[] = [];
  let documented = 0;
  let o = 0;
  for (const z of watched) {
    const start = o;
    o += z.cells.length * span;
    if (!z.months.includes(month) || !z.species.some((s) => selected.includes(s))) continue;
    documented++;
    const v = z.cells.map((i, c) => ({ i, v: scores[start + c * span + k] })).filter((x) => keep(x.i));
    if (!v.length) continue;
    const mean = v.reduce((s, x) => s + x.v, 0) / v.length;
    const fine = v.filter((x) => x.v >= GOOD);
    const share = fine.length / v.length;
    if (mean < GOOD || share < MIN_SHARE) continue;
    const cell = fine.reduce((a, b) => (Math.abs(b.v - mean) < Math.abs(a.v - mean) ? b : a)).i;
    good.push({ zone: z.zone, cell, mean, share });
  }
  // meno di 10 punti di differenza non vogliono dire niente: prima le fasce di 10, poi le fonti più solide, poi il nome
  const band = (z: KnownZone) => Math.floor(z.mean * 10);
  const solid = (z: KnownZone) => (z.zone.reliability === "alta" ? 1 : 0);
  good.sort((a, b) => band(b) - band(a) || solid(b) - solid(a) || a.zone.name.localeCompare(b.zone.name, "it"));
  return { documented, good };
}
