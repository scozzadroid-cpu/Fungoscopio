# Sviluppo

Struttura del codice, pipeline dei dati e come estendere Fungoscopio. Il modello è descritto nel
[metodo](METODO.md).

Next.js 16 (App Router, Turbopack), React 19, TypeScript, MapLibre GL 5, h3-js. La guida di questa versione di Next.js
è in `node_modules/next/dist/docs/`. Per avviarlo in locale: [README](../README.md#provarlo-in-locale).

## Lingue

I testi sono in italiano. Il tasto lingua (IT/PI/EN) usa `lib/i18n.tsx`: la chiave è il testo italiano, `t("...")`
lo traduce se la voce c'è nel dizionario `DICT`, altrimenti resta in italiano; `{nome}` sono segnaposto
(`t("... {n} ...", { n })`). Numeri e date seguono `loc` dal contesto (`it-IT` o `en-GB`). Sono tradotti barra,
pannello, filtri, linea del tempo, livelli, legende, tour e suggerimenti; restano in italiano schede delle specie,
guide, falsi amici e carte d'identità. Le voci piemontesi vanno ancora controllate da chi parla piemontese.

## File principali

| File | Ruolo |
|---|---|
| `components/App.tsx` | stato dell'app: specie scelte, livello, giorno, filtri, caricamento di celle e meteo, Carta dei boschi, schede aperte |
| `components/MapView.tsx` | mappa MapLibre: celle H3 colorate via feature-state `v`, Carta dei boschi (raster), zone, avvistamenti, selezione |
| `components/Sidebar.tsx` | pannello unico, senza modalità: in vista specie, condizioni in breve, mappa e legenda; il resto in quattro sezioni chiuse che dicono cosa contengono e restano come le si lascia (`SidebarUi`, nel browser). `#completo` le apre tutte. Se sfondo, simboli, opacità o 3D non sono quelli iniziali compare la riga «Aspetto» con «Vista iniziale», che li rimette a posto; a pannello ridotto sul telefono solo per lo sfondo, che resta salvato. A pannello ridotto sul telefono la scelta della mappa compare solo se non è quella della previsione. Contiene: specie, livello, legende (anche `ForestLegend` e `ForestStrip` a pannello ridotto), filtri, opzioni |
| `components/CellPanel.tsx` | scheda della cella toccata: specie possibili, valori divisi nei tre fattori del modello (si colora solo ciò che frena, sotto 55%), raffiche degli ultimi 7 giorni come informazione, grafici |
| `components/FiltersPanel.tsx` | filtri della mappa |
| `components/SpeciesPicker.tsx` | menu per scegliere le specie |
| `components/useForecast.ts` | avvia il calcolo nel worker e tiene la previsione |
| `components/ForestPicker.tsx` | scelta dei boschi nei filtri: ricerca per albero, gruppi che si aprono sulle classi, «solo dove prevale» o «anche dove è almeno un quarto» |
| `components/LegendPill.tsx`, `components/MapLegend.tsx` | pulsante della legenda su telefono (sta sopra la linea del tempo, `useTimelineTop`) e legenda di colori e simboli |
| `components/useMenuRoom.ts` | un menu aperto resta dentro il pannello che scorre |
| `components/Toolbar.tsx` | barra in alto e pulsanti laterali su telefono (Solo mappa, guide, Boschi, schermo intero), questi con il nome piccolo sotto l'icona (`.cap`, 12 px). Su computer la barra ha l'etichetta intera e, dove non entra, lo stesso nome piccolo (12 px; 11 px sul telefono in orizzontale) a gradini con i container query di `globals.css` (soglie = larghezze misurate nella lingua più lunga: 1249, 1164, 936, 832, 605 px; sotto, solo icone): da rimisurare in italiano, piemontese e inglese se cambiano pulsanti o testi |
| `components/Timeline.tsx` | pannello del meteo e dei giorni: sopra il livello del terreno la superficie favorevole (piena per i giorni misurati, solo contorno per la previsione), sotto la pioggia; si cambia giorno con le due frecce (stanno insieme a sinistra, così la data che cambia larghezza non le sposta) o toccando e trascinando il grafico; il cursore vero resta per la tastiera |
| `components/useFreshVersion.ts`, `app/api/version` | chi torna sull'app dopo più di 5 minuti ricarica da solo se è uscita una versione nuova |
| `components/Tour.tsx` | tour guidato (8 passi, `STEPS`): al primo avvio dopo l'avviso del micologo, rivedibile da "Come funziona". Da aggiornare quando cambiano pulsanti o funzioni, anche la frase "In otto passi" e le voci in `lib/i18n.tsx` |
| `components/Tips.tsx` | suggerimenti a scomparsa ("Lo sapevi?", lista `TIPS`): il primo 45 s dopo che la mappa è libera, poi ogni 4 minuti, al massimo 3 a visita, 12 s ciascuno; mai sopra avviso, tour, schede o ricerca. Ricorda in `localStorage["fungoscopio-tips"]` il prossimo da mostrare, o `off` |
| `components/forestTiles.ts` | protocollo `boschi://`: decodifica le tessere della Carta dei boschi e le colora con `FOREST_INFO` |
| `components/*Sheet.tsx` | pagine a schermo: specie, falsi amici, funghi tossici, come cercarli (con i tartufi), come funziona, zona |
| `components/LookalikesSheet.tsx` | Falsi amici in tre viste: coppie a confronto (con le prove in ordine), le prove sul campo (`FieldTestsView`), la chiave passo passo (`IdKeyView`); link diretti `#falsi-amici`, `#prove`, `#chiave` |
| `components/IdCardView.tsx`, `components/TestIcon.tsx` | carta d'identità di un fungo (scheda specie, funghi tossici, chiave) e icone delle prove |
| `lib/species.ts` | le 71 specie: scheda, sosia, parametri del modello (`SpeciesModel`), gruppi; `includes` (specie unite in una voce), `fewSightings` (pochi avvistamenti) e `manualPick` (mai spuntata da sola) |
| `lib/model.ts` | motore: habitat, interpolazione del meteo sulle celle, serie meteo, indice di fruttificazione |
| `lib/forecast.worker.ts` | calcolo della previsione in un Web Worker, con risultati parziali |
| `lib/forest.ts` | classi e gruppi forestali con colori e alberi |
| `lib/layers.ts` | livelli della mappa e loro scale di colore |
| `lib/edibility.ts` | commestibilità, sindromi, contrassegni (teschio, cappello da mago, triangolo) e avviso sulla raccolta degli allucinogeni (`pickingLaw`) |
| `lib/toxins.ts` + `components/ToxinView.tsx` | le sostanze tossiche e psicoattive spiegate (cosa fanno, cottura, tempi, cure); `toxinsOf()` le ricava da sindrome, slug e "tossico da crudo". Mostrate nella scheda specie (`ToxicityPanel` con `slug`), in ogni scheda dei tossici e nella sezione "Le sostanze" |
| `lib/toxic.ts` | schede della pagina dei velenosi (prevalgono sulla scheda della specie con lo stesso slug) |
| `lib/lookalikes.ts` + `lib/lookalike-photos.json` | 70 coppie dei falsi amici, ognuna con le prove in ordine (`tests`, la prima è la più decisiva) e le insidie (`traps`); foto con autore e licenza (`photo` se la coppia mostra uno stadio o una specie particolare, come l'uovo chiuso della tignosa verdognola), `lookalikePhoto()` per i sosia delle schede |
| `lib/fieldtests.ts` | le prove sul campo: come si fanno, con le fonti; prove popolari che non funzionano; cosa fare se si sta male |
| `lib/idcards.ts` + `lib/idcards-data.ts` | carte d'identità di 98 funghi (specie della mappa e sosia): caratteri in parole (`text`) e valori per la chiave (`key`) |
| `lib/idkey.ts` | chiave passo passo: domande, filtro prudente (un carattere che manca non esclude il fungo), avvisi che scattano con certe risposte |
| `lib/compare.ts` | confronto tra due specie: classi per cella (`TIE` 10 punti, `MIN_BEST` 15) e coppia di partenza; gli indici separati arrivano dal worker solo quando le specie sono due (`each` in `useForecast`) |
| `lib/filters.ts`, `lib/selection.ts` | filtri della mappa (con `autoLower`: se l'indice minimo è ancora su Alta e quel giorno passano meno di `MIN_SHOWN_CELLS` celle, `App.tsx` usa Media senza toccare lo stato, e il pannello lo dice); specie spuntate in automatico (commestibili di stagione senza sosia mortali) |
| `lib/weatherFallback.ts` | copie di riserva del meteo (server e browser) riallineate a oggi |
| `lib/validation.ts` | AUC presenza/sfondo dell'habitat sugli avvistamenti GBIF |
| `app/api/weather/route.ts` | meteo da Open-Meteo per i nodi della griglia, con riserve e cache, e lettura generica con `?quick=1`; lo scarico vero sta in `lib/openmeteo.ts` |
| `app/api/weather/zone/route.ts`, `lib/zoneWeather.ts`, `components/useZoneWeather.ts` | meteo preciso da vicino: riquadri fissi di 4×4 nodi (passo di base ÷2 dallo zoom 9, ÷4 dal 10,5); `viewTiles` sceglie i riquadri della vista, l'hook li scarica a mappa ferma, `refineWeather` li sovrappone al meteo di base per data, sfumando ai bordi |
| `app/api/maps-link/route.ts` | apre i link corti di Google Maps (solo maps.app.goo.gl e goo.gl/maps) e restituisce il link lungo con le coordinate |
| `lib/places.ts` | ricerca dei luoghi (Photon, riserva GeoNames), coordinate e link di Google Maps incollati, celle intorno al luogo, parcheggio e bordo strada più vicini a un punto |
| `components/CarAccess.tsx` | nella scheda della zona: in auto al parcheggio più vicino al punto toccato (o al bordo strada, se fa risparmiare almeno 400 m), a piedi fino al punto, punto esatto; distanze in linea d'aria |
| `app/layout.tsx` | intestazione, cattura precoce di `beforeinstallprompt`, Vercel Analytics |
| `public/sw.js` | service worker: dati e tessere stale-while-revalidate, meteo rete-prima con copia offline |
| `scripts/` | dati generati in locale e versionati (vedi sotto) |

## Flusso dei dati

Generati in locale e versionati (il deploy non li rigenera). Gli script chiedono Node.js 22.18 o più recente (leggono i
GeoPackage con `node:sqlite` e importano i file `.ts` di `lib/`), mentre al sito basta Node.js 20.9:

- `scripts/build-region.mjs piemonte` + `scripts/regions/piemonte.mjs` → `public/data/piemonte/cells.json` (25.451
  celle H3 risoluzione 8: quota, pendenza, esposizione, pH, composizione del bosco, copertura, prato) e
  `data/piemonte/weather-nodes.json` (griglia meteo 0,125°). Download in `.cache/` (fuori da git).
  La Carta dei suoli arriva in uno zip: `extractZip` lo apre con `tar` su Windows e macOS, con `unzip` o `bsdtar` su
  Linux.
- `scripts/fetch-sightings.mjs piemonte` → `public/data/piemonte/sightings.json` (GBIF, chiavi in `TAXA`; una voce può
  essere `{ key, verbatim }` per riprendere i record che GBIF ha messo nel genere perché non conosce il nome, come "Collybia nuda" di iNaturalist).
- `scripts/build-parking.mjs piemonte` → `public/data/piemonte/parking.json` (24.379 parcheggi pubblici di OpenStreetMap,
  [lat×10⁴, lon×10⁴, bit]; bit 1 sosta lungo la strada, bit 2 a pagamento). Overpass: overpass-api.de è spesso pieno,
  lo script prova anche maps.mail.ru e private.coffee. Il bordo strada invece si chiede a OSRM (*nearest*) dal browser.
- `scripts/make-forest-tiles.mjs` → `public/tiles/boschi/{z}/{x}/{y}.png` (z5–11, pixel = indice classe + 1) dalla
  Carta forestale 2025 a 40 m in `.cache/piemonte/cf2025_tipi_40m.bin`. Classi da categoria, tipo e variante in
  `canonicalClass` di `scripts/regions/piemonte.mjs`; se cambia la classificazione va cambiato anche il nome della
  cache, altrimenti si rilegge il raster vecchio.
- `scripts/make-thumbs.mjs` → miniature `public/img/sosia/mini/<slug>.jpg` dalle foto di `lookalike-photos.json`.

Nel browser: `cells.json` → `prepareCells`; `/api/weather` → `interpolateWeather` (bilineare, correzione per quota
ed esposizione) → worker → `speciesForecast` per specie (cache per meteo) → massimo sulle specie → `MapView`.

### Meteo di oggi

Meteo (`/api/weather`): storico di 60 giorni dalla Historical Forecast API, previsione di 8 giorni dalla Forecast API
(cache 6 ore); `models=italia_meteo_arpae_icon_2i,best_match` fusi valore per valore. Lo storico va a gruppi di 20
nodi (4 richieste alla volta) e a blocchi di 14 giorni fissi sul calendario: i blocchi chiusi restano in cache una
settimana, quello in corso 24 ore, così ogni mattina si scarica solo l'ultimo blocco. Ogni gruppo ha la sua riserva:
senza ICON-2I, poi dall'API di previsione; se manca la previsione, l'ultima copia buona (avviso `degraded`). Sul 429
di Open-Meteo (limite al minuto, o troppe richieste insieme) si aspetta 20 s.

### Lettura generica

Lettura generica (`/api/weather?quick=1`, `loadQuickWeather`): griglia a passo triplo (~35 km, 54 nodi), tutti i 68
giorni in una richiesta all'API di previsione, cache 3 ore. Il browser chiede il meteo preciso; se non arriva entro
1,5 s chiede anche quello generico, disegna la mappa con quello e lo sostituisce col preciso appena arriva (riprova
fino a 5 volte, ogni 15–75 s). La previsione già calcolata resta sulla mappa durante il ricalcolo (`useForecast`,
famiglia = stessa finestra di giorni) e il pannello dice "Meteo generico, sto affinando…". La copia generica non si
salva nel browser e non abilita il meteo da vicino. Il lavoro programmato di Vercel (`vercel.json`, 5:00 UTC) richiama la route ogni mattina per
riempire le cache. Non aggiungere `dynamic = "force-dynamic"`: disattiva la cache delle fetch.

### Meteo preciso da vicino

Meteo preciso da vicino: parte da solo 0,7 s dopo che la mappa si ferma, dallo zoom 9. La vista (la parte libera dai
pannelli) si copre con riquadri fissi di 16 nodi, al massimo 12 dal centro in fuori, chiesti a `/api/weather/zone` tre alla
volta e applicati tutti insieme, così la previsione si ricalcola una volta. L'indirizzo è `level`, `i`, `j`: uguale per tutti,
quindi chi guarda la stessa valle riusa la cache. Dettagli da non perdere:

- **Fonte**: anche i giorni passati vengono dall'API di previsione, che dà gli stessi valori dell'archivio (0 differenze su tre
  zone intere, 27/12/2026) in 1–3 s invece di 13–84. Solo ICON-2I, senza riserve: un modello più grezzo peggiorerebbe la base.
  I giorni che mancano (dal quarto di previsione, e oltre i due mesi scarsi scaricati) restano quelli di base.
- **Limite gratuito**: un riquadro nuovo vale circa 45 delle 600 chiamate al minuto. Oltre il limite la route risponde 503,
  resta il meteo di base e il browser riprova dopo 65 s, due volte. I blocchi di 14 giorni già chiusi restano in cache una settimana.
- **Bordi**: un nodo conta solo se ha intorno tutti i vicini; al bordo della parte scaricata il valore sfuma in quello di sotto.
- Il service worker non salva i riquadri: una copia vecchia coprirebbe un meteo di base più nuovo.
- Non parte sopra la lettura generica (intanto il server sta scaricando il meteo di base e si dividerebbero il limite) né nel simulatore.

Da vicino anche i numeri della linea del tempo (km², pioggia, temperatura) sono quelli delle celle inquadrate (`viewStats`);
il report e il pannello restano su tutta la regione.

### Simulatore dei giorni passati

Simulatore (`/api/weather?date=AAAA-MM-GG`, sezione "Giorni passati e report" del pannello): il meteo osservato nei 60
giorni prima di un giorno passato e fino a 7 dopo (non oltre ieri), dal 15/3/2022. Viene dall'archivio storico di
Open-Meteo (rianalisi ERA5 ed ERA5-Land, `archive-api`), sulla griglia larga della lettura generica: risponde in
1–4 s per 20 nodi e 68 giorni e arriva fino a ieri. L'archivio delle previsioni, usato fino al 21/12/2026, impiegava
fino a 70–100 s per richiesta anche col solo best_match, e i giorni non ancora in cache risultavano "non
disponibili". Un giorno costa circa 270 delle 600 chiamate al minuto gratuite: una richiesta alla volta, e se
il limite al minuto è finito si passa alla riserva. Blocchi chiusi in cache un mese; la risposta di un giorno che non ha
ancora tutti i 7 giorni successivi resta in cache un'ora. Finché il giorno simulato non
arriva, la mappa e la linea del tempo restano su oggi.

### Fonti di riserva

Fonti meteo di riserva, che si alternano da sole. Simulatore: archivio storico di Open-Meteo (ERA5), poi NASA POWER
(rianalisi MERRA-2 e pioggia GPM IMERG, griglia di 0,5° × 0,625°, senza chiave; `lib/nasapower.ts`), poi l'archivio
delle previsioni di Open-Meteo. Sul limite al minuto di Open-Meteo non si aspetta: si passa subito a POWER, che è un
altro servizio. Mappa di oggi: se Open-Meteo non risponde e il server non ha un meteo recente in memoria, i giorni
passati vengono da NASA POWER e oggi e la previsione da MET Norway Locationforecast (`lib/metno.ts`, un punto per
richiesta, User-Agent dell'app come chiedono le condizioni d'uso), sulla griglia larga. La riserva parte anche dalla
lettura generica, e non si aspettano i tentativi su Open-Meteo oltre 12 s (generica) o 150 s (precisa). La serie di
MET parte dall'ora in corso: di oggi la pioggia conta solo le ore che restano, temperature e vento sono quelli di
domani. Il service worker non sostituisce una copia buona del meteo con una generica o di riserva. POWER non dà le raffiche né
l'ET0 di Penman-Monteith: le raffiche si stimano dal vento massimo a 10 m (fattore 2,5, tarato su ERA5 per ottobre–
dicembre 2025; non entrano nell'indice), l'ET0 con Hargreaves. Confronto con ERA5 sui 54 nodi per 68 giorni intorno al 15/10/2025: pioggia
media regionale giorno per giorno r = 0,92 (nodo per nodo 0,66), temperatura media r = 0,85, ET0 0,83. POWER di
solito non ha ancora gli ultimi 2–4 giorni, e l'avviso del meteo di riserva lo dice. Un meteo di riserva resta in
cache poco, così appena la fonte principale torna si riprende quella.

### Report

Il report (`lib/report.ts`) si genera nel browser:
una pagina HTML da stampare o salvare in PDF (superficie favorevole per classe e per giorno, pioggia, zone note) e un
CSV con l'indice di ogni cella per ogni giorno della linea del tempo.

### Zone conosciute e condizioni in breve

"Zone conosciute" (`lib/bestZones.ts`, `components/KnownZones.tsx`, sezione chiusa del pannello): zone con affidabilità alta o
media, raccolta permessa, documentate per una delle specie scelte nel mese mostrato, dove l'indice medio delle celle entro
circa 2 km è almeno 0,55 e lo è almeno metà delle celle. Vale l'indice delle sole specie documentate lì. Niente
graduatoria: si ordina per fasce di 10 punti, poi per solidità delle fonti. Gli indici arrivano dal worker (`zones`).

"Le condizioni in breve" (`components/DayNote.tsx`): la parte di territorio favorevole e i limiti della mappa per le specie
scelte. "Ho capito" lascia solo la prima riga; sul telefono si vede solo a pannello aperto, per lasciare spazio alla mappa; in `localStorage["fungoscopio-note-read"]` restano i limiti già letti.

## Aggiungere una specie

1. Voce in `SPECIES` (`lib/species.ts`) nel gruppo giusto: scheda, sosia (campo `photo` se il nome del sosia non
   è un nome scientifico con foto), `model`. Partire da una specie simile già tarata.
2. Chiavi GBIF in `TAXA` (`scripts/fetch-sightings.mjs`), poi `node scripts/fetch-sightings.mjs piemonte`.
3. Carta d'identità in `lib/idcards-data.ts` con lo stesso id: nei valori di `key` tutti gli stati che si possono vedere
   (giovane, vecchio, bagnato), perché escludere per errore un fungo mortale è peggio che tenerne uno di troppo.
4. Foto: voci in `lib/lookalike-photos.json` con chiave = id della specie ("insieme" e "sotto", 1000 px, licenza
   libera, autore e pagina del file), file in `public/img/sosia/`, poi `node scripts/make-thumbs.mjs`.
5. Se è tossica e c'è già una scheda in `lib/toxic.ts`, tenerle coerenti. Sindromi nuove in `lib/edibility.ts`.
6. Controllare l'AUC e la mappa (estensione per quota) prima di pubblicare.
7. Aggiornare la tabella delle specie della documentazione (serve Node.js 22.18 o più recente): `npm run docs:data` (riscrive `docs/_data/specie.json` e
   `docs/dati/specie.csv`).

Una coppia nuova dei falsi amici vuole foto e carta d'identità per tutti e due i funghi, almeno una prova `decisiva` e
le insidie. Un sosia mortale in una coppia toglie la specie buona da quelle spuntate da sole
(`deadlyLookalikes`), tranne giallarelle e pleuroto (`PICK_DESPITE_TWIN` in `lib/selection.ts`), che tengono il simbolo del sosia. Il pé bleu, tossico da
crudo, si spunta di stagione per `PICK_COOKED`.

## Aggiungere una regione

Creare `scripts/regions/<regione>.mjs` sul modello di quello del Piemonte (`loadForest`, `loadPh`, griglia meteo,
fonti), registrare la regione in `lib/regions.ts` e nella route meteo, poi lanciare `npm run data:region <regione>`.

## La documentazione

Le pagine in `docs/` sono pubblicate con GitHub Pages (Jekyll) a ogni push su `main`: i testi sono in Markdown, la
grafica in `docs/_layouts/default.html` e `docs/assets/stile.css`, la pagina iniziale in `docs/index.html`. La pagina
delle specie (`docs/specie.html`) legge `docs/_data/specie.json`, generato da `scripts/docs-data.mjs`. Lo stesso script
scrive per intero `docs/zone-di-raccolta.md` da `zones.json`: quella pagina non si modifica a mano. I font
(Literata e Atkinson Hyperlegible Next, licenza SIL OFL) sono in `docs/assets/font/`.

Lo schema interattivo `docs/schema-previsione.html` è fatto con [Archify](https://github.com/tt-a1i/archify) 3.5.0 (Apache 2.0,
licenza in `docs/assets/LICENSE-Archify.txt`), con i colori della mappa. La figura del metodo e del README ha due formati,
`docs/assets/schema-previsione-larga.png` e `-stretta.png` per il telefono. Se cambia il modello vanno aggiornati anche questi.

## Controlli

- Tipi: `npx tsc --noEmit`.
- Prove nel browser (per esempio con puppeteer-core): prima del caricamento impostare
  `localStorage["fungoscopio-tour"]="done"` e, per schermate senza suggerimenti, `localStorage["fungoscopio-tips"]="off"`.
- Controllo giornaliero del sito pubblicato: `.github/workflows/controllo.yml` alle 6:30 UTC verifica pagina, meteo di
  oggi e dati; si lancia anche a mano da "Actions".
- Il lavoro programmato in `vercel.json` (5:00 UTC) richiama la route del meteo ogni mattina per riempire le cache.

## Aspetto

- I pannelli si distinguono per tono di fondo e spazio: niente contorni, barre colorate su un lato, aloni o vetri sfocati.
- Etichette in minuscolo normale; niente scritte piccole sopra i titoli.
- Scala dell'indice (`INDEX_STOPS`, `INDEX_OPACITY` in `lib/layers.ts`): come un semaforo, rosso spento, giallo, verde, con un gradino
  di opacità a ogni classe. Il verde vivo è solo delle celle ottime, così un giorno mediocre si riconosce anche con i
  filtri accesi. I numeri dell'indice hanno lo stesso colore, schiarito dove non si leggerebbe (`scoreInk`).
- Su telefono la scala dei colori sta sempre in vista nel pulsante «Legenda», sopra la linea del tempo (`LegendPill.tsx`); la legenda
  aperta spiega prima i colori, poi i simboli, e si apre dove sta il pulsante.
- Sulla mappa resta scritto solo il credito dello sfondo in uso (per quello scuro, © OpenStreetMap contributors © CARTO), in basso a destra sotto
  la linea del tempo. Deve restare leggibile e sempre visibile, non dietro un pulsante: lo chiede [CARTO](https://carto.com/attribution/). Le
  altre fonti (rilievo, carta dei boschi) stanno nella scheda «Come funziona». Il credito è a 11 px; su telefono, con satellite e topografica, a 10 px
  su due righe (9 px per il satellite sotto i 380 px di larghezza), perché di più finirebbe sotto la linea del tempo.
- I numeri dell'indice si scrivono con `score100` (`lib/layers.ts`), che arrotonda per difetto: così il numero sta sempre nella classe scritta accanto.
- Tra 861 e 982 px la ricerca dei luoghi si accorcia per non finire sotto la barra e torna larga mentre si scrive (`NARROW_QUERY` in
  `components/useIsMobile.ts`, stessa soglia in `app/globals.css`).
- Le regole CSS che correggono MapLibre vanno scritte con `.app` davanti, perché il suo foglio di stile si carica dopo. I nomi dei comandi per chi usa
  un lettore di schermo si traducono in `MapView.tsx`.
- Filtro sui boschi (`ForestPicker.tsx`, chiuso sotto «Tipo di bosco» perché è per chi conosce gli alberi): si cerca per nome
  dell'albero o si apre un gruppo sulle sue classi. Le chiavi sono quelle di `lib/forest.ts` (gruppo intero o classe sola);
  `forestShare` decide se basta che il bosco copra un quarto della cella (`FOREST_PART`). L'habitat proposto per le specie è
  per classe, non per gruppo.
- Nessun testo tagliato con i puntini: i nomi vanno a capo. Va controllato a 360 e 390 px, anche nelle liste aperte.
- Gli unici effetti: il filo di colore che gira intorno ai pannelli principali, il bagliore viola del pulsante 3D e quello sui
  pulsanti mai usati (Guide, Espandi).
