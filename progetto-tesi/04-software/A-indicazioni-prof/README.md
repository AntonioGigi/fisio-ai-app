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

## Guida, voce, avatar e corpo 3D (v0.4)

- **Guida al posizionamento:** prima di iniziare il programma controlla luce, distanza, inquadratura (testa e piedi dentro), orientamento (di fronte o di lato secondo l'esercizio) e dice una cosa alla volta, ogni 5 secondi al massimo ("Fai un passo indietro", "Girati di lato"). Quando il paziente è dentro l'avatar per 1,5 secondi parte il conto alla rovescia. **Inizia subito** salta la guida.
- **Voce che non si ripete:** una sola correzione alla volta in ordine di importanza (ginocchia verso l'interno prima del busto, poi profondità, poi velocità), detta a fine ripetizione con frasi diverse; alla terza volta di fila spiega il perché; dice "meglio" quando l'errore sparisce e loda ogni tanto, non sempre (regole dell'apprendimento motorio).
- **Avatar 3D trasparente:** un manichino di vetro fa il movimento corretto; prima indica dove mettersi, poi si muove con il paziente (opzione **Avatar 3D**).
- **Corpo 3D (opzione Corpo 3D):** al posto dei 17 punti il programma ricostruisce tutta la superficie del corpo (18.439 punti, 36.874 triangoli) con InstantHMR e la disegna sopra il video. Gli angoli di ginocchio, anca, spalla, gomito e busto vengono presi dal 3D: restano giusti anche se il paziente non è perfettamente di fronte o di lato. Nella lista degli angoli compaiono con la scritta "3D".
- **Sagoma (opzione Sagoma):** in alternativa più leggera, colora la sagoma piatta del paziente con YOLO26 segmentazione.

Modelli facoltativi nella cartella `Models` (senza, le opzioni restano disattivate):

- `yolo26s-seg.onnx`: sagoma piatta.
- `instanthmr-medium-fit1.onnx` (o `instanthmr-nano-fit1.onnx`, più veloce) + `mhr-body.onnx`: corpo 3D. Scaricati da [Hugging Face momolesang/InstantHMR](https://huggingface.co/momolesang/InstantHMR); codice originale [InstantHMR](https://github.com/Naturalpad-studio/InstantHMR) (Apache-2.0).

**Licenza corpo 3D:** i pesi nano e medium sono rilasciati solo per ricerca non commerciale (licenza SAM): vanno bene per la tesi e lo studio pilota; per un prodotto serve il modello "medium-commercial" o un accordo con gli autori.

## Esercizi e avatar (v0.5)

Esercizi riconosciuti dalla camera: squat, abduzione di spalla, estensione del ginocchio da seduto e, nuovi, **alzarsi dalla sedia**, **flessione di spalla**, **abduzione d'anca in piedi** e **marcia sul posto** (conta entrambe le gambe). Le soglie dei nuovi esercizi sono un punto di partenza da validare nello studio pilota.

**Avatar che guida:** in preparazione la sagoma 3D mostra l'esercizio in continuazione nel punto della stanza dove il paziente deve stare; quando il paziente ci entra si ferma nella posizione di partenza. Durante l'esercizio la sagoma esegue il movimento al ritmo giusto e il paziente la segue sovrapponendosi (diventa verde quando è sovrapposto; se per 3 secondi non la segue, compare "Segui la sagoma"). Togliendo l'opzione "Avatar guida il ritmo" si torna al vecchio comportamento (l'avatar segue il paziente).

I movimenti dei nuovi esercizi sono generati dal programma (`FisioPoseWeb/tools/genera-riferimenti.mjs`, scheletro in piedi con segmenti ruotati); squat, abduzione ed estensione vengono da una registrazione. Si possono sostituire con registrazioni di Matteo o Antonio.

## Archivio dei pazienti, cifratura e report settimanale (v0.6)

- **Archivio unico:** A e B salvano pazienti e sedute nella stessa cartella `dati-pazienti` nella cartella principale del progetto (si può cambiare con la variabile d'ambiente `FISIO_DATI`). I dati delle versioni precedenti vengono spostati lì da soli al primo avvio. Nella scheda del paziente si vedono anche le sedute fatte con l'app B dal PC.
- **Cifratura:** schede dei pazienti e sedute sono cifrate con AES-256-GCM; la chiave (`dati-pazienti/chiave.dat`) è protetta dall'account di Windows (DPAPI). Chi copia la cartella su un altro PC o da un altro utente non legge nulla. Attenzione: se si reinstalla Windows o si cambia utente, i dati non si aprono più; per lo studio pilota va previsto un export anonimo periodico (in programma).
- **Report settimanale:** nella scheda del paziente, scheda "Sedute con webcam", pulsante **Report settimanale**. Crea una pagina da stampare o salvare in PDF con sedute fatte e previste, ripetizioni eseguite bene, qualità e andamento rispetto alla settimana prima, cosa è andato bene e una o due cose da migliorare spiegate in modo semplice. Nell'app B lo stesso report è in "Storico delle sedute" › **Report della settimana**, con le sedute salvate sul telefono. Le schede e i report stampabili restano in chiaro in `dati-pazienti/schede` e `dati-pazienti/report`.

## Come modificarlo

Apri la cartella `FisioPoseYolo` con Visual Studio Code (o Visual Studio Community). Serve il .NET 10 SDK. Da terminale:

```
dotnet run --project FisioPoseYolo
```

## Sagoma vicino al paziente, esercizi delle braccia e vestiti (v0.7)

- **La sagoma si mette dove sei tu, alla tua scala.** Il programma stima la distanza dalle tue misure in pixel: la lunghezza del busto, oppure, se le anche non si vedono, la larghezza delle spalle di fronte o la distanza naso-spalle di profilo. Poi fa coincidere il bacino (o le spalle) della sagoma con i tuoi. Niente più sagoma piccola "dentro il muro" quando sei vicino alla camera del portatile. La posizione si blocca al conto alla rovescia, così durante l'esercizio la sagoma non salta.
- **Esercizi delle braccia (abduzione e flessione di spalla).** Bastano testa, spalle e gomiti: si possono fare seduti e vicino alla camera. La sagoma mostra solo busto e braccia. La guida controlla che resti spazio sopra la testa per alzare le braccia.
- **Scritte in basso**, più grandi, così non coprono il viso.
- **Sagoma densa a puntini**, come il corpo 3D: superficie "a vetro" con i vertici luminosi (A: circa 35.000 triangoli; B: three.js con nuvola di punti).
- **Vestiti larghi.** Se le articolazioni che servono si vedono ma il modello è incerto, la voce consiglia una volta sola maglietta a maniche corte o pantaloncini/leggings aderenti. È un consiglio: non blocca la partenza. Gli angoli con confidenza bassa non vengono usati.

## Struttura del codice

- `Ui/HomeForm.cs`: pagina iniziale con pazienti, dati clinici, test, programma e sedute.
- `Ui/CatalogForm.cs`: catalogo degli esercizi con filtri e figura animata; `Ui/AssignDialog.cs`: dosaggio personalizzato.
- `Core/Patients.cs`: scheda paziente, test clinici, archivio locale; `Core/Catalog.cs`: lettura del catalogo; `Core/ProgramSheet.cs`: scheda HTML stampabile.
- `Core/Figure.cs`, `Core/Pictogram.cs`: omino animato degli esercizi (SkiaSharp).
- `MainForm.cs`: finestra della webcam, disegno di scheletro, sagoma, corpo 3D e riquadro esercizio.
- `Core/Setup.cs`, `Ui/ExerciseGuide.cs`: guida al posizionamento e conto alla rovescia.
- `Core/Coach.cs`: regole della voce (priorità, varietà, spiegazioni, lodi).
- `Core/AvatarMath.cs`, `Ui/AvatarRenderer.cs`: movimento di riferimento e manichino di vetro.
- `Core/BodyMesh.cs`, `Core/MeshRaster.cs`: corpo 3D (InstantHMR) e suo disegno.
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

- Senza corpo 3D: 17 punti del corpo (formato COCO), mancano talloni e piedi, quindi niente angoli di caviglia.
- Corpo 3D: verificato su foto (uguale al codice originale), circa 120 ms a persona sul processore; sulla scheda grafica deve ancora essere misurato sul PC.
- Angoli 2D: sono corretti solo se il segmento è parallelo al piano della camera (paziente di lato o di fronte, come indicato dall'esercizio).
- Non ancora provato con una webcam reale: compilato e verificato su un'immagine di prova (3 persone riconosciute, ginocchio con confidenza 0,99). La logica degli esercizi è verificata con test su scheletri simulati (ripetizioni contate, errori di profondità, velocità e busto riconosciuti).
- Le soglie degli errori vengono dalla beta di Antonio e vanno validate clinicamente.
