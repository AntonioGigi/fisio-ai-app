# La tua area: il collegamento con PhysioMind

Il link creato in PhysioMind è `…/#area=CODICE` (64 cifre esadecimali). Il codice sta dopo il `#`: nessun server lo riceve con la pagina, e resta solo sul dispositivo.

- `config.js`: indirizzo e chiave **pubblica** (publishable) della banca dati di PhysioMind. Vuota = area spenta. Mai chiavi segrete.
- `dati.js`: legge il programma (`get_patient_app`), manda i numeri delle sedute (`portal_app_session`), tiene separati i dati se più persone usano lo stesso telefono. Le sedute fatte prima del link non partono.
- `area.js`, `area.css`: messaggio, esercizi, «Come va?», appuntamenti, consigli, documenti, progressi.
- Mai immagini, video o audio verso PhysioMind. Senza rete l'app usa l'ultimo programma e riprova dopo.

Password (31/12): se PhysioMind ne ha messa una, `get_patient_app` risponde `password` e si apre `chiediPassword` (area.js). `portal_unlock(p_token, p_password)` dà una chiave di 64 cifre per quel telefono, che da lì in poi prende il posto del codice in tutte le chiamate. In `fisio_area` restano `link` (codice del link) e `codice` (la chiave), mai la password. Password cambiata = chiave non più valida: si torna al link e si chiede quella nuova. Prova: `strumenti-prove/password.js`. I link senza password funzionano come prima.

Un esercizio nuovo: identificativo nell'app (`Motions.cs`) e la stessa riga in PhysioMind, `src/lib/portal/appMotions.ts`.
Il fisioterapista entra nella diretta da PhysioMind con un biglietto di 2 ore: servizio-diretta/wrangler.toml, `PM_URL` e `PM_KEY`.
