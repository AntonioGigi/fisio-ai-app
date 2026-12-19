# Progetto tesi: motion capture per gli esercizi a casa

Tesi magistrale congiunta di **Matteo Cuccovillo** e **Antonio**, Laurea magistrale in Scienze delle professioni sanitarie della riabilitazione, Università di Catania. Relatore: prof. Salfi.

Il sistema guida e controlla il paziente mentre fa gli esercizi a casa: una camera riconosce lo scheletro, misura gli angoli, conta le ripetizioni, corregge gli errori e produce una scheda per il terapista. Le due tesi:

- **Teleriabilitazione:** come si segue il paziente a casa (voce automatica in tempo reale oppure terapista a distanza, avatar, schede esercizi personalizzate).
- **Monitoraggio dei risultati:** come si misura in modo oggettivo cosa fa il paziente e come migliora.

La parte gestionale e manageriale (inserimento in una struttura sanitaria, organizzazione, costi, normativa) è in comune.

Piano di lavoro completo: https://claude.ai/artifact/9aSzLhnZaTgwGF4waSRsB8

## Struttura delle cartelle

| Cartella | Contenuto |
| --- | --- |
| `01-amministrazione/` | Verbali delle riunioni, scadenze, contatti |
| `02-letteratura/` | Ricerca bibliografica, tabelle degli articoli, analisi della concorrenza |
| `03-esercizi/` | Database degli esercizi e regole di correzione |
| `04-software/A-indicazioni-prof/` | Versione richiesta dal prof: C#, YOLO26 pose, programma Windows offline |
| `04-software/B-alternativa-consigliata/` | Versione alternativa: MediaPipe 3D, web app per PC, tablet e telefono |
| `05-protocollo-studio/` | Protocollo dello studio pilota, consenso informato, questionari |
| `06-manageriale/` | Analisi del processo, costi, normativa |
| `07-tesi-teleriabilitazione/` | Capitoli della tesi sulla teleriabilitazione |
| `08-tesi-monitoraggio/` | Capitoli della tesi sul monitoraggio dei risultati |
| `09-presentazioni/` | Slide, poster, abstract per congressi |

## Regole

- **Dati dei pazienti mai su GitHub**, nemmeno se il repository è privato: video, nomi e dati clinici restano in una cartella cifrata sul PC usato per lo studio. Qui vanno solo dati anonimi.
- Ognuno lavora nella propria cartella locale e sincronizza con **GitHub Desktop** (Fetch, poi Commit e Push).
- I modelli YOLO (`.onnx`) non sono nel repository perché superano i 100 MB: vedi il README della versione A.
