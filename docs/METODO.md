# Metodo

Come Fungoscopio calcola l'indice di fruttificazione, con quali dati, come è stato verificato e dove sono i limiti.
Le prove fatte una per una, con i numeri, sono nel [registro delle prove](PROVE.md); il codice è descritto in
[come è fatto il codice](SVILUPPO.md).

## In una riga

```
indice(cella, giorno, specie) = habitat(cella, specie) × stagione(giorno, specie) × meteo(cella, giorno, specie)
```

La mappa mostra, per ogni cella, il massimo sull'insieme delle specie scelte. L'indice va da 0 a 1 ed è diviso in
classi di probabilità (bassa, media, alta e così via, `INDEX_CLASSES` in `lib/model.ts`). È un indice euristico:
i parametri vengono dalla letteratura micologica e dall'esperienza dei cercatori, poi sono controllati sui dati
(vedi "Verifiche"), non stimati con una regressione.

## Unità spaziale

- Griglia H3 a risoluzione 8: esagoni di circa 0,74 km², 25.451 celle di bosco o di prato-pascolo in Piemonte.
- Per ogni cella (`public/data/piemonte/cells.json`): quota, pendenza ed esposizione dal DEM; pH dello strato
  superficiale; prima e seconda classe forestale con la loro quota; copertura di bosco; quota di prato-pascolo.

## Habitat

`habitat = ospiti × pH × quota × copertura × pendenza`, ogni fattore tra 0 e 1.

- **Ospiti** (`hosts`): idoneità di ogni classe forestale come partner micorrizico o come substrato (legno,
  lettiera); `prateria` per le specie dei prati. Le classi sono quelle canoniche di `lib/forest.ts`, ricavate dai
  21 tipi della Carta forestale 2025.
- **pH, quota**: trapezi `[min, ottimo-min, ottimo-max, max]` per specie (0 fuori da min–max, 1 nel tratto piano).
- **Suolo**: classi di reazione del topsoil della Carta dei suoli 1:50.000 (Regione Piemonte e IPLA) dove esiste,
  convertite nel valore centrale della classe (A 4,2 … G 8,7); altrove il pH 0–10 cm di OpenLandMap a 250 m,
  ricalibrato perché, addestrato soprattutto su suoli agrari, sovrastima il pH dei suoli forestali.

## Stagione

Un peso per mese (gennaio–dicembre) per specie, interpolato giorno per giorno. Dove i dati del Piemonte sono pochi,
calendari e fasce di quota vengono dai ritrovamenti SwissFungi pesati sullo sforzo di campionamento (quanti
ritrovamenti in un mese rispetto a tutti i ritrovamenti di quel mese).

## Meteo

Dati giornalieri dal modello ItaliaMeteo-ARPAE ICON-2I (2 km) tramite Open-Meteo, per i 60 giorni passati
(Historical Forecast API) e i primi giorni di previsione; dopo, il miglior modello disponibile. I due modelli sono
fusi valore per valore. Variabili: pioggia, temperatura minima, media e massima, evapotraspirazione di riferimento,
raffica massima.

- **Griglia e correzioni**: nodi ogni 0,125°, interpolazione bilineare sulle celle; temperatura corretta per la quota
  (−0,65 °C ogni 100 m) e per l'esposizione (fino a ±2 °C tra versanti ripidi a sud e a nord). Un meteo di dettaglio
  a passo dimezzato (~7 km) si può chiedere per la zona visualizzata.
- **Innesco** (`rain`, `lag`): pioggia cumulata su 3 giorni dentro la finestra di ritardo della specie
  (`lag.min`, `lag.peak`, `lag.max`: per esempio 8–30 giorni per il porcino), con un bonus se dopo il fronte la
  temperatura cala (`shock`).
- **Pioggia di fondo** (`cumulative`): millimetri e giorni piovosi (≥ 1 mm) nelle settimane prima, esclusi gli ultimi
  3 giorni.
- **Umidità del suolo**: un secchio da 60 mm (`BUCKET_MAX`) che si riempie con la pioggia e si svuota con
  l'evapotraspirazione, meno sui versanti a nord.
- **Temperatura** (`temp`, `tempDays`): media dell'aria sui giorni della specie (10–20), dentro un trapezio; freni per
  gelo (`frostSensitivity`) e per caldo (`heatLimit`).
- **Vento**: se negli ultimi 7 giorni la raffica massima supera 40 km/h l'indice scende, fino a −40% da 80 km/h
  (`GUST_*`, `WIND_BRAKE`).
- **Durata** (`persistence`): quanto restano i carpofori dopo l'innesco.

I parametri di ogni specie sono nel campo `model` di `lib/species.ts` (tipo `SpeciesModel`), il calcolo in
`lib/model.ts` (`weatherSeries`, `speciesForecast`).

## Verifiche

- **Habitat sugli avvistamenti GBIF**: per ogni specie l'AUC presenza/sfondo dell'indice di habitat sulle celle con
  avvistamenti (`lib/validation.ts`), mostrata nel pannello del sito. Per le specie aggiunte a dicembre 2026, 0,70–0,89
  dove ci sono almeno 15 punti. Le specie con meno di 5 avvistamenti in Piemonte sono segnate (`fewSightings`) e la
  loro scheda avvisa che la previsione poggia su pochi dati.
- **Andamento nel tempo, Val Sangone**: nella stagione 2025 l'indice medio dei porcini ha seguito i ritrovamenti per
  quindicina pubblicati dal [Fungometro di Funghi di Giaveno](https://www.funghidigiaveno.it/fungometro/) con una
  correlazione di Spearman di 0,95 su 16 quindicine. È una sola valle e una sola stagione.
- **Andamento nel tempo, Piemonte**: osservazioni di funghi su iNaturalist nel 2025 (per tarare) e nel 2026 (tenuto
  da parte), contando ogni settimana le persone che osservano funghi e non le foto. Correlazione settimanale 0,76 nel
  2025 e 0,80 nel 2026 dopo l'aggiunta del vento (ottobre 2026; prima 0,58 e 0,46). iNaturalist dice quando la gente trova funghi, non quanti.
- **Dati svizzeri (SwissFungi)**: circa 48.000 uscite, anche con specie tossiche, su circa dieci anni
  (2016–2026). Regola per accettare un cambio del modello: deve migliorare in almeno 8 anni su 10, battere un placebo
  e andare nella stessa direzione per commestibili e tossiche. Gli script e i dati di queste prove non sono in questo repository, perché
  alcuni dati di partenza non sono ridistribuibili.

## Limiti noti

- I funghi dipendono anche da ciò che i dati non vedono: età e gestione del bosco, micelio, raccolta, microclima.
- La Carta forestale descrive il bosco prevalente; specie legate ad alberi sparsi o a impianti possono sfuggire.
- Il meteo è di modello: in fondovalle e sui crinali può differire dal reale (le raffiche reali nel bosco sono più
  basse dei valori del modello).
- Gli avvistamenti GBIF e iNaturalist dipendono da dove va la gente e da quando osserva: sono una verifica, non una
  misura dell'abbondanza.
- Per molte specie tossiche, allucinogene o rare i parametri meteo sono copiati da specie simili e non tarati.

## Studi di riferimento

Usati per tarare il modello:

- Salerni et al. 2002, *Isr. J. Plant Sci.* 50: la produzione segue la pioggia dei 30 giorni precedenti.
- Karavani et al. 2018, *Agric. For. Meteorol.* 248: ritardo di circa un mese; i giorni piovosi contano più dei
  millimetri.
- Brejon Lamartinière & Hoffman 2025, bioRxiv (preprint): ottimo di *B. edulis* intorno a 13 °C di media sui 20
  giorni, pioggia cumulata sui 26 giorni.
- Salerni, Paoli & Perini 2023, *Ital. J. Mycol.* 52: i picchi di temperatura massima sopprimono la fruttificazione
  di *B. edulis* nelle abetine poco diradate.
- Pinna et al. 2010, *For. Ecol. Manage.* 260: dove l'escursione termica del suolo è più ampia i funghi spuntano
  prima.
- Straatsma & Egli 2001, *Ned. Bosbouwtijdschr.*: un luglio caldo riduce i cantarelli e chiude prima la stagione.

Usati per commestibilità e tossicità: Regione Piemonte, *Guida ragionata alla commestibilità dei funghi* (Sitta et
al., 2021); rapporti regionali sulle intossicazioni (MTA) e sull'attività degli ispettorati micologici; Centri
antiveleni di Milano e Pavia; Tox Info Suisse.

Altri studi letti ma non usati per tarare, con i link, sono nella pagina "Come funziona" del sito
(`components/AboutSheet.tsx`).
