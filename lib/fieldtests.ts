/**
 * Le prove sul campo per distinguere un fungo dai suoi sosia: come si fanno, quanto contano, cosa non funziona.
 * Le prove di ogni coppia stanno in lookalikes.ts (`tests`), qui solo il metodo.
 */

export type TestId =
  | "base"
  | "sotto"
  | "sporata"
  | "taglio"
  | "latte"
  | "odore"
  | "sapore"
  | "tocco"
  | "sezione"
  | "anello"
  | "gambo"
  | "cappello"
  | "taglia"
  | "crescita"
  | "stagione"
  | "reagente"
  | "microscopio";

/** decisiva: da sola separa i due funghi; conferma: va d'accordo con la decisiva; indizio: aiuta ma inganna spesso. */
export type TestWeight = "decisiva" | "conferma" | "indizio";

export const WEIGHT_LABEL: Record<TestWeight, string> = { decisiva: "decisiva", conferma: "conferma", indizio: "indizio" };

/** Una prova di una coppia: cosa fare e cosa si vede nei due funghi. */
export interface PairTest {
  test: TestId;
  /** cosa fare, in una frase */
  do: string;
  edible: string;
  lookalike: string;
  weight: TestWeight;
}

export interface Source {
  label: string;
  url: string;
}

export interface TestGuide {
  id: TestId;
  name: string;
  /** a cosa serve, in una riga */
  short: string;
  steps: string[];
  /** quanto ci vuole */
  time?: string;
  /** l'errore più comune o il limite della prova */
  caution?: string;
  src?: Source[];
}

const MINISTERO: Source = {
  label: "Ministero della Salute e CAV Niguarda",
  url: "https://files.supersite.aruba.it/media/31032_6a3a5c4102653f07ccccaee3c18492d0de53ad03.pdf",
};
const TOX_SUISSE: Source = { label: "Tox Info Suisse 2026", url: "https://www.toxinfo.ch/toxic_tales_mushroom" };
const REGIONE_2025: Source = { label: "Regione Piemonte 2025", url: "https://www.regione.piemonte.it/web/node/21248" };
const ASL_TO4: Source = {
  label: "ASL TO4 2023",
  url: "https://caselle-torinese-api.municipiumapp.it/s3/1528/allegati/informazioni-ispettorato-micologico-2023.pdf",
};
const ISPETTORATI: Source = { label: "Regione Piemonte, indirizzi per gli ispettorati (2018)", url: "https://www.regione.piemonte.it/web/media/303/download" };
const PERICOLI: Source = {
  label: "Regione Piemonte, Funghi: quali pericoli",
  url: "https://www.regione.piemonte.it/web/sites/default/files/media/documenti/2018-10/funghi_quali_pericoli.pdf",
};

/** Nell'ordine in cui conviene farle: prima quelle che escludono i funghi mortali. */
export const TEST_GUIDES: TestGuide[] = [
  {
    id: "base",
    name: "Estrai il fungo intero",
    short: "La volva e il bulbo delle amanite stanno sotto terra: chi taglia il gambo li lascia nel bosco e non può più escludere i funghi mortali.",
    steps: [
      "Scava intorno al gambo con le dita o la punta del coltello e solleva il fungo con tutta la base, senza strapparlo.",
      "Guarda la base: un sacco bianco membranoso (la volva), un bulbo con un orlo netto o anelli di verruche, un bulbo semplice o un gambo che finisce dritto.",
      "Fallo con ogni fungo a lamelle che non conosci benissimo, anche se poi lo lasci lì.",
    ],
    caution:
      "La volva è fragile e resta spesso nel terreno: se il gambo esce spezzato, scava ancora. Nel 2006, nel Torinese, una donna è morta per degli «ovetti bianchi» raccolti accanto a una mazza di tamburo: erano tignose verdognole. La legge regionale chiede funghi interi, con tutte le parti che servono a riconoscerli.",
    src: [
      { label: "ISS, BEN 2006", url: "https://www.epicentro.iss.it/ben/2006/dicembre/2" },
      { label: "L.R. Piemonte 24/2007", url: "http://arianna.cr.piemonte.it/iterlegcoordweb/dettaglioLegge.do?urnLegge=urn:nir:regione.piemonte:legge:2007-12-17;24@2024-04-05" },
    ],
  },
  {
    id: "sotto",
    name: "Guarda sotto il cappello",
    short: "Il primo bivio: pori, lamelle, pieghe o aculei dividono i funghi in famiglie, e il colore restringe ancora.",
    steps: [
      "Gira il fungo: una spugna di tubetti (pori), lamelle sottili come pagine, pieghe basse e spesse che scendono sul gambo, aculei.",
      "Guarda il colore nei funghi giovani e negli adulti: molti cambiano crescendo (le lamelle del prataiolo passano dal rosa al bruno, quelle delle amanite restano bianche).",
      "Guarda come le lamelle arrivano al gambo: libere, attaccate o che scendono lungo il gambo (decorrenti).",
      "Passa un dito: le pieghe delle giallarelle fanno corpo con la carne, le lamelle vere si staccano.",
    ],
  },
  {
    id: "sporata",
    name: "Fai la sporata",
    short: "Il colore delle spore è il carattere più sicuro tra funghi che si somigliano molto: separa il chiodino dalla Galerina, il prugnolo dall'entoloma.",
    steps: [
      "Taglia il gambo e posa il cappello, lamelle o pori in giù, su un foglio metà bianco e metà nero, o su un vetro.",
      "Coprilo con una ciotola o un bicchiere, perché l'aria non disperda le spore.",
      "Dopo qualche ora solleva il cappello e guarda il colore della polvere: bianca, crema, rosa, ocra, ruggine, bruno cioccolato, nera.",
    ],
    time: "Da 2 a 12 ore; una notte basta quasi sempre.",
    caution:
      "Serve un fungo maturo e fresco: uno troppo giovane o secco non lascia nulla. La sporata bianca sul foglio bianco quasi non si vede, per questo serve la metà nera. Falla su un esemplare in più: all'ispettorato vanno portati funghi interi.",
    src: [
      { label: "Australian National Botanic Gardens", url: "https://anbg.gov.au/fungi/spore-prints.html" },
      { label: "Gruppo micologico AVIS Bologna", url: "https://bologna.avisemiliaromagna.it/wp-content/uploads/2018/12/Occhio-al-Fungo-Ottobre-2006.pdf" },
    ],
  },
  {
    id: "taglio",
    name: "Taglia e aspetta",
    short: "Molti funghi cambiano colore dove li tagli o li premi: blu, giallo vivo, rosso vino. Conta anche quanto in fretta.",
    steps: [
      "Taglia il fungo per il lungo, dal cappello alla base, con un coltello pulito.",
      "Guarda la carne per uno o due minuti: alcuni virano all'istante, altri lentamente.",
      "Premi i pori o le lamelle con un dito e graffia la base del gambo: alcuni colori compaiono solo lì.",
    ],
    time: "Un paio di minuti.",
    caution: "Il colore serve a distinguere le specie, non dice se un fungo è velenoso: molti boleti che diventano blu si mangiano, e la tignosa verdognola resta bianca.",
    src: [REGIONE_2025],
  },
  {
    id: "anello",
    name: "Guarda l'anello",
    short: "Anello sì o no, e com'è fatto: membranoso, doppio e scorrevole, cotonoso, ridotto a una zona di fibre.",
    steps: [
      "Cerca sul gambo un anello, anche rotto o ridotto a un lembo.",
      "Provalo con un dito: quello della mazza di tamburo scorre su e giù, quello delle amanite è attaccato.",
      "Guarda la faccia di sopra: striata nella tignosa vinata, liscia nella tignosa bruna.",
    ],
    caution: "L'anello si può staccare, rompere o restare sull'orlo del cappello: un fungo senza anello non è per questo senza pericolo.",
  },
  {
    id: "gambo",
    name: "Guarda il gambo",
    short: "Reticolo, squamette, puntini, colore della base: nei boleti il gambo dice quasi tutto.",
    steps: [
      "Guarda il gambo da vicino, meglio con una lente: reticolo a maglie (porcini), squamette ruvide (porcinelli), puntini rossi (boleto dal piede rosso), fasce a pelle di serpente (mazza di tamburo).",
      "Guarda il colore in alto, al centro e alla base.",
      "Spezzalo: cavo, pieno, fibroso, o che si rompe netto come un gessetto (russule).",
    ],
  },
  {
    id: "cappello",
    name: "Guarda il cappello",
    short: "Verruche, placche, squame, fibrille, una pellicola che si stacca: segni utili ma che la pioggia e l'età cambiano.",
    steps: [
      "Guarda la superficie con la luce di lato: verruche bianche, placche screpolate, squame rialzate, fibrille radiali.",
      "Tocca: asciutto, vellutato, viscido.",
      "Prova a staccare la pellicola dall'orlo verso il centro.",
    ],
    caution: "La pioggia lava via le verruche delle amanite e scolora i cappelli: il colore da solo non basta mai.",
  },
  {
    id: "taglia",
    name: "Misura il fungo",
    short: "La taglia separa funghi simili per forma: la mazza di tamburo dalle piccole lepiote mortali, il pioppino dalla Galerina.",
    steps: [
      "Misura il cappello aperto e lo spessore del gambo, su esemplari adulti.",
      "Confronta con le misure delle schede: un fungo più piccolo del solito non è un fungo giovane da raccogliere.",
    ],
    caution: "I funghi giovani sono piccoli per tutti: raccogli solo esemplari adulti e riconoscibili.",
  },
  {
    id: "latte",
    name: "Guarda il latte",
    short: "I lattari versano un latte quando li rompi: il colore e il sapore separano il sanguinello dai lattari acri.",
    steps: [
      "Spezza l'orlo del cappello o una lamella.",
      "Guarda il colore del latte appena esce e dopo qualche minuto, anche su un fazzoletto bianco.",
    ],
    caution: "Con il secco o nei funghi vecchi il latte può mancare o essere scarso.",
  },
  {
    id: "odore",
    name: "Annusa",
    short: "Alcuni odori sono quasi una firma: farina, ravanello, anice, inchiostro, mandorla amara.",
    steps: [
      "Stropiccia un pezzo di lamella o taglia la carne e annusa subito, poi di nuovo dopo qualche minuto.",
      "Odori utili: farina fresca (prugnolo, ma anche entoloma livido), ravanello (micena pura), anice (prataiolo dei boschi), inchiostro o fenolo (prataiolo giallo), mandorla amara (gambesecche), albicocca (giallarella).",
    ],
    caution:
      "Non tutti sentono gli stessi odori. E un buon odore non vuol dire commestibile: l'entoloma livido sa di farina come il prugnolo, e la tignosa verdognola ha un odore debole, sgradevole solo da vecchia.",
    src: [{ label: "Gruppo micologico AVIS Bologna", url: "https://bologna.avisemiliaromagna.it/wp-content/uploads/2018/12/Occhio-al-Fungo-Ottobre-2006.pdf" }],
  },
  {
    id: "sapore",
    name: "Assaggia e sputa",
    short: "Il sapore della carne cruda separa i boleti amari e le russule e i lattari acri. Solo in questi casi, e mai ingoiando.",
    steps: [
      "Solo per boleti, russule e lattari, e solo dopo aver escluso amanite e lepiote: lamelle bianche con anello, volva o bulbo con l'orlo.",
      "Tocca con la punta della lingua un pezzetto di carne cruda, aspetta qualche secondo e sputa tutto. Sciacqua la bocca.",
      "Amarissimo: porcino amaro o boleto calopode. Piccante o bruciante: russula o lattario acre.",
    ],
    caution:
      "Il sapore non dice se un fungo è velenoso: le amanite mortali hanno un sapore gradevole. Non ingoiare mai e non assaggiare funghetti a lamelle che non conosci. Chi non è pratico eviti l'assaggio: il controllo all'ispettorato è gratis.",
    src: [TOX_SUISSE, { label: "Woo, Introduction to Russula", url: "https://www.psms.org/sporeprints/SP219.pdf" }],
  },
  {
    id: "tocco",
    name: "Tocca, piega, torci",
    short: "La consistenza separa funghi dall'aspetto simile: gambi che si avvitano senza rompersi, carne che si spezza come gesso, lamelle elastiche.",
    steps: [
      "Torci il gambo: quello del gambesecche si avvita più volte senza spezzarsi.",
      "Spezza il gambo di una russula: si rompe netto come un gessetto, senza fibre.",
      "Passa un dito sulle lamelle: quelle della colombina sono elastiche e unte, quelle delle altre russule si sbriciolano.",
    ],
  },
  {
    id: "sezione",
    name: "Taglia per il lungo",
    short: "Per spugnole e funghi a cervello: l'interno dice subito se è vuoto, a camere o pieno di bambagia.",
    steps: [
      "Taglia il fungo dall'alto in basso, in due metà.",
      "Spugnola: un'unica cavità vuota dal cappello al gambo. Falsa spugnola: camere irregolari. Verpa: cappello attaccato solo in cima e gambo pieno di bambagia.",
    ],
  },
  {
    id: "crescita",
    name: "Guarda dove e come cresce",
    short: "Terreno, prato o legno; isolato o a cespi fitti; sotto quale albero.",
    steps: [
      "Scava alla base: molti funghi del legno nascono da radici sepolte e sembrano spuntare dal terreno.",
      "Guarda se crescono a cespi, con i gambi uniti, o isolati.",
      "Guarda gli alberi intorno: larice, betulla, pino, faggio, castagno, quercia.",
    ],
    caution: "Il fungo dell'olivo nasce da radici sepolte di querce e castagni e sembra una giallarella cresciuta dal terreno.",
  },
  {
    id: "stagione",
    name: "Stagione e bosco",
    short: "Un indizio, mai una prova: ogni anno qualcuno trova funghi fuori stagione o fuori dal bosco solito.",
    steps: ["Confronta il mese e il bosco con quelli tipici della specie, nelle schede di Fungoscopio."],
  },
  {
    id: "reagente",
    name: "I reattivi del micologo",
    short: "Gocce di solfato di ferro, potassa o ammoniaca cambiano colore su alcune specie: strumenti per chi studia i funghi, non prove per mangiarli.",
    steps: [
      "Il micologo mette una goccia di reattivo sulla carne o sul cappello e guarda il colore: per esempio la potassa colora di giallo il cappello del prataiolo giallo.",
      "Servono reattivi preparati bene e l'esperienza per leggerli: si usano insieme agli altri caratteri, mai da soli.",
    ],
    caution:
      "Nessun reattivo dice se un fungo si mangia, e molti sono corrosivi. Il test del giornale (di Meixner) per le amatossine sbaglia in tutte e due le direzioni: si colora anche con funghi senza amatossine e resta muto con poca tossina. Non va mai usato per decidere.",
    src: [
      { label: "Beuhler et al. 2004", url: "https://doi.org/10.1016/j.annemergmed.2004.03.017" },
      { label: "Chemical tests in mushroom identification", url: "https://en.wikipedia.org/wiki/Chemical_tests_in_mushroom_identification" },
    ],
  },
  {
    id: "microscopio",
    name: "Il microscopio",
    short: "Alcuni funghi si distinguono solo dalla forma delle spore e delle cellule: è il lavoro dell'ispettorato micologico, gratis.",
    steps: [
      "Telefona prima: molti ispettorati ricevono su appuntamento. Gli indirizzi sono nell'elenco della Regione.",
      "Porta tutto il raccolto, non un campione: funghi freschi, interi, non lavati né raschiati, puliti solo da terra e foglie, in un cestino rigido e aerato.",
      "Il micologo guarda caratteri, spore e cellule al microscopio, ti restituisce solo i funghi commestibili con le indicazioni per cucinarli e tiene quelli pericolosi.",
    ],
    caution: "Il giudizio vale solo per i funghi che il micologo ha visto. Anche i funghi buoni raccolti in posti inquinati, lungo strade trafficate o in frutteti trattati, vengono distrutti.",
    src: [ISPETTORATI, { label: "Elenco degli ispettorati", url: "https://www.regione.piemonte.it/web/media/310/download" }],
  },
];

/** Prove popolari che non distinguono i funghi velenosi. */
export const MYTHS: { myth: string; truth: string; src?: Source }[] = [
  { myth: "Il cucchiaino o la moneta d'argento anneriscono", truth: "Con la tignosa verdognola l'argento non annerisce.", src: MINISTERO },
  { myth: "L'aglio o il prezzemolo anneriscono in cottura", truth: "Servono solo a dare sapore: non reagiscono alle tossine.", src: MINISTERO },
  {
    myth: "Se l'hanno mangiato lumache, insetti o animali, è buono",
    truth: "Le lumache mangiano la tignosa verdognola senza danni; a noi distrugge il fegato.",
    src: MINISTERO,
  },
  {
    myth: "I funghi che crescono sul legno sono tutti buoni",
    truth: "Sul legno crescono la Galerina, mortale, il fungo dell'olivo e il falso chiodino.",
    src: MINISTERO,
  },
  {
    myth: "Cuocerli, bollirli o seccarli li rende innocui",
    truth: "Le tossine più pericolose resistono a cottura ed essiccazione. La cottura serve solo per alcuni funghi buoni, come la prebollitura dei chiodini.",
    src: MINISTERO,
  },
  { myth: "Aceto, sale o ammollo tolgono il veleno", truth: "L'aceto dei sottaceti serve contro il botulino, non contro le tossine dei funghi.", src: TOX_SUISSE },
  {
    myth: "Buon odore e buon sapore vogliono dire fungo buono",
    truth: "Le amanite mortali hanno un odore debole e, a detta di chi è sopravvissuto, un sapore gradevole.",
    src: TOX_SUISSE,
  },
  {
    myth: "Quelli velenosi cambiano colore al taglio",
    truth: "Diventano blu sia boleti buoni sia boleti tossici, e la tignosa verdognola resta bianca.",
    src: REGIONE_2025,
  },
  { myth: "Nei prati e nei pascoli non ci sono funghi velenosi", truth: "Nei prati crescono clitocibi con muscarina e piccole lepiote mortali.", src: ASL_TO4 },
  { myth: "Con i pori sono buoni, con le lamelle velenosi", truth: "Ci sono boleti tossici, come il boleto satana, e funghi a lamelle ottimi.", src: REGIONE_2025 },
  { myth: "Con l'anello sono buoni", truth: "Anche la tignosa verdognola ha l'anello.", src: MINISTERO },
  { myth: "Se il cappello si sbuccia, il fungo è buono", truth: "Togliere la pelle non toglie il veleno.", src: MINISTERO },
  { myth: "Quelli bianchi sono buoni, i velenosi hanno colori vivaci", truth: "Le amanite mortali bianche sembrano prataioli, e la verdognola può essere quasi bianca.", src: MINISTERO },
  {
    myth: "Ne ho mangiato un pezzetto e sto bene, quindi il resto è sicuro",
    truth: "Le tossine mortali danno i primi sintomi dopo 6–24 ore, quelle che colpiscono i reni anche dopo 2–20 giorni.",
    src: TOX_SUISSE,
  },
  {
    myth: "Li ho trovati dove ne raccolgo sempre di buoni",
    truth: "I sosia crescono negli stessi posti e negli stessi giorni: nel Torinese delle tignose verdognole sono state raccolte accanto a una mazza di tamburo.",
    src: { label: "ISS, BEN 2006", url: "https://www.epicentro.iss.it/ben/2006/dicembre/2" },
  },
  {
    myth: "Basta mostrare un fungo «campione» al micologo",
    truth: "Va portato tutto il raccolto: il giudizio vale solo per i funghi che il micologo ha visto.",
    src: ISPETTORATI,
  },
  {
    myth: "Un'app o una foto mandata a un amico bastano",
    truth: "In uno studio del 2023 la migliore app ha riconosciuto bene solo il 49% dei funghi e ha sbagliato la tignosa verdognola.",
    src: { label: "Hodgson et al. 2023", url: "https://doi.org/10.1080/15563650.2022.2162917" },
  },
  { myth: "Vicino a ferri arrugginiti diventano velenosi", truth: "Il ferro non c'entra: un fungo buono diventa pericoloso se ha assorbito pesticidi o inquinanti.", src: MINISTERO },
  { myth: "Mi fido dell'esperto del paese", truth: "Solo il micologo professionista dà garanzie, e all'ispettorato della ASL è gratis.", src: MINISTERO },
];

/** Cosa fare se si sta male dopo un pasto di funghi. */
export const EMERGENCY: { steps: string[]; src?: Source[] } = {
  steps: [
    "Vomito, diarrea o mal di pancia dopo funghi non controllati: vai al pronto soccorso. Nei casi gravi chiama il 112.",
    "Se dopo il pasto sospetti di aver mangiato un fungo mortale, vai al pronto soccorso anche se stai bene: quando arrivano i disturbi il fegato è già colpito.",
    "Chiama un Centro Antiveleni, attivo giorno e notte: Milano Niguarda 02 6610 1029, Pavia 0382 24444, Bergamo 800 883 300. In Piemonte non ce n'è uno, ma rispondono a tutta Italia.",
    "Avvisa tutti quelli che hanno mangiato gli stessi funghi, anche se stanno bene.",
    "Porta in ospedale tutti gli avanzi: funghi cotti e crudi, scarti di pulizia. Il micologo riconosce la specie anche dalle spore.",
    "Annota l'ora del pasto e quella dei primi disturbi. Dopo più di 6 ore si sospettano le amatossine, che distruggono il fegato; dopo giorni l'orellanina, che colpisce i reni. In un piatto misto i disturbi rapidi di un fungo possono nascondere un fungo mortale.",
    "Non curarti da solo: il latte non è un antidoto, e non provocare il vomito se non te lo dice un medico.",
  ],
  src: [
    MINISTERO,
    { label: "ISS, Centri antiveleni", url: "https://www.iss.it/consigli-al-consumatore/-/asset_publisher/JHgxEFj4YPn0/content/id/5097617" },
    PERICOLI,
  ],
};
