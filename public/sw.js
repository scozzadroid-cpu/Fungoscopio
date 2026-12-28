// Service worker di Fungoscopio: rende l'app installabile e utilizzabile con poco segnale.
// - codice Next (/_next/static): cache-first, i file sono immutabili
// - dataset regionali (/data), icone, foto dei sosia (/img) e Carta dei boschi (/tiles): stale-while-revalidate
// - meteo (/api/weather): rete prima, ultima copia salvata se offline o se il server risponde con un errore; i giorni
//   simulati stanno in una cache a parte, con un tetto di voci; i riquadri da vicino non si salvano
// - tile di mappa, rilievo e satellite: stale-while-revalidate con un tetto di voci

const VERSION = "fs-v1";
const STATIC = `${VERSION}-static`;
const DATA = `${VERSION}-data`;
const TILES = `${VERSION}-tiles`;
const MAX_TILES = 2500;
const EXTRA_WEATHER = `${VERSION}-weather`;
const MAX_EXTRA_WEATHER = 20;
const PRECACHE = [
  "/",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/data/piemonte/cells.json",
  "/data/piemonte/boundary.geojson",
  "/data/piemonte/sightings.json",
  "/data/piemonte/zones.json",
];
const TILE_HOSTS = [
  "basemaps.cartocdn.com",
  "tiles.basemaps.cartocdn.com",
  "tiles-a.basemaps.cartocdn.com",
  "tiles-b.basemaps.cartocdn.com",
  "tiles-c.basemaps.cartocdn.com",
  "tiles-d.basemaps.cartocdn.com",
  "s3.amazonaws.com",
  "tiles.maps.eox.at",
  "a.tile.opentopomap.org",
  "b.tile.opentopomap.org",
  "c.tile.opentopomap.org",
  "tiles.openfreemap.org",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(DATA)
      .then((c) => c.addAll(PRECACHE))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

/** Giorno simulato (?date=) o riquadro da vicino: ogni indirizzo è diverso e, senza un tetto, si accumulerebbero. */
const isExtraWeather = (url) => url.pathname.startsWith("/api/weather") && (url.searchParams.has("date") || url.pathname.endsWith("/zone"));

// prima stavano insieme al resto: si tolgono dalla cache dei dati
async function dropExtraWeather() {
  const cache = await caches.open(DATA);
  const keys = await cache.keys();
  await Promise.all(keys.filter((r) => isExtraWeather(new URL(r.url))).map((r) => cache.delete(r)));
}

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(dropExtraWeather)
      .then(() => self.clients.claim()),
  );
});

let tilePuts = 0;
/** Toglie le voci più vecchie oltre il tetto. */
async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

async function staleWhileRevalidate(request, cacheName, event) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  const network = fetch(request)
    .then((res) => {
      if (res.ok) {
        cache.put(request, res.clone());
        if (cacheName === TILES && ++tilePuts % 100 === 0) trim(TILES, MAX_TILES);
      }
      return res;
    })
    .catch(() => hit);
  if (hit) {
    event.waitUntil(network);
    return hit;
  }
  return network;
}

// meteo: una lettura generica o di riserva non prende il posto di una copia buona ancora usabile
async function worseWeather(cache, request, res) {
  const hit = await cache.match(request);
  if (!hit) return false;
  try {
    const [next, kept] = await Promise.all([res.clone().json(), hit.json()]);
    const usable = !kept.degraded && Date.now() - Date.parse(kept.generatedAt) < 5 * 86400000;
    return usable && Boolean(next.degraded || (next.quick && !kept.quick));
  } catch {
    return false;
  }
}

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(request);
    if (res.ok) {
      const isWeather = new URL(request.url).pathname.startsWith("/api/weather");
      if (!isWeather || !(await worseWeather(cache, request, res))) {
        const put = cache.put(request, res.clone());
        if (cacheName === EXTRA_WEATHER) put.then(() => trim(EXTRA_WEATHER, MAX_EXTRA_WEATHER)).catch(() => {});
      }
      return res;
    }
    // errore del server (per esempio meteo non disponibile): meglio l'ultima copia buona, se c'è
    return (await cache.match(request)) ?? res;
  } catch (err) {
    const hit = await cache.match(request);
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith("/_next/static/")) return event.respondWith(cacheFirst(request, STATIC));
    if (["/data/", "/icons/", "/img/", "/tiles/"].some((p) => url.pathname.startsWith(p))) {
      return event.respondWith(staleWhileRevalidate(request, DATA, event));
    }
    // solo dalla rete: una copia di giorni fa metterebbe previsioni vecchie sopra il meteo di base più nuovo
    if (url.pathname === "/api/weather/zone") return;
    if (url.pathname.startsWith("/api/weather")) return event.respondWith(networkFirst(request, isExtraWeather(url) ? EXTRA_WEATHER : DATA));
    if (request.mode === "navigate") {
      return event.respondWith(networkFirst(request, DATA).catch(() => caches.match("/")));
    }
    return;
  }

  if (TILE_HOSTS.includes(url.hostname)) event.respondWith(staleWhileRevalidate(request, TILES, event));
});
