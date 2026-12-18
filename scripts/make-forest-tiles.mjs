// Tessere della Carta dei boschi: dalla Carta forestale 2025 rasterizzata a 40 m (la stessa del modello)
// a PNG in scala di grigi 512×512, zoom 5–11, dove ogni pixel vale l'indice della classe in FOREST_CLASSES + 1
// (0 = niente bosco). Il browser le colora (components/forestTiles.ts), così isolare una classe non richiede
// altre tessere. Lo zoom massimo campiona la carta pixel per pixel; ogni livello sotto riunisce 2×2 pixel del
// precedente nella classe prevalente, così a scala regionale le macchie di bosco restano compatte invece di
// sgranarsi. Scrive anche index.json con le tessere non vuote: le altre non vengono chieste.
//
//   node scripts/make-forest-tiles.mjs            (richiede .cache/piemonte da `node scripts/build-region.mjs piemonte`)
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { ROOT } from "./lib/util.mjs";
import { loadForest } from "./regions/piemonte.mjs";
import { FOREST_CLASSES } from "../lib/forest.ts";

const SIZE = 512;
const MIN_Z = 5;
const MAX_Z = 11;
const OUT = path.join(ROOT, "public", "tiles", "boschi");

const boundary = JSON.parse(fs.readFileSync(path.join(ROOT, "public", "data", "piemonte", "boundary.geojson"), "utf8"));
const geom = boundary.features?.[0]?.geometry ?? boundary.geometry;
let [w, s, e, n] = [Infinity, Infinity, -Infinity, -Infinity];
for (const poly of geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates)
  for (const [lon, lat] of poly[0]) [w, s, e, n] = [Math.min(w, lon), Math.min(s, lat), Math.max(e, lon), Math.max(n, lat)];

const lon2x = (lon, z) => ((lon + 180) / 360) * 2 ** z;
const lat2y = (lat, z) => ((1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2) * 2 ** z;
const x2lon = (x, z) => (x / 2 ** z) * 360 - 180;
const y2lat = (y, z) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 2 ** z))) * 180) / Math.PI;

const forest = await loadForest(null, (m) => console.log(m));
const code = new Map(FOREST_CLASSES.map((c, i) => [c, i + 1]));

fs.rmSync(OUT, { recursive: true, force: true });
const index = [];
let bytes = 0;
const t0 = Date.now();

async function write(z, x, y, px8) {
  const dir = path.join(OUT, String(z), String(x));
  fs.mkdirSync(dir, { recursive: true });
  const png = await sharp(px8, { raw: { width: SIZE, height: SIZE, channels: 1 } })
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer();
  fs.writeFileSync(path.join(dir, `${y}.png`), png);
  bytes += png.length;
  index.push(`${z}/${x}/${y}`);
}

// zoom massimo: la carta pixel per pixel
let level = new Map();
{
  const z = MAX_Z;
  const [x0, x1] = [Math.floor(lon2x(w, z)), Math.floor(lon2x(e, z))];
  const [y0, y1] = [Math.floor(lat2y(n, z)), Math.floor(lat2y(s, z))];
  const lons = new Float64Array(SIZE);
  const lats = new Float64Array(SIZE);
  for (let x = x0; x <= x1; x++) {
    for (let px = 0; px < SIZE; px++) lons[px] = x2lon(x + (px + 0.5) / SIZE, z);
    for (let y = y0; y <= y1; y++) {
      for (let py = 0; py < SIZE; py++) lats[py] = y2lat(y + (py + 0.5) / SIZE, z);
      const px8 = new Uint8Array(SIZE * SIZE);
      let any = false;
      for (let py = 0; py < SIZE; py++) {
        // fuori dal rettangolo della regione non c'è bosco cartografato
        if (lats[py] < s || lats[py] > n) continue;
        for (let px = 0; px < SIZE; px++) {
          if (lons[px] < w || lons[px] > e) continue;
          const c = forest.classify(lons[px], lats[py]);
          if (!c) continue;
          px8[py * SIZE + px] = code.get(c);
          any = true;
        }
      }
      if (any) level.set(`${x}/${y}`, px8);
    }
  }
}

/** Classe prevalente fra 4 pixel; bosco solo se almeno 2 lo sono, così la superficie resta proporzionata. */
function mode4(a, b, c, d) {
  const v = [a, b, c, d].filter(Boolean);
  if (v.length < 2) return 0;
  let best = v[0], bestN = 0;
  for (const x of v) {
    const k = v.filter((y) => y === x).length;
    if (k > bestN) [best, bestN] = [x, k];
  }
  return best;
}

for (let z = MAX_Z; z >= MIN_Z; z--) {
  for (const [key, px8] of level) {
    const [x, y] = key.split("/").map(Number);
    await write(z, x, y, px8);
  }
  console.log(`z${z}: ${level.size} tessere, in tutto ${(bytes / 1e6).toFixed(1)} MB, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (z === MIN_Z) break;
  // livello sotto: ogni tessera riunisce le 4 figlie
  const parents = new Map();
  for (const key of level.keys()) {
    const [x, y] = key.split("/").map(Number);
    parents.set(`${x >> 1}/${y >> 1}`, null);
  }
  const H = SIZE / 2;
  for (const key of parents.keys()) {
    const [px, py] = key.split("/").map(Number);
    const out = new Uint8Array(SIZE * SIZE);
    let any = false;
    for (let q = 0; q < 4; q++) {
      const child = level.get(`${2 * px + (q & 1)}/${2 * py + (q >> 1)}`);
      if (!child) continue;
      const ox = (q & 1) * H, oy = (q >> 1) * H;
      for (let j = 0; j < H; j++)
        for (let i = 0; i < H; i++) {
          const r = 2 * j * SIZE + 2 * i;
          const m = mode4(child[r], child[r + 1], child[r + SIZE], child[r + SIZE + 1]);
          if (m) {
            out[(oy + j) * SIZE + ox + i] = m;
            any = true;
          }
        }
    }
    if (any) parents.set(key, out);
    else parents.delete(key);
  }
  level = parents;
}
fs.writeFileSync(path.join(OUT, "index.json"), JSON.stringify(index));
console.log(`fatto: ${index.length} tessere, ${(bytes / 1e6).toFixed(1)} MB in ${OUT}`);
