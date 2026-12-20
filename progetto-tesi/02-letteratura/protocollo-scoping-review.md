# Protocollo della scoping review

Versione 0.1 del 19 dicembre 2026, bozza da approvare con il prof. Salfi. Metodo: JBI Manual for Evidence Synthesis per le scoping review, resoconto secondo PRISMA-ScR (Tricco et al., Ann Intern Med 2018). Il protocollo va registrato su OSF (Open Science Framework) prima di iniziare la selezione degli articoli, così la revisione è pubblicabile.

## Titolo provvisorio

Motion capture senza marker con una sola camera per la riabilitazione a domicilio: una scoping review su accuratezza, feedback, teleriabilitazione e organizzazione dei servizi.

## Domanda di ricerca (schema PCC)

| Elemento | Definizione |
| --- | --- |
| Popolazione | Adulti in riabilitazione (muscoloscheletrica, ortopedica, neurologica, geriatrica) o adulti sani nei soli studi di validazione |
| Concetto | Sistemi di stima della posa con camera RGB singola (webcam, telefono, tablet), senza marker né sensori indossabili, usati per misurare il movimento o guidare l'esercizio |
| Contesto | Esercizio terapeutico a domicilio, teleriabilitazione sincrona o asincrona, o studi di laboratorio che dichiarano l'uso domiciliare come obiettivo |

**Domande secondarie** (una per ciascuna tesi più una comune):

1. *Monitoraggio dei risultati:* quanto sono accurati e affidabili angoli, ripetizioni e qualità del movimento rispetto a un riferimento (sistema con marker, goniometro, valutazione del terapista)?
2. *Teleriabilitazione:* che tipo di feedback danno questi sistemi (vocale, visivo, avatar, terapista a distanza) e con quali effetti su aderenza, usabilità ed esiti clinici?
3. *Parte manageriale:* quali modelli organizzativi, costi, requisiti normativi e barriere all'adozione sono descritti?

## Criteri di inclusione ed esclusione

| Inclusi | Esclusi |
| --- | --- |
| Studi primari di qualsiasi disegno (RCT, coorte, trasversali, di validazione, di fattibilità) | Editoriali, lettere, abstract di congresso senza dati |
| Revisioni sistematiche, usate per la ricerca a ritroso delle citazioni | Sistemi con marker, sensori inerziali, Kinect o camere di profondità (salvo confronto con camera RGB) |
| Camera RGB singola: webcam, smartphone, tablet | Sistemi multicamera da laboratorio |
| Lingue: inglese e italiano | Solo riconoscimento di attività o gesti, senza esercizio terapeutico o misura clinica |
| Dal 1 gennaio 2017 (arrivo di OpenPose) a oggi | Studi su animali |

## Fonti

- PubMed/MEDLINE, Scopus, Web of Science, CINAHL (se disponibile tramite l'ateneo), IEEE Xplore, PEDro
- arXiv (cs.CV) e medRxiv per i preprint, segnalati come tali
- Ricerca a ritroso e in avanti delle citazioni degli studi inclusi
- Letteratura grigia per la parte manageriale: Ministero della Salute, AGENAS, Conferenza Stato-Regioni, sito della Commissione europea per MDR e AI Act

## Stringa di ricerca per PubMed (bozza)

Provata su PubMed il 19 dicembre 2026 (vedi il registro qui sotto). Da rivedere con il bibliotecario dell'ateneo prima della ricerca definitiva.

```
(
  "pose estimation"[tiab] OR "markerless"[tiab] OR "marker-less"[tiab]
  OR "computer vision"[tiab] OR "MediaPipe"[tiab] OR "OpenPose"[tiab]
  OR "YOLO"[tiab] OR "BlazePose"[tiab] OR "video-based motion"[tiab]
  OR "skeleton tracking"[tiab]
)
AND
(
  "Rehabilitation"[Mesh] OR "Telerehabilitation"[Mesh] OR "Exercise Therapy"[Mesh]
  OR "Physical Therapy Modalities"[Mesh] OR rehabilitat*[tiab] OR physiotherap*[tiab]
  OR "physical therap*"[tiab] OR "home exercise*"[tiab] OR telerehabilitat*[tiab]
  OR "home-based"[tiab]
)
AND
(
  "Smartphone"[Mesh] OR webcam*[tiab] OR smartphone*[tiab] OR tablet*[tiab]
  OR "single camera"[tiab] OR monocular[tiab] OR "RGB camera"[tiab] OR "2D video"[tiab]
  OR video*[tiab] OR "mobile app*"[tiab]
)
AND ("2017/01/01"[dp] : "3000"[dp])
```

Le stringhe per gli altri database si ricavano da questa adattando la sintassi; vanno salvate con la data e il numero di risultati.

## Registro delle ricerche

| Data | Database | Versione della stringa | Risultati | Note |
| --- | --- | --- | --- | --- |
| 19/12/2026 | PubMed | Prima versione (camera senza "video" e "mobile app") | 138 | Troppo stretta: perde gli studi che parlano solo di "video" |
| 19/12/2026 | PubMed | Senza il blocco sulla camera | 770 | Troppo larga: include sistemi multicamera e sensori |
| 19/12/2026 | PubMed | **Versione adottata** (stringa sopra) | **301** | Elenco in `risultati-pubmed-2026-12-19.csv`, pronto per lo screening |

Gli articoli crescono in fretta: 41 nel 2024, 62 nel 2025, 97 nel 2026. Il tema è attuale e la ricerca andrà ripetuta prima della consegna.

## Selezione degli studi

1. Importazione in Zotero, rimozione dei duplicati, esportazione in Rayyan (gratuito) per lo screening.
2. **Due revisori indipendenti, Matteo e Antonio**, valutano titolo e abstract e poi il testo completo. Prima un test di calibrazione su 50 record. Le divergenze si risolvono discutendo, e se serve decide il relatore.
3. Diagramma di flusso PRISMA-ScR con i numeri di ogni passaggio e i motivi di esclusione.

## Estrazione dei dati

Un modulo condiviso (foglio di calcolo), provato su 5 studi prima dell'uso. Campi principali:

- Autori, anno, paese, disegno dello studio, numerosità, popolazione (sani o pazienti, età, patologia)
- Sistema: modello di stima della posa, dispositivo, numero di camere, 2D o 3D, elaborazione sul dispositivo o in cloud
- Esercizi e articolazioni; riferimento usato per la validazione; errore (gradi, RMSE, ICC, accordo di Bland-Altman)
- Feedback: tipo (vocale, visivo, avatar, terapista), tempo reale o differito
- Esiti: aderenza, usabilità (es. SUS), soddisfazione, esiti clinici, eventi avversi
- Aspetti organizzativi, costi, privacy, normativa, barriere e facilitatori

## Sintesi

Tabelle e mappe dei risultati per ciascuna domanda, con una sintesi narrativa. Come previsto per le scoping review non si valuta formalmente la qualità degli studi; si può aggiungere come analisi facoltativa.

## Tempi

| Fase | Periodo | Chi |
| --- | --- | --- |
| Approvazione del protocollo con il prof e registrazione su OSF | entro il 10 gennaio 2027 | Matteo, Antonio |
| Ricerca nei database | entro il 17 gennaio | Claude prepara le stringhe, Matteo e Antonio eseguono dove serve l'accesso di ateneo |
| Screening di titoli e abstract | entro il 7 febbraio | Matteo e Antonio |
| Testi completi ed estrazione dei dati | entro il 7 marzo | Matteo e Antonio, con Claude per riassunti e tabelle |
| Stesura | marzo-aprile | tutti |

## Ruolo dell'intelligenza artificiale

Claude prepara stringhe, tabelle e bozze di testo; non decide l'inclusione degli studi. L'uso dell'IA va dichiarato nella tesi e nell'eventuale articolo.
