// Scarica da GBIF le osservazioni georeferenziate delle specie modellate dentro
// il confine della regione e le salva in public/data/<regione>/sightings.json.
//
//   node scripts/fetch-sightings.mjs piemonte

import fs from "node:fs";
import path from "node:path";
import { ROOT, geometryBbox, pointInGeometry, writeJson } from "./lib/util.mjs";

const region = process.argv[2] ?? "piemonte";
const outDir = path.join(ROOT, "public", "data", region);

// id specie dell'app → taxonKey GBIF (verificati con /v1/species/match); più chiavi quando
// il backbone tiene separati nomi che per noi sono la stessa specie
const TAXA = {
  "boletus-edulis": [5954958],
  "boletus-aereus": [8733688],
  "boletus-reticulatus": [5954691],
  "boletus-pinophilus": [5954949],
  "cantharellus-cibarius": [5249504, 5249555, 5249496], // con C. amethysteus e C. pallens
  "craterellus-tubaeformis": [2554536],
  "craterellus-lutescens": [8871787],
  "craterellus-cornucopioides": [2554662],
  "amanita-caesarea": [5240269],
  "hydnum-repandum": [2554716],
  // L. deliciosus, L. deterrimus e L. salmonicolor: per la mappa sono un fungo solo
  "lactarius-deliciosus": [5248629, 7925734, 5248788],
  "suillus-grevillei": [5239864],
  "russula-cyanoxantha": [2551542],
  // tutto il genere Leccinum, come nella scheda, più Leccinellum (L. pseudoscabrum dei carpini, L. lepidum delle querce)
  "leccinum-scabrum": [2520104, 2524413],
  "hygrophorus-marzuolus": [7244099],
  "pleurotus-ostreatus": [2526530],
  // Cyclocybe cylindracea e C. aegerita (ex Agrocybe aegerita)
  "cyclocybe-cylindracea": [8138987, 7941167],
  // A. mellea, A. ostoyae, A. gallica, A. cepistipes, A. borealis
  "armillaria-mellea": [2536891, 2536899, 2536847, 2536888, 2536906],
  "macrolepiota-procera": [8914748],
  "agaricus-campestris": [5243458],
  "marasmius-oreades": [2537250],
  "calocybe-gambosa": [8936224],
  // tutto il genere: le specie di spugnola si separano con sicurezza solo col DNA
  "morchella-esculenta": [2594601],
  "amanita-muscaria": [8168319],
  "mycena-pura": [2527219],
  "psilocybe-semilanceata": [5242507],
  "amanita-phalloides": [5240325],
  "amanita-pantherina": [8961574],
  "hypholoma-fasciculare": [3293632],
  // N. erythropus e N. luridiformis, che il backbone tiene separati
  "neoboletus-erythropus": [9723190, 8208185],
  "imleria-badia": [7832732],
  "russula-virescens": [2551423],
  "grifola-frondosa": [2540800],
  // L. brunneoincarnata, L. subincarnata e L. helveola: le lepiote piccole mortali, una voce sola
  "lepiota-brunneoincarnata": [2535390, 2535445, 2535393],
  "omphalotus-olearius": [2538088],
  "entoloma-sinuatum": [2539308],
  // A. xanthodermus e A. moelleri
  "agaricus-xanthodermus": [5243412, 5243496],
  // C. rhacodes (anche nella grafia "rachodes"), C. olivieri e C. brunneum
  "chlorophyllum-rhacodes": [5955395, 6014677, 5955386, 5955380],
  // Clitocybe rivulosa e C. dealbata (nel backbone "Collybia dealbata")
  "clitocybe-rivulosa": [2531052, 3325822],
  // P. involutus e le specie gemelle (ammoniavirescens, obscurosporus, validus, cuprinus), P. rubicundulus degli ontani
  "paxillus-involutus": [5240002, 5240008, 5460673, 5460681, 7372487, 5239994, 5239995],
  "clitocybe-nebularis": [2531072],
  // C. orellanus e C. rubellus: i cortinari mortali, una voce sola
  "cortinarius-rubellus": [2528684, 2528663],
  // aggiunte il 2026-11-12
  "galerina-marginata": [8118872],
  // A. verna e A. virosa: le amanite bianche mortali, una voce sola
  "amanita-verna": [5240320, 5240323],
  "gyromitra-esculenta": [5258510],
  "inosperma-erubescens": [10776858],
  "inocybe-geophylla": [3330851],
  "rubroboletus-satanas": [7722553],
  "scleroderma-citrinum": [5239982],
  "coprinopsis-atramentaria": [5242740],
  "echinoderma-asperum": [5243011],
  "amanita-gemmata": [5240292],
  // P. cinctulus e il sinonimo P. subbalteatus, che il backbone tiene separati
  "panaeolus-cinctulus": [2526754, 2526740],
  "panaeolus-cyanescens": [2526769],
  "pluteus-salicinus": [5241274],
  "inocybe-corydalina": [3330686, 2527957],
  "psilocybe-cyanescens": [5242465],
  "fistulina-hepatica": [2531012],
  "coprinus-comatus": [7987658],
  "laetiporus-sulphureus": [9072021],
  "amanita-rubescens": [7496350],
  // iNaturalist la chiama "Collybia nuda", nome che il backbone GBIF non conosce: quei record finiscono nel genere
  // Collybia e si riprendono col nome scritto dall'osservatore
  "lepista-nuda": [5242048, { key: 2527585, verbatim: "Collybia nuda" }],
  // aggiunte il 2026-12-07
  "infundibulicybe-geotropa": [9186073],
  "flammulina-velutipes": [3341441],
  "lyophyllum-decastes": [9173236],
  "volvopluteus-gloiocephalus": [8329645],
  "amanita-citrina": [3328320],
  "suillellus-luridus": [3355021],
  "caloboletus-calopus": [8203051],
  "leucoagaricus-leucothites": [2535875],
  "lepiota-cristata": [2535471],
};

const MAX_UNCERTAINTY_M = 2500;

/** `taxon` è una chiave GBIF o { key, verbatim }: la chiave ristretta ai record con quel nome originale. */
async function fetchAll(taxon, [w, s, e, n]) {
  const taxonKey = typeof taxon === "number" ? taxon : taxon.key;
  const out = [];
  for (let offset = 0; ; offset += 300) {
    const params = new URLSearchParams({
      taxonKey: String(taxonKey),
      hasCoordinate: "true",
      hasGeospatialIssue: "false",
      occurrenceStatus: "PRESENT",
      decimalLatitude: `${s},${n}`,
      decimalLongitude: `${w},${e}`,
      limit: "300",
      offset: String(offset),
    });
    if (typeof taxon === "object") params.set("verbatimScientificName", taxon.verbatim);
    const res = await fetch(`https://api.gbif.org/v1/occurrence/search?${params}`);
    if (!res.ok) throw new Error(`GBIF ${res.status}`);
    const page = await res.json();
    out.push(...page.results);
    if (page.endOfRecords || page.results.length === 0) break;
  }
  return out;
}

const boundary = JSON.parse(fs.readFileSync(path.join(outDir, "boundary.geojson"), "utf8"));
const geom = boundary.features?.[0]?.geometry ?? boundary.geometry;
const bbox = geometryBbox(geom);

const species = Object.keys(TAXA);
const points = [];
const seen = new Set();
for (const [idx, id] of species.entries()) {
  const records = [];
  for (const key of TAXA[id]) records.push(...(await fetchAll(key, bbox)));
  let kept = 0;
  for (const r of records) {
    const lon = r.decimalLongitude, lat = r.decimalLatitude;
    if (r.coordinateUncertaintyInMeters && r.coordinateUncertaintyInMeters > MAX_UNCERTAINTY_M) continue;
    if (!pointInGeometry(lon, lat, geom)) continue;
    // ~100 m di precisione: basta per la mappa e non svela il punto esatto
    const p = [+lon.toFixed(3), +lat.toFixed(3), idx, r.year ?? 0, r.month ?? 0];
    const key = p.join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    points.push(p);
    kept++;
  }
  console.log(`${id}: ${records.length} record GBIF nel bbox, ${kept} nel confine`);
}

writeJson(path.join(outDir, "sightings.json"), {
  generatedAt: new Date().toISOString(),
  source: "GBIF.org — occurrence search API (licenze CC0 / CC BY / CC BY-NC dei singoli dataset)",
  species,
  points,
});
