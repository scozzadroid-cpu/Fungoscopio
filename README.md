# Fungoscopio

Mappa gratuita del Piemonte che stima, giorno per giorno, dove possono spuntare **71 specie di funghi**.

- **La mappa**: https://fungoscopio.vercel.app (si installa sul telefono come app e funziona anche con poco segnale)
- **Come funziona, prove e fonti**, in pagine facili da sfogliare: https://scozzadroid-cpu.github.io/Fungoscopio/

Fungoscopio è un progetto di ricerca indipendente e senza scopo di lucro. L'indice è sperimentale: dice dove le
condizioni sono favorevoli, non garantisce che i funghi ci siano. Nessun fungo va mangiato perché "lo dice la
mappa": il raccolto va sempre fatto controllare gratis all'ispettorato micologico dell'ASL. In caso di malore dopo
un pasto di funghi: **112** o Centro antiveleni, portando gli avanzi.

Come è stata controllata, e quanto sbaglia, è in [verifiche e limiti](docs/VERIFICHE.md).

## Cosa fa

- **Mappa dell'indice di fruttificazione** su esagoni di circa 0,7 km² (griglia H3, risoluzione 8; 25.451 celle),
  con linea del tempo dai 14 giorni passati ai 7 prossimi, filtri e meteo che si affina avvicinando la mappa. I colori sono quelli
  di un semaforo: rosso spento dove l'indice è scarso, giallo dove è medio, verde dove è alto, verde vivo dove è ottimo.
- **Legenda** di colori e simboli sempre a portata: nella barra in alto su computer, in un pulsante sopra la linea del
  tempo su telefono.
- **Filtri**: indice minimo, habitat delle specie scelte, quota; poi pH, esposizione, pioggia e temperatura. Chi cerca un
  albero preciso sceglie il tipo di bosco tra 27 classi (le 21 categorie della Carta forestale, alcune divise per albero), scrivendo il nome dell'albero, anche dove quel bosco non prevale.
- **71 specie**: 29 commestibili, 8 da mangiare solo ben cotte, 2 non commestibili e 32 da riconoscere e lasciare
  nel bosco (8 mortali, 18 tossiche, 6 allucinogene). Icone: teschio per le mortali, cappello da mago per le specie
  con sostanze psicoattive, triangolo per le altre tossiche.
- **Falsi amici**: 70 coppie di sosia a confronto con foto, le prove sul campo in ordine di affidabilità e le
  insidie; carte d'identità di 98 funghi e una chiave passo passo prudente (un carattere che manca non esclude un
  fungo).
- **Funghi tossici**: sindromi e sostanze spiegate (cosa fanno, tempi, effetto della cottura, cure).
- **Carta dei boschi**: la Carta forestale del Piemonte 2025 (21 tipi di bosco) con sopra le zone favorevoli del
  giorno.
- **Pannello essenziale**: specie, zone migliori e legenda in vista, il resto in sezioni da aprire. Il link
  [#completo](https://fungoscopio.vercel.app/#completo) le apre tutte.
- **Zone conosciute**: solo quelle documentate da fonti affidabili per le specie e il mese scelti, e con buone condizioni in
  almeno metà della zona ([come è verificato](docs/VERIFICHE.md)).
- **Colonne 3D**: un pulsante alza ogni cella quanto il suo indice.
- **Confronto tra due specie**: scelta come mappa, dice cella per cella quale delle due ha condizioni migliori nel giorno
  scelto, o se sono simili (meno di 10 punti di differenza), con i km² di ognuna.
- **Simulatore e report**: la mappa com'era in un giorno passato (dal 15/3/2022) e un report da stampare, con i dati
  delle celle in CSV.
- **Scheda della zona**: specie possibili nella cella, meteo, parcheggio pubblico o bordo strada più vicino e
  percorso a piedi.
- Interfaccia in italiano, piemontese e inglese (traduzioni in corso).

Link diretti alle guide: [#falsi-amici](https://fungoscopio.vercel.app/#falsi-amici),
[#prove](https://fungoscopio.vercel.app/#prove), [#chiave](https://fungoscopio.vercel.app/#chiave),
[#funghi-tossici](https://fungoscopio.vercel.app/#funghi-tossici),
[#come-cercarli](https://fungoscopio.vercel.app/#come-cercarli).

## Come funziona, in breve

<picture>
  <source media="(max-width: 600px)" srcset="docs/assets/schema-previsione-stretta.png" width="360" height="860">
  <img src="docs/assets/schema-previsione-larga.png" width="760" height="543" alt="Per ogni esagono, ogni giorno e ogni specie il modello dà tre voti da 0 a 1: al bosco (tipo di bosco, pH del suolo, quota e pendenza), al mese (il calendario della specie) e al meteo (pioggia, temperatura e umidità del suolo delle ultime settimane). I tre voti si moltiplicano nell&#39;indice, che la mappa mostra da 0 a 100.">
</picture>

Da quali fonti arriva ogni dato si vede nello [schema completo](https://scozzadroid-cpu.github.io/Fungoscopio/schema-previsione.html).

```
indice(giorno) = (habitat × stagione × meteo)^0,8
```

Ogni fattore va da 0 a 1. L'esponente 0,8 alza un poco i valori intermedi, per leggere meglio la mappa.

- **Habitat**: quanto il bosco (o il prato) della cella è adatto alla specie, cioè se ci sono gli alberi con cui vive in simbiosi o il legno su
  cui cresce; poi pH del suolo, quota, copertura e pendenza.
- **Stagione**: un calendario mese per mese per ogni specie.
- **Meteo**: la pioggia che fa partire i funghi, che ogni specie segue con un suo ritardo (con un bonus se dopo la perturbazione la temperatura
  cala), la pioggia delle settimane prima, l'umidità del suolo stimata da pioggia ed evaporazione, la temperatura media, il gelo e il caldo.

Il meteo viene dal modello ItaliaMeteo-ARPAE ICON-2I (2 km) tramite Open-Meteo, letto su una griglia di punti ogni 10–14 km (0,125°), portato su ogni
esagono e corretto per quota ed esposizione.

Per chi fa ricerca (le stesse pagine si leggono più comodamente su
[scozzadroid-cpu.github.io/Fungoscopio](https://scozzadroid-cpu.github.io/Fungoscopio/)):

| Documento | Contenuto |
|---|---|
| [Il modello](docs/METODO.md) | habitat, stagione e meteo passo per passo, con gli studi usati per tararlo |
| [Le specie](https://scozzadroid-cpu.github.io/Fungoscopio/specie.html) | le 71 specie con calendario, avvistamenti GBIF per mese, boschi, quota e pH ([CSV](docs/dati/specie.csv)) |
| [Verifiche e limiti](docs/VERIFICHE.md) | i controlli su GBIF, iNaturalist, Val Sangone e SwissFungi, e cosa la mappa non vede |
| [Prove fatte](docs/PROVE.md) | ogni modifica provata, con i numeri: cosa è entrato nel modello, cosa no e perché |
| [Dati e fonti](docs/FONTI.md) | boschi, suolo, meteo, avvistamenti e foto, con le licenze, e i file di dati |
| [Zone di raccolta](docs/zone-di-raccolta.md) | le 59 zone citate in rete, con specie, affidabilità e fonte |
| [Come è fatto il codice](docs/SVILUPPO.md) | file principali, dati, come aggiungere una specie o una regione |

## Provarlo in locale

Serve Node.js 20.9 o più recente. Gli script che rigenerano i dati (`npm run data`, tessere dei boschi, tabella delle
specie) chiedono Node.js 22.18 o più recente; su Linux `npm run data` usa anche `unzip` (o `bsdtar`).

```bash
npm install
npm run dev           # http://localhost:3000
npm run data          # facoltativo, Node.js 22.18+: rigenera i dati del Piemonte (~10–20 minuti la prima volta)
```

I dati generati (`public/data/`, `public/tiles/`, `data/`) sono già nel repository, quindi `npm run data` serve solo
per rigenerarli; i download della pipeline restano in `.cache/`, fuori da git. Senza chiave si usa l'API gratuita di
Open-Meteo, valida solo per uso non commerciale (variabile facoltativa `OPEN_METEO_API_KEY` per il piano
commerciale).

Tecnologie: Next.js 16 (App Router), React 19, TypeScript, MapLibre GL 5, h3-js.

## Fonti dei dati

Boschi e suolo dalla Regione Piemonte e IPLA (Carta forestale 2025, Carte dei suoli 1:50.000 e 1:250.000), meteo da Open-Meteo con
il modello ItaliaMeteo-ARPAE ICON-2I (di riserva NASA POWER e MET Norway), avvistamenti da GBIF, foto da Wikimedia Commons. L'elenco completo, con le
licenze, è in [docs/FONTI.md](docs/FONTI.md).

## Avvertenze

L'indice è euristico e sperimentale. Rispetta le regole di raccolta (in Piemonte la L.R. 24/2007: titolo di
raccolta, limiti di peso, orari) e fai sempre controllare i funghi all'ispettorato micologico dell'ASL prima di
mangiarli.
