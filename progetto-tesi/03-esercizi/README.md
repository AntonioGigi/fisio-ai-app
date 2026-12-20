# Esercizi

Database degli esercizi che il sistema sa riconoscere e correggere. È la base comune delle due tesi: serve al motion capture (cosa misurare, quando segnalare un errore, cosa dire al paziente) e alla futura scheda esercizi suggerita dall'IA in base alla cartella clinica.

| File | A cosa serve |
| --- | --- |
| `esercizi.json` | Il database vero e proprio, letto dai programmi. Si modifica qui. |
| `scheda-esercizi.md` | Versione leggibile, generata da `genera_scheda.py`. |
| `genera_scheda.py` | Rigenera la scheda dopo ogni modifica: `python genera_scheda.py` |
| `catalogo-esercizi-casa.json` | **Catalogo degli esercizi a casa** (104 esercizi, 35 di spalla): letto dal programma per assegnare gli esercizi ai pazienti. Si modifica qui. |
| `catalogo-esercizi-casa.md` | Versione leggibile del catalogo con figure e bibliografia, generata da `genera_catalogo_casa.py`. |
| `figure/` | Figure partenza/arrivo di ogni esercizio, disegnate dal programma (comando in `genera_catalogo_casa.py`). |

Per ogni esercizio: obiettivi, posizione, vista della camera, misura principale, obiettivo di movimento, dosaggio standard, regressione e progressione, precauzioni, errori riconosciuti con il messaggio vocale.

**Stato:** bozza da validare clinicamente. Le soglie partono da quelle della beta di Antonio e da valori di riferimento comuni; vanno verificate da Matteo e Antonio e poi tarate nello studio pilota.

## Catalogo degli esercizi a casa

Il secondo file, `catalogo-esercizi-casa.json`, è più ampio del database del motion capture: contiene gli esercizi che il fisioterapista può assegnare al paziente da fare a casa, anche quelli che la webcam non sa ancora correggere. Copre mobilità, rinforzo, equilibrio, allungamento e controllo motorio per spalla (la parte più ricca), collo, dorso, lombare, anca, ginocchio, caviglia e piede, gomito, polso e mano, con attrezzi di casa: corpo libero, sedia, letto, muro, elastico, asciugamano, bottiglia d'acqua, bastone, gradino, tavolo, cuscino, pallina.

Per ogni esercizio: distretto, tipo, posizione, attrezzi, livello (1-3), problematiche per cui è indicato, obiettivo, esecuzione passo per passo, dosaggio indicativo, errori comuni, progressione e regressione, precauzioni, riferimenti bibliografici, figura (angoli dell'omino in partenza e arrivo) e, se c'è, il collegamento all'esercizio riconosciuto dalla webcam (`tracciamento`).

I riferimenti (39 tra trial, revisioni Cochrane, linee guida JOSPT e studi elettromiografici) sono in cima al file. Le citazioni con PMID sono state controllate su PubMed; per le altre il programma apre una ricerca PubMed con la citazione: **vanno verificate una per una prima di citarle nella tesi**.
