import type { TestId } from "./fieldtests";
import { ID_CARDS, cardMushroom, type CardKey, type CardMushroom, type Under } from "./idcards";

/**
 * Chiave passo passo: ogni risposta toglie i funghi della carta d'identità che non la hanno. Le domande che non
 * separano più i funghi rimasti spariscono, tranne base e sporata nei funghi a lamelle. Le risposte si vedono
 * sempre tutte: chi trova una volva deve poterlo dire anche se nessuno dei rimasti ce l'ha.
 */

export type QuestionId = keyof CardKey;
export type Answers = Partial<Record<QuestionId, string>>;

export interface KeyQuestion {
  id: QuestionId;
  title: string;
  /** come si guarda */
  help: string;
  test: TestId;
  /** `under`: la risposta vale solo per queste forme */
  options: { v: string; label: string; under?: Under[] }[];
  /** forme per cui la domanda non ha senso o non si può vedere */
  skip?: Under[];
  /** la domanda si fa solo per queste forme */
  only?: Under[];
  /** forme per cui si chiede sempre, anche se non separa più i funghi rimasti */
  always?: Under[];
  /** titolo e aiuto diversi per una forma */
  alt?: { under: Under; title: string; help: string };
}

const CLOSED: Under[] = ["uovo", "alveoli"];
const NOT_GILLS: Under[] = ["pori", "aculei", "liscio", ...CLOSED];

export const QUESTIONS: KeyQuestion[] = [
  {
    id: "under",
    title: "Cosa c'è sotto il cappello?",
    help: "Gira il fungo e guarda la parte sotto il cappello.",
    test: "sotto",
    options: [
      { v: "pori", label: "Una spugna di tubetti: i pori" },
      { v: "lamelle", label: "Lamelle sottili, come le pagine di un libro" },
      { v: "pieghe", label: "Pieghe basse e spesse che scendono sul gambo" },
      { v: "aculei", label: "Aculei, come una barba" },
      { v: "alveoli", label: "Non ha un cappello a ombrello: celle, rughe o un cervello" },
      { v: "liscio", label: "Quasi liscio: un imbuto o una coppa" },
      { v: "uovo", label: "Non si vede: è una palla o un uovo chiuso" },
    ],
  },
  {
    id: "grows",
    title: "Dove cresce?",
    help: "Guarda bene alla base: alcuni funghi del legno nascono da radici sepolte e sembrano spuntare dal terreno.",
    test: "crescita",
    options: [
      { v: "bosco", label: "Sul terreno del bosco" },
      { v: "prato", label: "In un prato, un pascolo o un giardino" },
      { v: "legno", label: "Su legno: ceppi, tronchi, rami, radici" },
    ],
  },
  {
    id: "cluster",
    title: "Cresce a cespi?",
    help: "Un cespo è un mazzo di molti funghi con i gambi uniti alla base. I ventagli senza gambo, a mensole sul legno, non sono un cespo.",
    test: "crescita",
    options: [
      { v: "true", label: "Sì, a cespi fitti" },
      { v: "false", label: "No, isolati o in gruppetti" },
    ],
  },
  {
    id: "inside",
    title: "Tagliato per il lungo, com'è dentro?",
    help: "Taglialo a metà dall'alto in basso e guarda le due metà.",
    test: "sezione",
    only: CLOSED,
    options: [
      { v: "sagoma", label: "Si vede la sagoma di un fungo, con cappello e gambo", under: ["uovo"] },
      { v: "bianca", label: "Bianco e compatto, tutto uguale", under: ["uovo"] },
      { v: "scura", label: "Scorza spessa e interno scuro, violaceo o nero", under: ["uovo"] },
      { v: "polvere", label: "Pieno di polvere", under: ["uovo"] },
      { v: "vuota", label: "Vuoto, con una sola cavità dal cappello al gambo", under: ["alveoli"] },
      { v: "camere", label: "A camere irregolari o con più cavità", under: ["alveoli"] },
      { v: "bambagia", label: "Gambo pieno di bambagia, cappello attaccato solo in cima", under: ["alveoli"] },
    ],
  },
  {
    id: "color",
    title: "Di che colore sono lamelle, pori, pieghe o aculei?",
    help: "Guarda un fungo adulto e, se puoi, anche un giovane: molti cambiano colore crescendo.",
    test: "sotto",
    skip: CLOSED,
    alt: { under: "liscio", title: "Di che colore è fuori?", help: "Guarda la parte esterna dell'imbuto, della coppa o della palla, non l'interno." },
    options: [
      { v: "bianco", label: "Bianco o crema" },
      { v: "giallo", label: "Giallo" },
      { v: "arancio", label: "Arancio" },
      { v: "rosa", label: "Rosa" },
      { v: "rosso", label: "Rosso" },
      { v: "bruno", label: "Bruno, ocra o ruggine" },
      { v: "grigio", label: "Grigio o nerastro" },
      { v: "viola", label: "Viola o lilla" },
      { v: "verde", label: "Verdastro o verde oliva" },
    ],
  },
  {
    id: "base",
    title: "Com'è la base del gambo?",
    help: "Scava ed estrai il fungo intero: la volva sta spesso sotto terra. Se hai tagliato il gambo, o non sei sicuro di avere tutta la base, rispondi «Non lo so».",
    test: "base",
    skip: CLOSED,
    always: ["lamelle", "pieghe"],
    options: [
      { v: "sacco", label: "Avvolta da un sacco bianco: la volva" },
      { v: "orlo", label: "Un bulbo con un orlo netto o anelli di verruche" },
      { v: "bulbo", label: "Un bulbo semplice, solo ingrossato" },
      { v: "niente", label: "Il gambo finisce dritto o si assottiglia" },
    ],
  },
  {
    id: "ring",
    title: "C'è un anello sul gambo?",
    help: "Anche rotto o ridotto a un lembo. Una zona di fibre o una ragnatela (cortina) conta a parte. L'anello può cadere: se pensi che si sia staccato, rispondi «Non lo so».",
    test: "anello",
    skip: CLOSED,
    options: [
      { v: "si", label: "Sì, un anello vero" },
      { v: "fibre", label: "Solo una zona di fibre o una ragnatela" },
      { v: "no", label: "No" },
    ],
  },
  {
    id: "latex",
    title: "Spezzando una lamella esce un liquido?",
    help: "Spezza l'orlo del cappello o una lamella e guarda subito.",
    test: "latte",
    skip: NOT_GILLS,
    options: [
      { v: "arancio", label: "Sì, arancio o rosso" },
      { v: "bianco", label: "Sì, bianco" },
      { v: "no", label: "No" },
    ],
  },
  {
    id: "cut",
    title: "Tagliata, la carne cambia colore?",
    help: "Taglia il fungo per il lungo e graffia la base del gambo. Guarda dopo un paio di minuti e poi ancora dopo 10–15: il rosso può arrivare tardi, soprattutto nei giovani e col secco.",
    test: "taglio",
    skip: CLOSED,
    options: [
      { v: "nessuno", label: "No, resta com'è" },
      { v: "blu", label: "Diventa blu o azzurra" },
      { v: "giallo", label: "Diventa giallo vivo" },
      { v: "rosso", label: "Diventa rossa, rosa o vinosa" },
      { v: "altro", label: "Un altro colore (bruno, arancio, verde)" },
    ],
  },
  {
    id: "smell",
    title: "Che odore ha?",
    help: "Stropiccia un pezzo di lamella o di carne appena tagliata e annusa subito.",
    test: "odore",
    options: [
      { v: "farina", label: "Di farina fresca" },
      { v: "ravanello", label: "Di ravanello o rafano" },
      { v: "anice", label: "Di anice o mandorla dolce" },
      { v: "fenolo", label: "Di inchiostro, fenolo o ospedale" },
      { v: "mandorla", label: "Di mandorla amara" },
      { v: "fruttato", label: "Fruttato, di albicocca" },
      { v: "sgradevole", label: "Sgradevole, di gas o di marcio" },
      { v: "nessuno", label: "Nessun odore particolare, di fungo" },
    ],
  },
  {
    id: "spores",
    title: "Di che colore è la sporata?",
    help: "Il cappello posato su un foglio, coperto, per qualche ora: guarda la polvere che lascia.",
    test: "sporata",
    skip: CLOSED,
    always: ["lamelle", "pieghe"],
    options: [
      { v: "bianca", label: "Bianca o crema" },
      { v: "rosa", label: "Rosa salmone" },
      { v: "ocra", label: "Ocra" },
      { v: "ruggine", label: "Bruno ruggine" },
      { v: "cioccolato", label: "Bruno cioccolato" },
      { v: "nera", label: "Nera o bruno-violacea" },
      { v: "oliva", label: "Bruno oliva" },
      { v: "rosa-bruna", label: "Bruno rosata" },
    ],
  },
];

/** La risposta è una di queste, oppure la domanda è stata saltata: quello che non si sa resta possibile. */
const may = (x: string | undefined, ...vals: string[]) => x === "?" || (x !== undefined && vals.includes(x));
/** Sono lamelle, o possono esserlo perché la prima domanda è senza risposta. */
const gills = (a: Answers) => a.under === undefined || may(a.under, "lamelle");
const foldsOrGills = (a: Answers) => gills(a) || a.under === "pieghe";
const ochre = (a: Answers) => a.color === "giallo" || a.color === "bruno";
const rustySpores = (a: Answers) => a.spores === "ruggine" || a.spores === "ocra";

/** Avvisi che scattano con certe risposte, qualunque fungo resti in elenco. */
export const ALERTS: { when: (a: Answers) => boolean; level: "deadly" | "toxic"; text: string }[] = [
  {
    when: (a) => a.base === "sacco" || (a.base === "orlo" && foldsOrGills(a)),
    level: "deadly",
    text: "Una volva o un bulbo con l'orlo alla base: trattalo come un'amanita. In questo gruppo ci sono i funghi che uccidono di più, la tignosa verdognola e le amanite bianche. Lascialo lì, e non raccogliere mai uova chiuse.",
  },
  {
    when: (a) => gills(a) && may(a.color, "bianco", "giallo") && a.base !== "sacco" && a.base !== "orlo",
    level: "deadly",
    text: "Con le lamelle bianche, crema o giallo pallido: hai estratto tutta la base del gambo? Se è stata tagliata, la volva è rimasta sotto terra e la tignosa verdognola sembra un fungo qualunque; anche l'anello può cadere. Senza la base intera non si decide niente.",
  },
  {
    when: (a) =>
      gills(a) &&
      ((a.grows === "legno" && (may(a.color, "bruno", "giallo") || rustySpores(a) || a.spores === "cioccolato")) ||
        (ochre(a) && (a.ring === "si" || a.cluster === "true"))),
    level: "deadly",
    text: "Funghi bruni con lamelle sul legno, anche sepolto: la Galerina, mortale come la tignosa verdognola, cresce insieme ai chiodini e ai pioppini, e sul legno interrato sembra nata dalla terra. Fai la sporata: se è ruggine lasciali lì; se non lo è, non basta per dirli sicuri.",
  },
  {
    when: (a) => gills(a) && a.grows === "prato" && (may(a.color, "bruno", "grigio", "giallo") || rustySpores(a)),
    level: "deadly",
    text: "Funghetti bruni o ocra nei prati: tra loro ci sono Pholiotina e Conocybe con le stesse tossine della tignosa verdognola. Nessun funghetto bruno dei prati è sicuro.",
  },
  {
    when: (a) => a.under === "uovo",
    level: "deadly",
    text: "Una palla o un uovo chiuso può essere una tignosa verdognola giovane. Taglialo a metà per il lungo: se dentro si vede la sagoma di un cappello con il gambo è un'amanita, lascialo lì. La vescia dentro è bianca, compatta e tutta uguale. Non raccogliere mai uova chiuse.",
  },
  {
    when: (a) => gills(a) && a.grows !== "legno" && a.grows !== "prato" && (may(a.color, "arancio", "bruno", "giallo") || rustySpores(a)),
    level: "deadly",
    text: "Lamelle arancio, giallo-ocra, cannella o brune nel bosco: possono essere cortinari mortali, che distruggono i reni e danno i primi disturbi anche dopo due settimane. La ragnatela sul gambo si vede solo nei giovani. Fai la sporata: se è ruggine, lascialo.",
  },
  {
    when: (a) => a.under === "pieghe" && may(a.color, "arancio", "giallo", "bruno"),
    level: "deadly",
    text: "Sono davvero pieghe? Quelle della giallarella sono basse, forcate e non si staccano dalla carne. Se si staccano una per una sono lamelle, e allora può essere un cortinario mortale o il fungo dell'olivo.",
  },
  {
    when: (a) => foldsOrGills(a) && ochre(a) && (a.cut === "altro" || a.grows === "prato"),
    level: "deadly",
    text: "Lamelle giallo-ocra che scendono sul gambo e diventano brune dove le tocchi, orlo del cappello arrotolato: può essere il paxillo, che può uccidere anche chi l'ha già mangiato senza disturbi.",
  },
  {
    when: (a) =>
      gills(a) &&
      a.grows !== "legno" &&
      (a.cut === "rosso" || a.color === "rosa" || a.color === "grigio" || (may(a.color, "bianco", "bruno") && (rustySpores(a) || a.spores === "cioccolato"))),
    level: "deadly",
    text: "Può essere l'inocibe rossastra, mortale, che spunta da maggio nei parchi e nei boschi di latifoglie: cappello conico e fibroso, screpolato all'orlo. Da giovane è bianca, le lamelle passano dal bianco al grigio-rosato e al bruno, e il rosso può comparire anche dopo 10–15 minuti. La sua sporata bruna si confonde con quella dei prataioli.",
  },
  {
    when: (a) => gills(a) && a.grows === "legno" && may(a.color, "bianco"),
    level: "deadly",
    text: "Un ventaglio bianco e sottile come carta, quasi senza gambo, su legno di conifera può essere la Pleurocybella, che in Giappone ha ucciso. Si scambia per un pleuroto.",
  },
  {
    when: (a) => a.under === "alveoli",
    level: "deadly",
    text: "Tagliala sempre per il lungo: la spugnola è vuota, con una sola cavità; la falsa spugnola, mortale, ha camere irregolari. E anche la spugnola vera è tossica cruda o poco cotta.",
  },
  {
    when: (a) => a.color === "rosso" && may(a.under, "pori"),
    level: "toxic",
    text: "Se sono pori rossi, non è un porcino. Tra i boleti a pori rossi c'è il boleto satana, tossico anche cotto.",
  },
  {
    when: (a) => a.latex === "bianco",
    level: "toxic",
    text: "Latte bianco: molti lattari a latte bianco sono tossici. Il sanguinello ha il latte arancio carota.",
  },
  {
    when: (a) => gills(a) && a.grows === "prato" && may(a.color, "bianco"),
    level: "deadly",
    text: "Funghi bianchi a lamelle bianche nei prati e ai margini: possono essere amanite bianche o piccole lepiote mortali. Il prataiolo ha le lamelle rosa, poi brune.",
  },
];

/** La domanda ha senso per la forma indicata nella prima risposta. */
export function applies(q: KeyQuestion, answers: Answers): boolean {
  const u = answers.under as Under | "?" | undefined;
  if (u === undefined || u === "?") return !q.only;
  return !q.skip?.includes(u) && (!q.only || q.only.includes(u));
}

/** Titolo e aiuto della domanda, secondo la forma del fungo. */
export const wording = (q: KeyQuestion, answers: Answers): { title: string; help: string } =>
  q.alt && q.alt.under === answers.under ? q.alt : q;

/** Valori noti di un carattere; il latte, se la carta non lo dice, non c'è. */
function values(slug: string, q: QuestionId): string[] | null {
  const v = ID_CARDS[slug].key[q];
  if (v) return v.map(String);
  return q === "latex" ? ["no"] : null;
}

/** Un carattere sconosciuto non esclude il fungo. */
const fits = (slug: string, q: QuestionId, a: string) => values(slug, q)?.includes(a) ?? true;

export function candidates(answers: Answers): string[] {
  return Object.keys(ID_CARDS).filter((slug) =>
    (Object.entries(answers) as [QuestionId, string][]).every(([q, a]) => a === "?" || fits(slug, q, a)),
  );
}

/**
 * I mortali esclusi da una risposta sola: basta un carattere letto male (la volva rimasta nel terreno, l'anello
 * caduto) perché spariscano, quindi restano in vista come "da non escludere". L'odore non conta come errore:
 * ognuno lo sente a modo suo.
 */
export function suspects(answers: Answers): string[] {
  const given = (Object.entries(answers) as [QuestionId, string][]).filter(([, a]) => a !== "?");
  if (!given.some(([q]) => q !== "under")) return [];
  return Object.keys(ID_CARDS).filter((slug) => {
    if (cardMushroom(slug)?.edibility !== "mortale") return false;
    const wrong = given.filter(([q, a]) => !fits(slug, q, a));
    return wrong.length > 0 && wrong.filter(([q]) => q !== "smell").length <= 1;
  });
}

/** Tutte le risposte della domanda, con quanti dei funghi rimasti le hanno: anche quelle con 0. */
export function openOptions(q: KeyQuestion, left: string[], answers: Answers): { v: string; label: string; n: number }[] {
  return q.options
    .filter((o) => !o.under || o.under.some((u) => u === answers.under))
    .map((o) => ({ v: o.v, label: o.label, n: left.filter((s) => fits(s, q.id, o.v)).length }));
}

/** Una domanda serve se una risposta toglie qualcuno dei funghi rimasti, o se per quella forma si fa sempre. */
export function useful(q: KeyQuestion, left: string[], answers: Answers): boolean {
  if (!applies(q, answers)) return false;
  if (q.always?.some((u) => u === answers.under)) return true;
  return openOptions(q, left, answers).some((o) => o.n > 0 && o.n < left.length);
}

const RANK: Record<string, number> = { mortale: 0, tossico: 1, allucinogeno: 2, "tossico da crudo": 3, "non commestibile": 4, commestibile: 5 };

/** I funghi rimasti, prima i più pericolosi. */
export function ranked(left: string[]): CardMushroom[] {
  return left
    .map((s) => cardMushroom(s))
    .filter((m): m is CardMushroom => !!m)
    .sort((a, b) => RANK[a.edibility] - RANK[b.edibility] || a.name.localeCompare(b.name, "it"));
}
