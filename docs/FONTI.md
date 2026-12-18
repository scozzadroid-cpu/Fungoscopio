# Fonti dei dati

Da dove vengono i dati che usa la mappa, con la licenza di ciascuno. Gli studi usati per tarare il modello sono in
[METODO.md](METODO.md#studi-di-riferimento).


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

I dati generati per il Piemonte stanno in `public/data/piemonte/` e `public/tiles/`; l'elenco delle fonti di ogni
file è anche nel campo `sources` di `public/data/piemonte/cells.json`.
