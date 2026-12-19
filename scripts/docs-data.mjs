// Prepara i dati della pagina "Le specie" del sito di documentazione (docs/):
//   docs/_data/specie.json  letto da docs/specie.html
//   docs/dati/specie.csv    la stessa tabella da scaricare
// Legge lib/species.ts e lib/forest.ts direttamente (serve Node 22.18 o più recente, per registerHooks e i file .ts) e conta gli avvistamenti GBIF
// per mese da public/data/piemonte/sightings.json. Da rilanciare dopo aver cambiato una specie: npm run docs:data
import fs from "node:fs";
import path from "node:path";
import { registerHooks } from "node:module";

// i moduli di lib/ si importano fra loro senza estensione (come vuole Next): qui si aggiunge ".ts"
registerHooks({
  resolve(spec, ctx, next) {
    try {
      return next(spec, ctx);
    } catch (err) {
      if (spec.startsWith(".") && !path.extname(spec)) return next(`${spec}.ts`, ctx);
      throw err;
    }
  },
});
const { SPECIES, GROUPS } = await import("../lib/species.ts");
const { FOREST_INFO } = await import("../lib/forest.ts");

const root = path.resolve(import.meta.dirname, "..");
const sightings = JSON.parse(fs.readFileSync(path.join(root, "public/data/piemonte/sightings.json"), "utf8"));

const EDIBILITY = {
  commestibile: "Commestibile",
  "tossico da crudo": "Solo ben cotto",
  "non commestibile": "Non commestibile",
  tossico: "Tossico",
  allucinogeno: "Allucinogeno",
  mortale: "Mortale",
};

// avvistamenti per specie e per mese: ogni punto è [lon, lat, indice specie, anno, mese]
const months = new Map();
for (const [, , i, , m] of sightings.points) {
  const id = sightings.species[i];
  if (!months.has(id)) months.set(id, Array(12).fill(0));
  months.get(id)[m - 1]++;
}

const groupLabel = Object.fromEntries(GROUPS.map((g) => [g.id, g.label]));
const groupOrder = GROUPS.map((g) => g.id);
const round = (x) => Math.round(x * 100) / 100;
const NOMI_MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre",
  "ottobre", "novembre", "dicembre"];
// i mesi sopra una soglia, detti a parole, per chi legge la pagina con un lettore di schermo
const aParole = (vals, soglia) => {
  const m = vals.map((v, i) => (v >= soglia ? NOMI_MESI[i] : null)).filter(Boolean);
  return m.length > 1 ? `${m.slice(0, -1).join(", ")} e ${m.at(-1)}` : (m[0] ?? "nessun mese");
};

const rows = SPECIES.map((s) => {
  const m = s.model;
  const gbif = months.get(s.id) ?? Array(12).fill(0);
  const total = gbif.reduce((a, b) => a + b, 0);
  const top = Math.max(...gbif, 1);
  const hosts = Object.entries(m.hosts ?? {})
    .filter(([k, v]) => k !== "altro" && v >= 0.5)
    .sort((a, b) => b[1] - a[1]);
  return {
    id: s.id,
    nome: s.name,
    scientifico: s.scientific,
    gruppo: groupLabel[s.group] ?? s.group,
    ordine: groupOrder.indexOf(s.group),
    commestibilita: s.edibility,
    etichetta: EDIBILITY[s.edibility] ?? s.edibility,
    stagione: m.season.map(round),
    stagioneTesto: aParole(m.season, 0.7),
    gbif: {
      totale: total,
      mesi: gbif,
      relativi: gbif.map((x) => round(x / top)),
      testo: total ? aParole(gbif.map((x) => x / top), 0.5) : "",
      // i mesi con almeno un avvistamento, scritti sotto il totale ("set 1, ott 2")
      elenco: gbif.flatMap((x, i) => (x ? [`${NOMI_MESI[i].slice(0, 3)} ${x}`] : [])).join(", "),
    },
    pochiDati: Boolean(s.fewSightings),
    boschi: hosts.map(([k, v]) => ({ nome: FOREST_INFO[k]?.label ?? k, valore: round(v) })),
    quota: m.elevation,
    ph: m.ph,
  };
}).sort((a, b) => a.ordine - b.ordine || a.nome.localeCompare(b.nome, "it"));

fs.mkdirSync(path.join(root, "docs/_data"), { recursive: true });
fs.writeFileSync(path.join(root, "docs/_data/specie.json"), JSON.stringify(rows, null, 1) + "\n");

// CSV: una riga per specie, mesi del modello e avvistamenti in colonne separate
const MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
const q = (v) => (/[",;\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v));
const header = [
  "id", "nome", "nome_scientifico", "gruppo", "commestibilita",
  ...MESI.map((x) => `stagione_${x}`),
  "avvistamenti_gbif", ...MESI.map((x) => `gbif_${x}`),
  "boschi_idoneita_0_5_o_piu", "quota_min", "quota_ottimo_da", "quota_ottimo_a", "quota_max",
  "ph_min", "ph_ottimo_da", "ph_ottimo_a", "ph_max",
];
const lines = [header.join(",")];
for (const r of rows) {
  lines.push([
    r.id, r.nome, r.scientifico, r.gruppo, r.commestibilita,
    ...r.stagione, r.gbif.totale, ...r.gbif.mesi,
    r.boschi.map((b) => `${b.nome} ${b.valore}`).join("; "),
    ...(r.quota ?? ["", "", "", ""]), ...(r.ph ?? ["", "", "", ""]),
  ].map(q).join(","));
}
fs.mkdirSync(path.join(root, "docs/dati"), { recursive: true });
fs.writeFileSync(path.join(root, "docs/dati/specie.csv"), lines.join("\n") + "\n");

console.log(`${rows.length} specie, ${sightings.points.length} avvistamenti GBIF`);
