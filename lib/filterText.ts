import { ASPECTS, MIN_INDEX_STEPS, elevActive, phActive, tempActive, type Filters } from "./filters";
import { FOREST_GROUPS } from "./forest";

type T = (key: string, vars?: Record<string, string | number>) => string;

/** I filtri attivi in parole, uno per voce: li mostrano il pannello, anche ridotto, e il report. */
export function filterParts(f: Filters, t: T, loc: string): string[] {
  const parts: string[] = [];
  if (f.minIndex > 0) {
    const label = MIN_INDEX_STEPS.find((s) => s.value === f.minIndex)?.label ?? "";
    parts.push(t("indice da «{c}» in su (≥ {n})", { c: t(label), n: Math.round(f.minIndex * 100) }));
  }
  if (f.forests.length) parts.push(f.forests.map((i) => t(FOREST_GROUPS[i].label)).join(", "));
  if (elevActive(f)) parts.push(`${f.elev[0].toLocaleString(loc)}–${f.elev[1].toLocaleString(loc)} m`);
  if (phActive(f)) parts.push(`pH ${f.ph.map((v) => v.toLocaleString(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 })).join("–")}`);
  if (f.aspect.length) parts.push(t("esposizione {e}", { e: f.aspect.map((a) => t(ASPECTS.find((x) => x.id === a)!.label)).join(", ") }));
  if (f.rainMin > 0) parts.push(t("pioggia di 14 giorni almeno {n} mm", { n: f.rainMin }));
  if (tempActive(f)) parts.push(`${f.temp[0]}–${f.temp[1]} °C`);
  return parts;
}
