import type { Edibility, SyndromeId } from "./edibility";
import { CARDS } from "./idcards-data";
import { LOOKALIKE_PAIRS } from "./lookalikes";
import { SPECIES } from "./species";
import { TOXIC } from "./toxic";

/**
 * Carta d'identità di un fungo: i caratteri che si controllano sul campo, in parole (`text`) e come valori
 * (`key`) per la chiave passo passo. Nei valori si mette tutto ciò che si può vedere davvero, anche nei funghi
 * giovani, vecchi o bagnati: escludere per errore un fungo mortale è peggio che tenerne uno di troppo.
 */

/** Cosa c'è sotto il cappello. */
export type Under = "pori" | "lamelle" | "pieghe" | "aculei" | "alveoli" | "liscio" | "uovo";
export type Grows = "bosco" | "prato" | "legno";
/** Colore di lamelle, pori, pieghe o aculei, dal giovane all'adulto; dell'esterno nei funghi che sotto non hanno niente. */
export type HymColor = "bianco" | "giallo" | "arancio" | "rosa" | "rosso" | "bruno" | "grigio" | "viola" | "verde";
/** Base del gambo estratta dal terreno: sacco della volva, bulbo con un orlo o cercini, bulbo semplice, niente. */
export type Base = "sacco" | "orlo" | "bulbo" | "niente";
export type Ring = "si" | "fibre" | "no";
export type Cut = "nessuno" | "blu" | "giallo" | "rosso" | "altro";
export type Latex = "arancio" | "bianco" | "no";
export type Smell = "farina" | "ravanello" | "anice" | "fenolo" | "mandorla" | "fruttato" | "sgradevole" | "nessuno";
/** Com'è dentro, tagliato per il lungo: per le uova chiuse e per i funghi senza un cappello a ombrello. */
export type Inside = "sagoma" | "bianca" | "scura" | "polvere" | "vuota" | "camere" | "bambagia";
export type Spores = "bianca" | "rosa" | "ocra" | "ruggine" | "cioccolato" | "nera" | "oliva" | "rosa-bruna";

export interface CardKey {
  under: Under[];
  grows: Grows[];
  color: HymColor[];
  base?: Base[];
  ring?: Ring[];
  cut?: Cut[];
  latex?: Latex[];
  smell?: Smell[];
  spores?: Spores[];
  inside?: Inside[];
  /** a cespi fitti, con i gambi uniti alla base */
  cluster?: boolean[];
}

export interface IdCard {
  /** nome e commestibilità, solo per i funghi che non sono specie della mappa, funghi tossici o sosia di una coppia */
  as?: { name: string; scientific: string; edibility: Edibility; syndrome?: SyndromeId };
  key: CardKey;
  text: {
    sotto: string;
    sporata: string;
    anello: string;
    base: string;
    taglio: string;
    latte?: string;
    odore: string;
    crescita: string;
    /** reazioni ai reattivi usate dai micologi */
    reagenti?: string;
  };
  /** i due o tre caratteri che, insieme, lo separano dai sosia */
  decisive: string[];
}

/** Colore delle sporate per il campione accanto al testo. */
export const SPORE_COLOR: Record<Spores, { label: string; color: string }> = {
  bianca: { label: "bianca o crema", color: "#f1ebdc" },
  rosa: { label: "rosa salmone", color: "#e3a08e" },
  ocra: { label: "ocra", color: "#c79a4c" },
  ruggine: { label: "bruno ruggine", color: "#a4561f" },
  cioccolato: { label: "bruno cioccolato", color: "#5b3a26" },
  nera: { label: "nera o bruno-violacea", color: "#2e2430" },
  oliva: { label: "bruno oliva", color: "#7a6b33" },
  "rosa-bruna": { label: "bruno rosata", color: "#a8767a" },
};

/** Le carte, in idcards-data.ts: specie della mappa e sosia delle coppie. */
export const ID_CARDS: Record<string, IdCard> = CARDS;

export interface CardMushroom {
  slug: string;
  name: string;
  scientific: string;
  edibility: Edibility;
  syndrome?: SyndromeId;
}

/** Nome e commestibilità di un fungo della carta: specie della mappa, funghi tossici, sosia delle coppie. */
export function cardMushroom(slug: string): CardMushroom | null {
  const sp = SPECIES.find((s) => s.id === slug);
  if (sp) return { slug, name: sp.name, scientific: sp.scientific, edibility: sp.edibility, syndrome: sp.syndrome };
  const t = TOXIC.find((x) => x.slug === slug);
  if (t) return { slug, name: t.name, scientific: t.scientific, edibility: t.edibility, syndrome: t.syndrome };
  for (const p of LOOKALIKE_PAIRS) for (const m of [p.edible, p.lookalike]) if (m.slug === slug) return m;
  const as = ID_CARDS[slug]?.as;
  return as ? { slug, ...as } : null;
}
