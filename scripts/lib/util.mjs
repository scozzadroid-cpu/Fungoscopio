// Utilità condivise dalla pipeline dati: download con cache su disco, geometria.

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "../..");
export const CACHE = path.join(ROOT, ".cache");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Scarica `url` in `.cache/<file>` (se non c'è già) e restituisce un Buffer. */
export async function fetchCached(url, file, { retries = 4, timeoutMs = 120000, headers = {} } = {}) {
  const dest = path.join(CACHE, file);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return fs.readFileSync(dest);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), headers });
      if (!res.ok) throw new Error(`HTTP ${res.status} per ${url}`);
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(dest, buf);
      return buf;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) await sleep(1500 * 2 ** attempt);
    }
  }
  throw lastErr;
}

export async function fetchJsonCached(url, file, opts) {
  return JSON.parse((await fetchCached(url, file, opts)).toString("utf8"));
}

export function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data));
  const kb = (fs.statSync(file).size / 1024).toFixed(0);
  console.log(`  → ${path.relative(ROOT, file)} (${kb} KB)`);
}

/**
 * Estrae uno zip in `dir` con il primo programma che ci riesce. Su Windows 10+ e macOS `tar` è bsdtar e apre anche
 * gli zip; su Linux di solito è GNU tar, che non li apre, e serve `unzip` (o `bsdtar`).
 */
export function extractZip(zip, dir) {
  const tries = [
    ["tar", ["-xf", zip, "-C", dir]],
    ["bsdtar", ["-xf", zip, "-C", dir]],
    ["unzip", ["-o", "-q", zip, "-d", dir]],
  ];
  fs.mkdirSync(dir, { recursive: true });
  const errors = [];
  for (const [cmd, args] of tries) {
    const r = spawnSync(cmd, args, { encoding: "utf8" });
    // unzip esce con 1 se ha estratto tutto ma con un avviso
    if (r.status === 0 || (cmd === "unzip" && r.status === 1)) return;
    errors.push(`${cmd}: ${r.error?.code === "ENOENT" ? "non installato" : (r.stderr?.trim() || r.error?.message || `uscita ${r.status}`)}`);
  }
  // un file estratto a metà non deve sembrare buono al prossimo avvio
  fs.rmSync(dir, { recursive: true, force: true });
  throw new Error(`Non riesco ad aprire ${zip}: serve unzip o bsdtar. Se c'è già, cancella lo zip e riprova.\n  ${errors.join("\n  ")}`);
}

/** Esegue `fn` su `items` con al massimo `limit` promesse in parallelo. */
export async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i], i);
      }
    }),
  );
  return out;
}

// --- geometria ---------------------------------------------------------------

/** Ray casting su un anello [[lon, lat], ...]. */
function inRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Punto in Polygon/MultiPolygon GeoJSON (con buchi). */
export function pointInGeometry(lon, lat, geom) {
  const polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
  for (const rings of polys) {
    if (!inRing(lon, lat, rings[0])) continue;
    let inHole = false;
    for (let h = 1; h < rings.length; h++) if (inRing(lon, lat, rings[h])) inHole = true;
    if (!inHole) return true;
  }
  return false;
}

export function geometryBbox(geom) {
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
  const polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
  for (const rings of polys)
    for (const ring of rings)
      for (const [x, y] of ring) {
        if (x < w) w = x;
        if (x > e) e = x;
        if (y < s) s = y;
        if (y > n) n = y;
      }
  return [w, s, e, n];
}

/** Douglas-Peucker su un anello, tolleranza in gradi. */
function simplifyRing(ring, tol) {
  if (ring.length < 5) return ring;
  const keep = new Uint8Array(ring.length);
  keep[0] = keep[ring.length - 1] = 1;
  const stack = [[0, ring.length - 1]];
  const tol2 = tol * tol;
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = ring[a];
    const [bx, by] = ring[b];
    const dx = bx - ax, dy = by - ay;
    const len2 = dx * dx + dy * dy || 1e-18;
    let maxD = -1, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = ring[i];
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
      const ex = ax + t * dx - px, ey = ay + t * dy - py;
      const d = ex * ex + ey * ey;
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > tol2) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  return ring.filter((_, i) => keep[i]).map(([x, y]) => [+x.toFixed(5), +y.toFixed(5)]);
}

export function simplifyGeometry(geom, tol) {
  if (geom.type === "Polygon") return { type: "Polygon", coordinates: geom.coordinates.map((r) => simplifyRing(r, tol)) };
  return { type: "MultiPolygon", coordinates: geom.coordinates.map((p) => p.map((r) => simplifyRing(r, tol))) };
}

/** Sposta un punto di `dist` metri lungo `bearing` (gradi da nord). */
export function offsetPoint(lon, lat, bearing, dist) {
  const b = (bearing * Math.PI) / 180;
  const dLat = (dist * Math.cos(b)) / 111320;
  const dLon = (dist * Math.sin(b)) / (111320 * Math.cos((lat * Math.PI) / 180));
  return [lon + dLon, lat + dLat];
}

/**
 * Punti di campionamento di una cella: centro + anello di 6 a r1 + anello di 12 a r2.
 * Ogni anello è simmetrico, così il fit del piano per pendenza/esposizione è semplice.
 */
export function samplePattern(r1 = 180, r2 = 380) {
  const pts = [[0, 0]];
  for (let k = 0; k < 6; k++) pts.push([k * 60, r1]);
  for (let k = 0; k < 12; k++) pts.push([k * 30 + 15, r2]);
  return pts.map(([bearing, dist]) => ({
    bearing,
    dist,
    dx: dist * Math.sin((bearing * Math.PI) / 180),
    dy: dist * Math.cos((bearing * Math.PI) / 180),
  }));
}
