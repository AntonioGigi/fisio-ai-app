# Versione B: alternativa consigliata (MediaPipe 3D, web app)

Stessa funzione della versione A (webcam, scheletro, angoli) ma con **MediaPipe Pose Landmarker**, lo stesso motore della beta di Antonio.

## Perché è consigliata

- **33 punti del corpo** invece di 17, con talloni e punte dei piedi: misura anche la caviglia.
- **Angoli in 3D** calcolati sulle coordinate in metri stimate dal modello: dipendono meno da come è messa la camera.
- **Funziona ovunque:** PC, tablet e telefono. A casa i pazienti hanno quasi sempre un telefono, non un PC con webcam.
- **Licenza Apache 2.0:** libera anche per un uso commerciale futuro.
- **Offline e privata:** il calcolo avviene sul dispositivo, nessuna immagine viene inviata.

## Come avviarlo sul PC (senza installare nulla)

1. Estrai `FisioPoseWeb-Windows.zip` (nella cartella locale del progetto).
2. Doppio clic su `AvviaFisioWeb.exe`: si apre il browser su `http://localhost:8765`.
3. Consenti l'uso della webcam.

La pagina iniziale è l'**app di Antonio** completa (esercizi guidati con conteggio, errori, voce, qualità, storico). In fondo c'è il link **Misura libera 3D**, il visualizzatore di angoli 3D fatto da Claude.

Le sedute si possono salvare anche sul PC: l'avviatore accetta `POST /api/session` e scrive il file in `dati-pazienti\sedute\` accanto al programma (cartella esclusa da GitHub).

Modelli: `heavy` (massima precisione, per PC), `full` (bilanciato), `lite` (telefono).

## Esercizi e avatar (v0.5)

Esercizi riconosciuti dalla camera: squat, abduzione di spalla, estensione del ginocchio da seduto e, nuovi, **alzarsi dalla sedia**, **flessione di spalla**, **abduzione d'anca in piedi** e **marcia sul posto** (conta entrambe le gambe). Le soglie dei nuovi esercizi sono un punto di partenza da validare nello studio pilota.

**Avatar che guida:** in preparazione la sagoma 3D mostra l'esercizio in continuazione nel punto della stanza dove il paziente deve stare; quando il paziente ci entra si ferma nella posizione di partenza. Durante l'esercizio la sagoma esegue il movimento al ritmo giusto e il paziente la segue sovrapponendosi (diventa verde quando è sovrapposto; se per 3 secondi non la segue, compare "Segui la sagoma"). Togliendo l'opzione "Avatar guida il ritmo" si torna al vecchio comportamento (l'avatar segue il paziente).

I movimenti dei nuovi esercizi sono generati dal programma (`FisioPoseWeb/tools/genera-riferimenti.mjs`, scheletro in piedi con segmenti ruotati); squat, abduzione ed estensione vengono da una registrazione. Si possono sostituire con registrazioni di Matteo o Antonio.

## Archivio dei pazienti, cifratura e report settimanale (v0.6)

- **Archivio unico:** A e B salvano pazienti e sedute nella stessa cartella `dati-pazienti` nella cartella principale del progetto (si può cambiare con la variabile d'ambiente `FISIO_DATI`). I dati delle versioni precedenti vengono spostati lì da soli al primo avvio. Nella scheda del paziente si vedono anche le sedute fatte con l'app B dal PC.
- **Cifratura:** schede dei pazienti e sedute sono cifrate con AES-256-GCM; la chiave (`dati-pazienti/chiave.dat`) è protetta dall'account di Windows (DPAPI). Chi copia la cartella su un altro PC o da un altro utente non legge nulla. Attenzione: se si reinstalla Windows o si cambia utente, i dati non si aprono più; per lo studio pilota va previsto un export anonimo periodico (in programma).
- **Report settimanale:** nella scheda del paziente, scheda "Sedute con webcam", pulsante **Report settimanale**. Crea una pagina da stampare o salvare in PDF con sedute fatte e previste, ripetizioni eseguite bene, qualità e andamento rispetto alla settimana prima, cosa è andato bene e una o due cose da migliorare spiegate in modo semplice. Nell'app B lo stesso report è in "Storico delle sedute" › **Report della settimana**, con le sedute salvate sul telefono. Le schede e i report stampabili restano in chiaro in `dati-pazienti/schede` e `dati-pazienti/report`.

## Sagoma vicino al paziente, esercizi delle braccia e vestiti (v0.7)

- **La sagoma si mette dove sei tu, alla tua scala.** Il programma stima la distanza dalle tue misure in pixel: la lunghezza del busto, oppure, se le anche non si vedono, la larghezza delle spalle di fronte o la distanza naso-spalle di profilo. Poi fa coincidere il bacino (o le spalle) della sagoma con i tuoi. Niente più sagoma piccola "dentro il muro" quando sei vicino alla camera del portatile. La posizione si blocca al conto alla rovescia, così durante l'esercizio la sagoma non salta.
- **Esercizi delle braccia (abduzione e flessione di spalla).** Bastano testa, spalle e gomiti: si possono fare seduti e vicino alla camera. La sagoma mostra solo busto e braccia. La guida controlla che resti spazio sopra la testa per alzare le braccia.
- **Scritte in basso**, più grandi, così non coprono il viso.
- **Sagoma densa a puntini**, come il corpo 3D: superficie "a vetro" con i vertici luminosi (A: circa 35.000 triangoli; B: three.js con nuvola di punti).
- **Vestiti larghi.** Se le articolazioni che servono si vedono ma il modello è incerto, la voce consiglia una volta sola maglietta a maniche corte o pantaloncini/leggings aderenti. È un consiglio: non blocca la partenza. Gli angoli con confidenza bassa non vengono usati.

## Struttura

- `FisioPoseWeb/wwwroot/`: app di Antonio (copiata dal suo ramo main), con motore e modelli in locale.
- `FisioPoseWeb/wwwroot/misura/`: misura libera 3D; `angles.js` è testabile con `node tests/angles.test.mjs`.
- `FisioPoseWeb/Program.cs`: piccolo avviatore C# che serve la cartella sul PC e apre il browser.

Per l'uso su telefono la cartella `wwwroot` va pubblicata su un sito HTTPS (per esempio GitHub Pages): lo faremo quando servirà.

## Verifiche fatte

- Test automatici del calcolo degli angoli superati.
- App di Antonio servita dall'avviatore: modalità squat avviata, scheletro e calibrazione visibili.
- Salvataggio seduta via API verificato, anche con nomi di file malevoli.
- Prova completa nel browser con una camera simulata: persona riconosciuta, 10 angoli calcolati (ginocchia 167° e 169° in una persona in piedi).
