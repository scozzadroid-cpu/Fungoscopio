// Costruisce il dataset statico di una regione:
//   public/data/<regione>/boundary.geojson   confine semplificato
//   public/data/<regione>/cells.json         celle H3 di bosco o prato-pascolo con quota, pendenza, esposizione, pH, copertura
//   data/<regione>/weather-nodes.json        nodi della griglia meteo usati dalla route /api/weather
//
//   node scripts/build-region.mjs piemonte
//
// Le fonti specifiche (carta forestale, pH) stanno in scripts/regions/<regione>.mjs; prati e pascoli
// vengono da ESA WorldCover, che copre tutta Europa.

import path from "node:path";
import { polygonToCells, cellToLatLng } from "h3-js";
import { TerrariumSampler, slopeAspect } from "./lib/dem.mjs";
import {
  ROOT,
  fetchJsonCached,
  geometryBbox,
  offsetPoint,
  samplePattern,
  simplifyGeometry,
  writeJson,
} from "./lib/util.mjs";
import { WC, WORLDCOVER_SOURCE, loadWorldCover } from "./lib/worldcover.mjs";

const regionId = process.argv[2] ?? "piemonte";
const region = await import(`./regions/${regionId}.mjs`);
const RES = 8;
/** Copertura minima di bosco o prato-pascolo perché la cella entri nel dataset. */
const MIN_COVER = 0.25;

const t0 = Date.now();
const log = (msg) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0).padStart(4)}s] ${msg}`);

// --- confine -------------------------------------------------------------------
log("Confine regionale (openpolis/geojson-italy)");
const regions = await fetchJsonCached(
  "https://raw.githubusercontent.com/openpolis/geojson-italy/master/geojson/limits_IT_regions.geojson",
  "openpolis/limits_IT_regions.geojson",
);
const feature = regions.features.find((f) => f.properties.reg_name === region.boundaryName);
if (!feature) throw new Error(`Regione ${region.boundaryName} non trovata`);
const geom = feature.geometry;
const bbox = geometryBbox(geom);
const outDir = path.join(ROOT, "public", "data", regionId);
writeJson(path.join(outDir, "boundary.geojson"), {
  type: "FeatureCollection",
  features: [{ type: "Feature", properties: { name: region.name }, geometry: simplifyGeometry(geom, 0.0015) }],
});

// --- celle H3 ------------------------------------------------------------------
const polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
const all = [...new Set(polys.flatMap((p) => polygonToCells(p, RES, true)))];
log(`${all.length} celle H3 r${RES} nel confine`);

// --- sorgenti --------------------------------------------------------------------
log("Carico la carta forestale");
const forest = await region.loadForest(bbox, log);
log("Carico prati e pascoli (ESA WorldCover)");
const landcover = await loadWorldCover([bbox[0] - 0.02, bbox[1] - 0.02, bbox[2] + 0.02, bbox[3] + 0.02], log);
log("Carico il pH del suolo");
const soil = await region.loadPh(bbox, log, { forest });
log("Precarico il DEM (Terrarium z11)");
const dem = new TerrariumSampler(11);
const nTiles = await dem.preload([bbox[0] - 0.05, bbox[1] - 0.05, bbox[2] + 0.05, bbox[3] + 0.05], (d, n) => log(`  DEM ${d}/${n}`));
log(`  ${nTiles} tile DEM pronte`);

// --- campionamento -----------------------------------------------------------------
const pattern = samplePattern();
const vocab = [];
const vocabIdx = new Map();
const classId = (c) => {
  if (!vocabIdx.has(c)) {
    vocabIdx.set(c, vocab.length);
    vocab.push(c);
  }
  return vocabIdx.get(c);
};

const out = { h3: [], elev: [], slope: [], aspect: [], ph: [], f1: [], f2: [], s1: [], cover: [], grass: [], mix: [] };
let phMissing = 0;
const elevs = new Array(pattern.length);
for (let n = 0; n < all.length; n++) {
  const h = all[n];
  const [lat, lon] = cellToLatLng(h);
  const counts = new Map();
  let forested = 0;
  let grassy = 0;
  for (let k = 0; k < pattern.length; k++) {
    const { bearing, dist } = pattern[k];
    const [x, y] = dist ? offsetPoint(lon, lat, bearing, dist) : [lon, lat];
    elevs[k] = dem.sample(x, y);
    const c = forest.classify(x, y);
    if (c) {
      forested++;
      counts.set(c, (counts.get(c) ?? 0) + 1);
    } else if (landcover.classAt(x, y) === WC.GRASSLAND) {
      // il bosco della carta regionale ha la precedenza; fuori dal bosco conta il prato
      grassy++;
    }
  }
  const cover = forested / pattern.length;
  const grass = grassy / pattern.length;
  if (cover < MIN_COVER && grass < MIN_COVER) continue;

  // le celle senza bosco prendono la classe "prateria", così f1 resta sempre valorizzato
  const ranked = forested ? [...counts.entries()].sort((a, b) => b[1] - a[1]) : [["prateria", 1]];
  const [c1, n1] = ranked[0];
  const c2 = ranked[1]?.[0];
  const { elev, slope, aspect } = slopeAspect(pattern, elevs);
  let ph = soil.sample(lon, lat);
  if (ph == null) {
    phMissing++;
    ph = soil.fallback ?? 5.5;
  }

  out.h3.push(h);
  out.elev.push(Math.round(elev));
  out.slope.push(Math.round(slope));
  out.aspect.push(aspect < 0 ? -1 : Math.round(aspect));
  out.ph.push(Math.round(ph * 10));
  out.f1.push(classId(c1));
  out.f2.push(c2 ? classId(c2) : -1);
  out.s1.push(forested ? Math.round((n1 / forested) * 100) : 100);
  out.cover.push(Math.round(cover * 100));
  out.grass.push(Math.round(grass * 100));
  // tutta la composizione: il modello fa la media dei simbionti su ogni classe presente, non solo sulle prime due
  out.mix.push(forested ? ranked.flatMap(([c, k]) => [classId(c), k]) : []);
  if (n % 5000 === 0) log(`  ${n}/${all.length} celle esaminate, ${out.h3.length} tenute`);
}
log(`${out.h3.length} celle di bosco o prato (copertura ≥ ${MIN_COVER * 100}%), pH mancante in ${phMissing}`);

writeJson(path.join(outDir, "cells.json"), {
  region: regionId,
  res: RES,
  generatedAt: new Date().toISOString(),
  sources: [...region.sources, WORLDCOVER_SOURCE],
  forestClasses: vocab,
  ...out,
});

// --- nodi meteo --------------------------------------------------------------------
const { lat0, lon0, step, nlat, nlon } = region.weatherGrid;
const nodes = new Set();
for (const h of out.h3) {
  const [lat, lon] = cellToLatLng(h);
  const i0 = Math.floor((lat - lat0) / step);
  const j0 = Math.floor((lon - lon0) / step);
  for (const [i, j] of [[i0, j0], [i0, j0 + 1], [i0 + 1, j0], [i0 + 1, j0 + 1]]) {
    if (i < 0 || j < 0 || i >= nlat || j >= nlon) throw new Error(`Griglia meteo troppo piccola per ${h}`);
    nodes.add(i * nlon + j);
  }
}
writeJson(path.join(ROOT, "data", regionId, "weather-nodes.json"), { grid: region.weatherGrid, nodes: [...nodes].sort((a, b) => a - b) });
log(`${nodes.size} nodi meteo`);

// statistiche di controllo
const byClass = new Map();
out.f1.forEach((k) => byClass.set(vocab[k], (byClass.get(vocab[k]) ?? 0) + 1));
console.table([...byClass.entries()].sort((a, b) => b[1] - a[1]).map(([c, n]) => ({ classe: c, celle: n })));
const phs = out.ph.map((v) => v / 10).sort((a, b) => a - b);
console.log(`pH: min ${phs[0]}, mediana ${phs[phs.length >> 1]}, max ${phs[phs.length - 1]}`);
