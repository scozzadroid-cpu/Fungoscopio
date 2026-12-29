"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "it" | "pi" | "en";
export const LANGS: { id: Lang; code: string; name: string }[] = [
  { id: "it", code: "IT", name: "Italiano" },
  { id: "pi", code: "PI", name: "Piemontèis" },
  { id: "en", code: "EN", name: "English" },
];

const KEY = "fungoscopio-lang";
/** Uguale a `metadata.title` in app/layout.tsx. */
const PAGE_TITLE = "Fungoscopio · Previsioni per i funghi in Piemonte";

/**
 * Traduzioni: la chiave è il testo italiano, così il codice resta leggibile e ciò che non è ancora tradotto
 * resta in italiano (il default). `{nome}` sono segnaposto riempiti da `t(testo, { nome })`.
 * Le voci `pi` marcate da rivedere non sono ancora controllate da un madrelingua; dove manca `pi`, resta l'italiano.
 */
const DICT: Record<string, { pi?: string; en: string }> = {
  [PAGE_TITLE]: { pi: "Fungoscopio · Previsions për ij fonc an Piemont", en: "Fungoscopio · Mushroom forecasts for Piedmont" },
  // simulatore dei giorni passati e report
  "Simulatore e report": { en: "Simulator and reports" },
  "giorno passato": { en: "past day" },
  "Il meteo dei giorni passati è più grezzo di quello di oggi (un punto ogni 35 km circa): guarda le zone, non la singola cella.": {
    en: "Weather for past days is coarser than today's (one point every 35 km or so): look at areas, not at a single cell.",
  },
  "Scegli un giorno passato: la mappa mostra la previsione ricalcolata con il meteo di allora.": {
    en: "Pick a past day: the map shows the forecast recomputed with the weather of that time.",
  },
  "Scarico il meteo del {d}…": { en: "Downloading the weather for {d}…" },
  "Meteo di quel giorno non disponibile: riprova tra un minuto.": { en: "Weather for that day is not available: try again in a minute." },
  "Mappa al {d}, con il meteo di allora": { en: "Map as of {d}, with the weather at the time" },
  "Torna a oggi": { en: "Back to today" },
  "Scarica il report": { en: "Download the report" },
  "Pagina da leggere, stampare o salvare in PDF: superficie favorevole, pioggia, zone note": {
    en: "A page to read, print or save as PDF (in Italian): favourable area, rain, known spots",
  },
  "Dati delle celle (CSV)": { en: "Cell data (CSV)" },
  "L'indice di ogni cella per ogni giorno della linea del tempo": { en: "The index of every cell for every day of the timeline" },
  "giorno simulato": { en: "simulated day" },
  "{n} gg dopo": { en: "{n} days later" },
  "{n} gg prima": { en: "{n} days earlier" },
  // barra in alto e guide
  "Come cercarli": { pi: "Coma serché ij fonc", en: "How to find them" },
  Cercarli: { pi: "Serché", en: "Finding" },
  "Falsi amici": { pi: "Fàuss amis", en: "Lookalikes" },
  "Funghi tossici": { pi: "Fonc velenos", en: "Toxic mushrooms" },
  Tossici: { pi: "Velenos", en: "Toxic" },
  "Come funziona": { pi: "Coma a funsiona", en: "How it works" },
  Info: { pi: "Anformassion", en: "Info" },
  " · fonti · regole": { pi: " · fonti · règole", en: " · sources · rules" },
  Legenda: { pi: "Legenda", en: "Legend" },
  "Legenda di colori e simboli": { pi: "Legenda ëd color e sìmboj", en: "Legend of colours and symbols" },
  "Mostra la legenda di colori e simboli": { pi: "Mostra la legenda ëd color e sìmboj", en: "Show the legend of colours and symbols" },
  "Nascondi la legenda": { pi: "Ascond la legenda", en: "Hide the legend" },
  Boschi: { pi: "Bòsch", en: "Forests" },
  "Tipi di bosco": { pi: "Sòrt ëd bòsch", en: "Forest types" },
  "Tipi di bosco: castagno, faggio, querce, abeti, larici…": {
    pi: "Sòrt ëd bòsch: castagné, fò, rovre, avèt, làris…",
    en: "Forest types: chestnut, beech, oaks, firs, larches…",
  },
  "Torna alla mappa di prima": { pi: "Torna a la carta ëd prima", en: "Back to the previous map" },
  "Schermo intero": { pi: "Schermo antregh", en: "Full screen" },
  Schermo: { pi: "Schermo", en: "Screen" },
  Esci: { pi: "Fòra", en: "Exit" },
  "Esci dallo schermo intero": { pi: "Fòra dal schermo antregh", en: "Exit full screen" },
  "Solo mappa": { pi: "Mach la carta", en: "Map only" },
  Mappa: { pi: "Carta", en: "Map" },
  Pannelli: { pi: "Panel", en: "Panels" },
  "Mostra pannelli": { pi: "Mostra ij panel", en: "Show panels" },
  "Mostra i pannelli": { pi: "Mostra ij panel", en: "Show panels" },
  "Mostra i pannelli (H)": { pi: "Mostra ij panel (H)", en: "Show panels (H)" },
  "Nascondi tutti i pannelli": { pi: "Ascond tuti ij panel", en: "Hide all panels" },
  "Nascondi tutti i pannelli (H)": { pi: "Ascond tuti ij panel (H)", en: "Hide all panels (H)" },
  "Guide e vista": { pi: "Guide e vista", en: "Guides and view" },
  Guide: { pi: "Guide", en: "Guides" },
  "Guide: come cercarli, falsi amici, funghi tossici, come funziona": {
    pi: "Guide: coma serché ij fonc, fàuss amis, fonc velenos, coma a funsiona",
    en: "Guides: how to find them, lookalikes, toxic mushrooms, how it works",
  },
  Lingua: { pi: "Lenga", en: "Language" },
  "Cambia lingua": { pi: "Cambia lenga", en: "Change language" },

  // pannello: specie, mappa, opzioni
  Specie: { pi: "Specie", en: "Species" },
  "Scheda della specie": { pi: "Scheda dla specie", en: "Species profile" },
  "Controlli della mappa": { pi: "Comandi dla carta", en: "Map controls" },
  "Espandi il pannello": { pi: "Slarga ël panel", en: "Expand the panel" },
  "Riduci il pannello": { pi: "Strenz ël panel", en: "Collapse the panel" },
  Espandi: { pi: "Slarga", en: "Expand" },
  Riduci: { pi: "Strenz", en: "Collapse" },
  "Nascondi il pannello": { pi: "Ascond ël panel", en: "Hide the panel" },
  "Nascondi (H nasconde tutti i pannelli)": { en: "Hide (H hides all panels)" },
  Opacità: { en: "Opacity" },
  "Opacità del livello": { en: "Layer opacity" },
  Filtri: { en: "Filters" },
  attivo: { en: "active" },
  attivi: { en: "active" },
  Sovrapposizioni: { en: "Overlays" },
  "Avvistamenti GBIF": { en: "GBIF sightings" },
  "Zone note dei cercatori": { en: "Known foraging areas" },
  Vista: { en: "View" },
  Sfondo: { en: "Background" },
  "Rilievo 3D": { en: "3D terrain" },
  "Colonne 3D": { en: "3D columns" },
  Scura: { en: "Dark" },
  "fa risaltare i dati": { en: "makes the data stand out" },
  Satellite: { en: "Satellite" },
  "Sentinel-2: boschi e radure": { en: "Sentinel-2: forests and clearings" },
  Topografica: { en: "Topographic" },
  "OpenTopoMap: sentieri e curve": { en: "OpenTopoMap: trails and contours" },
  Funghi: { pi: "Fonc", en: "Mushrooms" },
  Meteo: { en: "Weather" },
  Territorio: { en: "Land" },
  "in attesa del meteo": { en: "waiting for weather" },
  "cambia col giorno": { en: "changes with the day" },
  "dato fisso": { en: "fixed data" },
  "Quanto l'indice di habitat distingue le celle con avvistamenti GBIF dalle altre celle dello stesso ambiente, bosco o prato (0,5 = come il caso, 1 = perfetto).":
    {
      en: "How well the habitat index tells cells with GBIF sightings apart from other cells in the same environment, forest or meadow (0.5 = chance, 1 = perfect).",
    },
  buona: { en: "good" },
  discreta: { en: "fair" },
  modesta: { en: "modest" },
  "affidabilità {q}: verifica dell'habitat su {n} celle con avvistamenti": { en: "{q} reliability: habitat check on {n} cells with sightings" },
  "inizio previsione": { en: "forecast starts" },
  "Indice sperimentale su {n} celle di bosco e di prato: non garantisce i funghi. Fai controllare il raccolto all'ispettorato micologico ASL.":
    {
      en: "Experimental index on {n} forest and meadow cells: it does not guarantee mushrooms. Have your harvest checked by the ASL mycology inspectorate.",
    },

  // stato del meteo e meteo preciso da vicino
  "Scarico pioggia e temperature…": { en: "Downloading rain and temperatures…" },
  "Calcolo la previsione…": { en: "Computing the forecast…" },
  "Condizioni scarse in tutte le zone note.": { en: "Poor conditions in all the known areas." },
  "Condizioni scarse ovunque, anche nei prossimi giorni.": { en: "Poor conditions everywhere, in the coming days too." },
  "Periodo migliore: {m}.": { en: "Best period: {m}." },
  "Meglio {d}": { en: "Better on {d}" },
  "Prova: {s}": { en: "Try: {s}" },
  "Meteo non disponibile: mostro solo l'habitat.": { en: "Weather unavailable: showing habitat only." },
  "Meteo Open-Meteo": { en: "Open-Meteo weather" },
  "Meteo generico, sto affinando…": { en: "Rough weather, refining…" },
  "La mappa usa un meteo più generico (un punto ogni 35 km circa) finché arriva quello preciso.": {
    en: "The map uses rougher weather (one point every 35 km or so) until the precise one arrives.",
  },
  "Meteo generico: quello preciso non è arrivato, riprova più tardi.": {
    en: "Rough weather: the precise one did not arrive, try again later.",
  },
  "Meteo di riserva: Open-Meteo non risponde. Giorni passati da NASA POWER, previsione da MET Norway, un punto ogni 35 km circa. Tende a mostrare meno zone favorevoli. Di oggi la pioggia conta solo le ore che restano e le temperature sono quelle di domani.": {
    en: "Backup weather: Open-Meteo is not responding. Past days from NASA POWER, forecast from MET Norway, one point every 35 km or so. It tends to show fewer favourable areas. Today's rain counts only the remaining hours and today's temperatures are tomorrow's.",
  },
  "Manca ancora la pioggia di {n} giorni: nella mappa vale zero.": {
    en: "Rain for {n} days is not available yet: the map counts it as zero.",
  },
  "Intanto riprovo col meteo preciso…": { en: "Still trying to get the precise weather…" },
  "Meteo di riserva: NASA POWER, più grezzo; tende a mostrare meno zone favorevoli.": {
    en: "Backup weather: NASA POWER, coarser; it tends to show fewer favourable areas.",
  },
  "Meteo di riserva: archivio delle previsioni di Open-Meteo.": { en: "Backup weather: Open-Meteo forecast archive." },
  "Carico il meteo preciso…": { en: "Loading precise weather…" },
  "Meteo preciso, ogni {km} km": { en: "Precise weather, every {km} km" },
  "Resta il meteo di base": { en: "Base weather for now" },
  "Carico il meteo preciso della zona…": { en: "Loading precise weather for this area…" },
  "Meteo preciso attivo: un punto ogni {km} km circa": { en: "Precise weather on: one point about every {km} km" },
  "Meteo preciso non disponibile ora: resta quello di base": { en: "Precise weather unavailable right now: base weather stays" },
  "Avvicina la mappa: il meteo diventa più preciso da solo.": { en: "Zoom in: the weather gets more precise by itself." },
  "o rotella del mouse": { en: "or mouse wheel" },
  "zona inquadrata": { en: "area in view" },

  // legende
  "Clicca una voce per isolarla": { en: "Click an item to isolate it" },
  "Clicca di nuovo per vederle tutte": { en: "Click again to see them all" },
  scarsa: { en: "low" },
  media: { en: "medium" },
  alta: { en: "high" },
  ottima: { en: "excellent" },
  "Le zone schiarite sono quelle di fruttificazione del giorno, più chiare dove la previsione è più alta.": {
    en: "The lightened areas are the day's fruiting zones, brighter where the forecast is highest.",
  },
  "Clicca un bosco o un gruppo per isolarlo": { en: "Click a forest or a group to isolate it" },
  "Clicca di nuovo per vederli tutti": { en: "Click again to see them all" },

  // livelli della mappa
  "Previsione di fruttificazione": { pi: "Previsions ëd fruttificassion", en: "Fruiting forecast" },
  Previsione: { en: "Forecast" },
  "Habitat potenziale": { en: "Potential habitat" },
  Habitat: { en: "Habitat" },
  "Pioggia ultimi 14 giorni": { en: "Rain, last 14 days" },
  "Pioggia 14 gg": { en: "Rain 14 d" },
  "Temperatura media 7 giorni": { en: "Average temperature, 7 days" },
  Temperatura: { en: "Temperature" },
  "pH del suolo": { en: "Soil pH" },
  "pH suolo": { en: "Soil pH" },
  "Tipo di bosco": { en: "Forest type" },
  Bosco: { en: "Forest" },
  Quota: { en: "Elevation" },
  "Habitat (bosco, pH, quota, pendenza) × stagione × meteo del giorno selezionato.": {
    en: "Habitat (forest, pH, elevation, slope) × season × weather of the selected day.",
  },
  "Dove la specie può crescere: bosco, pH, quota, pendenza. Senza meteo.": {
    en: "Where the species can grow: forest, pH, elevation, slope. No weather.",
  },
  "Precipitazione cumulata nei 14 giorni fino al giorno selezionato.": { en: "Rain accumulated over the 14 days up to the selected day." },
  "Media dell'aria sui 7 giorni, corretta per quota ed esposizione.": { en: "Average air temperature over 7 days, corrected for elevation and aspect." },
  "pH in acqua dello strato superficiale (0–15 cm). Viola = acido, verde = basico.": {
    en: "pH in water of the topsoil layer (0–15 cm). Purple = acid, green = basic.",
  },
  "Il bosco reale dalla Carta forestale del Piemonte (2025), con gli alberi che lo formano. Clicca una voce della legenda per isolarla.": {
    en: "The actual forest from the Piedmont forest map (2025), with the trees that form it. Click a legend item to isolate it.",
  },
  "Quota media della cella.": { en: "Average elevation of the cell." },

  // gruppi e classi forestali
  "Pinete e rimboschimenti": { en: "Pine forests and plantations" },
  Castagneti: { en: "Chestnut woods" },
  "Abetine e peccete": { en: "Fir and spruce forests" },
  Querceti: { en: "Oak woods" },
  "Altre latifoglie e ripariali": { en: "Other broadleaves and riparian" },
  Faggete: { en: "Beech woods" },
  "Lariceti e cembrete": { en: "Larch and cembra pine woods" },
  "Prati, arbusteti e altro": { en: "Meadows, shrublands and other" },
  "Faggeta": { en: "Beech forest" },
  "Castagneto": { en: "Chestnut wood" },
  "Querceto di rovere": { en: "Sessile oak wood" },
  "Querceto di roverella": { en: "Downy oak wood" },
  Cerreta: { en: "Turkey oak wood" },
  "Querco-carpineto": { en: "Oak-hornbeam wood" },
  "Abetina (abete bianco)": { en: "Silver fir forest" },
  "Pecceta (abete rosso)": { en: "Norway spruce forest" },
  "Pineta di pino silvestre": { en: "Scots pine forest" },
  "Pineta di pino montano": { en: "Mountain pine forest" },
  "Pineta di pino marittimo": { en: "Maritime pine forest" },
  "Lariceto e larici-cembreto": { en: "Larch and larch-cembra pine forest" },
  Cembreta: { en: "Cembra pine forest" },
  Noccioleto: { en: "Hazel wood" },
  "Pioppeto di pioppo tremolo": { en: "Aspen wood" },
  Carpineto: { en: "Hornbeam wood" },
  Tiglieto: { en: "Lime wood" },
  "Rimboschimento di conifere": { en: "Conifer plantation" },
  "Boscaglia pioniera": { en: "Pioneer scrub woodland" },
  Betuleto: { en: "Birch wood" },
  "Acero-tiglio-frassineto": { en: "Maple, lime and ash wood" },
  "Orno-ostrieto": { en: "Manna ash and hop hornbeam wood" },
  Robinieto: { en: "Black locust wood" },
  Alneto: { en: "Alder wood" },
  "Saliceto / pioppeto ripario": { en: "Riparian willow and poplar wood" },
  Arbusteto: { en: "Shrubland" },
  "Prato-pascolo": { en: "Meadow and pasture" },
  "Altra copertura arborea": { en: "Other tree cover" },
  faggio: { en: "beech" },
  castagno: { en: "chestnut" },
  rovere: { en: "sessile oak" },
  roverella: { en: "downy oak" },
  cerro: { en: "Turkey oak" },
  "farnia e carpino bianco": { en: "pedunculate oak and hornbeam" },
  "abete bianco": { en: "silver fir" },
  "abete rosso": { en: "Norway spruce" },
  "pino silvestre": { en: "Scots pine" },
  "pino uncinato e mugo": { en: "mountain pine and dwarf mountain pine" },
  "pino marittimo": { en: "maritime pine" },
  "conifere piantate: pino nero, douglasia…": { en: "planted conifers: black pine, Douglas fir…" },
  "ciliegio, sorbi, olmo, maggiociondolo, salicone…": { en: "wild cherry, rowan and whitebeam, elm, laburnum, goat willow…" },
  nocciolo: { en: "hazel" },
  "pioppo tremolo": { en: "aspen" },
  "carpino bianco": { en: "hornbeam" },
  tiglio: { en: "lime" },
  "pino cembro": { en: "Swiss stone pine" },
  "larice, anche con pino cembro": { en: "larch, also with Swiss stone pine" },
  betulla: { en: "birch" },
  "acero, tiglio, frassino": { en: "maple, lime, ash" },
  "orniello e carpino nero": { en: "manna ash and hop hornbeam" },
  "robinia (acacia)": { en: "black locust (acacia)" },
  ontano: { en: "alder" },
  "salice e pioppo": { en: "willow and poplar" },
  "arbusti: ontano verde, nocciolo, ginepro…": { en: "shrubs: green alder, hazel, juniper…" },
  "prati e pascoli": { en: "meadows and pastures" },

  // filtri
  "Indice minimo": { en: "Minimum index" },
  "indice da «{c}» in su (≥ {n})": { en: "index “{c}” or above (≥ {n})" },
  "esposizione {e}": { en: "aspect {e}" },
  "pioggia di 14 giorni almeno {n} mm": { en: "14-day rain at least {n} mm" },
  "Nessuna zona nota passa i tuoi filtri.": { en: "No known area passes your filters." },
  "Togli i filtri": { en: "Clear filters" },
  "Togli tutti i filtri": { en: "Clear all filters" },
  "Torna alla vista iniziale (indice alto)": { en: "Back to the initial view (high index)" },
  "Nessuna zona passa i filtri:": { en: "No area passes the filters:" },
  "Mostro solo:": { en: "Showing only:" },
  "Mostro da Media in su: in Alta ci sono meno di 75 km².": { en: "Showing Medium and above: High covers less than 75 km²." },
  "la migliore fra {n} specie": { en: "the best of {n} species" },
  "Indice da 0 a 100: più è alto, più le condizioni sono favorevoli. Non è una percentuale di riuscita.": {
    en: "Index from 0 to 100: the higher, the better the conditions. It is not a percentage chance.",
  },
  "L'indice dice se il fungo può esserci, non se si può mangiare.": { en: "The index says whether the mushroom may be there, not whether it can be eaten." },
  "Quali specie": { en: "Which species" },
  Commestibili: { en: "Edible" },
  "Tossiche o non commestibili": { en: "Toxic or inedible" },
  "non commestibile": { en: "inedible" },
  commestibile: { en: "edible" },
  tossico: { en: "toxic" },
  "tossico da crudo": { en: "toxic when raw" },
  mortale: { en: "deadly" },
  allucinogeno: { en: "hallucinogenic" },
  tutti: { en: "all" },
  "Nessuna in questo giorno.": { en: "None on this day." },
  "Mostra tutte ({n})": { en: "Show all ({n})" },
  "Zona nota con buone condizioni in quel giorno": { en: "Known foragers' area with good conditions on that day" },
  "Porcini (4 specie)": { en: "Porcini (4 species)" },
  "previsione del giorno": { en: "forecast of the day" },
  "sceso a Media: poche zone in Alta": { en: "lowered to Medium: few areas at High" },
  habitat: { en: "habitat" },
  Tutte: { en: "All" },
  Bassa: { en: "Low" },
  Media: { en: "Medium" },
  Alta: { en: "High" },
  Ottima: { en: "Excellent" },
  "nessun limite": { en: "no limit" },
  "da bassa in su": { en: "from low up" },
  "da media in su": { en: "from medium up" },
  "da alta in su": { en: "from high up" },
  "solo ottima": { en: "only excellent" },
  "Habitat delle specie": { en: "Species habitat" },
  "Habitat della specie": { en: "Species habitat" },
  "Le specie spuntate insieme stanno in ogni bosco e su ogni suolo: spuntane meno per restringere": {
    en: "The selected species together live in every forest and on every soil: select fewer to narrow it down",
  },
  "Adatto alle specie spuntate": { en: "Suited to the selected species" },
  "Adatto alla specie spuntata": { en: "Suited to the selected species" },
  "Bosco, quota e pH ideali per le specie spuntate": { en: "Forest, elevation and pH ideal for the selected species" },
  "Bosco, quota e pH ideali per la specie spuntata": { en: "Forest, elevation and pH ideal for the selected species" },
  "{n} su {m}": { en: "{n} of {m}" },
  "Tutti i boschi": { en: "All forests" },
  "{n} tipi di bosco": { en: "{n} forest types" },
  Esposizione: { en: "Aspect" },
  tutte: { en: "all" },
  Nord: { en: "North" },
  Est: { en: "East" },
  Sud: { en: "South" },
  Ovest: { en: "West" },
  Piano: { en: "Flat" },
  "versanti da nord-ovest a nord-est": { en: "slopes from north-west to north-east" },
  "versanti da nord-est a sud-est": { en: "slopes from north-east to south-east" },
  "versanti da sud-est a sud-ovest": { en: "slopes from south-east to south-west" },
  "versanti da sud-ovest a nord-ovest": { en: "slopes from south-west to north-west" },
  "pendenza sotto i 2°": { en: "slope under 2°" },
  "Meteo del giorno scelto": { en: "Weather of the chosen day" },
  qualsiasi: { en: "any" },
  "almeno {n} mm": { en: "at least {n} mm" },
  "Pioggia minima negli ultimi 14 giorni": { en: "Minimum rain in the last 14 days" },
  "almeno {n} millimetri": { en: "at least {n} millimetres" },
  "{label}: minimo": { en: "{label}: minimum" },
  "{label}: massimo": { en: "{label}: maximum" },
  "Ideale per le specie: {a} – {b}": { en: "Ideal for the species: {a} – {b}" },
  "km² su {total} passano i filtri": { en: "km² of {total} pass the filters" },
  "Nessun filtro: la mappa mostra tutte le celle.": { en: "No filter: the map shows all cells." },
  Ripristina: { en: "Reset" },
  "Torna ai filtri iniziali: probabilità da alta in su": { en: "Back to the starting filters: probability from high up" },
  Acido: { en: "Acid" },
  "sotto 5,5": { en: "below 5.5" },
  Subacido: { en: "Subacid" },
  "5,5–6,5": { en: "5.5–6.5" },
  Neutro: { en: "Neutral" },
  "6,5–7,3": { en: "6.5–7.3" },
  Basico: { en: "Basic" },
  "sopra 7,3": { en: "above 7.3" },

  // linea del tempo
  "Giorno precedente": { en: "Previous day" },
  "Giorno successivo": { en: "Next day" },
  "Scorri i giorni": { en: "Go through the days" },
  oggi: { en: "today" },
  "tra {n} gg · previsione": { en: "in {n} d · forecast" },
  "{n} gg fa": { en: "{n} d ago" },
  "km² favorevoli": { en: "km² favourable" },
  "mm pioggia media": { en: "mm average rain" },
  "Mostra il grafico dei giorni": { en: "Show the chart of the days" },
  "Nascondi la linea del tempo": { en: "Hide the timeline" },
  Nascondi: { en: "Hide" },
  "{date}: {rain} mm, {area} km² favorevoli": { en: "{date}: {rain} mm, {area} km² favourable" },
  Giorno: { en: "Day" },
  "superficie favorevole (indice ≥ 55)": { en: "favourable area (index ≥ 55)" },
  "pioggia media regionale": { en: "regional average rain" },
  "il livello scelto non dipende dal giorno": { en: "the chosen layer does not depend on the day" },

  // avviso di apertura
  "Prima di raccogliere": { en: "Before you pick" },
  "Fatti seguire da un micologo": { en: "Get a mycologist to check your finds" },
  "Fungoscopio stima dove i funghi possono crescere: non riconosce i funghi e non dice se si possono mangiare.": {
    en: "Fungoscopio estimates where mushrooms may grow: it does not recognise mushrooms and does not say whether they can be eaten.",
  },
  "Resta in contatto con un": { en: "Stay in touch with a" },
  "micologo di fiducia": { en: "mycologist you trust" },
  ", oppure rivolgiti ai": { en: ", or contact the" },
  "centri di controllo micologico delle ASL": { en: "ASL mushroom checking centres" },
  ": in Piemonte il controllo del raccolto è gratuito.": { en: ": in Piedmont, checking your harvest is free." },
  "Centri di controllo micologico in Piemonte: indirizzi e recapiti →": { en: "Mushroom checking centres in Piedmont: addresses and contacts →" },
  "Se stai male dopo un pasto di funghi chiama il": { en: "If you feel unwell after a mushroom meal, call" },
  "e conserva avanzi e scarti di pulizia.": { en: "and keep leftovers and cleaning scraps." },
  "Ho capito": { en: "Got it" },

  // attesa
  "Il meteo tarda ad arrivare": { en: "Weather is taking a while" },
  "Il servizio meteo risponde lentamente, riprovo da solo. Intanto la mappa mostra l'habitat; la previsione arriva con i dati.": {
    en: "The weather service is responding slowly, so I will retry on my own. Meanwhile the map shows the habitat; the forecast will arrive with the data.",
  },
  "Con {n} specie servono alcuni secondi in più. Per fare prima, scegline meno.": {
    en: "With {n} species it takes a few extra seconds. To be quicker, pick fewer.",
  },
  "Su questo dispositivo ci vuole qualche secondo in più.": { en: "On this device it takes a few extra seconds." },

  // installazione
  "Installa l'app": { en: "Install the app" },
  "Installa sul telefono": { en: "Install on your phone" },
  "Su iPhone apri il sito in Safari, tocca": { en: "On iPhone, open the site in Safari and tap" },
  Condividi: { en: "Share" },
  "e poi": { en: "then" },
  "Aggiungi alla schermata Home": { en: "Add to Home Screen" },
  "Su Android apri il sito in Chrome, tocca il menu": { en: "On Android, open the site in Chrome and tap the menu" },
  "Installa app": { en: "Install app" },
  "(o": { en: "(or" },
  "Aggiungi a schermata Home": { en: "Add to Home screen" },
  ").": { en: ")." },
  "L'app ricorda i dati e le mappe già viste, utile dove il segnale è scarso.": {
    en: "The app remembers the data and maps you have already seen, useful where the signal is weak.",
  },

  // tour guidato
  "Cerca un posto": { en: "Search for a place" },
  "Scrivi un paese, un monte o una valle, oppure incolla un link di Google Maps: la scheda del luogo ti dice la quota, la zona più promettente nei dintorni e apre Google Maps.":
    {
      en: "Type a town, a mountain or a valley, or paste a Google Maps link: the place card gives you its elevation, the most promising area nearby, and opens Google Maps.",
    },
  "Scegli cosa cercare": { en: "Choose what to look for" },
  "Qui scegli le specie: all'inizio sono quelle di stagione. La «i» apre la scheda della specie, con foto, dove cresce e sosia. Nel pannello aperto trovi anche i filtri per bosco e quota.":
    {
      en: "Choose the species here: at first they are the ones in season. The \"i\" opens the species card, with photos, where it grows and its lookalikes. The open panel also has filters for forest and elevation.",
    },
  "Le condizioni in breve": { en: "Conditions in short" },
  "Quanta parte di boschi e prati è favorevole nel giorno scelto, e che cosa la mappa non può sapere. «Ho capito» chiude la spiegazione e lascia la prima riga; il «?» la riapre.":
    {
      en: "How much of the woods and meadows is favourable on the chosen day, and what the map cannot know. \"Got it\" closes the explanation and keeps the first line; the \"?\" opens it again.",
    },
  // gli stessi passi sul telefono
  "Tocca il nome per scegliere le specie: all'inizio sono quelle di stagione. La «i» apre la scheda della specie, con foto, dove cresce e sosia. «Espandi» apre il resto del pannello.":
    {
      en: "Tap the name to choose the species: at first they are the ones in season. The \"i\" opens the species card, with photos, where it grows and its lookalikes. \"Expand\" opens the rest of the panel.",
    },
  "Tocca «Espandi»: in cima leggi quanta parte di boschi e prati è favorevole nel giorno scelto e che cosa la mappa non può sapere. «Ho capito» chiude la spiegazione e lascia la prima riga; il «?» la riapre.":
    {
      en: "Tap \"Expand\": at the top you read how much of the woods and meadows is favourable on the chosen day and what the map cannot know. \"Got it\" closes the explanation and keeps the first line; the \"?\" opens it again.",
    },
  "Sempre in «Espandi», più in basso: le mappe di pioggia, temperatura, suolo e boschi, le zone conosciute, i filtri, i giorni passati e i report. Sotto ogni titolo c'è scritto cosa contiene, e le sezioni restano come le lasci.":
    {
      en: "Also under \"Expand\", further down: the maps of rain, temperature, soil and forests, the known spots, the filters, past days and reports. Each title says what is inside, and sections stay as you leave them.",
    },
  "Ogni esagono è circa 0,7 km². Il colore è un indice da 0 a 100 e si legge come un semaforo: rosso spento scarso, giallo medio, verde alto. Non è una garanzia. «Legenda» spiega colori e simboli. Tocca un esagono per sapere perché è colorato, quali specie ci possono essere e dove lasciare l'auto.":
    {
      en: "Each hexagon is about 0.7 km². The colour is an index from 0 to 100 and reads like a traffic light: dull red poor, yellow medium, green high. It is no guarantee. \"Legend\" explains colours and symbols. Tap a hexagon to learn why it is coloured, which species may be there and where to leave the car.",
    },
  "La previsione cambia giorno per giorno: usa le due frecce, o tocca un giorno del grafico, per vedere quelli passati e i prossimi, con la pioggia caduta e l'area favorevole.":
    {
      en: "The forecast changes day by day: use the two arrows, or tap a day on the chart, to see past and coming days, with the rain that fell and the favourable area.",
    },
  "«Guide» contiene come cercarli, i falsi amici (confronti, prove sul campo e una chiave passo passo), i funghi tossici e come funziona il modello. Nella stessa colonna, «Mappa» nasconde i pannelli e «Boschi» mostra i tipi di bosco. «3D» (colonne alte quanto l'indice) e «Lingua» stanno sotto o, se lo schermo è basso, dentro «Guide».":
    {
      en: "\"Guides\" holds how to find them, the lookalikes (comparisons, field tests and a step-by-step key), the toxic mushrooms and how the model works. In the same column, \"Map\" hides the panels and \"Forests\" shows the forest types. \"3D\" (columns as tall as the index) and \"Language\" are below or, on a short screen, inside \"Guides\".",
    },
  "Se vuoi approfondire": { en: "If you want to go deeper" },
  "Le zone conosciute, le mappe di pioggia, temperatura, suolo e boschi, i filtri, i giorni passati e i report sono nel pannello, chiusi finché non li apri. Sotto ogni titolo c'è scritto cosa contiene, e le sezioni restano come le lasci.":
    {
      en: "The known spots, the rain, temperature, soil and forest maps, the filters, past days and reports are in the panel, closed until you open them. Under each title you can read what it holds, and sections stay the way you leave them.",
    },
  "Giorni passati e report": { en: "Past days and reports" },
  "la mappa di una data, dati da scaricare": { en: "the map on a given date, data to download" },
  "indice, bosco, quota, suolo, meteo": { en: "index, forest, elevation, soil, weather" },
  "Aspetto della mappa": { en: "Map appearance" },
  "Aspetto:": { en: "Appearance:" },
  "Vista iniziale": { en: "Default view" },
  "sfondo {nome}": { en: "{nome} background" },
  "zone note nascoste": { en: "known areas hidden" },
  "avvistamenti nascosti": { en: "sightings hidden" },
  "rilievo 3D": { en: "3D terrain" },
  "colonne 3D": { en: "3D columns" },
  "opacità {n}%": { en: "opacity {n}%" },
  "sfondo, simboli, opacità, 3D": { en: "background, symbols, opacity, 3D" },
  "Dati e affidabilità": { en: "Data and reliability" },
  "verifica del modello, meteo da vicino": { en: "model check, close-up weather" },
  "Il meteo preciso da vicino non c'è nel simulatore e con il meteo di riserva.": { en: "Close-up precise weather is not available in the simulator or with backup weather." },
  "{n} specie": { en: "{n} species" },
  "Specie di stagione": { pi: "Specie dë stagion", en: "Species in season" },
  "{gruppo} (tutti)": { pi: "{gruppo} (tuti)", en: "{gruppo} (all)" },
  // gruppi di specie: in piemontese solo i nomi sicuri
  "Porcini e altri boleti": { en: "Porcini and other boletes" },
  "Giallarelle e cantarelli": { en: "Chanterelles and trumpets" },
  "Altri funghi del bosco": { en: "Other woodland mushrooms" },
  "Funghi del legno": { en: "Wood-growing mushrooms" },
  "Funghi dei prati": { pi: "Fonc dij pra", en: "Meadow mushrooms" },
  Spugnole: { en: "Morels" },
  "Tossici e allucinogeni": { en: "Toxic and psychoactive" },
  "Torna alla mappa piatta": { en: "Back to the flat map" },
  "Colonne 3D: ogni cella è alta quanto il suo valore": { en: "3D columns: each cell is as tall as its value" },
  "calcolo la previsione…": { en: "working out the forecast…" },
  "{n} filtri attivi": { en: "{n} filters on" },
  "Nessuna zona passa i filtri": { en: "No area passes the filters" },
  "1 filtro attivo": { en: "1 filter on" },
  "Zone conosciute": { en: "Known spots" },
  "nessuna documentata per queste specie in questo periodo": { en: "none documented for these species at this time of year" },
  "buone condizioni in {n} su {m}": { en: "good conditions in {n} of {m}" },
  "nessuna con buone condizioni, su {m}": { en: "none with good conditions, of {m}" },
  "Riviste, stampa locale e parchi citano queste zone per porcini e giallarelle, da maggio a novembre. Per le altre specie o in altri mesi guarda la mappa.": {
    en: "Magazines, local press and parks name these spots for porcini and chanterelles, from May to November. For other species or months, look at the map.",
  },
  "Qui le fonti citano porcini o giallarelle in questo mese, e {d} le condizioni sono buone in almeno metà della zona.": {
    en: "Here the sources name porcini or chanterelles in this month, and conditions {d} are good in at least half of the area.",
  },
  "Nelle {m} zone documentate per queste specie, {d} le condizioni non sono buone in almeno metà della zona.": {
    en: "In the {m} spots documented for these species, conditions {d} are not good in at least half of the area.",
  },
  "Sono tante: le differenze sono piccole, scegli la più comoda.": { en: "There are many: the differences are small, pick the handiest." },
  "indice medio {v}, buono nel {p}% della zona": { en: "average index {v}, good in {p}% of the area" },
  "più fonti": { en: "several sources" },
  "una fonte": { en: "one source" },
  "Le altre {n} hanno il cerchio bianco pieno sulla mappa.": { en: "The other {n} have a solid white dot on the map." },
  "Cresce sul legno: la mappa vede il tipo di bosco, non i tronchi e i ceppi.": { en: "It grows on wood: the map sees the forest type, not the logs and stumps." },
  "Crescono sul legno: la mappa vede il tipo di bosco, non i tronchi e i ceppi.": { en: "They grow on wood: the map sees the forest type, not the logs and stumps." },
  "È una stima delle condizioni: non dice dove ci sono funghi.": { en: "It is an estimate of the conditions: it does not tell where mushrooms are." },
  "Per questa specie la verifica poggia su sole {n} celle con avvistamenti.": { en: "For this species the check rests on only {n} cells with sightings." },
  "Per questa specie non ci sono abbastanza avvistamenti per verificarla.": { en: "For this species there are not enough sightings to check it." },
  "Quasi tutte le altre specie ora sono fuori stagione.": { en: "Almost all other species are out of season now." },
  "{d} condizioni scarse quasi ovunque.": { en: "poor conditions almost everywhere {d}." },
  "{d} condizioni buone {su}{p}% di boschi e prati.": { en: "good conditions {d} on {p}% of woodland and meadows." },
  "Cosa non può dire la mappa": { en: "What the map cannot tell" },
  "Altri filtri": { en: "More filters" },
  "pH del suolo, esposizione, pioggia, temperatura": { en: "soil pH, aspect, rain, temperature" },
  "Confronto tra due specie": { en: "Compare two species" },
  Confronto: { en: "Comparison" },
  "Dove una delle due ha condizioni migliori nel giorno selezionato, cella per cella.": { en: "Where one of the two has better conditions on the selected day, cell by cell." },
  simili: { en: "similar" },
  "Prima specie": { en: "First species" },
  "Seconda specie": { en: "Second species" },
  "Meglio: {s}": { en: "Better: {s}" },
  "Simili: meno di 10 punti di differenza": { en: "Similar: less than 10 points apart" },
  "Vuota dove tutte e due hanno un indice scarso (sotto 15) o fuori dai filtri. Dice dove le condizioni sono migliori, non quale fungo hai trovato.": {
    en: "Empty where both have a poor index (below 15) or outside the filters. It tells where conditions are better, not which mushroom you have found.",
  },
  favorevoli: { en: "favourable" },
  "(indice ≥ 55)": { en: "(index ≥ 55)" },
  "di pioggia": { en: "of rain" },
  "di media": { en: "on average" },
  previsione: { en: "forecast" },
  "Mostra valori e grafici": { en: "Show values and charts" },
  "Nascondi valori e grafici": { en: "Hide values and charts" },
  "Leggi la mappa": { en: "Read the map" },
  "Ogni esagono è circa 0,7 km². Il colore è un indice da 0 a 100 e si legge come un semaforo: rosso spento scarso, giallo medio, verde alto. Non è una garanzia. Tocca un esagono per sapere perché è colorato, quali specie ci possono essere e dove lasciare l'auto.":
    {
      en: "Each hexagon is about 0.7 km². The colour is an index from 0 to 100 and reads like a traffic light: dull red poor, yellow medium, green high. It is no guarantee. Tap a hexagon to learn why it is coloured, which species may be there and where to leave the car.",
    },
  "La previsione cambia giorno per giorno: guarda i giorni passati e i prossimi, con la pioggia caduta e l'area favorevole. Usa le due frecce, o clicca un giorno del grafico.":
    {
      en: "The forecast changes day by day: look at past and coming days, with the rain that fell and the favourable area. Use the two arrows, or click a day on the chart.",
    },
  "Come cercarli, i falsi amici (confronti, prove sul campo e una chiave passo passo), i funghi tossici e come funziona il modello. Vicino trovi la Legenda di colori e simboli, Boschi (i tipi di bosco), 3D (colonne alte quanto l'indice), lingua e \"Solo mappa\" (tasto H), che nasconde i pannelli.":
    {
      en: "How to find them, the lookalikes (comparisons, field tests and a step-by-step key), the toxic mushrooms and how the model works. Nearby: the Legend of colours and symbols, Forests (the forest types), 3D (columns as tall as the index), language and \"Map only\" (H key), which hides the panels.",
    },
  "Occhio ai sosia": { en: "Watch out for lookalikes" },
  "La mappa dice dove cercare, non cosa si può mangiare. Il simbolo giallo dei due funghi segnala un sosia mortale: controlla sempre i falsi amici e, nel dubbio, porta i funghi all'ispettorato micologico. Puoi rivedere questo tour da \"Come funziona\".":
    {
      en: "The map tells you where to look, not what you can eat. The yellow two-mushroom symbol flags a deadly lookalike: always check the lookalikes and, when in doubt, take your mushrooms to the mycological inspectorate. You can see this tour again from \"How it works\".",
    },
  "Benvenuto su Fungoscopio": { en: "Welcome to Fungoscopio" },
  "Vuoi un giro veloce?": { en: "Want a quick tour?" },
  "In otto passi ti mostro come cercare un posto, scegliere le specie e leggere la previsione. Meno di un minuto.": {
    en: "In eight steps I will show you how to look for a place, choose species and read the forecast. Under a minute.",
  },
  "No grazie": { en: "No thanks" },
  Mostrami: { en: "Show me" },
  "{n} di {m}": { en: "{n} of {m}" },
  Salta: { en: "Skip" },
  Indietro: { en: "Back" },
  Fine: { en: "Done" },
  Avanti: { en: "Next" },

  // suggerimenti a scomparsa (components/Tips.tsx)
  "Lo sapevi?": { en: "Did you know?" },
  "Non mostrare più": { en: "Don't show again" },
  "Apri i falsi amici": { en: "Open the lookalikes" },
  "Apri la chiave": { en: "Open the key" },
  "Le prove che funzionano": { en: "The tests that work" },
  "Apri i funghi tossici": { en: "Open the toxic mushrooms" },
  "Tocca la foto di una specie per aprire la sua scheda completa: habitat, stagione, sosia e tossicità.": {
    en: "Tap a species' photo to open its full card: habitat, season, lookalikes and toxicity.",
  },
  "Clicca sulla foto di una specie per aprire la sua scheda completa: habitat, stagione, sosia e tossicità.": {
    en: "Click a species' photo to open its full card: habitat, season, lookalikes and toxicity.",
  },
  "Prima di raccogliere controlla i falsi amici: molti funghi buoni hanno un sosia tossico, a volte mortale.": {
    en: "Before picking, check the lookalikes: many good mushrooms have a toxic double, sometimes a deadly one.",
  },
  "Il simbolo giallo dei due funghi accanto a una specie vuol dire sosia mortale: toccalo per vederli a confronto.": {
    en: "The yellow two-mushroom symbol next to a species means a deadly lookalike: tap it to compare them.",
  },
  "Il simbolo giallo dei due funghi accanto a una specie vuol dire sosia mortale: passaci sopra col mouse per vederli a confronto.": {
    en: "The yellow two-mushroom symbol next to a species means a deadly lookalike: hover over it to compare them.",
  },
  "Tocca un esagono: la scheda della zona spiega il colore, elenca le specie possibili e ti dice dove lasciare l'auto.": {
    en: "Tap a hexagon: the area card explains the colour, lists the possible species and tells you where to leave the car.",
  },
  "Clicca su un esagono: la scheda della zona spiega il colore, elenca le specie possibili e ti dice dove lasciare l'auto.": {
    en: "Click a hexagon: the area card explains the colour, lists the possible species and tells you where to leave the car.",
  },
  "Hai un fungo in mano e non sai cos'è? La chiave passo passo dei falsi amici ti fa le domande giuste.": {
    en: "Holding a mushroom and not sure what it is? The step-by-step key in the lookalikes asks the right questions.",
  },
  "Nei falsi amici tocca le foto per ingrandirle e guarda le prove in ordine: la prima è la più decisiva.": {
    en: "In the lookalikes, tap the photos to enlarge them and go through the tests in order: the first is the most decisive.",
  },
  "Nei falsi amici clicca sulle foto per ingrandirle e guarda le prove in ordine: la prima è la più decisiva.": {
    en: "In the lookalikes, click the photos to enlarge them and go through the tests in order: the first is the most decisive.",
  },
  "Il tasto \"solo\" accanto a una specie o a un gruppo tiene spuntata solo quella e toglie le altre.": {
    en: "The \"only\" button next to a species or a group keeps just that one ticked and clears the others.",
  },
  "Nella ricerca puoi incollare anche un link di Google Maps o delle coordinate: la mappa va dritta al punto.": {
    en: "In the search you can also paste a Google Maps link or coordinates: the map goes straight to the spot.",
  },
  "Avvicinati a una valle e aspetta un attimo: il meteo diventa più preciso e i numeri in basso sono quelli della zona inquadrata.": {
    en: "Zoom into a valley and wait a moment: the weather gets more precise and the numbers below are those of the area in view.",
  },
  "Nessun test casalingo (aglio, argento, cipolla) riconosce i funghi velenosi. Nel dubbio, portali all'ispettorato micologico.": {
    en: "No home test (garlic, silver, onion) can spot poisonous mushrooms. When in doubt, take them to the mycological inspectorate.",
  },
  "\"Boschi\" colora la mappa per tipo di bosco: castagneti, faggete, abetine, lariceti…": {
    en: "\"Forests\" colours the map by forest type: chestnut, beech, fir, larch…",
  },
  "Premi H per vedere solo la mappa, senza pannelli. Ripremi H per farli tornare.": {
    en: "Press H to see only the map, without panels. Press H again to bring them back.",
  },
  "La linea del tempo mostra anche i giorni passati: utile per capire se ha piovuto abbastanza.": {
    en: "The timeline also shows past days: useful to see whether it has rained enough.",
  },
  "Alcuni funghi sono tossici da crudi o se non prebolliti, come il chiodino: nei funghi tossici trovi le sostanze e cosa fanno.": {
    en: "Some mushrooms are toxic raw or if not parboiled, like the honey fungus: the toxic mushrooms page explains the substances and what they do.",
  },

  // scheda della zona
  bassa: { en: "low" },
  SO: { en: "SW" },
  O: { en: "W" },
  NO: { en: "NW" },
  "in piano": { en: "flat" },
  "Scheda: {nome}": { en: "Profile: {nome}" },
  "{n}% bosco": { en: "{n}% forest" },
  "{n}% prato": { en: "{n}% meadow" },
  "con {bosco} · ": { en: "with {bosco} · " },
  "Dettaglio della zona": { en: "Area details" },
  "Zona selezionata": { en: "Selected area" },
  Chiudi: { en: "Close" },
  Pendenza: { en: "Slope" },
  "Indice per specie": { en: "Index by species" },
  "Le altre specie, dalla più probabile": { en: "Other species, most likely first" },
  "Perché:": { en: "Why:" },
  Simbionti: { en: "Host trees" },
  "Copertura e pendenza": { en: "Cover and slope" },
  "Perturbazione d'innesco": { en: "Trigger disturbance" },
  "{a}–{b} giorni prima": { en: "{a}–{b} days before" },
  "Pioggia di fondo": { en: "Background rain" },
  "Bosco e terreno": { en: "Forest and ground" },
  "Alberi adatti": { en: "Suitable trees" },
  "ideale {a}–{b}": { en: "ideal {a}–{b}" },
  "ideale {a}–{b} m": { en: "ideal {a}–{b} m" },
  "Pioggia utile": { en: "Useful rain" },
  "{mm} mm in {d} giorni": { en: "{mm} mm in {d} days" },
  "media {t} °C": { en: "mean {t} °C" },
  Vento: { en: "Wind" },
  "raffica più forte, {data}": { en: "strongest gust, {data}" },
  "Il vento non cambia l'indice. Nella prova sui dati svizzeri 2016–2025 contarlo ha migliorato la previsione in 3 anni (2017, 2018 e 2019), negli altri 7 no.": {
    en: "Wind does not change the index. In the test on Swiss data from 2016–2025, counting it improved the forecast in 3 years (2017, 2018 and 2019) and not in the other 7.",
  },
  "Umidità del suolo": { en: "Soil moisture" },
  Stagione: { en: "Season" },
  "Pioggia giornaliera": { en: "Daily rain" },
  "Fascia chiara: temperatura media ideale per {specie}. Area ombreggiata: giorni di previsione.": {
    en: "Light band: ideal mean temperature for {specie}. Shaded area: forecast days.",
  },
  "Senza dati meteo valuto solo l'habitat.": { en: "Without weather data, I only assess the habitat." },
  "Perturbazione utile con {mm} mm in 3 giorni fino al {data}.": {
    en: "Useful disturbance with {mm} mm in 3 days up to {data}.",
  },
  "Nessuna pioggia abbondante tra {max} e {min} giorni prima: manca l'innesco.": {
    en: "No heavy rain between {max} and {min} days before: the trigger is missing.",
  },
  "{mm} mm e {n} giorni piovosi nelle ultime {w} settimane.": { en: "{mm} mm and {n} rainy days in the last {w} weeks." },
  "{t} °C di media su {d} giorni": { en: "{t} °C on average over {d} days" },
  "Fa fresco per la specie ({t}).": { en: "It is cool for the species ({t})." },
  "Fa caldo per la specie ({t}).": { en: "It is warm for the species ({t})." },
  "Temperature nella fascia ideale ({t}).": { en: "Temperatures in the ideal range ({t})." },
  "Gelate notturne recenti.": { en: "Recent night frosts." },
  "Notti fredde, vicine a zero, negli ultimi giorni.": { en: "Cold nights, close to zero, in the last few days." },
  "Picchi di caldo che frenano la crescita.": { en: "Heat peaks slowing growth." },
  "Suolo asciutto.": { en: "Dry soil." },
  "Fuori stagione.": { en: "Out of season." },

  // legende della mappa
  "Bosco reale": { en: "Actual forest" },
  "dalla Carta forestale 2025 (tipi di bosco nella legenda del pannello); le celle schiarite sono le zone di fruttificazione del giorno": {
    en: "from the 2025 forest map (forest types in the panel legend); the lightened cells are the day's fruiting zones",
  },
  "Cella di circa 0,7 km², colorata secondo la mappa scelta:": { en: "Cell of about 0.7 km², coloured by the chosen map:" },
  "Cella selezionata: il dettaglio è nel pannello": { en: "Selected cell: details are in the panel" },
  "Avvistamento GBIF delle specie spuntate": { en: "GBIF sighting of the selected species" },
  "Zona nota dei cercatori: anello spesso con fonti affidabili, sottile con una fonte debole": {
    en: "Known foragers' area: thick ring with reliable sources, thin with a weak source",
  },
  "Area dove la raccolta è limitata o vietata": { en: "Area where picking is restricted or banned" },
  "Luogo cercato": { en: "Searched place" },
  "Confine della regione": { en: "Region border" },
  "Accanto ai nomi dei funghi": { en: "Next to mushroom names" },
  Mortale: { en: "Deadly" },
  "Allucinogeno: psilocibina, psilocina, muscimolo": { en: "Hallucinogenic: psilocybin, psilocin, muscimol" },
  Tossico: { en: "Toxic" },
  "Ha un sosia mortale: passa o tocca il simbolo per il confronto": {
    en: "Has a deadly lookalike: hover over or tap the symbol to compare",
  },
  nascosti: { en: "hidden" },

  // anteprima al passaggio del mouse
  "Zona a raccolta limitata": { en: "Restricted-picking area" },
  "Zona nota": { en: "Known area" },
  affidabilità: { en: "reliability" },
  "specie n.d.": { en: "species n/a" },
  "Clicca per fonti e regole": { en: "Click for sources and rules" },
  "data ignota": { en: "unknown date" },
  "Cella:": { en: "Cell:" },
  "Bosco in questo punto": { en: "Forest at this point" },
  "Fuori dal bosco": { en: "Outside the forest" },
  "Clicca per i dettagli": { en: "Click for details" },
  "fuori dai filtri": { en: "outside the filters" },

  // ricerca dei luoghi e scheda del luogo
  "Cerca un luogo": { en: "Find a place" },
  "Cerca un paese o una valle": { en: "Search a town or a valley" },
  "Cerca un luogo sulla mappa": { en: "Search for a place on the map" },
  "Cancella la ricerca": { en: "Clear search" },
  "Apro il link di Google Maps…": { en: "Opening the Google Maps link…" },
  "Cerco…": { en: "Searching…" },
  "Da questo link non ricavo un luogo: prova a incollare le coordinate.": {
    en: "I cannot find a place in this link: try pasting the coordinates.",
  },
  "Ricerca non disponibile: controlla la connessione.": { en: "Search unavailable: check your connection." },
  "Nessun luogo trovato.": { en: "No place found." },
  "Luoghi trovati": { en: "Places found" },
  "{n} m": { en: "{n} m" },
  "{n} km": { en: "{n} km" },
  "Luogo: {nome}": { en: "Place: {nome}" },
  "Luogo cercato · {tipo}": { en: "Searched place · {tipo}" },
  "Cerca su Google Maps": { en: "Search on Google Maps" },
  "Chiudi la scheda del luogo": { en: "Close the place card" },
  "Apri il punto esatto in Google Maps": { en: "Open the exact point in Google Maps" },
  "Quota media della zona: il servizio della quota esatta non risponde": {
    en: "Average elevation of the area: the exact elevation service is not responding",
  },
  circa: { en: "about" },
  "{n} m s.l.m.": { en: "{n} m a.s.l." },
  Dettagli: { en: "Details" },
  Qui: { en: "Here" },
  "Bosco più vicino": { en: "Nearest forest" },
  "zona del luogo": { en: "area of the place" },
  "{km} a {dir}": { en: "{km} to {dir}" },
  "Migliore entro {r} km": { en: "Best within {r} km" },
  "Nessun bosco o prato mappato entro {r} km.": { en: "No mapped forest or meadow within {r} km." },
  "Fuori dalla zona coperta dalla mappa.": { en: "Outside the area covered by the map." },

  // schermata di caricamento, errori e pannello ridotto
  "Dati della regione non disponibili": { en: "Region data unavailable" },
  "Genera il dataset con": { en: "Generate the dataset with" },
  "e ricarica.": { en: "then reload." },
  "Previsione di {data}": { en: "Forecast for {data}" },
  "Carico boschi, suoli e quote…": { en: "Loading forests, soils and elevations…" },
  "Ci vuole più del solito: la connessione è lenta. La prima volta si scarica circa 1 MB di dati, le volte successive l'app si apre più in fretta.": {
    en: "It is taking longer than usual: the connection is slow. The first time about 1 MB of data is downloaded; after that the app opens faster.",
  },
  "Ricarica la pagina": { en: "Reload the page" },
  "Mostra il pannello di controllo": { en: "Show the control panel" },
  "Mappa di previsione dei funghi, {r}. Frecce per spostarla, + e − per lo zoom. Per andare in un luogo usa la ricerca.": {
    en: "Mushroom forecast map, {r}. Arrow keys to move it, + and − to zoom. To go to a place use the search box.",
  },
  "Ingrandisci": { en: "Zoom in" },
  "Rimpicciolisci": { en: "Zoom out" },
  "Trascina per ruotare la mappa, tocca per rimettere il nord in alto": { en: "Drag to rotate the map, tap to put north back up" },
  "Trova la mia posizione": { en: "Find my location" },
  "mostra la linea del tempo": { en: "show the timeline" },

  // scelta delle specie
  "Specie: {nome}": { en: "Species: {nome}" },
  "Specie da cercare": { en: "Species to look for" },
  "Tocca le specie da cercare, o «solo» per tenerne una": { en: "Tap the species to look for, or «only» to keep just one" },
  "Di stagione": { en: "In season" },
  "Tutte le commestibili": { en: "All edible" },
  "fuori stagione": { en: "out of season" },
  "di stagione": { en: "in season" },
  "Solo {nome}": { en: "Only {nome}" },
  solo: { en: "only" },
  "Non si spuntano da soli tossici, allucinogeni, spugnole, chiodini e, tranne giallarelle e pleuroto, i funghi con un sosia mortale": {
    en: "Toxic and hallucinogenic mushrooms, morels, honey fungi and, except chanterelles and oyster mushrooms, those with a deadly lookalike are not picked on their own",
  },
  ": sceglili apposta, dopo aver guardato i Falsi amici. Il pé bleu si spunta quando è di stagione, ma da crudo è tossico: va cotto bene. Sulla mappa vale la specie più probabile tra quelle spuntate.": {
    en: ": choose them on purpose, after looking at the Lookalikes. The pé bleu is picked when in season, but it is toxic raw: cook it well. On the map, the most likely of the selected species counts.",
  },

  // scelta dei boschi
  "e altri {n}": { en: "and {n} more" },
  "{n} scelto": { en: "{n} chosen" },
  "{n} scelti": { en: "{n} chosen" },
  "per chi cerca un albero preciso: faggio, larice, nocciolo…": { en: "for those after a specific tree: beech, larch, hazel…" },
  "Cerca un albero: faggio, larice…": { en: "Find a tree: beech, larch…" },
  "Cerca un albero o un tipo di bosco": { en: "Find a tree or a forest type" },
  "Adatti alle specie spuntate": { en: "Suited to the selected species" },
  "Adatti alla specie spuntata": { en: "Suited to the selected species" },
  "Nessun bosco con questo nome. Prova con il nome dell'albero.": { en: "No forest with this name. Try the name of the tree." },
  "{n} di {m} tipi": { en: "{n} of {m} types" },
  "{m} tipi": { en: "{m} types" },
  "{nome}: mostra i tipi": { en: "{nome}: show the types" },
  "Quanto bosco deve esserci": { en: "How much of the forest must be there" },
  "Solo dove prevale": { en: "Only where it prevails" },
  "Anche dove è almeno un quarto": { en: "Also where it is at least a quarter" },
  "Ogni cella ha un bosco che prevale e spesso altri in parte minore: i boschi rari, come cembrete e pioppeti di tremolo, quasi mai prevalgono.": {
    en: "Each cell has a prevailing forest and often others in smaller part: rare forests, such as stone pine and aspen stands, hardly ever prevail.",
  },
  "{boschi}, anche dove non prevale": { en: "{boschi}, also where it does not prevail" },

  // accesso in auto
  "In auto {dove}, a {d} dal punto": { en: "By car {dove}, {d} from the point" },
  "al bordo strada": { en: "to the roadside" },
  "alla piazzola": { en: "to the lay-by" },
  "al parcheggio": { en: "to the car park" },
  "Cerco dove lasciare l'auto…": { en: "Looking for where to leave the car…" },
  "Parcheggi e strade non disponibili: controlla la connessione.": { en: "Car parks and roads unavailable: check your connection." },
  "Nessun parcheggio né strada entro 3 km dal punto.": { en: "No car park or road within 3 km of the point." },
  "A piedi al punto": { en: "On foot to the point" },
  "Punto esatto": { en: "Exact point" },
  "Centro della zona": { en: "Centre of the area" },
  "Fermati in una piazzola senza bloccare la strada": { en: "Stop in a lay-by without blocking the road" },
  ", oppure al": { en: ", or at the" },
  "parcheggio a {d}": { en: "car park {d} away" },
  "Sosta lungo la strada": { en: "Roadside parking" },
  Parcheggio: { en: "Car park" },
  ", a pagamento": { en: ", paid" },
  "Distanze in linea d'aria, da OpenStreetMap.": { en: "Straight-line distances, from OpenStreetMap." },

  // scheda della zona nota
  Affidabilità: { en: "Reliability" },
  "raccolta limitata": { en: "restricted picking" },
  "non indicate dalle fonti": { en: "not stated by the sources" },
  Periodo: { en: "Period" },
  "Note e regole locali": { en: "Notes and local rules" },
  "Fonte:": { en: "Source:" },
  ". \"(stima)\" indica dati non espliciti nella fonte; \"ANEDDOTICO\" un singolo ritrovamento. Prima di andare verifica sempre le regole del parco o dell'Unione Montana.":
    {
      en: '. "(estimate)" marks data not explicit in the source; "ANECDOTAL" a single find. Always check the rules of the park or the Mountain Union before going.',
    },
  "Apri in Google Maps": { en: "Open in Google Maps" },
  "più fonti sulla specie, almeno una specialistica o un ritrovamento documentato": {
    en: "several sources on the species, at least one specialist or a documented find",
  },
  "una fonte attendibile sulla specie, oppure più episodi che documentano una raccolta intensa": {
    en: "one reliable source on the species, or several episodes documenting heavy picking",
  },
  "fonte unica, debole o generica": { en: "single, weak or generic source" },
};

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Locale per numeri e date: l'italiano usa la virgola, l'inglese il punto. */
  loc: string;
  t: (it: string, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<Ctx>({ lang: "it", setLang: () => {}, loc: "it-IT", t: (s) => s });

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("it");

  // il default è l'italiano; si usa la lingua scelta in passato solo se è stata salvata
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(KEY);
    } catch {}
    if (saved === "it" || saved === "pi" || saved === "en") setLangState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "pi" ? "pms" : lang;
    // solo la scheda del browser: i metadati per i motori di ricerca restano in italiano (app/layout.tsx)
    const title = lang === "it" ? PAGE_TITLE : (DICT[PAGE_TITLE]?.[lang] ?? PAGE_TITLE);
    const apply = () => {
      if (document.title !== title) document.title = title;
    };
    apply();
    // all'apertura Next può rimettere il titolo italiano dopo questo effetto
    const watch = new MutationObserver(apply);
    watch.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => watch.disconnect();
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      window.localStorage.setItem(KEY, l);
    } catch {}
  }, []);

  const t = useCallback(
    (it: string, vars?: Record<string, string | number>) => {
      const s = lang === "it" ? it : (DICT[it]?.[lang] ?? it);
      return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s;
    },
    [lang],
  );

  const loc = lang === "en" ? "en-GB" : "it-IT";

  return <I18nContext.Provider value={{ lang, setLang, loc, t }}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);

/** Prossima lingua nel giro italiano → piemontese → inglese. */
export function nextLang(l: Lang): Lang {
  return LANGS[(LANGS.findIndex((x) => x.id === l) + 1) % LANGS.length].id;
}
