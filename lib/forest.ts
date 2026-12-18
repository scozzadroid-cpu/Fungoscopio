// Classi forestali canoniche. Ogni regione mappa la propria fonte (es. Carta
// Forestale del Piemonte) su queste chiavi, così le specie descrivono i loro
// simbionti una volta sola e valgono per tutta Italia. "prateria" (prati e pascoli,
// da ESA WorldCover) serve alle specie che non vivono nel bosco.

export const FOREST_CLASSES = [
  "faggeta",
  "castagneto",
  "querceto_rovere",
  "querceto_roverella",
  "cerreta",
  "querco_carpineto",
  "abetina",
  "pecceta",
  "pineta_silvestre",
  "pineta_montana",
  "pineta_marittima",
  "lariceto",
  "rimboschimento",
  "boscaglia",
  "betuleto",
  "latifoglie_mesofile",
  "orno_ostrieto",
  "robinieto",
  "alneto",
  "ripariale",
  "arbusteto",
  "prateria",
  "altro",
] as const;

export type ForestClass = (typeof FOREST_CLASSES)[number];

/** Gruppi per la legenda della mappa: al massimo 8, con colori categoriali fissi. */
// Ordine e colori = palette categoriale validata per il tema scuro (slot 1–8, sicura
// per le coppie adiacenti con daltonismo); le tinte sono assegnate per affinità:
// castagno arancio, querce ocra, faggio verde, abeti verde-acqua.
export const FOREST_GROUPS = [
  { id: "pinete", label: "Pinete e rimboschimenti", color: "#3d7efd" },
  { id: "castagneti", label: "Castagneti", color: "#e5690c" },
  { id: "abetine", label: "Abetine e peccete", color: "#10a992" },
  { id: "querceti", label: "Querceti", color: "#ae920d" },
  { id: "latifoglie", label: "Altre latifoglie e ripariali", color: "#f01099" },
  { id: "faggete", label: "Faggete", color: "#1aa20b" },
  { id: "lariceti", label: "Lariceti e cembrete", color: "#9b46fd" },
  // bruno rossiccio e non rosso: il rosso è riservato al pericolo (mortale, vietato, errori)
  { id: "altro", label: "Prati, arbusteti e altro", color: "#9a4f51" },
] as const;

export type ForestGroupId = (typeof FOREST_GROUPS)[number]["id"];

/**
 * `color`: colore nella Carta dei boschi, una sfumatura della tinta del gruppo (le latifoglie, sette classi,
 * vanno dal magenta al rosa; ontani e saliceti, boschi d'acqua, in azzurro). Verificati con il validatore sulle
 * classi che si toccano davvero sulla carta (181 coppie, pesate per lunghezza del confine) alla trasparenza
 * della mappa: il 92% dei confini passa tutti i controlli anche per deuteranopia e protanopia (prima il 79%;
 * faggeta e castagneto, che restano vicini per chi non distingue rosso e verde, si separano col nome al
 * passaggio del mouse e isolando la classe). Nessuna classe è più chiara di L 0,80: il chiaro resta alle zone di
 * fruttificazione che si accendono sopra. `trees`: gli alberi che la caratterizzano, come li cerca chi va per funghi.
 */
export const FOREST_INFO: Record<ForestClass, { label: string; group: ForestGroupId; color: string; trees: string }> = {
  faggeta: { label: "Faggeta", group: "faggete", color: "#00a42b", trees: "faggio" },
  castagneto: { label: "Castagneto", group: "castagneti", color: "#ff5a00", trees: "castagno" },
  querceto_rovere: { label: "Querceto di rovere", group: "querceti", color: "#eaac5e", trees: "rovere" },
  querceto_roverella: { label: "Querceto di roverella", group: "querceti", color: "#c1c700", trees: "roverella" },
  cerreta: { label: "Cerreta", group: "querceti", color: "#935d02", trees: "cerro" },
  querco_carpineto: { label: "Querco-carpineto", group: "querceti", color: "#699d54", trees: "farnia e carpino bianco" },
  abetina: { label: "Abetina (abete bianco)", group: "abetine", color: "#00ddb6", trees: "abete bianco" },
  pecceta: { label: "Pecceta (abete rosso)", group: "abetine", color: "#007969", trees: "abete rosso" },
  pineta_silvestre: { label: "Pineta di pino silvestre", group: "pinete", color: "#3179c5", trees: "pino silvestre" },
  pineta_montana: { label: "Pineta di pino montano", group: "pinete", color: "#4eb0ff", trees: "pino uncinato e mugo" },
  pineta_marittima: { label: "Pineta di pino marittimo", group: "pinete", color: "#4d5fcb", trees: "pino marittimo" },
  lariceto: { label: "Lariceto / cembreta", group: "lariceti", color: "#882aff", trees: "larice e pino cembro" },
  rimboschimento: { label: "Rimboschimento di conifere", group: "pinete", color: "#6b84ff", trees: "conifere piantate: pino nero, douglasia…" },
  boscaglia: { label: "Boscaglia pioniera", group: "latifoglie", color: "#a885a0", trees: "betulla, pioppo tremolo, nocciolo" },
  betuleto: { label: "Betuleto", group: "latifoglie", color: "#f88fff", trees: "betulla" },
  latifoglie_mesofile: { label: "Acero-tiglio-frassineto", group: "latifoglie", color: "#ce0392", trees: "acero, tiglio, frassino" },
  orno_ostrieto: { label: "Orno-ostrieto", group: "latifoglie", color: "#b73871", trees: "orniello e carpino nero" },
  robinieto: { label: "Robinieto", group: "latifoglie", color: "#ff98cb", trees: "robinia (acacia)" },
  alneto: { label: "Alneto", group: "latifoglie", color: "#027199", trees: "ontano" },
  ripariale: { label: "Saliceto / pioppeto ripario", group: "latifoglie", color: "#14cfff", trees: "salice e pioppo" },
  arbusteto: { label: "Arbusteto", group: "altro", color: "#a55133", trees: "arbusti: ontano verde, nocciolo, ginepro…" },
  prateria: { label: "Prato-pascolo", group: "altro", color: "#c9a96e", trees: "prati e pascoli" },
  altro: { label: "Altra copertura arborea", group: "altro", color: "#8a8494", trees: "" },
};

export const forestGroupIndex = (c: ForestClass): number =>
  FOREST_GROUPS.findIndex((g) => g.id === FOREST_INFO[c].group);
