// Rasterizzazione di poligoni su una griglia regolare (Uint8, 0 = vuoto) e
// proiezione UTM (WGS84) per campionarla da coordinate geografiche.

export class ClassGrid {
  /** extent [xmin, ymin, xmax, ymax] nel CRS dei poligoni, `res` in unità del CRS. */
  constructor(extent, res) {
    const [xmin, ymin, xmax, ymax] = extent;
    this.x0 = xmin;
    this.y0 = ymax;
    this.res = res;
    this.cols = Math.ceil((xmax - xmin) / res);
    this.rows = Math.ceil((ymax - ymin) / res);
    this.data = new Uint8Array(this.cols * this.rows);
  }

  /** Riempie un poligono (anelli con regola pari-dispari) con il valore `value`. */
  fillPolygon(rings, value) {
    let minY = Infinity, maxY = -Infinity;
    for (const ring of rings)
      for (const [, y] of ring) {
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    const r0 = Math.max(0, Math.floor((this.y0 - maxY) / this.res - 0.5));
    const r1 = Math.min(this.rows - 1, Math.ceil((this.y0 - minY) / this.res - 0.5));
    if (r1 < r0) return;
    const xs = Array.from({ length: r1 - r0 + 1 }, () => []);
    for (const ring of rings) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xa, ya] = ring[j];
        const [xb, yb] = ring[i];
        if (ya === yb) continue;
        const lo = Math.min(ya, yb), hi = Math.max(ya, yb);
        const ra = Math.max(r0, Math.floor((this.y0 - hi) / this.res - 0.5));
        const rb = Math.min(r1, Math.ceil((this.y0 - lo) / this.res - 0.5));
        for (let r = ra; r <= rb; r++) {
          const yc = this.y0 - (r + 0.5) * this.res;
          if (yc < lo || yc >= hi) continue;
          xs[r - r0].push(xa + ((yc - ya) * (xb - xa)) / (yb - ya));
        }
      }
    }
    for (let k = 0; k < xs.length; k++) {
      const row = xs[k];
      if (row.length < 2) continue;
      row.sort((a, b) => a - b);
      const base = (r0 + k) * this.cols;
      for (let q = 0; q + 1 < row.length; q += 2) {
        const c0 = Math.max(0, Math.ceil((row[q] - this.x0) / this.res - 0.5));
        const c1 = Math.min(this.cols - 1, Math.floor((row[q + 1] - this.x0) / this.res - 0.5));
        for (let c = c0; c <= c1; c++) this.data[base + c] = value;
      }
    }
  }

  get(x, y) {
    const c = Math.floor((x - this.x0) / this.res);
    const r = Math.floor((this.y0 - y) / this.res);
    if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return 0;
    return this.data[r * this.cols + c];
  }
}

// --- UTM (Snyder, Map Projections — A Working Manual, 1987) -------------------

const A = 6378137;
const F = 1 / 298.257223563;
const E2 = F * (2 - F);
const EP2 = E2 / (1 - E2);
const K0 = 0.9996;

/** lon/lat WGS84 → [E, N] UTM nella zona indicata (emisfero nord). */
export function toUTM(lon, lat, zone) {
  const phi = (lat * Math.PI) / 180;
  const lam = (lon * Math.PI) / 180;
  const lam0 = (((zone - 1) * 6 - 180 + 3) * Math.PI) / 180;
  const sin = Math.sin(phi), cos = Math.cos(phi), tan = Math.tan(phi);
  const N = A / Math.sqrt(1 - E2 * sin * sin);
  const T = tan * tan;
  const C = EP2 * cos * cos;
  const Aa = cos * (lam - lam0);
  const M =
    A *
    ((1 - E2 / 4 - (3 * E2 * E2) / 64 - (5 * E2 ** 3) / 256) * phi -
      ((3 * E2) / 8 + (3 * E2 * E2) / 32 + (45 * E2 ** 3) / 1024) * Math.sin(2 * phi) +
      ((15 * E2 * E2) / 256 + (45 * E2 ** 3) / 1024) * Math.sin(4 * phi) -
      ((35 * E2 ** 3) / 3072) * Math.sin(6 * phi));
  const x =
    K0 * N * (Aa + ((1 - T + C) * Aa ** 3) / 6 + ((5 - 18 * T + T * T + 72 * C - 58 * EP2) * Aa ** 5) / 120) + 500000;
  const y =
    K0 *
    (M +
      N *
        tan *
        ((Aa * Aa) / 2 +
          ((5 - T + 9 * C + 4 * C * C) * Aa ** 4) / 24 +
          ((61 - 58 * T + T * T + 600 * C - 330 * EP2) * Aa ** 6) / 720));
  return [x, y];
}
