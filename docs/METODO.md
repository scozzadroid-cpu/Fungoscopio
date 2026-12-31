# Metodo

Come Fungoscopio calcola l'indice di fruttificazione e con quali dati. I parametri di ogni specie sono nella
[tabella delle specie](https://scozzadroid-cpu.github.io/Fungoscopio/specie.html); come è stato controllato il modello e cosa non può vedere è in
[verifiche e limiti](VERIFICHE.md); le prove fatte una per una, con i numeri, sono nel
[registro delle prove](PROVE.md).

## In parole semplici

Il Piemonte è diviso in esagoni di circa 0,7 km², chiamati celle. Per ogni cella, ogni giorno e ogni specie il modello si fa tre domande: qui
c'è il bosco giusto? È il mese giusto? Nelle ultime settimane pioggia e temperatura sono state quelle giuste? A ogni risposta dà un voto da 0 a 1
e moltiplica i tre voti: se uno è vicino a zero, anche il risultato lo è. L'indice dice quanto le condizioni sono favorevoli, non se i funghi
ci sono.

<picture>
  <source media="(max-width: 600px)" srcset="assets/schema-previsione-stretta.png" width="360" height="860">
  <img src="assets/schema-previsione-larga.png" width="760" height="543" alt="Per ogni esagono, ogni giorno e ogni specie il modello dà tre voti da 0 a 1: al bosco (tipo di bosco, pH del suolo, quota e pendenza), al mese (il calendario della specie) e al meteo (pioggia, temperatura e umidità del suolo delle ultime settimane). I tre voti si moltiplicano nell&#39;indice, che la mappa mostra da 0 a 100.">
</picture>

Lo [schema completo](https://scozzadroid-cpu.github.io/Fungoscopio/schema-previsione.html) mostra anche da quali fonti arriva ogni dato; si legge meglio su uno schermo grande.

## In una riga

```
indice(cella, giorno, specie) =
  ( habitat(cella, specie)
  × stagione(giorno, specie)
  × meteo(cella, giorno, specie) )^0,8
```

I tre fattori vanno da 0 a 1. Il prodotto è elevato a 0,8 (`toIndex` in `lib/model.ts`): l'ordine delle celle non cambia,
ma i valori intermedi salgono un poco e la mappa si legge meglio. La stessa trasformazione vale per il livello
dell'habitat, che mostra solo il primo fattore.

La mappa mostra, per ogni cella, il massimo sull'insieme delle specie scelte. L'indice va da 0 a 1 ed è diviso in
classi: scarsa (sotto 0,15), bassa (da 0,15), media (da 0,35), alta (da 0,55) e ottima (da 0,75).
Le soglie valgono dopo l'esponente: sul prodotto dei tre fattori corrispondono a circa 0,09, 0,27, 0,47 e 0,70.
La mappa mostra l'indice moltiplicato per 100, da 0 a 100; non è una percentuale di riuscita. È un indice euristico:
i parametri vengono dalla letteratura micologica e dall'esperienza dei cercatori, poi sono controllati sui dati
(vedi [verifiche e limiti](VERIFICHE.md)), non stimati con una regressione.

## Unità spaziale

- Griglia H3 (una griglia di esagoni di uso comune) a risoluzione 8: esagoni di circa 0,74 km², 25.451 celle di bosco o di prato-pascolo in Piemonte.
- Per ogni cella (`public/data/piemonte/cells.json`): quota, pendenza ed esposizione dal modello digitale del terreno (DEM); pH dello strato
  superficiale; composizione del bosco (le classi forestali nei 19 punti campionati della cella); copertura di
  bosco; percentuale di prato-pascolo.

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
- **Quota**: trapezio `[min, ottimo-min, ottimo-max, max]` per specie: 1 nel tratto piano, 0 fuori da min–max, e in mezzo sale o
  scende in linea retta.
- **pH**: trapezio dello stesso tipo, ma il fattore va da 0,15 a 1 (`0,15 + 0,85 × trapezio`). Il pH delle carte è
  incerto, quindi da solo non azzera mai una cella.
- **Copertura**: da 0,55 a 1, pieno quando il bosco (o il prato, per le specie dei prati) occupa almeno il 60% della
  cella, perché anche i margini sono produttivi. Per le specie che crescono sia nel bosco sia nei prati vale l'ambiente
  che rende di più.
- **Pendenza**: 1 fino a 25°, poi cala fino a 0,45 dai 45° in su.
- **Suolo**: classi di reazione (il pH) dello strato superficiale della Carta dei suoli 1:50.000 (Regione Piemonte e IPLA) dove esiste,
  convertite nel valore centrale della classe (A 4,2 … G 8,7). Dove manca (13.869 celle su 25.451) si usa la Carta dei suoli 1:250.000, che per ogni zona dà fino a
  6 tipi di suolo con le percentuali: il pH è la media pesata della reazione scritta nelle schede di IPLA. È una carta meno fine,
  quindi due boschi vicini possono avere lo stesso valore. Nelle 632 celle senza nessuna delle due resta il pH 0–10 cm di OpenLandMap a 250 m,
  ricalibrato perché, addestrato soprattutto su suoli agrari, sovrastima il pH dei suoli forestali.

## Stagione

Un peso per mese (gennaio–dicembre) per specie, interpolato giorno per giorno. Dove i dati del Piemonte sono pochi,
calendari e fasce di quota vengono dai ritrovamenti SwissFungi pesati sullo sforzo di campionamento (quanti
ritrovamenti in un mese rispetto a tutti i ritrovamenti di quel mese).

## Meteo

Dati giornalieri dal modello ItaliaMeteo-ARPAE ICON-2I (2 km) tramite Open-Meteo, per i 60 giorni passati
(Historical Forecast API) e i primi giorni di previsione; dopo, il miglior modello disponibile. I due modelli sono
fusi valore per valore. Variabili: pioggia, temperatura minima, media e massima, evapotraspirazione di riferimento;
si scarica anche la raffica massima, che però non entra nell'indice.

Il simulatore dei giorni passati usa la rianalisi ERA5 ed ERA5-Land, su una griglia più larga (circa 35 km): le sue
mappe sono meno dettagliate di quella di oggi. Se Open-Meteo non risponde, i giorni passati vengono da NASA POWER e la
previsione da MET Norway, con evapotraspirazione e raffiche stimate; il pannello lo segnala. I particolari sono in
[Come è fatto il codice](SVILUPPO.md).

Il fattore meteo si calcola così:

```
meteo   = pioggia × (0,3 + 0,7 × umidità del suolo) × temperatura × gelo × caldo
pioggia = 0,6 × innesco + 0,5 × pioggia di fondo   (al massimo 1)
```

- **Griglia e correzioni**: nodi ogni 0,125°, interpolazione bilineare sulle celle; temperatura corretta per la quota
  (−0,65 °C ogni 100 m) e per l'esposizione (fino a circa +1,5 °C sui versanti ripidi a sud e −1,5 °C su
  quelli a nord). Avvicinando la
  mappa i nodi della zona diventano più fitti: passo dimezzato, poi un quarto (circa 3 km).
- **Innesco** (`rain`, `lag`): pioggia cumulata su 3 giorni dentro la finestra di ritardo della specie
  (`lag.min`, `lag.peak`, `lag.max`: per esempio 8–30 giorni per il porcino), con un bonus se dopo la perturbazione la
  temperatura cala (`shock`).
- **Pioggia di fondo** (`cumulative`): millimetri e giorni piovosi (≥ 1 mm) nelle settimane prima, esclusi gli ultimi
  3 giorni.
- **Umidità del suolo**: una riserva d'acqua di al massimo 60 mm (`BUCKET_MAX`), come un secchio che si riempie con la pioggia e si svuota con
  l'evapotraspirazione, meno sui versanti a nord. Conta la media degli ultimi 3 giorni; un suolo secco lascia il 30%
  del valore.
- **Temperatura** (`temp`, `tempDays`): media dell'aria sui giorni della specie (10–20), dentro un trapezio; freni per
  il gelo degli ultimi 4 giorni (sotto 1,5 °C di minima il fattore scende a 0,65, sotto −1 °C a 0,3, meno per le specie che
  resistono al freddo, `frostSensitivity`) e per il caldo degli ultimi 7: se la massima supera `heatLimit`
  il fattore meteo si dimezza, da 2 °C prima scende del 20%.
- **Durata** (`persistence`): per le specie i cui funghi durano di più, una pioggia continua a contare anche dopo il ritardo di picco.

Il vento non entra nell'indice. Fino al 29 dicembre 2026 c'era un freno per le raffiche oltre 40 km/h, tolto perché su più anni e sui dati
svizzeri non migliorava la previsione; anche distinguere il föhn o la temperatura delle raffiche non ha dato un miglioramento dimostrabile
([prove](PROVE.md#meteo-e-modello)).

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

Nel modello il picco del porcino è a 14 giorni, prima del mese indicato da Karavani: nei dati svizzeri, per le specie commestibili, conta di più la
pioggia di 14–20 giorni prima ([prove](PROVE.md#meteo-e-modello)). La pioggia delle settimane precedenti entra con la pioggia di fondo.

Usati per commestibilità e tossicità: Regione Piemonte, *Guida ragionata alla commestibilità dei funghi* (Sitta et
al., 2021); rapporti regionali sulle intossicazioni (MTA) e sull'attività degli ispettorati micologici; Centri
antiveleni di Milano e Pavia; Tox Info Suisse.

Altri studi letti ma non usati per tarare, con i link, sono nella scheda «Come funziona» della
[mappa](https://fungoscopio.vercel.app).
