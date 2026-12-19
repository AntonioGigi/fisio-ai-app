# Versione A: indicazioni del prof (C# + YOLO26 pose)

Programma Windows che apre la webcam, riconosce la persona con **YOLO26 pose** (ultima versione Ultralytics) e disegna lo scheletro con gli angoli di ginocchio, anca, gomito e spalla. Funziona offline: nessuna immagine esce dal PC.

## Come avviarlo (senza installare nulla)

1. Estrai `FisioPoseYolo-Windows.zip` (nella cartella locale del progetto, non su GitHub).
2. Doppio clic su `FisioPoseYolo.exe`.
3. Scegli la webcam e il modello, poi **Avvia**.

Modelli inclusi nella cartella `Models`:

- `yolo26x-pose.onnx`: il più preciso, consigliato con una scheda grafica (es. RTX 3060 Ti).
- `yolo26m-pose.onnx`: più veloce, per PC meno potenti.

## Come modificarlo

Apri la cartella `FisioPoseYolo` con Visual Studio Code (o Visual Studio Community). Serve il .NET 10 SDK. Da terminale:

```
dotnet run --project FisioPoseYolo
```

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

- 17 punti del corpo (formato COCO): mancano talloni e piedi, quindi niente angoli di caviglia.
- Angoli 2D: sono corretti solo se il segmento è parallelo al piano della camera (paziente di lato o di fronte, come indicato dall'esercizio).
- Non ancora provato con una webcam reale: compilato e verificato su un'immagine di prova (3 persone riconosciute, ginocchio con confidenza 0,99).
