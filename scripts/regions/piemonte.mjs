// Fonti del Piemonte:
//   boschi: Carta forestale regionale ed. 2025 (Regione Piemonte / IPLA, CC BY 4.0), GeoPackage 1:10.000
//   suolo:  classi di pH del topsoil della Carta dei suoli 1:50.000 (Regione Piemonte / IPLA) dove esiste
//           (pianura, colline, prealpi); altrove la Carta dei suoli 1:250.000, con il pH letto dalle schede
//           dei tipi di suolo; nei pochi buchi rimasti pH 0–10 cm di OpenLandMap 250 m (Hengl et al.,
//           CC BY-SA 4.0) ricalibrato sui boschi coperti da entrambe le fonti. I modelli globali,
//           addestrati soprattutto su suoli agrari, sovrastimano il pH dei suoli forestali.

import fs from "node:fs";
import path from "node:path";
import { CACHE, extractZip, fetchCached } from "../lib/util.mjs";
import { readPolygons } from "../lib/gpkg.mjs";
import { readDbf, readShpPolygons } from "../lib/shp.mjs";
import { ClassGrid, toUTM } from "../lib/raster.mjs";
import { GeoWindow } from "../lib/cog.mjs";

export const name = "Piemonte";
export const boundaryName = "Piemonte";
export const weatherGrid = { lat0: 43.95, lon0: 6.5, step: 0.125, nlat: 22, nlon: 24 };

export const sources = [
  {
    label: "Carta forestale del Piemonte ed. 2025 — Regione Piemonte, IPLA (CC BY 4.0)",
    url: "https://www.geoportale.piemonte.it/geonetwork/srv/ita/catalog.search#/metadata/r_piemon:130b499f-3e2d-4388-8cf0-66892cd7ee25",
  },
  {
    label: "Carta dei suoli 1:50.000, reazione del topsoil — Regione Piemonte, IPLA",
    url: "https://www.geoportale.piemonte.it/geonetwork/srv/ita/catalog.search#/search?any=carta%20dei%20suoli",
  },
  {
    label: "Carta dei suoli 1:250.000 e schede dei sottogruppi — Regione Piemonte, IPLA",
    url: "https://suolo.ipla.org/s_sottogruppi.php",
  },
  {
    label: "pH del suolo 0–10 cm, OpenLandMap 250 m — Hengl et al. (CC BY-SA 4.0), ricalibrato",
    url: "https://doi.org/10.5281/zenodo.2525664",
  },
  {
    label: "Confini regionali — openpolis/geojson-italy (CC BY 4.0)",
    url: "https://github.com/openpolis/geojson-italy",
  },
];

const FOREST_URL = "https://www.datigeo-piem-download.it/direct/Geoportale/RegionePiemonte/SIFOR/CF_2025.gpkg";
const FOREST_RES = 40; // m

// Categorie forestali (campo ca_1) → classi canoniche di lib/forest.ts.
// Attenzione: QV = querceti di rovere, QR = querceti di roverella.
const CATEGORIES = {
  AB: "abetina",
  AF: "latifoglie_mesofile",
  AN: "alneto",
  AS: "arbusteto",
  OV: "arbusteto",
  BS: "boscaglia",
  CA: "castagneto",
  CE: "cerreta",
  FA: "faggeta",
  SP: "ripariale",
  LC: "lariceto",
  OS: "orno_ostrieto",
  PE: "pecceta",
  PM: "pineta_marittima",
  PS: "pineta_silvestre",
  PN: "pineta_montana",
  QV: "querceto_rovere",
  QR: "querceto_roverella",
  QC: "querco_carpineto",
  RB: "robinieto",
  RI: "rimboschimento",
};

// Tipi forestali (campo tf_1: categoria, tipo, sottotipo e variante; es. QC10D = querco-carpineto della bassa
// pianura, variante a carpino bianco), con i codici del manuale IPLA "I tipi forestali del Piemonte" (2008).
// Le categorie che mettono insieme boschi diversi si dividono per tipo; le varianti "a X", dove X supera il 75%,
// contano come bosco di X. Le varianti "con X" (X fra il 25 e il 50%) restano nel loro tipo.
const TYPES = [
  [/^BS[12]/, "betuleto"], // betuleto planiziale di brughiera, betuleto montano
  [/^BS80B/, "betuleto"], // boscaglia rupestre pioniera, var. a betulla
  [/^BS4/, "noccioleto"], // corileto d'invasione
  [/^BS80C/, "noccioleto"], // boscaglia rupestre pioniera, var. a nocciolo
  [/^BS5/, "pioppeto_tremolo"], // pioppeto d'invasione a pioppo tremolo
  [/^BS7/, "ripariale"], // saliceto paludoso a Salix cinerea
  [/^QC(10D|20G|40C)/, "carpineto"], // querco-carpineti, var. a carpino bianco
  [/^AF6/, "tiglieto"], // tiglieto di tiglio a grandi foglie
  [/^AF(50A|40D)/, "tiglieto"], // acero-tiglio-frassineti, var. a tiglio cordato
  [/^LC7/, "cembreta"], // cembreta xero-acidofila
  [/^LC52C/, "cembreta"], // larici-cembreto superiore, var. a pino cembro
];

export function canonicalClass(ca, tf) {
  for (const [re, c] of TYPES) if (re.test(tf ?? "")) return c;
  return CATEGORIES[ca] ?? null;
}

export async function loadForest(_bbox, log) {
  const gpkg = path.join(CACHE, "piemonte", "CF_2025.gpkg");
  if (!fs.existsSync(gpkg)) {
    log("  scarico la Carta forestale 2025 (~194 MB)…");
    await fetchCached(FOREST_URL, "piemonte/CF_2025.gpkg", { timeoutMs: 30 * 60 * 1000 });
  }
  // il nome cambia con la classificazione: una cache fatta con la classificazione vecchia non va riletta
  const rasterFile = path.join(CACHE, "piemonte", `cf2025_tipi_${FOREST_RES}m.bin`);
  const metaFile = rasterFile.replace(/\.bin$/, ".json");
  // estensione in UTM 32N, con margine
  const extent = [300000, 4870000, 530000, 5150000];
  const grid = new ClassGrid(extent, FOREST_RES);
  let classes;
  if (fs.existsSync(rasterFile) && fs.existsSync(metaFile)) {
    grid.data.set(fs.readFileSync(rasterFile));
    classes = JSON.parse(fs.readFileSync(metaFile, "utf8")).classes;
    log(`  raster forestale dalla cache (${grid.cols}×${grid.rows})`);
  } else {
    classes = [];
    const ids = new Map();
    let n = 0;
    for (const { props, polygons } of readPolygons(gpkg, "CF_2025", ["ca_1", "tf_1"])) {
      const c = canonicalClass(props.ca_1, props.tf_1);
      if (!c) continue;
      if (!ids.has(c)) {
        classes.push(c);
        ids.set(c, classes.length);
      }
      for (const rings of polygons) grid.fillPolygon(rings, ids.get(c));
      if (++n % 10000 === 0) log(`  rasterizzati ${n} poligoni`);
    }
    fs.writeFileSync(rasterFile, grid.data);
    fs.writeFileSync(metaFile, JSON.stringify({ classes }));
    log(`  ${n} poligoni rasterizzati a ${FOREST_RES} m`);
  }
  return {
    classify(lon, lat) {
      const [x, y] = toUTM(lon, lat, 32);
      const v = grid.get(x, y);
      return v ? classes[v - 1] : null;
    },
  };
}

const PH_URL = (depth) =>
  `https://s3.openlandmap.org/arco/ph.h2o_usda.4c1a2a_m_250m_${depth}_19500101_20171231_go_epsg.4326_v0.2.tif`;

const SOIL50_URL = "https://www.datigeo-piem-download.it/direct/Geoportale/RegionePiemonte/AGRICOLTURA/CarteSuoli/Carta_Suoli_50.zip";
/** Valore centrale delle classi di reazione A–G della Carta dei suoli. */
const REACTION_PH = { A: 4.2, B: 4.95, C: 6.0, D: 6.95, E: 7.6, F: 8.2, G: 8.7 };
const REACTION_CODES = Object.keys(REACTION_PH);

async function loadRegionalReaction(log) {
  const dir = path.join(CACHE, "piemonte", "suoli50");
  const gpkg = path.join(dir, "Carta_Suoli_50.gpkg");
  if (!fs.existsSync(gpkg)) {
    log("  scarico la Carta dei suoli 1:50.000 (~216 MB)…");
    const zip = path.join(CACHE, "piemonte", "Carta_Suoli_50.zip");
    await fetchCached(SOIL50_URL, "piemonte/Carta_Suoli_50.zip", { timeoutMs: 30 * 60 * 1000 });
    extractZip(zip, dir);
  }
  const grid = new ClassGrid([300000, 4870000, 530000, 5150000], 100);
  const cache = path.join(CACHE, "piemonte", "reazione_topsoil_100m.bin");
  if (fs.existsSync(cache)) {
    grid.data.set(fs.readFileSync(cache));
  } else {
    let n = 0;
    for (const { props, polygons } of readPolygons(gpkg, "reazione_topsoil", ["fk_reazione_t"])) {
      const v = REACTION_CODES.indexOf(props.fk_reazione_t) + 1;
      if (!v) continue;
      for (const rings of polygons) grid.fillPolygon(rings, v);
      n++;
    }
    fs.writeFileSync(cache, grid.data);
    log(`  ${n} poligoni di reazione del topsoil rasterizzati a 100 m`);
  }
  return (lon, lat) => {
    const [x, y] = toUTM(lon, lat, 32);
    const v = grid.get(x, y);
    return v ? REACTION_PH[REACTION_CODES[v - 1]] : null;
  };
}

const SOIL250_URL = "https://www.datigeo-piem-download.it/direct/Geoportale/RegionePiemonte/AGRICOLTURA/CarteSuoli/Carta_Suoli_250.zip";
/** Quota minima dell'unità (%) con un pH noto: rocce e tipi senza scheda restano fuori dalla media. */
const MIN_KNOWN = 30;

/** Ogni unità della carta 1:250.000 è un'associazione di più suoli: il pH è la media pesata sulle loro percentuali. */
async function loadSoil250(log) {
  const dir = path.join(CACHE, "piemonte", "suoli250");
  const base = path.join(dir, "cartasuoli250");
  if (!fs.existsSync(`${base}.shp`)) {
    log("  scarico la Carta dei suoli 1:250.000 (~21 MB)…");
    await fetchCached(SOIL250_URL, "piemonte/Carta_Suoli_250.zip", { timeoutMs: 10 * 60 * 1000 });
    extractZip(path.join(CACHE, "piemonte", "Carta_Suoli_250.zip"), dir);
  }
  const { ph: known } = JSON.parse(fs.readFileSync(new URL("./piemonte-suoli250-ph.json", import.meta.url), "utf8"));
  const units = readDbf(`${base}.dbf`).map((r) => {
    let sum = 0;
    let w = 0;
    for (let k = 1; k <= 6; k++) {
      const v = known[r[`sgr${k}`]];
      const share = Number(r[`perc${k}`]);
      if (v && share) {
        sum += v * share;
        w += share;
      }
    }
    return w >= MIN_KNOWN ? sum / w : null;
  });
  // la griglia è a 8 bit: pH × 20
  const grid = new ClassGrid([300000, 4870000, 530000, 5150000], 100);
  readShpPolygons(`${base}.shp`).forEach((rings, i) => {
    if (rings.length && units[i] != null) grid.fillPolygon(rings, Math.round(units[i] * 20));
  });
  log(`  Carta dei suoli 1:250.000: ${units.filter((v) => v != null).length} poligoni con il pH su ${units.length}`);
  return (lon, lat) => {
    const v = grid.get(...toUTM(lon, lat, 32));
    return v ? v / 20 : null;
  };
}

export async function loadPh(bbox, log, { forest } = {}) {
  const win = [bbox[0] - 0.05, bbox[1] - 0.05, bbox[2] + 0.05, bbox[3] + 0.05];
  const layers = [];
  for (const depth of ["b0cm", "b10cm"]) {
    log(`  pH OpenLandMap ${depth}`);
    layers.push(await GeoWindow.load(PH_URL(depth), win, `piemonte/ph_${depth}`, { scale: 0.1 }));
  }
  const olm = (lon, lat) => {
    const v = layers.map((l) => l.sample(lon, lat)).filter((x) => x != null);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  };
  const regional = await loadRegionalReaction(log);
  const soil250 = await loadSoil250(log);

  // calibrazione lineare regionale ~ OpenLandMap sui punti boscati coperti da entrambe le fonti
  let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let lat = bbox[1]; lat <= bbox[3]; lat += 0.01)
    for (let lon = bbox[0]; lon <= bbox[2]; lon += 0.01) {
      if (forest && !forest.classify(lon, lat)) continue;
      const r = regional(lon, lat);
      const o = r == null ? null : olm(lon, lat);
      if (o == null) continue;
      n++;
      sx += o;
      sy += r;
      sxx += o * o;
      sxy += o * r;
    }
  const b = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  const a = (sy - b * sx) / n;
  log(`  calibrazione su ${n} punti boscati: pH = ${a.toFixed(2)} + ${b.toFixed(2)} × OpenLandMap`);

  return {
    fallback: 5.5,
    calibration: { a, b, n },
    sample(lon, lat) {
      const r = regional(lon, lat);
      if (r != null) return r;
      const s = soil250(lon, lat);
      if (s != null) return s;
      const o = olm(lon, lat);
      return o == null ? null : Math.min(8.5, Math.max(3.8, a + b * o));
    },
  };
}
