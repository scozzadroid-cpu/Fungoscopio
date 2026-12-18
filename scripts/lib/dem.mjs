// Campionatore di quota dalle tile "Terrarium" (AWS Open Data, Mapzen Terrain Tiles).
// elevazione = (R × 256 + G + B / 256) − 32768

import { PNG } from "pngjs";
import { fetchCached } from "./util.mjs";

const URL_TEMPLATE = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";

export class TerrariumSampler {
  constructor(zoom = 11) {
    this.zoom = zoom;
    this.size = 256 * 2 ** zoom;
    this.tiles = new Map();
  }

  toPixel(lon, lat) {
    const x = ((lon + 180) / 360) * this.size;
    const s = Math.sin((lat * Math.PI) / 180);
    const y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * this.size;
    return [x, y];
  }

  /** Precarica (scaricandole se serve) tutte le tile che coprono il bbox. */
  async preload(bbox, onProgress) {
    const [w, s, e, n] = bbox;
    const [x0, y0] = this.toPixel(w, n).map((v) => Math.floor(v / 256));
    const [x1, y1] = this.toPixel(e, s).map((v) => Math.floor(v / 256));
    const jobs = [];
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) jobs.push([x, y]);
    let done = 0;
    const { mapLimit } = await import("./util.mjs");
    await mapLimit(jobs, 12, async ([x, y]) => {
      await this.loadTile(x, y);
      if (onProgress && ++done % 50 === 0) onProgress(done, jobs.length);
    });
    return jobs.length;
  }

  async loadTile(x, y) {
    const key = `${x}/${y}`;
    if (this.tiles.has(key)) return this.tiles.get(key);
    const url = URL_TEMPLATE.replace("{z}", this.zoom).replace("{x}", x).replace("{y}", y);
    const buf = await fetchCached(url, `terrarium/${this.zoom}/${x}/${y}.png`);
    const png = PNG.sync.read(buf);
    const elev = new Float32Array(256 * 256);
    for (let i = 0; i < 256 * 256; i++) {
      const r = png.data[i * 4], g = png.data[i * 4 + 1], b = png.data[i * 4 + 2];
      elev[i] = r * 256 + g + b / 256 - 32768;
    }
    this.tiles.set(key, elev);
    return elev;
  }

  pixel(px, py) {
    const tx = Math.floor(px / 256), ty = Math.floor(py / 256);
    const tile = this.tiles.get(`${tx}/${ty}`);
    if (!tile) throw new Error(`Tile non precaricata ${tx}/${ty}`);
    return tile[(py - ty * 256) * 256 + (px - tx * 256)];
  }

  /** Quota con interpolazione bilineare (le tile devono essere precaricate). */
  sample(lon, lat) {
    const [x, y] = this.toPixel(lon, lat);
    const x0 = Math.floor(x - 0.5), y0 = Math.floor(y - 0.5);
    const fx = x - 0.5 - x0, fy = y - 0.5 - y0;
    const a = this.pixel(x0, y0), b = this.pixel(x0 + 1, y0);
    const c = this.pixel(x0, y0 + 1), d = this.pixel(x0 + 1, y0 + 1);
    return a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy;
  }
}

/**
 * Pendenza ed esposizione dal fit di un piano z = a + b·dx + c·dy sui punti di
 * campionamento (anelli simmetrici ⇒ i termini misti si annullano).
 */
export function slopeAspect(pattern, elevations) {
  let sxz = 0, sxx = 0, syz = 0, syy = 0, mean = 0;
  for (let k = 0; k < pattern.length; k++) mean += elevations[k];
  mean /= pattern.length;
  for (let k = 0; k < pattern.length; k++) {
    const { dx, dy } = pattern[k];
    const z = elevations[k] - mean;
    sxz += dx * z;
    sxx += dx * dx;
    syz += dy * z;
    syy += dy * dy;
  }
  const b = sxz / sxx, c = syz / syy;
  const slope = (Math.atan(Math.hypot(b, c)) * 180) / Math.PI;
  const aspect = slope < 2 ? -1 : (((Math.atan2(-b, -c) * 180) / Math.PI) + 360) % 360;
  return { elev: mean, slope, aspect };
}
