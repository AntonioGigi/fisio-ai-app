# Analisi della concorrenza: schede esercizi personalizzate e motion capture

Aggiornata al 19 dicembre 2026. Fonti aperte e lette una per una (link in fondo). Molte sono pagine commerciali delle aziende stesse: le funzioni dichiarate non sono prove di efficacia.

## In sintesi

Il concorrente più vicino è **Physitrack**: ha già una libreria di oltre 18.000 esercizi, l'app per il paziente e un motion capture con webcam che conta le ripetizioni e corregge a voce. È però ancora in lista d'attesa e la pagina non cita studi. Nessuno, tra i prodotti trovati, genera la scheda esercizi partendo dalla cartella clinica del paziente: l'IA serve al massimo a cercare esercizi o a tradurre in software una prescrizione scritta dal terapista.

## Prodotti e progetti

| Nome | Tipo | Come rileva il movimento | Personalizzazione con IA | Prove scientifiche | Note |
| --- | --- | --- | --- | --- | --- |
| [Physitrack](https://www.physitrack.com/insights/best-exercise-prescription-software) | Piattaforma per clinici (schede, app PhysiApp, televisita) | [Webcam, senza sensori](https://www.physitrack.com/it/insights/motion-capture-home-exercise-programs): angoli, ripetizioni, tenute, correzioni vocali; i video restano sul dispositivo | Ricerca degli esercizi in linguaggio naturale; sceglie il terapista | Nessuno studio citato per il motion capture | Funzione in arrivo (lista d'attesa). Il più simile al nostro progetto |
| MedBridge, Wibbi, Rehab Guru, HEP2go, Physiotec, Rehab My Patient ([confronto](https://www.physitrack.com/insights/best-exercise-prescription-software)) | Software per schede esercizi | Non dichiarato | Non dichiarata | Non indicate | Concorrenza sulle schede, non sul motion capture |
| [Sword Health](https://physitrack.com/insights/telehealth-physiotherapy-platforms) | Programma MSK pagato da datori di lavoro e assicurazioni (USA) | Kit di sensori di movimento | Fisioterapisti propri | Revisione sponsorizzata dall'azienda (vedi letteratura) | Ha acquisito Kaia a gennaio 2026 |
| [Kaia Health](https://physitrack.com/insights/telehealth-physiotherapy-platforms) | App MSK (ora parte di Sword) | Camera del telefono, nessun hardware | Programma digitale | Non verificate qui | Acquisita per circa 285 milioni di dollari (dato riportato) |
| [Hinge Health](https://physitrack.com/insights/telehealth-physiotherapy-platforms) | Programma MSK per datori di lavoro (USA) | Sensori indossabili opzionali | Fisioterapisti e coach propri | Non verificate qui | Il più grande negli USA |
| [App Chiesi per la lombalgia](https://www.agendadigitale.eu/sanita/curare-la-lombalgia-con-lai-ecco-lapp-per-telemonitoraggio-degli-esercizi/) | App italiana per paziente | Motion tracking con IA | Non dichiarata | Nessun dato clinico nella fonte | Dispositivo medico CE di classe I (2024) |
| [VIRTUAL-PHYSIO](https://scitepress.org/publishedPapers/2025/131274/pdf/index.html) | Progetto di ricerca italiano (Difesa, Univ. Molise, aziende) | Azure Kinect, 19 articolazioni | Punteggio della seduta con machine learning | 51 sani; accuratezza 84% spalla, 57% ginocchio | Due avatar 3D: paziente e movimento ideale del fisioterapista |
| [Prescrizione con LLM (Kim et al., UC Berkeley/Stanford/UCSF)](https://arxiv.org/html/2511.18274v2) | Ricerca: il terapista scrive la prescrizione, l'LLM la trasforma in software per visore | Pose estimation con camera del visore Meta Quest 3 | L'LLM traduce, non sceglie gli esercizi | 20 terapisti, paziente simulato: 100% prescrizioni realizzabili, monitoraggio 88% | Nessun paziente reale |

## Spazio libero per noi

1. **Scheda esercizi suggerita dalla cartella clinica.** Nessun prodotto trovato lo fa: il passo più vicino è l'LLM che traduce una prescrizione già scritta. È un contributo originale, ma va tenuto sotto il controllo del terapista (il sistema propone, il fisioterapista decide).
2. **Validazione clinica a casa.** I concorrenti commerciali non pubblicano prove sul motion capture con camera; la letteratura ha pochissimi studi a domicilio (vedi `prima-ricerca-letteratura.md`).
3. **Modello organizzativo nel Servizio sanitario italiano.** I grandi attori sono americani e pagati da datori di lavoro; manca un modello per strutture pubbliche e private italiane, nel quadro della teleriabilitazione nazionale.
4. **Confronto tra le due modalità di feedback** (voce automatica e terapista a distanza): non trovato nei prodotti.
5. **Avatar dal movimento registrato dal proprio terapista** (già nella beta di Antonio come "sagoma"): presente solo in VIRTUAL-PHYSIO, che però usa un sensore Kinect e non una normale camera.

## Da approfondire

- Aprire e provare Physitrack (prova gratuita di 14 giorni) per vedere dal vivo schede e motion capture.
- Cercare altri prodotti italiani ed europei (per esempio progetti PNRR e bandi regionali) e i dispositivi medici CE di teleriabilitazione.
