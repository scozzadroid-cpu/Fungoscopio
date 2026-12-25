import { getResolution, gridDisk, latLngToCell } from "h3-js";
import type { Cells } from "./model";

/** Ricerca dei luoghi con Photon (komoot, dati OpenStreetMap): gratuito, senza chiave, pensato per i suggerimenti mentre si scrive. */
const PHOTON = "https://photon.komoot.io/api/";
export const PHOTON_ATTRIBUTION = { label: "Photon di komoot · © OpenStreetMap", url: "https://photon.komoot.io/" };
/** Riserva se Photon non risponde: geocoding di Open-Meteo (dati GeoNames), con paesi, frazioni, vette e laghi. */
const GEOCODING = "https://geocoding-api.open-meteo.com/v1/search";
export const GEOCODING_ATTRIBUTION = { label: "Open-Meteo Geocoding · GeoNames", url: "https://open-meteo.com/en/docs/geocoding-api" };
/** Oltre questo tempo Photon si considera fuori servizio e si passa alla riserva. */
const PHOTON_TIMEOUT_MS = 5000;

export interface Place {
  id: string;
  name: string;
  lon: number;
  lat: number;
  /** [ovest, sud, est, nord] quando il luogo è un'area (comune, lago, parco). */
  bbox?: [number, number, number, number];
  /** Tipo di luogo in italiano, es. "vetta", "frazione". */
  kind?: string;
  /** Comune, provincia e regione (o stato, fuori dall'Italia). */
  context: string[];
  inRegion: boolean;
  /** Quota in metri, quando la dà già la ricerca (solo la riserva GeoNames). */
  elevation?: number;
  /** Trovato con la ricerca di riserva: cambia l'attribuzione. */
  fallback?: boolean;
}

const KIND: Record<string, string> = {
  city: "città",
  town: "paese",
  village: "paese",
  hamlet: "frazione",
  isolated_dwelling: "borgata",
  farm: "cascina",
  locality: "località",
  suburb: "quartiere",
  quarter: "quartiere",
  neighbourhood: "quartiere",
  peak: "vetta",
  hill: "collina",
  saddle: "colle",
  mountain_pass: "colle",
  ridge: "cresta",
  valley: "valle",
  glacier: "ghiacciaio",
  water: "specchio d'acqua",
  lake: "lago",
  reservoir: "lago",
  river: "fiume",
  stream: "torrente",
  wood: "bosco",
  forest: "bosco",
  nature_reserve: "riserva naturale",
  national_park: "parco",
  protected_area: "area protetta",
  park: "parco",
  alpine_hut: "rifugio",
  wilderness_hut: "bivacco",
  viewpoint: "punto panoramico",
};
const ADMIN: Record<string, string> = { "4": "regione", "6": "provincia", "8": "comune" };
/** Strade, fermate, negozi e simili non servono per orientarsi nei boschi. */
const SKIP = new Set(["highway", "railway", "public_transport", "building", "shop", "office", "craft", "power", "aeroway", "emergency"]);

interface PhotonProps {
  osm_type: string;
  osm_id: number;
  osm_key: string;
  osm_value: string;
  name?: string;
  city?: string;
  county?: string;
  state?: string;
  country?: string;
  countrycode?: string;
  extent?: [number, number, number, number];
  extra?: { admin_level?: string };
}

/** Codici GeoNames dei luoghi utili nei boschi (gli altri hanno un tipo generico o nessuno). */
const GEONAMES_KIND: Record<string, string> = {
  PPLC: "città",
  PPLA: "città",
  PPLA2: "città",
  PPLA3: "paese",
  PPL: "paese",
  PPLX: "frazione",
  PPLL: "località",
  LCTY: "località",
  MT: "vetta",
  PK: "vetta",
  HLL: "collina",
  PASS: "colle",
  VAL: "valle",
  LK: "lago",
  RSV: "lago",
  STM: "torrente",
  FRST: "bosco",
  PRK: "parco",
  RESN: "riserva naturale",
  HUT: "rifugio",
};

const num = (s: string) => parseFloat(s.replace(",", "."));
const DECIMAL =
  /^\s*([+-]?\d{1,3}(?:[.,]\d+)?)\s*°?\s*([NS])?(\s*[,;\s]\s*)([+-]?\d{1,3}(?:[.,]\d+)?)\s*°?\s*([EOW])?\s*$/i;
const DMS = String.raw`(\d{1,3})\s*°\s*(?:(\d{1,2}(?:[.,]\d+)?)\s*['′]\s*)?(?:(\d{1,2}(?:[.,]\d+)?)\s*(?:["″]|''|′′)\s*)?`;
const DEG_MIN_SEC = new RegExp(String.raw`^\s*${DMS}([NS])\s*[,;]?\s*${DMS}([EOW])\s*$`, "i");

/**
 * Coordinate scritte a mano o copiate da una mappa, latitudine prima: "44.88306, 7.25173", con la virgola
 * decimale "44,8830589, 7,2517279", separate da spazio o punto e virgola, oppure in gradi, primi e secondi
 * (44°52'59.0"N 7°15'06.2"E). Se il punto cade nella regione solo scambiandole, le scambia.
 */
export function parseCoordinates(text: string, [w, s, e, n]: [number, number, number, number]): Place | null {
  let lat: number, lon: number;
  const d = DECIMAL.exec(text);
  const m = d ? null : DEG_MIN_SEC.exec(text);
  if (d) {
    // "44,88" mentre si scrive è un numero con la virgola decimale, non due interi
    if (d[3] === "," && !/[.,]/.test(d[1] + d[4])) return null;
    lat = num(d[1]) * (d[2]?.toUpperCase() === "S" ? -1 : 1);
    lon = num(d[4]) * (d[5] && d[5].toUpperCase() !== "E" ? -1 : 1);
  } else if (m) {
    const deg = (a: string, b?: string, c?: string) => num(a) + (b ? num(b) / 60 : 0) + (c ? num(c) / 3600 : 0);
    lat = deg(m[1], m[2], m[3]) * (m[4].toUpperCase() === "S" ? -1 : 1);
    lon = deg(m[5], m[6], m[7]) * (m[8].toUpperCase() !== "E" ? -1 : 1);
  } else return null;
  const inside = (la: number, lo: number) => lo >= w && lo <= e && la >= s && la <= n;
  if (d && !d[2] && !d[5] && !inside(lat, lon) && inside(lon, lat)) [lat, lon] = [lon, lat];
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  const name = `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  return { id: `xy${name}`, name, lon, lat, kind: "coordinate", context: [], inRegion: inside(lat, lon) };
}

/** Link corti di Google Maps (tasto "Condividi" dell'app): li apre il server, che segue il rimando al link lungo. */
export const SHORT_MAPS_LINK = /^https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps)\/[\w-]+\/?(?:\?\S*)?$/i;

/**
 * Link lunghi di Google Maps. In ordine: il punto esatto del luogo (`!3d…!4d…`), le coordinate nel percorso
 * (`/maps/search/44.88,+7.25`) o nei parametri (`q`, `query`, `ll`, `destination`), il centro della mappa
 * (`@44.88,7.25,15z`). Restituisce il luogo, il solo nome da cercare se il link non ha coordinate, o null se
 * non è un link di Google Maps.
 */
export function parseMapsLink(text: string, bbox: [number, number, number, number]): Place | string | null {
  let url: URL;
  try {
    url = new URL(text.trim());
  } catch {
    return null;
  }
  // dall'Europa Google a volte passa prima dalla pagina del consenso, con il link vero in "continue"
  if (/^consent\.google\./.test(url.hostname)) {
    const next = url.searchParams.get("continue");
    return next ? parseMapsLink(next, bbox) : null;
  }
  if (!/(^|\.)google\.[a-z.]+$/.test(url.hostname) || !(url.pathname.startsWith("/maps") || url.hostname.startsWith("maps."))) return null;
  let path = url.pathname.replace(/\+/g, " ");
  try {
    path = decodeURIComponent(path);
  } catch {
    // link tagliato a metà di un carattere (…Citt%C3): si legge com'è
  }
  const params = ["q", "query", "ll", "destination", "center"].map((k) => url.searchParams.get(k)).filter((v): v is string => !!v);
  const exact = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/.exec(url.pathname);
  const center = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(path);
  const segment = /\/maps\/(?:search|place)\/([^/@]+)/.exec(path)?.[1];
  const point =
    (exact && parseCoordinates(`${exact[1]}, ${exact[2]}`, bbox)) ||
    [segment, ...params].map((t) => (t ? parseCoordinates(t, bbox) : null)).find(Boolean) ||
    (center && parseCoordinates(`${center[1]}, ${center[2]}`, bbox));
  // il nome del luogo, se il link ne ha uno (/maps/place/Rifugio Fontana Mura/…, ?q=Giaveno)
  const name = [segment, ...params].find((t) => t && !parseCoordinates(t, bbox))?.trim();
  if (point) return name ? { ...point, id: `gm${point.name}`, name, kind: "da Google Maps" } : point;
  return name || null;
}

/** Apre un link corto di Google Maps con la route del server e lo legge come un link lungo. */
export async function resolveMapsLink(link: string, bbox: [number, number, number, number], signal: AbortSignal): Promise<Place | string | null> {
  const res = await fetch(`/api/maps-link?u=${encodeURIComponent(link.trim())}`, { signal });
  if (!res.ok) return null;
  const { url } = (await res.json()) as { url?: string };
  return url ? parseMapsLink(url, bbox) : null;
}

export async function searchPlaces(
  query: string,
  bbox: [number, number, number, number],
  region: string,
  signal: AbortSignal,
): Promise<Place[]> {
  try {
    return await searchPhoton(query, bbox, region, withTimeout(signal, PHOTON_TIMEOUT_MS));
  } catch (err) {
    if (signal.aborted) throw err;
    return searchGeoNames(query, bbox, region, signal);
  }
}

/** Il segnale di chi chiama più un tempo massimo (dove il browser sa combinarli). */
function withTimeout(signal: AbortSignal, ms: number): AbortSignal {
  return "any" in AbortSignal ? AbortSignal.any([signal, AbortSignal.timeout(ms)]) : signal;
}

async function searchGeoNames(
  query: string,
  [w, s, e, n]: [number, number, number, number],
  region: string,
  signal: AbortSignal,
): Promise<Place[]> {
  const res = await fetch(`${GEOCODING}?name=${encodeURIComponent(query)}&count=40&language=it&countryCode=IT&format=json`, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  type Hit = {
    id: number; name: string; latitude: number; longitude: number; elevation?: number; feature_code?: string;
    admin1?: string; admin2?: string; admin3?: string;
  };
  const data: { results?: Hit[] } = await res.json();
  const strip = (x?: string) => x?.replace(/^(Comune|Provincia|Città metropolitana) di /, "");
  return (data.results ?? [])
    .filter((r) => r.longitude >= w && r.longitude <= e && r.latitude >= s && r.latitude <= n)
    .map((r) => ({
      id: `g${r.id}`,
      name: r.name,
      lon: r.longitude,
      lat: r.latitude,
      kind: GEONAMES_KIND[r.feature_code ?? ""],
      context: [strip(r.admin3), strip(r.admin2), r.admin1].filter((x, i, a): x is string => !!x && x !== r.name && a.indexOf(x) === i),
      inRegion: r.admin1 === region,
      elevation: r.elevation,
      fallback: true,
    }))
    .sort((a, b) => Number(b.inRegion) - Number(a.inRegion))
    .slice(0, 7);
}

async function searchPhoton(
  query: string,
  bbox: [number, number, number, number],
  region: string,
  signal: AbortSignal,
): Promise<Place[]> {
  // lang=default: nomi locali (Torino, Piemonte) qualunque sia la lingua del browser
  const url = `${PHOTON}?q=${encodeURIComponent(query)}&limit=12&lang=default&bbox=${bbox.join(",")}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data: GeoJSON.FeatureCollection<GeoJSON.Point, PhotonProps> = await res.json();
  const seen = new Set<string>();
  const places: Place[] = [];
  for (const f of data.features) {
    const p = f.properties;
    if (!p.name || SKIP.has(p.osm_key)) continue;
    const context = [
      p.city !== p.name ? p.city : undefined,
      p.county,
      p.countrycode === "IT" ? p.state : p.country,
    ].filter((x, i, a): x is string => !!x && a.indexOf(x) === i);
    const kind = p.osm_value === "administrative" ? ADMIN[p.extra?.admin_level ?? ""] : KIND[p.osm_value];
    const key = [p.name, kind, ...context].join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    const [lon, lat] = f.geometry.coordinates;
    // Photon dà l'estensione come [ovest, nord, est, sud]
    const e = p.extent;
    places.push({
      id: `${p.osm_type}${p.osm_id}`,
      name: p.name,
      lon,
      lat,
      bbox: e ? [e[0], e[3], e[2], e[1]] : undefined,
      kind,
      context,
      inRegion: p.state === region,
    });
  }
  // prima i luoghi della regione coperta dalla mappa, poi quelli appena oltre il confine
  return places.sort((a, b) => Number(b.inRegion) - Number(a.inRegion)).slice(0, 7);
}

/** Collegamento a Google Maps: per nome (mostra la scheda del luogo) oppure per coordinate esatte. */
export const googleMapsUrl = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

type LatLon = { lat: number; lon: number };
const ll = (p: LatLon) => `${p.lat.toFixed(5)},${p.lon.toFixed(5)}`;

/** Navigazione di Google Maps fino a `to`: in auto dalla posizione del telefono, a piedi da `from` se c'è. */
export const directionsUrl = (to: LatLon, mode: "driving" | "walking", from?: LatLon) =>
  `https://www.google.com/maps/dir/?api=1${from ? `&origin=${ll(from)}` : ""}&destination=${ll(to)}&travelmode=${mode}`;

/** Dove lasciare l'auto (da OpenStreetMap); `distance` in metri in linea d'aria dal punto. */
export interface CarSpot extends LatLon {
  distance: number;
  name?: string;
  /** Piazzola o sosta lungo la strada più che un parcheggio vero. */
  layby?: boolean;
  fee?: boolean;
}

const metersTo = (a: LatLon, b: LatLon) => {
  const r = Math.PI / 180;
  return 6371000 * Math.hypot((b.lon - a.lon) * r * Math.cos(((a.lat + b.lat) / 2) * r), (b.lat - a.lat) * r);
};

/** Oltre questa distanza in linea d'aria un parcheggio o una strada non servono più ad arrivare a piedi. */
const CAR_MAX_M = 3000;

const parkingFiles = new Map<string, Promise<Int32Array | null>>();

/**
 * Parcheggi pubblici della regione (public/data/<regione>/parking.json, da scripts/build-parking.mjs), scaricati una
 * volta sola: [lat×10⁴, lon×10⁴, bit] per parcheggio. Se il download fallisce si riprova al tocco successivo.
 */
function parkingsOf(region: string): Promise<Int32Array | null> {
  let file = parkingFiles.get(region);
  if (!file) {
    file = fetch(`/data/${region}/parking.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((j: { p: number[] }) => Int32Array.from(j.p))
      .catch(() => {
        parkingFiles.delete(region);
        return null;
      });
    parkingFiles.set(region, file);
  }
  return file;
}

/** Punto più vicino della rete stradale percorribile in auto (servizio "nearest" di OSRM, dati OpenStreetMap). */
async function nearestRoad(p: LatLon, signal: AbortSignal): Promise<CarSpot | null> {
  const res = await fetch(`https://router.project-osrm.org/nearest/v1/driving/${p.lon.toFixed(5)},${p.lat.toFixed(5)}?number=1`, { signal });
  if (!res.ok) return null;
  const w = (await res.json()).waypoints?.[0] as { location: [number, number]; distance: number; name: string } | undefined;
  return w ? { lat: w.location[1], lon: w.location[0], distance: Math.round(w.distance), name: w.name || undefined } : null;
}

/**
 * Dove lasciare l'auto per raggiungere il punto: il parcheggio pubblico più vicino e il bordo della strada percorribile
 * più vicina (per fermarsi in una piazzola). Se mancano tutti e due per un errore di rete, rifiuta.
 */
export async function nearestCarSpots(region: string, p: LatLon, signal: AbortSignal): Promise<{ parking: CarSpot | null; road: CarSpot | null }> {
  const [list, road] = await Promise.all([
    parkingsOf(region),
    nearestRoad(p, signal).catch((e: Error) => {
      if (e.name === "AbortError") throw e;
      return undefined;
    }),
  ]);
  signal.throwIfAborted();
  let parking: CarSpot | null = null;
  if (list) {
    const dLat = CAR_MAX_M / 111000;
    for (let k = 0; k < list.length; k += 3) {
      const lat = list[k] / 1e4;
      if (Math.abs(lat - p.lat) > dLat) continue;
      const spot = { lat, lon: list[k + 1] / 1e4 };
      const d = metersTo(p, spot);
      if (d <= CAR_MAX_M && (!parking || d < parking.distance)) {
        parking = { ...spot, distance: Math.round(d), layby: (list[k + 2] & 1) === 1, fee: (list[k + 2] & 2) === 2 };
      }
    }
  }
  if (!list && road === undefined) throw new Error("Parcheggi e strade non disponibili");
  return { parking, road: road && road.distance <= CAR_MAX_M ? road : null };
}

/** Quota del punto (modello digitale del terreno a 90 m di Open-Meteo); se non risponde, la scheda usa la quota della cella. */
export async function elevationAt(lon: number, lat: number, signal: AbortSignal): Promise<number | null> {
  const res = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lon}`, { signal });
  if (!res.ok) return null;
  const v = (await res.json()).elevation?.[0];
  return typeof v === "number" ? v : null;
}

const ASPECTS = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];

export interface NearbyCell {
  index: number;
  km: number;
  /** Direzione dal luogo alla cella, es. "NE". */
  dir: string;
  score: number;
}

const lookups = new WeakMap<Cells, Map<string, number>>();

/** Celle del dataset intorno al luogo: la più vicina e quella col punteggio più alto entro `radiusKm`. */
export function surroundings(
  cells: Cells,
  lon: number,
  lat: number,
  score: (i: number) => number,
  radiusKm = 5,
): { nearest: NearbyCell; best: NearbyCell } | null {
  let lookup = lookups.get(cells);
  if (!lookup) {
    lookup = new Map(cells.h3.map((h, i) => [h, i]));
    lookups.set(cells, lookup);
  }
  const res = getResolution(cells.h3[0]);
  // a risoluzione 8 i centri distano ~0,8 km: 7 anelli coprono il raggio di 5 km
  const rings = Math.ceil(radiusKm / (res === 8 ? 0.8 : 0.3)) + 1;
  const kx = 111.32 * Math.cos((lat * Math.PI) / 180);
  let nearest: NearbyCell | null = null;
  let best: NearbyCell | null = null;
  for (const h of gridDisk(latLngToCell(lat, lon, res), rings)) {
    const i = lookup.get(h);
    if (i === undefined) continue;
    const dx = (cells.lon[i] - lon) * kx;
    const dy = (cells.lat[i] - lat) * 110.57;
    const km = Math.hypot(dx, dy);
    if (km > radiusKm) continue;
    const dir = ASPECTS[Math.round(((Math.atan2(dx, dy) * 180) / Math.PI + 360) / 45) % 8];
    const c = { index: i, km, dir, score: score(i) };
    if (!nearest || km < nearest.km) nearest = c;
    if (!best || c.score > best.score) best = c;
  }
  return nearest && best ? { nearest, best } : null;
}
