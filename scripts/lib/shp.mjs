// Lettura minima di uno shapefile di poligoni e della sua tabella DBF.

import fs from "node:fs";

/** Righe della tabella come oggetti { campo: testo }. */
export function readDbf(file) {
  const b = fs.readFileSync(file);
  const rows = b.readUInt32LE(4);
  const header = b.readUInt16LE(8);
  const size = b.readUInt16LE(10);
  const fields = [];
  for (let o = 32; b[o] !== 13; o += 32) fields.push([b.toString("latin1", o, o + 11).split("\0")[0], b[o + 16]]);
  return Array.from({ length: rows }, (_, i) => {
    let p = header + i * size + 1;
    const row = {};
    for (const [name, len] of fields) {
      row[name] = b.toString("utf8", p, p + len).trim();
      p += len;
    }
    return row;
  });
}

/** Un elenco di anelli [[x, y], …] per ogni record, nello stesso ordine della tabella. */
export function readShpPolygons(file) {
  const b = fs.readFileSync(file);
  const out = [];
  for (let q = 100; q < b.length; ) {
    const len = b.readInt32BE(q + 4) * 2;
    const rec = q + 8;
    const rings = [];
    // 5, 15 e 25 sono poligoni (semplici, con quota, con misura)
    if (b.readInt32LE(rec) % 10 === 5) {
      const parts = b.readInt32LE(rec + 36);
      const points = b.readInt32LE(rec + 40);
      const start = Array.from({ length: parts }, (_, k) => b.readInt32LE(rec + 44 + 4 * k));
      start.push(points);
      const xy = rec + 44 + 4 * parts;
      for (let k = 0; k < parts; k++) {
        const ring = [];
        for (let z = start[k]; z < start[k + 1]; z++) ring.push([b.readDoubleLE(xy + 16 * z), b.readDoubleLE(xy + 16 * z + 8)]);
        rings.push(ring);
      }
    }
    out.push(rings);
    q = rec + len;
  }
  return out;
}
