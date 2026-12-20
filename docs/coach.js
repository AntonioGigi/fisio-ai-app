// Allenatore vocale: decide COSA dire e QUANDO, per non ripetere la stessa frase ogni due secondi.
// Regole prese dalla letteratura sull'apprendimento motorio (feedback "knowledge of performance"):
//  - una correzione alla volta, la più importante (prima la sicurezza, poi la forma, poi l'ampiezza);
//  - detta a fine ripetizione, non durante, salvo un errore che dura a lungo (es. durante una tenuta);
//  - frasi diverse a ogni ripetizione dello stesso errore; se l'errore persiste si spiega meglio;
//  - se il paziente corregge l'errore dopo il consiglio, lo si dice ("meglio così");
//  - complimenti non a ogni ripetizione ma ogni tanto (feedback "a sfumare").
// Nessuna dipendenza dal browser: si testa con node (tests/coach.test.mjs).

// Varianti delle frasi per ogni errore: [prima volta, seconda, terza...], poi la spiegazione se persiste.
export const CUES = {
  trunk_lean: { say: ["Busto più dritto", "Petto in fuori, guarda avanti", "Tieni la schiena dritta"],
    explain: "Il busto si piega troppo: immagina di avere un bastone lungo la schiena e tienilo dritto", priority: 2 },
  valgus: { say: ["Ginocchia verso l'esterno", "Spingi le ginocchia in fuori", "Ginocchia in linea con i piedi"],
    explain: "Le ginocchia cadono verso l'interno: tienile sopra le punte dei piedi mentre scendi", priority: 1 },
  asymmetry: { say: ["Peso su tutte e due le gambe", "Carica in modo uguale le due gambe"],
    explain: "Stai caricando di più una gamba: distribuisci il peso in modo uguale", priority: 3 },
  heel_lift: { say: ["Talloni a terra", "Spingi con i talloni"],
    explain: "I talloni si alzano: tieni il peso sui talloni, come se dovessi sederti indietro", priority: 2 },
  shoulder_hike: { say: ["Spalla giù", "Allontana la spalla dall'orecchio", "Rilassa la spalla"],
    explain: "La spalla sale verso l'orecchio: abbassala prima di alzare il braccio", priority: 2 },
  elbow_flexed: { say: ["Gomito disteso", "Braccio lungo, gomito dritto"],
    explain: "Il gomito si piega: tieni il braccio disteso per tutto il movimento", priority: 3 },
  trunk_back: { say: ["Schiena dritta, non andare indietro", "Resta seduto dritto"],
    explain: "Ti sbilanci all'indietro: tieni la schiena appoggiata e ferma", priority: 2 },
  hip_lift: { say: ["Coscia ferma sulla sedia", "Non alzare la coscia"],
    explain: "La coscia si stacca dalla sedia: muovi solo la gamba sotto il ginocchio", priority: 2 },
  trunk_side: { say: ["Busto dritto, non piegarti di lato", "Resta dritto con il busto", "Non inclinarti di lato"],
    explain: "Ti pieghi di lato per aiutarti: tieni le spalle orizzontali e muovi solo l'arto che lavora", priority: 2 },
  back_arch: { say: ["Non inarcare la schiena", "Pancia in dentro, schiena ferma"],
    explain: "Inarchi la schiena per alzare di più il braccio: stringi la pancia e alza solo fin dove la schiena resta ferma", priority: 2 },
  lean_back: { say: ["Busto dritto, sopra il bacino", "Non andare indietro con il busto"],
    explain: "Il busto si sposta quando alzi il ginocchio: tienilo dritto, puoi appoggiare una mano al muro", priority: 2 },
  shallow: { say: ["Scendi un po' di più", "Ancora un po' più giù", "Più profondo, se non senti dolore"],
    explain: "Non arrivi all'obiettivo: scendi un po' di più, sempre senza dolore", priority: 4 },
  partial: { say: ["Un po' più in alto", "Arriva fino in fondo", "Completa il movimento"],
    explain: "Il movimento è incompleto: arriva fino in fondo, sempre senza dolore", priority: 4 },
  no_hold: { say: ["Tieni un secondo in alto", "Fermati un attimo in alto"],
    explain: "Non tieni la posizione: conta uno in alto prima di tornare giù", priority: 5 },
  too_fast: { say: ["Più lentamente", "Con calma, controlla il movimento", "Rallenta"],
    explain: "Vai troppo veloce: conta due secondi a salire e due a scendere", priority: 5 },
};
const PRAISE = ["Bene", "Ottimo", "Perfetto così", "Molto bene", "Così va bene"];
const FIXED = ["Meglio, così!", "Ecco, così va bene", "Bravo, corretto"];

export class Coach {
  /**
   * @param {object} o
   * @param {(text:string, kind:string)=>void} o.say  funzione che parla (e mostra il messaggio)
   * @param {boolean} [o.countReps=true]  dire il numero della ripetizione
   * @param {number} [o.praiseEvery=3]   un complimento ogni N ripetizioni corrette di fila
   * @param {number} [o.longErrorS=1.2]  un errore che dura più di così viene detto subito
   * @param {number} [o.cueCooldownS=8]  pausa minima prima di ripetere lo stesso consiglio durante il movimento
   */
  constructor({ say, countReps = true, praiseEvery = 3, longErrorS = 1.2, cueCooldownS = 8 } = {}) {
    Object.assign(this, { sayFn: say || (() => {}), countReps, praiseEvery, longErrorS, cueCooldownS });
    this.times = {};          // quante volte è stato detto ogni consiglio
    this.lastCue = null;      // ultimo consiglio dato a fine ripetizione
    this.streak = {};         // ripetizioni di fila con lo stesso errore
    this.cleanRun = 0;        // ripetizioni corrette di fila
    this.since = {};          // da quando è attivo un errore (secondi)
    this.lastLive = {};       // ultima volta che un errore è stato detto durante il movimento
    this.liveSaid = new Set();
    this.log = [];            // tutto ciò che è stato detto (per la tesi e i test)
  }

  speak(text, kind, t = 0) { this.log.push({ t, kind, text }); this.sayFn(text, kind); }

  phrase(key) {
    const c = CUES[key]; if (!c) return null;
    const n = this.times[key] || 0; this.times[key] = n + 1;
    if ((this.streak[key] || 0) >= 3 && !this.explained?.has(key)) { (this.explained ||= new Set()).add(key); return c.explain; }
    return c.say[n % c.say.length];
  }

  /** Chiamata a ogni immagine con gli errori attivi in quel momento. */
  frame(errors, t) {
    for (const k of Object.keys(this.since)) if (!errors.includes(k)) delete this.since[k];
    for (const k of errors) this.since[k] ??= t;
    // solo gli errori che durano a lungo (per esempio durante una tenuta) vengono detti subito
    const long = errors.filter(k => t - this.since[k] >= this.longErrorS && t - (this.lastLive[k] ?? -1e9) >= this.cueCooldownS);
    if (!long.length) return;
    const k = long.sort((a, b) => (CUES[a]?.priority ?? 9) - (CUES[b]?.priority ?? 9))[0];
    this.lastLive[k] = t; this.liveSaid.add(k);
    this.speak(this.phrase(k) ?? k, "error", t);
  }

  /** Chiamata a fine ripetizione. rep.errors: chiavi degli errori; rep.index: numero. */
  rep(rep, t = 0, extra = "") {
    const errs = [...(rep.errors || [])].sort((a, b) => (CUES[a]?.priority ?? 9) - (CUES[b]?.priority ?? 9));
    for (const k of Object.keys(this.streak)) if (!errs.includes(k)) this.streak[k] = 0;
    for (const k of errs) this.streak[k] = (this.streak[k] || 0) + 1;
    let tail = "";
    if (errs.length) {
      this.cleanRun = 0;
      // non ripetere un consiglio appena detto durante la ripetizione
      const k = errs.find(e => !this.liveSaid.has(e)) ?? (this.liveSaid.size ? null : errs[0]);
      if (k) { tail = this.phrase(k) ?? ""; this.lastCue = k; }
    } else {
      this.cleanRun++;
      if (this.lastCue) { tail = FIXED[(this.times.__fixed = (this.times.__fixed || 0) + 1) % FIXED.length]; this.lastCue = null; }
      else if (this.cleanRun % this.praiseEvery === 0) tail = PRAISE[(this.cleanRun / this.praiseEvery - 1) % PRAISE.length];
      else if (extra) tail = extra;
    }
    this.liveSaid.clear();
    const text = [this.countReps ? String(rep.index) : "", tail].filter(Boolean).join(". ");
    if (text) this.speak(text, errs.length ? "rep-error" : "rep", t);
    return tail;
  }
}

// ------------------------------------------------------------------ voce del posizionamento
/** Dice il problema di posizionamento più importante, solo quando cambia o ogni `repeatS` secondi. */
export class SetupVoice {
  constructor({ say, repeatS = 5 } = {}) { Object.assign(this, { sayFn: say || (() => {}), repeatS }); this.last = null; this.lastT = -1e9; this.log = []; }
  update(issue, t) {
    const key = issue ? issue.key : "ok";
    if (key === this.last && t - this.lastT < this.repeatS) return;
    if (key === "ok" && this.last === "ok") return;
    this.last = key; this.lastT = t;
    const text = issue ? issue.msg : "Perfetto, resta così";
    this.log.push({ t, text }); this.sayFn(text, issue ? "setup" : "ok");
  }
}
