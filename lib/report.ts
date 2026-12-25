import type { KnownZone } from "./bestZones";
import { INDEX_CLASSES, indexClass, type Cells } from "./model";
import type { Species } from "./species";

// Report scaricabili della previsione mostrata sulla mappa (oggi o un giorno passato del simulatore):
// una pagina HTML da leggere, stampare o salvare in PDF, e un CSV con l'indice di ogni cella giorno per giorno.

export interface ReportInput {
  species: Species[];
  cells: Cells;
  /** Tutti i giorni del meteo e l'indice di "oggi" (o del giorno simulato). */
  dates: string[];
  todayIndex: number;
  /** Finestra della linea del tempo, in indici di `dates`, e giorno scelto (0 = from). */
  from: number;
  to: number;
  dayIdx: number;
  /** Indice di previsione, celle × giorni della finestra. */
  forecast: Float32Array;
  /** Pioggia media regionale per ogni giorno di `dates` (mm). */
  rain: number[];
  /** Zone documentate per le specie scelte, con buone condizioni nel giorno. */
  known: { documented: number; good: KnownZone[] };
  /** Celle che passano i filtri della mappa, celle × giorni della finestra (null = tutte), e i filtri in parole. */
  mask: Uint8Array | null;
  /** Le stesse celle senza il filtro sull'indice: su queste si contano superfici, classi e media. */
  landMask: Uint8Array | null;
  filters: string[];
  simulated: boolean;
  weatherSource: string;
  weatherNote?: string;
  cellAreaKm2: number;
  favorable: number;
}

const longIt = (iso: string) =>
  new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(iso + "T12:00:00Z"),
  );
const shortIt = (iso: string) =>
  new Intl.DateTimeFormat("it-IT", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(iso + "T12:00:00Z"));
const num = (v: number, digits = 0) => v.toLocaleString("it-IT", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Nome del file: fungoscopio-2025-10-12-simulazione.html */
export function reportName(r: ReportInput, ext: "html" | "csv") {
  return `fungoscopio-${r.dates[r.from + r.dayIdx]}${r.simulated ? "-simulazione" : ""}.${ext}`;
}

/** Una riga per cella: posizione, bosco, quota, pH e l'indice di ogni giorno della finestra. */
export function reportCsv(r: ReportInput): string {
  const { cells } = r;
  const span = r.to - r.from + 1;
  const days = r.dates.slice(r.from, r.to + 1);
  const head = ["h3", "lat", "lon", "bosco", "bosco_secondario", "quota_m", "ph", "copertura_bosco", ...(r.mask ? ["passa_filtri"] : []), ...days.map((d) => `indice_${d}`)];
  const lines = [head.join(",")];
  for (let i = 0; i < cells.n; i++) {
    const row: (string | number)[] = [
      cells.h3[i],
      cells.lat[i].toFixed(5),
      cells.lon[i].toFixed(5),
      cells.f1[i],
      cells.f2[i] ?? "",
      Math.round(cells.elev[i]),
      cells.ph[i].toFixed(1),
      cells.cover[i].toFixed(2),
      ...(r.mask ? [r.mask[i * span + r.dayIdx]] : []),
    ];
    for (let k = 0; k < span; k++) row.push(r.forecast[i * span + k].toFixed(3));
    lines.push(row.join(","));
  }
  return lines.join("\n") + "\n";
}

/** Pagina autonoma (stili compresi), leggibile anche senza connessione e stampabile. */
export function reportHtml(r: ReportInput): string {
  const { cells } = r;
  const span = r.to - r.from + 1;
  const day = r.dates[r.from + r.dayIdx];
  const at = (i: number) => r.forecast[i * span + r.dayIdx];
  const inLand = (i: number, k: number) => !r.landMask || r.landMask[i * span + k] === 1;

  // superficie per classe dell'indice nel giorno scelto
  const byClass = new Map<string, number>(INDEX_CLASSES.map((c) => [c.label, 0]));
  let sum = 0;
  let kept = 0;
  let onMap = 0;
  // superficie favorevole di ogni giorno della finestra
  const area = new Array<number>(span).fill(0);
  for (let i = 0; i < cells.n; i++) {
    for (let k = 0; k < span; k++) if (inLand(i, k) && r.forecast[i * span + k] >= r.favorable) area[k] += r.cellAreaKm2;
    if (!r.mask || r.mask[i * span + r.dayIdx] === 1) onMap++;
    if (!inLand(i, r.dayIdx)) continue;
    const v = at(i);
    kept++;
    sum += v;
    byClass.set(indexClass(v), byClass.get(indexClass(v))! + 1);
  }

  // grafico a barre: superficie favorevole e pioggia per giorno
  const W = 640, H = 150, bw = W / span;
  const aMax = Math.max(1, ...area);
  const rMax = Math.max(5, ...r.rain.slice(r.from, r.to + 1));
  const bars = Array.from({ length: span }, (_, k) => {
    const a = (area[k] / aMax) * (H - 30);
    const p = (r.rain[r.from + k] / rMax) * (H - 30);
    const x = k * bw;
    const sel = k === r.dayIdx;
    return `<rect x="${(x + bw * 0.15).toFixed(1)}" y="${(H - 18 - a).toFixed(1)}" width="${(bw * 0.4).toFixed(1)}" height="${a.toFixed(1)}" fill="${sel ? "#9b4a1c" : "#1f5a3b"}"/>`
      + `<rect x="${(x + bw * 0.55).toFixed(1)}" y="${(H - 18 - p).toFixed(1)}" width="${(bw * 0.3).toFixed(1)}" height="${p.toFixed(1)}" fill="#4a7fb5"/>`
      + (k % 2 === 0 || sel ? `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 4}" font-size="9" text-anchor="middle" fill="#4b5a50">${esc(r.dates[r.from + k].slice(8))}</text>` : "");
  }).join("");

  const days = Array.from({ length: span }, (_, k) => {
    const d = r.dates[r.from + k];
    const rel = r.from + k - r.todayIndex;
    const what = rel === 0 ? (r.simulated ? "giorno simulato" : "oggi") : rel < 0 ? `${-rel} gg prima` : r.simulated ? `${rel} gg dopo` : `previsione a ${rel} gg`;
    return `<tr${k === r.dayIdx ? ' class="sel"' : ""}><td>${esc(shortIt(d))}</td><td>${what}</td><td class="n">${num(area[k])}</td><td class="n">${num(r.rain[r.from + k], 1)}</td></tr>`;
  }).join("");

  const total = cells.n * r.cellAreaKm2;
  const classes = INDEX_CLASSES.map((c) => {
    const n = byClass.get(c.label)!;
    return `<tr><td>${c.label}</td><td class="n">≥ ${num(c.min * 100)}</td><td class="n">${num(n * r.cellAreaKm2)}</td><td class="n">${num((n / cells.n) * 100, 1)}%</td></tr>`;
  }).join("");

  const { documented, good } = r.known;
  const zoneRows = good.length
    ? good
        .map(
          ({ zone, mean, share }) =>
            `<tr><td>${esc(zone.name)}</td><td>${esc(zone.province)}</td><td class="n">${num(mean * 100)}</td><td class="n">${num(share * 100)}%</td><td>${zone.reliability}</td></tr>`,
        )
        .join("")
    : `<tr><td colspan="5">${documented ? `Nessuna delle ${documented} zone documentate per queste specie in questo mese ha buone condizioni in almeno metà delle celle.` : "Nessuna zona documentata per queste specie in questo mese."}</td></tr>`;

  const title = `${r.simulated ? "Simulazione" : "Previsione"} per ${longIt(day)}`;
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fungoscopio: ${esc(title)}</title>
<style>
  :root { color-scheme: light; }
  body { margin: 0; background: #f4f6f1; color: #17241b; font: 16px/1.6 Georgia, "Times New Roman", serif; }
  main { max-width: 46rem; margin: 0 auto; padding: 2rem 1.2rem 3rem; }
  h1 { font-size: 1.9rem; line-height: 1.2; margin: 0.2rem 0 0.4rem; }
  h2 { font-size: 1.25rem; margin: 2rem 0 0.5rem; }
  .sopra { font: 600 0.95rem system-ui, sans-serif; color: #1f5a3b; margin: 0; }
  .tenue { color: #4b5a50; }
  table { width: 100%; border-collapse: collapse; font: 0.92rem/1.45 system-ui, sans-serif; font-variant-numeric: tabular-nums; background: #fff; }
  th, td { padding: 0.4rem 0.6rem; border-bottom: 1px solid #d6ddd3; text-align: left; vertical-align: top; }
  th { color: #4b5a50; font-weight: 600; }
  td.n, th.n { text-align: right; white-space: nowrap; }
  tr.sel td { background: #f6ecd8; font-weight: 600; }
  svg { width: 100%; height: auto; background: #fff; border: 1px solid #d6ddd3; }
  .legenda { font: 0.85rem system-ui, sans-serif; color: #4b5a50; }
  .legenda i { display: inline-block; width: 0.8rem; height: 0.8rem; margin: 0 0.3rem 0 0.8rem; vertical-align: -0.1rem; }
  .avviso { margin-top: 2rem; padding: 0.8rem 1rem; background: #fff; border: 1px solid #d6ddd3; border-radius: 8px; }
  @media print { body { background: #fff; } main { padding: 0; } tr, svg { break-inside: avoid; } }
</style>
</head>
<body>
<main>
<p class="sopra">Fungoscopio, Piemonte</p>
<h1>${esc(title)}</h1>
<p class="tenue">${
    r.simulated
      ? "Previsione ricalcolata per quel giorno con il meteo dei 60 giorni prima e dei giorni dopo, più grezzo di quello della mappa di oggi."
      : "La previsione della mappa con il meteo di oggi e dei prossimi giorni."
  } Report creato il ${esc(new Date().toLocaleString("it-IT", { dateStyle: "long", timeStyle: "short" }))}.</p>

<h2>Specie</h2>
<p>${r.species.map((s) => `${esc(s.name)} (<i>${esc(s.scientific)}</i>)`).join(", ")}. L'indice di una cella va da 0 a 100 ed è il massimo fra le specie scelte; non è una percentuale di riuscita.</p>
${r.filters.length ? `<p><b>Filtri della mappa</b>: ${esc(r.filters.join("; "))}. Nel giorno scelto passano ${num(onMap * r.cellAreaKm2)} km². Quelli su territorio e meteo valgono anche per superfici, classi e zone conosciute; l'indice minimo solo per la mappa e per la colonna «passa_filtri» del CSV. La pioggia è la media di tutta la regione.</p>` : ""}

<h2>Il giorno scelto: ${esc(longIt(day))}</h2>
<p>Superficie favorevole (indice ≥ ${num(r.favorable * 100)}): <b>${num(area[r.dayIdx])} km²</b> su ${num(total)} km² di bosco e prato. Indice medio delle celle considerate: ${kept ? num((sum / kept) * 100, 1) : "–"}.</p>
<table>
<thead><tr><th>Classe</th><th class="n">Indice</th><th class="n">km²</th><th class="n">Celle</th></tr></thead>
<tbody>${classes}</tbody>
</table>

<h2>Giorno per giorno</h2>
<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Superficie favorevole e pioggia media per giorno">${bars}</svg>
<p class="legenda"><i style="background:#1f5a3b"></i>km² favorevoli<i style="background:#9b4a1c"></i>giorno scelto<i style="background:#4a7fb5"></i>pioggia media (mm)</p>
<table>
<thead><tr><th>Giorno</th><th></th><th class="n">km² favorevoli</th><th class="n">Pioggia media (mm)</th></tr></thead>
<tbody>${days}</tbody>
</table>

<h2>Zone conosciute con buone condizioni</h2>
<p class="tenue">Zone che riviste, stampa locale e parchi citano per le specie scelte in questo mese, dove le condizioni sono buone in almeno metà delle celle entro circa 2 km.</p>
<table>
<thead><tr><th>Zona</th><th>Prov.</th><th class="n">Indice medio</th><th class="n">Parte favorevole</th><th>Fonti: affidabilità</th></tr></thead>
<tbody>${zoneRows}</tbody>
</table>

<h2>Dati e metodo</h2>
<p>Meteo: ${esc(r.weatherSource)}.${r.simulated ? " La mappa di oggi usa invece ICON-2I a 2 km dove c'è: il simulatore è più grezzo." : ""}${r.weatherNote ? ` ${esc(r.weatherNote)}` : ""}
Indice = (habitat × stagione × meteo)^0,8, per ${num(cells.n)} celle di circa ${num(r.cellAreaKm2, 2)} km². Il metodo è descritto in
<a href="https://scozzadroid-cpu.github.io/Fungoscopio/METODO.html">scozzadroid-cpu.github.io/Fungoscopio</a>.</p>
<p class="avviso"><b>L'indice è sperimentale e non garantisce i funghi.</b> Prima di mangiarli falli controllare all'ispettorato
micologico dell'ASL. In caso di malessere dopo aver mangiato funghi chiama il 112.</p>
</main>
</body>
</html>
`;
}

/** Fa scaricare un testo come file. */
export function downloadText(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
