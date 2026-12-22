import type { Edibility, SyndromeId } from "./edibility";
import type { PairTest } from "./fieldtests";
import type { Species, SpeciesGroupId } from "./species";
import PHOTOS from "./lookalike-photos.json";

export interface Photo {
  src: string;
  /** "insieme": il fungo intero; "sotto": il carattere decisivo (pori, lamelle, carne al taglio) */
  view: "insieme" | "sotto";
  /** Didascalia al posto di "Intero" / "Il dettaglio" (foto di approfondimento di una scheda). */
  label?: string;
  alt: string;
  width: number;
  height: number;
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
}

export interface Mushroom {
  /** chiave della carta d'identità, della scheda e, se non c'è `photo`, delle foto in lookalike-photos.json */
  slug: string;
  /** chiave delle foto quando si confonde uno stadio o una specie particolare (l'uovo chiuso della tignosa verdognola) */
  photo?: string;
  name: string;
  scientific: string;
  edibility: Edibility;
  syndrome?: SyndromeId;
}

export interface LookalikePair {
  id: string;
  group: SpeciesGroupId;
  edible: Mushroom;
  lookalike: Mushroom;
  /** il controllo più rapido sul campo */
  quick: string;
  /** le prove da fare, in ordine: prima quelle che escludono il sosia più pericoloso */
  tests: PairTest[];
  /** quando le prove ingannano: funghi giovani, vecchi, bagnati, parti rimaste nel terreno */
  traps: string[];
  traits: { label: string; edible: string; lookalike: string }[];
  /** cosa succede se lo si confonde */
  risk: string;
}

export const photosOf = (slug: string): Photo[] => (PHOTOS as Record<string, Photo[]>)[slug] ?? [];

/** Le foto di un fungo in una coppia. */
export const pairPhotosOf = (m: Mushroom): Photo[] => photosOf(m.photo ?? m.slug);

/**
 * Foto di un sosia della scheda di una specie: la chiave indicata o il nome scientifico (prima della parentesi)
 * in minuscolo con i trattini, come le chiavi di lookalike-photos.json.
 */
export function lookalikePhoto(l: Species["lookalikes"][number]): { thumb: string; full: Photo } | null {
  const slug = l.photo ?? l.name.replace(/\s*\(.*\)$/, "").trim().toLowerCase().replace(/\s+/g, "-");
  const all = photosOf(slug);
  const full = all.find((x) => x.view === "insieme") ?? all[0];
  return full ? { thumb: `/img/sosia/mini/${slug}.jpg`, full } : null;
}

/** Miniatura quadrata della foto "insieme" (scripts/make-thumbs.mjs) e il credito da mostrare con lei. */
export function thumbOf(slug: string): { src: string; credit: string } | null {
  const all = photosOf(slug);
  const p = all.find((x) => x.view === "insieme") ?? all[0];
  return p ? { src: `/img/sosia/mini/${slug}.jpg`, credit: `Foto: ${p.author} (${p.license})` } : null;
}

/**
 * Sosia mortali di una specie che qualcuno raccoglie (da mangiare o, come la semilanceata, per
 * l'effetto allucinogeno), dalle coppie dei falsi amici e dai sosia della scheda (nome scientifico,
 * senza il nome comune tra parentesi). Vuoto per i funghi tossici.
 */
export function deadlyLookalikes(sp: Species): string[] {
  if (sp.edibility !== "commestibile" && sp.edibility !== "tossico da crudo" && sp.edibility !== "allucinogeno") return [];
  const names = sp.lookalikes.filter((l) => l.edibility === "mortale").map((l) => l.name.replace(/\s*\(.*\)$/, ""));
  for (const p of LOOKALIKE_PAIRS)
    if (p.edible.slug === sp.id && p.lookalike.edibility === "mortale" && !names.some((n) => n.includes(p.lookalike.scientific)))
      names.push(p.lookalike.scientific);
  return names;
}

const PORCINO: Mushroom = { slug: "boletus-edulis", name: "Porcino", scientific: "Boletus edulis", edibility: "commestibile" };
const PORCINO_NERO: Mushroom = { slug: "boletus-aereus", name: "Porcino nero", scientific: "Boletus aereus", edibility: "commestibile" };
const GIALLARELLA: Mushroom = { slug: "cantharellus-cibarius", name: "Giallarella", scientific: "Cantharellus cibarius", edibility: "commestibile" };
const OVOLO: Mushroom = { slug: "amanita-caesarea", name: "Ovolo buono", scientific: "Amanita caesarea", edibility: "commestibile" };
const FALLOIDE: Mushroom = { slug: "amanita-phalloides", name: "Tignosa verdognola", scientific: "Amanita phalloides", edibility: "mortale", syndrome: "falloidea" };
const CHIODINO: Mushroom = { slug: "armillaria-mellea", name: "Chiodino", scientific: "Armillaria mellea", edibility: "tossico da crudo", syndrome: "gastrointestinale" };
const PRATAIOLO: Mushroom = { slug: "agaricus-campestris", name: "Prataiolo", scientific: "Agaricus campestris", edibility: "commestibile" };
const SPUGNOLA: Mushroom = { slug: "morchella-esculenta", name: "Spugnola", scientific: "Morchella esculenta", edibility: "tossico da crudo", syndrome: "gastrointestinale" };
const FIELE: Mushroom = { slug: "tylopilus-felleus", name: "Porcino amaro", scientific: "Tylopilus felleus", edibility: "non commestibile" };
const SATANA: Mushroom = { slug: "rubroboletus-satanas", name: "Boleto satana", scientific: "Rubroboletus satanas", edibility: "tossico", syndrome: "gastrointestinale" };
const FALSO_GALLINACCIO: Mushroom = { slug: "hygrophoropsis-aurantiaca", name: "Falso gallinaccio", scientific: "Hygrophoropsis aurantiaca", edibility: "non commestibile" };
const OLIVO: Mushroom = { slug: "omphalotus-olearius", name: "Fungo dell'olivo", scientific: "Omphalotus olearius", edibility: "tossico", syndrome: "gastrointestinale" };
const SEMILANCEATA: Mushroom = { slug: "psilocybe-semilanceata", name: "Semilanceata", scientific: "Psilocybe semilanceata", edibility: "allucinogeno", syndrome: "psilocibinica" };
const CORTINARIO: Mushroom = { slug: "cortinarius-rubellus", name: "Cortinario rossiccio", scientific: "Cortinarius rubellus", edibility: "mortale", syndrome: "orellanica" };

const PRUGNOLO_BASTARDO: Mushroom = { slug: "clitopilus-prunulus", name: "Prugnolo bastardo", scientific: "Clitopilus prunulus", edibility: "commestibile" };

const PORI_PORCINO = "Bianchi, poi gialli e infine verde oliva";

export const LOOKALIKE_PAIRS: LookalikePair[] = [
  {
    id: "porcino-fiele",
    group: "porcini",
    edible: PORCINO,
    lookalike: { slug: "tylopilus-felleus", name: "Porcino amaro", scientific: "Tylopilus felleus", edibility: "non commestibile" },
    quick:
      "Gira il fungo: nel porcino amaro i pori diventano presto rosa e il reticolo del gambo è bruno scuro, a maglie larghe. Nel porcino il reticolo è fine e chiaro.",
    tests: [
      {
        test: "gambo",
        do: "Guarda il reticolo del gambo, la rete di linee in rilievo, soprattutto in alto.",
        edible: "Fine, a maglie strette, bianco o chiaro.",
        lookalike: "Grossolano, a maglie larghe, bruno scuro su fondo chiaro o ocra.",
        weight: "decisiva",
      },
      {
        test: "sapore",
        do: "Tocca con la punta della lingua un pezzetto di carne o di pori, poi sputa.",
        edible: "Dolce, di nocciola.",
        lookalike: "Amarissimo, subito.",
        weight: "decisiva",
      },
      {
        test: "sotto",
        do: "Gira il fungo e guarda il colore dei pori.",
        edible: "Bianchi, poi gialli e verde oliva.",
        lookalike: "Bianchi nei giovani, poi rosa carne o rosa sporco.",
        weight: "conferma",
      },
      {
        test: "sporata",
        do: "Lascia il cappello sui pori, su carta bianca, per 6–12 ore.",
        edible: "Bruno oliva.",
        lookalike: "Rosa brunastro.",
        weight: "conferma",
      },
    ],
    traps: [
      "Il porcino amaro giovane ha i pori bianchi come il porcino: guarda sempre il reticolo, non solo i pori.",
      "Col secco il reticolo è meno evidente; il porcino estivo (B. reticulatus) ha un reticolo brunastro su tutto il gambo, ma fine e chiaro.",
      "L'amaro non sparisce con la cottura: un solo esemplare rovina il piatto.",
    ],
    traits: [
      { label: "Pori", edible: PORI_PORCINO, lookalike: "Bianchi nei giovani, poi rosa carne" },
      { label: "Reticolo del gambo", edible: "Fine, bianco o chiaro, soprattutto in alto", lookalike: "Grossolano, a maglie larghe, bruno scuro su fondo chiaro" },
      { label: "Carne", edible: "Bianca, immutabile, sapore dolce", lookalike: "Bianca, immutabile, sapore amarissimo" },
      { label: "Habitat", edible: "Latifoglie e conifere", lookalike: "Conifere e latifoglie (faggio, quercia, castagno) su suoli acidi, spesso vicino alle ceppaie" },
    ],
    risk: "Non è velenoso, ma basta un esemplare a rendere amaro tutto il piatto.",
  },
  {
    id: "porcino-nero-satana",
    group: "porcini",
    edible: PORCINO_NERO,
    lookalike: { slug: "rubroboletus-satanas", name: "Boleto satana", scientific: "Rubroboletus satanas", edibility: "tossico", syndrome: "gastrointestinale" },
    quick:
      "Un porcino non ha mai pori rossi né gambo rosso. Il boleto satana ha cappello biancastro, pori rossi, gambo panciuto rosso e carne che al taglio vira all'azzurro.",
    tests: [
      {
        test: "sotto",
        do: "Gira il fungo e guarda i pori.",
        edible: "Bianchi, poi giallo-verdastri: mai rossi.",
        lookalike: "Da arancio a rosso sangue (gialli solo nei giovanissimi); al tocco virano al blu.",
        weight: "decisiva",
      },
      {
        test: "gambo",
        do: "Guarda il colore del gambo e del suo reticolo.",
        edible: "Bruno chiaro o nocciola, reticolo fine dello stesso colore.",
        lookalike: "Molto panciuto, giallo in alto, rosso al centro e in basso, con reticolo rosso.",
        weight: "decisiva",
      },
      {
        test: "taglio",
        do: "Taglia a metà per il lungo e aspetta un minuto guardando la carne sopra i tubuli.",
        edible: "Bianca, non cambia.",
        lookalike: "Biancastra o giallina, vira lentamente all'azzurro pallido, soprattutto nel cappello.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda il colore del cappello.",
        edible: "Bruno scuro, quasi nero, vellutato.",
        lookalike: "Bianco gesso, grigio o grigio oliva.",
        weight: "conferma",
      },
      {
        test: "odore",
        do: "Annusa la carne tagliata.",
        edible: "Gradevole.",
        lookalike: "Sgradevole, di carogna negli esemplari vecchi.",
        weight: "indizio",
      },
    ],
    traps: [
      "Il blu del satana è lento e pallido: non aspettarti il blu istantaneo del boleto dal piede rosso.",
      "Altri boleti a pori rossi (Suillellus luridus, Rubroboletus rhodoxanthus, R. legaliae) cambiano i dettagli ma non la regola: un porcino non ha mai pori rossi né gambo rosso.",
      "Non serve assaggiare: il satana dà vomito violento anche in piccole dosi.",
    ],
    traits: [
      { label: "Cappello", edible: "Bruno scuro, quasi nero, vellutato", lookalike: "Biancastro, grigio gesso o grigio oliva" },
      { label: "Pori", edible: "Bianchi, poi giallo-verdastri", lookalike: "Gialli nei giovanissimi, poi da arancio a rosso sangue" },
      {
        label: "Gambo",
        edible: "Panciuto, bruno chiaro, reticolo fine dello stesso colore",
        lookalike: "Molto panciuto, rosso al centro e in basso con reticolo rosso, giallo in alto",
      },
      { label: "Carne al taglio", edible: "Bianca, non cambia colore", lookalike: "Biancastra, vira lentamente all'azzurro" },
      { label: "Odore", edible: "Gradevole", lookalike: "Sgradevole, di carogna negli esemplari vecchi" },
      { label: "Habitat", edible: "Castagno, querce e faggio su suoli acidi", lookalike: "Querce, faggio e tiglio su suoli calcarei e caldi, in estate" },
    ],
    risk: "Provoca una sindrome gastrointestinale violenta, soprattutto se poco cotto.",
  },
  {
    id: "porcino-piede-rosso",
    group: "porcini",
    edible: PORCINO,
    lookalike: { slug: "neoboletus-erythropus", name: "Boleto dal piede rosso", scientific: "Neoboletus erythropus", edibility: "tossico da crudo", syndrome: "gastrointestinale" },
    quick: "Premi i pori o taglia il gambo: nel boleto dal piede rosso la carne diventa blu intenso in un attimo. Il porcino resta bianco.",
    tests: [
      {
        test: "taglio",
        do: "Premi i pori con un dito o taglia il gambo a metà.",
        edible: "Carne bianca, non cambia.",
        lookalike: "Carne gialla che diventa blu scuro in 1–2 secondi.",
        weight: "decisiva",
      },
      {
        test: "sotto",
        do: "Gira il fungo e guarda i pori.",
        edible: "Bianchi, poi gialli e verde oliva.",
        lookalike: "Rossi o arancio fin da giovani.",
        weight: "decisiva",
      },
      {
        test: "gambo",
        do: "Guarda da vicino la superficie del gambo.",
        edible: "Chiaro, con un reticolo bianco in rilievo.",
        lookalike: "Giallo fitto di puntini rossi, senza reticolo.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Tocca il cappello.",
        edible: "Bruno nocciola, liscio, un po' untuoso da bagnato.",
        lookalike: "Bruno scuro, vellutato e opaco.",
        weight: "indizio",
      },
    ],
    traps: [
      "Il blu istantaneo dice solo «non è un porcino»: lo fanno anche boleti commestibili (Imleria badia, Xerocomus) e altri da evitare.",
      "Negli esemplari vecchi o lavati dalla pioggia i pori del piede rosso sbiadiscono in arancio-bruno: conta il taglio.",
      "Sotto la pellicola del porcino la carne può essere appena rosata: è normale, non è un viraggio blu.",
    ],
    traits: [
      { label: "Cappello", edible: "Bruno nocciola, liscio", lookalike: "Bruno scuro, vellutato, opaco" },
      { label: "Pori", edible: PORI_PORCINO, lookalike: "Rosso sangue o arancio fin da giovane" },
      { label: "Gambo", edible: "Chiaro con reticolo bianco", lookalike: "Giallo fitto di puntini rossi, senza reticolo" },
      { label: "Carne al taglio", edible: "Bianca, immutabile", lookalike: "Gialla, vira subito al blu scuro" },
      { label: "Habitat", edible: "Latifoglie e conifere", lookalike: "Faggete e abetine su suoli acidi, spesso accanto ai porcini" },
    ],
    risk: "Si mangia solo dopo una lunga cottura: crudo o poco cotto è tossico. Chi non è esperto lo lasci nel bosco.",
  },
  {
    id: "porcino-calopode",
    group: "porcini",
    edible: PORCINO,
    lookalike: { slug: "caloboletus-calopus", name: "Boleto calopode", scientific: "Caloboletus calopus", edibility: "non commestibile" },
    quick: "Pori giallo limone fin da giovane e gambo rosso carminio: il porcino non ha mai il gambo rosso. La carne vira al blu ed è amarissima.",
    tests: [
      {
        test: "gambo",
        do: "Guarda il colore del gambo dalla base alla cima.",
        edible: "Chiaro, bianco o nocciola, mai rosso.",
        lookalike: "Giallo in alto, rosso carminio in basso, con reticolo chiaro in alto.",
        weight: "decisiva",
      },
      {
        test: "sotto",
        do: "Gira il fungo e premi i pori.",
        edible: "Bianchi, poi gialli e verde oliva; non virano.",
        lookalike: "Giallo limone fin da giovani; al tocco virano al blu.",
        weight: "decisiva",
      },
      {
        test: "taglio",
        do: "Taglia il fungo a metà per il lungo.",
        edible: "Bianca, immutabile.",
        lookalike: "Biancastra o crema, vira al blu chiaro.",
        weight: "conferma",
      },
      {
        test: "sapore",
        do: "Tocca con la punta della lingua un pezzetto di carne e sputa.",
        edible: "Dolce.",
        lookalike: "Amarissimo.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda il colore del cappello.",
        edible: "Bruno nocciola.",
        lookalike: "Grigio chiaro, beige o grigio oliva, asciutto, spesso screpolato.",
        weight: "indizio",
      },
    ],
    traps: [
      "Negli esemplari vecchi il rosso del gambo può ridursi alla base o sbiadire: guarda anche i pori gialli e il blu al taglio.",
      "Caloboletus radicans, amaro come il calopode, ha il gambo giallo senza rosso e radicante: pori gialli e blu al taglio bastano a dire che non è un porcino.",
    ],
    traits: [
      { label: "Cappello", edible: "Bruno nocciola", lookalike: "Grigio chiaro, beige o grigio oliva, asciutto" },
      { label: "Pori", edible: PORI_PORCINO, lookalike: "Giallo limone, al tocco virano al blu" },
      { label: "Gambo", edible: "Chiaro con reticolo bianco", lookalike: "Giallo in alto, rosso carminio in basso, con reticolo chiaro" },
      { label: "Carne", edible: "Bianca, immutabile, dolce", lookalike: "Biancastra, vira al blu, amarissima" },
      { label: "Habitat", edible: "Latifoglie e conifere", lookalike: "Conifere e faggio in montagna, su suoli acidi" },
    ],
    risk: "È amarissimo e può dare lievi disturbi gastrointestinali: in Piemonte, nel 2025, ha intossicato due persone.",
  },
  {
    id: "estivo-satana",
    group: "porcini",
    edible: { slug: "boletus-reticulatus", name: "Porcino estivo", scientific: "Boletus reticulatus", edibility: "commestibile" },
    lookalike: SATANA,
    quick:
      "Gira il fungo: il porcino estivo ha pori bianchi, poi gialli e verdastri, e un gambo chiaro con un reticolo fine. Il boleto satana ha pori rossi, un gambo rosso con il reticolo rosso e la carne che al taglio vira lentamente all'azzurro.",
    tests: [
      {
        test: "sotto",
        do: "Gira il fungo e guarda i pori.",
        edible: "Bianchi, poi gialli e verde oliva; non virano.",
        lookalike: "Rossi o arancio-rossi; al tocco virano al blu.",
        weight: "decisiva",
      },
      {
        test: "gambo",
        do: "Guarda colore del gambo e del reticolo.",
        edible: "Nocciola, reticolo chiaro fino alla base.",
        lookalike: "Panciuto, giallo in alto e rosso in basso, con reticolo rosso.",
        weight: "decisiva",
      },
      {
        test: "taglio",
        do: "Taglia a metà e aspetta un minuto.",
        edible: "Bianca, immutabile.",
        lookalike: "Vira lentamente all'azzurro pallido.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda il colore del cappello.",
        edible: "Bruno chiaro, vellutato, spesso screpolato col secco.",
        lookalike: "Bianco gesso o grigiastro.",
        weight: "indizio",
      },
    ],
    traps: [
      "Il cappello del porcino estivo schiarito e screpolato dal secco può sembrare quello biancastro del satana: guarda sempre pori e gambo.",
      "Crescono negli stessi querceti caldi e nello stesso periodo: l'habitat non aiuta.",
      "Nei giovanissimi i pori del satana possono essere ancora gialli: il gambo rosso li tradisce.",
    ],
    traits: [
      { label: "Cappello", edible: "Bruno chiaro, asciutto e vellutato, spesso screpolato col secco", lookalike: "Bianco gesso o grigiastro, asciutto" },
      { label: "Pori", edible: "Bianchi, poi gialli e verde oliva; non virano", lookalike: "Rossi o arancio-rossi; al tocco virano al blu" },
      { label: "Gambo", edible: "Nocciola, con un reticolo chiaro fino alla base", lookalike: "Panciuto, giallo in alto e rosso in basso, con reticolo rosso" },
      { label: "Carne", edible: "Bianca, immutabile, odore gradevole", lookalike: "Biancastra, vira lentamente all'azzurro; odore sgradevole da vecchio" },
      { label: "Habitat", edible: "Querceti, castagneti e faggete, da maggio a settembre", lookalike: "Querceti caldi su suolo calcareo, in estate" },
    ],
    risk: "Il boleto satana provoca vomito e diarrea violenti poche ore dopo il pasto, anche cotto.",
  },
  {
    id: "estivo-lurido",
    group: "porcini",
    edible: { slug: "boletus-reticulatus", name: "Porcino estivo", scientific: "Boletus reticulatus", edibility: "commestibile" },
    lookalike: { slug: "suillellus-luridus", name: "Boleto lurido", scientific: "Suillellus luridus", edibility: "tossico da crudo", syndrome: "gastrointestinale" },
    quick:
      "Gira il fungo e taglialo: il boleto lurido ha i pori arancio-rossi, una rete rossa sul gambo e la carne che al taglio diventa subito blu. Nel porcino estivo pori, gambo e carne non sono mai né rossi né blu.",
    tests: [
      {
        test: "sotto",
        do: "Gira il fungo e guarda i pori, i forellini della spugna sotto il cappello.",
        edible: "Bianchi, poi gialli e verdastri; premuti non cambiano.",
        lookalike: "Arancio o rossi, gialli solo nei giovanissimi; premuti diventano blu.",
        weight: "decisiva",
      },
      {
        test: "taglio",
        do: "Taglia il fungo a metà per il lungo e guarda subito la carne.",
        edible: "Bianca, non cambia.",
        lookalike: "Gialla, diventa blu in pochi istanti; rosso vino alla base del gambo.",
        weight: "decisiva",
      },
      {
        test: "gambo",
        do: "Guarda il reticolo, la rete di linee in rilievo sul gambo.",
        edible: "Fine, bianco o brunastro, su tutto il gambo.",
        lookalike: "Rosso o rosso-arancio, su fondo giallo.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda il colore del cappello e premilo.",
        edible: "Bruno chiaro, asciutto, spesso screpolato; non cambia colore.",
        lookalike: "Da giallo oliva a ocra o rossiccio; premuto diventa blu.",
        weight: "indizio",
      },
    ],
    traps: [
      "Nei giovanissimi i pori del boleto lurido sono ancora gialli: guarda anche la rete rossa del gambo e taglia il fungo.",
      "Il colore del cappello del boleto lurido cambia moltissimo, dal giallo al rosso: non basarti su quello.",
      "Riconosciuto un boleto a pori rossi, resta il dubbio su quale sia: il boleto satana, per esempio, può far male anche cotto.",
    ],
    traits: [
      { label: "Cappello", edible: "Bruno chiaro, asciutto, spesso screpolato", lookalike: "Giallo oliva, ocra o rossiccio, vellutato da giovane" },
      { label: "Pori", edible: "Bianchi, poi gialli e verdastri; non virano", lookalike: "Arancio-rossi; al tocco virano al blu" },
      { label: "Gambo", edible: "Biancastro o nocciola, con un reticolo fine", lookalike: "Giallo con una rete rossa" },
      { label: "Carne", edible: "Bianca, immutabile", lookalike: "Gialla, subito blu; rosso vino alla base del gambo" },
      { label: "Habitat", edible: "Querce, faggi, castagni, noccioli", lookalike: "Latifoglie, soprattutto su suolo calcareo; anche parchi e giardini" },
    ],
    risk: "Crudo o poco cotto dà vomito e diarrea. In Piemonte è tra le specie trovate nelle intossicazioni del 2018–2020. La cottura non risolve lo scambio: chi non distingue bene i boleti a pori rossi li lasci tutti nel bosco.",
  },
  {
    id: "porcino-nero-rhodoxanthus",
    group: "porcini",
    edible: PORCINO_NERO,
    lookalike: {
      slug: "rubroboletus-rhodoxanthus",
      name: "Boletus rhodoxanthus",
      scientific: "Rubroboletus rhodoxanthus",
      edibility: "tossico",
      syndrome: "gastrointestinale",
    },
    quick:
      "Gira il fungo: il Boletus rhodoxanthus ha i pori rossi e una rete rossa sul gambo. Tagliato, la carne è gialla e diventa azzurra solo nel cappello. Nel porcino nero i pori sono bianchi, poi giallastri, e la carne resta bianca.",
    tests: [
      {
        test: "sotto",
        do: "Gira il fungo e guarda i pori, poi premili.",
        edible: "Bianchi a lungo, poi giallo-verdastri; premuti non cambiano.",
        lookalike: "Rossi o arancio; premuti diventano blu.",
        weight: "decisiva",
      },
      {
        test: "gambo",
        do: "Guarda il colore del gambo e della sua rete.",
        edible: "Bruno chiaro o castano, con un reticolo fine dello stesso tono.",
        lookalike: "Giallo in alto, rosso in basso, con una fitta rete rossa.",
        weight: "decisiva",
      },
      {
        test: "taglio",
        do: "Taglia a metà per il lungo e aspetta un minuto.",
        edible: "Bianca, non cambia.",
        lookalike: "Gialla: diventa azzurra nel cappello e resta gialla nel gambo.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda il colore del cappello.",
        edible: "Bruno molto scuro, da giovane asciutto e vellutato.",
        lookalike: "Biancastro o grigio, con sfumature rosa verso l'orlo.",
        weight: "indizio",
      },
    ],
    traps: [
      "Somiglia molto al boleto satana, che però ha la carne biancastra che vira dappertutto: tutti e due vanno lasciati.",
      "Il porcino nero vecchio schiarisce a chiazze: guarda i pori e il gambo, non il cappello.",
      "Crescono negli stessi boschi caldi di querce, castagni e faggi: il posto non aiuta.",
    ],
    traits: [
      { label: "Cappello", edible: "Bruno molto scuro, vellutato", lookalike: "Biancastro o grigio, sfumato di rosa verso l'orlo" },
      { label: "Pori", edible: "Bianchi, poi giallo-verdastri", lookalike: "Rossi o arancio; al tocco virano al blu" },
      { label: "Gambo", edible: "Bruno chiaro, reticolo fine dello stesso tono", lookalike: "Giallo in alto e rosso in basso, con una fitta rete rossa" },
      { label: "Carne al taglio", edible: "Bianca, non cambia", lookalike: "Gialla, azzurra solo nel cappello" },
      { label: "Habitat", edible: "Querce, castagni e faggi, in zone calde", lookalike: "Querce, faggi e castagni, più comune al sud" },
    ],
    risk: "Dà disturbi allo stomaco e all'intestino. La Regione Piemonte lo esclude dal consumo insieme a quasi tutti i boleti a pori rossi, e nel 2018–2020 è comparso tra le intossicazioni registrate.",
  },
  {
    id: "rosso-fiele",
    group: "porcini",
    edible: { slug: "boletus-pinophilus", name: "Porcino rosso", scientific: "Boletus pinophilus", edibility: "commestibile" },
    lookalike: FIELE,
    quick:
      "Gira il fungo: nel porcino rosso i pori sono bianchi, poi gialli e verdastri; nel porcino amaro diventano presto rosa e il gambo ha un reticolo bruno scuro a maglie larghe.",
    tests: [
      {
        test: "gambo",
        do: "Guarda il reticolo del gambo.",
        edible: "Fine, chiaro, a volte rossastro in alto.",
        lookalike: "Grossolano, bruno scuro, a maglie larghe.",
        weight: "decisiva",
      },
      {
        test: "sapore",
        do: "Tocca con la punta della lingua un pezzetto di carne e sputa.",
        edible: "Dolce.",
        lookalike: "Amarissimo.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Guarda il colore del cappello.",
        edible: "Rosso vinoso o bruno-rosso, spesso rugoso.",
        lookalike: "Bruno chiaro, nocciola o ocra, liscio.",
        weight: "conferma",
      },
      {
        test: "sotto",
        do: "Gira il fungo e guarda i pori.",
        edible: "Bianchi, poi gialli e verde oliva.",
        lookalike: "Bianchi nei giovani, poi rosa carne.",
        weight: "conferma",
      },
      {
        test: "sporata",
        do: "Lascia il cappello su carta bianca per 6–12 ore.",
        edible: "Bruno oliva.",
        lookalike: "Rosa brunastro.",
        weight: "indizio",
      },
    ],
    traps: [
      "Il porcino amaro giovane ha pori bianchi: guarda il reticolo.",
      "Crescono negli stessi boschi acidi di conifere e castagno.",
    ],
    traits: [
      { label: "Cappello", edible: "Rosso vinoso o bruno-rosso, spesso rugoso", lookalike: "Bruno chiaro o nocciola, liscio" },
      { label: "Pori", edible: PORI_PORCINO, lookalike: "Bianchi nei giovani, poi rosa carne" },
      { label: "Reticolo del gambo", edible: "Fine, chiaro, a volte rossastro in alto", lookalike: "Grossolano, bruno scuro, a maglie larghe" },
      { label: "Habitat", edible: "Pinete, peccete e castagneti su suoli acidi, anche in quota", lookalike: "Conifere e latifoglie su suoli acidi, spesso vicino ai ceppi" },
    ],
    risk: "Non è velenoso, ma un solo esemplare rende amaro tutto il piatto.",
  },
  {
    id: "badio-fiele",
    group: "porcini",
    edible: { slug: "imleria-badia", name: "Boleto baio", scientific: "Imleria badia", edibility: "commestibile" },
    lookalike: FIELE,
    quick:
      "Premi i pori: nel boleto baio diventano blu-verdi, nel porcino amaro bruni e mai blu. Poi guarda il gambo: striato e senza reticolo nel baio, con un reticolo bruno scuro a maglie larghe nel porcino amaro.",
    tests: [
      {
        test: "taglio",
        do: "Premi i pori con un dito.",
        edible: "Crema-gialli, al tocco blu-verdi.",
        lookalike: "Bianchi poi rosa, al tocco bruni, mai blu.",
        weight: "decisiva",
      },
      {
        test: "gambo",
        do: "Guarda la superficie del gambo.",
        edible: "Bruno, striato, senza reticolo.",
        lookalike: "Reticolo bruno scuro a maglie larghe.",
        weight: "decisiva",
      },
      {
        test: "sapore",
        do: "Assaggia un pezzetto e sputa.",
        edible: "Dolce.",
        lookalike: "Amarissimo.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Tocca il cappello.",
        edible: "Bruno castagna, vischioso da bagnato.",
        lookalike: "Bruno chiaro-nocciola, asciutto.",
        weight: "indizio",
      },
    ],
    traps: [
      "Il porcino amaro giovane ha i pori bianchi.",
      "Negli esemplari vecchi o asciutti il blu dei pori del badio può essere lento.",
    ],
    traits: [
      { label: "Pori", edible: "Crema, poi gialli e verdastri; al tocco blu-verdi", lookalike: "Bianchi, poi rosa carne; al tocco bruni" },
      { label: "Gambo", edible: "Bruno chiaro, striato, senza reticolo", lookalike: "Reticolo bruno scuro a maglie larghe" },
      { label: "Cappello", edible: "Bruno castagna, vischioso da bagnato", lookalike: "Bruno chiaro o nocciola, asciutto" },
      { label: "Sapore", edible: "Dolce", lookalike: "Amarissimo" },
      { label: "Habitat", edible: "Conifere e faggete acide, anche su ceppi marci", lookalike: "Conifere e latifoglie acide, spesso vicino ai ceppi" },
    ],
    risk: "Non è velenoso, ma un solo esemplare rende amaro tutto il piatto.",
  },
  {
    id: "giallarella-falso-gallinaccio",
    group: "giallarelle",
    edible: GIALLARELLA,
    lookalike: { slug: "hygrophoropsis-aurantiaca", name: "Falso gallinaccio", scientific: "Hygrophoropsis aurantiaca", edibility: "non commestibile" },
    quick:
      "Passa un dito sotto il cappello: le pieghe della giallarella sono basse, spesse e fanno corpo con la carne; le lamelle del falso gallinaccio sono sottili, fitte e si staccano.",
    tests: [
      {
        test: "sotto",
        do: "Passa un dito o un'unghia sotto il cappello.",
        edible: "Pieghe basse, spesse e ottuse, che fanno corpo con la carne e scendono sul gambo.",
        lookalike: "Lamelle vere, sottili, fitte, più volte forcate, che si staccano facilmente.",
        weight: "decisiva",
      },
      {
        test: "tocco",
        do: "Spezza il cappello o il gambo.",
        edible: "Carne soda, piena, bianco-giallina, che si strappa in fibre.",
        lookalike: "Carne sottile, molle, arancio.",
        weight: "conferma",
      },
      {
        test: "gambo",
        do: "Guarda forma e colore del gambo.",
        edible: "Pieno, grosso, dello stesso giallo del cappello.",
        lookalike: "Sottile, spesso ricurvo, più scuro verso la base.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Confronta il colore di cappello e lamelle.",
        edible: "Giallo uovo o albicocca, uniforme.",
        lookalike: "Arancio vivo, vellutato; lamelle più accese del cappello.",
        weight: "indizio",
      },
      {
        test: "odore",
        do: "Annusa il fungo spezzato.",
        edible: "Fruttato, di albicocca.",
        lookalike: "Debole, fungino.",
        weight: "indizio",
      },
    ],
    traps: [
      "Esistono falsi gallinacci pallidi, quasi crema: guarda le lamelle, non il colore.",
      "Nelle giallarelle vecchie e bagnate le pieghe sembrano più alte e sottili: passa il dito, non si staccano.",
      "Il falso gallinaccio nasce anche dal terreno tra gli aghi: non basta che non sia sul legno.",
    ],
    traits: [
      { label: "Sotto il cappello", edible: "Pieghe basse, spesse e forcate che scendono sul gambo", lookalike: "Lamelle vere, sottili e fitte, più volte forcate" },
      { label: "Colore", edible: "Giallo uovo o albicocca, uniforme", lookalike: "Arancio vivo, lamelle più accese del cappello" },
      { label: "Carne", edible: "Soda, fibrosa, bianco-giallina", lookalike: "Molle, arancio" },
      { label: "Odore", edible: "Fruttato, di albicocca", lookalike: "Debole" },
      { label: "Habitat", edible: "Terreno muschioso sotto latifoglie e conifere", lookalike: "Tra gli aghi di conifera e su legno marcio" },
    ],
    risk: "Per la guida della Regione Piemonte è innocuo, ma non si mangia: i disturbi che gli si attribuiscono vengono probabilmente da scambi con il fungo dell'olivo, il vero pericolo arancione.",
  },
  {
    id: "giallarella-olivo",
    group: "giallarelle",
    edible: GIALLARELLA,
    lookalike: { slug: "omphalotus-olearius", name: "Fungo dell'olivo", scientific: "Omphalotus olearius", edibility: "tossico", syndrome: "gastrointestinale" },
    quick: "Il fungo dell'olivo cresce a cespi fitti su ceppi e radici, ha lamelle vere e carne arancio. La giallarella nasce dal terreno, isolata o in gruppetti.",
    tests: [
      {
        test: "sotto",
        do: "Guarda sotto il cappello.",
        edible: "Pieghe basse, spesse e forcate.",
        lookalike: "Lamelle vere, sottili, fitte, arancio intenso, che scendono sul gambo.",
        weight: "decisiva",
      },
      {
        test: "sezione",
        do: "Taglia il gambo per il lungo.",
        edible: "Carne bianca o bianco-giallina all'interno.",
        lookalike: "Carne arancio fino al cuore del gambo.",
        weight: "decisiva",
      },
      {
        test: "crescita",
        do: "Guarda come cresce prima di staccarlo.",
        edible: "Isolata o in gruppetti, ogni fungo per conto suo.",
        lookalike: "A cespi fitti, molti gambi saldati alla base.",
        weight: "conferma",
      },
      {
        test: "crescita",
        do: "Scava un po' alla base.",
        edible: "Terreno, muschio, lettiera.",
        lookalike: "Ceppi, tronchi o radici di olivo, quercia, castagno.",
        weight: "conferma",
      },
      {
        test: "taglia",
        do: "Guarda dimensioni e gambi.",
        edible: "Cappello 3–10 cm, gambo corto e pieno.",
        lookalike: "Cappello fino a 15 cm, gambi lunghi e affusolati.",
        weight: "indizio",
      },
    ],
    traps: [
      "Il fungo dell'olivo può nascere da radici sepolte e sembrare cresciuto dal terreno, anche isolato.",
      "In Piemonte non cresce solo sull'olivo: è su querce e castagni, negli stessi boschi caldi delle giallarelle.",
      "Visto dall'alto ha lo stesso giallo-arancio: guarda sempre sotto il cappello e dentro il gambo.",
    ],
    traits: [
      { label: "Crescita", edible: "Isolata o in gruppetti sul terreno", lookalike: "A cespi fitti su ceppi e radici di olivo, quercia, castagno" },
      { label: "Sotto il cappello", edible: "Pieghe basse e forcate", lookalike: "Lamelle vere, fitte, arancio intenso, che scendono sul gambo" },
      { label: "Colore", edible: "Giallo uovo, carne bianco-giallina", lookalike: "Arancio rame, carne arancio fino al cuore del gambo" },
      { label: "Taglia", edible: "Cappello 3–10 cm", lookalike: "Fino a 15 cm, gambi lunghi e saldati alla base" },
    ],
    risk: "Provoca una gastroenterite violenta, di solito poche ore dopo il pasto, a volte dopo più di 6. In Piemonte è la confusione tossica più frequente: 21 intossicazioni dal 2019 al 2025, 11 solo nel 2023.",
  },
  {
    id: "giallarella-orellano",
    group: "giallarelle",
    edible: GIALLARELLA,
    lookalike: {
      slug: "cortinarius-rubellus",
      photo: "cortinarius-orellanus",
      name: "Cortinario orellano",
      scientific: "Cortinarius orellanus",
      edibility: "mortale",
      syndrome: "orellanica",
    },
    quick:
      "Gira ogni fungo: la giallarella ha pieghe basse e forcate, che scendono sul gambo. Il cortinario orellano ha lamelle vere, larghe e distanziate, che con l'età diventano color ruggine. Un fungo arancione con le lamelle non è una giallarella: lascialo.",
    tests: [
      {
        test: "sotto",
        do: "Guarda sotto il cappello, da vicino e fino al gambo.",
        edible: "Pieghe spesse e basse, forcate, che scendono lungo il gambo.",
        lookalike: "Lamelle vere, larghe e distanziate, giallastre poi color ruggine.",
        weight: "decisiva",
      },
      {
        test: "sporata",
        do: "Lascia il cappello su un foglio bianco e nero per qualche ora.",
        edible: "Crema o giallo pallido.",
        lookalike: "Color ruggine.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda la forma e la superficie del cappello.",
        edible: "Giallo uovo, a imbuto da adulto, con l'orlo ondulato.",
        lookalike: "Bruno-arancio, convesso poi piano con una piccola gobba al centro; asciutto, a fibre e squamette.",
        weight: "conferma",
      },
      {
        test: "anello",
        do: "Nei funghi giovani guarda tra l'orlo del cappello e il gambo.",
        edible: "Nessun velo.",
        lookalike: "Una ragnatela sottile, la cortina; poi restano poche fibre sul gambo.",
        weight: "indizio",
      },
      {
        test: "odore",
        do: "Taglia la carne e annusa.",
        edible: "Di albicocca.",
        lookalike: "Debole, di ravanello.",
        weight: "indizio",
      },
    ],
    traps: [
      "Visto dall'alto è solo un cappello arancio tra le foglie: girali tutti, uno per uno, prima di metterli nel cestino.",
      "Nei giovani le lamelle sono ancora giallastre: conta che siano lamelle, non il colore.",
      "La cortina si vede solo nei giovani ed è debole: se manca non vuol dire niente.",
      "Tutti e due crescono sotto querce e castagni; sotto le conifere c'è il cortinario rossiccio, con lo stesso veleno.",
      "Non assaggiarlo mai, nemmeno un pezzetto.",
    ],
    traits: [
      { label: "Sotto il cappello", edible: "Pieghe basse, spesse e forcate", lookalike: "Lamelle vere, larghe e distanziate, poi color ruggine" },
      { label: "Cappello", edible: "Giallo uovo, a imbuto, orlo ondulato", lookalike: "Bruno-arancio, convesso poi piano, a fibre e squamette" },
      { label: "Gambo", edible: "Corto, pieno, dello stesso colore del cappello", lookalike: "Più lungo, fibroso, fulvo o bruno-rossiccio" },
      { label: "Sporata", edible: "Crema o giallo pallido", lookalike: "Color ruggine" },
      { label: "Odore", edible: "Di albicocca", lookalike: "Debole, di ravanello" },
    ],
    risk: "Contiene orellanina, che distrugge i reni e resiste alla cottura: i sintomi arrivano giorni dopo il pasto, a volte dopo più di due settimane. Possono servire la dialisi o un trapianto. In Italia oggi i casi sono pochi, ma lo scambio con le giallarelle è documentato.",
  },
  {
    id: "tubiforme-cortinario",
    group: "giallarelle",
    edible: { slug: "craterellus-tubaeformis", name: "Cantarello tubiforme", scientific: "Craterellus tubaeformis", edibility: "commestibile" },
    lookalike: { slug: "cortinarius-rubellus", name: "Cortinario rossiccio", scientific: "Cortinarius rubellus", edibility: "mortale", syndrome: "orellanica" },
    quick:
      "Guarda sotto il cappello e spezza il gambo: il cantarello tubiforme ha pieghe basse e forcate e un gambo giallo, liscio e cavo. Il cortinario ha lamelle vere color ruggine e un gambo pieno e fibroso, con fasce giallastre.",
    tests: [
      {
        test: "sotto",
        do: "Guarda sotto il cappello.",
        edible: "Pieghe basse, ottuse, grigiastre, forcate, che scendono sul gambo.",
        lookalike: "Lamelle vere, spesse e spaziate, cannella poi ruggine.",
        weight: "decisiva",
      },
      {
        test: "gambo",
        do: "Spezza o taglia il gambo.",
        edible: "Cavo, spesso schiacciato e solcato, liscio.",
        lookalike: "Pieno e fibroso, con fasce giallastre del velo.",
        weight: "decisiva",
      },
      {
        test: "sporata",
        do: "Metti il cappello su carta bianca per qualche ora.",
        edible: "Bianca o crema.",
        lookalike: "Bruno ruggine.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda la forma del cappello.",
        edible: "Sottile, a imbuto con il centro bucato, orlo ondulato.",
        lookalike: "Conico con un umbone appuntito, fibroso.",
        weight: "conferma",
      },
      {
        test: "anello",
        do: "Guarda un esemplare giovane tra orlo e gambo.",
        edible: "Nessun velo.",
        lookalike: "Una ragnatela sottile (cortina) che lascia fibre ruggine sul gambo.",
        weight: "indizio",
      },
    ],
    traps: [
      "Si raccoglie a manciate: un solo cortinario mescolato basta. Controlla ogni esemplare, uno per uno.",
      "Il cortinario giovane ha lamelle ancora ocra pallido, non ruggine: conta che siano lamelle vere.",
      "Il cortinario non ha odore né sapore d'allarme: non assaggiare mai.",
    ],
    traits: [
      { label: "Sotto il cappello", edible: "Pieghe basse, grigiastre, forcate, che scendono sul gambo", lookalike: "Lamelle vere, spaziate, color cannella poi ruggine" },
      { label: "Gambo", edible: "Giallo-arancio, liscio, cavo, spesso schiacciato e solcato", lookalike: "Giallo-arancio, fibroso, pieno, con fasce giallastre" },
      { label: "Cappello", edible: "Bruno, sottile, a imbuto con il centro bucato e l'orlo ondulato", lookalike: "Bruno-arancio, conico con un umbone appuntito, fibroso" },
      { label: "Habitat", edible: "Muschio di peccete e abetine acide, a centinaia", lookalike: "Gli stessi muschi di pecceta, tra i mirtilli" },
    ],
    risk: "L'orellanina distrugge i reni: i primi sintomi arrivano da 2 a 20 giorni dopo il pasto, quando il danno è fatto. Spesso servono la dialisi per sempre o un trapianto.",
  },
  {
    id: "ametista-falso-gallinaccio",
    group: "giallarelle",
    edible: { slug: "cantharellus-amethysteus", name: "Giallarella ametista", scientific: "Cantharellus amethysteus", edibility: "commestibile" },
    lookalike: FALSO_GALLINACCIO,
    quick:
      "Passa un dito sotto il cappello: la giallarella ametista ha pieghe basse e spesse che fanno corpo con la carne, il falso gallinaccio lamelle sottili e fitte che si staccano. In più l'ametista ha squamette viola sul cappello.",
    tests: [
      {
        test: "sotto",
        do: "Passa un dito sotto il cappello.",
        edible: "Pieghe basse, spesse e forcate, che fanno corpo con la carne.",
        lookalike: "Lamelle vere, sottili e fitte, che si staccano.",
        weight: "decisiva",
      },
      {
        test: "tocco",
        do: "Spezza il gambo.",
        edible: "Carne soda, piena, bianco-giallina.",
        lookalike: "Carne sottile, molle, arancio.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda il centro del cappello.",
        edible: "Giallo con squamette lilla o violette.",
        lookalike: "Arancio vivo, vellutato, senza squamette.",
        weight: "conferma",
      },
      {
        test: "gambo",
        do: "Guarda forma e colore del gambo.",
        edible: "Pieno e grosso.",
        lookalike: "Sottile, spesso ricurvo, più scuro in basso.",
        weight: "indizio",
      },
    ],
    traps: [
      "Le squamette viola possono mancare o sbiadire col secco: la differenza vera sono le pieghe.",
      "Esistono falsi gallinacci pallidi: guarda le lamelle, non il colore.",
    ],
    traits: [
      { label: "Cappello", edible: "Giallo uovo con squamette lilla o violette, soprattutto al centro", lookalike: "Arancio vivo, vellutato, senza squame" },
      { label: "Sotto il cappello", edible: "Pieghe basse, spesse e forcate", lookalike: "Lamelle vere, sottili e fitte, più accese del cappello" },
      { label: "Carne", edible: "Soda, bianco-giallina", lookalike: "Molle, arancio" },
      { label: "Habitat", edible: "Faggete e castagneti su suoli acidi", lookalike: "Tra gli aghi di conifera e su legno marcio" },
    ],
    risk: "Per la guida della Regione Piemonte è innocuo, ma non si mangia: i disturbi che gli si attribuiscono vengono probabilmente da scambi con il fungo dell'olivo, il vero pericolo arancione.",
  },
  {
    id: "pallida-olivo",
    group: "giallarelle",
    edible: { slug: "cantharellus-pallens", name: "Giallarella pallida", scientific: "Cantharellus pallens", edibility: "commestibile" },
    lookalike: OLIVO,
    quick:
      "Guarda dove cresce: la giallarella pallida nasce dal terreno, isolata o in gruppetti; il fungo dell'olivo cresce a cespi fitti su ceppi e radici, è arancio vivo e ha lamelle vere.",
    tests: [
      {
        test: "sotto",
        do: "Guarda sotto il cappello.",
        edible: "Pieghe basse e forcate, giallo pallido.",
        lookalike: "Lamelle vere, fitte, arancio intenso.",
        weight: "decisiva",
      },
      {
        test: "sezione",
        do: "Taglia il gambo per il lungo.",
        edible: "Carne bianca.",
        lookalike: "Carne arancio fino al cuore.",
        weight: "decisiva",
      },
      {
        test: "crescita",
        do: "Guarda come cresce.",
        edible: "Isolata o in gruppetti sul terreno.",
        lookalike: "A cespi fitti su ceppi e radici.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda il colore.",
        edible: "Crema pallido, come infarinato di bianco.",
        lookalike: "Arancio rame vivo.",
        weight: "conferma",
      },
    ],
    traps: [
      "La giallarella pallida toccata si macchia di arancio-ruggine e può sembrare più arancio: guarda lamelle e carne.",
      "Il fungo dell'olivo nasce anche da radici sepolte, isolato.",
      "Crescono negli stessi querceti e castagneti caldi, in estate e in autunno.",
    ],
    traits: [
      { label: "Crescita", edible: "Isolata o in gruppetti sul terreno", lookalike: "A cespi fitti su ceppi e radici di querce, castagni e olivi" },
      { label: "Colore", edible: "Crema pallido, come infarinato di bianco", lookalike: "Arancio rame, carne arancio fino al cuore del gambo" },
      { label: "Sotto il cappello", edible: "Pieghe basse e forcate, giallo pallido", lookalike: "Lamelle vere, fitte, arancio intenso" },
      { label: "Habitat", edible: "Querceti caldi e castagneti, in estate", lookalike: "Gli stessi boschi caldi, dall'estate all'autunno" },
    ],
    risk: "Provoca una gastroenterite violenta, di solito poche ore dopo il pasto, a volte dopo più di 6. In Piemonte è la confusione tossica più frequente: 21 intossicazioni dal 2019 al 2025, 11 solo nel 2023.",
  },
  {
    id: "giallo-cortinario",
    group: "giallarelle",
    edible: { slug: "craterellus-lutescens", name: "Cantarello giallo", scientific: "Craterellus lutescens", edibility: "commestibile" },
    lookalike: CORTINARIO,
    quick:
      "Guarda sotto il cappello e spezza il gambo: il cantarello giallo è quasi liscio sotto, con pieghe venose basse rosa-arancio, e ha il gambo cavo. Il cortinario ha lamelle vere color ruggine e un gambo pieno e fibroso.",
    tests: [
      {
        test: "sotto",
        do: "Guarda sotto il cappello.",
        edible: "Quasi liscio, o con pieghe venose basse rosa-arancio.",
        lookalike: "Lamelle vere, spaziate, cannella poi ruggine.",
        weight: "decisiva",
      },
      {
        test: "gambo",
        do: "Spezza il gambo.",
        edible: "Giallo-arancio vivo, liscio, cavo.",
        lookalike: "Giallo-arancio, pieno e fibroso, con fasce giallastre.",
        weight: "decisiva",
      },
      {
        test: "sporata",
        do: "Metti il cappello su carta bianca per qualche ora.",
        edible: "Chiara, bianco-crema.",
        lookalike: "Bruno ruggine.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda la forma del cappello.",
        edible: "Sottile, a imbuto, orlo ondulato.",
        lookalike: "Conico con umbone appuntito, fibroso.",
        weight: "conferma",
      },
    ],
    traps: [
      "Si raccoglie a manciate: controlla ogni esemplare.",
      "Il cortinario giovane ha lamelle ancora ocra pallido: conta che siano lamelle vere.",
      "Non assaggiare mai.",
    ],
    traits: [
      { label: "Sotto il cappello", edible: "Liscio o con pieghe venose basse, rosa-arancio", lookalike: "Lamelle vere, spaziate, color cannella poi ruggine" },
      { label: "Gambo", edible: "Giallo-arancio vivo, liscio, cavo", lookalike: "Giallo-arancio, fibroso, pieno, con fasce giallastre" },
      { label: "Cappello", edible: "Bruno-grigio, sottile, a imbuto, orlo ondulato", lookalike: "Bruno-arancio, conico con un umbone appuntito, fibroso" },
      { label: "Habitat", edible: "Muschio umido di peccete e abetine, spesso su suoli calcarei", lookalike: "Muschi e mirtilli di pecceta su suoli acidi" },
    ],
    risk: "L'orellanina distrugge i reni: i primi sintomi arrivano da 2 a 20 giorni dopo il pasto, quando il danno è fatto. Spesso servono la dialisi per sempre o un trapianto.",
  },
  {
    id: "trombetta-urnula",
    group: "giallarelle",
    edible: { slug: "craterellus-cornucopioides", name: "Trombetta dei morti", scientific: "Craterellus cornucopioides", edibility: "commestibile" },
    lookalike: { slug: "urnula-craterium", name: "Urnula", scientific: "Urnula craterium", edibility: "non commestibile" },
    quick:
      "Guarda forma e stagione: la trombetta è un imbuto cavo fino alla base, grigio cenere fuori, che nasce dal terreno in estate e in autunno. L'urnula è una coppa nera e cuoiosa su rami caduti, a fine inverno.",
    tests: [
      {
        test: "stagione",
        do: "Guarda il mese.",
        edible: "Luglio–novembre.",
        lookalike: "Fine inverno e primavera (marzo–maggio).",
        weight: "decisiva",
      },
      {
        test: "crescita",
        do: "Scosta le foglie e guarda da dove nasce.",
        edible: "Dal terreno, nella lettiera di faggete e castagneti.",
        lookalike: "Da rami e legni caduti di latifoglia, spesso mezzo sepolti.",
        weight: "conferma",
      },
      {
        test: "sezione",
        do: "Taglia per il lungo.",
        edible: "Imbuto sottile, cavo fino alla base; fuori grigio cenere, dentro bruno-nero.",
        lookalike: "Coppa profonda su un gambo corto e pieno; dentro nera, fuori bruno-nerastra e vellutata.",
        weight: "conferma",
      },
      {
        test: "tocco",
        do: "Piega la carne tra le dita.",
        edible: "Sottile, elastica, si strappa facilmente.",
        lookalike: "Spessa, cuoiosa e gommosa.",
        weight: "indizio",
      },
    ],
    traps: [
      "Nella lettiera la trombetta può sembrare nata da un ramo: scosta le foglie.",
      "Altri imbuti grigi d'autunno (Craterellus cinereus, C. undulatus) sono commestibili: nessun rischio.",
    ],
    traits: [
      { label: "Forma", edible: "Imbuto cavo fino alla base, orlo ondulato rivolto in fuori", lookalike: "Coppa o calice profondo, orlo dentellato" },
      { label: "Fuori", edible: "Grigio cenere, liscio o appena rugoso", lookalike: "Nerastro e vellutato" },
      { label: "Dove", edible: "Dal terreno, nella lettiera di faggete e castagneti", lookalike: "Su rami e legni caduti di latifoglie" },
      { label: "Stagione", edible: "Luglio–novembre", lookalike: "Marzo–maggio" },
    ],
    risk: "Nessun pericolo: l'urnula è solo coriacea e immangiabile. La trombetta dei morti non ha sosia velenosi.",
  },
  {
    id: "ovolo-falloide",
    group: "bosco",
    edible: OVOLO,
    lookalike: FALLOIDE,
    quick:
      "Taglia l'uovo a metà per il lungo: nell'ovolo buono si vedono già il cappello arancio e le lamelle gialle, l'uovo della tignosa verdognola è bianco dentro con il cappello verdastro. Meglio ancora: raccogli l'ovolo solo aperto, come vuole la legge regionale.",
    tests: [
      {
        test: "sezione",
        do: "Taglia l'uovo a metà per il lungo, dalla cima alla base.",
        edible: "Sotto il velo bianco una linea arancio (la pellicola), lamelle e gambo gialli.",
        lookalike: "Tutto bianco dentro, con una sottile linea verde oliva o giallastra; lamelle bianche.",
        weight: "decisiva",
      },
      {
        test: "sotto",
        do: "Guarda sotto il cappello del fungo aperto.",
        edible: "Gialle.",
        lookalike: "Bianche, a volte con un riflesso verdognolo.",
        weight: "decisiva",
      },
      {
        test: "gambo",
        do: "Guarda colore del gambo e dell'anello.",
        edible: "Gialli.",
        lookalike: "Bianchi; gambo spesso con zigrinature verdastre.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Guarda colore e orlo del cappello.",
        edible: "Arancio-rosso, orlo striato.",
        lookalike: "Verde oliva, giallo-verde o biancastro, con fibrille radiali scure; orlo liscio.",
        weight: "conferma",
      },
      {
        test: "base",
        do: "Scava ed estrai il fungo intero.",
        edible: "Volva bianca, ampia, a sacco.",
        lookalike: "Volva bianca, a sacco: uguale.",
        weight: "indizio",
      },
    ],
    traps: [
      "Esistono falloidi quasi bianche o giallastre e ovoli sbiaditi o giallini: decide il colore di lamelle e gambo, non quello del cappello.",
      "Un uovo molto giovane non mostra ancora i colori: se dentro non vedi chiaramente arancio e giallo, lascialo.",
      "In Piemonte è vietato raccogliere l'ovolo chiuso nell'uovo (L.R. 24/2007, art. 2, c. 2): raccoglilo aperto, quando i colori si vedono.",
    ],
    traits: [
      { label: "Uovo tagliato", edible: "Sotto il velo bianco la linea arancio della pellicola, lamelle e gambo gialli", lookalike: "Tutto bianco, con il profilo del cappello verdastro e lamelle bianche" },
      { label: "Cappello", edible: "Arancio vivo, orlo striato", lookalike: "Verde oliva, giallo-verde o biancastro, orlo liscio" },
      { label: "Lamelle e gambo", edible: "Gialli, anello giallo", lookalike: "Bianchi, anello bianco; gambo spesso con fasce verdastre" },
      { label: "Volva", edible: "Bianca, ampia, a sacco", lookalike: "Bianca, a sacco: uguale, quindi da sola non basta" },
      { label: "Habitat", edible: "Querceti e castagneti caldi, in estate", lookalike: "Gli stessi boschi, da giugno a novembre" },
    ],
    risk: "La tignosa verdognola contiene amatossine: i sintomi arrivano dopo 6–24 ore, quando il fegato è già colpito, e un solo esemplare può uccidere.",
  },
  {
    id: "colombina-falloide",
    group: "bosco",
    edible: { slug: "russula-cyanoxantha", name: "Colombina", scientific: "Russula cyanoxantha", edibility: "commestibile" },
    lookalike: FALLOIDE,
    quick:
      "Estrai il fungo intero e guarda il gambo: la colombina non ha né anello né volva, la tignosa verdognola ha un anello bianco e una volva a sacco alla base. Nel dubbio, niente funghi verdastri a lamelle bianche.",
    tests: [
      {
        test: "base",
        do: "Scava ed estrai il fungo intero, con la base.",
        edible: "Gambo diritto, nessuna volva.",
        lookalike: "Volva bianca a sacco, spesso nascosta nel terreno.",
        weight: "decisiva",
      },
      {
        test: "anello",
        do: "Guarda il gambo sotto le lamelle.",
        edible: "Nessun anello.",
        lookalike: "Anello bianco, membranoso, pendente; se manca può essere caduto.",
        weight: "conferma",
      },
      {
        test: "tocco",
        do: "Spezza il gambo con le dita.",
        edible: "Si spezza netto come un gessetto, carne granulosa.",
        lookalike: "Si sfilaccia in fibre per il lungo.",
        weight: "conferma",
      },
      {
        test: "sotto",
        do: "Passa un dito sulle lamelle.",
        edible: "Elastiche e untuose: si piegano senza rompersi.",
        lookalike: "Morbide, fitte, libere dal gambo.",
        weight: "indizio",
      },
    ],
    traps: [
      "Tagliando il gambo a filo del terreno la volva resta sotto: raccogli sempre il fungo intero.",
      "Nei funghi vecchi l'anello della falloide può cadere: resta la volva.",
      "Non assaggiare mai un fungo verdastro a lamelle bianche: la falloide ha sapore gradevole.",
    ],
    traits: [
      { label: "Cappello", edible: "Violetto, lilla, bluastro o verde, spesso con più colori insieme", lookalike: "Verde oliva o giallo-verde, con fibrille radiali scure" },
      { label: "Lamelle", edible: "Bianche, elastiche e untuose: si piegano senza rompersi", lookalike: "Bianche, fitte, libere dal gambo" },
      { label: "Anello", edible: "Assente", lookalike: "Bianco, membranoso, pendente" },
      { label: "Base del gambo", edible: "Diritta, senza volva", lookalike: "Volva bianca a sacco, spesso nascosta nel terreno" },
      { label: "Carne", edible: "Bianca e soda, si spezza netta come un gessetto", lookalike: "Bianca e fibrosa: il gambo si sfilaccia per il lungo; odore dolciastro nei funghi vecchi" },
    ],
    risk: "Le amatossine della tignosa verdognola danno i primi sintomi dopo 6–24 ore, quando il fegato è già colpito: un solo esemplare nel cestino può uccidere.",
  },
  {
    id: "colombina-verde-falloide",
    group: "bosco",
    edible: { slug: "russula-virescens", name: "Colombina verde", scientific: "Russula virescens", edibility: "commestibile" },
    lookalike: { slug: "amanita-phalloides", name: "Tignosa verdognola", scientific: "Amanita phalloides", edibility: "mortale", syndrome: "falloidea" },
    quick:
      "Estrai il fungo intero e guarda il cappello: la colombina verde ha la pellicola screpolata in piccole placche verdi, come una pelle di rettile, e non ha né anello né volva. La tignosa verdognola ha il cappello liscio con fibrille radiali, un anello bianco e una volva a sacco alla base.",
    tests: [
      {
        test: "base",
        do: "Scava ed estrai il fungo intero.",
        edible: "Gambo diritto, nessuna volva.",
        lookalike: "Volva bianca a sacco, spesso nascosta.",
        weight: "decisiva",
      },
      {
        test: "anello",
        do: "Guarda il gambo.",
        edible: "Nessun anello.",
        lookalike: "Anello bianco, membranoso, pendente: se c'è non è una colombina, se manca può essere caduto.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda da vicino la pellicola del cappello.",
        edible: "Opaca, screpolata in piccole placche verdi su fondo più chiaro.",
        lookalike: "Liscia, lucida da bagnata, con fibrille radiali scure: mai a placche.",
        weight: "conferma",
      },
      {
        test: "tocco",
        do: "Spezza il gambo.",
        edible: "Si spezza netto come un gessetto.",
        lookalike: "Si sfilaccia in fibre.",
        weight: "conferma",
      },
      {
        test: "sotto",
        do: "Passa un dito sulle lamelle.",
        edible: "Fragili: si spezzano in schegge.",
        lookalike: "Morbide, non si spezzano.",
        weight: "indizio",
      },
    ],
    traps: [
      "Le colombine verdi giovani non sono ancora screpolate al centro: decide la base.",
      "Tagliando il gambo a filo del terreno la volva resta sotto.",
      "Non assaggiare mai un fungo verdastro a lamelle bianche.",
    ],
    traits: [
      {
        label: "Cappello",
        edible: "Verde rame o grigio-verde, opaco, screpolato in piccole placche più scure",
        lookalike: "Verde oliva o giallo-verde, liscio, con fibrille radiali scure: mai a placche",
      },
      { label: "Lamelle", edible: "Bianche o crema, fragili: si spezzano al tocco", lookalike: "Bianche, fitte, libere dal gambo" },
      { label: "Anello", edible: "Assente", lookalike: "Bianco, membranoso, pendente" },
      { label: "Base del gambo", edible: "Diritta, senza volva", lookalike: "Volva bianca a sacco, spesso nascosta nel terreno" },
      { label: "Carne", edible: "Bianca, soda e croccante, si spezza netta come un gessetto", lookalike: "Bianca e fibrosa: il gambo si sfilaccia per il lungo; odore dolciastro nei funghi vecchi" },
      { label: "Habitat", edible: "Castagneti e querceti luminosi, d'estate, spesso nell'erba ai margini", lookalike: "Gli stessi boschi di latifoglie, da giugno a novembre" },
    ],
    risk: "Le amatossine della tignosa verdognola danno i primi sintomi dopo 6–24 ore, quando il fegato è già colpito: un solo esemplare può uccidere. Il pericolo vero è tagliare il fungo sopra la volva: per questo la colombina verde si raccoglie intera.",
  },
  {
    id: "colombina-russule-acri",
    group: "bosco",
    edible: { slug: "russula-cyanoxantha", name: "Colombina", scientific: "Russula cyanoxantha", edibility: "commestibile" },
    lookalike: { slug: "russula-emetica", name: "Russule acri", scientific: "Russula emetica, R. sardonia, R. queletii e affini", edibility: "tossico", syndrome: "gastrointestinale" },
    quick:
      "Prima escludi l'amanita: né anello né volva, e un gambo che si spezza netto come un gessetto. Poi tocca con la lingua un frammento di lamella e sputa: la colombina è dolce, le russule acri bruciano dopo pochi secondi. Le lamelle della colombina si piegano senza rompersi.",
    tests: [
      {
        test: "sapore",
        do: "Solo se sei certo che è una russula (gambo che si spezza come gesso, niente anello né volva): mastica un frammento di lamella per 10 secondi e sputa.",
        edible: "Dolce.",
        lookalike: "Acre o piccante nelle russule acri; dolce in R. olivacea.",
        weight: "decisiva",
      },
      {
        test: "sotto",
        do: "Passa un dito sulle lamelle.",
        edible: "Elastiche, untuose, non si rompono.",
        lookalike: "Fragili, si spezzano in schegge.",
        weight: "conferma",
      },
      {
        test: "sporata",
        do: "Lascia il cappello su carta nera per qualche ora.",
        edible: "Bianca.",
        lookalike: "Bianca o crema nelle acri; giallo ocra in R. olivacea.",
        weight: "conferma",
      },
      {
        test: "reagente",
        do: "Solo micologi: strofina un cristallo di solfato ferroso (FeSO4) sul gambo.",
        edible: "Nessuna reazione o appena verdastra.",
        lookalike: "Rosa-arancio nella maggior parte delle russule.",
        weight: "conferma",
      },
      {
        test: "gambo",
        do: "Guarda la cima del gambo.",
        edible: "Bianco, a volte sfumato di viola.",
        lookalike: "Sfumato di rosa-porpora in R. olivacea; violetto in R. queletii e R. sardonia.",
        weight: "indizio",
      },
    ],
    traps: [
      "La regola «russula dolce = commestibile» ha un'eccezione: Russula olivacea è dolce ma dà gastroenteriti se cruda o poco cotta.",
      "L'assaggio vale solo per le russule: anche la falloide ha sapore gradevole.",
      "L'acre può arrivare dopo qualche secondo: aspetta prima di decidere e sputa sempre.",
    ],
    traits: [
      { label: "Sapore", edible: "Dolce", lookalike: "Acre: brucia dopo pochi secondi (dolce in R. olivacea)" },
      { label: "Lamelle", edible: "Elastiche e untuose: si piegano senza rompersi", lookalike: "Fragili: si spezzano in schegge" },
      { label: "Gambo", edible: "Bianco, a volte sfumato di viola", lookalike: "Spesso sfumato di rosa-porpora o di viola" },
      { label: "Sporata", edible: "Bianca", lookalike: "Bianca o crema; giallo ocra in R. olivacea" },
      { label: "Reattivo", edible: "Solfato di ferro: nessuna reazione o verdastra", lookalike: "Rosa-arancio nella maggior parte delle russule" },
    ],
    risk: "Le russule acri danno vomito e diarrea poche ore dopo il pasto. Attenzione all'eccezione: Russula olivacea è dolce ma tossica se cruda o poco cotta.",
  },
  {
    id: "sanguinello-torminoso",
    group: "bosco",
    edible: { slug: "lactarius-deliciosus", name: "Sanguinello", scientific: "Lactarius deliciosus", edibility: "commestibile" },
    lookalike: { slug: "lactarius-torminosus", name: "Lattario torminoso", scientific: "Lactarius torminosus", edibility: "tossico", syndrome: "gastrointestinale" },
    quick: "Spezza un pezzo di cappello: il sanguinello versa latte arancio carota, il torminoso latte bianco e piccantissimo. Poi tocca l'orlo: peloso e arrotolato nel torminoso.",
    tests: [
      {
        test: "latte",
        do: "Spezza un pezzo di cappello o incidi le lamelle vicino al gambo.",
        edible: "Latte arancio carota.",
        lookalike: "Latte bianco, che resta bianco.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Tocca l'orlo del cappello.",
        edible: "Liscio, non peloso.",
        lookalike: "Peloso, con una frangia lanosa arrotolata in dentro.",
        weight: "conferma",
      },
      {
        test: "sapore",
        do: "Tocca il latte con la punta della lingua, aspetta 10 secondi e sputa.",
        edible: "Dolce o appena amarognolo.",
        lookalike: "Acre: brucia dopo pochi secondi.",
        weight: "conferma",
      },
      {
        test: "taglio",
        do: "Guarda dove il fungo è stato toccato o tagliato da qualche ora.",
        edible: "Macchie verdi.",
        lookalike: "Nessuna macchia verde.",
        weight: "conferma",
      },
      {
        test: "crescita",
        do: "Guarda l'albero vicino.",
        edible: "Pini (i parenti stretti sotto abete rosso e abete bianco).",
        lookalike: "Betulla.",
        weight: "indizio",
      },
    ],
    traps: [
      "Col secco o negli esemplari vecchi il latte è scarso: incidi le lamelle vicino al gambo.",
      "Il torminoso sbiadito sembra un sanguinello: cerca il latte e l'orlo peloso, non il colore.",
      "Lactarius pubescens, pallido e peloso, ha latte bianco e acre: stessa regola.",
    ],
    traits: [
      { label: "Latte", edible: "Arancio carota, resta arancio; le ferite diventano verdi dopo ore", lookalike: "Bianco, immutabile, acre" },
      { label: "Orlo del cappello", edible: "Liscio", lookalike: "Peloso, con una frangia lanosa arrotolata" },
      { label: "Colore", edible: "Arancio carota con zone concentriche e macchie verdi", lookalike: "Rosa salmone con zone concentriche più scure" },
      { label: "Albero", edible: "Pini (L. deliciosus); abete rosso (L. deterrimus) e abete bianco (L. salmonicolor)", lookalike: "Betulla" },
    ],
    risk: "Il latte acre irrita stomaco e intestino: vomito e diarrea poche ore dopo il pasto.",
  },
  {
    id: "sanguinello-sanguifluo",
    group: "bosco",
    edible: { slug: "lactarius-deliciosus", name: "Sanguinello", scientific: "Lactarius deliciosus", edibility: "commestibile" },
    lookalike: { slug: "lactarius-sanguifluus", name: "Sanguinello vinoso", scientific: "Lactarius sanguifluus", edibility: "commestibile" },
    quick:
      "Spezza il cappello e guarda il latte: arancio carota nel sanguinello, rosso vino fin da subito nel sanguinello vinoso. Sono buoni tutti e due: il pericolo, tra i lattari, è il latte bianco.",
    tests: [
      {
        test: "latte",
        do: "Spezza il cappello e guarda il latte subito e dopo 10–30 minuti.",
        edible: "Arancio carota, resta arancio.",
        lookalike: "Rosso vino fin da subito.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Guarda il colore.",
        edible: "Arancio carota, a zone, con macchie verdi.",
        lookalike: "Arancio con toni vinosi o grigio-lilla, poco zonato.",
        weight: "indizio",
      },
      {
        test: "crescita",
        do: "Guarda albero e suolo.",
        edible: "Pini su suoli vari.",
        lookalike: "Pini su suoli calcarei e caldi.",
        weight: "indizio",
      },
    ],
    traps: [
      "Ci sono vie di mezzo: L. semisanguifluus (arancio che vira al vino in 5–10 minuti) e L. deterrimus sotto abete rosso (vira in 10–30 minuti, amarognolo).",
      "Sono tutti commestibili: il pericolo è il latte bianco del torminoso.",
      "Possono colorare di rosso l'urina: è innocuo.",
    ],
    traits: [
      { label: "Latte", edible: "Arancio carota, resta arancio", lookalike: "Rosso vino fin da subito" },
      { label: "Cappello", edible: "Arancio carota, a zone, con macchie verdi", lookalike: "Arancio con toni vinosi o grigio-lilla, poco zonato" },
      { label: "Albero", edible: "Pini su suoli vari", lookalike: "Pini su suoli calcarei e caldi" },
    ],
    risk: "Nessun pericolo: sono commestibili tutti e due e possono colorare di rosso l'urina, senza danno. Il pericolo vero tra i lattari è il latte bianco del torminoso.",
  },
  {
    id: "vinata-bruna",
    group: "bosco",
    edible: { slug: "amanita-rubescens", name: "Tignosa vinata", scientific: "Amanita rubescens", edibility: "tossico da crudo" },
    lookalike: { slug: "amanita-pantherina", name: "Tignosa bruna", scientific: "Amanita pantherina", edibility: "tossico", syndrome: "panterinica" },
    quick:
      "Gratta la carne alla base del gambo o guarda dove l'hanno rosicchiata le lumache: nella tignosa vinata diventa rosso vino, nella tignosa bruna resta bianca. Poi l'anello: striato sopra nella vinata, liscio nella bruna.",
    tests: [
      {
        test: "taglio",
        do: "Gratta la base del gambo o guarda i fori delle larve e i morsi delle lumache; aspetta qualche minuto.",
        edible: "Rosso vinoso.",
        lookalike: "Resta bianca.",
        weight: "decisiva",
      },
      {
        test: "base",
        do: "Scava ed estrai il fungo intero.",
        edible: "Bulbo a rapa senza orlo, macchiato di rosso.",
        lookalike: "Bulbo con un orlo netto a colletto e 1–2 cercini sopra.",
        weight: "decisiva",
      },
      {
        test: "anello",
        do: "Guarda la faccia superiore dell'anello.",
        edible: "Striata.",
        lookalike: "Liscia.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda le verruche e l'orlo del cappello.",
        edible: "Verruche grigiastre o rosate; orlo liscio.",
        lookalike: "Verruche bianco puro, spesso in cerchi; orlo striato.",
        weight: "conferma",
      },
    ],
    traps: [
      "Anche Amanita excelsa (spissa) ha l'anello striato ma non arrossa: conta il rosso vino.",
      "La pioggia lava le verruche e l'anello della bruna può cadere: guarda la base.",
      "Nei giovani o col secco il rosso viene lento: aspetta 10–15 minuti.",
    ],
    traits: [
      { label: "Cappello", edible: "Bruno-rosato o rosso vinoso, verruche grigiastre o rosate", lookalike: "Bruno o bruno-olivastro, verruche bianco puro, orlo striato" },
      { label: "Carne", edible: "Bianca che arrossa: rosso vino dove è rotta o rosicchiata", lookalike: "Bianca, non cambia colore" },
      { label: "Anello", edible: "Ampio, striato sulla faccia superiore", lookalike: "Liscio, senza strie" },
      { label: "Base", edible: "Bulbo a rapa senza orlo, macchiato di rosso", lookalike: "Bulbo con un orlo netto a colletto e cercini sopra" },
    ],
    risk: "La tignosa bruna ha le tossine dell'ovolo malefico, più concentrate: confusione, agitazione, allucinazioni e poi un sonno profondo. E la tignosa vinata va mangiata solo ben cotta: cruda è tossica.",
  },
  {
    id: "steccherino-sarcodon",
    group: "bosco",
    edible: { slug: "hydnum-repandum", name: "Steccherino dorato", scientific: "Hydnum repandum", edibility: "commestibile" },
    lookalike: { slug: "sarcodon-scabrosus", name: "Steccherino amaro", scientific: "Sarcodon scabrosus", edibility: "non commestibile" },
    quick:
      "Guarda il colore: lo steccherino dorato è crema o albicocca, con aculei chiari. I Sarcodon hanno il cappello bruno a squame scure, gli aculei bruno-grigi e sono amari.",
    tests: [
      {
        test: "taglio",
        do: "Taglia la base del gambo.",
        edible: "Bianca.",
        lookalike: "Verde-grigiastra o verde-azzurra.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Guarda colore e superficie del cappello.",
        edible: "Crema, camoscio o albicocca, liscio.",
        lookalike: "Bruno-rossastro, con squame scure e ruvide.",
        weight: "decisiva",
      },
      {
        test: "sapore",
        do: "Assaggia un pezzetto con la punta della lingua e sputa.",
        edible: "Dolce, appena amarognolo da vecchio.",
        lookalike: "Amaro.",
        weight: "conferma",
      },
      {
        test: "sporata",
        do: "Lascia il cappello su carta nera e bianca per qualche ora.",
        edible: "Bianca o crema.",
        lookalike: "Bruna.",
        weight: "conferma",
      },
    ],
    traps: [
      "Lo steccherino vecchio può essere amarognolo: l'amaro del Sarcodon è netto.",
      "Altri Sarcodon (S. imbricatus, S. squamosus) non hanno la base verde: vanno comunque lasciati a chi li conosce.",
    ],
    traits: [
      { label: "Cappello", edible: "Crema, camoscio o albicocca, liscio", lookalike: "Bruno, con squame scure e ruvide" },
      { label: "Aculei", edible: "Crema, fragili", lookalike: "Biancastri, poi bruno-grigi" },
      { label: "Gambo", edible: "Biancastro, corto", lookalike: "Bruno, con la base verde-azzurra" },
      { label: "Sapore", edible: "Dolce, appena amarognolo da adulto", lookalike: "Amaro" },
      { label: "Habitat", edible: "Boschi di ogni tipo, a gruppi o in archi", lookalike: "Pinete e boschi di latifoglie su suoli acidi e sabbiosi" },
    ],
    risk: "Nessun pericolo serio: i Sarcodon amari rovinano il piatto. Lo steccherino dorato non ha sosia velenosi.",
  },
  {
    id: "laricino-grigio",
    group: "bosco",
    edible: { slug: "suillus-grevillei", name: "Laricino", scientific: "Suillus grevillei", edibility: "commestibile" },
    lookalike: { slug: "suillus-viscidus", name: "Laricino grigio", scientific: "Suillus viscidus", edibility: "commestibile" },
    quick:
      "Guarda il colore: il laricino è giallo oro con pori gialli; il laricino grigio ha cappello e pori grigiastri che virano al verde-azzurro. Crescono entrambi solo sotto il larice.",
    tests: [
      {
        test: "cappello",
        do: "Guarda il colore di cappello e pori.",
        edible: "Cappello giallo oro o arancio, pori gialli.",
        lookalike: "Cappello grigio-biancastro o grigio oliva, pori grigiastri.",
        weight: "decisiva",
      },
      {
        test: "taglio",
        do: "Taglia la base del gambo e premi i pori.",
        edible: "Carne gialla; pori al tocco bruno-rossastri.",
        lookalike: "Carne biancastra, verde-azzurra alla base; pori al tocco verde-azzurri.",
        weight: "conferma",
      },
      {
        test: "anello",
        do: "Guarda l'anello.",
        edible: "Bianco-giallastro.",
        lookalike: "Biancastro, gelatinoso.",
        weight: "indizio",
      },
    ],
    traps: [
      "Sono commestibili tutti e due: l'errore costa solo il gusto.",
      "Sotto il larice cresce anche Suillus tridentinus (arancio, pori arancio-rossi, suoli calcarei), commestibile.",
    ],
    traits: [
      { label: "Cappello", edible: "Giallo oro o arancio, viscido", lookalike: "Grigio-biancastro o grigio-oliva, viscido" },
      { label: "Pori", edible: "Gialli, poi brunastri", lookalike: "Grigiastri, al tocco verde-azzurri" },
      { label: "Anello", edible: "Bianco-giallastro", lookalike: "Biancastro, gelatinoso" },
      { label: "Carne", edible: "Gialla, immutabile", lookalike: "Biancastra, verde-azzurra alla base del gambo" },
    ],
    risk: "Nessun pericolo: sono commestibili tutti e due. Togli sempre la pellicola viscida del cappello, che per molte persone è lassativa.",
  },
  {
    id: "porcinello-fiele",
    group: "bosco",
    edible: { slug: "leccinum-scabrum", name: "Porcinello", scientific: "Leccinum scabrum", edibility: "commestibile" },
    lookalike: FIELE,
    quick: "Guarda il gambo: il porcinello ha squamette ruvide grigie o nere; il porcino amaro ha un reticolo bruno a maglie larghe e pori che diventano rosa.",
    tests: [
      {
        test: "gambo",
        do: "Guarda la superficie del gambo.",
        edible: "Squamette ruvide grigie o nere, come pepe macinato.",
        lookalike: "Reticolo bruno scuro a maglie larghe, niente squamette.",
        weight: "decisiva",
      },
      {
        test: "sapore",
        do: "Assaggia un pezzetto e sputa.",
        edible: "Dolce.",
        lookalike: "Amarissimo.",
        weight: "decisiva",
      },
      {
        test: "sotto",
        do: "Guarda i pori.",
        edible: "Bianchi o grigiastri, brunastri al tocco.",
        lookalike: "Bianchi nei giovani, poi rosa.",
        weight: "conferma",
      },
      {
        test: "crescita",
        do: "Guarda l'albero vicino.",
        edible: "Sempre betulla.",
        lookalike: "Conifere e latifoglie su suoli acidi.",
        weight: "indizio",
      },
    ],
    traps: [
      "Il porcino amaro giovane ha i pori bianchi: guarda il gambo.",
      "Sotto pioppo e carpino crescono altri porcinelli (Leccinum duriusculum, Leccinellum pseudoscabrum) con carne che arrossa o annerisce al taglio: commestibili, ma non sono L. scabrum.",
    ],
    traits: [
      { label: "Gambo", edible: "Biancastro, con squamette ruvide grigie o nere", lookalike: "Reticolo bruno scuro a maglie larghe" },
      { label: "Pori", edible: "Bianchi o grigiastri", lookalike: "Bianchi, poi rosa carne" },
      { label: "Albero", edible: "Betulla (sotto pioppi e carpini crescono altri porcinelli)", lookalike: "Conifere e latifoglie su suoli acidi" },
      { label: "Sapore", edible: "Dolce", lookalike: "Amarissimo" },
    ],
    risk: "Non è velenoso, ma è immangiabile per l'amaro.",
  },
  {
    id: "dormiente-entoloma",
    group: "bosco",
    edible: { slug: "hygrophorus-marzuolus", name: "Dormiente", scientific: "Hygrophorus marzuolus", edibility: "commestibile" },
    lookalike: { slug: "entoloma-vernum", name: "Entoloma primaverile", scientific: "Entoloma vernum", edibility: "tossico", syndrome: "gastrointestinale" },
    quick:
      "Tocca e guarda sotto: il dormiente è carnoso e sodo, con lamelle spesse, rade e cerose, bianche poi grigie. L'entoloma primaverile è piccolo e sottile, con il cappello conico e lamelle che diventano rosa per le spore.",
    tests: [
      {
        test: "sporata",
        do: "Lascia il cappello su carta bianca per una notte.",
        edible: "Bianca.",
        lookalike: "Rosa salmone.",
        weight: "decisiva",
      },
      {
        test: "sotto",
        do: "Tocca e guarda le lamelle.",
        edible: "Spesse, rade, cerose al tatto; bianche, poi grigie.",
        lookalike: "Sottili, grigio-brunastre, poi rosate.",
        weight: "decisiva",
      },
      {
        test: "taglia",
        do: "Guarda dimensioni e consistenza.",
        edible: "Carnoso e sodo, cappello 4–12 cm.",
        lookalike: "Sottile e fragile, cappello 2–5 cm, conico con un umbone.",
        weight: "conferma",
      },
      {
        test: "crescita",
        do: "Guarda dove cresce.",
        edible: "Abetine e faggete di montagna, mezzo sepolto negli aghi, alla fusione della neve.",
        lookalike: "Prati, radure erbose e boschi di conifere, in primavera.",
        weight: "indizio",
      },
    ],
    traps: [
      "Il dormiente giovane è chiaro e può essere piccolo: lamelle cerose e sporata bianca contano più della taglia.",
      "In primavera ci sono altri funghi grigi a spore rosa (Entoloma clypeatum, E. saundersii) sotto rosacee: la sporata rosa li esclude tutti.",
      "Non assaggiare: gli entolomi danno gastroenteriti anche gravi.",
    ],
    traits: [
      { label: "Taglia", edible: "Cappello 4–12 cm, carnoso e sodo, spesso mezzo sepolto negli aghi", lookalike: "Cappello 2–5 cm, sottile e fragile, conico con un umbone" },
      { label: "Lamelle", edible: "Spesse, rade, cerose; bianche poi grigiastre", lookalike: "Grigio-brunastre, poi rosate: le spore sono rosa" },
      { label: "Sporata", edible: "Bianca", lookalike: "Rosa salmone" },
      { label: "Colore", edible: "Bianco-grigio da giovane, poi grigio ardesia e nerastro", lookalike: "Bruno scuro, schiarisce asciugando" },
      { label: "Habitat", edible: "Abetine, peccete e faggete di montagna, alla fusione della neve", lookalike: "Boschi di conifere e radure erbose, in primavera" },
    ],
    risk: "Provoca vomito e diarrea, anche violenti, poche ore dopo il pasto.",
  },
  {
    id: "prugnolo-bastardo-entoloma",
    group: "bosco",
    edible: PRUGNOLO_BASTARDO,
    lookalike: { slug: "entoloma-sinuatum", name: "Entoloma livido", scientific: "Entoloma sinuatum", edibility: "tossico", syndrome: "gastrointestinale" },
    quick:
      "Guarda dove finiscono le lamelle: nel prugnolo bastardo scendono lungo il gambo, nell'entoloma livido si fermano prima, con una piccola tacca. L'odore di farina e le spore rosa li hanno tutti e due: non servono a distinguerli.",
    tests: [
      {
        test: "sotto",
        do: "Taglia il fungo a metà e guarda come le lamelle arrivano al gambo.",
        edible: "Scendono lungo il gambo (decorrenti).",
        lookalike: "Si fermano al gambo con una tacca (smarginate).",
        weight: "decisiva",
      },
      {
        test: "sotto",
        do: "Guarda il colore delle lamelle in un esemplare giovane.",
        edible: "Bianche, poi rosa.",
        lookalike: "Bianco-giallastre, poi rosa salmone.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Passa un dito sul cappello asciutto.",
        edible: "Bianco o grigio chiaro, opaco, come pelle scamosciata.",
        lookalike: "Avorio o grigiastro, liscio.",
        weight: "indizio",
      },
      {
        test: "taglia",
        do: "Misura cappello e gambo di un esemplare adulto.",
        edible: "Cappello 3–12 cm, gambo corto, 2–8 cm.",
        lookalike: "Cappello 6–20 cm, gambo robusto, fino a 20 cm.",
        weight: "indizio",
      },
    ],
    traps: [
      "Qualche entoloma ha le lamelle che scendono un poco sul gambo: non fermarti a questa prova sola.",
      "La sporata è rosa in tutti e due: non li distingue.",
      "L'odore di farina è forte nel prugnolo bastardo, ma può averlo anche l'entoloma.",
      "Un entoloma giovane è piccolo e chiaro come un prugnolo bastardo, e ne esiste una forma senza giallo nelle lamelle.",
      "Il prugnolo bastardo si confonde ancora più facilmente con le clitocibi bianche, velenose: guarda anche quella coppia.",
    ],
    traits: [
      { label: "Lamelle", edible: "Scendono lungo il gambo; bianche, poi rosa", lookalike: "Smarginate vicino al gambo; giallastre, poi rosa salmone" },
      { label: "Cappello", edible: "Bianco o grigio chiaro, scamosciato", lookalike: "Avorio o grigiastro, liscio" },
      { label: "Taglia", edible: "Cappello 3–12 cm, gambo corto", lookalike: "Cappello 6–20 cm, gambo robusto" },
      { label: "Sporata", edible: "Rosa", lookalike: "Rosa: non distingue" },
      { label: "Odore", edible: "Forte, di farina fresca", lookalike: "Di farina o sgradevole: non distingue" },
    ],
    risk: "L'entoloma livido dà vomito, diarrea e dolori forti, che possono durare a lungo. In Francia lo scambio con il prugnolo bastardo è una causa nota di avvelenamento.",
  },
  {
    id: "prugnolo-bastardo-clitocibe",
    group: "bosco",
    edible: PRUGNOLO_BASTARDO,
    lookalike: { slug: "clitocybe-rivulosa", name: "Clitocibe biancastra", scientific: "Collybia rivulosa", edibility: "tossico", syndrome: "muscarinica" },
    quick:
      "Fai la sporata: rosa nel prugnolo bastardo, bianca nella clitocibe. Tutti e due sono bianchi, con le lamelle che scendono sul gambo, e a occhio si confondono facilmente: senza la sporata non decidere.",
    tests: [
      {
        test: "sporata",
        do: "Lascia un cappello, lamelle in giù, su un foglio metà bianco e metà nero per qualche ora.",
        edible: "Rosa.",
        lookalike: "Bianca.",
        weight: "decisiva",
      },
      {
        test: "sotto",
        do: "Guarda le lamelle di un esemplare adulto e prova a staccarle con un dito.",
        edible: "Rosate, si staccano facilmente dal cappello.",
        lookalike: "Biancastre e fitte, più attaccate alla carne.",
        weight: "conferma",
      },
      {
        test: "odore",
        do: "Stropiccia un pezzo di cappello e annusa.",
        edible: "Forte, di farina fresca.",
        lookalike: "Debole, poco caratteristico.",
        weight: "indizio",
      },
      {
        test: "taglia",
        do: "Misura il cappello.",
        edible: "3–12 cm, carnoso.",
        lookalike: "1–6 cm.",
        weight: "indizio",
      },
      {
        test: "crescita",
        do: "Guarda dove cresce.",
        edible: "Soprattutto nei boschi, spesso vicino ai porcini.",
        lookalike: "Prati, bordi delle strade, parchi.",
        weight: "indizio",
      },
    ],
    traps: [
      "Nei giovani le lamelle del prugnolo bastardo sono ancora bianche, e quelle vecchie della clitocibe possono avere un riflesso rosato: guarda la polvere delle spore.",
      "Ci sono anche clitocibi bianche di bosco, velenose allo stesso modo: il posto non basta.",
      "Controlla ogni esemplare: una sola clitocibe nel mucchio può bastare a star male.",
    ],
    traits: [
      { label: "Sporata", edible: "Rosa", lookalike: "Bianca" },
      { label: "Lamelle", edible: "Bianche poi rosa, facili da staccare", lookalike: "Biancastre e fitte" },
      { label: "Cappello", edible: "3–12 cm, carnoso, scamosciato", lookalike: "1–6 cm, come infarinato" },
      { label: "Odore", edible: "Forte, di farina fresca", lookalike: "Debole" },
      { label: "Habitat", edible: "Boschi e margini", lookalike: "Prati, bordi delle strade, parchi" },
    ],
    risk: "La muscarina dà sudore, saliva abbondante, vomito, vista annebbiata e respiro difficile, spesso entro mezz'ora. C'è un antidoto, l'atropina: serve il pronto soccorso.",
  },
  {
    id: "pioppino-galerina",
    group: "legno",
    edible: { slug: "cyclocybe-cylindracea", name: "Pioppino", scientific: "Cyclocybe cylindracea", edibility: "commestibile" },
    lookalike: { slug: "galerina-marginata", name: "Galerina", scientific: "Galerina marginata", edibility: "mortale", syndrome: "falloidea" },
    quick:
      "Il pioppino è robusto, a cespi fitti, con gambi bianchi grossi un dito e un anello ampio. La Galerina è piccola, color ruggine, con il gambo sottile che annerisce verso la base. Nel dubbio, niente funghetti bruni dal legno.",
    tests: [
      {
        test: "gambo",
        do: "Guarda spessore del gambo e anello su esemplari adulti.",
        edible: "Gambo bianco-crema grosso circa 1 cm; anello membranoso ampio e persistente.",
        lookalike: "Gambo di pochi mm, bruno che annerisce in basso, con fibrille argentee; anello sottile, presto ridotto a una zona bruna.",
        weight: "decisiva",
      },
      {
        test: "crescita",
        do: "Guarda il cespo intero.",
        edible: "Cespi grossi, cappelli 4–10 cm.",
        lookalike: "Gruppetti o cespetti, cappelli 1,5–5 cm.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda colore e orlo del cappello.",
        edible: "Bruno nocciola al centro, quasi bianco all'orlo, spesso screpolato.",
        lookalike: "Bruno miele uniforme, lucido, striato all'orlo da bagnato.",
        weight: "conferma",
      },
      {
        test: "sporata",
        do: "Lascia un cappello su carta bianca per qualche ora.",
        edible: "Bruno tabacco scuro.",
        lookalike: "Bruno ruggine, più ocra.",
        weight: "indizio",
      },
    ],
    traps: [
      "I pioppini giovani sono piccoli e bruno scuri: proprio quelli si confondono. Raccogli solo esemplari adulti e riconoscibili.",
      "La sporata è bruna in entrambi: per un profano non aiuta.",
      "La galerina vive anche su legno di latifoglia, a volte vicino ai pioppini.",
    ],
    traits: [
      { label: "Taglia", edible: "Cappello 4–10 cm, gambo spesso ~1 cm", lookalike: "Cappello 1,5–5 cm, gambo di pochi millimetri" },
      { label: "Cappello", edible: "Bruno nocciola al centro, quasi bianco al margine", lookalike: "Bruno miele o ruggine, striato al margine da bagnato" },
      { label: "Gambo e anello", edible: "Bianco-crema, fibroso; anello membranoso ampio", lookalike: "Bruno che annerisce in basso, fibrille argentee; anello sottile e fugace" },
      { label: "Legno", edible: "Pioppo e salice, vivi o morti, in pianura", lookalike: "Ceppi e legno marcio di conifere e latifoglie, dalla pianura alla montagna" },
    ],
    risk: "La Galerina contiene le stesse amatossine dell'Amanita phalloides: i sintomi arrivano dopo 6–24 ore, quando il fegato è già colpito. Pochi esemplari possono uccidere.",
  },
  {
    id: "pioppino-foliota",
    group: "legno",
    edible: { slug: "cyclocybe-cylindracea", name: "Pioppino", scientific: "Cyclocybe cylindracea", edibility: "commestibile" },
    lookalike: { slug: "pholiota-populnea", name: "Foliota del pioppo", scientific: "Hemipholiota populnea", edibility: "non commestibile" },
    quick:
      "Guarda cappello e gambo: la foliota del pioppo è coperta di fiocchi bianchi, come di cotone, e ha il gambo tozzo e grosso. Il pioppino non ha fiocchi e ha il gambo slanciato. Il pioppo e la polvere bruna delle spore li hanno in comune.",
    tests: [
      {
        test: "gambo",
        do: "Guarda la superficie e lo spessore del gambo sotto l'anello.",
        edible: "Slanciato, senza fiocchi, 1–1,5 cm, bianco-crema.",
        lookalike: "Coperto di fiocchi bianchi, grosso 2–6 cm, gonfio alla base.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Guarda la superficie e l'orlo del cappello.",
        edible: "Senza fiocchi, 4–10 cm; col secco si screpola.",
        lookalike: "6–20 cm, con larghi fiocchi bianchi e brandelli di velo all'orlo.",
        weight: "conferma",
      },
      {
        test: "crescita",
        do: "Guarda come cresce sul pioppo.",
        edible: "A cespi, con molti gambi uniti.",
        lookalike: "Isolata, a gruppi o a cespi, spesso sui tagli dei tronchi.",
        weight: "indizio",
      },
      {
        test: "odore",
        do: "Annusa la carne tagliata.",
        edible: "Gradevole.",
        lookalike: "Debole o sgradevole.",
        weight: "indizio",
      },
    ],
    traps: [
      "Crescono sullo stesso legno, il pioppo: l'albero non aiuta.",
      "La sporata è bruna in tutti e due: non li distingue.",
      "Sotto i fiocchi il cappello è liscio e bruno: se ne restano pochi, guarda il gambo.",
      "Non assaggiare funghi bruni del legno: potrebbe esserci una Galerina, mortale.",
    ],
    traits: [
      { label: "Cappello", edible: "Senza fiocchi, bruno al centro e chiaro all'orlo, 4–10 cm", lookalike: "Bruno giallastro con fiocchi bianchi, 6–20 cm" },
      { label: "Gambo", edible: "Slanciato, senza fiocchi, 1–1,5 cm", lookalike: "Tozzo, fioccoso, 2–6 cm" },
      { label: "Lamelle", edible: "Crema, poi bruno tabacco", lookalike: "Biancastre, poi bruno cannella" },
      { label: "Crescita", edible: "Cespi fitti", lookalike: "Isolata, a gruppi o a cespi" },
    ],
    risk: "Non si mangia: ha un sapore amaro e sgradevole. Il rischio più serio è un altro: chi raccoglie funghi bruni dal legno senza controllarli uno per uno può prendere anche una Galerina, che è mortale.",
  },
  {
    id: "pleuroto-pleurocybella",
    group: "legno",
    edible: { slug: "pleurotus-ostreatus", name: "Pleuroto", scientific: "Pleurotus ostreatus", edibility: "commestibile" },
    lookalike: { slug: "pleurocybella-porrigens", name: "Pleurocybella", scientific: "Pleurocybella porrigens", edibility: "mortale", syndrome: "encefalopatica" },
    quick:
      "Il pleuroto è carnoso, grigio o bruno, e cresce sulle latifoglie soprattutto d'inverno. La Pleurocybella è bianco candido, sottile come carta, e vive solo su ceppi di conifera in montagna, d'estate e d'autunno.",
    tests: [
      {
        test: "crescita",
        do: "Guarda su che legno cresce.",
        edible: "Latifoglie: faggio, pioppo, salice, noce.",
        lookalike: "Conifere: ceppi e tronchi marci di abete rosso, abete bianco, pino.",
        weight: "decisiva",
      },
      {
        test: "tocco",
        do: "Spezza un cappello e guarda lo spessore.",
        edible: "Carnoso, carne di 1–2 cm, elastica.",
        lookalike: "Sottile come carta (1–3 mm), fragile.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Guarda il colore.",
        edible: "Grigio ardesia, bruno o beige (crema nel pleuroto polmonario).",
        lookalike: "Bianco puro.",
        weight: "conferma",
      },
      {
        test: "stagione",
        do: "Guarda il mese.",
        edible: "Ottobre–aprile, dopo il freddo (il polmonario d'estate).",
        lookalike: "Agosto–ottobre, in montagna.",
        weight: "indizio",
      },
    ],
    traps: [
      "Pleurotus pulmonarius, chiaro e d'estate, si avvicina per colore e stagione: guarda legno e spessore.",
      "La sporata è chiara in tutti e due: non aiuta.",
      "Su legno di conifera crescono anche altri piccoli funghi bianchi a ventaglio (Crepidotus e simili): non raccoglierli.",
    ],
    traits: [
      { label: "Colore", edible: "Grigio ardesia, bruno o beige", lookalike: "Bianco puro" },
      { label: "Spessore", edible: "Carnoso, carne di 1–2 cm", lookalike: "Sottile e fragile, carne di 1–2 mm" },
      { label: "Legno", edible: "Latifoglie: faggio, pioppo, salice, noce", lookalike: "Conifere: ceppi marcescenti di abete e larice" },
      { label: "Stagione", edible: "Ottobre–aprile, dopo il freddo", lookalike: "Agosto–ottobre" },
    ],
    risk: "In Giappone ha causato encefalopatie acute anche mortali, soprattutto in persone con malattie renali: oggi è considerata pericolosa ovunque.",
  },
  {
    id: "griffone-meripilo",
    group: "legno",
    edible: { slug: "grifola-frondosa", name: "Griffone", scientific: "Grifola frondosa", edibility: "commestibile" },
    lookalike: { slug: "meripilus-giganteus", name: "Meripilo", scientific: "Meripilus giganteus", edibility: "commestibile" },
    quick:
      "Graffia la carne o premi i pori e aspetta mezz'ora: il meripilo annerisce, il griffone no. Poi conta i cappelli: decine di piccoli nel griffone, pochi ventagli larghi nel meripilo.",
    tests: [
      {
        test: "taglio",
        do: "Premi i pori o graffia la carne e aspetta 10–30 minuti.",
        edible: "Non cambia.",
        lookalike: "Diventa bruna, poi nera.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Guarda numero e taglia dei cappelli.",
        edible: "Tanti cappellini grigio-bruni di 2–7 cm su rami da un tronco comune.",
        lookalike: "Pochi ventagli bruni larghi 10–30 cm, sovrapposti.",
        weight: "conferma",
      },
      {
        test: "crescita",
        do: "Guarda l'albero alla base.",
        edible: "Querce e castagni.",
        lookalike: "Soprattutto faggi, a volte querce.",
        weight: "indizio",
      },
    ],
    traps: [
      "Il meripilo giovane è commestibile, da vecchio è coriaceo: l'errore non è pericoloso.",
      "Anche Polyporus umbellatus (cappellini con gambetti centrali) cresce a cespi ed è commestibile.",
    ],
    traits: [
      { label: "Cappelli", edible: "Decine di cappellini grigio-bruni di 2–7 cm, su rametti da un ceppo comune", lookalike: "Pochi ventagli bruni larghi 10–30 cm, sovrapposti" },
      { label: "Al tocco", edible: "Non cambia colore", lookalike: "Annerisce in 10–30 minuti" },
      { label: "Albero", edible: "Querce e castagni", lookalike: "Soprattutto faggi, a volte querce" },
    ],
    risk: "Nessun pericolo: il meripilo giovane si mangia, da vecchio è coriaceo e acidulo.",
  },
  {
    id: "chiodino-galerina",
    group: "legno",
    edible: CHIODINO,
    lookalike: { slug: "galerina-marginata", name: "Galerina", scientific: "Galerina marginata", edibility: "mortale", syndrome: "falloidea" },
    quick:
      "Guarda il colore delle spore: lasciano una polvere bianca sui cappelli sotto nel chiodino, bruno ruggine nella Galerina. Poi il cappello: squamette scure al centro nel chiodino, liscio e lucido nella Galerina.",
    tests: [
      {
        test: "sporata",
        do: "Stacca un singolo cappello e lascialo per qualche ora su carta nera e bianca.",
        edible: "Bianca.",
        lookalike: "Bruno ruggine.",
        weight: "decisiva",
      },
      {
        test: "sotto",
        do: "Guarda il colore delle lamelle.",
        edible: "Bianche o crema, a volte macchiate di bruno nei vecchi.",
        lookalike: "Ocra, poi bruno ruggine.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda il centro del cappello.",
        edible: "Miele o bruno, con squamette o peli scuri.",
        lookalike: "Liscio e lucido, striato all'orlo da bagnato.",
        weight: "conferma",
      },
      {
        test: "anello",
        do: "Guarda l'anello.",
        edible: "Cotonoso, bianco o giallastro, evidente.",
        lookalike: "Sottile, fugace, sporcato di bruno dalle spore.",
        weight: "conferma",
      },
    ],
    traps: [
      "La polvere bianca sui cappelli di una galerina può venire dai chiodini sopra: fai la sporata sul singolo fungo, su carta.",
      "La galerina può crescere in mezzo ai chiodini, sullo stesso ceppo: controlla ogni fungo.",
      "La pioggia lava le squamette del chiodino e lo rende liscio come la galerina.",
    ],
    traits: [
      { label: "Spore", edible: "Bianche", lookalike: "Bruno ruggine" },
      { label: "Cappello", edible: "Miele o bruno, con squamette scure al centro", lookalike: "Liscio, bruno miele, striato all'orlo da bagnato" },
      { label: "Anello", edible: "Cotonoso, bianco o giallastro, evidente", lookalike: "Sottile e fugace, sporcato di bruno dalle spore" },
      { label: "Crescita", edible: "Cespi grossi di decine di funghi, in autunno", lookalike: "Piccoli gruppi su legno marcio, anche sullo stesso ceppo dei chiodini" },
    ],
    risk: "La Galerina contiene le stesse amatossine dell'Amanita phalloides: i sintomi arrivano dopo 6–24 ore, quando il fegato è già colpito. Pochi esemplari mescolati ai chiodini possono uccidere.",
  },
  {
    id: "chiodino-falso-chiodino",
    group: "legno",
    edible: CHIODINO,
    lookalike: { slug: "hypholoma-fasciculare", name: "Falso chiodino", scientific: "Hypholoma fasciculare", edibility: "tossico", syndrome: "gastrointestinale" },
    quick: "Guarda sotto il cappello: lamelle bianco-crema nel chiodino, giallo verdastre e poi nerastre nel falso chiodino. Il falso chiodino è giallo zolfo, senza anello e amarissimo.",
    tests: [
      {
        test: "sotto",
        do: "Guarda sotto il cappello.",
        edible: "Bianche o crema.",
        lookalike: "Giallo zolfo-verdastre, poi oliva e bruno-viola scuro.",
        weight: "decisiva",
      },
      {
        test: "sporata",
        do: "Lascia un cappello su carta bianca per qualche ora.",
        edible: "Bianca.",
        lookalike: "Bruno-viola scuro, quasi nera.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Guarda il colore.",
        edible: "Miele o bruno, squamette scure al centro.",
        lookalike: "Giallo zolfo, centro arancio, liscio.",
        weight: "conferma",
      },
      {
        test: "anello",
        do: "Guarda il gambo sotto le lamelle.",
        edible: "Anello cotonoso, evidente.",
        lookalike: "Nessun anello: solo fibrille scurite dalle spore.",
        weight: "conferma",
      },
    ],
    traps: [
      "I chiodini vecchi hanno lamelle brunastre e sembrano sporchi: fai la sporata.",
      "Hypholoma capnoides (sulle conifere) ha lamelle grigie e sapore dolce; H. lateritium è rosso mattone e amaro: nessuno dei due ha lamelle bianche.",
      "Mai assaggiare funghetti bruni del legno: potrebbe essere una galerina.",
    ],
    traits: [
      { label: "Colore", edible: "Miele o bruno", lookalike: "Giallo zolfo, centro arancio" },
      { label: "Lamelle", edible: "Bianche o crema", lookalike: "Giallo verdastre, poi oliva e bruno violacee" },
      { label: "Sporata", edible: "Bianca", lookalike: "Bruno-viola scuro, quasi nera" },
      { label: "Anello", edible: "Cotonoso, evidente", lookalike: "Assente: solo fibrille sul gambo" },
      { label: "Sapore", edible: "Dolce, appena astringente", lookalike: "Amarissimo" },
    ],
    risk: "Provoca vomito, diarrea e crampi poche ore dopo il pasto; in dosi abbondanti l'intossicazione può essere seria.",
  },
  {
    id: "chiodino-foliota",
    group: "legno",
    edible: CHIODINO,
    lookalike: { slug: "pholiota-squarrosa", name: "Foliota squarrosa", scientific: "Pholiota squarrosa", edibility: "non commestibile" },
    quick:
      "Guarda le squame e fai la sporata: la foliota è coperta di squame grosse, rialzate e ricurve anche sul gambo, e lascia una polvere bruno ruggine. Il chiodino ha squamette fini solo al centro del cappello e la sporata bianca.",
    tests: [
      {
        test: "sporata",
        do: "Lascia un cappello su carta bianca per qualche ora.",
        edible: "Bianca.",
        lookalike: "Bruno ruggine.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Guarda le squame su cappello e gambo.",
        edible: "Squamette fini e scure, solo al centro del cappello.",
        lookalike: "Squame grosse, rialzate e ricurve, ocra su fondo giallo, anche sul gambo sotto l'anello.",
        weight: "conferma",
      },
      {
        test: "sotto",
        do: "Guarda il colore delle lamelle.",
        edible: "Bianche o crema.",
        lookalike: "Giallastre, poi bruno ruggine.",
        weight: "conferma",
      },
    ],
    traps: [
      "La foliota cresce a cespi alla base di alberi vivi, come il chiodino: guarda le squame grosse e ricurve anche sul gambo.",
      "Le squamette del chiodino giovane possono sembrare ruvide: la sporata bianca decide.",
      "Mai assaggiare funghetti bruni del legno: potrebbe esserci una Galerina.",
    ],
    traits: [
      { label: "Cappello", edible: "Miele o bruno, squamette fini e scure al centro", lookalike: "Giallo paglia, coperto di squame grosse, rialzate e ricurve" },
      { label: "Gambo", edible: "Fibroso, con fiocchi sotto l'anello", lookalike: "Squamoso come il cappello sotto l'anello" },
      { label: "Lamelle", edible: "Bianche o crema", lookalike: "Giallastre, poi bruno ruggine" },
      { label: "Sporata", edible: "Bianca", lookalike: "Bruno ruggine" },
    ],
    risk: "Non è mortale, ma non si mangia: è amarognola e in qualcuno ha dato disturbi gastrointestinali. Lo stesso vale per l'ifoloma laterizio, rosso mattone e amaro.",
  },
  {
    id: "kuehneromyces-galerina",
    group: "legno",
    edible: { slug: "kuehneromyces-mutabilis", name: "Kuehneromyces", scientific: "Kuehneromyces mutabilis", edibility: "commestibile" },
    lookalike: { slug: "galerina-marginata", name: "Galerina", scientific: "Galerina marginata", edibility: "mortale", syndrome: "falloidea" },
    quick:
      "Lascia nel bosco tutti e due: nessuna prova sul campo li separa con certezza. Di solito il Kuehneromyces ha squamette brune sotto l'anello, la Galerina un gambo liscio con fibre argentee, ma anche la Galerina può avere squame. Per esserne sicuri serve il microscopio.",
    tests: [
      {
        test: "microscopio",
        do: "Porta tutto il raccolto, con i funghi interi, all'ispettorato micologico.",
        edible: "Spore piccole e lisce.",
        lookalike: "Spore più grandi e verrucose.",
        weight: "decisiva",
      },
      {
        test: "gambo",
        do: "Guarda il gambo sotto l'anello, meglio con una lente.",
        edible: "Bruno e coperto di piccole squame, chiaro e liscio sopra l'anello.",
        lookalike: "Quasi liscio, con fibre argentee; a volte però ha delle squame.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda i cappelli che si stanno asciugando.",
        edible: "Schiarisce dal centro: disco chiaro e orlo scuro.",
        lookalike: "Schiarisce dall'orlo verso il centro.",
        weight: "indizio",
      },
      {
        test: "odore",
        do: "Schiaccia un pezzetto di carne tra le dita e annusa. Non assaggiare.",
        edible: "Gradevole, di fungo.",
        lookalike: "Di farina, ma a volte non si sente.",
        weight: "indizio",
      },
    ],
    traps: [
      "La sporata è bruna in tutti e due: qui non aiuta.",
      "La Galerina può crescere in mezzo ai cespi di Kuehneromyces: averne riconosciuto uno non dice niente degli altri.",
      "Il disegno chiaro e scuro del cappello si vede solo mentre si asciuga, e nei due funghi può ingannare.",
      "La Galerina preferisce le conifere ma vive anche sulle latifoglie: il legno non decide.",
    ],
    traits: [
      { label: "Gambo sotto l'anello", edible: "Con squamette brune", lookalike: "Quasi liscio, a fibre argentee; a volte con squame" },
      { label: "Cappello", edible: "3–8 cm; asciugando, chiaro al centro", lookalike: "1,5–5 cm; asciugando, chiaro all'orlo" },
      { label: "Crescita", edible: "Cespi fitti, soprattutto su latifoglie", lookalike: "Gruppi o piccoli cespi, su conifere e latifoglie" },
      { label: "Odore", edible: "Di fungo", lookalike: "Di farina, incostante" },
      { label: "Spore al microscopio", edible: "Lisce, 6–8 µm", lookalike: "Verrucose, 7–11 µm" },
    ],
    risk: "La Galerina contiene le amatossine della tignosa verdognola: può uccidere. Il Kuehneromyces è nell'elenco dei funghi vendibili, ma la guida della Regione Piemonte dice che sarebbe più corretto sconsigliarlo proprio per questo scambio, e in Svizzera e Polonia si può vendere solo coltivato.",
  },
  {
    id: "mazza-lepiota",
    group: "prati",
    edible: { slug: "macrolepiota-procera", name: "Mazza di tamburo", scientific: "Macrolepiota procera", edibility: "commestibile" },
    lookalike: { slug: "lepiota-brunneoincarnata", name: "Lepiota bruno-incarnata", scientific: "Lepiota brunneoincarnata", edibility: "mortale", syndrome: "falloidea" },
    quick:
      "Guarda la taglia e il gambo: la mazza di tamburo ha il cappello oltre i 10 cm e un gambo alto e tigrato con un anello doppio che scorre. Le lepiote mortali sono piccole, sotto i 10 cm, senza anello scorrevole.",
    tests: [
      {
        test: "taglia",
        do: "Misura il cappello aperto.",
        edible: "10–30 cm, gambo 15–40 cm.",
        lookalike: "2–6 cm, gambo 3–6 cm.",
        weight: "decisiva",
      },
      {
        test: "anello",
        do: "Prova a far scorrere l'anello sul gambo.",
        edible: "Doppio, spesso, scorre su e giù.",
        lookalike: "Solo una zona fioccosa, fissa.",
        weight: "decisiva",
      },
      {
        test: "gambo",
        do: "Guarda la superficie del gambo.",
        edible: "Bande brune a pelle di serpente su fondo chiaro.",
        lookalike: "Fasce di squamette rosso vinose sotto la zona dell'anello.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda squame e centro del cappello.",
        edible: "Squame brune su fondo crema, umbone bruno liscio al centro.",
        lookalike: "Squamette bruno-vinose in cerchi su fondo rosato.",
        weight: "conferma",
      },
    ],
    traps: [
      "Le mazze giovani ancora chiuse sono piccole: raccoglile solo se vedi gambo tigrato e anello doppio.",
      "Esistono mazze minori (Macrolepiota mastoidea, M. excoriata) sotto i 10 cm con anello scorrevole: commestibili, ma da lasciare a chi le conosce.",
      "La sporata è bianca in tutte le lepiote: non aiuta.",
    ],
    traits: [
      { label: "Taglia", edible: "Cappello 10–30 cm, gambo 15–40 cm", lookalike: "Cappello 2–6 cm, gambo 3–6 cm" },
      { label: "Cappello", edible: "Squame brune su fondo crema, umbone liscio bruno", lookalike: "Squamette rosso vinose o brune su fondo rosato" },
      { label: "Gambo", edible: "Bande brune a pelle di serpente", lookalike: "Fasce di squamette vinose sotto una zona anulare" },
      { label: "Anello", edible: "Doppio, spesso, scorre lungo il gambo", lookalike: "Solo una traccia fioccosa, fissa" },
      { label: "Habitat", edible: "Radure, margini e prati vicini al bosco", lookalike: "Prati, parchi, giardini e margini, spesso nell'erba bassa" },
    ],
    risk: "Le piccole lepiote come L. brunneoincarnata e L. josserandii contengono amatossine come l'Amanita phalloides: danni al fegato dopo 6–24 ore, spesso mortali.",
  },
  {
    id: "mazza-clorofillo",
    group: "prati",
    edible: { slug: "macrolepiota-procera", name: "Mazza di tamburo", scientific: "Macrolepiota procera", edibility: "commestibile" },
    lookalike: { slug: "chlorophyllum-rhacodes", name: "Falsa mazza di tamburo", scientific: "Chlorophyllum rhacodes", edibility: "tossico", syndrome: "gastrointestinale" },
    quick:
      "Guarda il gambo e taglia la carne: la mazza di tamburo ha il gambo alto e tigrato a bande brune e la carne bianca che non cambia colore. La falsa mazza ha il gambo liscio, senza bande, con un grosso bulbo, e la carne che al taglio arrossa subito.",
    tests: [
      {
        test: "gambo",
        do: "Guarda la superficie del gambo.",
        edible: "Alto e slanciato, con bande brune a pelle di serpente.",
        lookalike: "Liscio e biancastro, senza bande; più corto e tozzo.",
        weight: "decisiva",
      },
      {
        test: "taglio",
        do: "Taglia gambo e cappello e aspetta un minuto.",
        edible: "Carne bianca, non cambia.",
        lookalike: "Arancio-zafferano subito, poi rosso-bruno.",
        weight: "decisiva",
      },
      {
        test: "base",
        do: "Estrai il fungo intero e guarda la base.",
        edible: "Bulbo arrotondato.",
        lookalike: "Bulbo grosso e netto, spesso con un orlo.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda il centro e le squame.",
        edible: "Umbone bruno liscio al centro, squame piccole e piatte.",
        lookalike: "Calotta bruna centrale piatta, squame grosse e rialzate come tegole.",
        weight: "conferma",
      },
      {
        test: "sotto",
        do: "Strofina le lamelle con un dito.",
        edible: "Restano chiare.",
        lookalike: "Si macchiano di rosso mattone.",
        weight: "indizio",
      },
    ],
    traps: [
      "Col secco l'arrossamento della falsa mazza è più lento: aspetta qualche minuto e taglia anche il cappello.",
      "La mazza vecchia può avere la carne del gambo appena brunastra: non è il rosso-arancio immediato.",
      "La sporata è bianca in tutte e due: non aiuta.",
    ],
    traits: [
      { label: "Gambo", edible: "Alto 15–40 cm, slanciato, con bande brune a pelle di serpente", lookalike: "Più corto e tozzo, liscio e biancastro, senza bande" },
      { label: "Base del gambo", edible: "Bulbo arrotondato", lookalike: "Bulbo grosso e marcato, spesso con un orlo netto" },
      { label: "Carne al taglio", edible: "Bianca, non cambia colore", lookalike: "Arrossa subito (rosso-arancio), poi diventa bruna" },
      {
        label: "Cappello",
        edible: "10–30 cm, squame brune su fondo crema, umbone bruno liscio al centro",
        lookalike: "8–20 cm, più compatto, con squame grosse e rialzate come tegole",
      },
      { label: "Lamelle al tocco", edible: "Bianche, restano chiare", lookalike: "Si macchiano di rosso mattone" },
      {
        label: "Habitat",
        edible: "Radure, margini e prati vicini al bosco, castagneti radi",
        lookalike: "Margini ombrosi, robinieti, giardini e cumuli di compost: posti ricchi di azoto",
      },
    ],
    risk: "Cruda è velenosa e anche cotta può dare vomito, diarrea e crampi poco dopo il pasto; alcune persone sono allergiche. In Piemonte è la seconda confusione tossica per frequenza: 13 intossicazioni dal 2019 al 2025.",
  },
  {
    id: "mazza-panterina",
    group: "prati",
    edible: { slug: "macrolepiota-procera", name: "Mazza di tamburo", scientific: "Macrolepiota procera", edibility: "commestibile" },
    lookalike: { slug: "amanita-pantherina", name: "Tignosa bruna", scientific: "Amanita pantherina", edibility: "tossico", syndrome: "panterinica" },
    quick:
      "Estrai il fungo intero e guarda il gambo: la mazza di tamburo ha bande brune a pelle di serpente e un bulbo senza orlo; la tignosa bruna ha il gambo bianco e liscio e un bulbo con un orlo a colletto. Il pericolo è nelle mazze giovani, ancora chiuse.",
    tests: [
      {
        test: "base",
        do: "Scava ed estrai il fungo intero.",
        edible: "Bulbo arrotondato, nessuna volva.",
        lookalike: "Bulbo con un orlo netto a colletto e cercini sopra.",
        weight: "decisiva",
      },
      {
        test: "gambo",
        do: "Guarda la superficie del gambo.",
        edible: "Bande brune a pelle di serpente.",
        lookalike: "Bianco e liscio.",
        weight: "decisiva",
      },
      {
        test: "anello",
        do: "Prova a far scorrere l'anello.",
        edible: "Doppio, spesso, scorre.",
        lookalike: "Membranoso, liscio, fisso, pendente.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda la superficie.",
        edible: "Pellicola bruna che si rompe in squame; centro bruno liscio.",
        lookalike: "Bruno con verruche bianche staccabili; orlo striato.",
        weight: "conferma",
      },
    ],
    traps: [
      "La pioggia lava le verruche della panterina: guarda gambo e base.",
      "Tagliando il gambo a metà si perde il bulbo con l'orlo: raccogli intero.",
      "La sporata è bianca in tutte e due: non aiuta.",
    ],
    traits: [
      { label: "Base", edible: "Bulbo arrotondato, senza volva", lookalike: "Bulbo con un orlo netto a colletto e cercini sopra" },
      { label: "Gambo", edible: "Bande brune a pelle di serpente", lookalike: "Bianco e liscio" },
      { label: "Anello", edible: "Doppio, spesso, scorre lungo il gambo", lookalike: "Membranoso, liscio, fisso" },
      { label: "Cappello", edible: "Pellicola bruna rotta in squame, centro bruno liscio", lookalike: "Bruno con verruche bianche che si staccano, orlo striato" },
      { label: "Taglia", edible: "Cappello 10–30 cm, gambo 15–40 cm", lookalike: "Cappello 5–12 cm, gambo 6–12 cm" },
    ],
    risk: "La tignosa bruna dà la sindrome panterinica: confusione, agitazione, allucinazioni e poi un sonno profondo, poco dopo il pasto.",
  },
  {
    id: "prataiolo-xantodermo",
    group: "prati",
    edible: PRATAIOLO,
    lookalike: { slug: "agaricus-xanthodermus", name: "Prataiolo giallo", scientific: "Agaricus xanthodermus", edibility: "tossico", syndrome: "gastrointestinale" },
    quick:
      "Taglia la base del gambo e annusa: nel prataiolo giallo la carne diventa subito giallo cromo e sa di inchiostro o di fenolo. Il prataiolo resta bianco o rosa appena e ha un buon odore di fungo.",
    tests: [
      {
        test: "taglio",
        do: "Taglia il gambo alla base, proprio dove entra nel terreno.",
        edible: "Bianca o appena rosata.",
        lookalike: "Giallo cromo vivo, subito.",
        weight: "decisiva",
      },
      {
        test: "odore",
        do: "Annusa la base tagliata; meglio ancora scalda un pezzetto in padella.",
        edible: "Gradevole, di fungo.",
        lookalike: "Di inchiostro, fenolo o ospedale, più forte scaldato.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Strofina l'orlo del cappello con il dito.",
        edible: "Non ingiallisce o appena.",
        lookalike: "Ingiallisce subito, poi diventa brunastro.",
        weight: "conferma",
      },
      {
        test: "anello",
        do: "Guarda l'anello.",
        edible: "Sottile e fugace.",
        lookalike: "Ampio, doppio, persistente.",
        weight: "conferma",
      },
      {
        test: "reagente",
        do: "Solo micologi: una goccia di idrossido di potassio (KOH) al 10% sul cappello.",
        edible: "Nessuna reazione.",
        lookalike: "Giallo vivo.",
        weight: "conferma",
      },
    ],
    traps: [
      "Il giallo dura pochi minuti, poi vira al bruno: guarda subito dopo il taglio.",
      "Anche i prataioli che sanno di anice (A. arvensis, A. silvicola) ingialliscono al tocco ma non alla base del gambo: annusa.",
      "Agaricus moelleri, con squamette grigie, ha lo stesso odore di fenolo ed è tossico come lo xantodermo.",
    ],
    traits: [
      { label: "Base del gambo al taglio", edible: "Bianca o appena rosata", lookalike: "Giallo cromo vivo, subito" },
      { label: "Odore", edible: "Gradevole, di fungo", lookalike: "Di inchiostro, fenolo o ospedale, più forte in cottura" },
      { label: "Cappello", edible: "Bianco sericeo, arrotondato", lookalike: "Bianco che ingiallisce al tocco, squadrato da giovane" },
      { label: "Anello", edible: "Sottile, fugace", lookalike: "Ampio, doppio, persistente" },
      { label: "Habitat", edible: "Pascoli e prati concimati", lookalike: "Giardini, parchi, margini e siepi" },
    ],
    risk: "Provoca vomito, diarrea e crampi poco dopo il pasto, ma non uccide. È la specie tossica che i raccoglitori portano più spesso agli ispettorati del Piemonte. Più grave scambiare un prataiolo giovane per un'amanita bianca: lamelle bianche e volva alla base vogliono dire amanita.",
  },
  {
    id: "maggiore-xantodermo",
    group: "prati",
    edible: { slug: "agaricus-arvensis", name: "Prataiolo maggiore", scientific: "Agaricus arvensis", edibility: "commestibile" },
    lookalike: { slug: "agaricus-xanthodermus", name: "Prataiolo giallo", scientific: "Agaricus xanthodermus", edibility: "tossico", syndrome: "gastrointestinale" },
    quick:
      "Taglia la base del gambo e annusa: il prataiolo giallo diventa subito giallo cromo alla base e sa di inchiostro. Il prataiolo maggiore ingiallisce piano, soprattutto sul cappello e mai alla base, e sa di anice.",
    tests: [
      {
        test: "taglio",
        do: "Taglia il gambo alla base, proprio dove entra nel terreno.",
        edible: "Bianca: ingiallisce piano e poco, mai alla base.",
        lookalike: "Giallo cromo vivo, subito.",
        weight: "decisiva",
      },
      {
        test: "odore",
        do: "Annusa la base tagliata e le lamelle.",
        edible: "Di anice o di mandorla.",
        lookalike: "Di inchiostro, fenolo o ospedale, più forte in cottura.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Guarda la forma del cappello nei funghi giovani.",
        edible: "Arrotondato, a uovo.",
        lookalike: "Squadrato, a trapezio.",
        weight: "conferma",
      },
      {
        test: "anello",
        do: "Guarda la faccia di sotto dell'anello.",
        edible: "Una ruota dentata di lembi.",
        lookalike: "Ampio e spesso, con l'orlo inspessito.",
        weight: "indizio",
      },
      {
        test: "reagente",
        do: "Solo micologi: la reazione di Schäffer (anilina e acido nitrico) sul cappello.",
        edible: "Arancio-rossa.",
        lookalike: "Negativa.",
        weight: "indizio",
      },
    ],
    traps: [
      "Ingialliscono tutti e due al tocco: non conta il giallo sul cappello, conta quello immediato alla base del gambo.",
      "Il giallo alla base dura pochi minuti, poi vira al bruno: guarda subito dopo il taglio.",
      "Agaricus moelleri, con squamette grigie sul cappello, ha lo stesso odore di fenolo ed è tossico come il prataiolo giallo.",
    ],
    traits: [
      { label: "Base al taglio", edible: "Bianca: non diventa mai giallo cromo", lookalike: "Giallo cromo vivo, subito" },
      { label: "Odore", edible: "Di anice o di mandorla", lookalike: "Di inchiostro, fenolo o ospedale" },
      { label: "Cappello", edible: "Bianco, ingiallisce piano col tocco e l'età", lookalike: "Bianco, ingiallisce subito al tocco; squadrato da giovane" },
      { label: "Anello", edible: "Doppio, con una ruota dentata di lembi sotto", lookalike: "Ampio e spesso, con l'orlo inspessito" },
      { label: "Habitat", edible: "Pascoli concimati", lookalike: "Giardini, parchi, margini e siepi" },
    ],
    risk: "Il prataiolo giallo provoca vomito, diarrea e crampi poco dopo il pasto, ma non uccide. È la specie tossica che i raccoglitori portano più spesso agli ispettorati del Piemonte: circa un terzo delle specie tossiche controllate nel 2023 e nel 2024.",
  },
  {
    id: "prataiolo-primaverile",
    group: "prati",
    edible: PRATAIOLO,
    lookalike: { slug: "amanita-verna", name: "Amanite bianche mortali", scientific: "Amanita virosa e A. verna", edibility: "mortale", syndrome: "falloidea" },
    quick:
      "Guarda le lamelle e scava la base: nel prataiolo le lamelle sono rosa, poi brune, e il gambo finisce dritto. Nell'amanita restano bianche e alla base c'è una volva a sacco. Un fungo bianco con le lamelle bianche non va mai nel cestino.",
    tests: [
      {
        test: "sotto",
        do: "Guarda sotto il cappello.",
        edible: "Rosa vivo nei giovani, poi bruno cioccolato.",
        lookalike: "Bianche, sempre.",
        weight: "decisiva",
      },
      {
        test: "base",
        do: "Scava ed estrai il fungo intero.",
        edible: "Dritta, senza volva.",
        lookalike: "Volva bianca a sacco.",
        weight: "decisiva",
      },
      {
        test: "sporata",
        do: "Lascia il cappello su carta bianca per qualche ora.",
        edible: "Bruno cioccolato scuro.",
        lookalike: "Bianca.",
        weight: "decisiva",
      },
      {
        test: "crescita",
        do: "Guarda dove cresce.",
        edible: "Pascoli e prati concimati, lontano dagli alberi.",
        lookalike: "Boschi e loro margini.",
        weight: "indizio",
      },
      {
        test: "reagente",
        do: "Solo micologi: KOH al 10% sul cappello.",
        edible: "Nessuna reazione.",
        lookalike: "Giallo vivo in A. virosa; nella verna le fonti non concordano.",
        weight: "indizio",
      },
    ],
    traps: [
      "I prataioli giovanissimi, ancora chiusi, hanno lamelle rosa pallido quasi bianche: non raccogliere bottoni chiusi.",
      "Tagliando il gambo la volva resta sotto: raccogli il fungo intero.",
      "Ai margini del bosco possono crescere tutti e due: un fungo bianco con lamelle bianche non va mai nel cestino.",
    ],
    traits: [
      { label: "Lamelle", edible: "Rosa vivo nei giovani, poi bruno cioccolato", lookalike: "Bianche, sempre" },
      { label: "Sporata", edible: "Bruno cioccolato", lookalike: "Bianca" },
      { label: "Base del gambo", edible: "Dritta, senza volva", lookalike: "Volva bianca a sacco, spesso nascosta nel terreno" },
      { label: "Anello", edible: "Sottile e fugace", lookalike: "Bianco, membranoso, pendente" },
      {
        label: "Habitat",
        edible: "Pascoli e prati concimati, lontano dagli alberi",
        lookalike: "Boschi e loro margini: conifere e faggi in montagna (virosa), querce e castagni (verna)",
      },
      { label: "Stagione", edible: "Da maggio a ottobre, dopo le piogge", lookalike: "Da luglio a ottobre la virosa, da aprile a giugno la verna" },
    ],
    risk: "Contengono amatossine come la tignosa verdognola: i sintomi arrivano dopo 6–24 ore, quando il fegato è già colpito, e un solo esemplare può uccidere. In Piemonte è confermata l'Amanita virosa dei boschi di montagna.",
  },
  {
    id: "prataiolo-falloide",
    group: "prati",
    edible: PRATAIOLO,
    lookalike: { slug: "amanita-phalloides", name: "Tignosa verdognola pallida", scientific: "Amanita phalloides, anche forma bianca", edibility: "mortale", syndrome: "falloidea" },
    quick:
      "Guarda le lamelle e scava la base: il prataiolo ha lamelle rosa, poi brune, e il gambo che finisce dritto. La tignosa verdognola, anche nella forma quasi bianca, ha lamelle sempre bianche, un anello pendente e una volva a sacco nel terreno.",
    tests: [
      {
        test: "sotto",
        do: "Guarda le lamelle.",
        edible: "Rosa vivo nei giovani, poi bruno cioccolato.",
        lookalike: "Bianche, crema nei vecchi: mai rosa vivo né brune.",
        weight: "decisiva",
      },
      {
        test: "base",
        do: "Scava ed estrai il fungo intero.",
        edible: "Gambo dritto, senza volva.",
        lookalike: "Volva bianca a sacco, spesso nascosta nel terreno.",
        weight: "decisiva",
      },
      {
        test: "sporata",
        do: "Lascia il cappello su carta bianca per qualche ora.",
        edible: "Bruno cioccolato.",
        lookalike: "Bianca.",
        weight: "decisiva",
      },
      {
        test: "crescita",
        do: "Guarda dove cresce.",
        edible: "Pascoli e prati lontano dagli alberi.",
        lookalike: "Boschi di latifoglie e loro margini.",
        weight: "indizio",
      },
    ],
    traps: [
      "D'estate e d'autunno la forma pallida della tignosa verdognola è molto più comune delle amanite bianche di primavera.",
      "I prataioli giovanissimi, ancora chiusi, hanno lamelle rosa pallido quasi bianche: non raccogliere bottoni chiusi.",
      "Ai margini dei boschi possono crescere tutti e due: un fungo con lamelle bianche e una volva non va mai nel cestino.",
    ],
    traits: [
      { label: "Lamelle", edible: "Rosa vivo nei giovani, poi bruno cioccolato", lookalike: "Bianche, crema nei vecchi: mai rosa vivo né brune" },
      { label: "Base del gambo", edible: "Dritta, senza volva", lookalike: "Volva bianca a sacco, spesso sepolta" },
      { label: "Anello", edible: "Sottile e fugace", lookalike: "Bianco, membranoso, pendente" },
      { label: "Sporata", edible: "Bruno cioccolato", lookalike: "Bianca" },
      { label: "Cappello", edible: "Bianco sericeo", lookalike: "Verde oliva, giallo-verde o quasi bianco, con fibrille radiali" },
      { label: "Habitat", edible: "Pascoli e prati lontano dagli alberi", lookalike: "Boschi di latifoglie e loro margini, da giugno a novembre" },
    ],
    risk: "Amatossine: i sintomi arrivano dopo 6–24 ore, quando il fegato è già colpito, e un solo esemplare può uccidere. Il Centro Antiveleni di Pavia cita i prataioli per primi tra i funghi scambiati con funghi ad amatossine, anche in Piemonte.",
  },
  {
    id: "gambesecche-clitocibe",
    group: "prati",
    edible: { slug: "marasmius-oreades", name: "Gambesecche", scientific: "Marasmius oreades", edibility: "commestibile" },
    lookalike: { slug: "clitocybe-rivulosa", name: "Clitocibe biancastra", scientific: "Collybia rivulosa", edibility: "tossico", syndrome: "muscarinica" },
    quick:
      "Guarda le lamelle: nel gambesecche sono rade, spesse e non scendono sul gambo, nella clitocibe sono fitte e scendono sul gambo. Poi torci il gambo: quello del gambesecche non si spezza.",
    tests: [
      {
        test: "sotto",
        do: "Guarda sotto il cappello.",
        edible: "Crema, spesse, molto rade, libere o appena attaccate.",
        lookalike: "Biancastre, fitte, che scendono sul gambo.",
        weight: "decisiva",
      },
      {
        test: "tocco",
        do: "Torci il gambo più volte.",
        edible: "Tenacissimo: si attorciglia senza rompersi.",
        lookalike: "Fibroso, si spezza.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda forma e superficie.",
        edible: "Nocciola-crema, con un umbone largo; schiarisce asciugando.",
        lookalike: "Biancastro, con una patina bianca come brina, piano o depresso, senza umbone.",
        weight: "conferma",
      },
      {
        test: "odore",
        do: "Annusa il fungo spezzato.",
        edible: "Di mandorla amara o segatura fresca.",
        lookalike: "Debole, farinoso.",
        weight: "indizio",
      },
    ],
    traps: [
      "Crescono tutti e due a cerchi nello stesso prato, a volte intrecciati: controlla ogni fungo.",
      "Il gambesecche secco si accartoccia e sbiadisce: la clitocibe secca gli somiglia di più. Raccogli solo esemplari freschi.",
      "Non assaggiare: la muscarina agisce anche in piccole dosi.",
    ],
    traits: [
      { label: "Lamelle", edible: "Crema, spesse e molto rade, non decorrenti", lookalike: "Biancastre, fitte, decorrenti" },
      { label: "Cappello", edible: "Nocciola, con un umbone largo", lookalike: "Biancastro con riflessi rosati, piano o depresso, con una patina bianca" },
      { label: "Gambo", edible: "Tenacissimo: si torce senza rompersi", lookalike: "Fibroso, ma si spezza" },
      { label: "Odore", edible: "Di mandorla amara", lookalike: "Debole, farinoso" },
    ],
    risk: "La muscarina provoca sudore, salivazione, lacrimazione e calo della pressione da 15 minuti a 2 ore dopo il pasto. Esiste un antidoto, l'atropina: vai subito al pronto soccorso.",
  },
  {
    id: "gambesecche-lepiota",
    group: "prati",
    edible: { slug: "marasmius-oreades", name: "Gambesecche", scientific: "Marasmius oreades", edibility: "commestibile" },
    lookalike: { slug: "lepiota-brunneoincarnata", name: "Lepiote piccole mortali", scientific: "Lepiota brunneoincarnata e affini", edibility: "mortale", syndrome: "falloidea" },
    quick:
      "Guarda cappello e gambo: il gambesecche ha il cappello liscio e nocciola con un umbone largo, e un gambo tenacissimo senza anello. Le piccole lepiote hanno squamette bruno-vinose in cerchi su fondo chiaro e un gambo fragile con una zona fioccosa e bande di squamette.",
    tests: [
      {
        test: "cappello",
        do: "Guarda la superficie del cappello, con la luce di lato.",
        edible: "Liscio, nocciola-crema, con un umbone largo e ottuso.",
        lookalike: "Squamette bruno-vinose o brune in cerchi su fondo chiaro, più fitte e scure al centro.",
        weight: "decisiva",
      },
      {
        test: "sotto",
        do: "Guarda le lamelle.",
        edible: "Crema, spesse e molto rade.",
        lookalike: "Bianche, fitte e libere dal gambo.",
        weight: "decisiva",
      },
      {
        test: "tocco",
        do: "Torci il gambo.",
        edible: "Tenacissimo: si attorciglia senza rompersi; nessun anello.",
        lookalike: "Fragile, con una zona fioccosa al posto dell'anello e bande di squamette sotto.",
        weight: "conferma",
      },
      {
        test: "crescita",
        do: "Guarda come crescono nel prato.",
        edible: "In cerchi o archi.",
        lookalike: "Sparse o a gruppetti, anche nei giardini e ai margini.",
        weight: "indizio",
      },
    ],
    traps: [
      "Crescono nello stesso prato e nella stessa stagione: controlla ogni fungo, uno per uno.",
      "La sporata non aiuta: è bianca in tutti e due.",
      "Le lepiote mortali e quelle innocue si distinguono solo al microscopio: nessuna lepiota piccola va raccolta.",
    ],
    traits: [
      { label: "Cappello", edible: "2–5 cm, liscio, nocciola, con un umbone largo", lookalike: "2–6 cm, squamette bruno-vinose in cerchi su fondo rosato" },
      { label: "Lamelle", edible: "Crema, spesse, molto rade", lookalike: "Bianche, fitte, libere dal gambo" },
      { label: "Gambo", edible: "Tenacissimo, liscio, senza anello", lookalike: "Fragile, con una zona fioccosa e bande di squamette vinose" },
      { label: "Odore", edible: "Di mandorla amara", lookalike: "Debole, fruttato" },
      { label: "Crescita", edible: "In cerchi o archi nei prati", lookalike: "Sparse in prati, parchi e giardini" },
    ],
    risk: "Le piccole lepiote come L. brunneoincarnata contengono amatossine come la tignosa verdognola: danni al fegato dopo 6–24 ore, spesso mortali. Nei rapporti della Regione Piemonte i gambesecche compaiono negli avanzi delle intossicazioni: si pensa a scambi con lepiote, clitocibi e inocibi.",
  },
  {
    id: "prugnolo-entoloma",
    group: "prati",
    edible: { slug: "calocybe-gambosa", name: "Prugnolo", scientific: "Calocybe gambosa", edibility: "commestibile" },
    lookalike: { slug: "entoloma-sinuatum", name: "Entoloma livido", scientific: "Entoloma sinuatum", edibility: "tossico", syndrome: "gastrointestinale" },
    quick:
      "Guarda le lamelle e il mese: il prugnolo ha lamelle bianche fittissime ed esce in primavera; l'entoloma livido ha lamelle giallastre che diventano rosa ed esce in autunno. L'odore di farina c'è in tutti e due: non conta.",
    tests: [
      {
        test: "sotto",
        do: "Guarda sotto il cappello.",
        edible: "Bianche, fittissime, sottili.",
        lookalike: "Giallastre nei giovani, poi rosa salmone; smarginate vicino al gambo.",
        weight: "decisiva",
      },
      {
        test: "sporata",
        do: "Lascia il cappello su carta bianca per qualche ora.",
        edible: "Bianca o crema appena rosata.",
        lookalike: "Rosa salmone.",
        weight: "decisiva",
      },
      {
        test: "stagione",
        do: "Guarda il mese.",
        edible: "Aprile–giugno.",
        lookalike: "Agosto–ottobre.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda la superficie.",
        edible: "Opaco, vellutato, bianco-crema, carnoso.",
        lookalike: "Grigio-biancastro o grigio-ocra, lucido e sericeo, con fibrille.",
        weight: "indizio",
      },
    ],
    traps: [
      "L'odore di farina c'è in tutti e due: non distingue.",
      "La stagione aiuta ma non basta: in montagna i prugnoli arrivano fino all'estate, e ogni anno c'è chi trova funghi fuori stagione.",
      "La sporata del prugnolo può essere crema-rosata: confrontala con il rosa carico dell'entoloma.",
    ],
    traits: [
      { label: "Lamelle", edible: "Bianche, fittissime, sottili", lookalike: "Giallastre nei giovani, poi rosa salmone" },
      { label: "Sporata", edible: "Bianca o crema appena rosata", lookalike: "Rosa salmone" },
      { label: "Stagione", edible: "Aprile–giugno", lookalike: "Agosto–ottobre" },
      { label: "Cappello", edible: "Opaco, vellutato, bianco-crema, carnoso", lookalike: "Grigio-biancastro, lucido e sericeo, con fibrille" },
      { label: "Odore", edible: "Forte, di farina", lookalike: "Di farina, a volte rancido: non distingue" },
    ],
    risk: "L'entoloma livido provoca una gastroenterite violenta, con vomito e diarrea che possono durare giorni e disidratare; a volte colpisce anche il fegato. Nel Nord Italia è tra i funghi che intossicano più spesso.",
  },
  {
    id: "prugnolo-inocibe",
    group: "prati",
    edible: { slug: "calocybe-gambosa", name: "Prugnolo", scientific: "Calocybe gambosa", edibility: "commestibile" },
    lookalike: { slug: "inosperma-erubescens", name: "Inocibe di Patouillard", scientific: "Inosperma erubescens", edibility: "mortale", syndrome: "muscarinica" },
    quick:
      "Annusa e guarda il cappello: il prugnolo è carnoso, liscio, con un forte odore di farina. L'inocibe ha il cappello conico e fibroso, screpolato all'orlo, e arrossa dove la tocchi.",
    tests: [
      {
        test: "taglio",
        do: "Maneggia il fungo e aspetta 10–15 minuti; guarda gambo e lamelle.",
        edible: "Non cambia colore.",
        lookalike: "Macchie rosso mattone dove è toccato e negli esemplari vecchi.",
        weight: "decisiva",
      },
      {
        test: "sporata",
        do: "Lascia il cappello su carta bianca per qualche ora.",
        edible: "Bianca o crema appena rosata.",
        lookalike: "Bruno tabacco.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Guarda forma e superficie.",
        edible: "Carnoso, liscio, opaco, bianco-crema, orlo arrotolato.",
        lookalike: "Conico poi piano con umbone, fibroso in raggi, che si spacca all'orlo.",
        weight: "conferma",
      },
      {
        test: "sotto",
        do: "Guarda il colore delle lamelle.",
        edible: "Bianche, fittissime.",
        lookalike: "Biancastre, poi olivastre o bruno-ocra, con macchie rosse.",
        weight: "conferma",
      },
      {
        test: "odore",
        do: "Annusa il fungo spezzato.",
        edible: "Forte, di farina fresca.",
        lookalike: "Debole, non di farina netta.",
        weight: "indizio",
      },
    ],
    traps: [
      "L'inocibe giovane può essere ancora bianca e senza macchie: aspetta, l'arrossamento viene col tempo.",
      "L'odore di farina non basta: c'è anche nell'entoloma livido, tossico.",
      "Crescono insieme a maggio e giugno, nei parchi e ai margini dei boschi di latifoglie su suolo calcareo.",
    ],
    traits: [
      { label: "Cappello", edible: "Carnoso, liscio, bianco-crema, orlo arrotolato", lookalike: "Conico poi piano, fibroso, screpolato all'orlo" },
      { label: "Al tocco", edible: "Non cambia colore", lookalike: "Arrossa al tocco e con l'età" },
      { label: "Lamelle", edible: "Bianche, fittissime", lookalike: "Biancastre poi olivastre, con macchie rosse" },
      { label: "Sporata", edible: "Bianca o crema", lookalike: "Bruno tabacco" },
      { label: "Odore", edible: "Forte, di farina fresca", lookalike: "Debole, non di farina netta" },
      { label: "Habitat", edible: "Prati e siepi, aprile–giugno", lookalike: "Parchi e boschi di latifoglie, da maggio, sotto faggi e tigli" },
    ],
    risk: "Contiene muscarina in dosi tra le più alte: sudore, salivazione, pupille strette e calo della pressione poco dopo il pasto; ha causato morti. Esiste un antidoto, l'atropina: vai subito al pronto soccorso.",
  },
  {
    id: "spugnola-giromitra",
    group: "spugnole",
    edible: SPUGNOLA,
    lookalike: { slug: "gyromitra-esculenta", name: "Falsa spugnola", scientific: "Gyromitra esculenta", edibility: "mortale", syndrome: "giromitrica" },
    quick:
      "Tagliala a metà per il lungo: la spugnola è vuota, con un'unica cavità dal cappello al gambo. La giromitra ha camere irregolari e un cappello a circonvoluzioni, come un cervello, non a celle.",
    tests: [
      {
        test: "sezione",
        do: "Taglia per il lungo, dalla cima alla base.",
        edible: "Un'unica cavità vuota dal cappello al gambo.",
        lookalike: "Camere irregolari e pieghe, con carne biancastra e cotonosa.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Guarda la superficie del cappello.",
        edible: "Celle e alveoli regolari, come un nido d'ape.",
        lookalike: "Circonvoluzioni lisce come un cervello, bruno-rossastre.",
        weight: "decisiva",
      },
      {
        test: "gambo",
        do: "Guarda dove il cappello si unisce al gambo.",
        edible: "Saldato al gambo alla base.",
        lookalike: "Ripiegato e lobato, attaccato qua e là.",
        weight: "conferma",
      },
      {
        test: "crescita",
        do: "Guarda dove cresce.",
        edible: "Greti, frassineti, olmi, frutteti, suoli calcarei.",
        lookalike: "Sotto i pini, su suoli sabbiosi e acidi, in montagna.",
        weight: "indizio",
      },
    ],
    traps: [
      "La giromitrina resta tossica anche cotta e anche nei vapori: non portarla a casa.",
      "Gyromitra gigas e altre giromitre di montagna hanno lo stesso interno a camere: stessa regola.",
      "Anche la spugnola vera è tossica cruda o poco cotta.",
    ],
    traits: [
      { label: "Cappello", edible: "A celle regolari, come un nido d'ape", lookalike: "A circonvoluzioni cerebriformi, bruno-rossastro" },
      { label: "Sezione", edible: "Un'unica cavità continua", lookalike: "Camere irregolari, gambo a più cavità" },
      { label: "Attacco", edible: "Cappello saldato al gambo alla base", lookalike: "Cappello ripiegato e lobato sul gambo" },
      { label: "Habitat", edible: "Greti, frassini, olmi, frutteti; suoli calcarei", lookalike: "Sotto le conifere, su suoli sabbiosi e acidi" },
    ],
    risk: "La giromitrina resta tossica anche dopo la cottura e intossicano persino i vapori: danni a fegato, sangue e sistema nervoso, a volte mortali. Anche la spugnola vera è tossica se cruda o poco cotta.",
  },
  {
    id: "spugnola-verpa",
    group: "spugnole",
    edible: SPUGNOLA,
    lookalike: { slug: "verpa-bohemica", name: "Verpa", scientific: "Verpa bohemica", edibility: "tossico", syndrome: "gastrointestinale" },
    quick:
      "Tagliala per il lungo: nella spugnola cappello e gambo formano un'unica cavità vuota. Nella verpa il cappello è un ditale attaccato solo in cima e il gambo è pieno di un midollo cotonoso.",
    tests: [
      {
        test: "gambo",
        do: "Guarda dove il cappello si attacca al gambo.",
        edible: "Saldato al gambo alla base.",
        lookalike: "Attaccato solo in cima: il cappello è un ditale libero.",
        weight: "decisiva",
      },
      {
        test: "sezione",
        do: "Taglia per il lungo.",
        edible: "Un'unica cavità vuota, pareti sottili.",
        lookalike: "Gambo pieno di midollo cotonoso.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Guarda la superficie del cappello.",
        edible: "Celle e alveoli.",
        lookalike: "Rughe per il lungo, senza vere celle.",
        weight: "conferma",
      },
      {
        test: "stagione",
        do: "Guarda il mese.",
        edible: "Marzo–maggio.",
        lookalike: "Marzo–aprile, di solito prima.",
        weight: "indizio",
      },
    ],
    traps: [
      "La spugnola semilibera (Morchella semilibera) ha il cappello libero per metà, ma celle vere e cavità continua: è commestibile.",
      "Nelle verpe vecchie il midollo si disfa e il gambo sembra cavo: guarda l'attacco in cima.",
    ],
    traits: [
      { label: "Cappello", edible: "A celle e alveoli, come un nido d'ape", lookalike: "A ditale, con rughe per il lungo, libero dal gambo" },
      { label: "Attacco", edible: "Saldato al gambo alla base", lookalike: "Solo in cima al gambo, come un cappuccio" },
      { label: "Sezione", edible: "Un'unica cavità continua", lookalike: "Gambo pieno di un midollo cotonoso" },
      { label: "Stagione", edible: "Da marzo a maggio", lookalike: "Marzo e aprile, di solito un po' prima" },
    ],
    risk: "La verpa può dare vomito, diarrea e, in qualcuno, mancanza di coordinazione. Anche la spugnola vera è tossica se cruda o poco cotta.",
  },
  {
    id: "ovolo-muscaria",
    group: "tossici",
    edible: OVOLO,
    lookalike: { slug: "amanita-muscaria", name: "Ovolo malefico", scientific: "Amanita muscaria", edibility: "tossico", syndrome: "panterinica" },
    quick:
      "Guarda lamelle e gambo: gialli nell'ovolo buono, bianchi nell'ovolo malefico. Poi scava la base: un sacco bianco nell'ovolo buono, un bulbo con anelli di verruche nel malefico.",
    tests: [
      {
        test: "sotto",
        do: "Guarda sotto il cappello.",
        edible: "Gialle.",
        lookalike: "Bianche.",
        weight: "decisiva",
      },
      {
        test: "gambo",
        do: "Guarda colore del gambo e dell'anello.",
        edible: "Gialli.",
        lookalike: "Bianchi.",
        weight: "decisiva",
      },
      {
        test: "base",
        do: "Scava ed estrai il fungo intero.",
        edible: "Volva bianca, ampia, a sacco.",
        lookalike: "Bulbo con cercini di verruche, niente sacco.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Guarda la superficie del cappello.",
        edible: "Arancio-rosso, liscio, di solito senza verruche.",
        lookalike: "Rosso con verruche bianche.",
        weight: "indizio",
      },
      {
        test: "sezione",
        do: "Un uovo chiuso non si raccoglie: in Piemonte è vietato. Se ne trovi uno già rotto, guarda dentro.",
        edible: "Linea arancio della pellicola, lamelle e gambo gialli.",
        lookalike: "Linea rosso-arancio con carne giallina sotto, ma lamelle e gambo bianchi.",
        weight: "conferma",
      },
    ],
    traps: [
      "La pioggia lava le verruche della muscaria e la fa sbiadire in arancio: guarda lamelle, gambo e base.",
      "Il cappello dell'ovolo buono può portare una grossa placca bianca della volva: non sono verruche.",
      "Amanita muscaria var. aureola è arancio e quasi senza verruche: lamelle e gambo restano bianchi.",
      "Le uova giovanissime non mostrano ancora i colori: lasciale nel bosco.",
    ],
    traits: [
      { label: "Cappello", edible: "Arancio, liscio, quasi sempre senza verruche", lookalike: "Rosso con verruche bianche, che la pioggia può lavare via" },
      { label: "Lamelle", edible: "Gialle", lookalike: "Bianche" },
      { label: "Gambo e anello", edible: "Gialli", lookalike: "Bianchi" },
      { label: "Base", edible: "Volva bianca a sacco, ampia", lookalike: "Bulbo con cercini di verruche, nessun sacco" },
      { label: "Habitat", edible: "Querceti e castagneti caldi, estate", lookalike: "Betulle, abeti rossi e pini, fino all'autunno" },
    ],
    risk: "La muscaria dà la sindrome panterinica: confusione, agitazione, allucinazioni e poi un sonno profondo. Raccogli l'ovolo buono solo aperto: chiuso nell'uovo somiglia alle amanite mortali, e in Piemonte la legge regionale (L.R. 24/2007, art. 2) vieta di raccoglierlo allo stato di ovolo chiuso.",
  },
  {
    id: "laccaria-micena",
    group: "tossici",
    edible: { slug: "laccaria-amethystina", name: "Laccaria ametista", scientific: "Laccaria amethystina", edibility: "commestibile" },
    lookalike: { slug: "mycena-pura", name: "Micena pura", scientific: "Mycena pura", edibility: "tossico", syndrome: "gastrointestinale" },
    quick: "Annusa: la Mycena pura sa di ravanello. Poi guarda sotto: lamelle spesse, spaziate e viola nella Laccaria, sottili e biancastre o rosate nella Mycena.",
    tests: [
      {
        test: "odore",
        do: "Spezza il cappello e annusa.",
        edible: "Debole, fungino.",
        lookalike: "Netto di ravanello o rafano.",
        weight: "decisiva",
      },
      {
        test: "sotto",
        do: "Guarda sotto il cappello.",
        edible: "Viola, spesse, molto spaziate.",
        lookalike: "Biancastre, grigiastre o rosate, più sottili.",
        weight: "conferma",
      },
      {
        test: "tocco",
        do: "Spezza il gambo.",
        edible: "Fibroso e tenace.",
        lookalike: "Cavo, liscio e fragile.",
        weight: "conferma",
      },
      {
        test: "sporata",
        do: "Lascia il cappello su carta nera per qualche ora (serve a escludere le inocibi viola).",
        edible: "Bianca.",
        lookalike: "Bianca nella micena; bruna nelle inocibi viola.",
        weight: "indizio",
      },
    ],
    traps: [
      "La laccaria asciugando sbiadisce in lilla-grigio: annusa e guarda lamelle e gambo.",
      "Le più pericolose sono le inocibi viola (Inocybe geophylla var. lilacina): lamelle grigio-brune, odore di terra, sporata bruna.",
      "Anche Mycena rosea sa di ravanello: la regola vale per tutte.",
    ],
    traits: [
      { label: "Colore", edible: "Viola ametista intenso, schiarisce col secco", lookalike: "Rosa-lilla o grigio-violetto" },
      { label: "Lamelle", edible: "Viola, spesse, molto spaziate", lookalike: "Biancastre o rosate, sottili" },
      { label: "Gambo", edible: "Fibroso e tenace", lookalike: "Cavo e fragile" },
      { label: "Odore", edible: "Debole, fungino", lookalike: "Netto di ravanello o rafano" },
    ],
    risk: "La micena pura può dare disturbi gastrointestinali, non sempre: la muscarina che contiene è troppo poca per la sindrome muscarinica. Più pericolose, tra i funghetti lilla, le inocibi viola (Inocybe geophylla var. lilacina), cariche di muscarina: lamelle grigio-brune e odore di terra.",
  },
  {
    id: "gambesecche-semilanceata",
    group: "tossici",
    edible: { slug: "marasmius-oreades", name: "Gambesecche", scientific: "Marasmius oreades", edibility: "commestibile" },
    lookalike: SEMILANCEATA,
    quick:
      "Tre segni della semilanceata: il gambo sottile e ondulato, mai dritto; il capezzolo appuntito in cima al cappello; la pellicina: se dividi il cappello, la pelle si stacca come una membrana gelatinosa ed elastica. Il gambesecche ha il gambo dritto e regolare, un umbone largo e ottuso e la pelle asciutta che non si separa.",
    tests: [
      {
        test: "sotto",
        do: "Guarda sotto il cappello.",
        edible: "Crema, spesse, molto rade.",
        lookalike: "Fitte, grigio-oliva poi bruno-violacee quasi nere, con il filo bianco.",
        weight: "decisiva",
      },
      {
        test: "sporata",
        do: "Lascia il cappello su carta bianca per qualche ora.",
        edible: "Bianca.",
        lookalike: "Bruno-viola scuro, quasi nera.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Guarda la cima e prova a staccare la pelle.",
        edible: "Umbone largo e ottuso; pelle asciutta che non si stacca.",
        lookalike: "Conico appuntito con un capezzolo; pellicola gelatinosa che si stacca.",
        weight: "conferma",
      },
      {
        test: "tocco",
        do: "Torci il gambo.",
        edible: "Dritto, tenace, si attorciglia senza rompersi.",
        lookalike: "Sottile, ondulato, si spezza.",
        weight: "conferma",
      },
    ],
    traps: [
      "Negli stessi prati crescono funghetti bruni mortali (Conocybe, Pholiotina) con sporata ruggine.",
      "Il gambesecche asciutto è più chiaro e piccolo: guarda le lamelle rade.",
    ],
    traits: [
      {
        label: "Cappello",
        edible: "2–5 cm, campanulato poi piano, con un umbone largo e ottuso; nocciola-crema",
        lookalike: "0,5–2,5 cm, conico e appuntito, non si apre mai, con un capezzolo sottile in cima; bruno-ocra, paglierino da asciutto",
      },
      { label: "Pelle del cappello", edible: "Liscia e asciutta, non si stacca", lookalike: "Viscida da bagnata; dividendo il cappello si stacca una pellicina gelatinosa ed elastica" },
      { label: "Gambo", edible: "Dritto e regolare, tenacissimo: si torce senza spezzarsi", lookalike: "Sottile come uno spago, lungo 4–10 cm, ondulato e irregolare; a volte bluastro alla base" },
      { label: "Lamelle", edible: "Color crema, spesse e molto rade", lookalike: "Fitte, grigio-oliva poi bruno-violacee quasi nere, con il filo bianco" },
      { label: "Crescita", edible: "In cerchi o archi nei prati, dalla primavera all'autunno", lookalike: "Sparsa nell'erba dei pascoli concimati, in autunno" },
    ],
    risk: "La psilocibina altera la percezione per 4–6 ore: allucinazioni, ansia, attacchi di panico, tachicardia, a volte gesti pericolosi. È nella tabella I degli stupefacenti (DPR 309/1990): raccoglierla e detenerla è vietato. Negli stessi prati crescono funghetti bruni con amatossine mortali (Conocybe, Pholiotina).",
  },
  {
    id: "semilanceata-pholiotina",
    group: "tossici",
    edible: SEMILANCEATA,
    lookalike: { slug: "pholiotina-rugosa", name: "Pholiotina rugosa", scientific: "Pholiotina rugosa", edibility: "mortale", syndrome: "falloidea" },
    quick:
      "Guarda il gambo e le lamelle: la Pholiotina ha un anello membranoso sul gambo sottile e lamelle color ruggine. La semilanceata non ha anello e ha lamelle grigio-oliva che diventano quasi nere.",
    tests: [
      {
        test: "sporata",
        do: "Lascia il cappello su carta bianca per qualche ora.",
        edible: "Bruno-viola scuro, quasi nera.",
        lookalike: "Bruno ruggine.",
        weight: "decisiva",
      },
      {
        test: "sotto",
        do: "Guarda sotto il cappello.",
        edible: "Grigio-oliva, poi bruno-violacee quasi nere.",
        lookalike: "Ocra, poi bruno ruggine.",
        weight: "decisiva",
      },
      {
        test: "anello",
        do: "Guarda la parte alta del gambo.",
        edible: "Nessun anello.",
        lookalike: "Anello membranoso, che può scorrere o cadere.",
        weight: "conferma",
      },
      {
        test: "crescita",
        do: "Guarda dove cresce.",
        edible: "Erba dei pascoli concimati, in autunno.",
        lookalike: "Prati, giardini, cippato e pacciamatura, dalla primavera all'autunno.",
        weight: "indizio",
      },
    ],
    traps: [
      "L'anello della pholiotina può cadere: guarda il colore delle lamelle e fai la sporata.",
      "Il blu alla base del gambo non garantisce nulla: spesso manca anche nella semilanceata.",
      "Il test di Meixner dà falsi positivi con la psilocina: qui non serve a escludere le amatossine.",
    ],
    traits: [
      { label: "Cappello", edible: "0,5–2,5 cm, conico e appuntito, con un capezzolo; bruno-ocra, paglierino da asciutto", lookalike: "1–2,5 cm, conico poi a campana, bruno-arancio, striato da bagnato" },
      { label: "Lamelle", edible: "Grigio-oliva, poi bruno-violacee quasi nere", lookalike: "Ocra, poi bruno ruggine" },
      { label: "Gambo", edible: "Sottile e ondulato, senza anello", lookalike: "Sottile e fragile, con un anello membranoso mobile" },
      { label: "Habitat", edible: "Erba dei pascoli concimati, in autunno", lookalike: "Prati, giardini, aiuole con pacciamatura o cippato, dalla primavera all'autunno" },
    ],
    risk: "La Pholiotina rugosa contiene amatossine come la tignosa verdognola: i sintomi arrivano dopo 6–24 ore, quando il fegato è già colpito, e può uccidere. La semilanceata è nella tabella I degli stupefacenti (DPR 309/1990): raccoglierla e detenerla è vietato.",
  },
  {
    id: "semilanceata-inocibe",
    group: "tossici",
    edible: SEMILANCEATA,
    lookalike: { slug: "inocybe-geophylla", name: "Inocibe geofila", scientific: "Inocybe geophylla", edibility: "tossico", syndrome: "muscarinica" },
    quick:
      "Guarda il colore e il gambo: l'inocibe è bianca come la seta o lilla, con il cappello fibroso e asciutto e il gambo dritto. La semilanceata è bruno-ocra, con il cappello viscido da bagnato e il gambo ondulato.",
    tests: [
      {
        test: "cappello",
        do: "Guarda il colore.",
        edible: "Bruno-ocra, paglierino da asciutto.",
        lookalike: "Bianco seta (lilla nella var. lilacina).",
        weight: "decisiva",
      },
      {
        test: "sporata",
        do: "Lascia il cappello su carta bianca per qualche ora.",
        edible: "Bruno-viola scuro, quasi nera.",
        lookalike: "Bruno tabacco o bruno argilla.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Dividi il cappello in due e tira la pelle.",
        edible: "Si stacca una pellicina gelatinosa ed elastica.",
        lookalike: "Asciutta e fibrosa, non si stacca.",
        weight: "conferma",
      },
      {
        test: "sotto",
        do: "Guarda sotto il cappello.",
        edible: "Grigio-oliva, poi quasi nere, filo bianco.",
        lookalike: "Grigio-argilla, poi bruno tabacco.",
        weight: "conferma",
      },
      {
        test: "odore",
        do: "Annusa il fungo spezzato.",
        edible: "Debole, a volte farinoso.",
        lookalike: "Di terra, spermatico.",
        weight: "indizio",
      },
    ],
    traps: [
      "Molte altre inocibi brune crescono nell'erba e ai bordi dei sentieri: sporata e lamelle le escludono.",
      "Alcune inocibi virano al blu e contengono psilocibina: il blu non distingue.",
    ],
    traits: [
      { label: "Cappello", edible: "Bruno-ocra, viscido da bagnato, con un capezzolo sottile", lookalike: "Bianco seta o lilla, asciutto e fibroso, con un umbone" },
      { label: "Lamelle", edible: "Grigio-oliva, poi quasi nere", lookalike: "Grigio-argilla, poi bruno tabacco" },
      { label: "Gambo", edible: "Ondulato, sottile come uno spago", lookalike: "Dritto, bianco e sericeo" },
      { label: "Odore", edible: "Debole, di farina", lookalike: "Di terra, spermatico" },
      { label: "Habitat", edible: "Erba dei pascoli", lookalike: "Bordi dei sentieri nei boschi di latifoglie e di conifere" },
    ],
    risk: "La muscarina provoca sudore, salivazione, lacrimazione e calo della pressione poco dopo il pasto. Esiste un antidoto, l'atropina: vai subito al pronto soccorso.",
  },
  {
    id: "semilanceata-panaeolina",
    group: "tossici",
    edible: SEMILANCEATA,
    lookalike: { slug: "panaeolina-foenisecii", name: "Panaeolina dei prati", scientific: "Panaeolina foenisecii", edibility: "non commestibile" },
    quick:
      "Guarda la forma del cappello: la Panaeolina ha una campana arrotondata, senza capezzolo, che asciugando schiarisce a bande. La semilanceata è conica e appuntita, con un capezzolo sottile, e ha una pellicina che si stacca.",
    tests: [
      {
        test: "cappello",
        do: "Guarda la forma del cappello.",
        edible: "Conico e appuntito con un capezzolo, non si apre mai.",
        lookalike: "A campana arrotondata, senza capezzolo; asciugando schiarisce a bande.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Dividi il cappello e tira la pelle.",
        edible: "Si stacca una pellicina gelatinosa ed elastica.",
        lookalike: "Asciutta, non si stacca.",
        weight: "conferma",
      },
      {
        test: "sotto",
        do: "Guarda sotto il cappello.",
        edible: "Grigio-oliva poi bruno-violacee, uniformi, filo bianco.",
        lookalike: "Bruno scuro, maculate a chiazze.",
        weight: "conferma",
      },
      {
        test: "sporata",
        do: "Lascia il cappello su carta bianca.",
        edible: "Bruno-viola scuro.",
        lookalike: "Bruno scuro, a volte bruno porpora: distingue poco.",
        weight: "indizio",
      },
      {
        test: "stagione",
        do: "Guarda mese e prato.",
        edible: "Pascoli, in autunno.",
        lookalike: "Prati falciati e giardini, da maggio a ottobre.",
        weight: "indizio",
      },
    ],
    traps: [
      "Le differenze sono sottili: per un profano nessun funghetto bruno dei prati è sicuro.",
      "Negli stessi prati crescono Pholiotina e Conocybe mortali.",
    ],
    traits: [
      { label: "Cappello", edible: "Conico e appuntito, non si apre, con un capezzolo", lookalike: "A campana arrotondata, bruno, che asciugando schiarisce a bande dal centro" },
      { label: "Lamelle", edible: "Grigio-oliva, poi bruno-violacee quasi nere, con il filo bianco", lookalike: "Bruno scuro, maculate" },
      { label: "Pellicina", edible: "Viscida, si stacca come una membrana elastica", lookalike: "Asciutta, non si stacca" },
      { label: "Habitat", edible: "Pascoli concimati, in autunno", lookalike: "Prati falciati e giardini, dalla primavera all'autunno" },
    ],
    risk: "Non è velenosa ma non si mangia. Negli stessi prati crescono funghetti bruni mortali come la Pholiotina rugosa: nessun funghetto bruno dei prati è sicuro.",
  },
  {
    id: "nebbie-entoloma",
    group: "tossici",
    edible: { slug: "clitocybe-nebularis", name: "Fungo delle nebbie", scientific: "Clitocybe nebularis", edibility: "tossico", syndrome: "gastrointestinale" },
    lookalike: { slug: "entoloma-sinuatum", name: "Entoloma livido", scientific: "Entoloma sinuatum", edibility: "tossico", syndrome: "gastrointestinale" },
    quick:
      "Fai la sporata: crema nel fungo delle nebbie, rosa salmone nell'entoloma livido. E guarda le lamelle: crema e appena decorrenti nel primo, giallastre poi rosa nel secondo. Ma il fungo delle nebbie dà gastroenteriti anche da solo.",
    tests: [
      {
        test: "sotto",
        do: "Guarda sotto il cappello e prova a staccare le lamelle con il dito.",
        edible: "Crema, fitte, appena decorrenti; si staccano facilmente dalla carne.",
        lookalike: "Giallastre poi rosa salmone, smarginate, non si staccano.",
        weight: "decisiva",
      },
      {
        test: "sporata",
        do: "Lascia il cappello su carta nera e bianca per qualche ora.",
        edible: "Crema-giallina.",
        lookalike: "Rosa salmone.",
        weight: "decisiva",
      },
      {
        test: "odore",
        do: "Annusa il fungo spezzato.",
        edible: "Forte, aromatico, dolciastro-rancido, caratteristico.",
        lookalike: "Di farina rancida.",
        weight: "indizio",
      },
      {
        test: "cappello",
        do: "Guarda colore e superficie.",
        edible: "Grigio con una pruina biancastra, orlo arrotolato.",
        lookalike: "Grigio-biancastro, sericeo e lucido.",
        weight: "indizio",
      },
    ],
    traps: [
      "L'entoloma giovane ha lamelle crema, non ancora rosa: fai la sporata o lascialo.",
      "Crescono negli stessi boschi di latifoglie, in autunno, a volte in cerchi.",
      "La nebbiosa stessa dà gastroenteriti a molte persone, soprattutto poco cotta: la Regione Piemonte la elenca tra i funghi della sindrome gastroenterica.",
    ],
    traits: [
      { label: "Lamelle", edible: "Crema, fitte, appena decorrenti; si staccano facilmente", lookalike: "Giallastre, poi rosa salmone, smarginate vicino al gambo" },
      { label: "Sporata", edible: "Crema", lookalike: "Rosa salmone" },
      { label: "Odore", edible: "Forte, dolciastro e rancido", lookalike: "Di farina rancida" },
      { label: "Cappello", edible: "Grigio, come coperto di brina, orlo arrotolato", lookalike: "Grigio-biancastro, lucido e sericeo" },
      { label: "Habitat", edible: "Lettiera di conifere e latifoglie, a centinaia, a fine autunno", lookalike: "Boschi di latifoglie, querce e faggi, in autunno" },
    ],
    risk: "Tutti e due danno gastroenteriti: l'entoloma livido in modo violento. Il fungo delle nebbie si mangiava, ma molte persone stanno male anche dopo averlo cotto, e tra i suoi esemplari giovani si nasconde l'entoloma.",
  },
  // --- aggiunte il 2026-11-12
  {
    id: "coprino-atramentario",
    group: "prati",
    edible: { slug: "coprinus-comatus", name: "Coprino chiomato", scientific: "Coprinus comatus", edibility: "commestibile" },
    lookalike: { slug: "coprinopsis-atramentaria", name: "Coprino atramentario", scientific: "Coprinopsis atramentaria", edibility: "tossico", syndrome: "coprinica" },
    quick:
      "Il coprino chiomato è bianco, alto come un tubo e coperto di squame lanose. L'atramentario è grigio, a campana, liscio e solcato, e cresce a cespi con i gambi uniti.",
    tests: [
      {
        test: "cappello",
        do: "Guarda colore e superficie del cappello.",
        edible: "Bianco, alto e cilindrico, coperto di squame lanose sollevate; centro liscio e bruno.",
        lookalike: "Grigio o grigio-bruno, a uovo o a campana, liscio e solcato da righe sottili.",
        weight: "decisiva",
      },
      {
        test: "crescita",
        do: "Guarda come crescono: separati o con i gambi uniti alla base.",
        edible: "Isolati o a gruppi, ognuno col suo gambo.",
        lookalike: "A cespi fitti, gambi uniti, spesso intorno a un ceppo o a radici sepolte.",
        weight: "conferma",
      },
      {
        test: "anello",
        do: "Guarda il gambo in basso.",
        edible: "Anello sottile e mobile, che scorre lungo il gambo.",
        lookalike: "Solo una traccia fioccosa vicino alla base.",
        weight: "conferma",
      },
    ],
    traps: [
      "Tutti e due anneriscono e si sciolgono in inchiostro: questo non li distingue.",
      "Il coprino chiomato vecchio, con le lamelle già rosa o nere, non si mangia comunque.",
      "Il problema dell'atramentario è l'alcol, fino a 2–3 giorni dopo il pasto: chi lo ha mangiato per errore non deve bere.",
    ],
    traits: [
      { label: "Cappello", edible: "Bianco, cilindrico, squame lanose", lookalike: "Grigio, a campana, liscio e solcato" },
      { label: "Crescita", edible: "Isolati o a gruppi", lookalike: "A cespi con i gambi uniti" },
      { label: "Anello", edible: "Mobile, sottile", lookalike: "Traccia in basso" },
      { label: "Con l'alcol", edible: "Nessun problema", lookalike: "Rossore, mal di testa, cuore accelerato" },
    ],
    risk: "La coprina blocca lo smaltimento dell'alcol: con vino o birra, anche il giorno dopo, rossore al viso, mal di testa pulsante, cuore accelerato e nausea. Passa in qualche ora, ma può spaventare e far calare la pressione.",
  },
  {
    id: "vescia-scleroderma",
    group: "bosco",
    edible: { slug: "lycoperdon-perlatum", name: "Vescia gemmata", scientific: "Lycoperdon perlatum", edibility: "commestibile" },
    lookalike: { slug: "scleroderma-citrinum", name: "Scleroderma", scientific: "Scleroderma citrinum", edibility: "tossico", syndrome: "gastrointestinale" },
    quick: "Taglia sempre per il lungo: la vescia giovane è tutta bianca e morbida come una mozzarella. Lo scleroderma ha la scorza spessa e dentro è nero o violaceo.",
    tests: [
      {
        test: "sezione",
        do: "Taglia il fungo a metà per il lungo, dalla cima alla base.",
        edible: "Bianco puro e omogeneo, morbido: nessuna sagoma dentro.",
        lookalike: "Interno grigio-violaceo o nero marmorizzato di bianco, sodo, già da giovane.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Guarda e tocca la superficie.",
        edible: "Bianca o crema, coperta di aculei conici che si staccano.",
        lookalike: "Giallo-ocra, dura, screpolata in placche brune come pelle di rospo; scorza spessa 2–4 mm.",
        weight: "conferma",
      },
      {
        test: "gambo",
        do: "Guarda la forma della base.",
        edible: "A pera, con un piede spugnoso.",
        lookalike: "Palla senza piede, con radichette alla base.",
        weight: "indizio",
      },
    ],
    traps: [
      "Una vescia tagliata che mostra la sagoma di un fungo con cappello e lamelle è un'amanita nell'uovo: buttala.",
      "Le vesce ingiallite dentro non si mangiano più.",
      "Lo scleroderma è a volte ricoperto dal boleto parassita (Pseudoboletus parasiticus): anche quello va lasciato.",
    ],
    traits: [
      { label: "Dentro", edible: "Bianco e morbido", lookalike: "Nero-violaceo e sodo" },
      { label: "Superficie", edible: "Aculei bianchi che si staccano", lookalike: "Placche giallo-ocra, scorza spessa" },
      { label: "Forma", edible: "A pera con un piede", lookalike: "Palla o tubero senza piede" },
      { label: "Odore", edible: "Debole", lookalike: "Forte, metallico o di gomma" },
    ],
    risk: "Vomito, diarrea e crampi da mezz'ora a qualche ora dopo il pasto; con dosi grandi malessere, sudori e calo della pressione.",
  },
  {
    id: "vescia-uovo-amanita",
    group: "bosco",
    edible: { slug: "lycoperdon-perlatum", name: "Vescia gemmata", scientific: "Lycoperdon perlatum e altre vesce", edibility: "commestibile" },
    lookalike: {
      slug: "amanita-phalloides",
      photo: "amanita-phalloides-uovo",
      name: "Uovo di tignosa verdognola",
      scientific: "Amanita phalloides, ancora chiusa",
      edibility: "mortale",
      syndrome: "falloidea",
    },
    quick:
      "Taglia ogni vescia a metà, dalla cima alla base. Dentro deve essere tutta bianca, soda e uguale, senza nessun disegno. Se si intravede la sagoma di un cappello, delle lamelle o di un gambo è un'amanita ancora chiusa, che può essere mortale. Nel dubbio lasciala.",
    tests: [
      {
        test: "sezione",
        do: "Taglia il fungo a metà per il lungo, dalla cima alla base, e guarda bene tutte e due le facce.",
        edible: "Tutta bianca e soda, senza linee né sagome.",
        lookalike: "Sotto la pelle bianca si vede un piccolo fungo: cappello, lamelle e gambo.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Guarda la superficie da vicino.",
        edible: "Nella vescia gemmata, coperta di piccoli aculei a punta che si staccano e lasciano un segno.",
        lookalike: "Una pelle bianca e liscia: il velo che avvolge il fungo giovane.",
        weight: "indizio",
      },
      {
        test: "crescita",
        do: "Guarda intorno, soprattutto sotto querce, castagni, faggi e noccioli.",
        edible: "Altre vesce, spesso a gruppetti, nel bosco o nell'erba.",
        lookalike: "A volte lì vicino ci sono tignose già aperte.",
        weight: "indizio",
      },
    ],
    traps: [
      "In un uovo molto giovane la sagoma è appena accennata, bianca su bianco: basta una linea, un'ombra o una piccola cavità per lasciarlo lì.",
      "Le vesce piccole e tonde senza aculei, come le Bovista, sono quelle che somigliano di più a un uovo di amanita.",
      "Vanno tagliate tutte, una per una: tra tante vesce può esserci un uovo solo.",
      "Anche l'ovolo malefico da giovane è una palla bianca con le verruche, e sembra una vescia con gli aculei.",
      "Una vescia gialla, verdastra o bruna dentro è troppo matura e non si mangia comunque.",
    ],
    traits: [
      { label: "Dentro", edible: "Bianca, soda, tutta uguale", lookalike: "La sagoma di un fungo: cappello, lamelle e gambo" },
      { label: "Superficie", edible: "Piccoli aculei che si staccano; altre vesce sono lisce", lookalike: "Pelle bianca e liscia, a volte già rotta in cima" },
      { label: "Forma", edible: "A pera, con un piede; altre vesce sono tonde", lookalike: "A uovo, in parte sepolta nel terreno" },
      { label: "Crescendo", edible: "Resta chiusa e si riempie di polvere bruna", lookalike: "Il velo si rompe ed esce un fungo con cappello, gambo e volva" },
    ],
    risk: "L'uovo contiene le stesse amatossine del fungo adulto, che la cottura non distrugge: i sintomi arrivano dopo 6–24 ore, quando il fegato è già colpito. In Canada, nel 2003, un uomo è finito a lungo in ospedale dopo aver raccolto in giardino, come vesce, delle tignose verdognole ancora chiuse.",
  },
  {
    id: "mazza-lepiota-aspra",
    group: "prati",
    edible: { slug: "macrolepiota-procera", name: "Mazza di tamburo", scientific: "Macrolepiota procera", edibility: "commestibile" },
    lookalike: { slug: "echinoderma-asperum", name: "Lepiota aspra", scientific: "Echinoderma asperum", edibility: "tossico", syndrome: "coprinica" },
    quick:
      "La mazza ha il gambo alto con la pelle di serpente e squame piatte sul cappello. La lepiota aspra ha verruche appuntite e piramidali, il gambo corto senza bande e un odore di gas.",
    tests: [
      {
        test: "cappello",
        do: "Passa un dito sulle squame del cappello.",
        edible: "Squame larghe e piatte su fondo crema, umbone bruno liscio al centro.",
        lookalike: "Verruche appuntite, a piramide, che si staccano, più fitte al centro.",
        weight: "decisiva",
      },
      {
        test: "gambo",
        do: "Guarda il gambo sotto l'anello.",
        edible: "Alto 15–40 cm, con bande brune a pelle di serpente.",
        lookalike: "5–12 cm, biancastro con fiocchi bruni, senza bande.",
        weight: "decisiva",
      },
      {
        test: "anello",
        do: "Prova a far scorrere l'anello.",
        edible: "Doppio e spesso, scorre su e giù.",
        lookalike: "Membranoso, fisso, con fiocchi bruni sotto.",
        weight: "conferma",
      },
      {
        test: "odore",
        do: "Annusa le lamelle.",
        edible: "Gradevole, di nocciola.",
        lookalike: "Forte e sgradevole, di gas o di gomma.",
        weight: "indizio",
      },
    ],
    traps: [
      "Le lepiote aspre giovani hanno l'anello e le lamelle bianche come la mazza: guarda sempre gambo e squame insieme.",
      "Chi l'ha confusa con la tignosa vinata l'ha cotta bene e stava benissimo, finché non ha bevuto.",
    ],
    traits: [
      { label: "Squame", edible: "Larghe e piatte", lookalike: "Verruche appuntite a piramide" },
      { label: "Gambo", edible: "Alto, a pelle di serpente", lookalike: "Corto, fiocchi bruni, senza bande" },
      { label: "Anello", edible: "Doppio, scorre", lookalike: "Membranoso, fisso" },
      { label: "Odore", edible: "Di nocciola", lookalike: "Di gas o di gomma" },
    ],
    risk: "Con l'alcol, fino a 2 giorni dopo il pasto: rossore al viso, mal di testa pulsante, cuore accelerato e fiato corto (Haberl e colleghi, 2011). Senza alcol di solito nessun disturbo.",
  },
  {
    id: "ovolo-gemmata",
    group: "bosco",
    edible: OVOLO,
    lookalike: { slug: "amanita-gemmata", name: "Tignosa gialla", scientific: "Amanita gemmata", edibility: "tossico", syndrome: "panterinica" },
    quick: "Nell'ovolo buono lamelle, anello e gambo sono gialli. Nella tignosa gialla il cappello è giallo ma lamelle e gambo sono bianchi.",
    tests: [
      {
        test: "sotto",
        do: "Gira il fungo e guarda le lamelle.",
        edible: "Gialle.",
        lookalike: "Bianche.",
        weight: "decisiva",
      },
      {
        test: "gambo",
        do: "Guarda il colore del gambo e dell'anello.",
        edible: "Gialli, anello ampio giallo.",
        lookalike: "Bianchi, anello sottile o assente.",
        weight: "decisiva",
      },
      {
        test: "base",
        do: "Scava ed estrai la base intera.",
        edible: "Volva bianca, ampia e spessa, a sacco.",
        lookalike: "Bulbo con un collare stretto di volva.",
        weight: "conferma",
      },
      {
        test: "cappello",
        do: "Guarda il colore del cappello.",
        edible: "Arancio-rosso vivo, di solito liscio.",
        lookalike: "Giallo paglierino o crema, con fiocchi bianchi.",
        weight: "indizio",
      },
    ],
    traps: [
      "Gli ovoli scoloriti dalla pioggia o vecchi possono essere giallo-arancio pallido: conta il colore di lamelle e gambo.",
      "La tignosa gialla esce soprattutto in primavera, prima dell'ovolo: un'amanita gialla a maggio non è un ovolo.",
    ],
    traits: [
      { label: "Lamelle", edible: "Gialle", lookalike: "Bianche" },
      { label: "Gambo e anello", edible: "Gialli", lookalike: "Bianchi, anello fugace" },
      { label: "Cappello", edible: "Arancio-rosso", lookalike: "Giallo paglierino con fiocchi bianchi" },
      { label: "Base", edible: "Volva ampia a sacco", lookalike: "Bulbo con collare" },
      { label: "Stagione", edible: "Estate", lookalike: "Soprattutto primavera" },
    ],
    risk: "Può contenere acido ibotenico e muscimolo, in quantità molto variabili: confusione, agitazione, allucinazioni e poi un sonno profondo.",
  },
  {
    id: "psilocibe-galerina",
    group: "tossici",
    edible: { slug: "psilocybe-cyanescens", name: "Psilocibe ondulata", scientific: "Psilocybe cyanescens", edibility: "allucinogeno", syndrome: "psilocibinica" },
    lookalike: { slug: "galerina-marginata", name: "Galerina", scientific: "Galerina marginata", edibility: "mortale", syndrome: "falloidea" },
    quick:
      "Sullo stesso legno sminuzzato: la galerina ha sporata bruno ruggine e non diventa mai blu. La psilocibe ha sporata bruno-viola quasi nera e diventa blu al tocco. Chi cerca funghi allucinogeni rischia la vita per questo scambio.",
    tests: [
      {
        test: "sporata",
        do: "Lascia il cappello sulle lamelle, su carta bianca, per 6–12 ore.",
        edible: "Bruno-viola scura, quasi nera.",
        lookalike: "Bruno ruggine.",
        weight: "decisiva",
      },
      {
        test: "tocco",
        do: "Strofina il gambo e aspetta qualche minuto.",
        edible: "Diventa blu.",
        lookalike: "Non cambia o diventa bruno scuro.",
        weight: "conferma",
      },
      {
        test: "sotto",
        do: "Guarda le lamelle degli esemplari adulti.",
        edible: "Bruno-violacee.",
        lookalike: "Ocra, poi bruno ruggine.",
        weight: "conferma",
      },
      {
        test: "anello",
        do: "Guarda il gambo sotto il cappello.",
        edible: "Solo fibre di velo da giovane.",
        lookalike: "Anello sottile e fugace, sporcato di bruno.",
        weight: "indizio",
      },
    ],
    traps: [
      "Il blu può mancare negli esemplari giovani o secchi, e alcuni funghi diventano bruno-verdastri: non fidarti del colore senza la sporata.",
      "Le due specie possono crescere mescolate sullo stesso mucchio di cippato.",
    ],
    traits: [
      { label: "Sporata", edible: "Bruno-viola quasi nera", lookalike: "Bruno ruggine" },
      { label: "Al tocco", edible: "Diventa blu", lookalike: "Non diventa blu" },
      { label: "Cappello", edible: "Caramello, orlo ondulato", lookalike: "Bruno miele, liscio, striato da bagnato" },
      { label: "Anello", edible: "Solo fibre", lookalike: "Sottile e fugace" },
    ],
    risk: "La galerina contiene amatossine come la tignosa verdognola: i sintomi arrivano dopo 6–24 ore, quando il fegato è già colpito, e pochi esemplari possono uccidere. La psilocibe è nella tabella I degli stupefacenti (DPR 309/1990): raccoglierla e detenerla è vietato.",
  },
  {
    id: "paneolo-pholiotina",
    group: "tossici",
    edible: { slug: "panaeolus-cinctulus", name: "Paneolo fasciato", scientific: "Panaeolus cinctulus", edibility: "allucinogeno", syndrome: "psilocibinica" },
    lookalike: { slug: "pholiotina-rugosa", name: "Pholiotina rugosa", scientific: "Pholiotina rugosa", edibility: "mortale", syndrome: "falloidea" },
    quick:
      "Due funghetti bruni dei prati concimati e del compost. Il paneolo ha lamelle maculate e sporata nera, senza anello; la Pholiotina ha un anello membranoso e sporata bruno ruggine, e contiene amatossine.",
    tests: [
      {
        test: "sporata",
        do: "Lascia il cappello sulle lamelle, su carta bianca, per 6–12 ore.",
        edible: "Nera.",
        lookalike: "Bruno ruggine.",
        weight: "decisiva",
      },
      {
        test: "anello",
        do: "Guarda il gambo.",
        edible: "Nessun anello.",
        lookalike: "Anello membranoso che può scorrere o cadere.",
        weight: "conferma",
      },
      {
        test: "sotto",
        do: "Guarda le lamelle.",
        edible: "Maculate di grigio e nero, filo bianco.",
        lookalike: "Ocra, poi bruno ruggine, uniformi.",
        weight: "conferma",
      },
    ],
    traps: [
      "L'anello della Pholiotina cade facilmente: se manca non vuol dire niente. Fai sempre la sporata.",
      "Nessun funghetto bruno dei prati è sicuro: ce ne sono decine di specie e alcune sono mortali.",
    ],
    traits: [
      { label: "Sporata", edible: "Nera", lookalike: "Bruno ruggine" },
      { label: "Anello", edible: "Assente", lookalike: "Membranoso, fugace" },
      { label: "Lamelle", edible: "Maculate", lookalike: "Ocra poi ruggine" },
      { label: "Dove", edible: "Letame, compost, prati concimati", lookalike: "Giardini, pacciamatura, cippato, prati" },
    ],
    risk: "La Pholiotina rugosa contiene amatossine come la tignosa verdognola: i sintomi arrivano dopo 6–24 ore, quando il fegato è già colpito, e può uccidere. Il paneolo è nella tabella I degli stupefacenti (DPR 309/1990).",
  },
  // --- aggiunte il 2026-12-07
  {
    id: "vellutata-galerina",
    group: "legno",
    edible: { slug: "flammulina-velutipes", name: "Collibia vellutata", scientific: "Flammulina velutipes", edibility: "commestibile" },
    lookalike: { slug: "galerina-marginata", name: "Galerina", scientific: "Galerina marginata", edibility: "mortale", syndrome: "falloidea" },
    quick:
      "La collibia vellutata ha il gambo vellutato nero in basso, niente anello e sporata bianca. La Galerina ha un anellino o una zona bruna sul gambo e sporata bruno ruggine. Crescono sullo stesso legno, anche in inverno.",
    tests: [
      {
        test: "sporata",
        do: "Lascia un cappello su carta bianca e nera per qualche ora.",
        edible: "Bianca.",
        lookalike: "Bruno ruggine.",
        weight: "decisiva",
      },
      {
        test: "gambo",
        do: "Tocca il gambo e guardalo dalla cima alla base.",
        edible: "Vellutato, giallo in alto e bruno-nero in basso, senza anello.",
        lookalike: "Liscio con fibrille argentee, bruno che annerisce in basso, con un anellino o una zona bruna.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Guarda colore e superficie del cappello.",
        edible: "Arancio-giallo vivo, più scuro al centro, viscido e lucido.",
        lookalike: "Bruno miele o ocra, striato all'orlo da bagnato.",
        weight: "indizio",
      },
    ],
    traps: [
      "Col freddo i cappelli di entrambi possono essere bruno-arancio e lucidi: non giudicare dal colore.",
      "Nei cespi misti la sporata va fatta per ogni cespo, non per uno solo.",
      "La Galerina esce anche a fine autunno e nei periodi miti dell'inverno.",
    ],
    traits: [
      { label: "Gambo", edible: "Vellutato, nero alla base, senza anello", lookalike: "Fibrille argentee, anellino o zona bruna" },
      { label: "Sporata", edible: "Bianca", lookalike: "Bruno ruggine" },
      { label: "Stagione", edible: "Da novembre a marzo", lookalike: "Da settembre a dicembre, a volte in inverno" },
    ],
    risk: "La Galerina contiene le stesse amatossine dell'Amanita phalloides: i sintomi arrivano dopo 6–24 ore, quando il fegato è già colpito. Pochi esemplari possono uccidere.",
  },
  {
    id: "volvaria-amanita-bianca",
    group: "prati",
    edible: { slug: "volvopluteus-gloiocephalus", name: "Volvaria", scientific: "Volvopluteus gloiocephalus", edibility: "commestibile" },
    lookalike: { slug: "amanita-verna", name: "Amanita bianca", scientific: "Amanita verna", edibility: "mortale", syndrome: "falloidea" },
    quick:
      "Tutte e due hanno la volva. La volvaria ha lamelle rosa e sporata rosa e non ha anello; l'amanita bianca ha lamelle e sporata bianche e un anello. Nei giovani le lamelle della volvaria sono ancora bianche: non raccoglierla.",
    tests: [
      {
        test: "sporata",
        do: "Lascia un cappello adulto su carta nera per qualche ora.",
        edible: "Rosa salmone.",
        lookalike: "Bianca.",
        weight: "decisiva",
      },
      {
        test: "anello",
        do: "Guarda il gambo sotto il cappello.",
        edible: "Nessun anello.",
        lookalike: "Anello bianco pendente, che però può cadere.",
        weight: "conferma",
      },
      {
        test: "sotto",
        do: "Guarda il colore delle lamelle di un esemplare adulto.",
        edible: "Rosa salmone.",
        lookalike: "Bianche anche da adulta.",
        weight: "conferma",
      },
      {
        test: "crescita",
        do: "Guarda dove cresce.",
        edible: "Prati concimati, campi, compost e paglia.",
        lookalike: "Boschi di latifoglie e conifere.",
        weight: "indizio",
      },
    ],
    traps: [
      "Le volvarie giovani hanno lamelle bianche: in quello stadio sono indistinguibili a occhio da un'amanita bianca.",
      "L'anello dell'amanita può staccarsi o restare sul cappello: la sua assenza non basta.",
      "Ai margini dei boschi e nei parchi alberati tutte e due possono crescere nell'erba.",
    ],
    traits: [
      { label: "Lamelle", edible: "Bianche poi rosa salmone", lookalike: "Sempre bianche" },
      { label: "Sporata", edible: "Rosa", lookalike: "Bianca" },
      { label: "Anello", edible: "Assente", lookalike: "Presente, a volte caduto" },
      { label: "Habitat", edible: "Prati, campi, compost", lookalike: "Boschi" },
    ],
    risk: "L'amanita bianca contiene amatossine: un solo esemplare può uccidere. Le volvarie valgono poco in cucina: non vale il rischio.",
  },
  {
    id: "prataiolo-lepiota-bianca",
    group: "prati",
    edible: PRATAIOLO,
    lookalike: { slug: "leucoagaricus-leucothites", name: "Lepiota bianca", scientific: "Leucoagaricus leucothites", edibility: "tossico", syndrome: "gastrointestinale" },
    quick:
      "Il prataiolo ha lamelle rosa vivo da giovane e poi bruno-cioccolato, sporata cioccolato. La lepiota bianca ha lamelle bianche che restano chiare e sporata bianca. Scava sempre la base: se c'è una volva è un'amanita.",
    tests: [
      {
        test: "sotto",
        do: "Guarda le lamelle, anche di un esemplare giovane.",
        edible: "Rosa vivo nei giovani, poi bruno-cioccolato.",
        lookalike: "Bianche, appena rosate da vecchie, mai brune.",
        weight: "decisiva",
      },
      {
        test: "sporata",
        do: "Lascia un cappello su carta bianca per qualche ora.",
        edible: "Bruno cioccolato.",
        lookalike: "Bianca.",
        weight: "decisiva",
      },
      {
        test: "base",
        do: "Scava con un coltello e tira fuori il gambo intero.",
        edible: "Senza volva.",
        lookalike: "Base ingrossata, senza volva (con la volva sarebbe un'amanita mortale).",
        weight: "conferma",
      },
    ],
    traps: [
      "I prataioli giovanissimi, ancora chiusi, hanno lamelle rosa pallido: aprine uno.",
      "Un fungo bianco con lamelle bianche nell'erba può essere anche un'amanita bianca mortale ai margini di un bosco.",
      "Le lepiote bianche escono negli stessi prati e nello stesso periodo dei prataioli.",
    ],
    traits: [
      { label: "Lamelle", edible: "Rosa vivo poi cioccolato", lookalike: "Bianche, appena rosate" },
      { label: "Sporata", edible: "Bruno cioccolato", lookalike: "Bianca" },
      { label: "Anello", edible: "Sottile, semplice", lookalike: "Bianco, mobile" },
    ],
    risk: "Vomito e diarrea alcune ore dopo il pasto. Il pericolo vero è confondere uno dei due con un'amanita bianca mortale.",
  },
  {
    id: "ordinale-clitocibe",
    group: "bosco",
    edible: { slug: "infundibulicybe-geotropa", name: "Ordinale", scientific: "Infundibulicybe geotropa", edibility: "commestibile" },
    lookalike: { slug: "clitocybe-rivulosa", name: "Clitocibe bianca", scientific: "Clitocybe rivulosa", edibility: "tossico", syndrome: "muscarinica" },
    quick:
      "L'ordinale adulto è grande, crema, a imbuto con un umbone al centro e un gambo alto e robusto. Le clitocibi bianche sono piccole, bianche e pruinose, nei prati. Lascia gli ordinali giovani e piccoli.",
    tests: [
      {
        test: "taglia",
        do: "Misura cappello e gambo.",
        edible: "Cappello 8–20 cm, gambo alto 5–15 cm e grosso 1–3 cm.",
        lookalike: "Cappello 2–5 cm, gambo sottile.",
        weight: "decisiva",
      },
      {
        test: "cappello",
        do: "Guarda il centro e la superficie del cappello.",
        edible: "Crema o camoscio con un umbone netto al centro.",
        lookalike: "Bianco, come infarinato, senza umbone, spesso con zone concentriche.",
        weight: "conferma",
      },
      {
        test: "crescita",
        do: "Guarda dove cresce.",
        edible: "Margini e radure dei boschi, in file lunghe.",
        lookalike: "Prati e pascoli, in cerchi.",
        weight: "indizio",
      },
    ],
    traps: [
      "Gli ordinali giovani sono piccoli e chiari: proprio quelli si confondono.",
      "Tutte e due hanno lamelle decorrenti e sporata bianca: non aiutano.",
      "Ai margini dei prati le due specie possono crescere a pochi metri.",
    ],
    traits: [
      { label: "Taglia", edible: "Grande, robusto", lookalike: "Piccola, gracile" },
      { label: "Cappello", edible: "Crema con umbone", lookalike: "Bianco, pruinoso, senza umbone" },
      { label: "Habitat", edible: "Margini di boschi", lookalike: "Prati e pascoli" },
    ],
    risk: "La muscarina dà sudorazione, lacrimazione, salivazione, vomito e calo della pressione entro 15–30 minuti; nei casi gravi serve l'atropina in ospedale.",
  },
  {
    id: "lyophyllum-entoloma",
    group: "bosco",
    edible: { slug: "lyophyllum-decastes", name: "Lyophyllum a cespi", scientific: "Lyophyllum decastes", edibility: "commestibile" },
    lookalike: { slug: "entoloma-sinuatum", name: "Entoloma livido", scientific: "Entoloma sinuatum", edibility: "tossico", syndrome: "gastrointestinale" },
    quick:
      "Il Lyophyllum cresce a cespi fitti con i gambi uniti alla base e ha lamelle e sporata bianche. L'entoloma livido è più grande, cresce sparso o a gruppetti, ha lamelle che diventano rosa salmone e odore di farina.",
    tests: [
      {
        test: "sporata",
        do: "Lascia un cappello su carta nera per qualche ora.",
        edible: "Bianca.",
        lookalike: "Rosa salmone.",
        weight: "decisiva",
      },
      {
        test: "crescita",
        do: "Guarda se i gambi sono uniti alla base.",
        edible: "Cespi fitti, gambi saldati alla base.",
        lookalike: "Esemplari separati o gruppetti sciolti.",
        weight: "conferma",
      },
      {
        test: "odore",
        do: "Annusa la carne appena tagliata.",
        edible: "Lieve, gradevole.",
        lookalike: "Di farina fresca.",
        weight: "indizio",
      },
    ],
    traps: [
      "Le lamelle dell'entoloma nei giovani sono giallastre: diventano rosa solo dopo.",
      "Due o tre entolomi vicini sembrano un cespo: controlla che i gambi siano davvero uniti.",
    ],
    traits: [
      { label: "Crescita", edible: "Cespi fitti", lookalike: "Sparso o a gruppetti" },
      { label: "Lamelle", edible: "Bianche o grigio chiaro", lookalike: "Giallastre poi rosa salmone" },
      { label: "Sporata", edible: "Bianca", lookalike: "Rosa" },
    ],
    risk: "Vomito e diarrea violenti poche ore dopo il pasto, a volte con ricovero per la disidratazione.",
  },
];

export const GOLDEN_RULES = [
  "Le foto aiutano a capire le differenze, non a identificare: non mangiare mai un fungo riconosciuto da una foto o da un'app.",
  "Raccogli il fungo intero, con la base del gambo: molti caratteri decisivi sono lì.",
  "Nel dubbio lascialo nel bosco. Il controllo all'ispettorato micologico della ASL è gratuito.",
  "Il pericolo mortale (Amanita phalloides) non somiglia a porcini e giallarelle ma cresce negli stessi boschi: non mettere nel cestino funghi a lamelle che non conosci.",
  "Funghetti bruni a cespo sul legno o sparsi nei prati (Galerina, Conocybe, Pholiotina) possono avere le stesse tossine mortali: non raccoglierli.",
  "Malessere dopo un pasto di funghi: chiama il 112 o un Centro Antiveleni (Niguarda, Milano: 02 6610 1029) e conserva avanzi e scarti di pulizia.",
];
