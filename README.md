# Fungoscopio

Mappa gratuita del Piemonte che stima, giorno per giorno, dove possono spuntare **71 specie di funghi**.

Sito: **https://fungoscopio.vercel.app** (si installa sul telefono come app e funziona anche con poco segnale).

Fungoscopio è un progetto di ricerca indipendente e senza scopo di lucro. L'indice è sperimentale: dice dove le
condizioni sono favorevoli, non garantisce che i funghi ci siano. Nessun fungo va mangiato perché "lo dice la
mappa": il raccolto va sempre fatto controllare gratis all'ispettorato micologico dell'ASL. In caso di malore dopo
un pasto di funghi: **112** o Centro antiveleni, portando gli avanzi.

## Cosa fa

- **Mappa dell'indice di fruttificazione** su esagoni di circa 0,7 km² (griglia H3, risoluzione 8; 25.451 celle),
  dai 60 giorni passati ai 7 prossimi, con linea del tempo, filtri e meteo di dettaglio della zona.
- **71 specie**: 30 commestibili, 7 da mangiare solo ben cotte, 2 non commestibili e 32 da riconoscere e lasciare
  nel bosco (7 mortali, 19 tossiche, 6 allucinogene). Icone: teschio per le mortali, cappello da mago per le specie
  con sostanze psicoattive, triangolo per le altre tossiche.
- **Falsi amici**: 62 coppie di sosia a confronto con foto, le prove sul campo in ordine di affidabilità e le
  insidie; carte d'identità di 87 funghi e una chiave passo passo prudente (un carattere che manca non esclude un
  fungo).
- **Funghi tossici**: sindromi e sostanze spiegate (cosa fanno, tempi, effetto della cottura, cure).
- **Carta dei boschi**: la Carta forestale del Piemonte 2025 (21 tipi di bosco) con sopra le zone favorevoli del
  giorno.
- **Scheda della zona**: specie possibili nella cella, meteo, parcheggio pubblico o bordo strada più vicino e
  percorso a piedi.
- Interfaccia in italiano, piemontese e inglese (traduzioni in corso).

Link diretti alle guide: [#falsi-amici](https://fungoscopio.vercel.app/#falsi-amici),
[#prove](https://fungoscopio.vercel.app/#prove), [#chiave](https://fungoscopio.vercel.app/#chiave),
[#funghi-tossici](https://fungoscopio.vercel.app/#funghi-tossici),
[#come-cercarli](https://fungoscopio.vercel.app/#come-cercarli).

## Come funziona, in breve

```
indice(giorno) = habitat × stagione × meteo
```

- **Habitat**: idoneità del tipo di bosco (partner micorrizici o legno della specie) o del prato-pascolo, per
  idoneità del pH del suolo, della quota, della copertura e della pendenza.
- **Stagione**: calendario mensile per specie, interpolato giorno per giorno.
- **Meteo**: pioggia di innesco nella finestra di ritardo tipica della specie (con un bonus per il calo di
  temperatura dopo il fronte), pioggia di fondo delle settimane prima, umidità del suolo (bilancio pioggia meno
  evapotraspirazione), temperatura media nella fascia della specie, gelo, caldo e raffiche di vento forti.

Il meteo viene dal modello ItaliaMeteo-ARPAE ICON-2I (2 km) tramite Open-Meteo, su una griglia di 0,125° interpolata
su ogni esagono e corretta per quota ed esposizione.

Documentazione per chi fa ricerca:

| Documento | Contenuto |
|---|---|
| [docs/METODO.md](docs/METODO.md) | il modello passo per passo, i dati, come è stato verificato e i limiti |
| [docs/PROVE.md](docs/PROVE.md) | registro delle prove fatte: cosa è entrato nel modello, cosa no e perché, con i numeri |
| [docs/SVILUPPO.md](docs/SVILUPPO.md) | struttura del codice, pipeline dei dati, come aggiungere una specie o una regione |
| [data/piemonte/zone-candidate-2026-10-22.md](data/piemonte/zone-candidate-2026-10-22.md) | ricerca sulle zone di raccolta citate in rete, con le fonti |

## Provarlo in locale

Serve Node.js 20.9 o più recente.

```bash
npm install
npm run dev           # http://localhost:3000
npm run data          # facoltativo: rigenera i dati del Piemonte (~10–20 minuti la prima volta)
```

I dati generati (`public/data/`, `public/tiles/`, `data/`) sono già nel repository, quindi `npm run data` serve solo
per rigenerarli; i download della pipeline restano in `.cache/`, fuori da git. Senza chiave si usa l'API gratuita di
Open-Meteo, valida solo per uso non commerciale (variabile facoltativa `OPEN_METEO_API_KEY` per il piano
commerciale).

Tecnologie: Next.js 16 (App Router), React 19, TypeScript, MapLibre GL 5, h3-js.

## Fonti dei dati

- Boschi: [Carta forestale del Piemonte ed. 2025](https://www.geoportale.piemonte.it/geonetwork/srv/ita/catalog.search#/metadata/r_piemon:130b499f-3e2d-4388-8cf0-66892cd7ee25),
  Regione Piemonte e IPLA (CC BY 4.0)
- Suolo: [Carta dei suoli 1:50.000](https://www.geoportale.piemonte.it/geonetwork/srv/ita/catalog.search#/search?any=carta%20dei%20suoli),
  reazione del topsoil, Regione Piemonte e IPLA; dove manca, pH 0–10 cm di
  [OpenLandMap](https://doi.org/10.5281/zenodo.2525664) a 250 m (Hengl et al., CC BY-SA 4.0), ricalibrato
- Prati e pascoli: [ESA WorldCover 2021 v200](https://esa-worldcover.org/) (CC BY 4.0)
- Rilievo: [Terrain Tiles su AWS Open Data](https://registry.opendata.aws/terrain-tiles/)
- Meteo: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0) con il modello
  [ItaliaMeteo-ARPAE ICON-2I](https://open-meteo.com/en/docs/italia-meteo-arpae-api); i giorni passati dalla
  Historical Forecast API
- Avvistamenti: [GBIF](https://www.gbif.org/) (licenze dei singoli dataset)
- Confini: [openpolis/geojson-italy](https://github.com/openpolis/geojson-italy) (CC BY 4.0)
- Commestibilità e tossicità: Regione Piemonte, *Guida ragionata alla commestibilità dei funghi* (Sitta et al.,
  2021), dati regionali sulle intossicazioni e sull'attività degli ispettorati micologici
- Foto: [Wikimedia Commons](https://commons.wikimedia.org/), con autore e licenza accanto a ogni foto
  (`lib/lookalike-photos.json`)
- Mappa di base: © [CARTO](https://carto.com/attributions), © contributori
  [OpenStreetMap](https://www.openstreetmap.org/copyright); [OpenFreeMap](https://openfreemap.org/) di riserva;
  satellite [EOX Sentinel-2 cloudless 2020](https://s2maps.eu) (CC BY-NC-SA 4.0); topografica
  [OpenTopoMap](https://opentopomap.org) (CC BY-SA)
- Luoghi e percorsi: [Photon](https://photon.komoot.io/) e Open-Meteo Geocoding (GeoNames) per la ricerca, Open-Meteo
  Elevation per la quota, parcheggi di OpenStreetMap (ODbL) via Overpass, bordo strada da
  [OSRM](https://project-osrm.org/)

Gli studi usati per tarare il modello sono in [docs/METODO.md](docs/METODO.md) e nella pagina "Come funziona" del
sito.

## Avvertenze

L'indice è euristico e sperimentale. Rispetta le regole di raccolta (in Piemonte la L.R. 24/2007: titolo di
raccolta, limiti di peso, orari) e fai sempre controllare i funghi all'ispettorato micologico dell'ASL prima di
mangiarli.
