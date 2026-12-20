# Versione A: indicazioni del prof (C# + YOLO26 pose)

Programma Windows che apre la webcam, riconosce la persona con **YOLO26 pose** (ultima versione Ultralytics) e disegna lo scheletro con gli angoli di ginocchio, anca, gomito e spalla. Funziona offline: nessuna immagine esce dal PC.

## Come avviarlo (senza installare nulla)

1. Estrai `FisioPoseYolo-Windows.zip` (nella cartella locale del progetto, non su GitHub).
2. Doppio clic su `FisioPoseYolo.exe`.
3. Scegli la webcam e il modello, poi **Avvia**.

## Pagina iniziale: pazienti e programma di esercizi (v0.3)

All'avvio non si apre più subito la webcam ma la **pagina dei pazienti**:

- **Nuovo paziente:** codice (obbligatorio), nome e cognome (facoltativi), data di nascita, sesso, altezza, peso, dominanza, professione e sport; quadro clinico (problematica, distretto, lato, esordio, intervento, anamnesi, farmaci, comorbidità, precauzioni, obiettivi, note) e consenso informato.
- **Test e scale:** NRS, SPADI, QuickDASH, Constant-Murley, Oxford, ROM goniometrici, forza, NDI, ODI, KOOS, WOMAC, LEFS, TUG, 30 s Chair Stand, Berg e altri (o un test libero), con data e lato; grafico dell'andamento nel tempo.
- **Programma esercizi:** si aggiungono dal **catalogo** (104 esercizi a casa, 35 di spalla, con figura animata, esecuzione, dosaggio, precauzioni, studi di riferimento e ricerca video), con dosaggio personalizzato (serie, ripetizioni, tenuta, volte a settimana, lato, carico, note). **Scheda da stampare** in HTML (dal browser: Stampa o Salva come PDF).
- Gli esercizi segnati "Webcam: sì" (squat, abduzione di spalla, estensione di ginocchio da seduto) si avviano con **Esegui con la webcam**, già impostati con paziente, esercizio e lato.
- **Sedute con webcam:** elenco delle sedute registrate per quel paziente.

I dati restano in `dati-pazienti\pazienti\` (un file JSON per paziente), `dati-pazienti\sedute\` e `dati-pazienti\schede\` accanto al programma. Il catalogo è in `Data\catalogo-esercizi-casa.json` (copiato da `03-esercizi`).

Le figure degli esercizi sono omini disegnati dal programma a partire da pochi angoli articolari (`Core/Figure.cs`, `Core/Pictogram.cs`): nessuna immagine presa da internet, quindi nessun problema di diritti.

## Due modalità della webcam (v0.2)

- **Misura libera:** scheletro e angoli, senza contare.
- **Esercizio** (squat, abduzione di spalla, estensione di ginocchio da seduto, con le stesse soglie della beta di Antonio):
  1. scegli esercizio, lato (automatico, sinistro o destro) e codice paziente (mai nome e cognome);
  2. resta fermo circa un secondo: il programma calibra la posizione di partenza;
  3. il programma conta le ripetizioni, mostra gli errori a schermo e li dice a voce (sintesi vocale di Windows, offline, italiana se installata);
  4. a **Ferma** mostra il riepilogo (ripetizioni, corrette, qualità media 0-100, escursione, errori) e lo salva in `dati-pazienti\sedute\` accanto al programma, in formato JSON.

La cartella `dati-pazienti` non va mai su GitHub (è esclusa da `.gitignore`).

Per la voce italiana: Impostazioni di Windows > Ora e lingua > Voce > Aggiungi voci > Italiano.

Modelli inclusi nella cartella `Models`:

- `yolo26x-pose.onnx`: il più preciso, consigliato con una scheda grafica (es. RTX 3060 Ti).
- `yolo26m-pose.onnx`: più veloce, per PC meno potenti.

## Come modificarlo

Apri la cartella `FisioPoseYolo` con Visual Studio Code (o Visual Studio Community). Serve il .NET 10 SDK. Da terminale:

```
dotnet run --project FisioPoseYolo
```

## Struttura del codice

- `Ui/HomeForm.cs`: pagina iniziale con pazienti, dati clinici, test, programma e sedute.
- `Ui/CatalogForm.cs`: catalogo degli esercizi con filtri e figura animata; `Ui/AssignDialog.cs`: dosaggio personalizzato.
- `Core/Patients.cs`: scheda paziente, test clinici, archivio locale; `Core/Catalog.cs`: lettura del catalogo; `Core/ProgramSheet.cs`: scheda HTML stampabile.
- `Core/Figure.cs`, `Core/Pictogram.cs`: omino animato degli esercizi (SkiaSharp).
- `MainForm.cs`: finestra della webcam, disegno di scheletro e riquadro esercizio.
- `Core/Pose2D.cs`: angoli 2D dai 17 punti COCO e filtro One Euro contro il tremolio.
- `Core/Exercises.cs`: definizione degli esercizi (misura principale, soglie, regole d'errore).
- `Core/Session.cs`: calibrazione, conteggio delle ripetizioni con isteresi, punteggio di qualità, riepilogo.
- `Voice.cs`: assistente vocale.
- `../FisioPoseYolo.Tests`: test automatici della logica, del catalogo e dell'archivio pazienti (`dotnet run --project FisioPoseYolo.Tests`); con `-- --render <catalogo.json> <cartella>` genera le figure degli esercizi.

## Componenti

- [YoloDotNet](https://github.com/NickSwardh/YoloDotNet) 4.2 (MIT): esecuzione dei modelli YOLO in C#.
- ONNX Runtime con DirectML: usa la scheda grafica senza installare CUDA.
- [OpenCvSharp](https://github.com/shimat/opencvsharp): lettura della webcam.

## Modelli YOLO

I file `.onnx` non sono su GitHub perché superano i 100 MB. Per rigenerarli (serve Python):

```
pip install ultralytics onnx onnxslim
yolo export model=yolo26x-pose.pt format=onnx opset=18 imgsz=640 end2end=True
yolo export model=yolo26m-pose.pt format=onnx opset=18 imgsz=640 end2end=True
```

`end2end=True` è necessario: YoloDotNet si aspetta l'uscita senza NMS di YOLO26 (1000 x 57).

**Licenza:** i modelli Ultralytics sono AGPL-3.0. Vanno bene per la ricerca; un uso commerciale richiede la licenza a pagamento di Ultralytics.

## Limiti noti

- Le finestre nuove (pazienti, catalogo) sono compilate e la loro logica è provata dai test, ma non sono ancora state aperte su un vero Windows: segnalate cosa non va (testi tagliati, dimensioni).
- Catalogo e dosaggi sono una bozza da validare clinicamente; le figure sono schematiche (alcuni movimenti, come le rotazioni, si capiscono meglio dal testo o dal video).

- 17 punti del corpo (formato COCO): mancano talloni e piedi, quindi niente angoli di caviglia.
- Angoli 2D: sono corretti solo se il segmento è parallelo al piano della camera (paziente di lato o di fronte, come indicato dall'esercizio).
- Non ancora provato con una webcam reale: compilato e verificato su un'immagine di prova (3 persone riconosciute, ginocchio con confidenza 0,99). La logica degli esercizi è verificata con test su scheletri simulati (ripetizioni contate, errori di profondità, velocità e busto riconosciuti).
- Le soglie degli errori vengono dalla beta di Antonio e vanno validate clinicamente.
