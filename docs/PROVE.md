# Prove fatte e decisioni

Registro delle prove sul modello, sui contenuti e sull'interfaccia: cosa è entrato, cosa no e perché. Ogni voce ha la data. Il modello è descritto nel [metodo](METODO.md).

Le tre prove usate più spesso:
- **Val Sangone**: correlazione di Spearman tra l'indice medio dei porcini e i ritrovamenti per quindicina del
  Fungometro di Funghi di Giaveno (stagione 2025, 16 quindicine).
- **Settimanale Piemonte**: correlazione tra l'indice e le persone che osservano funghi ogni settimana su iNaturalist
  (2025 per tarare, 2026 tenuto da parte).
- **Regola svizzera**: sui dati SwissFungi un cambio entra solo se migliora in almeno 8 anni su 10, batte il placebo
  e va nella stessa direzione per commestibili e tossiche.

Come leggere i numeri:
- **Correlazione**: dice quanto due serie salgono e scendono insieme. 1 vuol dire sempre insieme, 0 nessun legame. «0,73 → 0,76» è il valore
  prima e dopo il cambio provato.
- **Al netto del calendario**: la stessa correlazione dopo aver tolto l'andamento normale dell'anno. Serve perché in autunno salgono sia i
  funghi sia l'indice, e un modello che conoscesse solo il calendario sembrerebbe già buono.
- **AUC**: la probabilità che una cella con un avvistamento abbia un indice più alto di una cella presa a caso. 0,5 è come tirare a sorte, 1 è
  perfetto.
- **IC 95%**: l'intervallo di valori compatibili con i dati. Se comprende lo zero, il miglioramento non è dimostrato.
- **Placebo**: la stessa prova con dati che non c'entrano, per esempio il vento di un altro anno. Se va bene quanto quella vera, il
  miglioramento non viene da lì.
- **ICON-2I** è il modello meteo a 2 km usato dalla mappa, con dati dal 14/4/2025; **ERA5** è una ricostruzione del meteo passato, più grezza, che
  copre molti anni. Un **nodo** è un punto della griglia del meteo: 280 in Piemonte, uno ogni 10–14 km.
- **`lag`** è il ritardo tra pioggia e funghi in giorni (minimo/picco/massimo), **`cumulative.days`** i giorni della pioggia di fondo: sono
  spiegati nel [metodo](METODO.md#meteo).

## Meteo e modello

- **22/10/2026 · ICON-2I al posto di best_match.** Val Sangone 0,89 contro 0,66. Entrato.
- **23/10/2026 · Pluviometri di Arpa Piemonte.** Nei punti di misura la pioggia è molto più giusta (errore sui 30
  giorni da 23 a 14 mm), ma Val Sangone scende a 0,80–0,85: i pluviometri stanno in fondovalle e i funghi sui
  versanti. Non entrati.
- **23/10/2026 · Pioggia media di 4 modelli (0,81) e umidità del suolo di ECMWF (0,86–0,88).** Non entrate.
- **23/10/2026 · Temperatura su 20 giorni per *B. edulis* e *B. pinophilus*.** Identica in Val Sangone; entrata
  per coerenza con lo studio citato (Brejon Lamartinière & Hoffman 2025).
- **23/10/2026 · Il modello calava troppo presto dopo le piogge** (verifica su iNaturalist). Per tutte le specie
  `lag.max` +8 giorni e `cumulative.days` +10, storico meteo da 45 a 60 giorni. Settimanale Piemonte 0,58 → 0,73
  (2025) e 0,46 → 0,70 (2026); Val Sangone 0,90 → 0,95; calcolo il 15–20% più lento. Entrato. I dati ICON-2I partono
  dal 14/4/2025: gli anni prima non si possono verificare con lo stesso meteo.
- **23/10/2026 · Umidità del suolo e dell'aria senza Open-Meteo (NASA POWER).** Secchio che evapora meno da secco,
  secchio da 90–120 mm, secchio a due strati e umidità del suolo NASA peggiorano iNaturalist 2025 o 2026. Un freno
  per l'aria secca (VPD 0,5–1,2 kPa, fino a −40%) migliorava (0,74 / 0,78 / Val Sangone 0,95), ma in letteratura
  l'umidità dell'aria è ridondante con la pioggia e nessuno studio la usa per prevedere i funghi. Non entrati.
- **23/10/2026 · Soleggiamento con le ombre delle montagne.** Per ogni cella, dal DEM, l'orizzonte in 36 direzioni
  fino a 15 km e il sole rispetto al versante per 7 declinazioni, al posto della correzione fissa per l'esposizione;
  sei varianti. Settimanale 2025 da 0,73 a 0,68–0,72, 2026 da 0,70 a 0,70–0,72, Val Sangone invariata; nello stesso
  giorno le osservazioni iNaturalist non distinguono i versanti (AUC 0,52 per tutte). In letteratura nessun modello
  usa l'insolazione, e il vantaggio dei versanti a nord cambia segno con il clima. Non entrato; da riprovare solo con
  rilievi sul campo con GPS, compresi i punti senza funghi.
- **23/10/2026 · Asciugatura dopo la pioggia.** Le osservazioni restano normali fino a circa 45 mm di
  evapotraspirazione dall'ultima pioggia ≥ 5 mm, poi calano (×0,5 a 45–60 mm, ×0,3 oltre): è ciò che fa già il
  secchio (umidità che cala da 32 mm e tocca il minimo, ×0,3, a 56 mm). Oltre il modello l'indicatore non aggiunge
  nulla di stabile (−0,25 nel 2025, +0,13 nel 2026). Nessuna modifica.
- **23/10/2026 · Fascia di temperatura del porcino.** Il trapezio più stretto [8, 11, 16, 19] dell'unico studio di
  campo (preprint tedesco) peggiora i porcini osservati (AUC 0,80 → 0,76): in Piemonte il porcino esce anche a
  17–20 °C di media. Non entrato.
- **24/10/2026 · Vento.** Raffiche massime giornaliere ICON-2I: se negli ultimi 7 giorni superano 40 km/h l'indice
  scende, fino a togliere il 40% del fattore meteo da 80 km/h. Settimanale 2025 da 0,73 a 0,76, 2026 (non usato per scegliere) da 0,70 a 0,80;
  al netto del calendario 0,54 → 0,59 e 0,53 → 0,63; Val Sangone invariata. Le raffiche di 3–7 giorni prima aiutano
  quasi quanto tutte (0,75 e 0,79), quelle del giorno stesso no (2026 0,71): non è solo l'effetto delle persone che
  col vento restano a casa. Il vento medio (3 o 7 giorni, sommato, azzerato dalla pioggia, attenuato dal bosco) non
  cambia nulla. Entrato, poi tolto il 29/12/2026: il vantaggio non si conferma su più anni né sui dati svizzeri. Rifatti con uno script ricostruito, i conti al
  netto del calendario non mostrano un guadagno (2025 da 0,28 a 0,28, 2026 da 0,34 a 0,31).
- **25/10/2026 · Notti fredde ed evaporazione.** Freno per minime medie di 3 o 7 giorni sotto 7 °C (pieno a 2 °C):
  settimanale 2025 da 0,73 a 0,66–0,68, al netto del calendario 0,54 → 0,42; molte specie d'autunno fruttificano
  proprio con le notti fredde. Freno per evaporazione dei 3 giorni molto sopra la media del mese: nessun cambiamento.
  Raffiche più notti fredde: peggio delle sole raffiche (2025 0,71). Non entrati.
- **25/10/2026 · Meteo di dettaglio a richiesta** (sostituito il 28/12/2026) per la zona visualizzata (nodi a ~7 km), invece dell'aggiornamento
  automatico a ogni spostamento: ogni zona costa chiamate a Open-Meteo e un nuovo calcolo, e la mappa non deve
  cambiare mentre si esplora.
- **17/12/2026 · Ritardo della pioggia per 4 specie** (regola svizzera). Porcino estivo `lag` 9/16/22 (pioggia di
  fondo 30 giorni), boleto dal piede rosso 12/15/22 (36), laricino 12/17/22 (29), colombina 20/23/35 (42).
  Migliorano in 8–9 anni su 10 e battono il placebo; commestibili 0,541 → 0,549 (10 anni su 11), tossiche invariate.
  Porcino, porcinello e boleto baio confermati come sono. Sui dati svizzeri la pioggia che conta è quella di 14–20
  giorni prima per le commestibili e 21–34 per le tossiche (regressione logistica con la pioggia divisa per giorni di ritardo), ma un ritardo più lungo
  per tutte le specie non passa la regola. Val Sangone invariata (0,95). Entrato.
- **17/12/2026 · Stagione del porcinello (*Leccinum*)** dai ritrovamenti SwissFungi pesati sullo sforzo: estate più
  bassa (giugno 0,15, luglio 0,4, agosto 0,5, novembre 0,22). Migliora in 10 anni su 10, placebo più basso. La coda
  di novembre non è stata alzata: in Svizzera i ritrovamenti di novembre sono un quinto di quelli di settembre.
  Entrato.
- **17/12/2026 · Stagione che cambia con la quota.** Nei dati SwissFungi le specie primaverili salgono e le tardive
  d'autunno scendono di circa 3–4 giorni ogni 100 m. Sulla prova svizzera non migliora (commestibili 0,732 → 0,731
  con 4 giorni ogni 100 m, 0,725 con 8) e il guadagno in un secondo disegno di prova lo dà quasi uguale anche il
  placebo, anche specie per specie. Non entrato.
- **17/12/2026 · Lettura del meteo in due tempi.** Lo storico completo (280 nodi × 60 giorni) costa circa 1.400
  chiamate Open-Meteo, oltre il limite gratuito di 600 al minuto. La mappa parte con una lettura generica (un nodo su
  nove, ~35 km, una sola richiesta) e passa a quella precisa appena arriva, senza bloccare chi la usa.
- **19/12/2026 · Tipi e varianti della Carta forestale.** Le categorie che mettono insieme boschi diversi si dividono
  per tipo o variante (codici del manuale IPLA *I tipi forestali del Piemonte*):
  - noccioleto: corileto d'invasione e boscaglia rupestre a nocciolo;
  - pioppeto di pioppo tremolo;
  - carpineto: querco-carpineti a carpino bianco;
  - tiglieto: tiglieto e varianti a tiglio;
  - cembreta: cembreta xero-acidofila e larici-cembreto a cembro.

  La boscaglia rupestre a betulla passa al betuleto. Le classi nuove prendono il valore della classe da cui vengono,
  salvo otto valori: sette più bassi, dove l'albero ospita poco la specie (porcinello con tiglio; laricino con
  cembro; porcino nero, ovolo buono, porcino estivo, griffone e lingua di bue con carpino), e uno più alto (porcino
  estivo con tiglio, 0,5 contro 0,3).
  Cambia la classe principale di circa 360 celle su 25.451. Correzione del 22/12/2026: noccioleti e pioppeti di
  tremolo tornano a 0,7 per il porcinello, che qui riunisce più specie di *Leccinum*, alcune legate proprio a quegli
  alberi. Cambiano classe di habitat 253 celle; l'AUC passa da 0,688 a 0,684 su 24 celle, troppo poche per decidere.

  Sugli avvistamenti GBIF (36 specie con almeno 10 celle) l'AUC media dell'habitat scende da 0,720 a 0,719. Il modello
  guardava solo le prime due classi di ogni cella, e dividere una categoria cambia quali due restano. Così ogni cella
  ora tiene la composizione completa del bosco, i 19 punti campionati, e gli ospiti sono la media su tutte le classi:
  AUC media 0,723, +0,003 (bootstrap al 95% da +0,000 a +0,005; 21 specie migliorano, 13 peggiorano). Con la
  composizione completa la sola classificazione nuova, senza valori propri delle specie, non cambia nulla.
  Entrato. Restano da dare valori propri a ogni specie per nocciolo, tremolo, carpino, tiglio e cembro.
- **19/12/2026 · Porcino rosso a maggio.** In Val di Susa i primordi formati l'anno prima crescono con i primi caldi,
  e i cercatori trovano *B. pinophilus* più a maggio che a luglio e agosto. Peso della stagione: aprile 0 → 0,1,
  maggio 0,15 → 0,55 (giugno 0,4, luglio 0,35, agosto 0,4 invariati); quota, pH e meteo decidono dove e quando.
  In Piemonte GBIF ha solo 7 avvistamenti della specie, nessuno a maggio, quindi qui non si può verificare.
  Entrato come dato di campo, da provare sui dati svizzeri.
- **28/12/2026 · Meteo preciso da solo avvicinandosi**, al posto del tasto del 25/10/2026. Il tasto stava dentro una sezione
  chiusa del pannello, impiegava 13–84 s e quando l'archivio non rispondeva metteva un modello di riserva al posto di quello
  buono (fino a 33 mm di differenza in un giorno). Ora i nodi arrivano a riquadri fissi in circa un secondo. Distanza dal modello a
  2 km letto direttamente in 240 punti di quattro zone, 14 giorni (27/12): base 5,3 mm e 0,95 °C, metà passo 3,5 mm e 0,73 °C, un
  quarto 2,8 mm e 0,50 °C. Ricontrollo sulla versione finita, 60 celle di due zone (28/12): con un quarto di passo la
  pioggia passa da 2,9 a 1,7 mm (Cuneese) e da 6,6 a 4,3 mm (Valsesia); a metà passo il guadagno è piccolo e in Valsesia la pioggia
  peggiora un poco (da 6,6 a 7,3 mm), per questo il quarto di passo parte già dallo zoom 10,5. È vicinanza al modello, non ai pluviometri.
- **28/12/2026 · Föhn: non entrato.** Il föhn è il vento secco, spesso caldo, che scende dalle Alpi. L'idea era rinforzare il freno del vento
  allora in uso nei giorni di föhn, riconosciuti dal meteo ERA5: vento dai quadranti alpini con raffiche da 40 km/h, umidità fino al 40%, meno di
  1 mm di pioggia, temperatura massima non sotto la norma. Le regole sono state scritte prima di guardare i risultati. La misura è la
  correlazione settimanale con iNaturalist, al netto di calendario e numero di osservatori.
  - Sul 2022–2026 la correlazione cambia di +0,003 (IC 95% da −0,003 a +0,011) e migliora in 2 anni su 5. Un motivo è che i giorni riconosciuti
    come föhn hanno già raffiche oltre 40 km/h, quindi il freno era già acceso.
  - Il riconoscimento è mediocre: prende il 44% dei giorni di föhn ufficiali di Arpa Piemonte e manca l'episodio del 21–23/12/2023. Con i giorni
    di Arpa al posto di quelli riconosciuti, però, il risultato non migliora: −0,011 (da −0,032 a +0,021).
  - Tra le varianti provate insieme, sul 2018–2021 andava meglio dimezzare il freno nei giorni con almeno 5 mm di pioggia. Sul 2022–2026 dà
    +0,025 (da −0,000 a +0,057) e non passa le condizioni fissate: non entrata.
  - Il freno in uso, confrontato con nessun freno, non mostra un vantaggio stabile: −0,006 sul 2018–2026 (da −0,058 a +0,046). La stessa domanda
    sui dati svizzeri è nella voce del 29/12.
- **29/12/2026 · Raffiche forti e temperatura: variante non entrata, freno del vento tolto.** La domanda: il vento caldo fa più danno di quello
  freddo? Per ogni giorno si confronta la temperatura dell'aria nell'ora della raffica più forte con quella della stessa ora nei 3 giorni prima:
  «calda» vuol dire almeno 2 °C in più, «fredda» almeno 2 °C in meno. Le regole sono state scritte prima di guardare i risultati.
  - **Che aria portano le raffiche in Piemonte** (ERA5, 280 nodi, aprile–novembre 2017–2026). Più spesso fredda che calda. Oltre 60 km/h è
    fredda nel 38% dei casi, calda nel 13%, simile nel 50%; tra 40 e 60 km/h nel 29%, 15% e 56%. Oltre 60 km/h, in circa 4 casi su 10 cadono
    anche almeno 5 mm di pioggia. Tolta la stagione, la correlazione tra forza della raffica e temperatura è −0,20: debole.
  - **Che cosa succede ai funghi, dati svizzeri** (SwissFungi, doi 10.16904/envidat.136, CC BY 4.0). 41.336 uscite, cioè giorni con segnalazioni in
    un riquadro di 5 km, aprile–novembre 2016–2025. Dopo una settimana con raffiche oltre 60 km/h le specie carnose trovate per uscita cambiano di
    −1,4% se l'aria era calda (IC 95% da −5,0 a +1,3) e di −0,7% se era fredda (da −4,0 a +3,3). I due intervalli comprendono lo zero: nessun
    effetto distinguibile.
  - **Sei varianti del freno**: dimezzato; solo raffiche calde; solo raffiche fredde; più forte quando fa caldo; più forte quando fa freddo;
    regolato sulla temperatura della raffica. Si misura quanto cambia la correlazione tra l'indice e il numero di specie per uscita. Sul
    2016–2020 la migliore è «solo raffiche calde». Sul 2021–2025, tenuto da parte, va un poco meglio del freno in uso (+0,006, da +0,0004 a
    +0,009) ma peggio del modello senza freno (−0,009, da −0,011 a −0,0004), e non meglio del placebo con le temperature di un altro anno
    (+0,001, da −0,002 a +0,005).
  - **In Piemonte il risultato è opposto**: con iNaturalist 2018–2026 va meglio «solo raffiche fredde» (+0,030 sul freno in uso, da +0,006 a
    +0,051), ma anche questa non si distingue dal modello senza freno (+0,023, da −0,014 a +0,062). Nessuna variante è entrata.
  - **Il freno in uso contro nessun freno, dati svizzeri**: −0,005 (da −0,009 a +0,002), meglio in 3 anni su 10 (2017, 2018 e 2019), e non batte il placebo con
    le raffiche di un altro anno. In questa prova le raffiche ERA5, più deboli, sono riportate alla scala di ICON-2I; usandole come sono, gli
    anni migliori sono 6 su 10. La regola svizzera ne chiede 8.
  - **Decisione**: il freno del vento esce dal modello. Non è dimostrato che il vento non conti: è il freno provato qui che non migliora la
    previsione. Le raffiche degli ultimi 7 giorni restano nella scheda della zona, come informazione.
  - **Limiti**: la temperatura è quella del modello a 2 m dal suolo, non misurata. L'indice usato per la Svizzera non ha la carta dei boschi e
    spiega poco il numero di specie per uscita (correlazione media 0,06): un effetto grande del vento si vedrebbe, uno piccolo può sfuggire.
- **29/12/2026 · Funghi dei prati: quanto conta il prato. Nessuna modifica.** Sulle 5 specie verificabili il fattore «prato» sembrava
  peggiorare la previsione: AUC 0,574 con, 0,638 senza (0,5 è il caso). Le regole di accettazione sono state scritte prima di misurare.
  - Contro le celle in cui sono segnalati altri funghi il vantaggio di toglierlo sparisce: 0,617 con, 0,613 senza. Può dipendere da dove
    la gente segnala, più che dal prato; non è dimostrato, perché quelle celle sono quasi tutte di funghi di bosco.
  - Provate quattro varianti: fattore più morbido, peso ridotto, margine fra bosco e prato, quote vere di prato e bosco. Nessuna passa le
    regole. La più promettente è l'ultima (0,595 e 0,641).
  - I dati sono pochi: tre specie su cinque hanno 10–15 celle. I ritrovamenti svizzeri non aiutano, perché le coordinate sono centri di
    riquadri di 5 km. Se ne riparla con coordinate entro circa 500 m.
- **30/12/2026 · Carta dei suoli 1:250.000 dove manca la 1:50.000. Entrata.** Prende il posto di OpenLandMap in 13.869 celle su 25.451.
  - Contro la 1:50.000, nei boschi coperti da tutte e due (6.396 celle), l'errore medio del pH è 0,60 invece di 0,88; sopra gli 800 m
    0,70 invece di 0,91. Le due carte sono dello stesso ente, quindi il confronto non è del tutto indipendente.
  - Contro gli avvistamenti non cambia quasi nulla: AUC 0,756 → 0,759 (IC 95% della differenza da −0,002 a +0,006). Entra perché il dato
    di partenza è migliore, non perché la previsione migliori in modo dimostrato. Il porcino, dove il dato cambia, perde 0,044 su 35 celle.
  - L'habitat buono (indice da 55 in su) passa da 3.843 a 4.238 km² per il porcino, da 2.864 a 2.576 per l'ovolo buono e da 2.294 a 1.869
    per la spugnola.
- **30/12/2026 · Trombetta dei morti anche su suoli acidi. Entrata.** Il pH pieno parte da 4,5 invece di 5,5 e scende a zero a 3,5.
  - Sui dati svizzeri 2023–2026 l'AUC sale da 0,548 a 0,571. In Piemonte, con la nuova carta dei suoli, da 0,782 a 0,792.
  - Con il vecchio intervallo la nuova carta avrebbe ridotto l'habitat buono da 3.447 a 1.570 km²; ora è 4.498 km². Delle 18 celle con
    avvistamenti, 11 stanno nell'habitat buono; prima delle due modifiche erano 7.
  - Limiti: 18 celle sono poche, e la regola svizzera degli 8 anni su 10 non è ancora stata verificata.

## Specie e contenuti

- **22/12/2026 · Il pleuroto d'inverno.** Ritrovamenti GBIF con data 2012–2026 tra 44 e 47,9° N e 6,5 e 14° E, quasi tutti
  svizzeri (87 in Italia), con il meteo ERA5 dei giorni prima.
  - Pleuroto: 645 ritrovamenti; divisi per tutti i funghi segnalati nello stesso mese il massimo è a dicembre, poi
    gennaio (0,68) e febbraio (0,53). Per 105 tra dicembre e febbraio la media dei 10 giorni prima è 3,4 °C (metà tra 1,5 e
    4,8). Rispetto ai giorni disponibili nello stesso posto è trovato di più tra 2 e 8 °C (circa 1,2) e di meno sotto
    zero (circa 0,7). La fascia del modello (piena da 2 a 11 °C) resta com'è.
  - Pé bleu: 908 ritrovamenti, picco a novembre; dicembre vale 0,43 e gennaio 0,07. Peso della stagione: dicembre 0,6 →
    0,45, gennaio 0,15 → 0,08, ottobre 0,85 → 0,8.
  - Limite: la data è quella del ritrovamento, non della nascita. Con il freddo un pleuroto resta sul tronco per
    settimane, quindi parte di quelli trovati col gelo era nata prima.
- **22/12/2026 · Quali specie si spuntano da sole.** Riviste tutte le commestibili, sosia per sosia.
  - Il pé bleu aveva tra i sosia mortali il *Cortinarius rubellus*, che è arancio-bruno: al suo posto i cortinari viola
    (*C. traganus*). Di stagione ora si spunta da solo, con il simbolo del tossico da crudo. Con 12 avvistamenti
    l'habitat non si può ancora verificare.
  - Si spuntano di stagione anche steccherino dorato e lingua di bue: tra i sosia elencati non ci sono specie mortali. Per la
    lingua di bue c'è il fungo solfo, che può dare disturbi anche cotto.
  - Restano a mano: coprino chiomato (AUC 0,52, come tirare a caso; scambi con amanite giovani segnalati), fungo solfo
    (può dare disturbi anche cotto), ordinale e *Lyophyllum* a cespi (clitocibi bianche ed entoloma livido), e tutte
    quelle con un sosia mortale, tranne giallarelle e pleuroto.
- **22/12/2026 · Otto coppie nuove nei falsi amici e una scheda tossica.** Vescia e uovo chiuso di tignosa verdognola;
  giallarella e *Cortinarius orellanus*; *Kuehneromyces mutabilis* e galerina; prugnolo bastardo (*Clitopilus
  prunulus*) con l'entoloma livido e con le clitocibi bianche, che per la Guida ragionata sono il vero rischio; porcino
  estivo e boleto lurido; porcino nero e *Rubroboletus rhodoxanthus*; pioppino e foliota del pioppo.
  - Giallarella e *C. orellanus* il 25/10 era rimasta fuori perché in Piemonte non risultano intossicazioni. Entra
    adesso perché lo scambio è documentato all'estero e può costare i reni. Le giallarelle hanno quindi un sosia
    mortale: restano spuntate da sole, con il simbolo del sosia accanto.
  - *Kuehneromyces* e galerina: nessuna prova sul campo è segnata come decisiva, solo il microscopio. Le squamette sul
    gambo possono esserci anche nella galerina (VAPKO chiede la conferma microscopica).
  - *Tricholoma equestre* ha una scheda tra i tossici e non una coppia: la raccolta è vietata in Italia dal 2002, quindi
    non c'è un fungo buono da distinguere. Le fonti non concordano sulla tossicità (Guida ragionata 2021: "sconsigliato";
    Klimaszyk e Rzymski 2018 lo difendono) e la scheda lo dice.
  - Chiave passo passo con 98 carte: con il 10% di risposte sbagliate un mortale resta in vista nel 98,3% dei casi (98,4%
    con le 94 di prima, 12.000 prove per specie). I valori del *Kuehneromyces* sono tutti compresi in quelli della
    galerina: finché resta in elenco lui, c'è anche lei.
  - Da rivedere con un micologo: i pesi delle prove del *Kuehneromyces* e la frequenza reale dello scambio tra pioppino e
    foliota del pioppo, per cui non risultano casi.
- **22/12/2026 · Chiave passo passo più prudente**: simulate migliaia di identificazioni con gli errori tipici di chi
  comincia (volva rimasta nel terreno, anello caduto, lamelle prese per pieghe, colori sbiaditi), 15% di domande
  saltate e niente sporata. Con il 10% di risposte sbagliate un mortale restava in elenco nel 70% dei casi. Ora i valori
  ammessi per i mortali sono più larghi e un mortale escluso da una sola risposta resta in vista come "da non
  escludere": 98% dei casi. Nessuna prova sul campo; le probabilità d'errore sono ipotesi e i valori vanno rivisti da
  un micologo.

- **23/10/2026 · *Mycena pura*** tossica gastrointestinale incostante, non muscarinica (Guida della Regione
  Piemonte 2021; Stijve 1982: muscarina sotto lo 0,01% del peso secco).
- **23/10/2026 · Tartufi** solo come calendario nella guida "Come cercarli", non sulla mappa: sono ipogei, dipendono
  dall'estate, esistono le carte ufficiali IPLA 2025 e le tartufaie riservate non sono mappate.
- **23/10/2026 · Paxillo** mortale (sindrome paxillica) senza coppia con la giallarella: lo scambio risulta raro. Il rischio
  maggiore è mangiarlo di proposito, credendolo buono se ben cotto: resta mortale.
- **25/10/2026 · Falsi amici rifatti sulle fonti**: rapporti regionali sulle intossicazioni (2015 e 2018–2025),
  rapporti degli ispettorati micologici, Guida ragionata (Sitta et al. 2021), Centri antiveleni di Milano e Pavia, Tox
  Info Suisse. In Piemonte le confusioni più frequenti sono il fungo dell'olivo preso per giallarella (21 episodi nel
  2019–2025) e la falsa mazza per la mazza di tamburo (13); le più gravi le amatossine prese per prataioli, mazze e
  colombine; la prima causa in assoluto non è una confusione ma il chiodino non prebollito e i boleti buoni crudi o in
  eccesso. Undici coppie nuove. Non aggiunta la coppia giallarella–*Cortinarius orellanus*: nessun caso in Piemonte
  (aggiunta poi il 22/12/2026).
  La Guida ragionata è meno severa del sito su *Verpa* (commestibile dopo cottura) e più severa su *Leccinum* (dopo
  trattamento): punto aperto.
- **11/11/2026 · Giallarelle unite in una voce** (*Cantharellus cibarius* con *C. amethysteus* e *C. pallens*): le tre
  specie avevano 20, 0 e 3 avvistamenti GBIF. Modello = unione dei tre.
- **11/11/2026 · Specie con 5 avvistamenti GBIF o meno** in Piemonte: restano sulla mappa ma non si scelgono da sole
  e la scheda avvisa che la previsione poggia su pochi dati.
- **12/11/2026 · Venti specie nuove**: mortali (galerina, amanite bianche, falsa spugnola), tossiche (inocibe
  rossastra, inocibe geofila, boleto satana, scleroderma, coprino atramentario e lepiota aspra con la sindrome
  coprinica, solo con l'alcol: Haberl et al. 2011), allucinogene con psilocibina costante secondo Samorini 1989 e
  1992 più la tignosa gialla (muscimolo incostante), commestibili (lingua di bue, coprino chiomato, fungo solfo,
  tignosa vinata, pé bleu). Molte hanno 0–3 avvistamenti; parametri meteo copiati da specie simili, non tarati.
- **12/11/2026 · Falsi amici ricontrollati**: corrette la carne del *Sarcodon* (verde-grigiastra alla base del
  gambo) e la sporata della *Panaeolina* (bruno scura, a volte porpora: distingue poco). Spugnola: Tox Info Suisse
  2026 consiglia almeno 20 minuti di cottura e non più di 100 g freschi a pasto.
- **18/11/2026 · Approfondimento sulle armillarie** con sei foto (rizomorfi, *A. cepistipes*, *A. ostoyae*,
  *A. gallica*, specie senza anello). Le specie delle foto sono quelle indicate su Wikimedia Commons.
- **07/12/2026 · Controllo delle osservazioni iNaturalist del Piemonte.** Avvistamenti recuperati: *Lepista nuda* da
  0 a 12 (iNaturalist la chiama "Collybia nuda", nome che GBIF mette nel genere), armillarie con *A. cepistipes* e
  *A. borealis* (76 → 90), *Leccinum* con *Leccinellum* (19 → 26). Nove specie nuove (ordinale, collibia vellutata,
  *Lyophyllum decastes*, volvaria, tignosa citrina, boleto lurido, boleto calopode, lepiota bianca, lepiota
  crestata), con calendario e quote dai ritrovamenti SwissFungi pesati sullo sforzo e boschi e meteo per analogia;
  AUC dell'habitat 0,70–0,89 dove ci sono almeno 15 punti. Cinque coppie nuove. Non cambiato il calendario di
  armillarie e porcini: in iNaturalist 2026 le armillarie arrivano al 6 dicembre, ma su SwissFungi fanno 367
  ritrovamenti in ottobre, 117 in novembre e 8 in dicembre e i pesi attuali (novembre 0,65, dicembre 0,15) sono già
  larghi.
- **07/12/2026 · Approfondimento sull'ordinale** (perché si confonde, come si riconosce, i sosia uno per uno) con 12
  foto e quattro sosia in più. Fonti: Wikipedia e le schede della Comunidad de Madrid; da far rivedere a un micologo.
- **17/12/2026 · Scosse sismiche e fulmini come innesco della fruttificazione.** Nessuno studio sui terremoti.
  Fulmini, scariche e suoni forti fanno fruttificare lo shiitake coltivato sui tronchi (Iwate University); le
  vibrazioni aiutano il micelio in laboratorio (Kobayashi et al. 2023, *Ecology*). Non entra nel modello.
- **25/12/2026 · Schede e chiave rilette dal lato della prudenza.**
  - Il gusto non è più una prova da nessuna parte: tolti il sapore dalle carte d'identità e la guida all'assaggio. Per
    il porcino amaro contano il reticolo scuro e i pori rosa, per la colombina nessuna prova basta da sola.
  - Mazza di tamburo: avviso di lasciare nel bosco le mazze chiuse e gli «ovetti» bianchi. Nessuna coppia con le
    amanite mortali: lo scambio noto riguarda le mazze ancora chiuse, ed è coperto dall'avviso.
  - Bulbo della falsa mazza di tamburo: graduale in *C. rhacodes*, con l'orlo in *C. brunneum*. Ora è solo un indizio.
  - Chiave: mostra anche le risposte senza funghi, chiede sempre base e sporata a chi ha lamelle e avvisa anche se si
    salta la prima domanda. Valori allargati per cortinari, *Pholiotina*, galerina, paxillo e falsa spugnola.
  - Prova simulata: 204.852 combinazioni di risposte compatibili con i dieci mortali, compresi «non lo so», volva e
    anello non visti e carne che non cambia; il mortale resta sempre in elenco. Con una risposta sbagliata (8.955
    prove, forma del fungo esclusa) resta in elenco o tra i «da non escludere». Nessuna prova sul campo.
  - Mazza di tamburo segnata «tossico da crudo»: l'Associazione Micologica Bresadola (bollettino 38/2013) lo dice di
    tutte le *Macrolepiota*, altre fonti no. Scelta la dicitura più prudente.
  - Scleroderma molto giovane ancora bianco dentro, falloide anche sotto conifere, legno del pleuroto non più decisivo.
  - Da far rivedere a un micologo: base di *C. rubellus*, falsa spugnola sul legno, pori del porcino amaro giovane.

## Interfaccia

- **22/12/2026 · Colori dell'indice.** La scala a tinta unica, verde acqua, dava lo stesso verde acceso a una cella a 56
  e a una a 90: quel giorno quasi tutte le celle favorevoli stavano tra 55 e 70 e sembravano ottime. Provata una scala
  dal blu al giallo: scartata, perché il giallo si legge come «così così». Tenuta quella a semaforo (rosso spento,
  giallo, verde), con un gradino di opacità a ogni classe e il verde vivo solo sopra 75. Gli anelli gialli delle zone
  note si confondevano con il giallo della mappa: ora sono bianchi.
- **22/12/2026 · Legenda su telefono.** Era l'ultima voce del menu Guide, a due tocchi e senza la scala dei colori.
  Ora è un pulsante sempre in vista sopra la linea del tempo, e spiega prima i colori e poi i simboli.
- **22/12/2026 · Filtro sui boschi.** Sceglieva tra otto gruppi e guardava solo il bosco che prevale nella cella.
  - Ora sceglie tra 27 classi, cercando per nome dell'albero, con le classi staccate (noccioleto, carpineto, tiglieto,
    cembreta, pioppeto di tremolo) sotto quella da cui vengono.
  - Può contare anche le celle dove il bosco scelto copre almeno un quarto: il pioppeto di tremolo non prevale in
    nessuna cella ed è presente in 8, la cembreta passa da 20 a 25, il noccioleto da 95 a 165.
  - «Habitat delle specie» ora propone le classi adatte e non i gruppi interi: per il porcino 8.667 celle invece di
    17.891, per le giallarelle 11.107, per il pleuroto 9.225 invece di 12.777. Prima un bosco adatto portava con sé
    tutto il suo gruppo (un betuleto adatto accendeva anche robinieti e saliceti).
  - Resta chiuso in fondo ai filtri: è una scelta per chi conosce gli alberi.
- **22/12/2026 · Controllo con Open UI e oh-my-design.** Su telefono molti comandi dei filtri erano alti 28 px: ora ogni
  comando si tocca in 44 px. Menu Guide, tendine e legenda si usano da tastiera (frecce, Inizio, Fine, lettere, Esc);
  gli interruttori si dichiarano come tali ai lettori di schermo e le sezioni del pannello sono titoli.

## Domande aperte

- Fulmini e scosse sismiche contro i ritrovamenti svizzeri (densità giornaliera dei fulmini, catalogo del Servizio
  sismico svizzero), con placebo.
- Quota del finferlo fino a 1.850 m: provata sui dati svizzeri, non ancora nel modello.
- pH della trombetta dei morti: manca la conferma della regola svizzera (almeno 8 anni su 10).
- Celle più piccole (H3 risoluzione 9) per le specie del legno e dei prati.
- Porcino rosso a maggio: provare la regola svizzera sui ritrovamenti di *B. pinophilus* di primavera.
- Valori propri di ogni specie per noccioleti, pioppeti di tremolo, carpineti, tiglieti e cembrete, oggi in gran
  parte ereditati dalla categoria; e le varianti "con X" (X fra il 25 e il 50%) come bosco misto.
- Boleti a pori rossi ancora senza una coppia loro, come *Rubroboletus legaliae* e *Imperator rhodopurpureus*;
  commestibilità di *Verpa* e *Leccinum*.
- Umidità del suolo da satellite al posto del bilancio idrico stimato (Olano et al. 2020).
