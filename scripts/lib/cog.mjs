// Lettura di una finestra da un Cloud-Optimized GeoTIFF in EPSG:4326 via HTTP range.

import fs from "node:fs";
import path from "node:path";
import { fromUrl } from "geotiff";
import { CACHE } from "./util.mjs";

export class GeoWindow {
  constructor({ data, width, height, lon0, lat0, res, nodata, scale }) {
    Object.assign(this, { data, width, height, lon0, lat0, res, nodata, scale });
  }

  /** Legge (o recupera dalla cache) la finestra bbox [w, s, e, n] di un COG geografico. */
  static async load(url, bbox, cacheName, { scale = 1 } = {}) {
    const meta = path.join(CACHE, `${cacheName}.json`);
    const bin = path.join(CACHE, `${cacheName}.bin`);
    if (fs.existsSync(meta) && fs.existsSync(bin)) {
      const m = JSON.parse(fs.readFileSync(meta, "utf8"));
      return new GeoWindow({ ...m, data: new Uint8Array(fs.readFileSync(bin)) });
    }
    const tiff = await fromUrl(url);
    const image = await tiff.getImage();
    const [ox, oy] = image.getOrigin();
    const [rx, ry] = image.getResolution();
    const [w, s, e, n] = bbox;
    const x0 = Math.floor((w - ox) / rx);
    const x1 = Math.ceil((e - ox) / rx);
    const y0 = Math.floor((n - oy) / ry);
    const y1 = Math.ceil((s - oy) / ry);
    const [band] = await image.readRasters({ window: [x0, y0, x1, y1] });
    const m = {
      width: x1 - x0,
      height: y1 - y0,
      lon0: ox + x0 * rx,
      lat0: oy + y0 * ry,
      res: rx,
      nodata: image.getGDALNoData(),
      scale,
    };
    fs.mkdirSync(path.dirname(bin), { recursive: true });
    fs.writeFileSync(bin, Buffer.from(band.buffer, band.byteOffset, band.byteLength));
    fs.writeFileSync(meta, JSON.stringify(m));
    return new GeoWindow({ ...m, data: band });
  }

  /** Valore nel pixel che contiene il punto; se è nodata cerca il più vicino entro `radius` pixel. */
  sample(lon, lat, radius = 4) {
    const c = Math.floor((lon - this.lon0) / this.res);
    const r = Math.floor((this.lat0 - lat) / this.res);
    for (let d = 0; d <= radius; d++) {
      let sum = 0, n = 0;
      for (let dr = -d; dr <= d; dr++)
        for (let dc = -d; dc <= d; dc++) {
          if (Math.max(Math.abs(dr), Math.abs(dc)) !== d) continue;
          const rr = r + dr, cc = c + dc;
          if (rr < 0 || cc < 0 || rr >= this.height || cc >= this.width) continue;
          const v = this.data[rr * this.width + cc];
          if (v === this.nodata) continue;
          sum += v;
          n++;
        }
      if (n) return (sum / n) * this.scale;
    }
    return null;
  }
}
