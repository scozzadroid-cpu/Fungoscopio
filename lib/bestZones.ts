import { gridDisk, latLngToCell } from "h3-js";
import type { Cells } from "./model";
import type { Zone } from "./types";

export interface BestZone {
  zone: Zone;
  /** Cella migliore entro circa 2 km dal punto della zona, e il suo indice. */
  cell: number;
  value: number;
}

/** Anelli di celle intorno al punto della zona: 2 anelli sono circa 2 km. */
const RINGS = 2;

/** Celle intorno a ogni zona nota dove la raccolta è permessa. */
export function zoneCells(cells: Cells, zones: Zone[]): { zone: Zone; cells: number[] }[] {
  const where = new Map(cells.h3.map((h, i) => [h, i]));
  return zones
    .filter((z) => !z.restricted)
    .map((zone) => ({
      zone,
      cells: gridDisk(latLngToCell(zone.lat, zone.lon, cells.raw.res), RINGS)
        .map((h) => where.get(h))
        .filter((i): i is number => i !== undefined),
    }))
    .filter((z) => z.cells.length > 0);
}

/** Le zone sopra la soglia in un giorno, dalla più favorevole. */
export function bestZones(around: { zone: Zone; cells: number[] }[], score: (cell: number) => number, min: number, n: number): BestZone[] {
  return around
    .map(({ zone, cells }) => {
      let cell = cells[0];
      for (const i of cells) if (score(i) > score(cell)) cell = i;
      return { zone, cell, value: score(cell) };
    })
    .filter((b) => b.value >= min)
    .sort((a, b) => b.value - a.value)
    .slice(0, n);
}
