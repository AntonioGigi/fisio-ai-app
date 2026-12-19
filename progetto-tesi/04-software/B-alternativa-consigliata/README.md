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
3. Consenti l'uso della webcam, scegli il modello e premi **Avvia**.

Modelli: `heavy` (massima precisione, per PC), `full` (bilanciato), `lite` (telefono).

## Struttura

- `FisioPoseWeb/wwwroot/`: la web app (HTML, JavaScript, modelli e motore MediaPipe in locale).
- `FisioPoseWeb/wwwroot/angles.js`: calcolo degli angoli 3D, testabile con `node tests/angles.test.mjs`.
- `FisioPoseWeb/Program.cs`: piccolo avviatore C# che serve la cartella sul PC e apre il browser.

Per l'uso su telefono la cartella `wwwroot` va pubblicata su un sito HTTPS (per esempio GitHub Pages): lo faremo quando servirà.

## Verifiche fatte

- Test automatici del calcolo degli angoli superati.
- Prova completa nel browser con una camera simulata: persona riconosciuta, 10 angoli calcolati (ginocchia 167° e 169° in una persona in piedi).
