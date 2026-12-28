# Fungoscopio

Mappa gratuita del Piemonte che stima, giorno per giorno, dove possono spuntare **71 specie di funghi**.

- **La mappa**: https://fungoscopio.vercel.app (si installa sul telefono come app e funziona anche con poco segnale)
- **Come funziona, prove e fonti**, in pagine facili da sfogliare: https://scozzadroid-cpu.github.io/Fungoscopio/

Fungoscopio è un progetto di ricerca indipendente e senza scopo di lucro. L'indice è sperimentale: dice dove le
condizioni sono favorevoli, non garantisce che i funghi ci siano. Nessun fungo va mangiato perché "lo dice la
mappa": il raccolto va sempre fatto controllare gratis all'ispettorato micologico dell'ASL. In caso di malore dopo
un pasto di funghi: **112** o Centro antiveleni, portando gli avanzi.

## Cosa fa

- **Mappa dell'indice di fruttificazione** su esagoni di circa 0,7 km² (griglia H3, risoluzione 8; 25.451 celle),
  con linea del tempo dai 14 giorni passati ai 7 prossimi, filtri e meteo che si affina avvicinando la mappa. I colori sono quelli
  di un semaforo: rosso spento dove l'indice è scarso, giallo dove è medio, verde dove è alto, verde vivo dove è ottimo.
- **Legenda** di colori e simboli sempre a portata: nella barra in alto su computer, in un pulsante sopra la linea del
  tempo su telefono.
- **Filtri**: indice minimo, habitat delle specie scelte, quota; poi pH, esposizione, pioggia e temperatura. Chi cerca un
  albero preciso sceglie il tipo di bosco tra 27 classi, scrivendo il nome dell'albero, anche dove quel bosco non prevale.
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

```
indice(giorno) = (habitat × stagione × meteo)^0,8
```

Ogni fattore va da 0 a 1. L'esponente 0,8 alza un poco i valori intermedi, per leggere meglio la mappa.

- **Habitat**: idoneità del tipo di bosco (partner micorrizici o legno della specie) o del prato-pascolo, per
  idoneità del pH del suolo, della quota, della copertura e della pendenza.
- **Stagione**: calendario mensile per specie, interpolato giorno per giorno.
- **Meteo**: pioggia di innesco nella finestra di ritardo tipica della specie (con un bonus per il calo di
  temperatura dopo il fronte), pioggia di fondo delle settimane prima, umidità del suolo (bilancio pioggia meno
  evapotraspirazione), temperatura media nella fascia della specie, gelo, caldo e raffiche di vento forti.

Il meteo viene dal modello ItaliaMeteo-ARPAE ICON-2I (2 km) tramite Open-Meteo, su una griglia di 0,125° interpolata
su ogni esagono e corretta per quota ed esposizione. NASA POWER e MET Norway fanno da riserva.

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

Boschi e suolo dalla Regione Piemonte e IPLA (Carta forestale 2025, Carta dei suoli 1:50.000), meteo da Open-Meteo con
il modello ItaliaMeteo-ARPAE ICON-2I (di riserva NASA POWER e MET Norway), avvistamenti da GBIF, foto da Wikimedia Commons. L'elenco completo, con le
licenze, è in [docs/FONTI.md](docs/FONTI.md).

## Avvertenze

L'indice è euristico e sperimentale. Rispetta le regole di raccolta (in Piemonte la L.R. 24/2007: titolo di
raccolta, limiti di peso, orari) e fai sempre controllare i funghi all'ispettorato micologico dell'ASL prima di
mangiarli.
