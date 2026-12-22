import { ASPECTS, MIN_INDEX_STEPS, elevActive, phActive, tempActive, type Filters } from "./filters";
import { CLASS_KEY, FOREST_CLASSES, FOREST_GROUPS, FOREST_INFO, classesOfKeys } from "./forest";

type T = (key: string, vars?: Record<string, string | number>) => string;

/** I nomi dei boschi scelti: un gruppo intero con il suo nome, le classi sole con il loro. */
export const forestNames = (keys: number[], t: T): string[] =>
  keys.map((k) => t(k >= CLASS_KEY ? FOREST_INFO[FOREST_CLASSES[k - CLASS_KEY]].label : FOREST_GROUPS[k].label));

/** I filtri attivi in parole, uno per voce: li mostrano il pannello, anche ridotto, e il report. */
export function filterParts(f: Filters, t: T, loc: string): string[] {
  const parts: string[] = [];
  if (f.minIndex > 0) {
    const label = MIN_INDEX_STEPS.find((s) => s.value === f.minIndex)?.label ?? "";
    parts.push(t("indice da «{c}» in su (≥ {n})", { c: t(label), n: Math.round(f.minIndex * 100) }));
  }
  if (f.forests.length) {
    const names = forestNames(f.forests, t);
    const text = names.length > 3 ? t("{n} tipi di bosco", { n: classesOfKeys(f.forests).size }) : names.join(", ");
    parts.push(f.forestShare === "part" ? t("{boschi}, anche dove non prevale", { boschi: text }) : text);
  }
  if (elevActive(f)) parts.push(`${f.elev[0].toLocaleString(loc)}–${f.elev[1].toLocaleString(loc)} m`);
  if (phActive(f)) parts.push(`pH ${f.ph.map((v) => v.toLocaleString(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 })).join("–")}`);
  if (f.aspect.length) parts.push(t("esposizione {e}", { e: f.aspect.map((a) => t(ASPECTS.find((x) => x.id === a)!.label)).join(", ") }));
  if (f.rainMin > 0) parts.push(t("pioggia di 14 giorni almeno {n} mm", { n: f.rainMin }));
  if (tempActive(f)) parts.push(`${f.temp[0]}–${f.temp[1]} °C`);
  return parts;
}
