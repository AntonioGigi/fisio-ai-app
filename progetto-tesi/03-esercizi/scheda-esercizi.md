# Scheda degli esercizi

Versione 0.1 del 2026-12-19, bozza da validare clinicamente (Matteo e Antonio). Generata automaticamente da `esercizi.json`: le modifiche vanno fatte nel file JSON.

| Esercizio | Distretto | Vista della camera | Misura principale | Obiettivo | Dosaggio | Versioni |
| --- | --- | --- | --- | --- | --- | --- |
| [Alzarsi e sedersi dalla sedia](#sit_to_stand) | ginocchio, anca | laterale | hip_height | in piedi completamente, anche e ginocchia distese | 3 x 10 | A e B |
| [Squat (anche parziale)](#squat) | ginocchio, anca | frontale o tre quarti | media(knee_flex_L, knee_flex_R) | flessione di ginocchio prescritta (standard 90°, mini-squat 45°) | 3 x 10 | A e B |
| [Estensione del ginocchio da seduto](#knee_extension_seated) | ginocchio | laterale, lato che lavora verso la camera | 90 - knee_flex_S | ginocchio disteso | 3 x 10, tenuta 2 s | A e B |
| [Scivolamento del tallone da supino](#heel_slide) | ginocchio, anca | laterale | knee_flex_S | flessione prescritta dal terapista | 2 x 15, tenuta 3 s | A e B |
| [Sollevamento dell'arto inferiore teso](#straight_leg_raise) | ginocchio, anca | laterale | hip_flex_S | arto sollevato all'altezza del ginocchio controlaterale | 3 x 10, tenuta 2 s | A e B |
| [Abduzione d'anca in piedi](#hip_abduction_standing) | anca | frontale | hip_abd_S | abduzione circa 25-30° | 3 x 12, tenuta 1 s | A e B |
| [Ponte per i glutei](#glute_bridge) | anca, colonna lombare | laterale | 180 - angolo spalla-anca-ginocchio (estensione d'anca) | spalle, anche e ginocchia allineate | 3 x 12, tenuta 3 s | A e B |
| [Salita sul gradino](#step_up) | ginocchio, anca | frontale (valgo) o laterale (tronco) | hip_height | in piedi sul gradino, ginocchio disteso | 3 x 10 | A e B |
| [Elevazione sulle punte](#calf_raise) | caviglia | laterale | heel_lift (media L e R) | sollevamento massimo dei talloni | 3 x 15, tenuta 1 s | B |
| [Equilibrio su una gamba](#single_leg_stance) | anca, caviglia | frontale | tempo in appoggio monopodalico (s) | 30 secondi | 3 x 1, tenuta 30 s | A e B |
| [Marcia sul posto](#marching) | anca, ginocchio | frontale o laterale | hip_flex_L e hip_flex_R alternati | coscia vicina all'orizzontale | 3 x 20 | A e B |
| [Affondo frontale](#lunge) | ginocchio, anca | laterale | knee_flex del ginocchio anteriore | ginocchio anteriore a 90° | 3 x 8 | A e B |
| [Abduzione di spalla](#shoulder_abduction) | spalla | frontale | shoulder_abd_S | braccio all'altezza della spalla | 3 x 10 | A e B |
| [Flessione di spalla](#shoulder_flexion) | spalla | laterale | shoulder_flex_S | braccio verso l'alto | 3 x 10 | A e B |
| [Flessione di gomito](#elbow_flexion) | gomito | laterale | elbow_flex_S | flessione completa | 3 x 12 | A e B |
| [Inclinazione laterale del tronco](#trunk_lateral_flexion) | colonna | frontale | abs(trunk_lateral) | inclinazione indolore | 2 x 10, tenuta 2 s | A e B |

<a id="sit_to_stand"></a>
## Alzarsi e sedersi dalla sedia

- **Obiettivi:** forza quadricipite e glutei, autonomia nei trasferimenti
- **Posizione:** Seduto su una sedia senza braccioli, piedi alla larghezza delle anche, braccia incrociate sul petto se possibile.
- **Camera:** vista laterale
- **Misura principale:** hip_height
- **Obiettivo di movimento:** in piedi completamente, anche e ginocchia distese
- **Dosaggio standard:** 3 serie da 10, tenuta 0 s, riposo 60 s
- **Regressione:** Sedia più alta o aiuto delle mani sui braccioli
- **Progressione:** Sedia più bassa, discesa in 3 secondi, un solo arto prevalente
- **Precauzioni:** Rischio di caduta: sedia stabile contro il muro; Dopo protesi d'anca rispettare i limiti di flessione indicati dal chirurgo

| Errore | Quando il sistema lo segnala | Cosa dice al paziente |
| --- | --- | --- |
| trunk_lean | trunk_flex > 55 | Porta il busto in avanti ma senza piegarti troppo |
| valgus | knee_valgus < 0.75 | Tieni le ginocchia in linea con i piedi |
| asymmetry | abs(knee_flex_L - knee_flex_R) > 15 | Spingi con entrambe le gambe |
| incomplete | fine ripetizione: knee_flex_max > 15 | Arriva in piedi del tutto |
| too_fast | durata ripetizione < 1,5 s | Siediti piano, controlla la discesa |

<a id="squat"></a>
## Squat (anche parziale)

- **Obiettivi:** forza arti inferiori, controllo del ginocchio
- **Posizione:** In piedi, piedi alla larghezza delle spalle, eventualmente mani appoggiate a uno schienale.
- **Camera:** vista frontale o tre quarti
- **Misura principale:** media(knee_flex_L, knee_flex_R)
- **Obiettivo di movimento:** flessione di ginocchio prescritta (standard 90°, mini-squat 45°)
- **Dosaggio standard:** 3 serie da 10, tenuta 0 s, riposo 60 s
- **Regressione:** Mini-squat (45°) con appoggio delle mani
- **Progressione:** Squat a 90°, poi con carico o su un arto
- **Precauzioni:** Dolore anteriore di ginocchio: ridurre la profondità; Protesi d'anca: rispettare i limiti di flessione

| Errore | Quando il sistema lo segnala | Cosa dice al paziente |
| --- | --- | --- |
| trunk_lean | trunk_flex > 45 | Tieni il busto più dritto |
| valgus | knee_valgus < 0.75 e knee_flex > 35 | Spingi le ginocchia verso l'esterno |
| asymmetry | abs(knee_flex_L - knee_flex_R) > 15 | Distribuisci il peso su entrambe le gambe |
| heel_lift | heel_lift > 0,035 m rispetto alla calibrazione (solo B) | Tieni i talloni a terra |
| shallow | fine ripetizione: picco < 85% del target | Scendi di più |
| too_fast | durata ripetizione < 1,4 s | Più lentamente, controlla il movimento |

<a id="knee_extension_seated"></a>
## Estensione del ginocchio da seduto

- **Obiettivi:** forza quadricipite, estensione completa
- **Posizione:** Seduto con la schiena appoggiata, coscia sulla sedia.
- **Camera:** vista laterale, lato che lavora verso la camera, un lato alla volta
- **Misura principale:** 90 - knee_flex_S
- **Obiettivo di movimento:** ginocchio disteso
- **Dosaggio standard:** 3 serie da 10, tenuta 2 s, riposo 45 s
- **Regressione:** Arco di movimento ridotto
- **Progressione:** Cavigliera con peso, tenuta 5 s
- **Precauzioni:** Deficit di estensione attiva (lag): segnalarlo al terapista

| Errore | Quando il sistema lo segnala | Cosa dice al paziente |
| --- | --- | --- |
| trunk_back | trunk_flex aumenta di oltre 12° dalla calibrazione | Resta seduto con la schiena dritta |
| hip_lift | hip_flex_S cambia di oltre 12° dalla calibrazione | Non sollevare la coscia dalla sedia |
| partial | fine ripetizione: picco < 85% del target | Distendi completamente il ginocchio |
| no_hold | tenuta < 80% di quella prescritta | Mantieni la gamba tesa |
| too_fast | durata ripetizione < 1,4 s | Più lentamente |

<a id="heel_slide"></a>
## Scivolamento del tallone da supino

- **Obiettivi:** recupero della flessione di ginocchio
- **Posizione:** Supino sul letto, gamba tesa; far scivolare il tallone verso il gluteo.
- **Camera:** vista laterale, un lato alla volta
- **Misura principale:** knee_flex_S
- **Obiettivo di movimento:** flessione prescritta dal terapista
- **Dosaggio standard:** 2 serie da 15, tenuta 3 s, riposo 30 s
- **Regressione:** Con un telo sotto il tallone
- **Progressione:** Con autoassistenza della cinghia
- **Precauzioni:** Paziente sdraiato: la camera va posta di lato all'altezza del letto

| Errore | Quando il sistema lo segnala | Cosa dice al paziente |
| --- | --- | --- |
| hip_rotation | la caviglia si sposta lateralmente oltre il ginocchio (vista dall'alto non disponibile: da validare) | Tieni il ginocchio allineato |
| partial | fine ripetizione: picco < 85% del target | Piega un po' di più se non fa male |
| too_fast | durata ripetizione < 2 s | Più lentamente |

<a id="straight_leg_raise"></a>
## Sollevamento dell'arto inferiore teso

- **Obiettivi:** attivazione del quadricipite, flessori d'anca
- **Posizione:** Supino, l'altra gamba piegata con il piede appoggiato.
- **Camera:** vista laterale, un lato alla volta
- **Misura principale:** hip_flex_S
- **Obiettivo di movimento:** arto sollevato all'altezza del ginocchio controlaterale
- **Dosaggio standard:** 3 serie da 10, tenuta 2 s, riposo 45 s
- **Regressione:** Arco ridotto
- **Progressione:** Cavigliera con peso
- **Precauzioni:** Lombalgia: mantenere l'altra gamba piegata

| Errore | Quando il sistema lo segnala | Cosa dice al paziente |
| --- | --- | --- |
| knee_bent | knee_flex_S > 10 | Tieni il ginocchio ben disteso |
| too_high | hip_flex_S > 60 | Non salire troppo |
| too_fast | durata < 2 s | Più lentamente |

<a id="hip_abduction_standing"></a>
## Abduzione d'anca in piedi

- **Obiettivi:** forza del medio gluteo, stabilità del bacino
- **Posizione:** In piedi, mani su uno schienale; portare la gamba di lato con il piede in avanti.
- **Camera:** vista frontale, un lato alla volta
- **Misura principale:** hip_abd_S
- **Obiettivo di movimento:** abduzione circa 25-30°
- **Dosaggio standard:** 3 serie da 12, tenuta 1 s, riposo 45 s
- **Regressione:** Arco ridotto
- **Progressione:** Elastico alle caviglie
- **Precauzioni:** Protesi d'anca: evitare adduzione oltre la linea mediana

| Errore | Quando il sistema lo segnala | Cosa dice al paziente |
| --- | --- | --- |
| trunk_lean | abs(trunk_lateral) > 10 | Non inclinare il busto di lato |
| hip_flexion | hip_flex_S > 20 | Porta la gamba di lato, non in avanti |
| partial | fine ripetizione: picco < 85% del target | Apri un po' di più la gamba |
| too_fast | durata < 1,4 s | Più lentamente |

<a id="glute_bridge"></a>
## Ponte per i glutei

- **Obiettivi:** forza dei glutei, controllo lombo-pelvico
- **Posizione:** Supino, ginocchia piegate, piedi appoggiati; sollevare il bacino.
- **Camera:** vista laterale
- **Misura principale:** 180 - angolo spalla-anca-ginocchio (estensione d'anca)
- **Obiettivo di movimento:** spalle, anche e ginocchia allineate
- **Dosaggio standard:** 3 serie da 12, tenuta 3 s, riposo 45 s
- **Regressione:** Arco ridotto
- **Progressione:** Ponte su una gamba

| Errore | Quando il sistema lo segnala | Cosa dice al paziente |
| --- | --- | --- |
| partial | angolo spalla-anca-ginocchio < 160° al picco | Solleva di più il bacino |
| hyperextension | angolo spalla-anca-ginocchio > 190° | Non inarcare la schiena |
| pelvic_drop | abs(pelvic_drop) > 8 (vista frontale) | Tieni il bacino in orizzontale |

<a id="step_up"></a>
## Salita sul gradino

- **Obiettivi:** forza funzionale, salire le scale
- **Posizione:** Di fronte a un gradino basso (10-20 cm), con un appoggio per le mani.
- **Camera:** vista frontale (valgo) o laterale (tronco), un lato alla volta
- **Misura principale:** hip_height
- **Obiettivo di movimento:** in piedi sul gradino, ginocchio disteso
- **Dosaggio standard:** 3 serie da 10, tenuta 0 s, riposo 60 s
- **Regressione:** Gradino più basso
- **Progressione:** Gradino più alto, discesa lenta
- **Precauzioni:** Rischio di caduta: sempre un appoggio vicino

| Errore | Quando il sistema lo segnala | Cosa dice al paziente |
| --- | --- | --- |
| valgus | knee_valgus < 0.75 | Il ginocchio resta in linea con il piede |
| pelvic_drop | abs(pelvic_drop) > 8 | Tieni il bacino dritto |
| trunk_lean | trunk_flex > 30 | Busto più dritto |

<a id="calf_raise"></a>
## Elevazione sulle punte

- **Obiettivi:** forza del tricipite surale, equilibrio
- **Posizione:** In piedi, mani su uno schienale.
- **Camera:** vista laterale
- **Misura principale:** heel_lift (media L e R)
- **Obiettivo di movimento:** sollevamento massimo dei talloni
- **Dosaggio standard:** 3 serie da 15, tenuta 1 s, riposo 45 s
- **Regressione:** Da seduto
- **Progressione:** Su una gamba sola
- **Nota:** Non disponibile nella versione A: YOLO non riconosce talloni e piedi.

| Errore | Quando il sistema lo segnala | Cosa dice al paziente |
| --- | --- | --- |
| knee_bent | knee_flex > 15 | Tieni le ginocchia distese |
| trunk_lean | trunk_flex > 15 | Resta dritto |

<a id="single_leg_stance"></a>
## Equilibrio su una gamba

- **Obiettivi:** equilibrio, stabilità del bacino
- **Posizione:** In piedi vicino a un appoggio; sollevare un piede.
- **Camera:** vista frontale, un lato alla volta
- **Misura principale:** tempo in appoggio monopodalico (s)
- **Obiettivo di movimento:** 30 secondi
- **Dosaggio standard:** 3 serie da 1, tenuta 30 s, riposo 30 s
- **Regressione:** Con appoggio di una mano
- **Progressione:** Occhi chiusi o su cuscino
- **Precauzioni:** Rischio di caduta: sempre un appoggio a portata di mano

| Errore | Quando il sistema lo segnala | Cosa dice al paziente |
| --- | --- | --- |
| pelvic_drop | abs(pelvic_drop) > 8 | Tieni il bacino dritto |
| trunk_lean | abs(trunk_lateral) > 10 | Non inclinarti di lato |
| touch_down | il piede sollevato torna a terra | Riprova, resisti un po' di più |

<a id="marching"></a>
## Marcia sul posto

- **Obiettivi:** resistenza, coordinazione
- **Posizione:** In piedi, sollevare alternativamente le ginocchia.
- **Camera:** vista frontale o laterale
- **Misura principale:** hip_flex_L e hip_flex_R alternati
- **Obiettivo di movimento:** coscia vicina all'orizzontale
- **Dosaggio standard:** 3 serie da 20, tenuta 0 s, riposo 45 s
- **Regressione:** Da seduto
- **Progressione:** Più veloce o più a lungo
- **Precauzioni:** Rischio di caduta

| Errore | Quando il sistema lo segnala | Cosa dice al paziente |
| --- | --- | --- |
| trunk_back | trunk_flex > 15 all'indietro | Non portare il busto indietro |
| partial | picco < 85% del target | Solleva di più le ginocchia |

<a id="lunge"></a>
## Affondo frontale

- **Obiettivi:** forza, controllo dinamico
- **Posizione:** In piedi, un passo avanti e scendere con il ginocchio posteriore verso terra.
- **Camera:** vista laterale, un lato alla volta
- **Misura principale:** knee_flex del ginocchio anteriore
- **Obiettivo di movimento:** ginocchio anteriore a 90°
- **Dosaggio standard:** 3 serie da 8, tenuta 0 s, riposo 60 s
- **Regressione:** Affondo parziale con appoggio
- **Progressione:** Affondo camminato
- **Precauzioni:** Fase avanzata del recupero

| Errore | Quando il sistema lo segnala | Cosa dice al paziente |
| --- | --- | --- |
| trunk_lean | trunk_flex > 25 | Busto dritto |
| valgus | knee_valgus < 0.75 (vista frontale) | Ginocchio in linea con il piede |
| shallow | picco < 85% del target | Scendi di più |

<a id="shoulder_abduction"></a>
## Abduzione di spalla

- **Obiettivi:** mobilità e forza della spalla
- **Posizione:** In piedi o seduto, braccio lungo il fianco, gomito disteso.
- **Camera:** vista frontale, un lato alla volta
- **Misura principale:** shoulder_abd_S
- **Obiettivo di movimento:** braccio all'altezza della spalla
- **Dosaggio standard:** 3 serie da 10, tenuta 0 s, riposo 45 s
- **Regressione:** Arco ridotto o con bastone
- **Progressione:** Peso leggero o elastico
- **Precauzioni:** Dolore sopra i 90°: fermarsi all'arco indolore

| Errore | Quando il sistema lo segnala | Cosa dice al paziente |
| --- | --- | --- |
| trunk_lean | abs(trunk_lateral - calibrazione) > 8 | Non inclinare il busto di lato |
| shoulder_hike | shoulder_hike_S cala di oltre 0,08 dalla calibrazione | Abbassa la spalla, non portarla verso l'orecchio |
| elbow_flexed | elbow_flex_S > 30 | Tieni il gomito disteso |
| partial | picco < 85% del target | Alza di più il braccio |
| too_fast | durata < 1,4 s | Più lentamente |

<a id="shoulder_flexion"></a>
## Flessione di spalla

- **Obiettivi:** mobilità della spalla
- **Posizione:** In piedi o seduto, portare il braccio teso in avanti e in alto.
- **Camera:** vista laterale, un lato alla volta
- **Misura principale:** shoulder_flex_S
- **Obiettivo di movimento:** braccio verso l'alto
- **Dosaggio standard:** 3 serie da 10, tenuta 0 s, riposo 45 s
- **Regressione:** Da supino con bastone
- **Progressione:** Peso leggero
- **Precauzioni:** Rispettare l'arco indolore

| Errore | Quando il sistema lo segnala | Cosa dice al paziente |
| --- | --- | --- |
| trunk_back | trunk_flex all'indietro > 10 | Non inarcare la schiena |
| shoulder_hike | come abduzione | Abbassa la spalla |
| elbow_flexed | elbow_flex_S > 30 | Gomito disteso |
| partial | picco < 85% del target | Alza di più il braccio |

<a id="elbow_flexion"></a>
## Flessione di gomito

- **Obiettivi:** forza dei flessori del gomito
- **Posizione:** In piedi o seduto, braccio lungo il fianco.
- **Camera:** vista laterale, un lato alla volta
- **Misura principale:** elbow_flex_S
- **Obiettivo di movimento:** flessione completa
- **Dosaggio standard:** 3 serie da 12, tenuta 0 s, riposo 45 s
- **Regressione:** Senza peso
- **Progressione:** Manubrio leggero

| Errore | Quando il sistema lo segnala | Cosa dice al paziente |
| --- | --- | --- |
| shoulder_swing | shoulder_flex_S > 20 | Tieni il gomito vicino al fianco |
| trunk_swing | trunk_flex varia di oltre 10° | Non dondolare con il busto |

<a id="trunk_lateral_flexion"></a>
## Inclinazione laterale del tronco

- **Obiettivi:** mobilità del tronco
- **Posizione:** In piedi, piedi alla larghezza delle anche; scivolare con la mano lungo la coscia.
- **Camera:** vista frontale, un lato alla volta
- **Misura principale:** abs(trunk_lateral)
- **Obiettivo di movimento:** inclinazione indolore
- **Dosaggio standard:** 2 serie da 10, tenuta 2 s, riposo 30 s
- **Regressione:** Arco ridotto
- **Progressione:** Braccio sopra la testa
- **Precauzioni:** Lombalgia acuta: arco indolore

| Errore | Quando il sistema lo segnala | Cosa dice al paziente |
| --- | --- | --- |
| trunk_flex | trunk_flex > 15 | Non piegarti in avanti |
| pelvic_shift | il bacino si sposta oltre 5 cm | Tieni fermo il bacino |

## Grandezze misurate

| Nome | Significato | Unità | Come si calcola | Versione A |
| --- | --- | --- | --- | --- |
| `knee_flex_S` | Flessione di ginocchio | gradi | 180 - angolo anca-ginocchio-caviglia (0 = gamba tesa) | sì |
| `hip_flex_S` | Flessione d'anca | gradi | 180 - angolo spalla-anca-ginocchio (0 = in piedi dritto) | sì |
| `hip_abd_S` | Abduzione d'anca | gradi | angolo tra la verticale del tronco e la coscia sul piano frontale | sì |
| `ankle_dorsi_S` | Dorsiflessione di caviglia | gradi | 90 - angolo ginocchio-caviglia-punta del piede (richiede i punti del piede: solo versione B) | no |
| `shoulder_abd_S` | Abduzione di spalla | gradi | angolo tra braccio (spalla-gomito) e tronco (spalla-anca), vista frontale | sì |
| `shoulder_flex_S` | Flessione di spalla | gradi | angolo tra braccio e tronco, vista laterale | sì |
| `elbow_flex_S` | Flessione di gomito | gradi | 180 - angolo spalla-gomito-polso (0 = braccio teso) | sì |
| `trunk_flex` | Flessione del tronco | gradi | angolo tra il segmento metà anche-metà spalle e la verticale | sì |
| `trunk_lateral` | Inclinazione laterale del tronco | gradi | inclinazione del tronco sul piano frontale (segno = lato) | sì |
| `pelvic_drop` | Caduta del bacino | gradi | inclinazione della linea tra le anche rispetto all'orizzontale | sì |
| `knee_valgus` | Indice di valgo | rapporto | distanza tra le ginocchia / distanza tra le caviglie (sotto 0,75 = valgo) | sì |
| `shoulder_hike_S` | Elevazione della spalla | rapporto | distanza orecchio-spalla / larghezza spalle (cala se la spalla sale) | sì |
| `heel_lift_S` | Sollevamento del tallone | metri | punta del piede - tallone in verticale (solo versione B) | no |
| `hip_height` | Altezza del bacino | metri | altezza della metà delle anche rispetto alle caviglie | sì |

`S` = lato (L sinistro, R destro). Le soglie sono valori di partenza da tarare sui pazienti nello studio pilota.
