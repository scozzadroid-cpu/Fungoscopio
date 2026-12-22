import { SPECIES, type Species } from "./species";

/** Sotto questa differenza (10 punti su 100) le due specie si danno per simili: il modello non è più preciso di così. */
export const TIE = 0.1;
/** Se nessuna delle due arriva a "bassa" la cella resta vuota: tra due indici scarsi non c'è una migliore. */
export const MIN_BEST = 0.15;

/** Per ogni cella e giorno: 0 = meglio la prima, 1 = simili, 2 = meglio la seconda, NaN = scarse tutte e due. */
export function compareClasses(a: Float32Array, b: Float32Array): Float32Array {
  const out = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) {
    const d = b[i] - a[i];
    out[i] = Math.max(a[i], b[i]) < MIN_BEST ? NaN : Math.abs(d) < TIE ? 1 : d < 0 ? 0 : 2;
  }
  return out;
}

/** Le due specie da cui partire: le prime due scelte o, se ce n'è una sola, un'altra del suo gruppo. */
export function comparePair(picked: string[]): [string, string] {
  if (picked.length > 1) return [picked[0], picked[1]];
  const s = SPECIES.find((x) => x.id === picked[0]) ?? SPECIES[0];
  const other = (test: (x: Species) => boolean) => SPECIES.find((x) => x.id !== s.id && test(x));
  return [s.id, (other((x) => x.group === s.group) ?? other(() => true)!).id];
}
