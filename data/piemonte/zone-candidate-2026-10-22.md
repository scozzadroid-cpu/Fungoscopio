# Nuove zone di raccolta funghi in Piemonte: ricerca web del 22/10/2026

Il report raccoglie le zone citate online che **non sono già** in `public/data/piemonte/zones.json` (30 zone). Ogni candidata è stata confrontata per nome e per distanza con le zone esistenti.

> **Stato (22/10/2026).** Inserite in `zones.json`:
> - le 27 zone del dettaglio (id 30–56) e le 2 aree con divieto (id 57–58);
> - le estensioni e gli aggiornamenti alle zone esistenti.
>
> Ogni zona ha ora il campo `reliability` (alta, media o bassa), con criteri uniformi descritti nella nota del file. Per questo alcune affidabilità differiscono dalle valutazioni qui sotto. Le "segnalazioni deboli" non sono state inserite.

- **Fonti:** stampa locale, Funghi Magazine, siti di Unioni Montane e parchi, sagre, YouTube.
- **Coordinate:** centro abitato principale (Nominatim OSM o Wikipedia), 3 decimali.
- **"(stima)":** valore dedotto, non scritto nella fonte.
- **ANEDDOTICO:** singolo ritrovamento o fonte debole.

**Limiti della ricerca**
- **Nessun punto esatto.** Nessuna fonte indica il posto preciso: i cercatori "custodiscono gelosamente i luoghi" (biellaclub). Le micro-località più precise vengono da notizie di soccorsi e incidenti, che dicono dove la gente va a funghi ma quasi mai cosa trova.
- **Ricerca incompleta.** Sono rimasti poco coperti:
  - Alta Langa e Alta Val Bormida;
  - Valle Antrona, Vergante e Baraggia;
  - Valle di Ribordone, Val Ceronda e Varisella;
  - forum, Reddit e gruppi Telegram/Facebook.
- **Verifica a campione.** Sono state ricontrollate 4 fonti (Pocapaglia, Trontano, Parco Tre Denti, Pagno): corrispondono a quanto riportato.

## Riepilogo

| # | Zona | Prov. | lat, lon | Specie | Affidabilità | Zona esistente più vicina |
|---|---|---|---|---|---|---|
| 1 | Valle Bronda (Pagno) | CN | 44.614, 7.430 | porcini | media-alta | 14.6 km, Valle Po |
| 2 | Valle Infernotto (Bagnolo, Barge) | CN | 44.767, 7.317 | porcini | media | 9.5 km, Val Pellice |
| 3 | Busca–Rossana, Monte Pagliano | CN | 44.543, 7.433 | porcini | media-bassa | 10.1 km, Valle Maira |
| 4 | Roero (Pocapaglia, Monteu Roero) | CN | 44.719, 7.887 | porcini | media | 38.7 km, Ceva |
| 5 | Langa Astigiana (Roccaverano, Serole) | AT | 44.593, 8.273 | porcini | bassa | 14.8 km, Ponzone |
| 6 | Anfiteatro Morenico (Cossano, Masino) | TO | 45.388, 7.992 | porcini | media | 19.0 km, Valle Elvo |
| 7 | Quassolo, bassa Valle Dora | TO | 45.525, 7.833 | porcini | media | 11.9 km, Valle Elvo |
| 8 | Val Lemina (San Pietro V.L.) | TO | 44.934, 7.284 | porcini, giallarelle | media | 13.1 km, Val Sangone |
| 9 | Cumiana, Monte Tre Denti | TO | 44.980, 7.377 | porcini | media | 7.2 km, Val Sangone |
| 10 | Media Val di Susa (Mompantero, Giaglione) | TO | 45.142, 7.064 | porcini, giallarelle | media-bassa | 21.8 km, Alta Val di Susa |
| 11 | Collina torinese (Superga, Pino) | TO | 45.040, 7.777 | porcini | media-bassa | 33.4 km, Val Sangone |
| 12 | Valchiusella (Trausella, Traversella) | TO | 45.490, 7.763 | porcini | bassa | 18.4 km, Valle Elvo |
| 13 | Bassa Valle Orco (Locana, Sparone) | TO | 45.418, 7.459 | porcini (stima) | bassa | 12.9 km, Valli di Lanzo |
| 14 | Valle Cervo (Rosazza, Piedicavallo) | BI | 45.676, 7.977 | porcini | media | 13.0 km, Valle Elvo |
| 15 | Valle Oropa | BI | 45.627, 7.981 | giallarelle | bassa-media | 7.6 km, Valle Elvo |
| 16 | Callabiana | BI | 45.631, 8.097 | porcini | bassa | 6.7 km, Oasi Zegna |
| 17 | Bassa Val Sermenza (Boccioleto) | VC | 45.830, 8.113 | n.d. | media | 11.4 km, Media Valsesia |
| 18 | Valle Strona e Quarne | VCO | 45.869, 8.364 | n.d. | media-alta | 6.8 km, Mottarone |
| 19 | Lago d'Orta ovest (Madonna del Sasso) | VCO | 45.788, 8.347 | n.d. | bassa | 7.5 km, Media Valsesia |
| 20 | Valle Cannobina (Gurro, Falmenta) | VCO | 46.086, 8.570 | porcini | media | 9.5 km, Val Vigezzo |
| 21 | Val Bognanco (San Bernardo) | VCO | 46.126, 8.201 | n.d. | media-alta | 16.2 km, Valle Anzasca |
| 22 | Val Divedro (Varzo, Trasquera) | VCO | 46.207, 8.254 | n.d. | media | 8.2 km, Alta Ossola |
| 23 | Trontano, Alpe Briasca | VCO | 46.090, 8.363 | porcini | media-alta | 9.3 km, Val Vigezzo |
| 24 | Valle del Ticino (Cameri, Trecate) | NO | 45.516, 8.661 | porcini | bassa | 42.5 km, Oasi Zegna |
| 25 | Val Spinti (Grondona) | AL | 44.691, 8.957 | porcini | media | 11.2 km, Alta Val Borbera |
| 26 | Sardigliano, Sant'Agata Fossili | AL | 44.753, 8.896 | porcini | bassa | 14.0 km, Capanne di Marcarolo |
| 27 | Val Cerrina e Valle Ghenza | AL | 45.121, 8.214 | porcini | bassa | 52.1 km, Valle Elvo |

Altre sezioni del report:
- **Aree con divieto:** 2 aree, utili sulla mappa come esclusioni.
- **Estensioni di zone esistenti:** 2 casi.
- **Segnalazioni deboli:** località scartate perché troppo deboli.

## Micro-località citate dai cercatori

Sono i posti più vicini a dei "segreti" che si trovano online. Diversi vengono da incidenti: molti sono canaloni o pendii ripidi.

- **Val Bognanco**
  - Si parte dal parcheggio di San Bernardo e si scende verso il rio Rasiga.
  - Il cercatore lo descrive come "versante nord, meno frequentato e più umido": "una zona davvero speciale per i funghi" (valbognanco.com, 2016).
- **Valle Cannobina**
  - Una "fungaia spettacolare in faggeto… dopo tante ore di cammino" (YouTube, ottobre 2013).
  - Il sentiero Nivetta–Calachina.
- **Valle Strona:** l'Alpe Camasca e il sentiero tra la Bocchetta di Foglia e l'Alpe Nagaria (soccorsi 2025–2026).
- **Valchiusella:** i boschi di Cima Bossola, a Trausella.
- **Valle Orco:** la frazione Piane di Locana.
- **Cumiana:** la località Bastianoni, sotto il Monte Tre Denti.
- **Valsesia**
  - Fervento e Pallancato (Boccioleto).
  - L'Alpe di Meggiana (Piode).
  - I boschi di Rassa.
- **Val Divedro:** Gebbo e Paglino (Varzo), Fraccia (Trasquera).
- **Media Ossola:** l'Alpe Briasca, sopra Trontano.
- **Busca:** il Monte Pagliano.
- **Colle del Lys:** sotto la borgata Mompellato (Rubiana).
- **Valle Cervo:** Oneglie (Campiglia Cervo).

## Zone nuove: dettaglio

### Cuneo

**1. Valle Bronda: Pagno, Brondello, Castellar**
- Coordinate: 44.614, 7.430 (municipio di Pagno). Quota: 450–1200 m (stima).
- Bosco e specie:
  - B. edulis in faggete, abetine e castagneti;
  - B. aereus sotto querce, faggi e castagni, da maggio a ottobre;
  - B. reticulatus nei castagneti;
  - porcino moro nei cedui in estate e nelle faggete in autunno.
- Note:
  - **Mercato storico dei funghi di Pagno.** Le origini dichiarate risalgono al XIV secolo. In estate e autunno si tiene ogni pomeriggio dalle 16 sotto l'ala del Mercato Comunale, e ci portano i funghi i raccoglitori di tutta la valle.
  - **Regole.** Il vecchio regolamento della Comunità Montana (residenti tutti i giorni, non residenti a giorni alterni) è probabilmente superato dal titolo regionale: da verificare.
- Fonti:
  - [saporidelpiemonte.net](https://www.saporidelpiemonte.net/blog/prodotti-tipici-del-piemonte/funghi-della-valle-bronda-pagno/)
  - [piemonteagri.it](https://www.piemonteagri.it/qualita/it/prodotti/ortofrutta-e-cereali/695-funghi-delle-vallate-piemontesi)

**2. Valle Infernotto e Montoso: Bagnolo Piemonte, Barge**
- Coordinate: 44.767, 7.317 (Bagnolo); Barge 44.730, 7.333.
- Quota: 650–1300 m. Castagneti nella fascia pedemontana, faggio e betulla tra 1000 e 1300 m.
- Note:
  - **Bagnolo.** Il sito del Comune, citato da Targatocn (1/9/2010), scrive: "a Bagnolo Piemonte, la parola funghi significa automaticamente 'porcini' o meglio 'bulè'".
  - **Barge.** Ha industrie di raccolta e conservazione dei porcini.
  - **Regole 2026 dell'Unione Montana Barge-Bagnolo.**
    - Titolo per i residenti a 20 €/anno.
    - Raccolta dall'alba al tramonto.
    - Vietata nei castagneti da frutto.
- Fonti:
  - [targatocn 2010](https://www.targatocn.it/234?cHash=5501d9ff2dd70d9eeea73fa196c9e764&tx_ttnews%5Bcat%5D=232&tx_ttnews%5Bday%5D=01&tx_ttnews%5Bmonth%5D=09&tx_ttnews%5Btt_news%5D=281276&tx_ttnews%5Byear%5D=2010)
  - [Unione Montana, regole 2026](https://www.unionemontanabargebagnolo.it/2026/08/raccolta-funghi-anno-2026/)
  - [ghironda.com](https://www.ghironda.com/vallepo/comuni/barge.htm)

**3. Fascia pedemontana Busca–Rossana: Monte Pagliano, imbocco della Valle Varaita**
- Coordinate: 44.543, 7.433 (Rossana); Busca 44.517, 7.467.
- Quota: 450–1000 m (stima). Castagneti: "fungo e castagna… nascono nello stesso bosco".
- Periodo: settembre–ottobre (stima).
- Note:
  - **Sagra della Castagna e del Fungo di Rossana**, 2–4/10/2026, con mostra micologica del Gruppo Micologico Bovesano.
  - **ANEDDOTICO.** Porcino da 1 kg in "zona Monte Pagliano, sulla collina buschese" (28/10/2015).
  - **Confine.** È solo la fascia collinare bassa: confina con la zona esistente "Valle Varaita".
- Fonti:
  - [targatocn 2026](https://www.targatocn.it/2026/09/25/leggi-notizia/argomenti/gusto-e-gusti/articolo/rossana-sagra-della-castagna-e-del-fungo-quando-a-finire-in-tavola-e-il-bosco-autunnale-3.html)
  - [targatocn, porcino a Busca](https://www.targatocn.it/leggi-notizia/argomenti/targato-curiosita/articolo/porcino-da-record-a-busca.html)

**4. Roero: Pocapaglia, Monteu Roero, Montà, Santo Stefano Roero**
- Coordinate: 44.719, 7.887 (Pocapaglia); Monteu Roero 44.783, 7.933.
- Quota: 250–450 m (stima). Boschi collinari e castagneti delle Rocche.
- Specie: porcini, soprattutto B. aereus, "il fragrante e scurissimo porcino".
- Periodo: luglio–ottobre (stima). Nelle estati calde le colline restano asciutte già a fine giugno.
- Note:
  - **ANEDDOTICO.** Fungo da 1,178 kg "nei boschi attorno a Pocapaglia" (Cuneo24, 27/9/2026); la specie non è indicata.
  - **Funghi Magazine (11/10/2024).** Colline Po-Monferrato-Langhe-Roero "candidati ad avere buone nascite di Aereus".
  - **Regole.** Vietati i castagneti da frutto.
- Fonti:
  - [roeroturismo.it](https://roeroturismo.it/prodotti-tipici/i-funghi-guardiani-dei-boschi-del-roero/)
  - [cuneo24](https://www.cuneo24.it/2026/09/fungo-da-record-nei-boschi-di-pocapaglia-trovato-un-esemplare-da-oltre-11-kg-361563)
  - [funghimagazine](https://funghimagazine.it/funghi-11-10-2024/)

### Asti

**5. Langa Astigiana e Val Bormida astigiana: Roccaverano, Serole, Olmo Gentile, San Giorgio Scarampi, Mombaldone, Vesime**
- Coordinate: 44.593, 8.273 (Roccaverano).
- Quota: 400–850 m (stima). Boschi di latifoglie e conifere.
- Note:
  - **Funghi Magazine (25/9/2026).** "Possibile boom di Porcini in Appennino Astigiano-Alessandrino, dove già si sta raccogliendo bene." Parla di macro-aree, senza comuni.
  - **Astigiando.** Nell'Astigiano prevalgono "i bulè (porcini) e le famiole".
  - **Regole dell'Unione Montana Langa Astigiana Val Bormida (14 comuni).**
    - Vietati i castagneti da frutto e quelli pascolati o sfalciati.
    - Vietato raccogliere l'ovolo chiuso.
    - Peste suina: disinfezione di mezzi, calzature e cani.
  - **Controllo gratuito.** L'ASL AT controlla i funghi dal 15/9 al 14/11.
- Fonti:
  - [funghimagazine 25/09/2026](https://funghimagazine.it/aggiornamento-nascite-25-09-2026/)
  - [atnews 2025](https://www.atnews.it/2025/09/raccolta-funghi-dallunione-montana-langa-astigiana-val-bormida-istruzioni-e-consigli-per-essere-in-regola-269080)
  - [astigiando.it](https://astigiando.it/degustando.htm)

### Torino

**6. Anfiteatro Morenico di Ivrea: Cossano Canavese, Caravino (Castello di Masino)**
- Coordinate: 45.388, 7.992 (Cossano); Caravino 45.398, 7.960.
- Quota: circa 400 m. Castagni e querce.
- Periodo: settembre–ottobre (stima).
- Note:
  - **Sagra del Fungo di Cossano** (3–4/10/2026), presentata come festa dei "bôlè dell'Anfiteatro Morenico di Ivrea".
  - **SiViaggia (2024).** Al Castello di Masino, bene FAI, "si trovano tantissimi porcini". Le regole FAI nel parco del castello non sono state trovate.
- Fonti:
  - [Città Metropolitana](https://www.cittametropolitana.torino.it/comunicazione/giaveno-il-fungo-e-festa-dal-1deg-all11-ottobre-e-cossano-canavese-si-celebrano-i)
  - [sagreautentiche.it](https://sagreautentiche.it/sagre/sagra-del-fungo-di-cossano-canavese/)
  - [siviaggia.it](https://siviaggia.it/idee-di-viaggio/raccolta-funghi-italia-luoghi/485337/)

**7. Quassolo: bassa Valle Dora Baltea (Quincinetto, Settimo Vittone)**
- Coordinate: 45.525, 7.833.
- Quota: 500–700 m. Castagneti secolari.
- Periodo: settembre–ottobre.
- Note:
  - **Sagra del Porcino.** 20ª edizione il 17–20/9/2026, con trekking nei boschi.
  - **"Trekking del porcino".** Nel 2006 si teneva nei castagneti con un micologo dell'Associazione Micologica Valdostana.
- Fonti:
  - [La Sentinella 2006](https://ricerca.gelocal.it/lasentinella/archivio/lasentinella/2006/09/21/IZ2PO_IZ201.html)
  - [sagr.it](https://sagr.it/piemonte/torino-e-dintorni/eventi/sagra-del-porcino-mt1alfu8)

**8. Val Lemina: San Pietro Val Lemina (Pinerolese)**
- Coordinate: 44.934, 7.284.
- Specie: porcini (B. edulis) e gialli (C. cibarius). Periodo: settembre–ottobre (stima).
- Note:
  - **Turismo Torino** la indica, con Giaveno, come una delle "patrie" dei funghi.
  - **Sagra del fungo**, giunta alla 56ª edizione nel 2023.
  - **Regole dell'Unione Montana del Pinerolese.**
    - Titolo per i residenti: 20 €/anno.
    - Limite di 3 kg.
    - Multa di 86 € senza titolo.
- Fonti:
  - [turismotorino.org](https://turismotorino.org/en/visita/cosa-fare-e-vedere/enogastronomia/i-prodotti-tipici/i-funghi)
  - [comeedove.it](http://www.comeedove.it/san-pietro-val-lemina-ospita-la-56-edizione-della-sagra-del-fungo/)
  - [umpinerolese.it](https://www.umpinerolese.it/archivio/pagine/Raccolta_funghi.asp)

**9. Cumiana: Parco Monte Tre Denti–Freidour**
- Coordinate: 44.980, 7.377.
- Quota: 563–1445 m. Castagno, faggio, rovere, carpino, pino silvestre.
- Note:
  - **Scheda del parco.** In autunno "il bosco è percorso da persone in cerca di funghi (soprattutto i prelibati Boleti ed i Reali)". Per il territorio di Cumiana cita anche i gallinacci.
  - **Soccorso.** Due fungaioli recuperati in elicottero in località Bastianoni (17/10/2025).
- Fonti:
  - [parks.it, scheda del parco](https://www.parks.it/parco.monte.tre.denti.freidour/par.php)
  - [parks.it, prodotti](https://www.parks.it/parco.monte.tre.denti.freidour/prodotti.php)
  - [valsusaoggi](https://www.valsusaoggi.it/marito-e-moglie-fungaioli-si-perdono-nel-bosco-recuperati-dallelicottero/)

**10. Media Val di Susa, versante Rocciamelone: Mompantero, Giaglione, Susa**
- Coordinate: 45.142, 7.064 (Mompantero); Giaglione 45.140, 7.015.
- Quota: 800–1500 m. Boschi misti di faggio e abete bianco.
- Periodo: per i porcini la finestra migliore va da metà settembre a fine ottobre, a 900–1400 m. I finferli escono da giugno ad agosto.
- Note:
  - **Fonte debole.** NaturNext (2025) contiene anche affermazioni non verificabili.
  - **ANEDDOTICO.** Oltre 300 finferli contati su un pendio sopra Susa nel 2019.
  - **Distanza dalla zona esistente.** È distinta dall'Alta Val di Susa (Oulx, Salbertrand), che è a circa 22 km.
- Fonti:
  - [naturnext.eu](https://www.naturnext.eu/it/valle-di-susa-e-funghi-quali-specie-si-trovano-in-questi-boschi)
  - [visitvaldisusa.it](https://visitvaldisusa.it/funghi-valdisusa/)
  - [laboratorioaltevalli.it](https://www.laboratorioaltevalli.it/blog/fiori-e-piante/raccogliere-funghi-val-di-susa-e-val-sangone-come-mettersi-regola)

**11. Collina torinese: Superga, Pino Torinese, Baldissero, Pecetto**
- Coordinate: 45.040, 7.777 (Pino Torinese).
- Quota: 300–670 m (stima). Querce e castagni.
- Specie: B. aereus, B. reticulatus (aestivalis). Periodo: maggio–ottobre (stima).
- Note: nel libro IPLA di Igor Boni (2018, 350 specie censite) sono tra i funghi più ricercati della collina. Il titolo regionale si può pagare anche all'Ente Parco Po e Collina. Nessuna località precisa.
- Fonti:
  - [iltorinese.it](https://iltorinese.it/2020/02/11/collina-torinese-perla-biodiversita-funghi/)
  - [parcopopiemontese.it](https://www.parcopopiemontese.it/news-dettaglio.php?id=30343)

**12. Valchiusella: Trausella (Valchiusa), Traversella, Brosso**
- Coordinate: 45.490, 7.763 (Trausella).
- Note:
  - **ANEDDOTICO.** Un fungaiolo è stato soccorso nei boschi di Cima Bossola (19/9/2025).
  - **Regole 2026 dell'Unione Valchiusella.** Titolo per i residenti a 20 €, valido nei 3 comuni.
- Fonti:
  - [quotidianocanavese](https://www.quotidianocanavese.it/cronaca/trausella-cercatore-funghi-malore-soccorso-alpino-57014)
  - [unionevalchiusella.it](https://www.unionevalchiusella.it/it-it/avvisi/2026/raccolta-funghi-epigei-per-la-stagione-2026-380746-1-81be85970b39432095a99855cff0af3a)

**13. Bassa Valle Orco, fuori dal Parco Gran Paradiso: Locana, Sparone, Ribordone, Alpette**
- Coordinate: 45.418, 7.459 (Locana).
- Note:
  - **ANEDDOTICO.** Un cercatore è scivolato nei boschi di Piane di Locana (18/9/2026).
  - **Regole.** Le parti alte dei comuni sono nel Parco Gran Paradiso (vedi le aree con divieto).
- Fonti:
  - [quotidianocanavese](https://www.quotidianocanavese.it/cronaca/locana-soccorso-alpino-cercatore-di-funghi-62135)
  - [Unione Montana Gran Paradiso](https://unionemontana-granparadiso.to.it/it-it/avvisi/2023/tesseramento-raccolta-funghi-epigei-spontanei-277311-1-04f89f0a13a7ccd3ab8cb2f04b6e665d)

### Biella e Vercelli

**14. Valle Cervo: Rosazza, Piedicavallo, Campiglia Cervo (frazione Oneglie)**
- Coordinate: 45.676, 7.977 (Rosazza).
- Quota: 900–1600 m (stima). Faggete estese.
- Specie: B. edulis. Periodo: da metà luglio a fine ottobre.
- Note:
  - **biellaclub.** Pubblica una foto di B. edulis didascalizzata "Oneglie, Valle Cervo – ottobre 2014".
  - **Incidenti.** Due cercatori si sono persi a Piedicavallo (2022); un cercatore è morto a Rosazza (2018).
- Fonti:
  - [biellaclub.it](https://www.biellaclub.it/territorio/funghi/index.php)
  - [newsbiella](https://www.newsbiella.it/2022/10/05/leggi-notizia/argomenti/cronaca-5/articolo/vanno-a-funghi-ma-si-perdono-di-vista-nei-boschi-coppia-di-amici-in-difficolta-a-piedicavallo.html)
  - [notiziaoggi](https://notiziaoggi.it/cronaca/cercatore-di-funghi-perde-la-vita/)

**15. Valle Oropa: boschi sotto Oropa (Cossila, Pralungo)**
- Coordinate: 45.627, 7.981.
- Quota: 700–1200 m (stima).
- Specie: giallarelle (C. cibarius, foto "Oropa – luglio 2013"); porcini non confermati.
- Note:
  - **Funghi Magazine (2018–2019).** Definisce la valle "storicamente meta dei raccoglitori di funghi".
  - **Regole.** È nella Riserva Speciale Sacro Monte di Oropa; le regole di raccolta non sono state trovate.
- Fonti:
  - [biellaclub.it](https://www.biellaclub.it/territorio/funghi/index.php)
  - [notiziaoggi](https://notiziaoggi.it/attualita/pugni-tra-cercatori-di-funghi-per-un-cestino-ancora-da-riempire/)

**16. Callabiana: bassa Valle Cervo e Valle Mosso**
- Coordinate: 45.631, 8.097.
- Note: ANEDDOTICO. Un 79enne è stato multato per un porcino raccolto senza tesserino (28/9/2023).
- Fonte: [laprovinciadibiella](https://laprovinciadibiella.it/cronaca/a-callabiana-cento-euro-di-multa-per-un-fungo-porcino/)

**17. Bassa Val Sermenza: Boccioleto (Fervento, Pallancato)**
- Coordinate: 45.830, 8.113.
- Quota: 700–1400 m (stima).
- Note:
  - **Incidenti.** Un cercatore è morto in un canalone a Fervento ("un luogo che conosceva bene", 6/9/2024); un altro è stato soccorso a Pallancato (2022). La specie non è indicata.
  - **Regole.** Tesserino dell'Unione Montana Valsesia.
- Fonti:
  - [valsesianotizie](https://www.valsesianotizie.it/2024/09/07/leggi-notizia/argomenti/cronaca-9/articolo/tragedia-in-valsesia-cercatore-di-funghi-novarese-muore-precipitando-in-una-scarpata-1.html)
  - [notiziaoggi](https://notiziaoggi.it/varallo-e-alta-valsesia/dramma-in-alta-valsesia-cercatore-di-funghi-trovato-senza-vita/)

### Verbano-Cusio-Ossola e Novara

Regole valide per tutto il VCO: tesserino unico (5 € al giorno, 10 € a settimana, 30 € all'anno, 60 € per due anni, 90 € per tre).

**18. Valle Strona e Quarne: Quarna Sotto (Alpe Camasca), Campello Monti**
- Coordinate: 45.869, 8.364 (Quarna Sotto); Campello Monti 45.936, 8.237.
- Quota: 800–1300 m (stima).
- Note:
  - **Zona molto battuta.** All'Alpe Camasca ci sono stati molti interventi di soccorso nel 2025–2026, compreso un cercatore morto il 9–10/9/2026.
  - **Funghi Magazine (2023).** Segnala porcini rossi (B. pinophilus) nel Cusio già da 500 m.
  - **Regole.** La parte ovest è nel Parco Alta Valsesia e Alta Val Strona.
- Fonti:
  - [vconews](https://www.vconews.it/2025/09/20/leggi-notizia/argomenti/cronaca-28/articolo/quarna-cercatore-di-funghi-cardiopatico-ritrovato-in-stato-confusionale-nei-boschi-foto.html)
  - [ecorisveglio](https://www.ecorisveglio.it/2026/09/10/trovato-morto-allalpe-camasca-il-cercatore-di-funghi-disperso-la-lettera-accorata-di-un-soccorritore/)

**19. Lago d'Orta, sponda ovest: Madonna del Sasso, Arola**
- Coordinate: 45.788, 8.347.
- Quota: 500–900 m (stima). Betulla e faggio.
- Note: ANEDDOTICO. Un cercatore si è perso di notte (4/9/2022).
- Fonte: [notiziaoggi](https://notiziaoggi.it/cronaca/ricerche-nella-notte-per-un-cercatore-di-funghi-disperso/)

**20. Valle Cannobina: Gurro, Falmenta, Cursolo-Orasso**
- Coordinate: 46.086, 8.570 (Gurro); faggete intorno a 46.103, 8.600.
- Quota: 700–1400 m (stima). Castagneti in basso, faggete più in alto.
- Specie: porcini. Periodo: da fine agosto a ottobre.
- Note:
  - **YouTube (2013).** Tre video di un cercatore di Omegna, tra cui "FUNGHI PORCINI OTTOBRE 2013 RECORD FUNGAIA VALLE CANNOBINA", in faggeta. ANEDDOTICO e datato.
  - **Soccorsi.** Interventi sopra Gurro (2022) e sul sentiero Nivetta–Calachina (2025).
  - **Regole.** Cursolo-Orasso è in parte nel Parco Val Grande.
- Fonti:
  - [YouTube](https://www.youtube.com/watch?v=GfZf0E0HoGM)
  - [ossolanews](https://www.ossolanews.it/2022/08/30/leggi-notizia/argomenti/cronaca-27/articolo/si-frattura-una-caviglia-mentre-cerca-funghi-soccorsa-in-valle-cannobina.html)
  - [verbanonews](https://www.verbanonews.it/aree-geografiche/lombardia/2025/09/10/due-cercatori-di-funghi-della-provincia-di-varese-salvati-nella-notte-in-valle-cannobina/1008550/)

**21. Val Bognanco: San Bernardo, Alpe Arza, rio Rasiga**
- Coordinate: 46.126, 8.201 (Bognanco); San Bernardo 46.151, 8.195.
- Quota: 700–1800 m (stima). Boschi misti di conifere.
- Note:
  - **Il cercatore Piero Porotti** (2016) descrive la discesa verso il rio Rasiga, "versante nord, meno frequentato e più umido", come "una zona davvero speciale per i funghi".
  - **Escursione didattica.** Il guardiaparco e micologo Dario Gisotti ne ha guidata una (2024).
  - **Soccorso.** Ricerche di una cercatrice a San Bernardo (19/9/2026).
- Fonti:
  - [valbognanco.com](https://www.valbognanco.com/news/funghi)
  - [ossolanews 2024](https://www.ossolanews.it/2024/09/20/leggi-notizia/argomenti/territorio-3/articolo/i-funghi-della-val-dossola-uniniziativa-divulgativa-con-il-guardiaparco-dario-gisotti-1.html)
  - [ossolanews 2026](https://www.ossolanews.it/2026/09/19/leggi-notizia/argomenti/cronaca-27/articolo/mancato-rientro-di-una-cercatrice-di-funghi-in-val-bognanco-attivate-le-ricerche.html)

**22. Val Divedro: Varzo (Gebbo, Paglino), Trasquera (Fraccia)**
- Coordinate: 46.207, 8.254 (Varzo).
- Quota: 700–1700 m (stima). Periodo: ottobre.
- Note:
  - **Incidenti.** Un cercatore disperso e poi ritrovato (2024); un altro morto in zona Paglino (2025).
  - **Regole.** L'Alpe Veglia è nel Parco Veglia-Devero.
- Fonti:
  - [verbanonews 2024](https://www.verbanonews.it/aree-geografiche/lombardia/2024/10/07/ritrovato-il-cercatore-di-funghi-varesino-disperso-a-varzo-ha-trascorso-la-notte-in-un-rifugio-di-fortuna/990366/)
  - [verbanonews 2025](https://www.verbanonews.it/aree-geografiche/piemonte/2025/10/03/a-varzo-tragico-incidente-nei-boschi-cercatore-di-funghi-di-55-anni-trovato-senza-vita/1009924/)

**23. Trontano: Alpe Briasca, media Ossola**
- Coordinate: 46.090, 8.363.
- Quota: 600–1600 m (stima). Periodo: settembre.
- Note:
  - **Sagra del Fungo.** Si tiene dal 1985 e celebra "il fungo porcino" dei boschi locali (40ª edizione il 18–20/9/2026).
  - **Incidente.** Un cercatore è morto all'Alpe Briasca (2025).
  - **Regole.** Il comune è in parte nel Parco Val Grande: verificare se l'alpe è dentro il parco.
- Fonti:
  - [verbanonews 2024](https://www.verbanonews.it/aree-geografiche/piemonte/2024/09/10/porcini-protagonisti-torna-la-sagra-del-fungo-di-trontano/988767/)
  - [verbanonews 2025](https://www.verbanonews.it/aree-geografiche/lombardia/2025/09/24/tragedia-sopra-trontano-nel-verbano-cusio-ossola-trovato-senza-vita-il-cercatore-di-funghi-disperso/1009330/)

**24. Valle del Ticino piemontese: Cameri, Trecate**
- Coordinate: 45.516, 8.661 (Cameri).
- Quota: 100–200 m. Boschi planiziali e querceti (stima).
- Specie: porcini estivi (B. reticulatus) e neri (B. aereus). Periodo: luglio–settembre (stima).
- Note:
  - **Funghi Magazine (10/8/2023).** "Lungo il Ticino si è avuta una buona buttata di Porcini Estivi e Neri-Bronzini".
  - **Sponda incerta.** Non è chiaro se si tratti della sponda piemontese o di quella lombarda.
  - **Regole del parco.** n.d.
- Fonti:
  - [funghimagazine 10/08/2023](https://funghimagazine.it/aggiornamento-funghi-10-08-2023/)
  - [funghimagazine 13/09/2023](https://funghimagazine.it/aggiornamento-funghi-13-09-2023/)

### Alessandria

**25. Val Spinti: Grondona**
- Coordinate: 44.691, 8.957.
- Quota: 300–900 m (stima). "Fitti boschi di castagni e querce".
- Note:
  - **Radio Gold (2021)** cita le "valli Borbera, Spinti e Lemme" tra le zone di raccolta del Novese.
  - **Guida Alexala**: "funghi porcini della Valle Spinti".
  - **Un cercatore locale** (2016): "ci vogliono due-tre giorni di pioggia continua".
  - **Peste suina.** Il comune era nell'area infetta dal 2022; la raccolta è stata permessa di nuovo nel 2023. Lo stato nel 2026 non è noto.
- Fonti:
  - [radiogold.it](https://radiogold.it/community-gold/consigli/289350-dove-raccogliere-funghi-provincia-alessandria-autunno-2021/)
  - [ovadaonline](https://ovadaonline.ilpiccolo.net/2016/10/04/autunno-andiamo-e-tempo-di-cercare-funghi-20230422-1540-476432/)
  - [guida Alexala (PDF)](https://sid.alexala.it/uploads/download/84e6db24075274b51b46385c6ec7c941/89e107cb6ff3921fa7488fa32636dbe8/dei-tesori-della-campagnadef.pdf)

**26. Colline tra Valle Scrivia e Val Grue: Sardigliano, Sant'Agata Fossili**
- Coordinate: 44.753, 8.896 (Sardigliano).
- Quota: 250–500 m (stima).
- Note:
  - **Guida Alexala.** "Conosciuta per i pregiati funghi porcini, dal colore marrone intenso e molto profumati".
  - **Fonte debole.** È una guida turistica senza data.
- Fonte: [guida Alexala (PDF)](https://sid.alexala.it/uploads/download/84e6db24075274b51b46385c6ec7c941/89e107cb6ff3921fa7488fa32636dbe8/dei-tesori-della-campagnadef.pdf)

**27. Val Cerrina e Valle Ghenza, Monferrato Casalese: Cerrina Monferrato, Odalengo Grande e Piccolo**
- Coordinate: 45.121, 8.214 (Cerrina).
- Quota: 200–450 m (stima).
- Note:
  - **Guida Alexala.** "Il sottobosco è anche il terreno ideale per i funghi porcini" (zona da tartufi).
  - **Fonte debole.** Una sola fonte turistica.
- Fonti:
  - [guida Alexala (PDF)](https://sid.alexala.it/uploads/download/84e6db24075274b51b46385c6ec7c941/89e107cb6ff3921fa7488fa32636dbe8/dei-tesori-della-campagnadef.pdf)
  - [casalenews](https://www.casalenews.it/attualita/ad-odalengo-piccolo-ce-tufo-tartufo-28430.html)

## Aree con divieto

Sono utili sulla mappa come zone da escludere, come già fatto per il Parco Val Grande.

- **Parco Nazionale Gran Paradiso, versante piemontese: Ceresole Reale, Noasca, Valprato Soana, Ronco Canavese** (45.454, 7.315, Noasca).
  - Il regolamento di fruizione (art. 1, c. 4) vieta la raccolta dei prodotti del sottobosco, funghi compresi.
  - Fanno eccezione i residenti nel proprio comune e i proprietari di immobili nel parco.
  - Vietati rastrelli e uncini.
  - Fonte: [pngp.it](https://www.pngp.it/regolamento-fruizione)
- **Parco La Mandria, area cintata: Venaria Reale, Druento** (45.166, 7.569).
  - La raccolta dei funghi è vietata anche con il titolo regionale, salvo per motivi scientifici o didattici.
  - Fonte: [parchireali.it](https://www.parchireali.it/divieto-di-raccolta-funghi/)

## Estensioni di zone esistenti, non nuove

- **Andrate, alta Serra d'Ivrea e Mombarone (TO, 45.550, 7.884).**
  - Funghi Magazine pubblica tabelle delle nascite per questa zona ([voce Andrate](https://funghimagazine.it/encyclopedia/andrate/)).
  - È il versante canavese del Mombarone, a 7 km dalla zona 16 "Valle Elvo / Serra", che lo cita già: conviene estendere quella.
- **Valsesia centrale: Rassa (Val Sorba), Piode (Alpe di Meggiana), Campertogno (45.768, 8.013).**
  - È tra le zone 17 (Alta Valsesia) e 18 (Media e bassa Valsesia).
  - Molti soccorsi nel 2022–2026. Nel 2026 la stagione è descritta come "particolarmente ricca di miceti" ([notiziaoggi](https://notiziaoggi.it/cronaca/cercatore-di-funghi-ferito-allalpe-di-meggiana/)).
  - Si può aggiungere ai nomi della zona 18.

## Segnalazioni deboli (non da inserire)

- **Monte Bracco (Rifreddo, Envie).** Solo un murale con "i funghi tipici del Monte Bracco" ([laguida.it](https://laguida.it/2020/10/14/un-grande-murales-di-35-metri-racconta-rifreddo)).
- **Valle Colla e Bisalta (Boves).** "Area ricca di funghi", specie non indicate ([comuni-italiani](https://rete.comuni-italiani.it/wiki/Boves/Caratteristiche_del_Territorio/Valle_Colla)).
- **Alta Langa (Mombarcaro, Murazzano, Bossolasco).** Solo fonti turistiche generiche. Non letto: l'avviso dell'Unione Montana Alta Langa sulla raccolta funghi ([link](https://www.unionemontanaaltalanga.it/Dettaglionews?IDNews=236858)).
- **Colle del Lys e Rubiana (Mompellato).** Un cercatore ferito (2021); secondo la guida del parco storicamente "abbondavano i funghi" ([valsusaoggi](https://www.valsusaoggi.it/valsusa-col-del-lys-due-cercatori-di-funghi-feriti-interviene-lelisoccorso/)).
- **Bassa Val di Susa, versante Orsiera (Mattie, Meana, Bussoleno, San Giorio).** Nessun ritrovamento specifico. Il regolamento del Parco Orsiera ammette la raccolta secondo le norme regionali ([PDF](http://www.parco-orsiera.it/Archivio/ente/regolamento.pdf)), mentre la zona 13 riporta "solo residenti" (tabella 2014): da chiarire.
- **Località con molte foto di porcini sulla [galleria 3bmeteo](https://www.3bmeteo.com/community/fotogallery/funghi-porcini/433370).**
  - Forno Canavese, Pratiglione, Frassinetto.
  - Castelnuovo Nigra e Borgiallo (Valle Sacra).
  - Chiaverano e Bollengo.
  - San Giorio di Susa, Val della Torre.
- **Monte Musinè e Val della Torre.** I "porcini neri, i moru" sotto le querce sono ricordati come "ricordo del passato" (Rivista .eco, pagina non accessibile).
- **Corio, frazione Ritornato (Val Malone).** Due fungaioli dispersi il 24/09/2026; specie non indicata.
- **Ghemme e Cavaglio d'Agogna (NO).** Unica fonte: un incidente di caccia a un raccoglitore di "funghi e castagne" (2017).
- **Esclusi per risultato negativo.**
  - Riserva della Vauda: i "porcini" citati sono B. castaneus e Xerocomus badius.
  - Bosco delle Sorti della Partecipanza di Trino: il censimento micologico AMINT del 2010 non elenca porcini né Cantharellus.

## Aggiornamenti alle zone esistenti

- **Valle Maira (6):** porcino da 2,2 kg nei boschi sopra Dronero (Targatocn, 5/10/2026).
- **Monregalese (2):**
  - porcini "gemelli" oltre 1,6 kg in Val Maudagna ([cuneodice](https://www.cuneodice.it/curiosita/monregalese/porcini-da-record-in-val-maudagna-due-esemplari-gemelli-superano-gli-16-kg-di-peso_128983.html));
  - due porcini da 1,2 e 1,1 kg a Lurisia (2022).
- **Ceva / Langa Cebana (9):** regole 2026 dell'Unione:
  - titolo per i residenti a 20 €/anno;
  - voucher da 5 e 10 € negli esercizi convenzionati;
  - vietati i castagneti da frutto pascolati o sfalciati e i fondi chiusi.
- **Val Sangone (11):**
  - Fungo in Festa 1–11/10/2026, prima edizione come Fiera Nazionale;
  - Fungometro del 18/10/2026: porcini "ancora abbastanza scarsi".
- **Oasi Zegna / Val Sessera (15):** foto di B. edulis su biellaclub ("Panoramica Zegna" 2011 e 2014, Val Sessera 2012) e di Cantharellus (Val Sessera 2008).
- **Val Vigezzo (19):** settembre 2026:
  - un cercatore morto all'Alpe Campra, sopra Druogno;
  - due dispersi ad Arvogno, poi ritrovati;
  - ricerche all'Alpe Blitz e a Dissimo.
- **Mottarone (22):** è la zona VCO che nel 2023 ha incassato di più dal tesserino (34.221 €).
- **Alta Val Borbera (24):** Pallavicino (Cantalupo Ligure, 44.734, 9.092) è il "ritrovo in autunno quando la cerca dei funghi… dà il meglio" (guida Alexala).
- **Ovadese e Capanne (27, 28):**
  - quattro cercatori soccorsi in un giorno (24/9/2024);
  - un cercatore morto a Olbicella, frazione di Molare (2024);
  - Sagra del Fungo Porcino a Cassinelle il 10/9/2026.
- **Ponzone e Valle Erro (29):** 7ª Festa del Fungo a Ciglione nel 2026.

## Regole regionali 2026

Fonti: L'Ancora 07/09/2026, newsbiella 10/09/2026.

- **Titolo:** 5 € al giorno, 10 € a settimana, 30 € all'anno, 60 € per due anni, 90 € per tre.
- **Limite:** 3 kg al giorno a persona, porcini e ovuli insieme.
- **Divieti:**
  - raccogliere dal tramonto all'alba;
  - usare rastrelli e uncini.
- **Obbligo:** cesto rigido.
- **Esenzione:** i minori di 14 anni accompagnati non pagano.
- **Multe senza titolo:** da 200 a 600 €.
