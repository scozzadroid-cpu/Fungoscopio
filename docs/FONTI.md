# Dati e fonti

Da dove vengono i dati che usa la mappa, con la licenza di ciascuno, e quali file si possono scaricare. Gli studi
usati per tarare il modello sono nel [metodo](METODO.md#studi-di-riferimento).

## Le fonti

- Boschi: [Carta forestale del Piemonte ed. 2025](https://www.geoportale.piemonte.it/geonetwork/srv/ita/catalog.search#/metadata/r_piemon:130b499f-3e2d-4388-8cf0-66892cd7ee25),
  Regione Piemonte e IPLA (CC BY 4.0)
- Suolo: [Carta dei suoli 1:50.000](https://www.geoportale.piemonte.it/geonetwork/srv/ita/catalog.search#/search?any=carta%20dei%20suoli),
  reazione (pH) dello strato superficiale, Regione Piemonte e IPLA; dove manca, Carta dei suoli
  1:250.000 con il pH delle [schede dei sottogruppi](https://suolo.ipla.org/s_sottogruppi.php) di IPLA; dove mancano entrambe, pH 0–10 cm di
  [OpenLandMap](https://doi.org/10.5281/zenodo.2525664) a 250 m (Hengl et al., CC BY-SA 4.0), ricalibrato
- Prati e pascoli: [ESA WorldCover 2021 v200](https://esa-worldcover.org/) (CC BY 4.0)
- Rilievo: [Terrain Tiles su AWS Open Data](https://registry.opendata.aws/terrain-tiles/)
- Meteo: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0) con il modello
  [ItaliaMeteo-ARPAE ICON-2I](https://open-meteo.com/en/docs/italia-meteo-arpae-api); i giorni passati dalla
  Historical Forecast API; il simulatore dall'archivio storico (ERA5, ERA5-Land)
- Meteo di riserva, quando Open-Meteo non risponde: [NASA POWER](https://power.larc.nasa.gov/) (MERRA-2, GPM IMERG;
  dati pubblici della NASA) per i giorni passati e [MET Norway Locationforecast](https://api.met.no/) (CC BY 4.0) per
  la previsione
- Avvistamenti: [GBIF](https://www.gbif.org/) (licenze dei singoli dataset)
- Solo per le verifiche del modello: [iNaturalist](https://www.inaturalist.org/) (licenze scelte dai singoli autori),
  [SwissFungi](https://doi.org/10.16904/envidat.136) (su GBIF, CC BY 4.0), il
  [Fungometro di Funghi di Giaveno](https://www.funghidigiaveno.it/fungometro/), i giorni di föhn dei rapporti mensili di
  [Arpa Piemonte](https://www.arpa.piemonte.it/)
- Confini: [openpolis/geojson-italy](https://github.com/openpolis/geojson-italy) (CC BY 4.0)
- Commestibilità e tossicità: Regione Piemonte, *Guida ragionata alla commestibilità dei funghi* (Sitta et al.,
  2021), dati regionali sulle intossicazioni e sull'attività degli ispettorati micologici; per l'agarico equestre
  l'[ordinanza del Ministero della Salute del 20 agosto 2002](https://faolex.fao.org/docs/pdf/ita33078.pdf)
- Raccolta degli allucinogeni: DPR 309/1990, tabella I nel testo del
  [D.L. 36/2014](https://antidroga.interno.gov.it/wp-content/uploads/2019/05/D.L.-20-marzo-2014-n.-36.pdf) (psilocibina, psilocina e
  i funghi dei generi *Stropharia*, *Conocybe* e *Psilocybe*); per il titolo di raccolta la
  [L.R. 24/2007](http://arianna.cr.piemonte.it/iterlegcoordweb/dettaglioLegge.do?urnLegge=urn:nir:regione.piemonte:legge:2007-12-17;24@2024-04-05)
- Caratteri dei sosia aggiunti il 22/12/2026: [boletales.com](https://boletales.com/),
  [MushroomExpert](https://www.mushroomexpert.com/), [First Nature](https://www.first-nature.com/fungi/),
  [Beaty Biodiversity Museum](https://explore.beatymuseum.ubc.ca/mushroomsup/A_phalloides.html) per l'uovo di
  tignosa verdognola scambiato per vescia, consulenti micologici della
  [Sassonia sud-occidentale](https://landkreis-zwickau.de/uploads/formulare/ZA4Stubbenpilze_1691.pdf) e
  [VAPKO](https://www.vapko.ch/phocadownload/public/FR/A-Z/confusions.pdf) per i funghi a cespi del legno
- Foto: [Wikimedia Commons](https://commons.wikimedia.org/), con autore e licenza accanto a ogni foto
  (`lib/lookalike-photos.json`)
- Mappa di base: © [CARTO](https://carto.com/attribution/), © contributori
  [OpenStreetMap](https://www.openstreetmap.org/copyright); [OpenFreeMap](https://openfreemap.org/) di riserva;
  satellite [EOX Sentinel-2 cloudless 2020](https://s2maps.eu) (CC BY-NC-SA 4.0); topografica
  [OpenTopoMap](https://opentopomap.org) (CC BY-SA)
- Luoghi e percorsi: [Photon](https://photon.komoot.io/) e Open-Meteo Geocoding (GeoNames) per la ricerca, Open-Meteo
  Elevation per la quota, parcheggi di OpenStreetMap (ODbL) via Overpass, bordo strada da
  [OSRM](https://project-osrm.org/)

## I file di dati

Si scaricano tutti dal [repository](https://github.com/scozzadroid-cpu/Fungoscopio). L'elenco delle fonti di ogni
file è anche nel campo `sources` di `public/data/piemonte/cells.json`.

| File | Cosa contiene |
|---|---|
| [`docs/dati/specie.csv`](dati/specie.csv) | le 71 specie: commestibilità, calendario del modello, avvistamenti GBIF per mese, boschi, quota e pH (la stessa [tabella delle specie](https://scozzadroid-cpu.github.io/Fungoscopio/specie.html)) |
| `public/data/piemonte/cells.json` | le 25.451 celle H3: quota, pendenza, esposizione, pH, composizione del bosco per classe forestale, copertura |
| `public/data/piemonte/sightings.json` | gli avvistamenti GBIF usati per le verifiche: longitudine, latitudine, specie, anno, mese |
| `public/data/piemonte/zones.json` | le 59 zone di raccolta citate in rete, con specie, affidabilità, fonte e regole locali ([elenco da leggere](zone-di-raccolta.md)) |
| `public/data/piemonte/parking.json` | i parcheggi pubblici da OpenStreetMap |
| `public/data/piemonte/boundary.geojson` | il confine della regione |
| `public/tiles/` | le tessere della Carta forestale per la mappa |
