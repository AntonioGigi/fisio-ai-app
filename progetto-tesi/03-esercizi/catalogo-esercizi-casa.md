# Catalogo degli esercizi a casa

Versione 1.0 (2026-12-19). Catalogo di esercizi per il lavoro a casa. Bozza da validare clinicamente (Antonio e Matteo). Dosaggi indicativi da adattare al paziente. I riferimenti indicano gli studi da cui l'esercizio o il dosaggio sono tratti.

**104 esercizi** per distretto: spalla 35, collo 6, dorso 2, lombare 10, anca 10, ginocchio 13, caviglia 7, piede 2, equilibrio 10, gomito 4, polso 1, mano 3, generale 1.

Le figure sono disegnate dal programma (posizione di partenza a sinistra, arrivo a destra con la partenza in grigio); nel programma sono animate. Gli esercizi segnati con **webcam** sono già contati e corretti dal motion capture.

File generato da `genera_catalogo_casa.py`: non modificarlo a mano, modifica `catalogo-esercizi-casa.json`.

## Indice
- **Spalla**: [Pendolo di Codman](#pendolo_codman), [Scivolamento in avanti sul tavolo](#scivolamento_tavolo), [Flessione assistita con bastone da supino](#flessione_assistita_bastone), [Rotazione esterna assistita con bastone](#extrarotazione_assistita_bastone), [Scivolamento delle dita sul muro](#scivolamento_muro), [Allungamento posteriore (braccio incrociato)](#stretching_posteriore_crossbody), [Sleeper stretch](#sleeper_stretch), [Rotazione interna con asciugamano dietro la schiena](#intrarotazione_asciugamano), [Allungamento del pettorale sulla porta](#stretching_pettorale_porta), [Rotazione esterna isometrica contro il muro](#isometria_extrarotazione), [Abduzione isometrica contro il muro](#isometria_abduzione), [Flessione isometrica contro il muro](#isometria_flessione), [Rotazione esterna con elastico (gomito al fianco)](#extrarotazione_elastico), [Rotazione interna con elastico](#intrarotazione_elastico), [Rotazione esterna sul fianco con bottiglia](#extrarotazione_sul_fianco), [Rotazione esterna a 90° con elastico](#extrarotazione_90_elastico), [Elevazione sul piano della scapola (full can)](#full_can), [Abduzione di spalla in piedi](#abduzione_laterale), [Flessione anteriore di spalla](#flessione_anteriore), [Rematore con elastico](#rematore_elastico), [Low row (spinta indietro isometrica)](#low_row), [Lawnmower (tosaerba)](#lawnmower), [Robbery (mani in alto)](#robbery), [Avvicinamento delle scapole](#retrazione_scapolare), [Estensione di spalla con elastico](#estensione_elastico), [Abduzione orizzontale da prono (T)](#prono_T), [Elevazione da prono (Y)](#prono_Y), [Estensione di spalla da prono](#estensione_prono), [Flessione anteriore sul fianco](#flessione_sul_fianco), [Push-up plus al muro](#push_up_plus_muro), [Push-up plus sulle ginocchia](#push_up_plus_ginocchia), [Spinta verso il soffitto da supino](#punch_serrato_supino), [Scivolamento degli avambracci sul muro](#wall_slide), [Rotazione esterna bilaterale con elastico (W)](#W_elastico), [Apertura orizzontale con elastico](#pull_apart_elastico)
- **Collo**: [Retrazione del mento (chin tuck) da seduto](#chin_tuck_seduto), [Flessione cranio-cervicale da supino](#flessori_profondi_supino), [Rotazione attiva del collo](#rotazione_cervicale), [Inclinazione laterale del collo](#inclinazione_laterale_collo), [Allungamento del trapezio superiore](#stretching_trapezio), [Isometria del collo con la mano](#isometria_cervicale)
- **Dorso**: [Estensione del dorso sullo schienale](#estensione_toracica_sedia), [Rotazione del dorso sul fianco (libro aperto)](#open_book)
- **Lombare**: [Gatto-cammello](#gatto_cammello), [Basculamento del bacino da supino](#tilt_pelvico), [Ginocchia al petto](#ginocchia_al_petto), [Rotazione delle ginocchia da supino](#rotazione_lombare_supino), [Estensione da prono (press-up)](#estensione_da_prono), [Bird dog (braccio e gamba opposti)](#bird_dog), [Dead bug](#dead_bug), [Ponte per i glutei](#ponte_glutei), [Plank laterale sulle ginocchia](#plank_laterale_ginocchia), [Curl-up (McGill)](#curl_up)
- **Anca**: [Allungamento dei muscoli posteriori della coscia](#stretching_ischiocrurali), [Allungamento dei flessori dell'anca in ginocchio](#stretching_flessori_anca), [Conchiglia (clamshell)](#clamshell), [Abduzione dell'anca sul fianco](#abduzione_anca_fianco), [Abduzione dell'anca in piedi](#abduzione_anca_in_piedi), [Estensione dell'anca in piedi](#estensione_anca_in_piedi), [Ponte su una gamba](#ponte_monopodalico), [Allungamento del piriforme (figura 4)](#stretching_piriforme), [Abduzione dell'anca da supino (a letto)](#abduzione_anca_supino), [Contrazione dei glutei (a letto)](#glutei_isometrici)
- **Ginocchio**: [Contrazione del quadricipite (a letto)](#contrazione_quadricipite), [Sollevamento della gamba tesa](#slr), [Scivolamento del tallone (a letto)](#scivolamento_tallone), [Estensione del ginocchio su rullo](#estensione_arco_corto), [Estensione del ginocchio da seduto](#estensione_ginocchio_seduto), [Estensione terminale del ginocchio con elastico](#tke_elastico), [Alzarsi e sedersi dalla sedia](#alzarsi_sedia), [Squat](#squat), [Squat isometrico al muro](#wall_sit), [Salita sul gradino](#step_up), [Affondo](#affondo), [Flessione del ginocchio in piedi](#flessione_ginocchio_in_piedi), [Allungamento del quadricipite in piedi](#stretching_quadricipite)
- **Caviglia**: [Pompa della caviglia (a letto)](#pompa_caviglia), [Alfabeto con la caviglia](#alfabeto_caviglia), [Sollevamento sui talloni (polpacci)](#sollevamento_talloni), [Discesa del tallone dal gradino (Alfredson)](#eccentrico_achilleo), [Allungamento del polpaccio al muro](#stretching_polpaccio), [Spinta del piede contro l'elastico](#elastico_flessione_plantare), [Eversione della caviglia con elastico](#elastico_eversione)
- **Piede**: [Raccogliere l'asciugamano con le dita](#raccolta_asciugamano), [Sollevamento del tallone con dita in estensione](#sollevamento_tallone_fascia)
- **Equilibrio**: [Stare in equilibrio su una gamba](#stazione_monopodalica), [Piedi in fila (tandem)](#tandem_stance), [Camminare in fila (tallone-punta)](#tandem_walk), [Camminare sui talloni](#cammino_talloni), [Camminare sulle punte](#cammino_punte), [Camminare di lato](#cammino_laterale), [Marcia sul posto](#marcia_sul_posto), [Camminare all'indietro](#cammino_indietro), [Equilibrio su cuscino](#equilibrio_cuscino), [Raggiungere in avanti](#raggiungimento_avanti)
- **Gomito**: [Flessione del gomito con bottiglia](#flessione_gomito_bottiglia), [Estensione del gomito sopra la testa](#estensione_gomito_sopra_testa), [Prono-supinazione con martello](#prono_supinazione), [Estensori del polso in eccentrico](#eccentrico_estensori_polso)
- **Polso**: [Flessione del polso con bottiglia](#flessione_polso_bottiglia)
- **Mano**: [Scivolamento dei tendini della mano](#tendon_gliding), [Stringere la pallina](#presa_pallina), [Apertura delle dita con elastico](#apertura_dita_elastico)
- **Generale**: [Respirazione diaframmatica](#respirazione_diaframmatica)

## Spalla

<a id="pendolo_codman"></a>
### Pendolo di Codman

![Pendolo di Codman](figure/pendolo_codman.png)

*mobilità · in piedi · livello 1 · attrezzi: tavolo*

Mobilizzare la spalla senza attivare molto i muscoli, per ridurre dolore e rigidità.

1. Appoggia la mano sana su un tavolo e piega il busto in avanti.
2. Lascia pendere il braccio dolente, rilassato.
3. Muovi il corpo per far oscillare il braccio avanti e indietro, poi di lato e in piccoli cerchi.

- **Dosaggio indicativo:** 2 x 10 (2-3 volte al giorno)
- **Errori comuni:** Muovere il braccio con i muscoli della spalla invece che con il corpo
- **Più difficile:** Cerchi più ampi; piccola bottiglia d'acqua in mano
- **Più facile:** Oscillazioni più piccole
- **Precauzioni:** Interrompere se il dolore supera 5/10.
- **Indicato per:** capsulite adesiva (spalla congelata); post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo); dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori
- **Riferimenti:** [Ellsworth2006](#rif-Ellsworth2006), [Kelley2013](#rif-Kelley2013)

<a id="scivolamento_tavolo"></a>
### Scivolamento in avanti sul tavolo

![Scivolamento in avanti sul tavolo](figure/scivolamento_tavolo.png)

*mobilità · seduto · livello 1 · attrezzi: sedia, tavolo, asciugamano*

Recuperare la flessione della spalla in modo assistito.

1. Seduto di fronte a un tavolo, appoggia l'avambraccio su un asciugamano.
2. Fai scivolare la mano in avanti piegando il busto, fino a sentire un leggero allungamento.
3. Mantieni qualche secondo e torna indietro.

- **Dosaggio indicativo:** 2 x 10, tenuta 5 s (2 volte al giorno)
- **Errori comuni:** Alzare la spalla verso l'orecchio
- **Più difficile:** Scivolare anche in diagonale; passare allo scivolamento al muro
- **Più facile:** Ridurre l'ampiezza
- **Precauzioni:** Allungamento fastidioso ma non doloroso.
- **Indicato per:** capsulite adesiva (spalla congelata); post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo); dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; artrosi di spalla
- **Riferimenti:** [Kelley2013](#rif-Kelley2013), [AAOS_spalla](#rif-AAOS_spalla)

<a id="flessione_assistita_bastone"></a>
### Flessione assistita con bastone da supino

![Flessione assistita con bastone da supino](figure/flessione_assistita_bastone.png)

*mobilità · supino · livello 1 · attrezzi: bastone, letto*

Recuperare l'elevazione del braccio con l'aiuto del braccio sano.

1. Sdraiato sulla schiena, impugna un bastone (manico di scopa) con le due mani.
2. Con il braccio sano spingi il bastone sopra la testa, il più lontano possibile senza dolore forte.
3. Mantieni e torna lentamente.

- **Dosaggio indicativo:** 2 x 10, tenuta 5 s (2 volte al giorno)
- **Errori comuni:** Inarcare la schiena; Piegare i gomiti
- **Più difficile:** Da seduto o in piedi
- **Più facile:** Ridurre l'ampiezza, cuscino sotto il gomito
- **Precauzioni:** Nel post-operatorio rispettare i gradi concessi.
- **Indicato per:** capsulite adesiva (spalla congelata); post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo); artrosi di spalla
- **Riferimenti:** [Kelley2013](#rif-Kelley2013), [AAOS_spalla](#rif-AAOS_spalla)

<a id="extrarotazione_assistita_bastone"></a>
### Rotazione esterna assistita con bastone

![Rotazione esterna assistita con bastone](figure/extrarotazione_assistita_bastone.png)

*mobilità · supino · livello 1 · attrezzi: bastone, letto, asciugamano*

Recuperare la rotazione esterna, il movimento più colpito nella spalla congelata.

1. Sdraiato, gomito del lato dolente piegato a 90° e appoggiato al fianco (asciugamano arrotolato sotto il gomito).
2. Tieni il bastone con le due mani e con la mano sana spingi la mano dolente verso l'esterno.
3. Il gomito resta attaccato al corpo.

- **Dosaggio indicativo:** 2 x 10, tenuta 5 s (2 volte al giorno)
- **Errori comuni:** Staccare il gomito dal fianco
- **Più difficile:** Gomito a 45° e poi 90° di abduzione
- **Più facile:** Ampiezza minore
- **Precauzioni:** Nel post-operatorio di cuffia o instabilità solo se concesso.
- **Indicato per:** capsulite adesiva (spalla congelata); post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo); artrosi di spalla
- **Riferimenti:** [Kelley2013](#rif-Kelley2013)

<a id="scivolamento_muro"></a>
### Scivolamento delle dita sul muro

![Scivolamento delle dita sul muro](figure/scivolamento_muro.png)

*mobilità · in piedi · livello 1 · attrezzi: muro*

Recuperare la flessione in modo attivo-assistito.

1. In piedi di fronte al muro, a un passo di distanza.
2. Fai salire le dita sul muro come un ragno, più in alto che puoi senza dolore forte.
3. Mantieni e scendi lentamente.

- **Dosaggio indicativo:** 2 x 10, tenuta 5 s (2 volte al giorno)
- **Errori comuni:** Alzare la spalla verso l'orecchio; Inarcare la schiena
- **Più difficile:** Di lato al muro per l'abduzione
- **Più facile:** Fermarsi più in basso
- **Indicato per:** capsulite adesiva (spalla congelata); post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo); artrosi di spalla
- **Riferimenti:** [Kelley2013](#rif-Kelley2013), [AAOS_spalla](#rif-AAOS_spalla)

<a id="stretching_posteriore_crossbody"></a>
### Allungamento posteriore (braccio incrociato)

![Allungamento posteriore (braccio incrociato)](figure/stretching_posteriore_crossbody.png)

*stretching · in piedi · livello 1 · attrezzi: corpo libero*

Allungare capsula e muscoli posteriori della spalla.

1. Porta il braccio dolente davanti al petto, all'altezza della spalla.
2. Con l'altra mano tira il gomito verso la spalla opposta.
3. Mantieni l'allungamento senza ruotare il busto.

- **Dosaggio indicativo:** 3 x 1, tenuta 30 s (1-2 volte al giorno)
- **Errori comuni:** Ruotare il busto; Alzare la spalla
- **Più difficile:** Sdraiato sul fianco dolente (variante supina con scapola bloccata)
- **Più facile:** Ampiezza minore
- **Precauzioni:** Evitare dolore anteriore.
- **Indicato per:** dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; prevenzione nello sportivo overhead; rigidità posteriore di spalla
- **Riferimenti:** [McClure2007](#rif-McClure2007)

<a id="sleeper_stretch"></a>
### Sleeper stretch

![Sleeper stretch](figure/sleeper_stretch.png)

*stretching · sul fianco · livello 2 · attrezzi: letto, cuscino*

Allungare la parte posteriore della spalla e recuperare la rotazione interna.

1. Sdraiati sul fianco dolente, braccio davanti a 90°, gomito piegato a 90°.
2. Con l'altra mano spingi delicatamente l'avambraccio verso il letto.
3. Mantieni.

- **Dosaggio indicativo:** 3 x 1, tenuta 30 s (1 volta al giorno)
- **Errori comuni:** Rotolare indietro con il busto; Spingere fino al dolore
- **Più difficile:** Mantenere più a lungo
- **Più facile:** Usare il cross-body stretch
- **Precauzioni:** Sconsigliato con instabilità posteriore o dolore anteriore.
- **Indicato per:** prevenzione nello sportivo overhead; deficit di rotazione interna (GIRD)
- **Riferimenti:** [McClure2007](#rif-McClure2007), [Wilk2011](#rif-Wilk2011)

<a id="intrarotazione_asciugamano"></a>
### Rotazione interna con asciugamano dietro la schiena

![Rotazione interna con asciugamano dietro la schiena](figure/intrarotazione_asciugamano.png)

*stretching · in piedi · livello 1 · attrezzi: asciugamano*

Recuperare la rotazione interna (portare la mano dietro la schiena).

1. Tieni un asciugamano sopra la spalla con la mano sana e afferra l'altro capo dietro la schiena con la mano dolente.
2. Tira l'asciugamano verso l'alto con la mano sana.
3. Mantieni e rilascia.

- **Dosaggio indicativo:** 3 x 5, tenuta 10 s (1-2 volte al giorno)
- **Errori comuni:** Inclinare il busto di lato
- **Più difficile:** Salire più in alto lungo la schiena
- **Più facile:** Solo mano al gluteo
- **Indicato per:** capsulite adesiva (spalla congelata); artrosi di spalla; dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori
- **Riferimenti:** [Kelley2013](#rif-Kelley2013), [AAOS_spalla](#rif-AAOS_spalla)

<a id="stretching_pettorale_porta"></a>
### Allungamento del pettorale sulla porta

![Allungamento del pettorale sulla porta](figure/stretching_pettorale_porta.png)

*stretching · in piedi · livello 1 · attrezzi: muro*

Allungare il piccolo pettorale per migliorare la posizione della scapola.

1. Appoggia gli avambracci sugli stipiti della porta, gomiti all'altezza delle spalle.
2. Fai un piccolo passo avanti finché senti allungare il petto.
3. Mantieni con il collo rilassato.

- **Dosaggio indicativo:** 3 x 1, tenuta 30 s (1-2 volte al giorno)
- **Errori comuni:** Inarcare la schiena
- **Più difficile:** Gomiti più in alto
- **Più facile:** Un braccio alla volta
- **Indicato per:** discinesia scapolare; dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; postura con spalle in avanti
- **Riferimenti:** [Ellenbecker2010](#rif-Ellenbecker2010), [Cools2014](#rif-Cools2014)

<a id="isometria_extrarotazione"></a>
### Rotazione esterna isometrica contro il muro

![Rotazione esterna isometrica contro il muro](figure/isometria_extrarotazione.png)

*rinforzo · in piedi · livello 1 · attrezzi: muro, asciugamano*

Attivare i rotatori esterni senza movimento, utile quando il movimento fa male.

1. In piedi di fianco al muro, gomito piegato a 90° e attaccato al fianco.
2. Premi il dorso del polso contro il muro (o lo stipite) come per ruotare in fuori.
3. Spingi al 30-70% della forza, mantieni, rilassa.

- **Dosaggio indicativo:** 1 x 5, tenuta 30 s (1-2 volte al giorno)
- **Errori comuni:** Trattenere il respiro; Staccare il gomito
- **Più difficile:** Più forza; passare all'elastico
- **Più facile:** Meno forza, tenute più brevi
- **Precauzioni:** Dolore durante l'esercizio fino a 4/10 accettabile se passa entro il giorno dopo.
- **Indicato per:** dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo); tendinopatia molto dolorosa (fase iniziale)
- **Riferimenti:** [Littlewood2016](#rif-Littlewood2016), [Kuhn2009](#rif-Kuhn2009)

<a id="isometria_abduzione"></a>
### Abduzione isometrica contro il muro

![Abduzione isometrica contro il muro](figure/isometria_abduzione.png)

*rinforzo · in piedi · livello 1 · attrezzi: muro*

Attivare il deltoide e la cuffia senza muovere la spalla.

1. In piedi di fianco al muro, gomito piegato a 90°.
2. Spingi il gomito contro il muro verso l'esterno.
3. Mantieni e rilassa.

- **Dosaggio indicativo:** 1 x 5, tenuta 30 s (1-2 volte al giorno)
- **Errori comuni:** Inclinare il busto
- **Più difficile:** Più forza
- **Più facile:** Meno forza
- **Indicato per:** dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo)
- **Riferimenti:** [Littlewood2016](#rif-Littlewood2016), [Kuhn2009](#rif-Kuhn2009)

<a id="isometria_flessione"></a>
### Flessione isometrica contro il muro

![Flessione isometrica contro il muro](figure/isometria_flessione.png)

*rinforzo · in piedi · livello 1 · attrezzi: muro*

Attivare i flessori della spalla senza movimento.

1. Di fronte al muro, gomito piegato a 90°, pugno contro il muro.
2. Spingi in avanti con il pugno.
3. Mantieni e rilassa.

- **Dosaggio indicativo:** 1 x 5, tenuta 30 s (1-2 volte al giorno)
- **Errori comuni:** Spostare il busto in avanti
- **Più difficile:** Più forza
- **Più facile:** Meno forza
- **Indicato per:** dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo)
- **Riferimenti:** [Littlewood2016](#rif-Littlewood2016)

<a id="extrarotazione_elastico"></a>
### Rotazione esterna con elastico (gomito al fianco)

![Rotazione esterna con elastico (gomito al fianco)](figure/extrarotazione_elastico.png)

*rinforzo · in piedi · livello 1 · attrezzi: elastico, asciugamano*

Rinforzare infraspinato e piccolo rotondo.

1. Elastico fissato alla maniglia della porta all'altezza del gomito, dal lato opposto.
2. Asciugamano arrotolato tra gomito e fianco, gomito a 90°.
3. Ruota l'avambraccio verso l'esterno in 2 secondi, torna in 3 secondi.

- **Dosaggio indicativo:** 3 x 12 (3-5 volte a settimana)
- **Errori comuni:** Staccare il gomito dal fianco; Ruotare il busto; Polso piegato
- **Più difficile:** Elastico più duro; poi a 90° di abduzione
- **Più facile:** Elastico leggero o esercizio isometrico
- **Indicato per:** dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo); instabilità di spalla; artrosi di spalla; prevenzione nello sportivo overhead
- **Riferimenti:** [Reinold2004](#rif-Reinold2004), [Andersen2010](#rif-Andersen2010), [Hopewell2021](#rif-Hopewell2021)

<a id="intrarotazione_elastico"></a>
### Rotazione interna con elastico

![Rotazione interna con elastico](figure/intrarotazione_elastico.png)

*rinforzo · in piedi · livello 1 · attrezzi: elastico, asciugamano*

Rinforzare il sottoscapolare.

1. Elastico fissato alla porta dal lato del braccio che lavora, all'altezza del gomito.
2. Gomito a 90° vicino al fianco.
3. Porta la mano verso la pancia e torna piano.

- **Dosaggio indicativo:** 3 x 12 (3-5 volte a settimana)
- **Errori comuni:** Staccare il gomito dal fianco
- **Più difficile:** Elastico più duro
- **Più facile:** Elastico leggero
- **Indicato per:** dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; instabilità di spalla; post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo); prevenzione nello sportivo overhead
- **Riferimenti:** [Hopewell2021](#rif-Hopewell2021), [Kuhn2009](#rif-Kuhn2009)

<a id="extrarotazione_sul_fianco"></a>
### Rotazione esterna sul fianco con bottiglia

![Rotazione esterna sul fianco con bottiglia](figure/extrarotazione_sul_fianco.png)

*rinforzo · sul fianco · livello 1 · attrezzi: bottiglia/peso, asciugamano, cuscino*

Uno degli esercizi con la maggiore attivazione di infraspinato e piccolo rotondo.

1. Sdraiati sul fianco sano, asciugamano arrotolato tra gomito e fianco, gomito a 90°.
2. Bottiglia d'acqua (0,5-1 kg) in mano, avambraccio appoggiato sulla pancia.
3. Ruota l'avambraccio verso il soffitto e scendi lentamente.

- **Dosaggio indicativo:** 3 x 12 (3-5 volte a settimana)
- **Errori comuni:** Ruotare il busto indietro; Staccare il gomito
- **Più difficile:** Peso maggiore, discesa in 3-4 secondi
- **Più facile:** Senza peso
- **Indicato per:** dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo); instabilità di spalla; discinesia scapolare; prevenzione nello sportivo overhead
- **Riferimenti:** [Reinold2004](#rif-Reinold2004), [Cools2007](#rif-Cools2007)

<a id="extrarotazione_90_elastico"></a>
### Rotazione esterna a 90° con elastico

![Rotazione esterna a 90° con elastico](figure/extrarotazione_90_elastico.png)

*rinforzo · in piedi · livello 3 · attrezzi: elastico*

Rinforzare i rotatori esterni nella posizione del lancio.

1. Braccio di lato a 90°, gomito a 90°, elastico fissato davanti all'altezza della spalla.
2. Ruota la mano verso l'alto fino a puntare il soffitto.
3. Torna lentamente in 3 secondi.

- **Dosaggio indicativo:** 3 x 12 (3 volte a settimana)
- **Errori comuni:** Abbassare il gomito; Inarcare la schiena
- **Più difficile:** Elastico più duro, velocità maggiore
- **Più facile:** Rotazione esterna con gomito al fianco
- **Precauzioni:** Solo senza dolore e con buona stabilità di spalla.
- **Indicato per:** prevenzione nello sportivo overhead; instabilità di spalla; ritorno allo sport
- **Riferimenti:** [Wilk2011](#rif-Wilk2011), [Reinold2004](#rif-Reinold2004)

<a id="full_can"></a>
### Elevazione sul piano della scapola (full can)

![Elevazione sul piano della scapola (full can)](figure/full_can.png)

*rinforzo · in piedi · livello 2 · attrezzi: bottiglia/peso*

Rinforzare sovraspinato e deltoide con il pollice in alto (meno dolore del 'barattolo vuoto').

1. Braccia lungo i fianchi, pollici in alto.
2. Solleva le braccia in diagonale (30° in avanti rispetto al lato) fino all'altezza delle spalle.
3. Scendi lentamente.

- **Dosaggio indicativo:** 3 x 10 (3 volte a settimana)
- **Errori comuni:** Alzare le spalle verso le orecchie; Inclinare il busto all'indietro
- **Più difficile:** Peso maggiore, salire oltre 90° se non c'è dolore
- **Più facile:** Un braccio alla volta, senza peso
- **Indicato per:** dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo); artrosi di spalla
- **Riferimenti:** [Escamilla2009](#rif-Escamilla2009), [Kuhn2009](#rif-Kuhn2009), [Reinold2004](#rif-Reinold2004)

<a id="abduzione_laterale"></a>
### Abduzione di spalla in piedi (webcam)

![Abduzione di spalla in piedi](figure/abduzione_laterale.png)

*rinforzo · in piedi · livello 1 · attrezzi: corpo libero, bottiglia/peso*

Rinforzare il deltoide e recuperare l'elevazione laterale. Il programma lo conta e lo corregge con la webcam.

1. Braccio lungo il fianco, gomito disteso.
2. Alzalo di lato fino all'altezza della spalla.
3. Riabbassalo piano.

- **Dosaggio indicativo:** 3 x 10 (3-5 volte a settimana)
- **Errori comuni:** Inclinare il busto di lato; Alzare la spalla verso l'orecchio; Piegare il gomito
- **Più difficile:** Bottiglia d'acqua o elastico sotto il piede
- **Più facile:** Ampiezza minore, sul piano della scapola
- **Indicato per:** dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo); artrosi di spalla; rigidità di spalla
- **Riferimenti:** [Escamilla2009](#rif-Escamilla2009), [Hopewell2021](#rif-Hopewell2021)

<a id="flessione_anteriore"></a>
### Flessione anteriore di spalla (webcam)

![Flessione anteriore di spalla](figure/flessione_anteriore.png)

*rinforzo · in piedi · livello 1 · attrezzi: bottiglia/peso*

Rinforzare deltoide anteriore e recuperare l'elevazione.

1. Braccio lungo il fianco, pollice in alto.
2. Alza il braccio davanti a te fino all'altezza della spalla (o più su se non fa male).
3. Scendi piano.

- **Dosaggio indicativo:** 3 x 10 (3 volte a settimana)
- **Errori comuni:** Inarcare la schiena; Alzare la spalla
- **Più difficile:** Peso maggiore, salire fino in alto
- **Più facile:** Senza peso o da supino
- **Indicato per:** dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo); artrosi di spalla
- **Riferimenti:** [Escamilla2009](#rif-Escamilla2009), [Hopewell2021](#rif-Hopewell2021)

<a id="rematore_elastico"></a>
### Rematore con elastico

![Rematore con elastico](figure/rematore_elastico.png)

*rinforzo · in piedi · livello 1 · attrezzi: elastico*

Rinforzare trapezio medio, romboidi e dorsale.

1. Elastico fissato alla porta all'altezza della pancia, un capo per mano.
2. Tira i gomiti indietro vicino al corpo, avvicinando le scapole.
3. Torna lentamente.

- **Dosaggio indicativo:** 3 x 12 (3 volte a settimana)
- **Errori comuni:** Alzare le spalle; Inarcare la schiena
- **Più difficile:** Elastico più duro, un braccio alla volta
- **Più facile:** Elastico leggero
- **Indicato per:** dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; discinesia scapolare; post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo); postura con spalle in avanti
- **Riferimenti:** [Escamilla2009](#rif-Escamilla2009), [Andersen2010](#rif-Andersen2010), [Cools2014](#rif-Cools2014)

<a id="low_row"></a>
### Low row (spinta indietro isometrica)

![Low row (spinta indietro isometrica)](figure/low_row.png)

*controllo motorio · in piedi · livello 1 · attrezzi: tavolo*

Attivare trapezio inferiore e serrato nelle fasi iniziali, con braccio basso.

1. In piedi accanto a un tavolo, mano appoggiata al bordo con braccio disteso.
2. Spingi la mano verso il basso e indietro contro il tavolo, stringendo la scapola verso la colonna.
3. Mantieni 5 secondi.

- **Dosaggio indicativo:** 2 x 10, tenuta 5 s (1-2 volte al giorno)
- **Errori comuni:** Alzare la spalla; Inclinare il busto
- **Più difficile:** Contro elastico
- **Più facile:** Senza spinta, solo scapola
- **Indicato per:** discinesia scapolare; dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo)
- **Riferimenti:** [Kibler2008](#rif-Kibler2008)

<a id="lawnmower"></a>
### Lawnmower (tosaerba)

![Lawnmower (tosaerba)](figure/lawnmower.png)

*controllo motorio · in piedi · livello 2 · attrezzi: corpo libero, elastico*

Allenare la catena gamba-tronco-scapola con un gesto funzionale.

1. Gambe leggermente piegate, busto inclinato, mano davanti al ginocchio opposto.
2. Raddrizza busto e gambe ruotando, portando il gomito indietro come per avviare un tosaerba.
3. Stringi la scapola alla fine.

- **Dosaggio indicativo:** 3 x 10 (3 volte a settimana)
- **Errori comuni:** Movimento solo di braccio
- **Più difficile:** Elastico sotto il piede opposto
- **Più facile:** Ampiezza minore
- **Indicato per:** discinesia scapolare; dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo)
- **Riferimenti:** [Kibler2008](#rif-Kibler2008)

<a id="robbery"></a>
### Robbery (mani in alto)

![Robbery (mani in alto)](figure/robbery.png)

*controllo motorio · in piedi · livello 1 · attrezzi: corpo libero*

Attivare i retrattori della scapola e i rotatori esterni insieme.

1. Braccia distese davanti, gomiti dritti.
2. Porta i gomiti indietro e in basso e ruota le mani in fuori, stringendo le scapole.
3. Mantieni 3 secondi e torna.

- **Dosaggio indicativo:** 3 x 10, tenuta 3 s (1 volta al giorno)
- **Errori comuni:** Alzare le spalle
- **Più difficile:** Con elastico tra le mani
- **Più facile:** Da seduto
- **Indicato per:** discinesia scapolare; dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori
- **Riferimenti:** [Kibler2008](#rif-Kibler2008)

<a id="retrazione_scapolare"></a>
### Avvicinamento delle scapole

![Avvicinamento delle scapole](figure/retrazione_scapolare.png)

*controllo motorio · seduto · livello 1 · attrezzi: sedia*

Imparare a controllare la posizione della scapola.

1. Seduto con la schiena dritta, braccia rilassate.
2. Avvicina le scapole tra loro e verso il basso, senza alzare le spalle.
3. Mantieni 5 secondi.

- **Dosaggio indicativo:** 2 x 10, tenuta 5 s (più volte al giorno)
- **Errori comuni:** Alzare le spalle; Inarcare la schiena
- **Più difficile:** In piedi con elastico (rematore)
- **Più facile:** Con lo specchio come aiuto
- **Indicato per:** discinesia scapolare; postura da ufficio; cervicalgia aspecifica
- **Riferimenti:** [Kibler2008](#rif-Kibler2008), [Cools2014](#rif-Cools2014)

<a id="estensione_elastico"></a>
### Estensione di spalla con elastico

![Estensione di spalla con elastico](figure/estensione_elastico.png)

*rinforzo · in piedi · livello 1 · attrezzi: elastico*

Rinforzare dorsale, deltoide posteriore e trapezio inferiore.

1. Elastico fissato in alto alla porta, braccia distese davanti.
2. Porta le braccia tese indietro fino ai fianchi.
3. Torna lentamente.

- **Dosaggio indicativo:** 3 x 12 (3 volte a settimana)
- **Errori comuni:** Piegare i gomiti; Inclinare il busto
- **Più difficile:** Elastico più duro
- **Più facile:** Elastico leggero
- **Indicato per:** dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; discinesia scapolare; post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo)
- **Riferimenti:** [Escamilla2009](#rif-Escamilla2009)

<a id="prono_T"></a>
### Abduzione orizzontale da prono (T)

![Abduzione orizzontale da prono (T)](figure/prono_T.png)

*rinforzo · prono · livello 2 · attrezzi: letto, bottiglia/peso*

Rinforzare trapezio medio e inferiore con poco trapezio superiore.

1. A pancia in giù sul bordo del letto, braccio che pende verso il pavimento, pollice in fuori.
2. Solleva il braccio teso di lato fino all'altezza del corpo.
3. Scendi lentamente.

- **Dosaggio indicativo:** 3 x 10 (3 volte a settimana)
- **Errori comuni:** Alzare la testa; Alzare la spalla verso l'orecchio
- **Più difficile:** Bottiglia più pesante
- **Più facile:** Senza peso
- **Indicato per:** discinesia scapolare; dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; prevenzione nello sportivo overhead
- **Riferimenti:** [Cools2007](#rif-Cools2007)

<a id="prono_Y"></a>
### Elevazione da prono (Y)

![Elevazione da prono (Y)](figure/prono_Y.png)

*rinforzo · prono · livello 2 · attrezzi: corpo libero*

Rinforzare il trapezio inferiore.

1. A pancia in giù, braccia distese sopra la testa a formare una Y, pollici in alto.
2. Solleva le braccia da terra di pochi centimetri.
3. Mantieni 3 secondi e scendi.

- **Dosaggio indicativo:** 3 x 10, tenuta 3 s (3 volte a settimana)
- **Errori comuni:** Inarcare la schiena; Alzare la testa
- **Più difficile:** Bottiglia in mano
- **Più facile:** Un braccio alla volta
- **Indicato per:** discinesia scapolare; dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; prevenzione nello sportivo overhead
- **Riferimenti:** [Escamilla2009](#rif-Escamilla2009), [Cools2014](#rif-Cools2014)

<a id="estensione_prono"></a>
### Estensione di spalla da prono

![Estensione di spalla da prono](figure/estensione_prono.png)

*rinforzo · prono · livello 1 · attrezzi: letto*

Rinforzare trapezio inferiore e deltoide posteriore.

1. A pancia in giù sul bordo del letto, braccio che pende verso il pavimento.
2. Porta il braccio teso indietro verso il fianco.
3. Scendi lentamente.

- **Dosaggio indicativo:** 3 x 10 (3 volte a settimana)
- **Errori comuni:** Piegare il gomito; Ruotare il busto
- **Più difficile:** Bottiglia in mano
- **Più facile:** Ampiezza minore
- **Indicato per:** discinesia scapolare; dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori
- **Riferimenti:** [Cools2007](#rif-Cools2007)

<a id="flessione_sul_fianco"></a>
### Flessione anteriore sul fianco

![Flessione anteriore sul fianco](figure/flessione_sul_fianco.png)

*rinforzo · sul fianco · livello 2 · attrezzi: letto, bottiglia/peso*

Rinforzare il trapezio inferiore con poco trapezio superiore.

1. Sdraiato sul fianco sano, braccio di sopra disteso lungo il fianco.
2. Porta il braccio teso in avanti e in alto fino sopra la testa.
3. Torna lentamente.

- **Dosaggio indicativo:** 3 x 10 (3 volte a settimana)
- **Errori comuni:** Ruotare il busto
- **Più difficile:** Bottiglia in mano
- **Più facile:** Ampiezza minore
- **Indicato per:** discinesia scapolare; dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori
- **Riferimenti:** [Cools2007](#rif-Cools2007)

<a id="push_up_plus_muro"></a>
### Push-up plus al muro

![Push-up plus al muro](figure/push_up_plus_muro.png)

*rinforzo · in piedi · livello 1 · attrezzi: muro*

Rinforzare il dentato anteriore con poca attivazione del trapezio superiore.

1. Mani al muro all'altezza delle spalle, braccia distese.
2. Piega i gomiti avvicinandoti al muro, poi spingi via.
3. Alla fine spingi ancora un po' allontanando le scapole (il 'plus').

- **Dosaggio indicativo:** 3 x 12 (3 volte a settimana)
- **Errori comuni:** Inarcare la schiena; Alzare le spalle
- **Più difficile:** Push-up plus sulle ginocchia
- **Più facile:** Meno inclinato
- **Indicato per:** discinesia scapolare; dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo)
- **Riferimenti:** [Ludewig2004](#rif-Ludewig2004)

<a id="push_up_plus_ginocchia"></a>
### Push-up plus sulle ginocchia

![Push-up plus sulle ginocchia](figure/push_up_plus_ginocchia.png)

*rinforzo · in ginocchio · livello 3 · attrezzi: tappetino*

Rinforzare il dentato anteriore con carico maggiore.

1. Mani a terra sotto le spalle, ginocchia appoggiate.
2. Piega i gomiti, risali e spingi ancora allontanando le scapole.
3. Tieni il corpo in linea.

- **Dosaggio indicativo:** 3 x 10 (3 volte a settimana)
- **Errori comuni:** Bacino che cade; Testa in avanti
- **Più difficile:** Push-up plus completo
- **Più facile:** Push-up plus al muro
- **Precauzioni:** Non indicato con dolore al polso.
- **Indicato per:** discinesia scapolare; prevenzione nello sportivo overhead; ritorno allo sport
- **Riferimenti:** [Ludewig2004](#rif-Ludewig2004)

<a id="punch_serrato_supino"></a>
### Spinta verso il soffitto da supino

![Spinta verso il soffitto da supino](figure/punch_serrato_supino.png)

*rinforzo · supino · livello 1 · attrezzi: bottiglia/peso, letto*

Rinforzare il dentato anteriore in posizione scarica.

1. Sdraiato sulla schiena, braccio verso il soffitto con gomito disteso, bottiglia in mano.
2. Spingi la mano ancora più verso il soffitto staccando la scapola dal letto.
3. Torna giù lentamente.

- **Dosaggio indicativo:** 3 x 12 (3-5 volte a settimana)
- **Errori comuni:** Piegare il gomito; Ruotare il busto
- **Più difficile:** Peso maggiore
- **Più facile:** Senza peso
- **Indicato per:** discinesia scapolare; dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo)
- **Riferimenti:** [Ellenbecker2010](#rif-Ellenbecker2010), [Escamilla2009](#rif-Escamilla2009)

<a id="wall_slide"></a>
### Scivolamento degli avambracci sul muro

![Scivolamento degli avambracci sul muro](figure/wall_slide.png)

*controllo motorio · in piedi · livello 2 · attrezzi: muro*

Elevare il braccio controllando la scapola (dentato e trapezio inferiore).

1. Avambracci appoggiati al muro, gomiti all'altezza delle spalle.
2. Fai scivolare gli avambracci verso l'alto spingendo leggermente contro il muro.
3. Scendi lentamente.

- **Dosaggio indicativo:** 3 x 10 (1 volta al giorno)
- **Errori comuni:** Alzare le spalle; Inarcare la schiena
- **Più difficile:** Con elastico intorno ai polsi
- **Più facile:** Ampiezza minore
- **Indicato per:** discinesia scapolare; dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori
- **Riferimenti:** [Cools2014](#rif-Cools2014)

<a id="W_elastico"></a>
### Rotazione esterna bilaterale con elastico (W)

![Rotazione esterna bilaterale con elastico (W)](figure/W_elastico.png)

*rinforzo · in piedi · livello 1 · attrezzi: elastico*

Rinforzare rotatori esterni e retrattori della scapola insieme.

1. Gomiti piegati a 90° vicino ai fianchi, elastico tra le mani.
2. Apri le mani verso l'esterno avvicinando le scapole.
3. Torna piano.

- **Dosaggio indicativo:** 3 x 12 (3 volte a settimana)
- **Errori comuni:** Staccare i gomiti; Inarcare la schiena
- **Più difficile:** Elastico più duro
- **Più facile:** Elastico leggero
- **Indicato per:** discinesia scapolare; dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; postura con spalle in avanti
- **Riferimenti:** [Cools2014](#rif-Cools2014)

<a id="pull_apart_elastico"></a>
### Apertura orizzontale con elastico

![Apertura orizzontale con elastico](figure/pull_apart_elastico.png)

*rinforzo · in piedi · livello 2 · attrezzi: elastico*

Rinforzare deltoide posteriore, trapezio medio e romboidi.

1. Braccia distese davanti all'altezza delle spalle, elastico tra le mani.
2. Apri le braccia di lato tendendo l'elastico.
3. Torna lentamente.

- **Dosaggio indicativo:** 3 x 12 (3 volte a settimana)
- **Errori comuni:** Alzare le spalle; Piegare i gomiti
- **Più difficile:** Elastico più duro
- **Più facile:** Elastico più lungo
- **Indicato per:** discinesia scapolare; dolore di spalla subacromiale / tendinopatia della cuffia dei rotatori; prevenzione nello sportivo overhead
- **Riferimenti:** [Escamilla2009](#rif-Escamilla2009)

## Collo

<a id="chin_tuck_seduto"></a>
### Retrazione del mento (chin tuck) da seduto

![Retrazione del mento (chin tuck) da seduto](figure/chin_tuck_seduto.png)

*controllo motorio · seduto · livello 1 · attrezzi: sedia*

Attivare i flessori profondi del collo e ridurre la postura con testa in avanti.

1. Seduto con la schiena dritta, sguardo in avanti.
2. Porta il mento indietro come per fare il 'doppio mento', senza abbassare lo sguardo.
3. Mantieni 5 secondi e rilassa.

- **Dosaggio indicativo:** 2 x 10, tenuta 5 s (più volte al giorno)
- **Errori comuni:** Inclinare la testa in basso; Alzare le spalle
- **Più difficile:** Da supino contro gravità
- **Più facile:** Con il dito sul mento come guida
- **Indicato per:** cervicalgia aspecifica; cefalea cervicogenica; postura da ufficio
- **Riferimenti:** [Falla2007](#rif-Falla2007), [Blanpied2017](#rif-Blanpied2017)

<a id="flessori_profondi_supino"></a>
### Flessione cranio-cervicale da supino

![Flessione cranio-cervicale da supino](figure/flessori_profondi_supino.png)

*controllo motorio · supino · livello 1 · attrezzi: letto, asciugamano*

Allenare la resistenza dei flessori profondi del collo (protocollo di Jull).

1. Supino, ginocchia piegate, asciugamano piegato sotto la testa.
2. Fai un piccolo 'sì' con la testa, come per annuire, senza sollevarla.
3. Mantieni 10 secondi respirando normalmente.

- **Dosaggio indicativo:** 1 x 10, tenuta 10 s (1-2 volte al giorno)
- **Errori comuni:** Sollevare la testa; Usare i muscoli superficiali (sternocleidomastoideo)
- **Più difficile:** Tenute più lunghe; sollevare la testa di 1 cm
- **Più facile:** Tenute più brevi
- **Indicato per:** cervicalgia aspecifica; cefalea cervicogenica
- **Riferimenti:** [Jull2002](#rif-Jull2002), [Blanpied2017](#rif-Blanpied2017)

<a id="rotazione_cervicale"></a>
### Rotazione attiva del collo

![Rotazione attiva del collo](figure/rotazione_cervicale.png)

*mobilità · seduto · livello 1 · attrezzi: sedia*

Mantenere e recuperare la rotazione del collo.

1. Seduto con la schiena dritta.
2. Gira la testa lentamente da un lato fino a sentire un leggero allungamento, poi dall'altro.
3. Mantieni qualche secondo per lato.

- **Dosaggio indicativo:** 2 x 10, tenuta 3 s (più volte al giorno)
- **Errori comuni:** Ruotare anche il busto; Inclinare la testa
- **Più difficile:** Leggera pressione della mano a fine movimento
- **Più facile:** Ampiezza minore
- **Precauzioni:** Fermarsi se compaiono vertigini, disturbi della vista o formicolii.
- **Indicato per:** cervicalgia aspecifica; postura da ufficio; rigidità cervicale
- **Riferimenti:** [Blanpied2017](#rif-Blanpied2017)

<a id="inclinazione_laterale_collo"></a>
### Inclinazione laterale del collo

![Inclinazione laterale del collo](figure/inclinazione_laterale_collo.png)

*stretching · seduto · livello 1 · attrezzi: sedia*

Allungare trapezio superiore e scaleni.

1. Seduto, spalle rilassate.
2. Porta l'orecchio verso la spalla senza alzarla.
3. Mantieni l'allungamento e cambia lato.

- **Dosaggio indicativo:** 2 x 5, tenuta 20 s (1-2 volte al giorno)
- **Errori comuni:** Alzare la spalla verso l'orecchio; Ruotare la testa
- **Più difficile:** Mano sulla testa per accompagnare
- **Più facile:** Ampiezza minore
- **Indicato per:** cervicalgia aspecifica; postura da ufficio
- **Riferimenti:** [Blanpied2017](#rif-Blanpied2017)

<a id="stretching_trapezio"></a>
### Allungamento del trapezio superiore

![Allungamento del trapezio superiore](figure/stretching_trapezio.png)

*stretching · seduto · livello 1 · attrezzi: sedia*

Ridurre la tensione del trapezio superiore.

1. Seduto, tieni il bordo della sedia con la mano del lato da allungare.
2. Inclina la testa dal lato opposto e ruotala leggermente in basso.
3. Con l'altra mano accompagna la testa senza tirare.

- **Dosaggio indicativo:** 2 x 3, tenuta 30 s (1-2 volte al giorno)
- **Errori comuni:** Tirare forte con la mano
- **Più difficile:** Tenute più lunghe
- **Più facile:** Senza la mano
- **Indicato per:** cervicalgia aspecifica; cefalea cervicogenica; postura da ufficio
- **Riferimenti:** [Blanpied2017](#rif-Blanpied2017)

<a id="isometria_cervicale"></a>
### Isometria del collo con la mano

![Isometria del collo con la mano](figure/isometria_cervicale.png)

*rinforzo · seduto · livello 1 · attrezzi: sedia*

Rinforzare i muscoli del collo senza movimento.

1. Seduto, appoggia il palmo sulla fronte.
2. Spingi la testa contro la mano senza muoverla (poi dietro e di lato).
3. Spingi al 30-50% della forza, mantieni e rilassa.

- **Dosaggio indicativo:** 1 x 5, tenuta 10 s (1 volta al giorno)
- **Errori comuni:** Trattenere il respiro; Muovere la testa
- **Più difficile:** Contro elastico
- **Più facile:** Forza minore
- **Indicato per:** cervicalgia aspecifica; cefalea cervicogenica
- **Riferimenti:** [Blanpied2017](#rif-Blanpied2017)

## Dorso

<a id="estensione_toracica_sedia"></a>
### Estensione del dorso sullo schienale

![Estensione del dorso sullo schienale](figure/estensione_toracica_sedia.png)

*mobilità · seduto · livello 1 · attrezzi: sedia*

Mobilizzare la colonna dorsale in estensione.

1. Seduto con la schiena contro lo schienale, mani dietro la testa.
2. Piega all'indietro la parte alta della schiena sopra lo schienale.
3. Torna lentamente.

- **Dosaggio indicativo:** 2 x 10, tenuta 3 s (1-2 volte al giorno)
- **Errori comuni:** Inarcare la zona lombare
- **Più difficile:** Con asciugamano arrotolato più in alto
- **Più facile:** Senza mani dietro la testa
- **Indicato per:** postura da ufficio; cervicalgia aspecifica; rigidità dorsale (ipercifosi)
- **Riferimenti:** [Blanpied2017](#rif-Blanpied2017)

<a id="open_book"></a>
### Rotazione del dorso sul fianco (libro aperto)

![Rotazione del dorso sul fianco (libro aperto)](figure/open_book.png)

*mobilità · sul fianco · livello 1 · attrezzi: tappetino, cuscino*

Recuperare la rotazione della colonna dorsale.

1. Sdraiato sul fianco, anche e ginocchia piegate a 90°, braccia distese davanti.
2. Apri il braccio di sopra come un libro, ruotando il busto e seguendo la mano con lo sguardo.
3. Torna lentamente.

- **Dosaggio indicativo:** 2 x 10, tenuta 3 s (1 volta al giorno)
- **Errori comuni:** Staccare le ginocchia
- **Più difficile:** Tenere più a lungo in apertura
- **Più facile:** Ampiezza minore
- **Indicato per:** postura da ufficio; lombalgia aspecifica; rigidità dorsale
- **Riferimenti:** [George2021](#rif-George2021)

## Lombare

<a id="gatto_cammello"></a>
### Gatto-cammello

![Gatto-cammello](figure/gatto_cammello.png)

*mobilità · quadrupedia · livello 1 · attrezzi: tappetino*

Muovere la colonna in flessione ed estensione senza carico.

1. A quattro zampe, mani sotto le spalle e ginocchia sotto le anche.
2. Inarca la schiena verso l'alto abbassando la testa (gatto).
3. Poi abbassa la pancia e alza lo sguardo (cammello).

- **Dosaggio indicativo:** 1 x 10 (1-2 volte al giorno)
- **Errori comuni:** Movimento troppo rapido; Piegare i gomiti
- **Più difficile:** Più lentamente, respirando
- **Più facile:** Da seduto
- **Indicato per:** lombalgia aspecifica; lombalgia cronica; postura da ufficio
- **Riferimenti:** [Hayden2021](#rif-Hayden2021), [George2021](#rif-George2021)

<a id="tilt_pelvico"></a>
### Basculamento del bacino da supino

![Basculamento del bacino da supino](figure/tilt_pelvico.png)

*controllo motorio · supino · livello 1 · attrezzi: tappetino, letto*

Imparare a muovere il bacino e attivare gli addominali profondi.

1. Supino con le ginocchia piegate e i piedi appoggiati.
2. Schiaccia la zona lombare contro il pavimento ruotando il bacino indietro.
3. Mantieni 5 secondi e rilassa.

- **Dosaggio indicativo:** 2 x 10, tenuta 5 s (1-2 volte al giorno)
- **Errori comuni:** Sollevare il bacino; Trattenere il respiro
- **Più difficile:** Con marcia delle gambe
- **Più facile:** Ampiezza minore
- **Indicato per:** lombalgia aspecifica; lombalgia cronica; gravidanza / post partum
- **Riferimenti:** [George2021](#rif-George2021)

<a id="ginocchia_al_petto"></a>
### Ginocchia al petto

![Ginocchia al petto](figure/ginocchia_al_petto.png)

*stretching · supino · livello 1 · attrezzi: tappetino, letto*

Allungare la zona lombare e ridurre la rigidità mattutina.

1. Supino, porta un ginocchio poi l'altro verso il petto.
2. Abbraccia le ginocchia e tirale dolcemente.
3. Mantieni respirando.

- **Dosaggio indicativo:** 2 x 5, tenuta 20 s (1-2 volte al giorno)
- **Errori comuni:** Sollevare la testa
- **Più difficile:** Tenute più lunghe
- **Più facile:** Un ginocchio alla volta
- **Precauzioni:** Dopo protesi d'anca rispettare i limiti di flessione.
- **Indicato per:** lombalgia aspecifica; lombalgia cronica; stenosi lombare
- **Riferimenti:** [George2021](#rif-George2021)

<a id="rotazione_lombare_supino"></a>
### Rotazione delle ginocchia da supino

![Rotazione delle ginocchia da supino](figure/rotazione_lombare_supino.png)

*mobilità · supino · livello 1 · attrezzi: tappetino*

Mobilizzare la colonna lombare in rotazione.

1. Supino con ginocchia piegate e unite, braccia aperte.
2. Lascia cadere le ginocchia da un lato senza staccare le spalle.
3. Torna al centro e vai dall'altro lato.

- **Dosaggio indicativo:** 2 x 10 (1-2 volte al giorno)
- **Errori comuni:** Staccare le spalle
- **Più difficile:** Ampiezza maggiore
- **Più facile:** Ampiezza minore
- **Indicato per:** lombalgia aspecifica; lombalgia cronica
- **Riferimenti:** [George2021](#rif-George2021)

<a id="estensione_da_prono"></a>
### Estensione da prono (press-up)

![Estensione da prono (press-up)](figure/estensione_da_prono.png)

*mobilità · prono · livello 1 · attrezzi: tappetino*

Ridurre il dolore lombare nei pazienti che migliorano con l'estensione.

1. A pancia in giù, mani sotto le spalle.
2. Spingi con le braccia sollevando il busto, il bacino resta appoggiato.
3. Mantieni 2 secondi e scendi.

- **Dosaggio indicativo:** 1 x 10, tenuta 2 s (più volte al giorno)
- **Errori comuni:** Sollevare il bacino; Contrarre i glutei
- **Più difficile:** Tenere più a lungo in alto
- **Più facile:** Appoggio sui gomiti
- **Precauzioni:** Interrompere se il dolore scende nella gamba.
- **Indicato per:** lombalgia aspecifica; lombalgia con preferenza in estensione
- **Riferimenti:** [George2021](#rif-George2021)

<a id="bird_dog"></a>
### Bird dog (braccio e gamba opposti)

![Bird dog (braccio e gamba opposti)](figure/bird_dog.png)

*controllo motorio · quadrupedia · livello 2 · attrezzi: tappetino*

Stabilità del tronco con buona attivazione dei paravertebrali e poco carico sulla colonna.

1. A quattro zampe, schiena neutra.
2. Distendi un braccio in avanti e la gamba opposta indietro, senza ruotare il bacino.
3. Mantieni 5 secondi e cambia lato.

- **Dosaggio indicativo:** 3 x 8, tenuta 5 s (3-5 volte a settimana)
- **Errori comuni:** Ruotare il bacino; Inarcare la schiena
- **Più difficile:** Tenute più lunghe, cerchi con la mano
- **Più facile:** Solo gamba o solo braccio
- **Indicato per:** lombalgia aspecifica; lombalgia cronica; decondizionamento
- **Riferimenti:** [Ekstrom2007](#rif-Ekstrom2007), [Hayden2021](#rif-Hayden2021)

<a id="dead_bug"></a>
### Dead bug

![Dead bug](figure/dead_bug.png)

*controllo motorio · supino · livello 2 · attrezzi: tappetino*

Controllo degli addominali profondi mentre si muovono gli arti.

1. Supino, anche e ginocchia a 90°, braccia verso il soffitto.
2. Distendi lentamente una gamba e il braccio opposto senza inarcare la schiena.
3. Torna e cambia lato.

- **Dosaggio indicativo:** 3 x 8 (3 volte a settimana)
- **Errori comuni:** Inarcare la zona lombare
- **Più difficile:** Gamba più vicina al pavimento
- **Più facile:** Muovere solo le gambe
- **Indicato per:** lombalgia aspecifica; lombalgia cronica; decondizionamento
- **Riferimenti:** [Hayden2021](#rif-Hayden2021)

<a id="ponte_glutei"></a>
### Ponte per i glutei

![Ponte per i glutei](figure/ponte_glutei.png)

*rinforzo · supino · livello 1 · attrezzi: tappetino, letto*

Rinforzare glutei e muscoli della schiena.

1. Supino, ginocchia piegate, piedi appoggiati alla larghezza delle anche.
2. Solleva il bacino fino ad allineare spalle, anche e ginocchia.
3. Mantieni 3 secondi e scendi lentamente.

- **Dosaggio indicativo:** 3 x 12, tenuta 3 s (3-5 volte a settimana)
- **Errori comuni:** Inarcare la schiena; Ginocchia che si aprono o chiudono
- **Più difficile:** Ponte su una gamba
- **Più facile:** Sollevare meno
- **Indicato per:** lombalgia aspecifica; artrosi d'anca; artrosi di ginocchio; dolore femoro-rotuleo; tendinopatia glutea; dopo allettamento / ricovero
- **Riferimenti:** [Ekstrom2007](#rif-Ekstrom2007), [Distefano2009](#rif-Distefano2009)

<a id="plank_laterale_ginocchia"></a>
### Plank laterale sulle ginocchia

![Plank laterale sulle ginocchia](figure/plank_laterale_ginocchia.png)

*rinforzo · sul fianco · livello 2 · attrezzi: tappetino*

Rinforzare il quadrato dei lombi, gli obliqui e il medio gluteo.

1. Sul fianco, appoggiato sull'avambraccio con il gomito sotto la spalla, ginocchia piegate.
2. Solleva il bacino fino ad allineare il corpo.
3. Mantieni e scendi.

- **Dosaggio indicativo:** 3 x 5, tenuta 10 s (3 volte a settimana)
- **Errori comuni:** Bacino che cade indietro; Spalla che sale
- **Più difficile:** Plank laterale sui piedi
- **Più facile:** Tenute più brevi
- **Precauzioni:** Dolore di spalla: ridurre il tempo.
- **Indicato per:** lombalgia aspecifica; lombalgia cronica; tendinopatia glutea
- **Riferimenti:** [Ekstrom2007](#rif-Ekstrom2007)

<a id="curl_up"></a>
### Curl-up (McGill)

![Curl-up (McGill)](figure/curl_up.png)

*rinforzo · supino · livello 2 · attrezzi: tappetino*

Rinforzare gli addominali con poco carico sulla colonna lombare.

1. Supino, una gamba piegata e una distesa, mani sotto la zona lombare.
2. Solleva di pochi centimetri testa e spalle tenendo il collo fermo.
3. Mantieni 8-10 secondi.

- **Dosaggio indicativo:** 3 x 6, tenuta 10 s (3 volte a settimana)
- **Errori comuni:** Piegare il collo; Appiattire la schiena
- **Più difficile:** Tenute più lunghe
- **Più facile:** Solo attivazione senza sollevare
- **Indicato per:** lombalgia cronica; decondizionamento
- **Riferimenti:** [Hayden2021](#rif-Hayden2021)

## Anca

<a id="stretching_ischiocrurali"></a>
### Allungamento dei muscoli posteriori della coscia

![Allungamento dei muscoli posteriori della coscia](figure/stretching_ischiocrurali.png)

*stretching · supino · livello 1 · attrezzi: asciugamano, tappetino*

Allungare gli ischiocrurali.

1. Supino, asciugamano intorno alla pianta del piede.
2. Solleva la gamba tesa tirando l'asciugamano fino a sentire l'allungamento dietro la coscia.
3. Mantieni e cambia gamba.

- **Dosaggio indicativo:** 3 x 1, tenuta 30 s (1 volta al giorno)
- **Errori comuni:** Piegare il ginocchio; Sollevare il bacino
- **Più difficile:** Tenute più lunghe
- **Più facile:** Gamba meno alta
- **Precauzioni:** Se compaiono formicolii nella gamba ridurre l'ampiezza.
- **Indicato per:** lombalgia aspecifica; artrosi di ginocchio; decondizionamento
- **Riferimenti:** [Garber2011](#rif-Garber2011)

<a id="stretching_flessori_anca"></a>
### Allungamento dei flessori dell'anca in ginocchio

![Allungamento dei flessori dell'anca in ginocchio](figure/stretching_flessori_anca.png)

*stretching · in ginocchio · livello 1 · attrezzi: cuscino*

Allungare ileopsoas e retto femorale.

1. In ginocchio su un cuscino, l'altra gamba davanti con il piede appoggiato.
2. Contrai il gluteo e porta il bacino in avanti senza inarcare la schiena.
3. Mantieni e cambia lato.

- **Dosaggio indicativo:** 3 x 1, tenuta 30 s (1 volta al giorno)
- **Errori comuni:** Inarcare la schiena
- **Più difficile:** Braccio in alto
- **Più facile:** Con appoggio alla sedia
- **Indicato per:** lombalgia aspecifica; artrosi d'anca; postura da ufficio
- **Riferimenti:** [Garber2011](#rif-Garber2011)

<a id="clamshell"></a>
### Conchiglia (clamshell)

![Conchiglia (clamshell)](figure/clamshell.png)

*rinforzo · sul fianco · livello 1 · attrezzi: tappetino, elastico*

Rinforzare il medio gluteo e i rotatori esterni dell'anca.

1. Sul fianco, anche a 45° e ginocchia a 90°, piedi uniti.
2. Apri il ginocchio di sopra senza ruotare il bacino indietro.
3. Torna lentamente.

- **Dosaggio indicativo:** 3 x 15 (3-5 volte a settimana)
- **Errori comuni:** Ruotare il bacino indietro; Staccare i piedi
- **Più difficile:** Elastico sopra le ginocchia
- **Più facile:** Ampiezza minore
- **Indicato per:** tendinopatia glutea; artrosi d'anca; dolore femoro-rotuleo; lombalgia aspecifica
- **Riferimenti:** [Distefano2009](#rif-Distefano2009)

<a id="abduzione_anca_fianco"></a>
### Abduzione dell'anca sul fianco

![Abduzione dell'anca sul fianco](figure/abduzione_anca_fianco.png)

*rinforzo · sul fianco · livello 1 · attrezzi: tappetino*

Rinforzare il medio gluteo, uno degli esercizi con maggiore attivazione.

1. Sul fianco, gamba di sotto piegata, gamba di sopra tesa in linea con il corpo.
2. Solleva la gamba tesa con la punta del piede in avanti.
3. Scendi lentamente.

- **Dosaggio indicativo:** 3 x 12 (3-5 volte a settimana)
- **Errori comuni:** Portare la gamba in avanti; Ruotare il bacino
- **Più difficile:** Cavigliera o elastico
- **Più facile:** Ampiezza minore
- **Precauzioni:** Dopo protesi d'anca: solo se concesso, con cuscino tra le gambe all'inizio.
- **Indicato per:** tendinopatia glutea; artrosi d'anca; dolore femoro-rotuleo; post protesi d'anca
- **Riferimenti:** [Distefano2009](#rif-Distefano2009)

<a id="abduzione_anca_in_piedi"></a>
### Abduzione dell'anca in piedi (webcam)

![Abduzione dell'anca in piedi](figure/abduzione_anca_in_piedi.png)

*rinforzo · in piedi · livello 1 · attrezzi: sedia, elastico*

Rinforzare il medio gluteo in carico, con appoggio alla sedia.

1. In piedi, mani sullo schienale di una sedia.
2. Porta la gamba tesa di lato senza inclinare il busto.
3. Torna lentamente.

- **Dosaggio indicativo:** 3 x 10 (3-5 volte a settimana)
- **Errori comuni:** Inclinare il busto; Ruotare il piede in fuori
- **Più difficile:** Elastico alle caviglie
- **Più facile:** Ampiezza minore
- **Indicato per:** artrosi d'anca; post protesi d'anca; tendinopatia glutea; prevenzione delle cadute (anziani)
- **Riferimenti:** [Cibulka2017](#rif-Cibulka2017), [Campbell1997](#rif-Campbell1997)

<a id="estensione_anca_in_piedi"></a>
### Estensione dell'anca in piedi

![Estensione dell'anca in piedi](figure/estensione_anca_in_piedi.png)

*rinforzo · in piedi · livello 1 · attrezzi: sedia, elastico*

Rinforzare il grande gluteo.

1. In piedi con le mani sullo schienale di una sedia.
2. Porta la gamba tesa indietro senza inarcare la schiena.
3. Torna lentamente.

- **Dosaggio indicativo:** 3 x 10 (3-5 volte a settimana)
- **Errori comuni:** Inarcare la schiena; Piegare il busto in avanti
- **Più difficile:** Elastico alle caviglie
- **Più facile:** Ampiezza minore
- **Indicato per:** artrosi d'anca; post protesi d'anca; lombalgia aspecifica; prevenzione delle cadute (anziani)
- **Riferimenti:** [Cibulka2017](#rif-Cibulka2017), [Campbell1997](#rif-Campbell1997)

<a id="ponte_monopodalico"></a>
### Ponte su una gamba

![Ponte su una gamba](figure/ponte_monopodalico.png)

*rinforzo · supino · livello 3 · attrezzi: tappetino*

Rinforzare grande e medio gluteo con carico maggiore.

1. Supino, un piede appoggiato e l'altra gamba distesa in alto.
2. Solleva il bacino spingendo con il tallone, senza farlo cadere di lato.
3. Scendi lentamente.

- **Dosaggio indicativo:** 3 x 10 (3 volte a settimana)
- **Errori comuni:** Bacino che ruota; Inarcare la schiena
- **Più difficile:** Piede su un rialzo
- **Più facile:** Ponte a due gambe
- **Indicato per:** tendinopatia glutea; dolore femoro-rotuleo; lombalgia aspecifica; post ricostruzione LCA (fase avanzata)
- **Riferimenti:** [Distefano2009](#rif-Distefano2009), [Ekstrom2007](#rif-Ekstrom2007)

<a id="stretching_piriforme"></a>
### Allungamento del piriforme (figura 4)

![Allungamento del piriforme (figura 4)](figure/stretching_piriforme.png)

*stretching · supino · livello 1 · attrezzi: tappetino*

Allungare i rotatori esterni dell'anca.

1. Supino, appoggia la caviglia sul ginocchio opposto.
2. Tira verso il petto la coscia della gamba di sotto.
3. Mantieni e cambia lato.

- **Dosaggio indicativo:** 3 x 1, tenuta 30 s (1 volta al giorno)
- **Errori comuni:** Sollevare la testa
- **Più difficile:** Tenute più lunghe
- **Più facile:** Senza tirare, solo il peso della gamba
- **Precauzioni:** Evitare dopo protesi d'anca.
- **Indicato per:** lombalgia aspecifica; dolore gluteo profondo; artrosi d'anca
- **Riferimenti:** [Garber2011](#rif-Garber2011)

<a id="abduzione_anca_supino"></a>
### Abduzione dell'anca da supino (a letto)

![Abduzione dell'anca da supino (a letto)](figure/abduzione_anca_supino.png)

*mobilità · supino · livello 1 · attrezzi: letto*

Mantenere il movimento dell'anca nei primi giorni dopo l'intervento o a letto.

1. Supino con le gambe distese.
2. Fai scivolare la gamba di lato tenendo la rotula verso il soffitto.
3. Torna al centro senza incrociare.

- **Dosaggio indicativo:** 2 x 10 (2-3 volte al giorno)
- **Errori comuni:** Ruotare la gamba; Superare la linea di mezzo al ritorno
- **Più difficile:** Sollevare leggermente il tallone
- **Più facile:** Ampiezza minore
- **Precauzioni:** Dopo protesi d'anca non incrociare le gambe.
- **Indicato per:** post protesi d'anca; dopo allettamento / ricovero; artrosi d'anca
- **Riferimenti:** [Cibulka2017](#rif-Cibulka2017)

<a id="glutei_isometrici"></a>
### Contrazione dei glutei (a letto)

![Contrazione dei glutei (a letto)](figure/glutei_isometrici.png)

*rinforzo · supino · livello 1 · attrezzi: letto*

Mantenere attivi i glutei quando non si può ancora camminare molto.

1. Supino con le gambe distese.
2. Stringi i glutei tra loro, mantieni 5 secondi e rilassa.

- **Dosaggio indicativo:** 3 x 10, tenuta 5 s (2-3 volte al giorno)
- **Errori comuni:** Trattenere il respiro
- **Più difficile:** Ponte
- **Indicato per:** dopo allettamento / ricovero; post protesi d'anca; post protesi di ginocchio
- **Riferimenti:** [Cibulka2017](#rif-Cibulka2017)

## Ginocchio

<a id="contrazione_quadricipite"></a>
### Contrazione del quadricipite (a letto)

![Contrazione del quadricipite (a letto)](figure/contrazione_quadricipite.png)

*rinforzo · supino · livello 1 · attrezzi: letto, asciugamano*

Riattivare il quadricipite e recuperare l'estensione completa.

1. Supino o seduto con le gambe distese, asciugamano arrotolato sotto il ginocchio.
2. Schiaccia il ginocchio contro l'asciugamano contraendo la coscia.
3. Mantieni 5 secondi e rilassa.

- **Dosaggio indicativo:** 3 x 10, tenuta 5 s (2-3 volte al giorno)
- **Errori comuni:** Trattenere il respiro
- **Più difficile:** Sollevamento della gamba tesa
- **Più facile:** Tenute più brevi
- **Indicato per:** post protesi di ginocchio; artrosi di ginocchio; dopo allettamento / ricovero; post ricostruzione LCA (fase avanzata)
- **Riferimenti:** [Fransen2015](#rif-Fransen2015)

<a id="slr"></a>
### Sollevamento della gamba tesa

![Sollevamento della gamba tesa](figure/slr.png)

*rinforzo · supino · livello 1 · attrezzi: letto, tappetino*

Rinforzare il quadricipite senza caricare il ginocchio.

1. Supino, l'altra gamba piegata con il piede appoggiato.
2. Contrai la coscia e solleva la gamba tesa fino all'altezza dell'altro ginocchio.
3. Scendi lentamente.

- **Dosaggio indicativo:** 3 x 10, tenuta 2 s (1 volta al giorno)
- **Errori comuni:** Piegare il ginocchio durante la salita
- **Più difficile:** Cavigliera
- **Più facile:** Contrazione del quadricipite
- **Indicato per:** post protesi di ginocchio; artrosi di ginocchio; dolore femoro-rotuleo; dopo allettamento / ricovero; post ricostruzione LCA (fase avanzata)
- **Riferimenti:** [Fransen2015](#rif-Fransen2015)

<a id="scivolamento_tallone"></a>
### Scivolamento del tallone (a letto)

![Scivolamento del tallone (a letto)](figure/scivolamento_tallone.png)

*mobilità · supino · livello 1 · attrezzi: letto, asciugamano*

Recuperare la flessione del ginocchio.

1. Supino con le gambe distese, eventualmente un sacchetto liscio sotto il tallone.
2. Fai scivolare il tallone verso il gluteo piegando il ginocchio.
3. Mantieni e torna disteso.

- **Dosaggio indicativo:** 2 x 10, tenuta 5 s (2-3 volte al giorno)
- **Errori comuni:** Sollevare il bacino
- **Più difficile:** Aiutarsi con un asciugamano intorno al piede
- **Più facile:** Ampiezza minore
- **Indicato per:** post protesi di ginocchio; artrosi di ginocchio; dopo allettamento / ricovero; post ricostruzione LCA (fase avanzata)
- **Riferimenti:** [Fransen2015](#rif-Fransen2015)

<a id="estensione_arco_corto"></a>
### Estensione del ginocchio su rullo

![Estensione del ginocchio su rullo](figure/estensione_arco_corto.png)

*rinforzo · supino · livello 1 · attrezzi: letto, asciugamano*

Rinforzare il quadricipite nell'ultimo tratto di estensione.

1. Supino, asciugamano arrotolato (o rullo) sotto il ginocchio.
2. Solleva il piede distendendo del tutto il ginocchio.
3. Mantieni 3 secondi e scendi.

- **Dosaggio indicativo:** 3 x 12, tenuta 3 s (1-2 volte al giorno)
- **Errori comuni:** Sollevare la coscia dal rullo
- **Più difficile:** Cavigliera
- **Più facile:** Senza tenuta
- **Indicato per:** post protesi di ginocchio; artrosi di ginocchio; dolore femoro-rotuleo; dopo allettamento / ricovero
- **Riferimenti:** [Fransen2015](#rif-Fransen2015)

<a id="estensione_ginocchio_seduto"></a>
### Estensione del ginocchio da seduto (webcam)

![Estensione del ginocchio da seduto](figure/estensione_ginocchio_seduto.png)

*rinforzo · seduto · livello 1 · attrezzi: sedia, elastico*

Rinforzare il quadricipite. Il programma lo conta e lo corregge con la webcam.

1. Seduto con la schiena appoggiata.
2. Distendi il ginocchio fino a tenere la gamba dritta, tieni un secondo.
3. Torna giù lentamente.

- **Dosaggio indicativo:** 3 x 10, tenuta 1 s (3-5 volte a settimana)
- **Errori comuni:** Sollevare la coscia dalla sedia; Inclinarsi indietro
- **Più difficile:** Cavigliera o elastico
- **Più facile:** Ampiezza minore
- **Indicato per:** artrosi di ginocchio; post protesi di ginocchio; dolore femoro-rotuleo; decondizionamento
- **Riferimenti:** [Fransen2015](#rif-Fransen2015), [Bannuru2019](#rif-Bannuru2019)

<a id="tke_elastico"></a>
### Estensione terminale del ginocchio con elastico

![Estensione terminale del ginocchio con elastico](figure/tke_elastico.png)

*rinforzo · in piedi · livello 2 · attrezzi: elastico*

Rinforzare il quadricipite nell'estensione completa in carico.

1. Elastico fissato davanti all'altezza del ginocchio, passato dietro il ginocchio.
2. Partendo con il ginocchio un po' piegato, distendilo tirando l'elastico.
3. Torna lentamente.

- **Dosaggio indicativo:** 3 x 15, tenuta 2 s (3-5 volte a settimana)
- **Errori comuni:** Spostare il bacino indietro
- **Più difficile:** Elastico più duro
- **Più facile:** Elastico leggero
- **Indicato per:** dolore femoro-rotuleo; post ricostruzione LCA (fase avanzata); post protesi di ginocchio; artrosi di ginocchio
- **Riferimenti:** [Willy2019](#rif-Willy2019)

<a id="alzarsi_sedia"></a>
### Alzarsi e sedersi dalla sedia (webcam)

![Alzarsi e sedersi dalla sedia](figure/alzarsi_sedia.png)

*rinforzo · seduto · livello 1 · attrezzi: sedia*

Rinforzare quadricipite e glutei con un gesto di tutti i giorni (anche come test 30 s).

1. Seduto su una sedia stabile senza braccioli, piedi alla larghezza delle anche, braccia incrociate sul petto.
2. Porta il busto in avanti e alzati del tutto.
3. Siediti piano, controllando la discesa.

- **Dosaggio indicativo:** 3 x 10 (3-5 volte a settimana)
- **Errori comuni:** Ginocchia che si avvicinano; Usare le mani; Lasciarsi cadere sulla sedia
- **Più difficile:** Sedia più bassa, discesa in 3 secondi
- **Più facile:** Sedia più alta o aiuto delle mani
- **Precauzioni:** Sedia appoggiata al muro.
- **Indicato per:** artrosi di ginocchio; artrosi d'anca; prevenzione delle cadute (anziani); decondizionamento; post protesi di ginocchio; post protesi d'anca
- **Riferimenti:** [Campbell1997](#rif-Campbell1997), [Sherrington2019](#rif-Sherrington2019), [Bannuru2019](#rif-Bannuru2019)

<a id="squat"></a>
### Squat (webcam)

![Squat](figure/squat.png)

*rinforzo · in piedi · livello 2 · attrezzi: corpo libero, sedia*

Rinforzare cosce e glutei. Il programma lo conta e lo corregge con la webcam.

1. Piedi alla larghezza delle spalle.
2. Scendi lentamente come per sederti, con il busto dritto.
3. Risali spingendo con i talloni.

- **Dosaggio indicativo:** 3 x 10 (3 volte a settimana)
- **Errori comuni:** Ginocchia verso l'interno; Busto troppo inclinato; Talloni che si staccano
- **Più difficile:** Più profondo, con peso
- **Più facile:** Mini squat o squat verso la sedia
- **Indicato per:** artrosi di ginocchio; dolore femoro-rotuleo; post ricostruzione LCA (fase avanzata); decondizionamento
- **Riferimenti:** [Willy2019](#rif-Willy2019), [Fransen2015](#rif-Fransen2015)

<a id="wall_sit"></a>
### Squat isometrico al muro

![Squat isometrico al muro](figure/wall_sit.png)

*rinforzo · in piedi · livello 2 · attrezzi: muro*

Rinforzare il quadricipite senza movimento (utile anche contro il dolore tendineo).

1. Schiena appoggiata al muro, piedi un passo avanti.
2. Scivola giù fino a piegare le ginocchia di 45-60°.
3. Mantieni.

- **Dosaggio indicativo:** 5 x 1, tenuta 30 s (3-5 volte a settimana)
- **Errori comuni:** Ginocchia oltre le punte; Ginocchia verso l'interno
- **Più difficile:** Più in basso, tenute più lunghe
- **Più facile:** Piegare meno
- **Indicato per:** dolore femoro-rotuleo; artrosi di ginocchio; tendinopatia rotulea
- **Riferimenti:** [Willy2019](#rif-Willy2019)

<a id="step_up"></a>
### Salita sul gradino

![Salita sul gradino](figure/step_up.png)

*rinforzo · in piedi · livello 2 · attrezzi: gradino*

Rinforzare quadricipite e glutei in un gesto funzionale (salire le scale).

1. Di fronte al primo gradino delle scale, tieni il corrimano se serve.
2. Appoggia un piede e sali spingendo con quella gamba.
3. Scendi lentamente con l'altra.

- **Dosaggio indicativo:** 3 x 10 (3 volte a settimana)
- **Errori comuni:** Ginocchio verso l'interno; Spingere con la gamba di sotto
- **Più difficile:** Gradino più alto
- **Più facile:** Gradino più basso
- **Precauzioni:** Usare il corrimano se l'equilibrio è incerto.
- **Indicato per:** dolore femoro-rotuleo; artrosi di ginocchio; post ricostruzione LCA (fase avanzata); prevenzione delle cadute (anziani)
- **Riferimenti:** [Willy2019](#rif-Willy2019), [Sherrington2019](#rif-Sherrington2019)

<a id="affondo"></a>
### Affondo

![Affondo](figure/affondo.png)

*rinforzo · in piedi · livello 3 · attrezzi: corpo libero*

Rinforzare cosce e glutei e il controllo su una gamba.

1. In piedi, fai un passo avanti.
2. Scendi piegando entrambe le ginocchia, busto dritto.
3. Risali e torna al centro.

- **Dosaggio indicativo:** 3 x 8 (3 volte a settimana)
- **Errori comuni:** Ginocchio davanti verso l'interno; Busto inclinato
- **Più difficile:** Con peso, affondo camminato
- **Più facile:** Affondo statico più corto
- **Indicato per:** post ricostruzione LCA (fase avanzata); dolore femoro-rotuleo; decondizionamento
- **Riferimenti:** [Willy2019](#rif-Willy2019)

<a id="flessione_ginocchio_in_piedi"></a>
### Flessione del ginocchio in piedi

![Flessione del ginocchio in piedi](figure/flessione_ginocchio_in_piedi.png)

*rinforzo · in piedi · livello 1 · attrezzi: sedia, elastico*

Rinforzare i flessori del ginocchio e recuperare la flessione.

1. In piedi con le mani sullo schienale di una sedia.
2. Piega il ginocchio portando il tallone verso il gluteo.
3. Scendi lentamente.

- **Dosaggio indicativo:** 3 x 10 (3-5 volte a settimana)
- **Errori comuni:** Portare la coscia in avanti
- **Più difficile:** Cavigliera
- **Più facile:** Ampiezza minore
- **Indicato per:** post protesi di ginocchio; artrosi di ginocchio; post ricostruzione LCA (fase avanzata); prevenzione delle cadute (anziani)
- **Riferimenti:** [Campbell1997](#rif-Campbell1997)

<a id="stretching_quadricipite"></a>
### Allungamento del quadricipite in piedi

![Allungamento del quadricipite in piedi](figure/stretching_quadricipite.png)

*stretching · in piedi · livello 1 · attrezzi: muro*

Allungare il quadricipite.

1. In piedi, una mano al muro.
2. Afferra la caviglia e porta il tallone verso il gluteo, ginocchia vicine.
3. Mantieni e cambia lato.

- **Dosaggio indicativo:** 3 x 1, tenuta 30 s (1 volta al giorno)
- **Errori comuni:** Inarcare la schiena
- **Più difficile:** Spingere il bacino in avanti
- **Più facile:** Da prono con asciugamano
- **Indicato per:** dolore femoro-rotuleo; lombalgia aspecifica; decondizionamento
- **Riferimenti:** [Garber2011](#rif-Garber2011)

## Caviglia

<a id="pompa_caviglia"></a>
### Pompa della caviglia (a letto)

![Pompa della caviglia (a letto)](figure/pompa_caviglia.png)

*mobilità · supino · livello 1 · attrezzi: letto*

Mantenere la circolazione e il movimento della caviglia.

1. Supino o seduto con le gambe distese.
2. Porta le punte dei piedi verso di te, poi spingile lontano.
3. Ripeti con ritmo.

- **Dosaggio indicativo:** 3 x 20 (ogni ora da sveglio dopo un intervento)
- **Più difficile:** Contro elastico
- **Indicato per:** dopo allettamento / ricovero; post protesi di ginocchio; post protesi d'anca; distorsione di caviglia; prevenzione della trombosi (dopo intervento)
- **Riferimenti:** [Martin2021](#rif-Martin2021)

<a id="alfabeto_caviglia"></a>
### Alfabeto con la caviglia

![Alfabeto con la caviglia](figure/alfabeto_caviglia.png)

*mobilità · seduto · livello 1 · attrezzi: sedia*

Recuperare il movimento della caviglia in tutte le direzioni.

1. Seduto con la gamba distesa o accavallata.
2. Disegna con l'alluce le lettere dell'alfabeto, muovendo solo la caviglia.

- **Dosaggio indicativo:** 2 x 1 (2 volte al giorno)
- **Errori comuni:** Muovere tutta la gamba
- **Più difficile:** Lettere più grandi
- **Indicato per:** distorsione di caviglia; rigidità di caviglia
- **Riferimenti:** [Martin2021](#rif-Martin2021)

<a id="sollevamento_talloni"></a>
### Sollevamento sui talloni (polpacci)

![Sollevamento sui talloni (polpacci)](figure/sollevamento_talloni.png)

*rinforzo · in piedi · livello 1 · attrezzi: sedia*

Rinforzare i polpacci, importanti per il cammino e l'equilibrio.

1. In piedi con le mani sullo schienale di una sedia.
2. Sali sulle punte il più in alto possibile.
3. Scendi lentamente in 3 secondi.

- **Dosaggio indicativo:** 3 x 15 (3-5 volte a settimana)
- **Errori comuni:** Spostare il peso sulle dita esterne
- **Più difficile:** Su una gamba sola, sul gradino
- **Più facile:** Da seduto
- **Indicato per:** distorsione di caviglia; tendinopatia achillea; prevenzione delle cadute (anziani); artrosi di ginocchio
- **Riferimenti:** [Campbell1997](#rif-Campbell1997), [Martin2021](#rif-Martin2021)

<a id="eccentrico_achilleo"></a>
### Discesa del tallone dal gradino (Alfredson)

![Discesa del tallone dal gradino (Alfredson)](figure/eccentrico_achilleo.png)

*rinforzo · in piedi · livello 3 · attrezzi: gradino*

Carico eccentrico del tendine d'Achille, protocollo di riferimento per la tendinopatia.

1. In punta di piedi sul bordo di un gradino, tieniti al corrimano.
2. Sposta il peso su una gamba e scendi lentamente con il tallone sotto il gradino.
3. Risali aiutandoti con l'altra gamba.

- **Dosaggio indicativo:** 3 x 15 (2 volte al giorno per 12 settimane)
- **Errori comuni:** Scendere velocemente
- **Più difficile:** Con zaino pesante; anche a ginocchio piegato
- **Più facile:** Su due gambe
- **Precauzioni:** Un dolore moderato durante l'esercizio è accettato nel protocollo originale.
- **Indicato per:** tendinopatia achillea
- **Riferimenti:** [Alfredson1998](#rif-Alfredson1998)

<a id="stretching_polpaccio"></a>
### Allungamento del polpaccio al muro

![Allungamento del polpaccio al muro](figure/stretching_polpaccio.png)

*stretching · in piedi · livello 1 · attrezzi: muro*

Allungare gastrocnemio e soleo.

1. Mani al muro, una gamba avanti piegata e l'altra indietro tesa.
2. Tallone posteriore a terra, porta il bacino verso il muro.
3. Mantieni; ripeti con il ginocchio posteriore piegato per il soleo.

- **Dosaggio indicativo:** 3 x 1, tenuta 30 s (1-2 volte al giorno)
- **Errori comuni:** Staccare il tallone; Piede ruotato in fuori
- **Più difficile:** Tenute più lunghe
- **Più facile:** Passo più corto
- **Indicato per:** tendinopatia achillea; fascite plantare; distorsione di caviglia; rigidità di caviglia
- **Riferimenti:** [Martin2021](#rif-Martin2021), [Garber2011](#rif-Garber2011)

<a id="elastico_flessione_plantare"></a>
### Spinta del piede contro l'elastico

![Spinta del piede contro l'elastico](figure/elastico_flessione_plantare.png)

*rinforzo · seduto · livello 1 · attrezzi: elastico, tappetino*

Rinforzare i flessori plantari.

1. Seduto con la gamba distesa, elastico intorno alla pianta del piede, capi in mano.
2. Spingi la punta del piede in avanti contro l'elastico.
3. Torna lentamente.

- **Dosaggio indicativo:** 3 x 15 (1 volta al giorno)
- **Errori comuni:** Piegare il ginocchio
- **Più difficile:** Elastico più duro
- **Più facile:** Elastico leggero
- **Indicato per:** distorsione di caviglia; tendinopatia achillea; dopo allettamento / ricovero
- **Riferimenti:** [Martin2021](#rif-Martin2021)

<a id="elastico_eversione"></a>
### Eversione della caviglia con elastico

![Eversione della caviglia con elastico](figure/elastico_eversione.png)

*rinforzo · seduto · livello 1 · attrezzi: elastico, sedia*

Rinforzare i peronieri, importanti contro le distorsioni ripetute.

1. Seduto, elastico intorno ai due avampiedi.
2. Tieni fermo un piede e ruota l'altro verso l'esterno contro l'elastico.
3. Torna lentamente.

- **Dosaggio indicativo:** 3 x 15 (1 volta al giorno)
- **Errori comuni:** Muovere il ginocchio invece della caviglia
- **Più difficile:** Elastico più duro
- **Più facile:** Senza elastico
- **Indicato per:** distorsione di caviglia
- **Riferimenti:** [Martin2021](#rif-Martin2021), [Doherty2017](#rif-Doherty2017)

## Piede

<a id="raccolta_asciugamano"></a>
### Raccogliere l'asciugamano con le dita

![Raccogliere l'asciugamano con le dita](figure/raccolta_asciugamano.png)

*rinforzo · seduto · livello 1 · attrezzi: asciugamano, sedia*

Rinforzare i muscoli intrinseci del piede.

1. Seduto, piede nudo su un asciugamano steso a terra.
2. Arriccia le dita per tirare l'asciugamano verso di te, senza alzare il tallone.

- **Dosaggio indicativo:** 3 x 10 (1 volta al giorno)
- **Errori comuni:** Alzare il tallone
- **Più difficile:** Peso sull'asciugamano
- **Indicato per:** fascite plantare; piede piatto; distorsione di caviglia
- **Riferimenti:** [Rathleff2015](#rif-Rathleff2015)

<a id="sollevamento_tallone_fascia"></a>
### Sollevamento del tallone con dita in estensione

![Sollevamento del tallone con dita in estensione](figure/sollevamento_tallone_fascia.png)

*rinforzo · in piedi · livello 3 · attrezzi: gradino, asciugamano*

Carico progressivo della fascia plantare (protocollo di Rathleff).

1. Su una gamba, asciugamano arrotolato sotto le dita per tenerle sollevate.
2. Sali sulla punta in 3 secondi, resta 2 secondi, scendi in 3 secondi.

- **Dosaggio indicativo:** 3 x 12, tenuta 2 s (a giorni alterni)
- **Errori comuni:** Movimento veloce
- **Più difficile:** Zaino con libri
- **Più facile:** Su due gambe
- **Indicato per:** fascite plantare
- **Riferimenti:** [Rathleff2015](#rif-Rathleff2015)

## Equilibrio

<a id="stazione_monopodalica"></a>
### Stare in equilibrio su una gamba

![Stare in equilibrio su una gamba](figure/stazione_monopodalica.png)

*equilibrio · in piedi · livello 1 · attrezzi: sedia*

Allenare l'equilibrio statico e i muscoli della caviglia.

1. In piedi accanto allo schienale di una sedia, tieniti con una mano.
2. Solleva un piede e resta in equilibrio.
3. Quando ci riesci, lascia la mano.

- **Dosaggio indicativo:** 3 x 1, tenuta 30 s (1 volta al giorno)
- **Errori comuni:** Inclinare il busto
- **Più difficile:** Senza mani, occhi chiusi, su cuscino
- **Più facile:** Con due mani alla sedia
- **Precauzioni:** Sempre vicino a un appoggio sicuro.
- **Indicato per:** prevenzione delle cadute (anziani); deficit di equilibrio; distorsione di caviglia; post ricostruzione LCA (fase avanzata)
- **Riferimenti:** [Campbell1997](#rif-Campbell1997), [Sherrington2019](#rif-Sherrington2019), [Doherty2017](#rif-Doherty2017)

<a id="tandem_stance"></a>
### Piedi in fila (tandem)

![Piedi in fila (tandem)](figure/tandem_stance.png)

*equilibrio · in piedi · livello 1 · attrezzi: sedia, muro*

Allenare l'equilibrio con base d'appoggio stretta.

1. Vicino a un appoggio, metti un piede davanti all'altro, tallone contro la punta.
2. Resta in equilibrio guardando avanti.

- **Dosaggio indicativo:** 3 x 1, tenuta 10 s (1 volta al giorno)
- **Errori comuni:** Guardare i piedi
- **Più difficile:** Senza appoggio, occhi chiusi
- **Più facile:** Piedi solo sfalsati (semi-tandem)
- **Indicato per:** prevenzione delle cadute (anziani); deficit di equilibrio
- **Riferimenti:** [Campbell1997](#rif-Campbell1997), [Sherrington2019](#rif-Sherrington2019)

<a id="tandem_walk"></a>
### Camminare in fila (tallone-punta)

![Camminare in fila (tallone-punta)](figure/tandem_walk.png)

*equilibrio · in piedi · livello 2 · attrezzi: muro*

Allenare l'equilibrio dinamico.

1. Vicino a un muro o a un piano di lavoro.
2. Cammina in avanti mettendo il tallone subito davanti alla punta dell'altro piede.
3. Fai 10 passi, girati e torna.

- **Dosaggio indicativo:** 2 x 10 (1 volta al giorno)
- **Errori comuni:** Guardare i piedi; Andare veloce
- **Più difficile:** Senza appoggio, all'indietro
- **Più facile:** Passi semi-tandem
- **Indicato per:** prevenzione delle cadute (anziani); deficit di equilibrio
- **Riferimenti:** [Campbell1997](#rif-Campbell1997)

<a id="cammino_talloni"></a>
### Camminare sui talloni

![Camminare sui talloni](figure/cammino_talloni.png)

*equilibrio · in piedi · livello 1 · attrezzi: muro*

Rinforzare i muscoli anteriori della gamba e l'equilibrio.

1. Vicino a un appoggio, solleva le punte dei piedi.
2. Cammina sui talloni per 10 passi.

- **Dosaggio indicativo:** 2 x 10 (1 volta al giorno)
- **Errori comuni:** Piegarsi in avanti
- **Più difficile:** Senza appoggio
- **Più facile:** Sul posto
- **Indicato per:** prevenzione delle cadute (anziani); deficit di equilibrio; distorsione di caviglia
- **Riferimenti:** [Campbell1997](#rif-Campbell1997)

<a id="cammino_punte"></a>
### Camminare sulle punte

![Camminare sulle punte](figure/cammino_punte.png)

*equilibrio · in piedi · livello 1 · attrezzi: muro*

Rinforzare i polpacci e l'equilibrio.

1. Vicino a un appoggio, sali sulle punte.
2. Cammina sulle punte per 10 passi.

- **Dosaggio indicativo:** 2 x 10 (1 volta al giorno)
- **Errori comuni:** Scendere con i talloni
- **Più difficile:** Senza appoggio
- **Più facile:** Sul posto
- **Indicato per:** prevenzione delle cadute (anziani); deficit di equilibrio
- **Riferimenti:** [Campbell1997](#rif-Campbell1997)

<a id="cammino_laterale"></a>
### Camminare di lato

![Camminare di lato](figure/cammino_laterale.png)

*equilibrio · in piedi · livello 1 · attrezzi: elastico, muro*

Allenare l'equilibrio laterale e il medio gluteo.

1. Ginocchia leggermente piegate, piedi in avanti.
2. Fai 10 passi di lato, poi torna dall'altra parte.

- **Dosaggio indicativo:** 2 x 10 (1 volta al giorno)
- **Errori comuni:** Incrociare i piedi; Inclinare il busto
- **Più difficile:** Elastico sopra le ginocchia
- **Più facile:** Passi più corti
- **Indicato per:** prevenzione delle cadute (anziani); deficit di equilibrio; tendinopatia glutea; artrosi d'anca
- **Riferimenti:** [Campbell1997](#rif-Campbell1997), [Distefano2009](#rif-Distefano2009)

<a id="marcia_sul_posto"></a>
### Marcia sul posto (webcam)

![Marcia sul posto](figure/marcia_sul_posto.png)

*equilibrio · in piedi · livello 1 · attrezzi: sedia*

Allenare l'equilibrio dinamico e i flessori dell'anca.

1. In piedi, vicino a un appoggio.
2. Solleva un ginocchio alla volta come per marciare, con ritmo.

- **Dosaggio indicativo:** 3 x 20 (1 volta al giorno)
- **Errori comuni:** Inclinare il busto indietro
- **Più difficile:** Ginocchia più alte, senza appoggio
- **Più facile:** Da seduto
- **Indicato per:** prevenzione delle cadute (anziani); deficit di equilibrio; decondizionamento; dopo allettamento / ricovero
- **Riferimenti:** [Campbell1997](#rif-Campbell1997)

<a id="cammino_indietro"></a>
### Camminare all'indietro

![Camminare all'indietro](figure/cammino_indietro.png)

*equilibrio · in piedi · livello 2 · attrezzi: muro*

Allenare l'equilibrio e la coordinazione.

1. Vicino a un piano di lavoro, cammina all'indietro per 10 passi.
2. Girati e ripeti.

- **Dosaggio indicativo:** 2 x 10 (1 volta al giorno)
- **Errori comuni:** Guardare indietro girando il busto
- **Più difficile:** Senza appoggio
- **Più facile:** Passi più corti
- **Precauzioni:** Spazio libero da ostacoli.
- **Indicato per:** prevenzione delle cadute (anziani); deficit di equilibrio
- **Riferimenti:** [Campbell1997](#rif-Campbell1997)

<a id="equilibrio_cuscino"></a>
### Equilibrio su cuscino

![Equilibrio su cuscino](figure/equilibrio_cuscino.png)

*equilibrio · in piedi · livello 3 · attrezzi: cuscino, sedia*

Allenare la propriocezione della caviglia su una superficie instabile.

1. In piedi su un cuscino, vicino a un appoggio.
2. Resta in equilibrio su due piedi, poi su uno.
3. Prova anche a occhi chiusi.

- **Dosaggio indicativo:** 3 x 1, tenuta 30 s (1 volta al giorno)
- **Errori comuni:** Bloccare il ginocchio
- **Più difficile:** Una gamba, occhi chiusi, lanciare una palla
- **Più facile:** Su due gambe sul pavimento
- **Precauzioni:** Sempre con un appoggio vicino.
- **Indicato per:** distorsione di caviglia; post ricostruzione LCA (fase avanzata); deficit di equilibrio
- **Riferimenti:** [Doherty2017](#rif-Doherty2017), [Martin2021](#rif-Martin2021)

<a id="raggiungimento_avanti"></a>
### Raggiungere in avanti

![Raggiungere in avanti](figure/raggiungimento_avanti.png)

*equilibrio · in piedi · livello 1 · attrezzi: muro*

Allenare il controllo dell'equilibrio spostando il peso in avanti.

1. In piedi di fianco a un muro, braccia in avanti.
2. Allunga le braccia in avanti il più possibile senza muovere i piedi.
3. Torna dritto.

- **Dosaggio indicativo:** 2 x 10 (1 volta al giorno)
- **Errori comuni:** Alzare i talloni
- **Più difficile:** Raggiungere anche di lato
- **Più facile:** Mano al muro
- **Indicato per:** prevenzione delle cadute (anziani); deficit di equilibrio
- **Riferimenti:** [Sherrington2019](#rif-Sherrington2019)

## Gomito

<a id="flessione_gomito_bottiglia"></a>
### Flessione del gomito con bottiglia

![Flessione del gomito con bottiglia](figure/flessione_gomito_bottiglia.png)

*rinforzo · in piedi · livello 1 · attrezzi: bottiglia/peso, elastico*

Rinforzare i flessori del gomito.

1. Braccio lungo il fianco, bottiglia in mano, palmo in avanti.
2. Piega il gomito portando la mano verso la spalla.
3. Scendi lentamente.

- **Dosaggio indicativo:** 3 x 12 (3 volte a settimana)
- **Errori comuni:** Dondolare il busto; Portare il gomito in avanti
- **Più difficile:** Peso maggiore
- **Più facile:** Senza peso
- **Indicato per:** decondizionamento; rigidità di polso e mano dopo frattura o immobilizzazione; post-operatorio di spalla (fase di rinforzo, su indicazione del chirurgo)
- **Riferimenti:** [Garber2011](#rif-Garber2011)

<a id="estensione_gomito_sopra_testa"></a>
### Estensione del gomito sopra la testa

![Estensione del gomito sopra la testa](figure/estensione_gomito_sopra_testa.png)

*rinforzo · seduto · livello 2 · attrezzi: bottiglia/peso, sedia*

Rinforzare il tricipite.

1. Seduto, braccio in alto con il gomito piegato e la bottiglia dietro la testa.
2. Distendi il gomito verso il soffitto.
3. Scendi lentamente.

- **Dosaggio indicativo:** 3 x 12 (3 volte a settimana)
- **Errori comuni:** Gomito che si apre di lato; Inarcare la schiena
- **Più difficile:** Peso maggiore
- **Più facile:** Da supino
- **Precauzioni:** Evitare con dolore di spalla in elevazione.
- **Indicato per:** decondizionamento
- **Riferimenti:** [Garber2011](#rif-Garber2011)

<a id="prono_supinazione"></a>
### Prono-supinazione con martello

![Prono-supinazione con martello](figure/prono_supinazione.png)

*mobilità · seduto · livello 1 · attrezzi: bottiglia/peso, tavolo, sedia*

Recuperare e rinforzare la rotazione dell'avambraccio.

1. Seduto, avambraccio appoggiato sul tavolo con il polso fuori dal bordo.
2. Impugna un martello (o una bottiglia) e ruota il palmo in alto e in basso lentamente.

- **Dosaggio indicativo:** 3 x 10 (1 volta al giorno)
- **Errori comuni:** Muovere la spalla
- **Più difficile:** Impugnare più lontano dal peso
- **Più facile:** Senza peso
- **Indicato per:** rigidità di polso e mano dopo frattura o immobilizzazione; epicondilalgia laterale (gomito del tennista); rigidità di gomito
- **Riferimenti:** [Garber2011](#rif-Garber2011)

<a id="eccentrico_estensori_polso"></a>
### Estensori del polso in eccentrico

![Estensori del polso in eccentrico](figure/eccentrico_estensori_polso.png)

*rinforzo · seduto · livello 2 · attrezzi: bottiglia/peso, tavolo, sedia*

Carico eccentrico degli estensori del polso per l'epicondilalgia.

1. Seduto, avambraccio sul tavolo con il palmo in giù e il polso fuori dal bordo.
2. Con l'altra mano porta il polso in alto, poi lascia scendere lentamente in 4 secondi con il solo braccio dolente.

- **Dosaggio indicativo:** 3 x 15 (1 volta al giorno)
- **Errori comuni:** Scendere veloce
- **Più difficile:** Bottiglia più pesante
- **Più facile:** Senza peso
- **Precauzioni:** Un dolore lieve è accettabile.
- **Indicato per:** epicondilalgia laterale (gomito del tennista)
- **Riferimenti:** [Tyler2010](#rif-Tyler2010)

## Polso

<a id="flessione_polso_bottiglia"></a>
### Flessione del polso con bottiglia

![Flessione del polso con bottiglia](figure/flessione_polso_bottiglia.png)

*rinforzo · seduto · livello 1 · attrezzi: bottiglia/peso, tavolo, sedia*

Rinforzare i flessori del polso.

1. Seduto, avambraccio sul tavolo con il palmo in alto e il polso fuori dal bordo.
2. Piega il polso verso l'alto e scendi lentamente.

- **Dosaggio indicativo:** 3 x 15 (1 volta al giorno)
- **Errori comuni:** Sollevare l'avambraccio
- **Più difficile:** Peso maggiore
- **Più facile:** Senza peso
- **Indicato per:** rigidità di polso e mano dopo frattura o immobilizzazione; epicondilalgia mediale (gomito del golfista)
- **Riferimenti:** [Garber2011](#rif-Garber2011)

## Mano

<a id="tendon_gliding"></a>
### Scivolamento dei tendini della mano

*mobilità · seduto · livello 1 · attrezzi: corpo libero*

Far scorrere i tendini flessori e ridurre la rigidità delle dita.

1. Parti con la mano aperta e le dita dritte.
2. Passa in sequenza: pugno a uncino, pugno completo, dita a 'tavola', pugno dritto.
3. Tieni ogni posizione 3 secondi.

- **Dosaggio indicativo:** 2 x 10, tenuta 3 s (2-3 volte al giorno)
- **Errori comuni:** Movimenti bruschi
- **Indicato per:** rigidità di polso e mano dopo frattura o immobilizzazione; artrosi della mano; dopo intervento alla mano (su indicazione)
- **Riferimenti:** [Wehbe1987](#rif-Wehbe1987)

<a id="presa_pallina"></a>
### Stringere la pallina

![Stringere la pallina](figure/presa_pallina.png)

*rinforzo · seduto · livello 1 · attrezzi: palla, sedia*

Rinforzare la presa.

1. Tieni una pallina morbida (o un asciugamano arrotolato) nel palmo.
2. Stringi per 3-5 secondi e rilascia.

- **Dosaggio indicativo:** 3 x 10, tenuta 3 s (1 volta al giorno)
- **Errori comuni:** Piegare il polso
- **Più difficile:** Pallina più dura
- **Più facile:** Pallina più morbida
- **Precauzioni:** Nell'artrosi della mano evitare prese forti e prolungate.
- **Indicato per:** rigidità di polso e mano dopo frattura o immobilizzazione; artrosi della mano; epicondilalgia laterale (gomito del tennista)
- **Riferimenti:** [Garber2011](#rif-Garber2011)

<a id="apertura_dita_elastico"></a>
### Apertura delle dita con elastico

*rinforzo · seduto · livello 1 · attrezzi: elastico*

Rinforzare gli estensori delle dita, utile per equilibrare la presa.

1. Metti un elastico per capelli intorno alle dita unite.
2. Apri le dita contro l'elastico e torna lentamente.

- **Dosaggio indicativo:** 3 x 15 (1 volta al giorno)
- **Più difficile:** Due elastici
- **Indicato per:** artrosi della mano; rigidità di polso e mano dopo frattura o immobilizzazione
- **Riferimenti:** [Garber2011](#rif-Garber2011)

## Generale

<a id="respirazione_diaframmatica"></a>
### Respirazione diaframmatica

![Respirazione diaframmatica](figure/respirazione_diaframmatica.png)

*controllo motorio · supino · livello 1 · attrezzi: letto, cuscino*

Rilassare e coordinare il respiro; utile prima e dopo gli esercizi.

1. Supino con le ginocchia piegate, una mano sulla pancia.
2. Inspira dal naso gonfiando la pancia, espira lentamente dalla bocca.

- **Dosaggio indicativo:** 1 x 10 (1-2 volte al giorno)
- **Errori comuni:** Sollevare le spalle inspirando
- **Più difficile:** Da seduto
- **Indicato per:** dopo allettamento / ricovero; lombalgia cronica; cervicalgia aspecifica; ansia e tensione muscolare
- **Riferimenti:** [George2021](#rif-George2021)

## Riferimenti

- <a id="rif-AAOS_spalla"></a>**AAOS_spalla**: American Academy of Orthopaedic Surgeons (OrthoInfo). Rotator Cuff and Shoulder Conditioning Program (programma di esercizi a casa). [link](https://orthoinfo.aaos.org/en/recovery/rotator-cuff-and-shoulder-conditioning-program/)
- <a id="rif-Alfredson1998"></a>**Alfredson1998**: Alfredson H, Pietilä T, Jonsson P, Lorentzon R. Heavy-load eccentric calf muscle training for the treatment of chronic Achilles tendinosis. Am J Sports Med. 1998;26(3):360-366.
- <a id="rif-Andersen2010"></a>**Andersen2010**: Andersen LL, Andersen CH, Mortensen OS, et al. Muscle activation and perceived loading during rehabilitation exercises: comparison of dumbbells and elastic resistance. Phys Ther. 2010;90(4):538-549.
- <a id="rif-Bannuru2019"></a>**Bannuru2019**: Bannuru RR, Osani MC, Vaysbrot EE, et al. OARSI guidelines for the non-surgical management of knee, hip, and polyarticular osteoarthritis. Osteoarthritis Cartilage. 2019;27(11):1578-1589.
- <a id="rif-Blanpied2017"></a>**Blanpied2017**: Blanpied PR, Gross AR, Elliott JM, et al. Neck pain: revision 2017. Clinical practice guidelines. J Orthop Sports Phys Ther. 2017;47(7):A1-A83. [PMID 28666405](https://pubmed.ncbi.nlm.nih.gov/28666405/)
- <a id="rif-Campbell1997"></a>**Campbell1997**: Campbell AJ, Robertson MC, Gardner MM, et al. Randomised controlled trial of a general practice programme of home based exercise to prevent falls in elderly women. BMJ. 1997;315(7115):1065-1069. (Otago Exercise Programme)
- <a id="rif-Cibulka2017"></a>**Cibulka2017**: Cibulka MT, Bloom NJ, Enseki KR, et al. Hip pain and mobility deficits - hip osteoarthritis: revision 2017. Clinical practice guidelines. J Orthop Sports Phys Ther. 2017;47(6):A1-A37.
- <a id="rif-Cools2007"></a>**Cools2007**: Cools AM, Dewitte V, Lanszweert F, et al. Rehabilitation of scapular muscle balance: which exercises to prescribe? Am J Sports Med. 2007;35(10):1744-1751. [PMID 17606671](https://pubmed.ncbi.nlm.nih.gov/17606671/)
- <a id="rif-Cools2014"></a>**Cools2014**: Cools AM, Struyf F, De Mey K, et al. Rehabilitation of scapular dyskinesis: from the office worker to the elite overhead athlete. Br J Sports Med. 2014;48(8):692-697.
- <a id="rif-Diercks2014"></a>**Diercks2014**: Diercks R, Bron C, Dorrestijn O, et al. Guideline for diagnosis and treatment of subacromial pain syndrome: a multidisciplinary review by the Dutch Orthopaedic Association. Acta Orthop. 2014;85(3):314-322.
- <a id="rif-Distefano2009"></a>**Distefano2009**: Distefano LJ, Blackburn JT, Marshall SW, Padua DA. Gluteal muscle activation during common therapeutic exercises. J Orthop Sports Phys Ther. 2009;39(7):532-540.
- <a id="rif-Doherty2017"></a>**Doherty2017**: Doherty C, Bleakley C, Delahunt E, Holden S. Treatment and prevention of acute and recurrent ankle sprain: an overview of systematic reviews with meta-analysis. Br J Sports Med. 2017;51(2):113-125.
- <a id="rif-Ekstrom2007"></a>**Ekstrom2007**: Ekstrom RA, Donatelli RA, Carp KC. Electromyographic analysis of core trunk, hip, and thigh muscles during 9 rehabilitation exercises. J Orthop Sports Phys Ther. 2007;37(12):754-762. [PMID 18560185](https://pubmed.ncbi.nlm.nih.gov/18560185/)
- <a id="rif-Ellenbecker2010"></a>**Ellenbecker2010**: Ellenbecker TS, Cools A. Rehabilitating shoulder impingement syndrome and scapular dyskinesis: an evidence-based review. Br J Sports Med. 2010;44(5):319-327.
- <a id="rif-Ellsworth2006"></a>**Ellsworth2006**: Ellsworth AA, Mullaney M, Tyler TF, McHugh M, Nicholas S. Electromyography of selected shoulder musculature during un-weighted and weighted pendulum exercises. N Am J Sports Phys Ther. 2006;1(2):73-79.
- <a id="rif-Escamilla2009"></a>**Escamilla2009**: Escamilla RF, Yamashiro K, Paulos L, Andrews JR. Shoulder muscle activity and function in common shoulder rehabilitation exercises. Sports Med. 2009;39(8):663-685.
- <a id="rif-Falla2007"></a>**Falla2007**: Falla D, Jull G, Russell T, Vicenzino B, Hodges P. Effect of neck exercise on sitting posture in patients with chronic neck pain. Phys Ther. 2007;87(4):408-417.
- <a id="rif-Fransen2015"></a>**Fransen2015**: Fransen M, McConnell S, Harmer AR, et al. Exercise for osteoarthritis of the knee. Cochrane Database Syst Rev. 2015;1:CD004376.
- <a id="rif-Garber2011"></a>**Garber2011**: Garber CE, Blissmer B, Deschenes MR, et al. American College of Sports Medicine position stand. Quantity and quality of exercise for developing and maintaining cardiorespiratory, musculoskeletal, and neuromotor fitness in apparently healthy adults. Med Sci Sports Exerc. 2011;43(7):1334-1359.
- <a id="rif-George2021"></a>**George2021**: George SZ, Fritz JM, Silfies SP, et al. Interventions for the management of acute and chronic low back pain: revision 2021. Clinical practice guidelines. J Orthop Sports Phys Ther. 2021;51(11):CPG1-CPG60.
- <a id="rif-Hayden2021"></a>**Hayden2021**: Hayden JA, Ellis J, Ogilvie R, Malmivaara A, van Tulder MW. Exercise therapy for chronic low back pain. Cochrane Database Syst Rev. 2021;9:CD009790.
- <a id="rif-Holmgren2012"></a>**Holmgren2012**: Holmgren T, Björnsson Hallgren H, Öberg B, Adolfsson L, Johansson K. Effect of specific exercise strategy on need for surgery in patients with subacromial impingement syndrome: randomised controlled study. BMJ. 2012;344:e787.
- <a id="rif-Hopewell2021"></a>**Hopewell2021**: Hopewell S, Keene DJ, Marian IR, et al. Progressive exercise compared with best practice advice, with or without corticosteroid injection, for the treatment of patients with rotator cuff disorders (GRASP): a multicentre, pragmatic, 2x2 factorial, randomised controlled trial. Lancet. 2021;398(10298):416-428. [PMID 34265255](https://pubmed.ncbi.nlm.nih.gov/34265255/)
- <a id="rif-Jull2002"></a>**Jull2002**: Jull G, Trott P, Potter H, et al. A randomized controlled trial of exercise and manipulative therapy for cervicogenic headache. Spine. 2002;27(17):1835-1843. [PMID 12221344](https://pubmed.ncbi.nlm.nih.gov/12221344/)
- <a id="rif-Kelley2013"></a>**Kelley2013**: Kelley MJ, Shaffer MA, Kuhn JE, et al. Shoulder pain and mobility deficits: adhesive capsulitis. Clinical practice guidelines. J Orthop Sports Phys Ther. 2013;43(5):A1-A31.
- <a id="rif-Kibler2008"></a>**Kibler2008**: Kibler WB, Sciascia AD, Uhl TL, Tambay N, Cunningham T. Electromyographic analysis of specific exercises for scapular control in early phases of shoulder rehabilitation. Am J Sports Med. 2008;36(9):1789-1798.
- <a id="rif-Kuhn2009"></a>**Kuhn2009**: Kuhn JE. Exercise in the treatment of rotator cuff impingement: a systematic review and a synthesized evidence-based rehabilitation protocol. J Shoulder Elbow Surg. 2009;18(1):138-160.
- <a id="rif-Littlewood2016"></a>**Littlewood2016**: Littlewood C, Bateman M, Brown K, et al. A self-managed single exercise programme versus usual physiotherapy treatment for rotator cuff tendinopathy: a randomised controlled trial (the SELF study). Clin Rehabil. 2016;30(7):686-696.
- <a id="rif-Ludewig2004"></a>**Ludewig2004**: Ludewig PM, Hoff MS, Osowski EE, Meschke SA, Rundquist PJ. Relative balance of serratus anterior and upper trapezius muscle activity during push-up exercises. Am J Sports Med. 2004;32(2):484-493.
- <a id="rif-Martin2021"></a>**Martin2021**: Martin RL, Davenport TE, Fraser JJ, et al. Ankle stability and movement coordination impairments: lateral ankle ligament sprains revision 2021. Clinical practice guidelines. J Orthop Sports Phys Ther. 2021;51(4):CPG1-CPG80.
- <a id="rif-McClure2007"></a>**McClure2007**: McClure P, Balaicuis J, Heiland D, Broersma ME, Thorndike CK, Wood A. A randomized controlled comparison of stretching procedures for posterior shoulder tightness. J Orthop Sports Phys Ther. 2007;37(3):108-114.
- <a id="rif-Pieters2020"></a>**Pieters2020**: Pieters L, Lewis J, Kuppens K, et al. An update of systematic reviews examining the effectiveness of conservative physical therapy interventions for subacromial shoulder pain. J Orthop Sports Phys Ther. 2020;50(3):131-141.
- <a id="rif-Rathleff2015"></a>**Rathleff2015**: Rathleff MS, Mølgaard CM, Fredberg U, et al. High-load strength training improves outcome in patients with plantar fasciitis: a randomized controlled trial with 12-month follow-up. Scand J Med Sci Sports. 2015;25(3):e292-e300.
- <a id="rif-Reinold2004"></a>**Reinold2004**: Reinold MM, Wilk KE, Fleisig GS, et al. Electromyographic analysis of the rotator cuff and deltoid musculature during common shoulder external rotation exercises. J Orthop Sports Phys Ther. 2004;34(7):385-394. [PMID 15296366](https://pubmed.ncbi.nlm.nih.gov/15296366/)
- <a id="rif-Sherrington2019"></a>**Sherrington2019**: Sherrington C, Fairhall NJ, Wallbank GK, et al. Exercise for preventing falls in older people living in the community. Cochrane Database Syst Rev. 2019;1:CD012424.
- <a id="rif-Tyler2010"></a>**Tyler2010**: Tyler TF, Thomas GC, Nicholas SJ, McHugh MP. Addition of isolated wrist extensor eccentric exercise to standard treatment for chronic lateral epicondylosis: a prospective randomized trial. J Shoulder Elbow Surg. 2010;19(6):917-922.
- <a id="rif-Wehbe1987"></a>**Wehbe1987**: Wehbé MA. Tendon gliding exercises. Am J Occup Ther. 1987;41(3):164-167.
- <a id="rif-Wilk2011"></a>**Wilk2011**: Wilk KE, Yenchak AJ, Arrigo CA, Andrews JR. The Advanced Throwers Ten Exercise Program: a new exercise series for enhanced dynamic shoulder control in the overhead throwing athlete. Phys Sportsmed. 2011;39(4):90-97.
- <a id="rif-Willy2019"></a>**Willy2019**: Willy RW, Hoglund LT, Barton CJ, et al. Patellofemoral pain. Clinical practice guidelines. J Orthop Sports Phys Ther. 2019;49(9):CPG1-CPG95.
