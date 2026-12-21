import type { TestId } from "./fieldtests";
import { ID_CARDS, cardMushroom, type CardKey, type CardMushroom } from "./idcards";

/**
 * Chiave passo passo: ogni risposta toglie i funghi della carta d'identità che non la hanno. Le domande che non
 * separano più i funghi rimasti spariscono, e restano solo le risposte che qualcuno dei rimasti può avere.
 */

export type QuestionId = keyof CardKey;
export type Answers = Partial<Record<QuestionId, string>>;

export interface KeyQuestion {
  id: QuestionId;
  title: string;
  /** come si guarda */
  help: string;
  test: TestId;
  options: { v: string; label: string }[];
}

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
    help: "Un cespo è un mazzo di molti funghi con i gambi uniti alla base.",
    test: "crescita",
    options: [
      { v: "true", label: "Sì, a cespi fitti" },
      { v: "false", label: "No, isolati o in gruppetti" },
    ],
  },
  {
    id: "color",
    title: "Di che colore sono lamelle, pori o pieghe?",
    help: "Guarda un fungo adulto e, se puoi, anche un giovane: molti cambiano colore crescendo.",
    test: "sotto",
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
    help: "Anche rotto o ridotto a un lembo. Una zona di fibre o una ragnatela (cortina) conta a parte.",
    test: "anello",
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
    options: [
      { v: "arancio", label: "Sì, arancio o rosso" },
      { v: "bianco", label: "Sì, bianco" },
      { v: "no", label: "No" },
    ],
  },
  {
    id: "cut",
    title: "Tagliata, la carne cambia colore?",
    help: "Taglia il fungo per il lungo, graffia la base del gambo e aspetta un paio di minuti.",
    test: "taglio",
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

/** Avvisi che scattano con certe risposte, qualunque fungo resti in elenco. */
export const ALERTS: { when: (a: Answers) => boolean; level: "deadly" | "toxic"; text: string }[] = [
  {
    when: (a) => a.under === "lamelle" && (a.base === "sacco" || a.base === "orlo"),
    level: "deadly",
    text: "Lamelle e una volva o un bulbo con l'orlo alla base: è un'amanita. In questo gruppo ci sono i funghi che uccidono di più, la tignosa verdognola e le amanite bianche. Non raccoglierla se non sei esperto, e mai chiusa nell'uovo.",
  },
  {
    when: (a) =>
      a.under === "lamelle" &&
      a.color === "bianco" &&
      (a.base === undefined ? a.ring === "si" : a.base !== "sacco" && a.base !== "orlo"),
    level: "deadly",
    text: "Lamelle bianche: hai estratto tutta la base del gambo? Se è stata tagliata, la volva è rimasta sotto terra e la tignosa verdognola sembra un fungo qualunque; anche l'anello può cadere. Senza la base intera non si decide niente.",
  },
  {
    when: (a) =>
      a.under === "lamelle" &&
      ((a.grows === "legno" && (a.color === "bruno" || a.color === "giallo" || a.spores === "ruggine" || a.spores === "ocra")) ||
        (a.color === "bruno" && a.ring === "si")),
    level: "deadly",
    text: "Funghi bruni con lamelle sul legno, anche sepolto: la Galerina, mortale come la tignosa verdognola, cresce insieme ai chiodini e ai pioppini, e sul legno interrato sembra nata dalla terra. Fai la sporata: ruggine vuol dire lasciarli lì.",
  },
  {
    when: (a) => a.under === "lamelle" && a.grows === "prato" && (a.color === "bruno" || a.color === "grigio"),
    level: "deadly",
    text: "Funghetti bruni nei prati: tra loro ci sono Pholiotina e Conocybe con le stesse tossine della tignosa verdognola. Nessun funghetto bruno dei prati è sicuro.",
  },
  {
    when: (a) => a.under === "uovo",
    level: "deadly",
    text: "Una palla o un uovo chiuso può essere una tignosa verdognola giovane. Taglialo a metà per il lungo: se dentro si vede la sagoma di un cappello con il gambo è un'amanita, lascialo lì. La vescia dentro è bianca, compatta e tutta uguale. Non raccogliere mai uova chiuse.",
  },
  {
    when: (a) => a.under === "lamelle" && a.grows !== "legno" && a.grows !== "prato" && (a.color === "arancio" || a.color === "bruno"),
    level: "deadly",
    text: "Lamelle arancio, cannella o brune nel bosco: possono essere cortinari mortali, che distruggono i reni e danno i primi disturbi anche dopo due settimane. La ragnatela sul gambo si vede solo nei giovani. Fai la sporata: se è ruggine, lascialo.",
  },
  {
    when: (a) => a.under === "pieghe" && (a.color === "arancio" || a.color === "giallo" || a.color === "bruno"),
    level: "deadly",
    text: "Sono davvero pieghe? Quelle della giallarella sono basse, forcate e non si staccano dalla carne. Se si staccano una per una sono lamelle, e allora può essere un cortinario mortale o il fungo dell'olivo.",
  },
  {
    when: (a) => a.under === "alveoli",
    level: "deadly",
    text: "Tagliala sempre per il lungo: la spugnola è vuota, con una sola cavità; la falsa spugnola, mortale, ha camere irregolari. E anche la spugnola vera è tossica cruda o poco cotta.",
  },
  {
    when: (a) => a.under === "pori" && a.color === "rosso",
    level: "toxic",
    text: "Pori rossi: non è un porcino. Tra i boleti a pori rossi c'è il boleto satana, tossico anche cotto.",
  },
  {
    when: (a) => a.latex === "bianco",
    level: "toxic",
    text: "Latte bianco: molti lattari a latte bianco sono acri e tossici. Il sanguinello ha il latte arancio carota.",
  },
  {
    when: (a) => a.under === "lamelle" && a.color === "bianco" && a.grows === "prato",
    level: "deadly",
    text: "Funghi bianchi a lamelle bianche nei prati e ai margini: possono essere amanite bianche o piccole lepiote mortali. Il prataiolo ha le lamelle rosa, poi brune.",
  },
];

/** Valori noti di un carattere; il latte manca, se non è detto, nei funghi a lamelle. */
function values(slug: string, q: QuestionId): string[] | null {
  const k = ID_CARDS[slug].key;
  const v = k[q];
  if (v) return v.map(String);
  if (q === "latex" && k.under.includes("lamelle")) return ["no"];
  return null;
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
 * caduto) perché spariscano, quindi restano in vista come "da non escludere".
 */
export function suspects(answers: Answers): string[] {
  const given = (Object.entries(answers) as [QuestionId, string][]).filter(([, a]) => a !== "?");
  if (given.length < 2) return [];
  return Object.keys(ID_CARDS).filter(
    (slug) => cardMushroom(slug)?.edibility === "mortale" && given.filter(([q, a]) => !fits(slug, q, a)).length === 1,
  );
}

/** Risposte possibili tra i funghi rimasti, con quanti ne restano per ciascuna. */
export function openOptions(q: KeyQuestion, left: string[]): { v: string; label: string; n: number }[] {
  return q.options.map((o) => ({ ...o, n: left.filter((s) => fits(s, q.id, o.v)).length })).filter((o) => o.n > 0);
}

/** Una domanda serve se almeno una risposta toglie qualcuno dei funghi rimasti. */
export const useful = (q: KeyQuestion, left: string[]) => openOptions(q, left).some((o) => o.n < left.length);

const RANK: Record<string, number> = { mortale: 0, tossico: 1, allucinogeno: 2, "tossico da crudo": 3, "non commestibile": 4, commestibile: 5 };

/** I funghi rimasti, prima i più pericolosi. */
export function ranked(left: string[]): CardMushroom[] {
  return left
    .map((s) => cardMushroom(s))
    .filter((m): m is CardMushroom => !!m)
    .sort((a, b) => RANK[a.edibility] - RANK[b.edibility] || a.name.localeCompare(b.name, "it"));
}
