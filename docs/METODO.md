# Metodo

Come Fungoscopio calcola l'indice di fruttificazione e con quali dati. I parametri di ogni specie sono nella
[tabella delle specie](specie.html); come è stato controllato il modello e cosa non può vedere è in
[verifiche e limiti](VERIFICHE.md); le prove fatte una per una, con i numeri, sono nel
[registro delle prove](PROVE.md).

## In una riga

```
indice(cella, giorno, specie) =
    habitat(cella, specie)
  × stagione(giorno, specie)
  × meteo(cella, giorno, specie)
```

La mappa mostra, per ogni cella, il massimo sull'insieme delle specie scelte. L'indice va da 0 a 1 ed è diviso in
classi: scarsa (sotto 0,15), bassa (da 0,15), media (da 0,35), alta (da 0,55) e ottima (da 0,75). La mappa lo mostra
moltiplicato per 100, da 0 a 100; non è una percentuale di riuscita. È un indice euristico:
i parametri vengono dalla letteratura micologica e dall'esperienza dei cercatori, poi sono controllati sui dati
(vedi [verifiche e limiti](VERIFICHE.md)), non stimati con una regressione.

## Unità spaziale

- Griglia H3 a risoluzione 8: esagoni di circa 0,74 km², 25.451 celle di bosco o di prato-pascolo in Piemonte.
- Per ogni cella (`public/data/piemonte/cells.json`): quota, pendenza ed esposizione dal DEM; pH dello strato
  superficiale; composizione del bosco (le classi forestali nei 19 punti campionati della cella); copertura di
  bosco; quota di prato-pascolo.

## Habitat

`habitat = ospiti × pH × quota × copertura × pendenza`, ogni fattore tra 0 e 1.

- **Ospiti** (`hosts`): idoneità di ogni classe forestale come partner micorrizico o come substrato (legno,
  lettiera); `prateria` per le specie dei prati. Le classi sono quelle canoniche di `lib/forest.ts`, ricavate dalle
  21 categorie della Carta forestale 2025. Dove una categoria mette insieme boschi diversi si scende al tipo o alla
  variante, con i codici del manuale IPLA *I tipi forestali del Piemonte*: dalle boscaglie pioniere si staccano
  betuleti, noccioleti e pioppeti di pioppo tremolo, dai querco-carpineti i carpineti (variante a carpino bianco),
  dagli acero-tiglio-frassineti i tiglieti, dai lariceti le cembrete. Le varianti "a X" (X oltre il 75%) contano
  come bosco di X, quelle "con X" restano nel loro tipo. Se una specie non dà un valore a una classe staccata, prende
  quello della classe da cui viene. Il valore della cella è la media sulle classi presenti, pesata per quanti punti
  ne occupano.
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

Il simulatore dei giorni passati usa la rianalisi ERA5 ed ERA5-Land, su una griglia più larga (circa 35 km): le sue
mappe sono meno dettagliate di quella di oggi. Se Open-Meteo non risponde, i giorni passati vengono da NASA POWER e la
previsione da MET Norway, con evapotraspirazione e raffiche stimate; il pannello lo segnala. I particolari sono in
[Come è fatto il codice](SVILUPPO.md).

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
