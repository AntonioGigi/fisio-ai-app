# Esercizi

Database degli esercizi che il sistema sa riconoscere e correggere. È la base comune delle due tesi: serve al motion capture (cosa misurare, quando segnalare un errore, cosa dire al paziente) e alla futura scheda esercizi suggerita dall'IA in base alla cartella clinica.

| File | A cosa serve |
| --- | --- |
| `esercizi.json` | Il database vero e proprio, letto dai programmi. Si modifica qui. |
| `scheda-esercizi.md` | Versione leggibile, generata da `genera_scheda.py`. |
| `genera_scheda.py` | Rigenera la scheda dopo ogni modifica: `python genera_scheda.py` |

Per ogni esercizio: obiettivi, posizione, vista della camera, misura principale, obiettivo di movimento, dosaggio standard, regressione e progressione, precauzioni, errori riconosciuti con il messaggio vocale.

**Stato:** bozza da validare clinicamente. Le soglie partono da quelle della beta di Antonio e da valori di riferimento comuni; vanno verificate da Matteo e Antonio e poi tarate nello studio pilota.
