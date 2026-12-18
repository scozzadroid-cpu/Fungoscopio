import { latLngToCell } from "h3-js";
import type { Cells } from "./model";

export interface Validation {
  /** Area sotto la curva ROC presenza/sfondo: 0,5 = come il caso, 1 = perfetto. */
  auc: number;
  /** Celle di sfondo con almeno un avvistamento. */
  presenceCells: number;
  /** Avvistamenti caduti fuori dalle celle di sfondo. */
  outside: number;
}

/**
 * AUC presenza/sfondo (statistica di Mann-Whitney) dell'indice di habitat: confronta
 * le celle con avvistamenti GBIF con tutte le celle di sfondo. Lo sfondo sono le celle
 * boscate (copertura ≥ 25%) oppure, per le specie dei prati, tutte le celle del dataset:
 * contare i pascoli per le specie del bosco gonfierebbe l'AUC con zeri facili.
 */
export function validateHabitat(
  cells: Cells,
  scores: Float32Array,
  points: { lon: number; lat: number }[],
  grassland: boolean,
): Validation | null {
  const index = new Map<string, number>();
  cells.h3.forEach((h, i) => {
    if (grassland || cells.cover[i] >= 0.25) index.set(h, i);
  });
  const presence = new Set<number>();
  let outside = 0;
  for (const p of points) {
    const i = index.get(latLngToCell(p.lat, p.lon, cells.raw.res));
    if (i === undefined) outside++;
    else presence.add(i);
  }
  const nP = presence.size;
  const nB = index.size;
  if (nP < 10) return null;

  // ranghi medi con gestione dei pareggi
  const order = [...index.values()].sort((a, b) => scores[a] - scores[b]);
  const rank = new Float64Array(cells.n);
  for (let k = 0; k < nB; ) {
    let e = k;
    while (e + 1 < nB && scores[order[e + 1]] === scores[order[k]]) e++;
    const r = (k + e) / 2 + 1;
    for (let q = k; q <= e; q++) rank[order[q]] = r;
    k = e + 1;
  }
  // presenze contro tutte le celle (sfondo che include le presenze, come in Maxent)
  let sumP = 0;
  for (const i of presence) sumP += rank[i];
  const meanRankP = sumP / nP;
  const auc = (meanRankP - 0.5) / nB;
  return { auc, presenceCells: nP, outside };
}
