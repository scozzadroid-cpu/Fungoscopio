"use client";

import { useDialog } from "./useLayer";

const RUNTIME_SOURCES = [
  { label: "Open-Meteo: pioggia, temperature, evapotraspirazione (storico, previsione e, per il simulatore, rianalisi ERA5 di Copernicus)", url: "https://open-meteo.com/" },
  { label: "ItaliaMeteo-ARPAE ICON-2I (2 km), via Open-Meteo: modello meteo principale", url: "https://open-meteo.com/en/docs/italia-meteo-arpae-api" },
  { label: "NASA POWER (MERRA-2, GPM IMERG): meteo passato di riserva", url: "https://power.larc.nasa.gov/" },
  { label: "MET Norway Locationforecast (CC BY 4.0): previsione di riserva", url: "https://api.met.no/" },
  { label: "GBIF: osservazioni delle specie", url: "https://www.gbif.org/" },
  { label: "CARTO Dark Matter + OpenStreetMap: mappa di base", url: "https://carto.com/attributions" },
  { label: "Terrain Tiles (AWS Open Data; Mapzen, SRTM, EU-DEM): rilievo", url: "https://registry.opendata.aws/terrain-tiles/" },
  { label: "Sentinel-2 cloudless 2020 di EOX (contiene dati Copernicus Sentinel modificati, 2020): sfondo Satellite", url: "https://s2maps.eu" },
  { label: "OpenTopoMap (CC BY-SA): sfondo Topografica", url: "https://opentopomap.org" },
  { label: "Photon (komoot) + OpenStreetMap: ricerca dei luoghi", url: "https://photon.komoot.io/" },
  { label: "OpenStreetMap (Overpass) e OSRM: parcheggi e strade vicini al punto toccato", url: "https://www.openstreetmap.org/copyright" },
  { label: "OpenFreeMap: mappa di base di riserva", url: "https://openfreemap.org/" },
  { label: "Open-Meteo Geocoding (GeoNames): ricerca dei luoghi di riserva", url: "https://open-meteo.com/en/docs/geocoding-api" },
  { label: "Open-Meteo Elevation: quota del luogo cercato", url: "https://open-meteo.com/en/docs/elevation-api" },
  { label: "Wikimedia Commons: foto dei funghi e dei sosia (autore e licenza accanto a ogni foto)", url: "https://commons.wikimedia.org/" },
  {
    label: "Regione Piemonte, Guida ragionata alla commestibilità dei funghi (Sitta et al., 2021): commestibilità e tossicità",
    url: "https://www.regione.piemonte.it/web/media/24510/download",
  },
  {
    label: "Regione Piemonte: intossicazioni da funghi e attività degli ispettorati micologici (scelta delle specie tossiche)",
    url: "https://www.regione.piemonte.it/web/temi/sanita/veterinaria-salute-alimentare/intossicazioni-malattie-origine-alimentare",
  },
];

export default function AboutSheet({
  sources,
  onClose,
  onTour,
}: {
  sources: { label: string; url: string }[];
  onClose: () => void;
  onTour: () => void;
}) {
  const dialog = useDialog(onClose);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <article {...dialog} className="sheet glass" onClick={(e) => e.stopPropagation()} aria-label="Come funziona">
        <header className="sheet-head">
          <div>
            <h2>Come funziona</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Chiudi">
            ×
          </button>
        </header>

        <p className="lead">
          Il territorio è diviso in esagoni di circa 0,7 km² (griglia H3). Per ogni esagono di bosco o di prato-pascolo la mappa incrocia{" "}
          <b>tipo di bosco</b>, <b>pH del suolo</b>, <b>quota</b>, <b>pendenza ed esposizione</b> con le <b>perturbazioni</b> e le{" "}
          <b>temperature</b> delle ultime settimane e dei prossimi giorni.
        </p>
        <p className="lead">
          Le specie sono 71: 29 commestibili, 8 da mangiare solo ben cotte (tra cui chiodino, spugnola, mazza di tamburo e boleto dal piede rosso), 2 non
          commestibili e 32 da riconoscere per lasciarle nel bosco (8 mortali, 18 tossiche e 6 allucinogene), scelte tra quelle che in
          Piemonte causano più intossicazioni secondo i dati regionali o si confondono più spesso con le commestibili. Ogni scheda ha le
          foto, i sosia con la loro foto e i parametri del modello.
        </p>
        <button className="link-btn tour-again" onClick={onTour}>
          Rivedi il tour guidato dell&apos;interfaccia
        </button>

        <section>
          <h3>Il modello</h3>
          <div className="formula">
            indice = <span>habitat</span> × <span>stagione</span> × <span>meteo</span>
          </div>
          <p className="fineprint">
            Il prodotto è poi elevato a 0,8, per leggere meglio i valori intermedi sulla mappa. Le classi, da scarsa a ottima, valgono sul numero così ottenuto.
          </p>
          <dl className="dl">
            <dt>Habitat</dt>
            <dd>
              Quanto gli alberi della cella sono buoni partner micorrizici per la specie (es. faggio e abete per il porcino, castagno e querce
              per il porcino nero) o buon substrato (il legno di pioppi e salici per il pioppino, i pascoli per la semilanceata), moltiplicato
              per l&apos;idoneità del pH, della quota, della copertura di bosco o di prato e della pendenza.
            </dd>
            <dt>Meteo</dt>
            <dd>
              Somma due segnali di pioggia: la perturbazione &quot;di innesco&quot; (cumulata su 3 giorni) nella finestra di ritardo tipica
              della specie (8–30 giorni per il porcino, 4–32 per la giallarella), con un bonus se dopo il fronte la temperatura cala (shock
              termico); e la pioggia di fondo delle 3–6 settimane precedenti, in millimetri e in giorni piovosi. Poi verifica che il suolo sia
              rimasto umido (bilancio pioggia − evapotraspirazione, minore sui versanti a nord), che la temperatura media degli ultimi
              10–20 giorni, secondo la specie, sia nella fascia ideale (circa 10–16 °C sui 20 giorni per il porcino) e che non ci siano gelate o picchi di caldo.
            </dd>
            <dt>Correzioni locali</dt>
            <dd>
              Il meteo viene dal modello italiano ItaliaMeteo-ARPAE ICON-2I (2 km) per tutti i giorni passati e per i primi 3 di previsione, poi
              dal miglior modello disponibile su Open-Meteo. Si legge su una griglia di circa 10 km e viene interpolato su ogni esagono,
              correggendo la temperatura per la quota (−0,65 °C ogni 100 m) e per l&apos;esposizione (fino a circa 1,5 °C in più o in meno tra versanti ripidi a sud e a
              nord). Avvicinando la mappa il meteo della zona si affina da solo, con un punto ogni 6 km circa e poi
              ogni 3. Il simulatore dei giorni passati usa la rianalisi ERA5, più grezza (circa 35 km). Se Open-Meteo non risponde
              si usano NASA POWER e MET Norway, e il pannello lo segnala.
            </dd>
            <dt>Stagione</dt>
            <dd>Un calendario mensile per specie, interpolato giorno per giorno.</dd>
            <dt>Colori e simboli</dt>
            <dd>
              L&apos;indice si legge come un semaforo: rosso spento dove è scarso, giallo dove è medio, verde dove è alto e verde vivo
              dove è ottimo; più è alto, più la cella è piena. Gli anelli bianchi sono le zone note dei cercatori, con un cerchio pieno
              dove quel giorno le condizioni sono buone; gli anelli rossi le aree a raccolta limitata o vietata; i punti blu gli
              avvistamenti. La Legenda li spiega tutti.
            </dd>
            <dt>Carta dei boschi</dt>
            <dd>
              Il pulsante Boschi mostra il bosco reale della Carta forestale del Piemonte 2025 (21 tipi, ognuno con gli alberi che lo formano)
              e sopra, schiarite, le zone di fruttificazione del giorno, più chiare dove la previsione è più alta. I colori sono verificati
              anche per chi distingue male il rosso dal verde; un tipo di bosco si isola toccandolo nella legenda.
            </dd>
          </dl>
          <h3 className="sub">Studi di riferimento</h3>
          <ul className="sources">
            <li>Salerni et al. 2002, Isr. J. Plant Sci. 50: la produzione segue la pioggia dei 30 giorni precedenti.</li>
            <li>Karavani et al. 2018, Agric. For. Meteorol. 248: ritardo di circa un mese; i giorni piovosi contano più dei millimetri.</li>
            <li>
              Brejon Lamartinière &amp; Hoffman 2025, bioRxiv (preprint): ottimo di B. edulis intorno a 13 °C di media sui 20 giorni (quasi
              nulla sotto i 10 °C), pioggia cumulata sui 26 giorni, 2–4 mm al giorno.
            </li>
            <li>
              Salerni, Paoli &amp; Perini 2023, Ital. J. Mycol. 52: in abetine poco diradate i picchi di temperatura massima sopprimono la
              fruttificazione di B. edulis.
            </li>
            <li>Pinna et al. 2010, For. Ecol. Manage. 260: dove l&apos;escursione termica del suolo è più ampia i funghi spuntano prima (shock termico).</li>
            <li>Straatsma &amp; Egli 2001, Ned. Bosbouwtijdschr.: un luglio caldo riduce i cantarelli e chiude prima la stagione; più pioggia a giugno, più cantarelli.</li>
          </ul>
          <p className="fineprint">
            Per la giallarella la letteratura quantitativa è scarsa (25 anni di dati su un solo bosco svizzero): gli altri parametri meteo sono
            stime da manuali ed esperienza dei cercatori.
          </p>
          <p className="fineprint">
            Il modello è euristico: i parametri vengono dalla letteratura micologica e dall&apos;esperienza dei cercatori, non da una
            calibrazione statistica. Gli avvistamenti GBIF servono per una verifica: l&apos;AUC mostrata nel pannello misura quanto
            l&apos;indice di habitat distingue le celle con avvistamenti dalle altre (0,5 = come il caso). I funghi dipendono anche da fattori che i dati non
            vedono (età del bosco, micelio, raccolta).
          </p>
          <p className="fineprint">
            Verifica nel tempo: nella stagione 2025 l&apos;indice medio dei porcini in Val Sangone ha seguito il{" "}
            <a href="https://www.funghidigiaveno.it/fungometro/" target="_blank" rel="noreferrer">
              Fungometro di Funghi di Giaveno
            </a>{" "}
            (ritrovamenti reali, per quindicina) con una correlazione di 0,95 sulle 16 quindicine da aprile a novembre. È una sola valle e
            una sola stagione: un buon segnale, non una prova.
          </p>
          <p className="fineprint">
            Per uscire dalla Val Sangone abbiamo confrontato l&apos;indice anche con le osservazioni di funghi in Piemonte su iNaturalist nel
            2025 e nel 2026, contando ogni settimana le persone che hanno osservato funghi e non le foto. Il modello prendeva bene l&apos;inizio
            della stagione ma calava troppo presto quando smetteva di piovere, mentre i funghi continuavano a uscire. Ora dopo una
            perturbazione aspetta i funghi più a lungo e conta la pioggia di fondo su più settimane: la correlazione settimanale con le
            osservazioni è salita da 0,58 a 0,73 nel 2025 e da 0,46 a 0,70 nel 2026, l&apos;anno tenuto da parte per il controllo, e quella
            con il Fungometro da 0,89 a 0,95. iNaturalist dice quando la gente trova funghi, non quanti: è un controllo dei tempi, non
            dell&apos;abbondanza.
          </p>
          <p className="fineprint">
            Abbiamo provato anche la pioggia misurata dai pluviometri di Arpa Piemonte: nei punti di misura è molto più precisa di quella del
            modello, ma in Val Sangone ha peggiorato il confronto con il Fungometro (0,80–0,85 invece di 0,89 della versione di allora), probabilmente perché i
            pluviometri stanno in fondovalle e i funghi sui versanti, dove piove di più. Per ora la mappa usa la pioggia del modello.
          </p>
          <h3 className="sub">Altri studi utili (non usati per tarare il modello)</h3>
          <ul className="sources">
            <li>
              <a href="https://doi.org/10.1038/s41598-023-50638-8" target="_blank" rel="noreferrer">
                Somfalvi-Tóth, Jócsák &amp; Pál-Fám 2024, Sci. Rep. 14: 278
              </a>
              : una rete neurale prevede dal meteo se escono russule e amanite (Ungheria occidentale, 2015–2020), con un&apos;accuratezza del
              60–80%. Conferma che il meteo basta a prevedere buona parte delle uscite.
            </li>
            <li>
              <a href="https://doi.org/10.1890/110064" target="_blank" rel="noreferrer">
                Büntgen, Kauserud &amp; Egli 2012, Front. Ecol. Environ. 10
              </a>
              : 32 anni di conteggi settimanali nella riserva svizzera di La Chanéaz; pioggia e temperatura guidano la fruttificazione, che dal
              1991 è più abbondante e più tardiva. Mostra quanto il clima pesi sul lungo periodo.
            </li>
            <li>
              <a href="https://doi.org/10.1111/gcb.12263" target="_blank" rel="noreferrer">
                Büntgen et al. 2013, Glob. Change Biol. 19
              </a>
              : negli inventari svizzeri 1975–2006 la fruttificazione d&apos;autunno arriva in media 12 giorni più tardi dopo il 1991. I
              calendari di stagione vanno tenuti aggiornati.
            </li>
            <li>
              <a href="https://doi.org/10.1073/pnas.1200789109" target="_blank" rel="noreferrer">
                Kauserud et al. 2012, PNAS 109
              </a>
              : in Austria, Norvegia, Svizzera e Regno Unito la stagione dei funghi d&apos;autunno si è allungata dal 1970 al 2007; le specie
              micorriziche (come il porcino) hanno una stagione più compressa delle saprofite, forse perché dipendono anche dagli alberi.
            </li>
            <li>
              <a href="https://doi.org/10.1016/j.agrformet.2016.07.013" target="_blank" rel="noreferrer">
                Primicia et al. 2016, Agric. For. Meteorol. 228–229: 339–348
              </a>
              : nelle pinete della Spagna nord-orientale la produzione di funghi cresce dopo una fine estate e un autunno umidi, soprattutto
              nelle zone più secche. Lo stesso segnale che il modello cerca nella pioggia di fondo.
            </li>
            <li>
              <a href="https://doi.org/10.1016/j.agrformet.2022.108918" target="_blank" rel="noreferrer">
                Morera et al. 2022, Agric. For. Meteorol. 319: 108918
              </a>
              : machine learning su 131 appezzamenti controllati ogni settimana dal 1997 al 2019 (Catalogna), con proiezioni al 2100: nelle
              pinete montane e subalpine le micorriziche dovrebbero calare con il caldo, le saprofite in parte aumentare.
            </li>
            <li>
              <a href="https://doi.org/10.1016/j.agrformet.2020.108015" target="_blank" rel="noreferrer">
                Olano et al. 2020, Agric. For. Meteorol. 288–289: 108015
              </a>
              : in Spagna centrale l&apos;umidità del suolo vista dal satellite prevede la raccolta di B. edulis e L. deliciosus quanto la
              pioggia (r 0,63–0,72). Un dato da provare al posto del nostro bilancio idrico stimato.
            </li>
            <li>
              <a href="https://doi.org/10.1016/j.funeco.2017.01.004" target="_blank" rel="noreferrer">
                Alday et al. 2017, Fungal Ecol. 26: 144–146
              </a>
              : &quot;Record breaking mushroom yields in Spain&quot;: nel 2006 e nel 2014 raccolti di oltre il 270% e il 210% sopra la media,
              dopo piogge di fine estate e inizio autunno. Spiega le annate eccezionali.
            </li>
            <li>
              <a href="https://doi.org/10.3390/f16111712" target="_blank" rel="noreferrer">
                Salerni et al. 2025, Forests 16: 1712
              </a>
              : in due pinete di pino nero toscane (Pratomagno e Monte Amiata) i funghi visibili e le micorrize nelle radici raccontano comunità
              diverse. I funghi che spuntano sono solo una parte di quelli presenti nel suolo.
            </li>
            <li>
              <a href="https://www.storianaturale.org/anp/pdf2/ANP_38_2017/08_ANP_38_Ferrero.pdf" target="_blank" rel="noreferrer">
                Ferrero &amp; Rota 2017, Riv. Piem. St. Nat. 38: 25–60
              </a>
              : uscite settimanali da giugno 2014 a dicembre 2016 nel Bosco Crociato (Pocapaglia, CN), bosco di rovere e castagno: 247 specie,
              11 nuove per il Piemonte. Un raro censimento ripetuto nel tempo in Piemonte.
            </li>
            <li>
              <a href="https://doi.org/10.1111/ele.14275" target="_blank" rel="noreferrer">
                Krah, Büntgen &amp; Bässler 2023, Ecol. Lett. 26: 1572–1583
              </a>
              : su circa 6,1 milioni di ritrovamenti nei grandi biomi, inizio e durata della fruttificazione dipendono dalla temperatura media e
              dalla sua variabilità. Conferma il peso della temperatura nel modello.
            </li>
            <li>
              <a href="https://doi.org/10.1016/j.funeco.2022.101166" target="_blank" rel="noreferrer">
                Vogt-Schilb et al. 2022, Fungal Ecol. 60: 101166
              </a>
              : nel Sud della Francia, rispetto all&apos;Ottocento, molte specie d&apos;autunno escono più tardi (quelle del legno morto di 32,5
              giorni), probabilmente perché lettiera e legno si reidratano più tardi dopo estati secche. Utile per i calendari di stagione.
            </li>
            <li>
              <a href="https://doi.org/10.1016/j.foreco.2023.121256" target="_blank" rel="noreferrer">
                Ponce et al. 2023, For. Ecol. Manage. 545: 121256
              </a>
              : in 5 anni di rilievi nelle pinete di pino uncinato al limite del bosco la produzione segue soprattutto il meteo e si
              concentra da metà agosto a fine settembre. Un riferimento per i boschi d&apos;alta quota.
            </li>
            <li>
              <a href="https://doi.org/10.1007/s11104-024-07022-w" target="_blank" rel="noreferrer">
                Hobbie et al. 2024, Plant Soil 511: 867–883
              </a>
              : in pinete svedesi le specie micorriziche con micelio idrofobo o legate a un solo albero fruttificano più tardi delle altre; i
              tempi seguono il carbonio che arriva dall&apos;albero. Aiuta a capire perché specie diverse hanno ritardi diversi.
            </li>
            <li>
              <a href="https://doi.org/10.1016/j.ecoinf.2024.102557" target="_blank" rel="noreferrer">
                Morera et al. 2024, Ecol. Inform. 81: 102557
              </a>
              : in Catalogna, con il clima che cambia (2023–2100), le zone più produttive dovrebbero salire di quota e B. edulis e L.
              deliciosus calare. Le fasce di quota delle specie potranno spostarsi.
            </li>
            <li>
              <a href="https://doi.org/10.1002/ece3.72743" target="_blank" rel="noreferrer">
                Qi et al. 2025, Ecol. Evol. 15: e72743
              </a>
              : nei modelli di distribuzione di 60 funghi micorrizici europei la presenza degli alberi ospiti pesa molto, più o meno a
              seconda di quanto la specie è legata a un albero. È la stessa logica del nostro indice di habitat.
            </li>
            <li>
              <a href="https://doi.org/10.12657/denbio.091.002" target="_blank" rel="noreferrer">
                Ambrosio, Pietras &amp; Feest 2024, Dendrobiology 91: 16–31
              </a>
              : in tre boschi di latifoglie della Liguria (Sassello) il suolo conta più della vegetazione e del clima per i funghi del posto;
              su scala europea, per i porcini conta la pioggia del mese più secco. Vicino al Piemonte e utile per l&apos;habitat.
            </li>
            <li>
              <a href="https://doi.org/10.1038/s41586-024-07658-9" target="_blank" rel="noreferrer">
                Abrego et al. 2024, Nature 631: 835–842
              </a>
              : il DNA delle spore raccolto nell&apos;aria in tutto il mondo mostra che dove e quando ci sono i funghi è molto prevedibile, e
              che la temperatura media annua spiega gran parte delle differenze. Un modo indipendente di misurare le stagioni.
            </li>
          </ul>
        </section>

        <section>
          <h3>Fonti dei dati</h3>
          <ul className="sources">
            {[...sources, ...RUNTIME_SOURCES].map((s) => (
              <li key={s.url + s.label}>
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3>Raccolta in Piemonte</h3>
          <ul className="bullets">
            <li>
              Serve il <b>titolo di raccolta</b> (L.R. 24/2007 e s.m.i.): giornaliero 5 €, settimanale 10 €, annuale 30 €. Si paga con
              PagoPA/PiemontePAY sul sito di un parco regionale o di un&apos;Unione Montana; vale in tutta la regione insieme a un documento.
              Le Unioni Montane fanno sconti ai residenti (di solito 20 € l&apos;anno, solo nel loro territorio).
            </li>
            <li>Esenti i minori di 14 anni accompagnati (massimo 2 per adulto) e i proprietari sul proprio fondo.</li>
            <li>
              Limite di <b>3 kg</b> al giorno a persona; nessuna misura minima. Vietato raccogliere dal tramonto all&apos;alba.
            </li>
            <li>
              Vietati rastrelli, uncini e contenitori di plastica; vietato danneggiare i funghi, anche non commestibili, e raccogliere
              l&apos;ovolo chiuso. Niente raccolta in castagneti da frutto coltivati, giardini e fondi chiusi.
            </li>
            <li>
              Aree protette: di solito si raccoglie con il titolo, ma è vietato per esempio al Gran Bosco di Salbertrand e in Val Troncea, e
              in Val Grande possono raccogliere solo residenti e proprietari.
            </li>
            <li>Sanzioni: da 40 a 240 € senza titolo, 30 € ogni 500 g oltre il limite.</li>
            <li>
              Peste suina africana: in Alessandrino e basso Cuneese possono valere misure di biosicurezza; verifica con l&apos;Unione
              Montana o l&apos;ASL prima di uscire.
            </li>
          </ul>
          <p className="fineprint">
            Fonti:{" "}
            <a
              href="https://www.regione.piemonte.it/web/temi/ambiente-territorio/biodiversita-aree-naturali/conservazione-salvaguardia/guida-alla-raccolta-funghi-piemonte-normative-procedure"
              target="_blank"
              rel="noreferrer"
            >
              guida della Regione Piemonte
            </a>{" "}
            e{" "}
            <a
              href="http://arianna.cr.piemonte.it/iterlegcoordweb/dettaglioLegge.do?urnLegge=urn:nir:regione.piemonte:legge:2007-12-17;24@2024-04-05"
              target="_blank"
              rel="noreferrer"
            >
              testo coordinato della L.R. 24/2007
            </a>
            . Le regole cambiano: verifica sempre prima di andare.
          </p>
        </section>
      </article>
    </div>
  );
}
