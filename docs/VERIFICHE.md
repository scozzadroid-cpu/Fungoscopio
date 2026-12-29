# Verifiche e limiti

Come è stato controllato il modello descritto nel [metodo](METODO.md), con quali dati e con quali risultati, e cosa
la mappa non può vedere. I numeri di ogni singola prova sono nel [registro delle prove](PROVE.md).

| Cosa si controlla | Dati | Risultato |
|---|---|---|
| Dove: l'habitat | avvistamenti GBIF in Piemonte | AUC media 0,72 sulle 36 specie con abbastanza avvistamenti (da 0,50 a 0,90) |
| Quando: una valle | Fungometro, Val Sangone, 2025 | Spearman 0,95 su 16 quindicine |
| Quando: la regione | iNaturalist, Piemonte, 2025 e 2026 | correlazione settimanale 0,73 e 0,70 (ottobre 2026) |
| Se un cambio del modello aiuta | SwissFungi, circa 48.000 uscite, 2016–2026 | regola di accettazione, vedi sotto |

## Dove: l'habitat sugli avvistamenti GBIF

L'AUC dice quanto l'indice di habitat distingue le celle con avvistamenti dalle altre: 0,5 è come tirare a sorte, 1 è perfetto.
Per ogni specie si calcola l'AUC presenza/sfondo dell'indice di habitat sulle celle con avvistamenti
(`lib/validation.ts`); il valore compare anche nel pannello della mappa. Sulle 36 specie con avvistamenti in almeno
10 celle la media è 0,723 e la mediana 0,72; 23 specie sono sopra 0,70. Le più basse sono le specie dei prati e
quelle che crescono quasi ovunque (gambesecche 0,50, coprino chiomato 0,52, mazza di tamburo 0,54), per cui il bosco
dice poco; la più alta è *Echinoderma asperum* (0,90). Le specie con 5 avvistamenti o meno in Piemonte sono segnate
(`fewSightings`) e la loro scheda avvisa che la previsione poggia su pochi dati. Il numero di avvistamenti di ogni
specie, mese per mese, è nella [tabella delle specie](https://scozzadroid-cpu.github.io/Fungoscopio/specie.html).

## Dove: le zone conosciute

Riviste, stampa locale e parchi citano 59 zone. Il confronto usa le 49 citate per i porcini e dove la raccolta non è vietata o riservata. Si è
confrontato l'indice di habitat dei porcini, medio entro circa 2 km dal punto della zona, con quello di aree prese a caso nei boschi e prati della
regione:

| Affidabilità delle fonti | Zone | Probabilità di battere un'area a caso |
|---|---|---|
| alta | 6 | 0,78 |
| media | 35 | 0,68 |
| bassa | 8 | 0,49 |

0,50 vorrebbe dire non distinguersi dal caso. Quelle a bassa affidabilità non si distinguono dal caso: per questo non compaiono tra le "Zone conosciute" del pannello. Le
zone alte sono solo 6, e le fonti dicono dove si va a funghi, non quanti se ne trovano.

## Quando: una valle, la Val Sangone

Nella stagione 2025 l'indice medio dei porcini ha seguito i ritrovamenti per quindicina pubblicati dal
[Fungometro di Funghi di Giaveno](https://www.funghidigiaveno.it/fungometro/), con una correlazione di Spearman di
0,95 su 16 quindicine (1 vuol dire che salgono e scendono sempre insieme). È una sola valle e una sola stagione, ed è servita
anche a decidere quali modifiche tenere, quindi non è un controllo indipendente.

## Quando: tutto il Piemonte, con iNaturalist

Osservazioni di funghi su iNaturalist nel 2025 (usate per tarare) e nel 2026 (non usate per scegliere i valori, ma guardate
per decidere se tenere un cambio), contando ogni
settimana le persone che osservano funghi e non le foto. La correlazione settimanale era 0,58 nel 2025 e 0,46 nel 2026; con finestre di pioggia più lunghe è salita a 0,73 e 0,70. Sono misure di
ottobre 2026, fatte prima delle modifiche di dicembre. Un freno per le raffiche di vento portava i valori a 0,76 e 0,80, ma su più anni e sui dati
svizzeri il vantaggio non si è confermato, e il 29 dicembre 2026 è stato tolto ([prove](PROVE.md#meteo-e-modello)). iNaturalist dice quando la
gente trova funghi, non quanti.

## Se un cambio del modello aiuta: i dati svizzeri

SwissFungi: circa 48.000 uscite, anche con specie tossiche, su circa dieci anni (2016–2026). Un cambio del modello
viene accettato solo se migliora in almeno 8 anni su 10, batte un placebo e va nella stessa direzione per
commestibili e tossiche. Gli script e i dati di queste prove non sono in questo repository, perché alcuni dati di
partenza non sono ridistribuibili.

La prova sul vento del 29/12/2026 usa la versione di SwissFungi pubblicata su GBIF (CC BY 4.0), solo aprile–novembre 2016–2025:
41.336 uscite.

## Limiti noti

- I funghi dipendono anche da ciò che i dati non vedono: età e gestione del bosco, micelio, raccolta, microclima.
- La Carta forestale descrive il bosco prevalente; specie legate ad alberi sparsi o a impianti possono sfuggire.
- Il meteo è di modello: in fondovalle e sui crinali può differire dal reale.
- Gli avvistamenti GBIF e iNaturalist dipendono da dove va la gente e da quando osserva: sono una verifica, non una
  misura dell'abbondanza.
- Per molte specie tossiche, allucinogene o rare i parametri meteo sono copiati da specie simili e non tarati.
