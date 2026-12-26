# Due dispositivi insieme (prototipo)

Tutti e due davanti alla persona, uno a circa 35° da una parte e uno a circa 55° dall'altra. Servono per la taratura in studio e, come alternativa, a casa di chi ha due dispositivi.
Pagina separata dall'app: `…/doppio/`. Non cambia niente nell'app e non salva niente da sola.

## Come si usa
1. I due dispositivi sulla stessa rete Wi-Fi. Sul primo si apre la pagina, si scrive l'altezza e si tocca «Questo è il primo».
2. Il secondo inquadra il codice QR e apre il collegamento. Mostra a sua volta un codice, da far vedere alla fotocamera del primo.
3. Si sistemano: tutti e due devono vedere la persona dalla testa ai piedi. Poi «Inizia la taratura»: 12 secondi, due squat lenti e le braccia di lato.
4. Compaiono angoli, lunghezze del corpo e quanto le due viste vanno d'accordo. «Salva le misure» scarica un file.

## Come funziona
- **Collegamento** (`abbina.js`): diretto fra i due (WebRTC). I dati per trovarsi stanno nei due codici, quindi niente Cloudflare e niente server. Le reti per gli ospiti spesso impediscono ai dispositivi di parlarsi: in quel caso si usa l'hotspot di uno dei due.
- **Riservatezza**: fra i due passano solo i 17 punti del corpo. Il video resta su ciascun dispositivo.
- **Sincronia** (`Orologio` in `fusione.js`): il primo misura la differenza fra i due orologi; quello che resta (il ritardo delle fotocamere) si ricava confrontando i movimenti.
- **Taratura** (`calibra`): niente scacchiera. La posizione del secondo si ricava dal corpo che si muove, la scala dall'altezza. Dà anche `scarto`: sotto 4 cm si accetta. Da solo non basta: `dubbi` elenca le articolazioni in cui due viste e una differiscono in media di più di 16° per le spalle e 25° per le altre (soglie provvisorie: con uno davanti e uno di fianco il braccio sbagliato si segnala solo metà delle volte, quindi conta soprattutto la posizione obliqua), e lì la pagina scrive «non sicuro».
- **Unione** (`unisci`): ogni punto dove si incontrano le due viste; se una non lo vede bene, resta la stima dell'altra.

## Che cosa è stato provato
- `node prova-fusione.mjs`: persona finta e due fotocamere finte. I conti tornano, ma **non dice quanto è precisa sulle persone vere**.
- Pagina completa fra due finestre di Chromium, con i codici letti da un'immagine storta e un po' sfocata.
- Calcolo su persone vere: 53 riprese doppie di REHAB24-6 (9 persone, MediaPipe, fotocamere a 90° fra loro, focale nota). Errore con uno solo (a 35° / a 58°) e con due: ginocchio nello squat 12,2 / 13,4 e 9,1; anca nello squat 12,4 / 10,7 e 5,5; braccio di lato 9,3 / 8,7 e 5,0; gamba di lato 12,1 / 13,8 e 7,6 gradi. Con uno esattamente davanti e uno di fianco il braccio peggiora (da 5,3 a 24): per questo si mettono in obliquo. Bastano 6 secondi di movimento.
- **Mai provato**: due dispositivi veri, reti vere, iPhone, angoli fra i due diversi da 90°.

## Che cosa manca
- Precisione con dispositivi veri, nel laboratorio. La posizione ricavata dal corpo sbaglia di circa 10° (fino a 35°): è il margine più grande per migliorare.
- La voce che guida (oggi le indicazioni sono solo scritte) e l'ingresso nella taratura dell'app.
- App Android installata: non ha il permesso di rete, quindi per ora la pagina si apre in Chrome.

Librerie in `librerie/`: qrcode-generator 2.0.4 (MIT) e jsQR 1.4.0 (Apache 2.0).
