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
