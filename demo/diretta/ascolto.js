// Ascolta il fisioterapista mentre corregge a voce e capisce di quale errore parla. Tutto sul suo computer: l'audio non esce e non si trascrive la conversazione,
// si riconoscono solo le parole di questo elenco. Così anche una correzione solo parlata si lega all'errore giusto, senza premere niente.
const PAROLE = `busto schiena dritto dritta indietro avanti ginocchio ginocchia fuori dentro esterno allarga aperte peso uguale gambe scendi scendere giù alza alzare braccio gamba su alto ancora più troppo meno basso
 piano lento lenta lentamente veloce fretta calma spalla spalle abbassa rilassa rilassata gomito gomiti stendi distendi disteso tesa piegarti piegare inclinare tallone talloni terra punte punta piedi piede fermo ferma tieni resta bacino coscia lato davanti bravo brava così bene perfetto non
 allunga linea orecchio apri porta petto seduto secondo attimo tutte due entrambe sedia discesa controlla movimento guida tanto verso quando fino fai adesso ora male corpo muovi appoggiata inclinarti piegare completamente tutto alzati fermati vicino guarda il la le di con un che si`.split(/\s+/);
const ha = (t, ...p) => p.some(x => t.includes(x));
const BUSTO = t => ha(t, "busto", "schiena", "petto", "seduto");
/** Dalla frase agli errori possibili, dal più preciso. Vale solo quello che esiste nell'esercizio in corso. */
const SENSI = [
  [["valgus"], t => ha(t, "ginocchio", "ginocchia") && ha(t, "fuori", "dentro", "esterno", "allarga", "aperte", "linea")],
  [["heel_lift"], t => ha(t, "tallone", "talloni")], [["toe_lift"], t => ha(t, "piede", "piedi") && ha(t, "terra")], [["toe_lift"], t => ha(t, "punte", "punta")],
  [["elbow_flexed"], t => (ha(t, "gomito", "gomiti") && ha(t, "dritto", "stendi", "disteso")) || (ha(t, "braccio") && ha(t, "allunga", "stendi", "disteso"))],
  [["shoulder_hike"], t => ha(t, "spalla", "spalle") && ha(t, "abbassa", "basso", "giù", "rilassa", "rilassata", "orecchio")],
  [["trunk_side"], t => ha(t, "lato") && (BUSTO(t) || ha(t, "inclinare", "inclinarti", "piegarti", "piegare"))],
  [["trunk_lean", "trunk_side", "trunk_back", "lean_back", "back_arch"], t => BUSTO(t) && ha(t, "dritto", "dritta", "su", "alza", "alto", "fermo", "ferma", "appoggiata")],
  [["trunk_back", "lean_back", "back_arch"], t => ha(t, "indietro")], [["trunk_lean"], t => ha(t, "avanti", "giù") && (BUSTO(t) || ha(t, "piegarti", "piegare"))],
  [["asymmetry"], t => ha(t, "peso", "uguale") || (ha(t, "tutte", "entrambe") && ha(t, "gambe", "due"))], [["hip_lift"], t => ha(t, "coscia", "bacino")],
  [["too_fast"], t => ha(t, "piano", "lento", "lenta", "lentamente", "veloce", "fretta", "calma")],
  [["arm_forward"], t => ha(t, "braccio") && ha(t, "lato")], [["arm_aside"], t => ha(t, "braccio") && ha(t, "davanti", "avanti")],
  [["too_deep", "too_high"], t => ha(t, "troppo", "meno", "tanto", "guida") && !ha(t, "alto")],
  [["no_hold"], t => ha(t, "tieni", "resta", "fermati", "fermo", "ferma") && ha(t, "secondo", "attimo", "su", "tesa")],
  [["shallow", "partial"], t => ha(t, "scendi", "scendere", "alza", "alzare", "alzati", "giù", "su", "alto", "porta") && ha(t, "più", "ancora", "alza", "scendi", "alto", "tutto")],
  [["partial"], t => ha(t, "ginocchio", "gamba", "gambe") && ha(t, "stendi", "distendi", "dritto", "dritta", "tesa", "fuori", "allunga", "apri", "completamente")],
];
/** testo: parole riconosciute. regole: errori che l'app conosce in questo esercizio, [{ key, text }]. Null se non è una correzione. */
export function intendi(testo, regole) {
  const t = testo.split(" ").filter(p => p !== "[unk]");
  for (const [chiavi, vale] of SENSI) if (vale(t)) { const r = chiavi.map(k => regole.find(r => r.key === k)).find(Boolean); if (r) return { errore: r.key, testo: r.text }; }
  return null;
}
/** Avvia l'ascolto. suFrase(parole). Restituisce la funzione per smettere. Se il riconoscitore non si carica la seduta va avanti lo stesso. */
export async function ascolta(traccia, suFrase) {
  if (!window.Vosk) await new Promise((ok, no) => document.head.append(Object.assign(document.createElement("script"), { src: new URL("../vendor/vosk.js", import.meta.url).href, onload: ok, onerror: () => no(new Error("vosk.js")) })));
  const modello = await window.Vosk.createModel(new URL("../models/voce-it.tar.gz", import.meta.url).href, -1), a = new AudioContext(), rec = new modello.KaldiRecognizer(a.sampleRate, JSON.stringify([...PAROLE, "[unk]"]));
  rec.on("result", m => { const t = m.result?.text; if (t) suFrase(t); });
  const da = a.createMediaStreamSource(new MediaStream([traccia])), nodo = a.createScriptProcessor(4096, 1, 1); nodo.onaudioprocess = e => { try { rec.acceptWaveform(e.inputBuffer); } catch (x) { console.warn("ascolto", x); } };
  da.connect(nodo); nodo.connect(a.destination);
  return () => { nodo.onaudioprocess = null; da.disconnect(); nodo.disconnect(); rec.remove(); modello.terminate?.(); a.close(); };
}
