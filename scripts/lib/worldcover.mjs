// Copertura del suolo da ESA WorldCover 2021 v200 (10 m, CC BY 4.0), letta da una
// panoramica dei COG (~70 m) via HTTP range: basta per stimare quanta parte di una
// cella H3 è prato o pascolo, l'habitat dei funghi che non vivono nel bosco.

import fs from "node:fs";
import path from "node:path";
import { fromUrl } from "geotiff";
import { CACHE } from "./util.mjs";

export const WORLDCOVER_SOURCE = {
  label: "Prati e pascoli: ESA WorldCover 2021 v200 — © ESA WorldCover project / Copernicus (CC BY 4.0)",
  url: "https://esa-worldcover.org/en",
};

/** Classi WorldCover usate dal modello. */
export const WC = { TREES: 10, SHRUBS: 20, GRASSLAND: 30, CROPLAND: 40 };

const tileUrl = (tile) =>
  `https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_${tile}_Map.tif`;
/** Passo di lettura in gradi (~74 m in latitudine, ~52 m in longitudine alle nostre latitudini). */
const RES = 1 / 1500;

const tileName = (lat, lon) =>
  `${lat >= 0 ? "N" : "S"}${String(Math.abs(lat)).padStart(2, "0")}${lon >= 0 ? "E" : "W"}${String(Math.abs(lon)).padStart(3, "0")}`;

/** Carica le finestre dei tile 3°×3° che coprono bbox [w, s, e, n]; restituisce classAt(lon, lat). */
export async function loadWorldCover([w, s, e, n], log) {
  const windows = [];
  for (let lat = Math.floor(s / 3) * 3; lat < n; lat += 3)
    for (let lon = Math.floor(w / 3) * 3; lon < e; lon += 3) {
      const bb = [Math.max(w, lon), Math.max(s, lat), Math.min(e, lon + 3), Math.min(n, lat + 3)];
      const width = Math.round((bb[2] - bb[0]) / RES);
      const height = Math.round((bb[3] - bb[1]) / RES);
      const name = tileName(lat, lon);
      const file = path.join(CACHE, "worldcover", `${name}_${bb.map((v) => v.toFixed(3)).join("_")}.bin`);
      let data;
      if (fs.existsSync(file)) {
        data = new Uint8Array(fs.readFileSync(file));
      } else {
        log(`  WorldCover ${name} (${width}×${height})`);
        const tiff = await fromUrl(tileUrl(name));
        const [band] = await tiff.readRasters({ bbox: bb, width, height, resampleMethod: "nearest" });
        data = new Uint8Array(band.buffer, band.byteOffset, band.byteLength);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, data);
      }
      windows.push({ bb, width, height, data });
    }
  return {
    classAt(x, y) {
      for (const { bb, width, height, data } of windows) {
        if (x < bb[0] || x >= bb[2] || y < bb[1] || y >= bb[3]) continue;
        const c = Math.min(width - 1, Math.floor(((x - bb[0]) / (bb[2] - bb[0])) * width));
        const r = Math.min(height - 1, Math.floor(((bb[3] - y) / (bb[3] - bb[1])) * height));
        return data[r * width + c];
      }
      return 0;
    },
  };
}
