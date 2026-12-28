# Seduta in diretta (teleriabilitazione)

Il fisioterapista vede lo stesso schermo del paziente (guida e figura sovrapposte), gli parla e ci tocca sopra: una parte del corpo si accende, un altro punto mostra un cerchio. Gli esercizi li fa partire lui. L'app intanto misura, impara e non dà consigli (`GuidedSet.Silent`).

- `fisioterapista.html`: schermo del fisioterapista. Elenco dei pazienti, ognuno con il suo link fisso (`../#paziente=CODICE`: l'app, i suoi esercizi e la diretta), e la seduta.
- `guida.js`: ingresso del paziente, una cosa per schermata, detta anche a voce.
- `archivio.js`, `storico.js`: pazienti e sedute sul computer del fisioterapista. `ascolto.js`: capisce dalla voce del fisioterapista quale errore corregge. `ordine.js`: impara che cosa corregge per primo e che cosa lascia passare.
- `app.js`, `app.css`: la diretta dentro Fisio. `main.js` li carica dal link del paziente o dal pulsante "Seduta con il fisioterapista" (`H.LiveReady`, `IPlatform.OpenLive`). Misure, ripetizioni ed errori vengono da `H.Live()`, la parte toccata si accende con `H.Mark()`, la voce dell'app tace con `H.Quiet()`.
- `paziente.js`: il lato paziente senza grafica. Non accende fotocamera né riconoscimento: copia la tela dell'app appena disegnata (`schermo`) e, fra un esercizio e l'altro, la fotocamera.
- `index.html`, `paziente-pagina.js`: pagina minima per provare il collegamento senza Fisio (`diretta/#CODICE`).
- `corpo.js`: parti toccabili (con il numero del `Segment` di Fisio), misure, disegno. `collegamento.js`: WebRTC.
- `config.js`: indirizzo del servizio. Vuoto = solo fra due finestre dello stesso browser.
- `../../servizio-diretta`: il servizio (Cloudflare Worker). Fa solo incontrare i due dispositivi: non riceve video, voce né misure e non salva nulla.

## Archivio e PhysioMind
IndexedDB `fisio-correzioni` sul computer del fisioterapista, ogni voce cifrata con una chiave che il browser non esporta. Si salva solo se il fisioterapista segna che il paziente ha firmato il consenso.
Tre tavole, uguali a quelle che serviranno nell'area pazienti di PhysioMind (sola lettura per ora, niente collegato). "Esporta" le mette in un solo file JSON:
- `pazienti`: `{ v, id, nome, codice, consenso (data), obiettivo, quando, daDire }`. `daDire: { id, testo, audio }` è il messaggio personale ancora da consegnare: sparisce quando l'app del paziente conferma. In prova `nome` è un codice.
- `sedute`: `{ v, id, paziente, tipo: "diretta" | "casa", quando, ... }`. Diretta: `durata_s, esercizi: [{ id, lato, ripetizioni, corrette, massimi_gradi, errori }], correzioni, obiettivo, giudizi, lasciati: [{ esercizio, errore, volte }], momenti: [{ esercizio, lato, errore, testo, volte, ripetizione, parte, corretto, movimento }], accordo: { insieme, sfuggiti, soloApp, primo: { uguali, su }, versione }`; ogni correzione ha anche `visti` ed `effetto: { prima, dopo, esito }`. Casa: `ripetizioni, previste, corrette, dolore, fatica`, dal riepilogo che manda l'app del paziente.
- `minuti` (`minuti.js`): `{ v, id, paziente, tipo: "diretta" | "scheda", giorno, quando, secondi }`, una voce per ogni diretta e una al giorno per la scheda. Si contano solo con il consenso. La diretta conta da quando il paziente comincia a entrare; la scheda, che comprende l'attesa in sala, non conta se la pagina è nascosta o ferma da due minuti. "Esporta i minuti in tabella" crea un CSV con codice, data, tipo e minuti.
- `voci`: le correzioni, con voce del fisioterapista e movimento della figura.
Se il paziente cambia dispositivo l'indirizzo resta valido; lo storico è del fisioterapista, le correzioni si riconsegnano alla diretta dopo.

## Imparare dalla voce
`ascolto.js` usa lo stesso Vosk dei comandi, sul computer del fisioterapista, con un elenco chiuso di parole: non trascrive la conversazione. Sulle 65 frasi di correzione registrate con la voce di Matteo ne lega 59 all'errore giusto, 4 non le capisce e 2 valgono per due errori; su 6 frasi neutre nessun falso.
L'elenco è stato messo a punto sulle stesse frasi: nel parlato vero andrà peggio, da misurare.

## Video degli esercizi (`video.js`)

- Si registra solo con la spunta "Ha firmato il consenso a registrare il video degli esercizi", spenta di partenza e possibile solo se c'è già quella di storico e correzioni. **Con pazienti veri resta spenta finché informativa e consenso non sono definitivi.**
- Entrano nel video la fotocamera del paziente (senza figure sopra) e il microfono del fisioterapista. La voce del paziente non viene mai registrata; servono le cuffie, altrimenti può entrare dal microfono del fisioterapista.
- La fotocamera pulita viaggia su una seconda traccia video, vuota finché non si registra. Esce solo durante gli esercizi e solo se il paziente mostra il video; il paziente vede "Ti sta registrando". Con un ospite, o con l'app non ancora impostata, non si registra.
- Resta tutto nel browser del fisioterapista: `filmati` (dati della registrazione, uno per esercizio) e `pezzi` (video e punti del corpo), cifrati. Non entrano in Esporta. "Scarica" crea un file **non** cifrato, con avviso.
- Dopo `GIORNI` (30, confermati da Matteo il 27/12) si cancellano video e punti; restano ripetizioni, angoli ed errori. La scadenza si controlla quando si apre la pagina: va aperta almeno una volta a settimana.
- Rivedendo una ripetizione si può dire "Aveva ragione" (`confermato`), "No, andava bene" (`falso`) o indicare un errore non visto (`mancato`). I giudizi aspettano in `paziente.daGiudicare`, partono al collegamento dopo (`giudizi`) e si tolgono solo quando l'app risponde (`imparato`).
- In diretta il riquadro "Che cosa pensa l'app" mostra solo al fisioterapista gli errori dell'ultima ripetizione, anche quelli taciuti (`Host.Live().think`; se manca si usa `repErrors`). Il suo "No" parte subito.
- Non provato: due dispositivi veri, iPhone e Safari, sedute lunghe, spazio del disco esaurito.

## Privacy
- Al fisioterapista arriva sempre una tela disegnata: a video spento le immagini non escono dal dispositivo.
- Video, voce e dati sono cifrati da WebRTC. Nessuna registrazione. Il codice sta dopo il `#`, quindi non arriva al sito.
- Il fisioterapista entra con una chiave, salvata come segreto del servizio e mai nel codice.
- Con pazienti veri servono consenso informato, informativa e accordo sul trattamento dei dati con il fornitore.

## Limiti
- Nella pagina minima gli angoli vengono da MediaPipe e sono indicativi: la precisione misurata su REHAB24-6 riguarda l'app con YOLO, non la versione web, che usa MediaPipe anche dentro Fisio.
- La parte `jurisdiction("eu")` del servizio non si può provare in locale: va controllata al primo avvio vero.
- Fisio accende le parti per segmento: toccando un'articolazione si accende il segmento vicino (ginocchio = gamba).
- Fra un esercizio e l'altro il fisioterapista vede la fotocamera del paziente, se mostra il video.
- A video spento nella tela dell'app la fotocamera non viene disegnata (`Host.Blind`): si vedono solo le figure.

## Prova in locale
Dal sito servono anche `vendor/` e `models/`. Servizio: `npx wrangler dev --var UE:no --var CHIAVE_FISIO:prova --var SITI:http://localhost:8099`.

## Pagina di prova
Il servizio può servire anche l'app e la schermata del fisioterapista, da una versione fissa (`FILE` in `servizio-diretta/wrangler.toml`):
così la prova fra due dispositivi non tocca la demo pubblicata. Fisioterapista: `/diretta/fisioterapista.html`; il paziente apre l'invito.

## Ospite (chi prova la seduta per la prima volta)
Con «Fai provare a qualcuno» l'invito diventa `#diretta=CODICE&ospite`: niente registrazione né posizionamento da scegliere, si entra subito. Non si legge e non si salva nulla sul dispositivo dell'ospite; alla chiusura si riapre l'app normale.

## Servizio acceso
Dal 26/12/2026 `fisio-diretta` è sul Cloudflare personale di Matteo: https://fisio-diretta.mat-cuccovillo.workers.dev, con una chiave TURN con lo stesso nome. I tre segreti stanno solo lì.
Per cambiare la chiave del fisioterapista: `wrangler secret put CHIAVE_FISIO`.

## Riepilogo delle due sedute precedenti
Se il paziente ha firmato il consenso l'app manda `Recap()` (Reports.Before in FisioComune) sul canale dei comandi. Il fisioterapista lo apre
con "Com'è andata a casa"; i totali vanno nello storico. Contiene errori ripetuti, obiettivi mancati, ripetizioni non completate, dolore e fatica.

## Dispositivi
- Browser su computer, Android e iPhone: è la stessa app. Durante la diretta i comandi a voce sono spenti (`Deaf`): su iPhone toglierebbero il microfono alla chiamata.
- App Android: è una finestra su questo sito (`window.FisioApp`). Passa il link con `location.hash` (nessuna ricarica) e il tasto Indietro con `window.fisioBack()`. Senza codice, il pulsante della diretta chiede di incollare il link.

## Correzioni salvate

Solo se il fisioterapista ha segnato che il paziente ha firmato il consenso (messaggio `seduta`).

- **Dal fisioterapista** (`correzioni.js`, IndexedDB del browser, cifrato): momento, esercizio, ripetizione, parte e freccia, frase, errori visti dall'app, angoli, la voce del fisioterapista (al massimo 7 secondi), 7 secondi di figura (17 punti, 10 volte al secondo) ed errori delle ripetizioni seguenti. Mai il video, mai la traccia audio del paziente. Si esportano e si cancellano dalla pagina iniziale.
- **Dal paziente** (`correzioni.dat` e `voce-*.dat`, cifrati): solo quelle approvate a fine seduta, cioè esercizio, errore, parte, frase e voce. Si cancellano da Impostazioni.
- **Uso**: `TherapistCues` (FisioPoseYolo/Core). Quando `Coach` corregge un errore legato a una correzione dice quella, e l'app accende la parte. Se la ripetizione non vale la voce spiega perché, e la correzione si vede soltanto. Senza errore legato è un promemoria a inizio esercizio. L'app conta quante volte l'ha detta e se l'errore è sparito: lo legge il fisioterapista, l'app non la cambia da sola.
- Se il paziente è già uscito, le correzioni restano in attesa e si ripropongono alla diretta seguente.
- **Messaggio personale**: «Registra un messaggio per lui» a fine seduta, al massimo 15 secondi, con riascolto prima dell'invio. Mentre si registra il paziente non sente. L'audio sta in 400.000 caratteri perché oltre i 9 secondi si abbassano i campioni al secondo (a 15 secondi circa 9.850). Va all'app come `messaggio` di `TakeNotes`; se il paziente è già uscito arriva alla seduta dopo. Parte solo con il consenso.
- **Prova della causa**: `Recap().tests` compare in "Com'è andata a casa"; con `ask` vero e `confirmed` nullo il fisioterapista risponde, `prova` va all'app del paziente (`H.Judge(date, id, ok)`) e torna con `fatto`. La risposta resta anche nella seduta, in `prove`.
- Messaggi: `salva`, `errori` (dal paziente); `voce` (a pezzi), `correzioni`, `giudizio` (dal fisioterapista).

### Giudizi, per tarare l'app sul paziente
Nascono da ciò che il fisioterapista fa, senza pulsanti durante la seduta. Una correzione legata a un errore che l'app non aveva visto manda `mancato`. A fine seduta si chiede, per al massimo 3 errori visti dall'app almeno due volte e mai corretti, se andava bene (`falso`) o era un errore (resta solo nello storico). Sul dispositivo del paziente restano in `correzioni.dat`, sotto `giudizi` (al massimo 300). Almeno tre concordi spostano la soglia di quel paziente, 2 gradi per volta fra -4 e +6 (`Tuning.Slack`).

## Aiuto durante l'ingresso
Finché il paziente è nell'ingresso guidato manda al servizio solo `{ t: "passo", p, d }`: il passaggio (`ciao`, `consenti`, `permesso`, `bloccata`) e il tipo di dispositivo. Il collegamento parte quando ha finito (`Diretta.pronto`). Le frasi da dire al telefono sono in `guida.js` (`AIUTO`).

## Prima e dopo, ordine, ripetizioni da rivedere
- `effetto(c)` in `correzioni.js`: ultime 3 ripetizioni più quella in corso, contro le 4 dopo. Nullo se le ripetizioni dopo sono meno di 2 o se l'app non vedeva l'errore.
- `impara()` in `ordine.js`: servono 3 correzioni dello stesso errore per un posto nell'ordine, 2 sedute per "lascia passare". Va all'app solo con la conferma di fine seduta, dentro `correzioni` (`ordine: { esercizio: { primi, lascia } }`), e finisce in `Coach.Order` e `Coach.Lenient`. Le correzioni con importanza 1 non cambiano mai posto.
- `daRivedere()`: per ogni errore la ripetizione più chiara; se ne tengono tre.
- Correzione rimasta anche da solo: `Recap.Kept`, calcolato sul dispositivo del paziente.
