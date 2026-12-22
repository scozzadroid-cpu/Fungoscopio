import { seasonWeight } from "./model";
import { deadlyLookalikes } from "./lookalikes";
import { GROUPS, SPECIES, speciesById, type Species } from "./species";

/** Peso stagionale minimo perché una specie conti come "di stagione". */
export const IN_SEASON = 0.3;

/** Commestibili da raccogliere: niente tossici, spugnole e funghi tossici da crudi (il chiodino). */
export const edible = (s: Species) => s.group !== "tossici" && s.group !== "spugnole" && s.edibility === "commestibile";

/** Hanno un sosia mortale, ma sono tra le specie più cercate: restano spuntate da sole, con il simbolo del sosia accanto. */
export const PICK_DESPITE_TWIN = ["cantharellus-cibarius", "pleurotus-ostreatus"];

/** Tossico da crudo e buono solo ben cotto, ma molto cercato e senza sosia mortali: di stagione si spunta da solo, con il suo simbolo accanto. */
export const PICK_COOKED = ["lepista-nuda"];

/**
 * Si spuntano da sole solo le commestibili senza sosia mortali, più PICK_DESPITE_TWIN e PICK_COOKED. Tossici, allucinogeni, spugnole, chiodini
 * e le specie che si confondono con un fungo mortale (l'ovolo buono con la tignosa verdognola) vanno
 * scelti apposta. Anche quelle con pochi avvistamenti (fewSightings) restano da spuntare a mano.
 */
export const autoPick = (s: Species) => (edible(s) || PICK_COOKED.includes(s.id)) && !s.fewSightings && !s.manualPick && (PICK_DESPITE_TWIN.includes(s.id) || deadlyLookalikes(s).length === 0);

export const AUTO_PICK_IDS = SPECIES.filter(autoPick).map((s) => s.id);
export const EDIBLE_IDS = SPECIES.filter(edible).map((s) => s.id);

export const inSeason = (s: Species, isoDate: string) => seasonWeight(s, isoDate) >= IN_SEASON;

/** Data di oggi nel fuso del browser, AAAA-MM-GG. */
export function localIsoDate(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Specie spuntate all'apertura: quelle di autoPick di stagione alla data indicata. Se nessuna è
 * di stagione resta la più vicina alla sua stagione, perché la mappa non resti mai vuota.
 */
export function seasonalSelection(isoDate: string): string[] {
  const picked = SPECIES.filter((s) => autoPick(s) && inSeason(s, isoDate)).map((s) => s.id);
  if (picked.length) return picked;
  const best = SPECIES.filter(autoPick).reduce((a, b) => (seasonWeight(b, isoDate) > seasonWeight(a, isoDate) ? b : a));
  return [best.id];
}

export const sameSelection = (a: string[], b: string[]) => a.length === b.length && a.every((id) => b.includes(id));

/** Nome breve della selezione, per il menu e per la scheda del luogo. */
export function selectionName(ids: string[], seasonal?: string[]): string {
  if (ids.length === 1) return speciesById(ids[0]).name;
  if (seasonal && sameSelection(ids, seasonal)) return "Specie di stagione";
  if (ids.length === 4 && ids.every((id) => id.startsWith("boletus-"))) return "Porcini (4 specie)";
  const group = GROUPS.find((g) => sameSelection(ids, g.species));
  if (group) return `${group.label} (tutti)`;
  return `${ids.length} specie`;
}
