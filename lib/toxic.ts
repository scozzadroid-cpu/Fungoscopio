import { toxMark, type Edibility, type SyndromeId, type ToxMark } from "./edibility";
import { LOOKALIKE_PAIRS, type LookalikePair } from "./lookalikes";
import { SPECIES } from "./species";

/** Un fungo da lasciare nel bosco: velenoso anche cotto. */
export interface ToxicMushroom {
  /** chiave delle foto in lookalike-photos.json e, se è sulla mappa, id della specie */
  slug: string;
  name: string;
  scientific: string;
  edibility: Edibility;
  syndrome: SyndromeId;
  /** perché è pericoloso, in una o due frasi */
  summary: string;
  /** come riconoscerlo */
  id: string[];
  habitat: string;
  season: string;
}

/**
 * Solo i funghi che restano velenosi anche cotti. Chiodino, spugnola, tignosa vinata e boleto dal
 * piede rosso, tossici solo crudi o poco cotti, stanno nei falsi amici.
 */
export const TOXIC: ToxicMushroom[] = [
  // --- mortali
  {
    slug: "amanita-phalloides",
    name: "Tignosa verdognola",
    scientific: "Amanita phalloides",
    edibility: "mortale",
    syndrome: "falloidea",
    summary:
      "Il fungo che uccide più persone in Italia: ne basta uno. Le amatossine non si distruggono con la cottura né con l'essiccazione.",
    id: [
      "Cappello 5–15 cm, verde oliva o giallo-verde, a volte quasi bianco, con sottili fibrille radiali più scure; liscio, senza verruche.",
      "Lamelle bianche, fitte e libere dal gambo; crema nei vecchi, mai rosa vivo né brune come nei prataioli.",
      "Gambo bianco con fasce verdastre a zig-zag e un anello bianco pendente.",
      "Alla base una volva bianca a sacco, spesso nascosta nel terreno: scava sempre. Da giovane è un uovo bianco.",
    ],
    habitat: "Boschi di latifoglie, soprattutto querce, castagni, faggi e noccioli; più raro sotto le conifere.",
    season: "Da giugno a novembre, con il picco tra agosto e ottobre.",
  },
  {
    slug: "amanita-verna",
    name: "Amanite bianche mortali",
    scientific: "Amanita virosa e A. verna",
    edibility: "mortale",
    syndrome: "falloidea",
    summary:
      "Tignose tutte bianche con le stesse amatossine della verdognola: si scambiano per prataioli o per ovoli chiusi. In Piemonte è confermata l'Amanita virosa, nei boschi di montagna; dell'Amanita verna, primaverile dei boschi caldi, non ci sono ancora ritrovamenti verificati in regione.",
    id: [
      "Tutta bianca, cappello 4–10 cm liscio: conico o a campana nella virosa, presto piano e a volte crema al centro nella verna.",
      "Lamelle bianche, fitte e libere: mai rosa.",
      "Anello bianco membranoso sul gambo, sfrangiato nella virosa.",
      "Volva bianca a sacco alla base.",
    ],
    habitat:
      "A. virosa: peccete, abetine e faggete umide di montagna, su suoli acidi, spesso tra muschi e mirtilli. A. verna: boschi caldi di latifoglie, querce e castagni, su suoli calcarei.",
    season: "A. virosa da luglio a ottobre; A. verna da aprile a giugno.",
  },
  {
    slug: "lepiota-brunneoincarnata",
    name: "Lepiota bruno-incarnata",
    scientific: "Lepiota brunneoincarnata e affini",
    edibility: "mortale",
    syndrome: "falloidea",
    summary:
      "Piccola, da pochi centimetri, ma con amatossine quanto l'Amanita falloide. Avvelena chi la scambia per una mazza di tamburo giovane o la raccoglie con i gambesecche. Le altre lepiote piccole, L. subincarnata (L. josserandii) e L. helveola, sono altrettanto pericolose e si distinguono solo al microscopio.",
    id: [
      "Cappello 2–6 cm, bianco-rosato coperto di squamette bruno-vinose, più fitte al centro.",
      "Lamelle bianche e libere.",
      "Gambo corto con fasce di squamette vinose sotto una zona fioccosa, senza un anello che scorre.",
    ],
    habitat: "Prati, parchi, giardini e margini dei boschi, anche in città; in Piemonte in pianura e in collina.",
    season: "Soprattutto in autunno, da settembre a novembre; a volte in primavera e in estate.",
  },
  {
    slug: "galerina-marginata",
    name: "Galerina",
    scientific: "Galerina marginata",
    edibility: "mortale",
    syndrome: "falloidea",
    summary:
      "Un funghetto bruno del legno con le amatossine dell'Amanita falloide. Cresce sugli stessi ceppi di chiodini e pioppini e finisce mescolato nel cestino.",
    id: [
      "Cappello 1,5–5 cm, bruno miele o ruggine, liscio, striato all'orlo da bagnato.",
      "Lamelle giallo-ocra, poi bruno ruggine; spore bruno ruggine.",
      "Gambo sottile, bruno che annerisce verso la base, con fibrille argentee e un anello sottile e fugace.",
    ],
    habitat: "Ceppi e legno marcescente, soprattutto di conifera, dalla pianura alla montagna.",
    season: "Dalla primavera all'inizio dell'inverno, soprattutto in autunno.",
  },
  {
    slug: "cortinarius-rubellus",
    name: "Cortinari mortali",
    scientific: "Cortinarius orellanus e C. rubellus",
    edibility: "mortale",
    syndrome: "orellanica",
    summary:
      "L'orellanina distrugge i reni e i primi sintomi arrivano da 2 a 20 giorni dopo il pasto, quando nessuno pensa più ai funghi. C. orellanus vive nei castagneti e nei querceti di collina, C. rubellus nelle peccete di montagna: si scambiano per giallarelle e cantarelli.",
    id: [
      "Cappello 3–8 cm, bruno-arancio o rosso ruggine, fibroso: conico con un umbone appuntito in C. rubellus, presto piano in C. orellanus.",
      "Lamelle vere, spaziate, color cannella poi ruggine.",
      "Gambo fibroso giallo-arancio senza anello; in C. rubellus con fasce giallastre, resti della cortina.",
    ],
    habitat:
      "C. orellanus: castagneti e querceti di rovere su suoli acidi, in collina e bassa montagna. C. rubellus: peccete e boschi di conifere umidi e muschiosi, spesso tra i mirtilli, in montagna.",
    season: "Da luglio a ottobre.",
  },
  {
    slug: "gyromitra-esculenta",
    name: "Falsa spugnola",
    scientific: "Gyromitra esculenta",
    edibility: "mortale",
    syndrome: "giromitrica",
    summary:
      "Somiglia a una spugnola, ma il cappello è a circonvoluzioni come un cervello. La giromitrina resta anche dopo la cottura e intossicano persino i vapori.",
    id: [
      "Cappello 3–10 cm, bruno-rossastro, a lobi e circonvoluzioni, non a celle.",
      "Tagliata per il lungo ha camere irregolari, non un'unica cavità.",
      "Gambo corto, biancastro, solcato.",
    ],
    habitat: "Boschi di conifere, soprattutto pini, su suoli sabbiosi e acidi, anche su legno marcio, in montagna.",
    season: "Da marzo a maggio, insieme alle spugnole.",
  },
  {
    slug: "inosperma-erubescens",
    name: "Inocibe di Patouillard",
    scientific: "Inosperma erubescens",
    edibility: "mortale",
    syndrome: "muscarinica",
    summary:
      "Ha la muscarina in dosi tra le più alte conosciute: in passato ha causato morti, oggi si cura con l'atropina se si arriva in tempo al pronto soccorso. Spunta in primavera e a inizio estate, quando si cercano prugnoli e prataioli. Non è ancora stata segnalata in Piemonte.",
    id: [
      "Cappello 3–8 cm, conico poi piano con un umbone, bianco-crema, fibroso, screpolato all'orlo.",
      "Arrossa al tocco e invecchiando: macchie rosse su cappello, lamelle e gambo.",
      "Lamelle biancastre, poi beige-rosate e infine bruno-olivastre, macchiate di rosso.",
      "Odore debole o fruttato, mai di farina.",
    ],
    habitat: "Parchi, viali e boschi di latifoglie, sotto faggi, tigli e querce, su suoli calcarei.",
    season: "Da maggio a luglio.",
  },
  {
    slug: "pleurocybella-porrigens",
    name: "Pleurocybella",
    scientific: "Pleurocybella porrigens",
    edibility: "mortale",
    syndrome: "encefalopatica",
    summary:
      "Un ventaglio bianco sui ceppi di conifera. Nel 2004 in Giappone ha causato encefalopatie mortali, soprattutto in persone con malattie renali. In Italia non ci sono ritrovamenti verificati: è qui perché si scambia per un pleuroto.",
    id: [
      "A forma di ventaglio o di orecchio, 3–10 cm, bianco puro, sottile come carta.",
      "Lamelle bianche e fitte che partono da un attacco quasi senza gambo.",
      "Carne bianca sottilissima, odore debole.",
    ],
    habitat: "Ceppi e tronchi marcescenti di abete e larice, in montagna.",
    season: "Da agosto a ottobre.",
  },

  {
    slug: "pholiotina-rugosa",
    name: "Pholiotina rugosa",
    scientific: "Pholiotina rugosa (oggi Conocybe rugosa)",
    edibility: "mortale",
    syndrome: "falloidea",
    summary:
      "Un funghetto bruno qualsiasi dei prati e delle aiuole in cui alcune analisi hanno trovato le amatossine della tignosa verdognola; altre no, e la guida della Regione Piemonte considera il dato dubbio. Nel dubbio va trattata come mortale: chi cerca la semilanceata nei prati rischia di confonderla.",
    id: [
      "Cappello 1–2,5 cm, conico poi a campana, bruno-arancio, striato da bagnato.",
      "Lamelle ocra, poi bruno ruggine.",
      "Gambo sottile e fragile, con un anello membranoso mobile.",
    ],
    habitat: "Prati, giardini, aiuole con pacciamatura o cippato, margini dei boschi.",
    season: "Da maggio a novembre.",
  },
  // --- allucinogeni e psicoattivi
  {
    slug: "amanita-muscaria",
    name: "Ovolo malefico",
    scientific: "Amanita muscaria",
    edibility: "tossico",
    syndrome: "panterinica",
    summary:
      "Il fungo delle fiabe, rosso a puntini bianchi. Acido ibotenico e muscimolo danno confusione, agitazione, allucinazioni e poi un sonno profondo.",
    id: [
      "Cappello 8–20 cm, rosso vivo o arancio, con verruche bianche che la pioggia può lavare via.",
      "Lamelle bianche, fitte e libere.",
      "Gambo bianco con un anello bianco pendente.",
      "Base a bulbo con cercini di verruche bianche, senza sacco.",
    ],
    habitat: "Sotto betulle, abeti rossi e pini, su suoli acidi, dalla collina alla montagna.",
    season: "Da luglio a novembre.",
  },
  {
    slug: "amanita-pantherina",
    name: "Tignosa bruna",
    scientific: "Amanita pantherina",
    edibility: "tossico",
    syndrome: "panterinica",
    summary:
      "Le stesse tossine dell'ovolo malefico, ma più concentrate: l'intossicazione è più seria. Si scambia per la tignosa vinata e per le amanite grigie.",
    id: [
      "Cappello 5–12 cm, bruno o bruno-olivastro, con piccole verruche bianco puro e l'orlo striato.",
      "Lamelle e gambo bianchi; anello bianco liscio, senza strie.",
      "Bulbo con un orlo netto, come un colletto, e a volte cercini sopra.",
      "Carne bianca che non arrossa mai.",
    ],
    habitat: "Boschi di latifoglie e di conifere, soprattutto faggi, querce e pini.",
    season: "Da giugno a ottobre.",
  },
  {
    slug: "psilocybe-semilanceata",
    name: "Semilanceata",
    scientific: "Psilocybe semilanceata",
    edibility: "allucinogeno",
    syndrome: "psilocibinica",
    summary:
      "Piccolo fungo dei pascoli con la psilocibina, un allucinogeno nella tabella I degli stupefacenti (DPR 309/1990): raccoglierlo e detenerlo è vietato.",
    id: [
      "Cappello 0,5–2,5 cm, conico e appuntito con un capezzolo in cima; non si apre mai.",
      "Pelle viscida che si stacca come una pellicina gelatinosa quando si divide il cappello.",
      "Gambo sottile, ondulato e irregolare, a volte bluastro alla base.",
      "Lamelle bruno-violacee, poi quasi nere, con il filo bianco.",
    ],
    habitat: "Prati e pascoli concimati da bovini e ovini, spesso in montagna; mai sullo sterco.",
    season: "Da settembre a novembre.",
  },

  // --- tossici
  {
    slug: "inocybe-geophylla",
    name: "Inocibe geofila",
    scientific: "Inocybe geophylla",
    edibility: "tossico",
    syndrome: "muscarinica",
    summary: "Piccola e bianca come la seta, comunissima lungo i sentieri del bosco: contiene muscarina come le altre inocibi.",
    id: [
      "Cappello 1–3 cm, conico con un umbone, bianco sericeo (lilla nella varietà lilacina).",
      "Lamelle grigio-argilla, poi bruno tabacco.",
      "Gambo dritto, bianco e sericeo; odore di terra.",
    ],
    habitat: "Bordi dei sentieri e radure nei boschi di latifoglie e di conifere.",
    season: "Da luglio a novembre.",
  },
  {
    slug: "entoloma-vernum",
    name: "Entoloma primaverile",
    scientific: "Entoloma vernum",
    edibility: "tossico",
    syndrome: "gastrointestinale",
    summary:
      "Esce in primavera negli stessi boschi di montagna del dormiente, a volte appena sciolta la neve: dà gastroenteriti anche violente.",
    id: [
      "Cappello 2–5 cm, conico con un umbone, bruno scuro, che schiarisce asciugando.",
      "Lamelle grigio-brunastre, poi rosate: le spore sono rosa.",
      "Gambo sottile, fibroso, grigio-bruno, senza anello.",
    ],
    habitat: "Boschi di conifere, radure e margini erbosi di montagna.",
    season: "Da marzo a maggio.",
  },
  {
    slug: "entoloma-sinuatum",
    name: "Entoloma livido",
    scientific: "Entoloma sinuatum",
    edibility: "tossico",
    syndrome: "gastrointestinale",
    summary:
      "Una delle prime cause di intossicazione in Italia: gastroenterite violenta, a volte con danni al fegato. È grosso, invitante e sa di farina come il prugnolo.",
    id: [
      "Cappello 6–20 cm, grigio-crema o grigio-ocra, liscio e sericeo, con l'orlo ondulato.",
      "Lamelle giallastre nei giovani, poi rosa salmone: le spore sono rosa.",
      "Gambo bianco, robusto e pieno.",
      "Odore di farina.",
    ],
    habitat: "Boschi di latifoglie, soprattutto querce e faggi, su suoli calcarei, spesso al margine.",
    season: "Da fine agosto a novembre, con il picco in ottobre.",
  },
  {
    slug: "tricholoma-equestre",
    name: "Agarico equestre",
    scientific: "Tricholoma equestre",
    edibility: "tossico",
    syndrome: "rabdomiolitica",
    summary:
      "In Italia è vietato raccoglierlo, venderlo e conservarlo dal 2002, dopo 12 avvelenamenti in Francia, tre dei quali mortali: distruzione dei muscoli dopo più pasti abbondanti. In Italia non sono noti casi e gli studiosi discutono ancora su quanto sia pericoloso, ma il divieto resta e la Regione Piemonte lo esclude dal consumo.",
    id: [
      "Cappello 5–12 cm, giallo o giallo-verdastro, bruno-olivastro o rossiccio al centro.",
      "Lamelle gialle e fitte, con una tacca vicino al gambo; le spore sono bianche.",
      "Gambo giallo o giallo pallido, senza anello e senza volva.",
      "Odore di farina, spesso appena percettibile.",
    ],
    habitat: "Soprattutto pinete, su terreni sabbiosi e sciolti; più raro sotto latifoglie.",
    season: "In autunno.",
  },
  {
    slug: "omphalotus-olearius",
    name: "Fungo dell'olivo",
    scientific: "Omphalotus olearius",
    edibility: "tossico",
    syndrome: "gastrointestinale",
    summary:
      "Arancio vivo come una giallarella, ma cresce a cespi sul legno e ha lamelle vere. Gastroenterite violenta poche ore dopo il pasto.",
    id: [
      "Cappello 5–15 cm, arancio rame, a imbuto con un umbone.",
      "Lamelle vere, fitte, arancio intenso, che scendono sul gambo.",
      "Gambi lunghi, saldati in cespi alla base.",
      "Carne arancio fino al cuore del gambo.",
    ],
    habitat:
      "In Piemonte su ceppi e radici di quercia e castagno, a volte di altre latifoglie, in collina tra 150 e 850 m; altrove anche sull'olivo, da cui il nome.",
    season: "Da agosto a novembre, soprattutto in settembre e ottobre.",
  },
  {
    slug: "rubroboletus-satanas",
    name: "Boleto satana",
    scientific: "Rubroboletus satanas",
    edibility: "tossico",
    syndrome: "gastrointestinale",
    summary: "Un boleto massiccio con pori rossi e cappello bianco gesso: anche cotto dà vomito e diarrea violenti.",
    id: [
      "Cappello 10–30 cm, biancastro, grigio gesso o oliva chiaro, vellutato.",
      "Pori gialli nei giovanissimi, poi arancio e rosso sangue.",
      "Gambo molto panciuto, rosso con un reticolo rosso, giallo in alto.",
      "Carne biancastra che al taglio vira lentamente all'azzurro; odore sgradevole negli esemplari vecchi.",
    ],
    habitat: "Querceti, faggete e tigli su suoli calcarei, in zone calde.",
    season: "Da giugno a settembre.",
  },
  {
    slug: "hypholoma-fasciculare",
    name: "Falso chiodino",
    scientific: "Hypholoma fasciculare",
    edibility: "tossico",
    syndrome: "gastrointestinale",
    summary: "Giallo zolfo, a cespi su ogni tipo di ceppo e quasi tutto l'anno: si mescola facilmente ai chiodini. È amarissimo.",
    id: [
      "Cappello 2–7 cm, giallo zolfo con il centro arancio.",
      "Lamelle giallo-verdastre, poi oliva e bruno-violacee.",
      "Gambo giallo e sottile, senza anello: solo fibrille.",
      "Carne gialla, sapore amarissimo.",
    ],
    habitat: "Ceppi, radici e legno morto di latifoglie e conifere, in cespi fitti.",
    season: "Quasi tutto l'anno, soprattutto in autunno.",
  },
  {
    slug: "agaricus-xanthodermus",
    name: "Prataiolo giallo",
    scientific: "Agaricus xanthodermus",
    edibility: "tossico",
    syndrome: "gastrointestinale",
    summary: "Dietro molte intossicazioni da «prataioli»: sembra un agarico qualsiasi, ma ingiallisce al tocco e sa di inchiostro.",
    id: [
      "Cappello 5–15 cm, bianco, squadrato da giovane; ingiallisce dove lo tocchi.",
      "Base del gambo che al taglio diventa subito giallo cromo.",
      "Lamelle rosa, poi bruno-nerastre; anello ampio e doppio.",
      "Odore di inchiostro o di fenolo, più forte in cottura.",
    ],
    habitat: "Giardini, parchi, siepi e margini dei boschi.",
    season: "Da luglio a novembre.",
  },
  {
    slug: "lactarius-torminosus",
    name: "Lattario torminoso",
    scientific: "Lactarius torminosus",
    edibility: "tossico",
    syndrome: "gastrointestinale",
    summary: "Un lattario rosa a zone con l'orlo lanoso: il latte bianco e acre irrita stomaco e intestino.",
    id: [
      "Cappello 4–12 cm, rosa salmone con zone concentriche più scure, depresso al centro.",
      "Orlo arrotolato e coperto di peli lanosi, come una barba.",
      "Latte bianco, immutabile, piccantissimo.",
    ],
    habitat: "Sempre sotto le betulle, nei boschi radi e ai margini.",
    season: "Da luglio a ottobre.",
  },
  {
    slug: "mycena-pura",
    name: "Micena pura",
    scientific: "Mycena pura",
    edibility: "tossico",
    syndrome: "gastrointestinale",
    summary:
      "Piccola, rosa-lilla, con un netto odore di ravanello. La guida della Regione Piemonte la considera tossica in modo incostante: a volte disturbi gastrointestinali, a volte niente. La muscarina c'è, ma in quantità troppo piccole per contare.",
    id: [
      "Cappello 2–5 cm, rosa-lilla o grigio-violetto, striato all'orlo.",
      "Lamelle biancastre o rosate, sottili.",
      "Gambo cavo e fragile.",
      "Odore e sapore di ravanello o di rafano.",
    ],
    habitat: "Lettiera di latifoglie e di conifere.",
    season: "Da giugno a novembre.",
  },
  {
    slug: "clitocybe-rivulosa",
    name: "Clitocibe biancastra",
    scientific: "Collybia rivulosa e Clitocybe dealbata",
    edibility: "tossico",
    syndrome: "muscarinica",
    summary:
      "Funghetti bianchi dei prati carichi di muscarina: crescono in cerchi come il gambesecche e finiscono mescolati con lui nel cestino. Collybia rivulosa è ancora nota come Clitocybe rivulosa; la simile Clitocybe dealbata è uguale per chi raccoglie.",
    id: [
      "Cappello 2–5 cm, biancastro con riflessi rosati, piano o depresso, coperto da una patina bianca come brina.",
      "Lamelle fitte e biancastre che scendono sul gambo.",
      "Gambo corto, biancastro e fibroso.",
      "Odore debole, farinoso.",
    ],
    habitat: "Prati, pascoli, giardini e bordi delle strade, spesso in cerchi.",
    season: "Da agosto a novembre.",
  },
  {
    slug: "verpa-bohemica",
    name: "Verpa",
    scientific: "Verpa bohemica",
    edibility: "tossico",
    syndrome: "gastrointestinale",
    summary:
      "Una falsa spugnola di primavera, con il cappello a ditale attaccato al gambo solo in cima. Può dare disturbi gastrointestinali e mancanza di coordinazione.",
    id: [
      "Cappello 2–4 cm a ditale, bruno, con rughe per il lungo, libero dal gambo tranne che in cima.",
      "Gambo lungo e crema, pieno di un midollo cotonoso.",
      "Tagliata per il lungo, cappello e gambo non formano un'unica cavità come nella spugnola.",
    ],
    habitat: "Boschi umidi e greti, sotto pioppi, frassini e noccioli.",
    season: "Marzo–aprile, prima delle spugnole.",
  },
];

export interface ToxicSection {
  mark: ToxMark;
  label: string;
}

/** Le tre sezioni della pagina, nell'ordine del pericolo. */
export const TOXIC_SECTIONS: ToxicSection[] = [
  { mark: "deadly", label: "Mortali" },
  { mark: "psychoactive", label: "Allucinogeni" },
  { mark: "toxic", label: "Tossici" },
];

/**
 * Tutti i tossici: quelli descritti qui più le specie tossiche della mappa che non ci sono ancora,
 * con il testo della loro scheda.
 */
export function toxicMushrooms(): ToxicMushroom[] {
  const known = new Set(TOXIC.map((t) => t.slug));
  const fromMap: ToxicMushroom[] = SPECIES.filter(
    (s) => !known.has(s.id) && s.syndrome && (s.edibility === "tossico" || s.edibility === "mortale" || s.edibility === "allucinogeno"),
  ).map((s) => ({
    slug: s.id,
    name: s.name,
    scientific: s.scientific,
    edibility: s.edibility,
    syndrome: s.syndrome!,
    summary: s.summary,
    id: s.identification,
    habitat: s.habitat,
    season: s.seasonText,
  }));
  return [...TOXIC, ...fromMap];
}

export const sectionOf = (t: ToxicMushroom): ToxMark => toxMark(t.edibility, t.syndrome) ?? "toxic";

/** Le coppie dei falsi amici in cui compare questo fungo tossico. */
export const pairsWith = (slug: string): LookalikePair[] => LOOKALIKE_PAIRS.filter((p) => p.lookalike.slug === slug || p.edible.slug === slug);

/** C'è una scheda della specie sulla mappa? */
export const onMap = (slug: string) => SPECIES.some((s) => s.id === slug);
