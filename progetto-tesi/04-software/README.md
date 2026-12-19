# Software

Due versioni dello stesso primo passo (webcam, scheletro, angoli), da mostrare al prof e confrontare.

| | A. Indicazioni del prof | B. Alternativa consigliata |
| --- | --- | --- |
| Tecnologia | C# (.NET 10, Windows Forms) + YOLO26 pose (Ultralytics) | Web app (JavaScript) + MediaPipe Pose Landmarker, avviatore C# |
| Dispositivi | PC Windows con webcam | PC, tablet, telefono |
| Punti del corpo | 17 (senza piedi) | 33 (con talloni e punte dei piedi) |
| Angoli | 2D, sul piano dell'immagine | 3D, in metri, meno dipendenti dalla posizione della camera |
| Accelerazione | Scheda grafica tramite DirectML (qualsiasi GPU) | Scheda grafica tramite WebGL, con ripiego su CPU |
| Licenza del modello | AGPL-3.0 (uso commerciale a pagamento) | Apache 2.0 (libera anche per uso commerciale) |
| Offline | Sì | Sì |

Il confronto tra le due (precisione degli angoli rispetto al goniometro, velocità, facilità d'uso) è già un possibile capitolo di validazione.
