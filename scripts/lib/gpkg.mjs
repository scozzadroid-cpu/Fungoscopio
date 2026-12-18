// Lettura minima di GeoPackage (SQLite + WKB) con il modulo node:sqlite integrato.

import { DatabaseSync } from "node:sqlite";

/** Itera le righe di una tabella GeoPackage restituendo { props, polygons } (anelli [[x, y], ...]). */
export function* readPolygons(file, table, columns, geomColumn = "geom") {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const stmt = db.prepare(`SELECT ${columns.join(", ")}, ${geomColumn} AS __g FROM "${table}"`);
    for (const row of stmt.iterate()) {
      const blob = row.__g;
      if (!blob) continue;
      const polygons = parseGpkgGeometry(blob);
      if (!polygons.length) continue;
      const props = {};
      for (const c of columns) props[c] = row[c];
      yield { props, polygons };
    }
  } finally {
    db.close();
  }
}

const ENVELOPE_BYTES = [0, 32, 48, 48, 64];

/** GeoPackage binary → lista di poligoni, ognuno lista di anelli. */
export function parseGpkgGeometry(blob) {
  const buf = Buffer.isBuffer(blob) ? blob : Buffer.from(blob);
  if (buf[0] !== 0x47 || buf[1] !== 0x50) throw new Error("Geometria GeoPackage non valida");
  const flags = buf[3];
  if (flags & 0x10) return []; // geometria vuota
  const envelope = ENVELOPE_BYTES[(flags >> 1) & 0x07];
  const reader = { buf, off: 8 + envelope };
  const out = [];
  readWkb(reader, out);
  return out;
}

function readWkb(r, out) {
  const le = r.buf[r.off] === 1;
  r.off += 1;
  const raw = le ? r.buf.readUInt32LE(r.off) : r.buf.readUInt32BE(r.off);
  r.off += 4;
  let type = raw & 0xffff;
  let dims = 2;
  // ISO: Z +1000, M +2000, ZM +3000; EWKB: flag nei bit alti
  if (type >= 3000) { dims = 4; type -= 3000; }
  else if (type >= 2000) { dims = 3; type -= 2000; }
  else if (type >= 1000) { dims = 3; type -= 1000; }
  if (raw & 0x80000000) dims++;
  if (raw & 0x40000000) dims++;

  const u32 = () => {
    const v = le ? r.buf.readUInt32LE(r.off) : r.buf.readUInt32BE(r.off);
    r.off += 4;
    return v;
  };
  const points = () => {
    const n = u32();
    const pts = new Array(n);
    for (let i = 0; i < n; i++) {
      const x = le ? r.buf.readDoubleLE(r.off) : r.buf.readDoubleBE(r.off);
      const y = le ? r.buf.readDoubleLE(r.off + 8) : r.buf.readDoubleBE(r.off + 8);
      pts[i] = [x, y];
      r.off += 8 * dims;
    }
    return pts;
  };

  switch (type) {
    case 3: { // Polygon
      const nRings = u32();
      const rings = [];
      for (let i = 0; i < nRings; i++) rings.push(points());
      out.push(rings);
      return null;
    }
    case 2: // LineString
    case 8: // CircularString (approssimata dai suoi vertici)
      return points();
    case 9: { // CompoundCurve
      const n = u32();
      const pts = [];
      for (let i = 0; i < n; i++) pts.push(...readWkb(r, out));
      return pts;
    }
    case 10: { // CurvePolygon
      const n = u32();
      const rings = [];
      for (let i = 0; i < n; i++) rings.push(readWkb(r, out));
      out.push(rings);
      return null;
    }
    case 6: // MultiPolygon
    case 12: // MultiSurface
    case 7: { // GeometryCollection
      const n = u32();
      for (let i = 0; i < n; i++) readWkb(r, out);
      return null;
    }
    case 1: // Point
      r.off += 8 * dims;
      return null;
    default:
      throw new Error(`Tipo WKB non gestito: ${raw}`);
  }
}
