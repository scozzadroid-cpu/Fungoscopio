"use client";

import { todayInRome } from "@/lib/weatherFallback";
import { useDialog } from "./useLayer";

const PORCINI = [
  {
    t: "Quando",
    d: "Di solito 12–20 giorni dopo la pioggia principale; le nascite più abbondanti verso il 15°–20° giorno. Dalla comparsa al degrado passano 10–12 giorni, poi la stessa fungaia può ripartire dopo circa 20 giorni.",
    src: "https://funghimagazine.it/nuovo-boom-di-porcini/",
  },
  {
    t: "Che pioggia",
    d: "Piogge moderate e ripetute (pochi mm al giorno per 3–6 giorni) valgono più di un acquazzone da 50 mm, che bagna in fretta e male il terreno. Se dopo la pioggia tira vento secco, il terreno si asciuga prima.",
    src: "https://funghimagazine.it/nuovo-boom-di-porcini/",
  },
  {
    t: "Temperatura",
    d: "Per il porcino d'autunno le massime devono restare sotto i 20–22 °C; il porcino rosso ama il fresco, intorno ai 15 °C. Un calo termico dopo la perturbazione aiuta.",
    src: "https://funghimagazine.it/nuovo-boom-di-porcini/",
  },
  {
    t: "Versanti",
    d: "Con caldo o siccità cerca a nord, nord-est o nord-ovest; con troppa pioggia o freddo, a sud e sud-ovest. In primavera i primi porcini escono allo sbocco delle valli, 500–800 m, sotto castagno e faggio.",
    src: "https://www.funghiitaliani.it/rivista/main/consigli.htm",
  },
  {
    t: "Dove guardare",
    d: "Margini del bosco, radure, pendii che drenano bene, piccoli fossi umidi. Sopra i 1500 m margini con mirtillo, erba alta e muschio; le abetine con betulla rendono molto. In Appennino il sorbo montano è un buon indizio.",
    src: "https://www.liberoquotidiano.it/news/scienze-tech/alimentazione-e-benessere/49074421/funghi-anno-oro-alcuni-semplici-trucchi-trovarli/",
  },
  {
    t: "Funghi spia",
    d: "Amanita muscaria, Laccaria amethystina, Russula virescens e Leccinum aurantiacum sono spesso nei paraggi, ma nessun fungo indica con certezza la presenza dei porcini.",
    src: "https://funghimagazine.it/le-spie-dei-porcini-il-fungo-spia/",
  },
  {
    t: "Come muoversi",
    d: "Cammina piano, cerca un'ombra o una gobba nel terreno; quando ne trovi uno perlustra i metri intorno. Scarponi, telefono carico e traccia GPS.",
    src: "https://www.liberoquotidiano.it/news/scienze-tech/alimentazione-e-benessere/49074421/funghi-anno-oro-alcuni-semplici-trucchi-trovarli/",
  },
];

const GIALLARELLE = [
  {
    t: "Dove",
    d: "Castagno, faggio e conifere su suoli acidi e muschiosi. Tra 400 e 800 m è la specie tipica; a 800–1200 m fruttifica in estate e inizio autunno; sopra i 1500 m cresce tra i muschi.",
    src: "https://funghimagazine.it/cantharellus-genere-galletti/",
  },
  {
    t: "Quando",
    d: "Nei boschi collinari la stagione può partire a fine maggio, a 900–1200 m da luglio; sulle Alpi a fine agosto si trova a 1000–1700 m. Compare qualche giorno dopo piogge prolungate e dura settimane se il suolo resta umido.",
    src: "https://funghimagazine.it/cantharellus-genere-galletti/",
  },
  {
    t: "Attenzione",
    d: "Il falso finferlo (Hygrophoropsis aurantiaca) ha lamelle vere che si staccano col dito e cresce su legno o aghi; l'Omphalotus olearius, velenoso, cresce su ceppi e radici, quasi sempre a cespi ma a volte isolato.",
    src: "https://funghimagazine.it/hygrophoropsis-aurantiaca-attenti-al-falso-finferlo/",
  },
];

/**
 * Calendario regionale dei tartufi (L.R. 16/2008 art. 11, DGR del 29/04/2024, valido dal 1° settembre 2024): periodi
 * [inizio, fine] come "MM-GG", anche a cavallo d'anno. In maggio e in settembre la raccolta è vietata per tutte le specie.
 */
const TRUFFLES: { name: string; sci: string; periods: [string, string][] }[] = [
  { name: "Tartufo bianco, trìfola", sci: "Tuber magnatum", periods: [["10-01", "01-31"]] },
  { name: "Nero pregiato", sci: "Tuber melanosporum", periods: [["12-15", "03-15"]] },
  { name: "Nero d'inverno, trifola nera", sci: "Tuber brumale", periods: [["12-15", "03-15"]] },
  { name: "Moscato", sci: "Tuber brumale var. moschatum", periods: [["12-15", "03-15"]] },
  { name: "Scorzone", sci: "Tuber aestivum", periods: [["06-01", "08-31"], ["10-01", "11-30"]] },
  { name: "Uncinato", sci: "Tuber uncinatum", periods: [["10-01", "12-31"]] },
  { name: "Nero liscio", sci: "Tuber macrosporum", periods: [["10-01", "12-31"]] },
  { name: "Nero ordinario, di Bagnoli", sci: "Tuber mesentericum", periods: [["10-01", "01-31"]] },
  { name: "Bianchetto, marzuolo", sci: "Tuber borchii (T. albidum)", periods: [["01-15", "04-30"]] },
];

const MONTHS_IT = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const dayLabel = (md: string) => `${Number(md.slice(3))} ${MONTHS_IT[Number(md.slice(0, 2)) - 1]}`;
const inPeriod = (md: string, [a, b]: [string, string]) => (a <= b ? md >= a && md <= b : md >= a || md <= b);

function Truffles() {
  const md = todayInRome().slice(5);
  return (
    <>
      <ul className="truffles">
        {TRUFFLES.map((t) => {
          const open = t.periods.some((p) => inPeriod(md, p));
          return (
            <li key={t.sci}>
              <span>
                <b>{t.name}</b> <i>{t.sci}</i>
                <small>{t.periods.map(([a, b]) => `${dayLabel(a)} – ${dayLabel(b)}`).join("; ")}</small>
              </span>
              <span className={`badge ${open ? "badge-good" : "badge-off"}`}>{open ? "aperta oggi" : "chiusa"}</span>
            </li>
          );
        })}
      </ul>
      <ul className="bullets">
        <li>
          Serve il <b>tesserino</b>: esame di idoneità in provincia, vale 5 anni in tutta Italia, più la tassa regionale di 160 € l&apos;anno.
          Si cerca solo con un <b>cane addestrato</b>, scavando col vanghetto soltanto dove ha iniziato il cane, e la buca va richiusa.
        </li>
        <li>
          Al massimo 2 kg al giorno a persona; vietati i tartufi immaturi e la raccolta nelle tartufaie controllate o coltivate, segnalate
          da tabelle. Sanzioni da 516 a 2.582 €. In Piemonte si può cercare anche di notte.
        </li>
        <li>
          Non sono sulla mappa: crescono sottoterra e la loro produzione dipende dalle piogge e dal caldo dell&apos;estate, non dalla pioggia dei
          giorni prima. Le zone adatte sono nelle{" "}
          <a
            href="https://www.regione.piemonte.it/web/temi/ambiente-territorio/foreste/alberi-arboricoltura/nuove-carte-patrimonio-tartufigeno-regionale"
            target="_blank"
            rel="noreferrer"
          >
            carte ufficiali della Regione e dell&apos;IPLA (2025)
          </a>
          .
        </li>
      </ul>
      <p className="fineprint">
        Fonti:{" "}
        <a href="https://www.regione.piemonte.it/web/media/5629/download" target="_blank" rel="noreferrer">
          calendario regionale
        </a>{" "}
        e{" "}
        <a
          href="http://arianna.cr.piemonte.it/iterlegcoordweb/dettaglioLegge.do?urnLegge=urn:nir:regione.piemonte:legge:2008;16&tornaIndietro=true"
          target="_blank"
          rel="noreferrer"
        >
          L.R. 16/2008
        </a>
        . In maggio e in settembre la raccolta è chiusa per tutte le specie. Le regole cambiano: verifica sempre prima di andare.
      </p>
    </>
  );
}

export default function TipsSheet({ onClose }: { onClose: () => void }) {
  const dialog = useDialog(onClose);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <article {...dialog} className="sheet glass" onClick={(e) => e.stopPropagation()} aria-label="Come cercarli">
        <header className="sheet-head">
          <div>
            <h2>Come cercarli</h2>
            <div className="cell-sub">Dai cercatori e dalle riviste di settore</div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Chiudi">
            ×
          </button>
        </header>

        <section>
          <h3>Porcini</h3>
          <TipList items={PORCINI} />
        </section>
        <section>
          <h3>Giallarelle</h3>
          <TipList items={GIALLARELLE} />
        </section>
        <section>
          <h3>Tartufi</h3>
          <Truffles />
        </section>
        <section>
          <h3>Folklore</h3>
          <p className="lead small-lead">
            Molti cercatori credono che i porcini seguano la luna: il ciclo di 15–20 giorni tra una buttata e l&apos;altra coincide spesso
            con la lunazione, ma non ne dipende.
          </p>
        </section>
        <section>
          <h3>Etica e sicurezza</h3>
          <ul className="bullets">
            <li>Cestino rigido e aerato, niente plastica né rastrelli (obblighi di legge); pulisci sommariamente sul posto.</li>
            <li>Non distruggere i funghi che non raccogli e non divulgare le fungaie.</li>
            <li>
              In Piemonte nel 2025 i soccorsi sono intervenuti per 66 cercatori: parti presto, avvisa qualcuno, resta su terreno che
              conosci. In emergenza chiama il 112.
            </li>
            <li>Fai controllare il raccolto, gratis, all&apos;ispettorato micologico dell&apos;ASL.</li>
          </ul>
        </section>
      </article>
    </div>
  );
}

function TipList({ items }: { items: { t: string; d: string; src: string }[] }) {
  return (
    <dl className="tips">
      {items.map((i) => (
        <div key={i.t}>
          <dt>{i.t}</dt>
          <dd>
            {i.d}{" "}
            <a href={i.src} target="_blank" rel="noreferrer" className="src">
              fonte
            </a>
          </dd>
        </div>
      ))}
    </dl>
  );
}
