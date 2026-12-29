import type { Edibility, SyndromeId } from "./edibility";

/**
 * Le sostanze tossiche e psicoattive dei funghi, spiegate in parole semplici: cosa fanno nel corpo, se la cottura le
 * distrugge, quando arrivano i sintomi e cosa si fa. Fonti: Guida ragionata della Regione Piemonte (Sitta e colleghi,
 * 2021), Ministero della Salute e CAV Niguarda, Tox Info Suisse, Samorini 1989 e 1992 per gli allucinogeni italiani.
 */
export type ToxinId =
  | "amatossine"
  | "orellanina"
  | "giromitrina"
  | "muscarina"
  | "ibotenico"
  | "psilocibina"
  | "coprina"
  | "paxillo"
  | "equestre"
  | "pleurocybella"
  | "illudine"
  | "bolesatina"
  | "irritanti"
  | "emolisine";

export interface Toxin {
  id: ToxinId;
  name: string;
  /** in quali funghi, in breve */
  where: string;
  /** cosa fa nel corpo */
  how: string;
  /** cottura, essiccazione, congelamento */
  cooking: string;
  /** quando arrivano i sintomi */
  onset: string;
  /** cosa si fa */
  care: string;
}

export const TOXINS: Record<ToxinId, Toxin> = {
  amatossine: {
    id: "amatossine",
    name: "Amatossine (α- e β-amanitina)",
    where: "Tignosa verdognola, amanite bianche, lepiote piccole, galerina, Pholiotina rugosa.",
    how:
      "Entrano nelle cellule del fegato e bloccano l'enzima che copia il DNA in RNA (la RNA polimerasi II): la cellula smette di fare proteine e muore. Il fegato le riassorbe dalla bile e le ricicla, per questo il danno continua per giorni. Colpiscono anche i reni. Circa 0,1 mg per chilo di peso possono uccidere: è quanto c'è in un cappello di tignosa verdognola.",
    cooking: "Non si distruggono con la cottura, l'essiccazione o il congelamento.",
    onset: "Dopo 6–24 ore (di solito 8–12) vomito e diarrea violenti; poi un falso miglioramento mentre il fegato si distrugge, e dopo 2–4 giorni ittero ed emorragie.",
    care: "Ospedale subito, anche senza sintomi, se si sospetta lo scambio: reidratazione, silibinina, carbone attivo ripetuto; nei casi gravi il trapianto di fegato.",
  },
  orellanina: {
    id: "orellanina",
    name: "Orellanina",
    where: "Cortinari mortali (Cortinarius orellanus e C. rubellus).",
    how:
      "Si accumula nelle cellule dei tubuli del rene e le avvelena producendo radicali liberi: i reni smettono di filtrare il sangue. Il fegato non viene toccato.",
    cooking: "Resiste alla cottura e all'essiccazione.",
    onset: "Da 2 a 20 giorni dopo il pasto: sete forte, nausea, dolori ai fianchi, poca urina. Quando arrivano i sintomi il danno è già fatto.",
    care: "Dialisi; spesso il danno resta e serve la dialisi per sempre o un trapianto di rene. Non esiste un antidoto.",
  },
  giromitrina: {
    id: "giromitrina",
    name: "Giromitrina (monometilidrazina)",
    where: "Falsa spugnola (Gyromitra esculenta) e le sue parenti.",
    how:
      "Nello stomaco diventa monometilidrazina, la stessa sostanza dei propellenti per razzi. Blocca la vitamina B6 e quindi il GABA, il freno del cervello: arrivano vertigini e convulsioni. Danneggia anche fegato e globuli rossi ed è sospettata di essere cancerogena.",
    cooking: "È volatile: bollitura ed essiccazione ne tolgono una parte, ma non tutta, e intossicano anche i vapori di cottura. Non c'è un modo sicuro di mangiarla.",
    onset: "Dopo 6–12 ore, a volte fino a 48: vomito, diarrea, mal di testa, stanchezza; poi, nei casi gravi, convulsioni, ittero e coma.",
    care: "Ospedale: vitamina B6 (piridossina) in vena contro le convulsioni, protezione del fegato.",
  },
  muscarina: {
    id: "muscarina",
    name: "Muscarina",
    where: "Quasi tutte le inocibi (inocibe rossastra, inocibe geofila), le clitocibi bianche (Collybia rivulosa e C. dealbata, Clitocybe phyllophila); poca nell'ovolo malefico.",
    how:
      "Imita l'acetilcolina, il messaggero dei nervi che rilassano il corpo, e la tiene accesa: ghiandole e muscoli lisci lavorano al massimo. Sudore a goccioloni, saliva e lacrime, pupille strette, cuore lento e pressione bassa, crampi e diarrea. Non entra nel cervello: non dà allucinazioni.",
    cooking: "Resiste alla cottura.",
    onset: "Presto: da 15 minuti a 2 ore dopo il pasto.",
    care: "Pronto soccorso: esiste un antidoto, l'atropina, che blocca la muscarina. Nei casi gravi (inocibe rossastra) senza cure si può morire per il crollo della pressione.",
  },
  ibotenico: {
    id: "ibotenico",
    name: "Acido ibotenico e muscimolo",
    where: "Ovolo malefico (Amanita muscaria), tignosa bruna (A. pantherina), a volte la tignosa gialla (A. gemmata).",
    how:
      "L'acido ibotenico somiglia al glutammato, il messaggero che eccita il cervello: dà agitazione ed euforia. Seccando e nel corpo perde un pezzo e diventa muscimolo, che fa l'opposto: imita il GABA, il freno del cervello, e porta confusione, sogni a occhi aperti, distorsioni di forme e colori e poi un sonno profondo. Non è la psilocibina: è più imprevedibile e più tossico.",
    cooking: "La cottura non lo elimina; l'essiccazione trasforma l'acido ibotenico in muscimolo, più potente. La bollitura ne toglie una parte nell'acqua, ma le dosi restano incerte.",
    onset: "Da 30 minuti a 3 ore: vertigini, andatura da ubriaco, agitazione o sonnolenza, allucinazioni, a volte convulsioni; dura 6–12 ore.",
    care: "Pronto soccorso: non c'è un antidoto, si sorvegliano respiro e convulsioni. Quasi sempre si guarisce in 1–2 giorni; nei bambini e con la tignosa bruna può essere grave.",
  },
  psilocibina: {
    id: "psilocibina",
    name: "Psilocibina e psilocina",
    where:
      "In Italia: semilanceata, paneolo fasciato (Panaeolus cinctulus), paneolo blu (P. cyanescens), psilocibe ondulata (Psilocybe cyanescens), pluteo dei salici, inocibi dal centro verde (Inocybe corydalina e I. haemacta). In tracce incostanti in altri paneoli dei pascoli.",
    how:
      "Nel corpo la psilocibina diventa psilocina, che somiglia alla serotonina e accende i suoi recettori 5-HT2A nella corteccia: cambiano percezioni, tempo e pensiero. Il blu che compare dove si tocca il fungo è psilocina che si ossida. Non danneggia gli organi, ma la dose in un fungo può variare di 10 volte.",
    cooking: "Resiste alla cottura e all'essiccazione.",
    onset: "Da 20 minuti a 1 ora; l'effetto dura 4–6 ore.",
    care:
      "Il pericolo vero sono panico, crisi psicotiche in chi è predisposto, incidenti e cadute, e lo scambio con funghetti bruni mortali (galerina, Pholiotina). In Italia psilocibina e psilocina sono nella tabella I degli stupefacenti (DPR 309/1990): raccogliere e detenere questi funghi è vietato.",
  },
  coprina: {
    id: "coprina",
    name: "Coprina",
    where: "Coprino atramentario (Coprinopsis atramentaria); una reazione uguale, con una sostanza non ancora trovata, dà la lepiota aspra (Echinoderma asperum).",
    how:
      "Nel corpo diventa 1-amminociclopropanolo, che blocca l'enzima che smaltisce l'acetaldeide, la sostanza tossica in cui il fegato trasforma l'alcol: è lo stesso meccanismo del farmaco contro l'alcolismo (disulfiram, Antabuse). Senza alcol di solito non dà disturbi, ma il fungo resta tossico: non si mangia.",
    cooking: "Resiste alla cottura.",
    onset: "Da 5 a 30 minuti dopo un bicchiere, fino a 2–3 giorni dopo il pasto: rossore a viso e collo, caldo, mal di testa pulsante, cuore accelerato, nausea.",
    care: "Non bere alcol per 3 giorni; i sintomi passano in qualche ora. Se la pressione cala o il cuore batte troppo, pronto soccorso.",
  },
  paxillo: {
    id: "paxillo",
    name: "Antigene del paxillo",
    where: "Paxillo (Paxillus involutus e affini).",
    how:
      "Non è un veleno che agisce su tutti: una sostanza del fungo, non ancora identificata, si attacca ai globuli rossi. Chi mangia il paxillo più volte può produrre anticorpi contro di essa; a un pasto successivo gli anticorpi distruggono i globuli rossi insieme alla sostanza (anemia emolitica) e i reni si bloccano.",
    cooking: "La cottura toglie i disturbi da crudo, non l'antigene.",
    onset: "Entro 1–2 ore: vomito, diarrea, dolori; poi urine scure, ittero, poca urina.",
    care: "Ospedale subito: trasfusioni, dialisi, a volte plasmaferesi. Può uccidere.",
  },
  equestre: {
    id: "equestre",
    name: "Sconosciuta (agarico equestre)",
    where: "Agarico equestre (Tricholoma equestre e affini).",
    how:
      "Non si sa ancora quale sia. In Francia e in Polonia alcune persone che avevano mangiato molto agarico equestre, in più pasti ravvicinati, hanno avuto una rabdomiolisi: le fibre dei muscoli si rompono e quello che contengono finisce nel sangue e intasa i reni. Gli studiosi non sono d'accordo: per alcuni è il fungo, per altri contano soprattutto la quantità e la sensibilità di chi lo mangia.",
    cooking: "La sostanza non è nota, quindi nessun modo di cucinarlo può dirsi sicuro.",
    onset: "Da 24 a 72 ore dopo il pasto: debolezza, dolori e rigidità dei muscoli, febbre, nausea; poi urine scure.",
    care: "Ospedale: liquidi in vena per proteggere i reni e controllo del cuore. Non c'è un antidoto.",
  },
  pleurocybella: {
    id: "pleurocybella",
    name: "Tossine della Pleurocybella",
    where: "Orecchiette bianche delle conifere (Pleurocybella porrigens).",
    how:
      "Nel 2004 in Giappone hanno causato un'encefalite acuta in decine di persone, quasi tutte con i reni malati. Le sostanze responsabili sono ancora discusse: probabilmente un amminoacido insolito che il rene malato non elimina e che danneggia la sostanza bianca del cervello.",
    cooking: "Non si sa se la cottura le riduca.",
    onset: "Giorni o settimane dopo: tremori, debolezza, convulsioni, coma.",
    care: "Ospedale. In Europa non ci sono casi noti, ma il fungo è considerato pericoloso ovunque.",
  },
  illudine: {
    id: "illudine",
    name: "Illudine",
    where: "Fungo dell'olivo (Omphalotus olearius).",
    how: "Sostanze che irritano e danneggiano le cellule dello stomaco e dell'intestino. La debole luce delle lamelle al buio viene da un'altra sostanza, una luciferina.",
    cooking: "Resistono alla cottura.",
    onset: "Da 30 minuti a 3 ore, a volte più di 6: vomito ripetuto, diarrea, crampi.",
    care: "Reidratazione; si guarisce in 1–2 giorni.",
  },
  bolesatina: {
    id: "bolesatina",
    name: "Bolesatina",
    where: "Boleto satana (Rubroboletus satanas).",
    how: "Una proteina che blocca la sintesi delle proteine nelle cellule dell'intestino e le irrita: l'intestino reagisce espellendo tutto.",
    cooking: "La cottura la riduce ma non abbastanza: il satana dà disturbi anche cotto.",
    onset: "Da 1 a 4 ore: vomito violento e ripetuto, diarrea, crampi.",
    care: "Reidratazione; attenzione a bambini e anziani.",
  },
  irritanti: {
    id: "irritanti",
    name: "Irritanti dello stomaco e dell'intestino",
    where:
      "Entoloma livido, prataiolo giallo (fenolo), falso chiodino (fasciculoli), russule e lattari tossici (sesquiterpeni), scleroderma, fungo delle nebbie, falsa mazza di tamburo e molti altri.",
    how:
      "Sostanze diverse, spesso non ancora tutte note, che irritano la mucosa dello stomaco e dell'intestino. Il corpo reagisce con vomito e diarrea per liberarsene.",
    cooking: "Alcune si attenuano cuocendo (come in alcune russule e in alcuni lattari), molte no.",
    onset: "Da 30 minuti a 4 ore.",
    care: "Bere molto, sali minerali; si guarisce in 1–2 giorni. Più a lungo con l'entoloma livido, che a volte tocca anche il fegato.",
  },
  emolisine: {
    id: "emolisine",
    name: "Emolisine termolabili",
    where: "Funghi tossici solo crudi: chiodino, spugnole, tignosa vinata, boleto dal piede rosso, pé bleu, fungo solfo.",
    how: "Proteine che, crude, rompono i globuli rossi e irritano l'intestino. Il calore le distrugge.",
    cooking: "Si distruggono con una cottura lunga e completa (almeno 15–20 minuti); il chiodino va prima prebollito per almeno 15–20 minuti e l'acqua buttata.",
    onset: "Da 30 minuti a qualche ora: vomito, diarrea, crampi.",
    care: "Reidratazione. Anche ben cotti, mangiati in quantità o per più giorni di fila possono dare disturbi.",
  },
};

/** Sostanza principale per sindrome. */
const BY_SYNDROME: Partial<Record<SyndromeId, ToxinId>> = {
  falloidea: "amatossine",
  orellanica: "orellanina",
  giromitrica: "giromitrina",
  muscarinica: "muscarina",
  panterinica: "ibotenico",
  psilocibinica: "psilocibina",
  coprinica: "coprina",
  paxillica: "paxillo",
  rabdomiolitica: "equestre",
  encefalopatica: "pleurocybella",
};

/** Sostanze specifiche di singoli funghi gastrointestinali (per slug). */
const BY_SLUG: Record<string, ToxinId[]> = {
  "omphalotus-olearius": ["illudine"],
  "rubroboletus-satanas": ["bolesatina"],
  // l'ovolo malefico ha anche un po' di muscarina, che di solito non conta
  "amanita-muscaria": ["ibotenico"],
};

/** Le sostanze di un fungo, dalla più importante. */
export function toxinsOf(slug: string, edibility: Edibility, syndrome?: SyndromeId): Toxin[] {
  if (edibility === "tossico da crudo") return [TOXINS.emolisine];
  const ids = BY_SLUG[slug] ?? (syndrome && BY_SYNDROME[syndrome] ? [BY_SYNDROME[syndrome]!] : syndrome === "gastrointestinale" ? ["irritanti" as ToxinId] : []);
  return ids.map((id) => TOXINS[id]);
}

/** Ordine nella pagina dei tossici: dalle più pericolose. */
export const TOXIN_ORDER: ToxinId[] = [
  "amatossine",
  "orellanina",
  "giromitrina",
  "paxillo",
  "equestre",
  "pleurocybella",
  "muscarina",
  "ibotenico",
  "psilocibina",
  "coprina",
  "illudine",
  "bolesatina",
  "irritanti",
  "emolisine",
];
