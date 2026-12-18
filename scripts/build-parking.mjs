// Scarica da OpenStreetMap (Overpass) i parcheggi pubblici della regione e li salva compatti in
// public/data/<regione>/parking.json: la scheda della zona ci cerca il più vicino al punto toccato.
//
//   node scripts/build-parking.mjs piemonte

import path from "node:path";
import { ROOT, fetchCached, writeJson } from "./lib/util.mjs";

const region = process.argv[2] ?? "piemonte";
const ISO = { piemonte: "IT-21" };
if (!ISO[region]) throw new Error(`Regione senza codice ISO: ${region}`);

// overpass-api.de è spesso pieno: si prova un server dopo l'altro
const OVERPASS = [
  "https://overpass-api.de/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];
const query = `[out:json][timeout:180];
area["ISO3166-2"="${ISO[region]}"]->.a;
nwr["amenity"="parking"]["access"!~"^(private|customers|no|permit|delivery)$"](area.a);
out center tags qt;`;

let json;
for (const url of OVERPASS) {
  try {
    const buf = await fetchCached(`${url}?data=${encodeURIComponent(query)}`, `overpass/parking-${region}.json`, {
      retries: 1,
      timeoutMs: 200000,
      headers: { "User-Agent": "Fungoscopio data pipeline (https://fungoscopio.vercel.app)" },
    });
    json = JSON.parse(buf.toString("utf8"));
    break;
  } catch (err) {
    console.log(`  ${new URL(url).host}: ${err.message}`);
  }
}
if (!json) throw new Error("Nessun server Overpass ha risposto");

// [lat×10⁴, lon×10⁴, bit] per parcheggio (11 m di precisione bastano); bit 1 = sosta lungo la strada, bit 2 = a pagamento
const p = [];
let layby = 0;
for (const e of json.elements) {
  const c = e.center ?? (e.lat !== undefined ? { lat: e.lat, lon: e.lon } : null);
  if (!c) continue;
  const t = e.tags ?? {};
  const side = ["layby", "lane", "street_side"].includes(t.parking);
  if (side) layby++;
  p.push(Math.round(c.lat * 1e4), Math.round(c.lon * 1e4), (side ? 1 : 0) | (t.fee === "yes" ? 2 : 0));
}
console.log(`${region}: ${p.length / 3} parcheggi pubblici, di cui ${layby} soste lungo la strada`);
writeJson(path.join(ROOT, "public", "data", region, "parking.json"), {
  generatedAt: new Date().toISOString(),
  source: "© OpenStreetMap contributors (ODbL), amenity=parking via Overpass API",
  p,
});
