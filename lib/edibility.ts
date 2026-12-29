/**
 * Commestibilità dal punto di vista di chi raccoglie. "tossico" e "tossico da crudo" di norma non uccidono;
 * "allucinogeno" è per le specie che alterano la mente senza intossicare (psilocibina, psilocina).
 */
export type Edibility = "commestibile" | "non commestibile" | "tossico da crudo" | "tossico" | "allucinogeno" | "mortale";


/** Sindromi da funghi secondo la classificazione usata dai centri antiveleni italiani. */
export const SYNDROMES = {
  falloidea: {
    name: "Sindrome falloidea",
    symptoms:
      "Amatossine: vomito e diarrea 6–24 ore dopo il pasto, una falsa guarigione e intanto il fegato si distrugge. Bastano pochi grammi per uccidere.",
  },
  giromitrica: {
    name: "Sindrome giromitrica",
    symptoms:
      "Giromitrina, che nel corpo diventa monometilidrazina: vomito dopo 6–12 ore, a volte anche due giorni, poi danni a fegato, sangue e sistema nervoso. Resta tossica anche cotta, e intossicano persino i vapori di cottura.",
  },
  encefalopatica: {
    name: "Encefalopatia acuta",
    symptoms:
      "Nel 2004 in Giappone ha causato convulsioni e coma, giorni dopo il pasto: almeno 17 morti, quasi tutti con malattie renali. Le tossine non sono ancora del tutto chiarite.",
  },
  muscarinica: {
    name: "Sindrome muscarinica",
    symptoms:
      "Muscarina: sudore abbondante, salivazione, lacrimazione, pupille strette e calo della pressione da 15 minuti a 2 ore dopo il pasto. Esiste un antidoto, l'atropina: serve il pronto soccorso.",
  },
  panterinica: {
    name: "Sindrome panterinica",
    symptoms:
      "Acido ibotenico e muscimolo: confusione, agitazione, allucinazioni e poi un sonno profondo, da 30 minuti a 3 ore dopo il pasto. Quasi sempre si guarisce, ma serve il pronto soccorso.",
  },
  psilocibinica: {
    name: "Sindrome psilocibinica",
    symptoms:
      "Psilocibina: allucinazioni, ansia e attacchi di panico, battito accelerato, da 20 minuti a 6 ore. Il pericolo vero sono gli incidenti e le crisi psichiatriche.",
  },
  orellanica: {
    name: "Sindrome orellanica",
    symptoms:
      "Orellanina: i primi sintomi (sete, nausea, dolori ai reni) arrivano da 2 a 20 giorni dopo il pasto, quando i reni sono già danneggiati. Spesso serve la dialisi per sempre o un trapianto.",
  },
  paxillica: {
    name: "Sindrome paxillica",
    symptoms:
      "Una reazione del sistema immunitario: chi ha già mangiato il paxillo, anche ben cotto e senza disturbi, può sensibilizzarsi, e a un pasto successivo gli anticorpi distruggono i globuli rossi (anemia emolitica). Vomito, diarrea e crampi entro poche ore, poi urine scure, ittero e reni bloccati: può uccidere e serve subito l'ospedale.",
  },
  rabdomiolitica: {
    name: "Sindrome rabdomiolitica",
    symptoms:
      "I muscoli si danneggiano: da 1 a 3 giorni dopo il pasto stanchezza, dolori e rigidità, febbre, nausea e urine scure. Nei casi gravi si bloccano i reni e soffre il cuore: può uccidere. Descritta dopo più pasti abbondanti e ravvicinati.",
  },
  coprinica: {
    name: "Sindrome coprinica",
    symptoms:
      "Solo con l'alcol: chi ha mangiato il fungo e beve, fino a 2–3 giorni dopo, in pochi minuti diventa rosso in viso e sul collo, sente caldo, mal di testa pulsante, cuore accelerato e nausea. Passa in qualche ora; senza alcol il fungo di solito non dà disturbi.",
  },
  gastrointestinale: {
    name: "Sindrome gastrointestinale",
    symptoms: "Vomito, diarrea e crampi da 30 minuti a 4 ore dopo il pasto. Si guarisce in 1–2 giorni, ma disidrata bambini e anziani.",
  },
} as const;

export type SyndromeId = keyof typeof SYNDROMES;

/** Sindromi da sostanze psicoattive: psilocibina e psilocina (psilocibinica), muscimolo (panterinica). */
const PSYCHOACTIVE: SyndromeId[] = ["psilocibinica", "panterinica"];

/**
 * Contrassegno nell'interfaccia: teschio se può uccidere, cappello da mago Merlino solo per
 * psilocibina, psilocina e muscimolo, triangolo di pericolo per gli altri tossici.
 */
export type ToxMark = "deadly" | "psychoactive" | "toxic";

export function toxMark(edibility: Edibility, syndrome?: SyndromeId): ToxMark | null {
  if (edibility === "mortale") return "deadly";
  if (syndrome && PSYCHOACTIVE.includes(syndrome)) return "psychoactive";
  if (edibility === "tossico" || edibility === "tossico da crudo") return "toxic";
  return null;
}

/** Tutti i contrassegni: un fungo tossico e allucinogeno (ovolo malefico) ha triangolo e cappello da mago. */
export function toxMarks(edibility: Edibility, syndrome?: SyndromeId): ToxMark[] {
  if (edibility === "mortale") return ["deadly"];
  const marks: ToxMark[] = [];
  if (edibility === "tossico" || edibility === "tossico da crudo") marks.push("toxic");
  if (syndrome && PSYCHOACTIVE.includes(syndrome)) marks.push("psychoactive");
  return marks;
}

/**
 * Si può raccogliere? Il DPR 309/1990 (tabella I, testo del D.L. 36/2014) elenca la psilocibina, la psilocina e i funghi dei generi
 * Stropharia, Conocybe e Psilocybe; muscimolo e acido ibotenico non ci sono, nemmeno nei decreti usciti fino a febbraio 2026.
 * Il titolo di raccolta della L.R. 24/2007 riguarda solo la raccolta dei funghi e non autorizza a detenere stupefacenti.
 */
export function pickingLaw(scientific: string, syndrome?: SyndromeId): { banned: boolean; title: string; text: string } | null {
  if (syndrome === "psilocibinica")
    return {
      banned: true,
      title: "Raccolta vietata, anche con il patentino",
      text: `${
        scientific.startsWith("Psilocybe")
          ? "I funghi del genere Psilocybe sono nella tabella I degli stupefacenti (DPR 309/1990)"
          : "Contiene psilocibina, che è nella tabella I degli stupefacenti (DPR 309/1990)"
      }: cogliere il fungo vuol dire detenerlo, ed è vietato. Il titolo di raccolta della Regione non dà questo permesso.`,
    };
  if (syndrome === "panterinica")
    return {
      banned: false,
      title: "Da lasciare nel bosco",
      text: "Non è tra gli stupefacenti, quindi quella legge non ne vieta la raccolta, ma è tossico e non va mangiato. Danneggiarlo è vietato (L.R. 24/2007, art. 2).",
    };
  return null;
}
