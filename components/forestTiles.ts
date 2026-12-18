import maplibregl from "maplibre-gl";
import { FOREST_CLASSES, FOREST_GROUPS, FOREST_INFO, type ForestClass } from "@/lib/forest";

// Carta dei boschi: le tessere (scripts/make-forest-tiles.mjs) contengono in ogni pixel l'indice della classe
// forestale + 1. Il protocollo "boschi://" le scarica, le colora con FOREST_INFO e, se si isola una classe o un
// gruppo dalla legenda, attenua le altre: niente tessere in più per ogni combinazione. Le tessere decodificate
// restano in memoria e dicono anche che bosco c'è sotto il mouse.

const BASE = "/tiles/boschi";
const SIZE = 512;
export const FOREST_TILES_MINZOOM = 5;
export const FOREST_TILES_MAXZOOM = 11;
export const FOREST_ATTRIBUTION = "Carta forestale 2025 © Regione Piemonte, IPLA (CC BY 4.0)";
/** Tessere decodificate tenute in memoria (256 KB l'una). */
const MAX_DECODED = 96;

/** Chiavi di isolamento: i gruppi usano il loro indice (0–7), le classi questa base + l'indice in FOREST_CLASSES. */
export const CLASS_ISOLATE_BASE = 100;
export const isolateKeyOfClass = (c: ForestClass) => CLASS_ISOLATE_BASE + FOREST_CLASSES.indexOf(c);

const RGB = [[0, 0, 0], ...FOREST_CLASSES.map((c) => hexRgb(FOREST_INFO[c].color))];

function hexRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** I codici (indice + 1) che restano pieni con questo isolamento; null = tutti. */
function isolatedCodes(isolate: number | null): Set<number> | null {
  if (isolate === null) return null;
  if (isolate >= CLASS_ISOLATE_BASE) return new Set([isolate - CLASS_ISOLATE_BASE + 1]);
  const g = FOREST_GROUPS[isolate]?.id;
  return new Set(FOREST_CLASSES.flatMap((c, i) => (FOREST_INFO[c].group === g ? [i + 1] : [])));
}

/** Indirizzo delle tessere per la sorgente raster: cambia con l'isolamento, così MapLibre le ricolora. */
export const forestTilesUrl = (isolate: number | null) => `boschi://{z}/{x}/{y}${isolate === null ? "" : `?iso=${isolate}`}`;

// elenco delle tessere non vuote: le altre non si chiedono (niente 404)
let indexSet: Set<string> | null = null;
let indexLoad: Promise<Set<string>> | null = null;
function tileIndex() {
  indexLoad ??= fetch(`${BASE}/index.json`)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`Carta dei boschi: indice ${r.status}`))))
    .then((list: string[]) => (indexSet = new Set(list)))
    .catch((err) => {
      // al prossimo tentativo si riprova
      indexLoad = null;
      throw err;
    });
  return indexLoad;
}

const decoded = new Map<string, Uint8Array>();
const pending = new Map<string, Promise<Uint8Array>>();

function canvas2d(w: number, h: number) {
  const c = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w, h) : Object.assign(document.createElement("canvas"), { width: w, height: h });
  return c.getContext("2d", { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
}

async function decode(key: string): Promise<Uint8Array | null> {
  const hit = decoded.get(key);
  if (hit) {
    // in fondo alla coda: è la più recente
    decoded.delete(key);
    decoded.set(key, hit);
    return hit;
  }
  if (!(await tileIndex()).has(key)) return null;
  let p = pending.get(key);
  if (!p) {
    p = (async () => {
      const res = await fetch(`${BASE}/${key}.png`);
      if (!res.ok) throw new Error(`Carta dei boschi: tessera ${key} ${res.status}`);
      // niente conversioni di colore: i grigi sono codici, non colori
      const bmp = await createImageBitmap(await res.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
      const ctx = canvas2d(SIZE, SIZE);
      ctx.drawImage(bmp, 0, 0, SIZE, SIZE);
      bmp.close();
      const rgba = ctx.getImageData(0, 0, SIZE, SIZE).data;
      const codes = new Uint8Array(SIZE * SIZE);
      for (let i = 0; i < codes.length; i++) codes[i] = rgba[i * 4];
      decoded.set(key, codes);
      if (decoded.size > MAX_DECODED) decoded.delete(decoded.keys().next().value!);
      return codes;
    })().finally(() => pending.delete(key));
    pending.set(key, p);
  }
  return p;
}

let empty: Promise<ImageBitmap> | null = null;

let registered = false;
/** Registra il protocollo "boschi://" (una volta sola, prima di creare la mappa). */
export function registerForestProtocol() {
  if (registered) return;
  registered = true;
  maplibregl.addProtocol("boschi", async (params) => {
    const m = /^boschi:\/\/(\d+)\/(\d+)\/(\d+)(?:\?iso=(\d+))?$/.exec(params.url);
    if (!m) throw new Error(`Carta dei boschi: indirizzo non valido ${params.url}`);
    const codes = await decode(`${m[1]}/${m[2]}/${m[3]}`);
    if (!codes) return { data: await (empty ??= createImageBitmap(new ImageData(1, 1))) };
    const only = isolatedCodes(m[4] === undefined ? null : Number(m[4]));
    const out = new Uint8ClampedArray(SIZE * SIZE * 4);
    for (let i = 0; i < codes.length; i++) {
      const c = codes[i];
      if (!c) continue;
      const rgb = RGB[c];
      const o = i * 4;
      out[o] = rgb[0];
      out[o + 1] = rgb[1];
      out[o + 2] = rgb[2];
      // isolando, le altre classi restano appena accennate
      out[o + 3] = only && !only.has(c) ? 24 : 255;
    }
    return { data: await createImageBitmap(new ImageData(out, SIZE, SIZE)) };
  });
}

/**
 * La classe forestale nel punto, dalle tessere già scaricate: null fuori dal bosco cartografato,
 * undefined se la tessera non è ancora arrivata.
 */
export function forestClassAt(lng: number, lat: number, zoom: number): ForestClass | null | undefined {
  const top = Math.min(FOREST_TILES_MAXZOOM, Math.max(FOREST_TILES_MINZOOM, Math.floor(zoom)));
  for (let z = top; z >= FOREST_TILES_MINZOOM; z--) {
    const fx = ((lng + 180) / 360) * 2 ** z;
    const r = (lat * Math.PI) / 180;
    const fy = ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z;
    const [x, y] = [Math.floor(fx), Math.floor(fy)];
    const key = `${z}/${x}/${y}`;
    const codes = decoded.get(key);
    if (!codes) {
      // tessera vuota: lì non c'è bosco
      if (indexSet && !indexSet.has(key)) return null;
      continue;
    }
    const c = codes[Math.min(SIZE - 1, Math.floor((fy - y) * SIZE)) * SIZE + Math.min(SIZE - 1, Math.floor((fx - x) * SIZE))];
    return c ? FOREST_CLASSES[c - 1] : null;
  }
  return undefined;
}
