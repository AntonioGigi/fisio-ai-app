// Lo storico del paziente: che cosa si è fatto in ogni diretta, in numeri. Mai video né audio: delle ripetizioni da rivedere resta solo il movimento della figura.
import { nuovoId } from "./archivio.js";
import { ESERCIZI, PARTI } from "./corpo.js";
import { ragione, effetto, fraseEffetto, disegnaMomenti } from "./correzioni.js";

/** Raccoglie la seduta mentre si svolge, dai messaggi dell'app del paziente. */
export class Seduta {
  constructor(paziente) { this.d = { v: 1, id: nuovoId(), paziente, tipo: "diretta", quando: new Date().toISOString(), durata_s: 0, esercizi: [], correzioni: [], obiettivo: "" }; this.via = Date.now(); this.fatte = 0; }
  dati(m) {
    if (!m.e || this.attende && m.n > 0) return; this.attende = false; let e = this.ora;
    if (!e || e.id !== m.e || e.lato !== (m.l || "") || m.n < this.fatte) { this.fatte = 0; this.ora = e = { id: m.e, lato: m.l || "", ripetizioni: 0, corrette: 0, massimi_gradi: [], errori: {} }; }
    if (m.n > this.fatte) { if (!this.d.esercizi.includes(e)) this.d.esercizi.push(e); if (m.u) e.massimi_gradi.push(m.u); for (const k of m.z || []) e.errori[k] = (e.errori[k] || 0) + 1; e.ripetizioni = this.fatte = m.n; }
    e.corrette = m.r;
  }
  /** Un nuovo avvio dello stesso esercizio è una serie nuova. */
  nuova() { this.ora = null; this.fatte = 0; this.attende = true; }   // i messaggi in ritardo della serie prima non contano
  chiudi(correzioni, obiettivo) { this.d.durata_s = Math.round((Date.now() - this.via) / 1000); this.d.correzioni = correzioni.map(c => ({ esercizio: c.esercizio, lato: c.lato, parte: c.parte, errore: c.errore, testo: c.testo, visti: c.erroriVisti || [], effetto: effetto(c) })); this.d.obiettivo = obiettivo; return this.d; }
}
/** Le sedute fatte da solo, dal riepilogo che manda la sua app: una per giorno. */
export const daCasa = (paziente, r) => r.sessions.map(s => ({ v: 1, id: `casa-${paziente}-${s.date}`, paziente, tipo: "casa", quando: s.date + "T12:00:00", ripetizioni: s.done, previste: s.planned, corrette: s.correct, dolore: s.pain, fatica: s.effort }));

const LATI = { L: ", sinistra", R: ", destra" };
/** Esercizi con un lato: li si avvia a sinistra o a destra. */
export const unLato = ["shoulder_abduction", "shoulder_flexion", "knee_extension", "hip_abduction", "lunge"];
export const nomeEsercizio = e => (ESERCIZI[e.id]?.nome || e.id) + (unLato.includes(e.id) ? LATI[e.lato] || "" : "");
export const giorno = q => new Date(q).toLocaleDateString("it-IT", { day: "numeric", month: "long" });
const el = (n, dati = {}, ...dentro) => { const x = Object.assign(document.createElement(n), dati); x.append(...dentro); return x; };
function rivedibili(l) { const d = el("details", {}, el("summary", { textContent: l.length === 1 ? "Rivedi la ripetizione" : `Rivedi le ${l.length} ripetizioni` })); d.ontoggle = () => { if (d.open && d.children.length === 1) d.append(disegnaMomenti(l)); }; return d; }
/** Le frasi del fisioterapista che con questo paziente hanno funzionato, contate su tutte le dirette. */
export function disegnaFrasi(box, sedute) {
  const f = {}; for (const c of sedute.flatMap(s => s.correzioni || [])) if (c.effetto && c.testo) { const x = f[c.testo] ??= { si: 0, su: 0 }; x.su++; if (c.effetto.esito === "meglio") x.si++; }
  const l = Object.entries(f).sort((a, b) => b[1].si / b[1].su - a[1].si / a[1].su || b[1].su - a[1].su).slice(0, 5); box.hidden = !l.length;
  box.replaceChildren(el("h2", { textContent: "Le tue frasi, con questo paziente" }), ...l.map(([t, x]) => el("p", { textContent: `«${t}»: subito dopo è migliorato ${x.si === 1 ? "una volta" : x.si + " volte"} su ${x.su}` })));
}
/** Quanto l'app avrebbe corretto come il fisioterapista, seduta dopo seduta: lo stesso numero serve alla tesi. */
export const somiglianza = a => { const su = a.insieme + a.sfuggiti + a.soloApp; return su ? Math.round(100 * a.insieme / su) : null; };
export function disegnaSomiglianza(box, sedute) {
  const l = sedute.filter(s => s.accordo && somiglianza(s.accordo) !== null).slice(-8); box.hidden = l.length < 2; if (box.hidden) return;
  const p = l.reduce((t, s) => ({ si: t.si + (s.accordo.primo?.uguali || 0), su: t.su + (s.accordo.primo?.su || 0) }), { si: 0, su: 0 });
  box.replaceChildren(el("h2", { textContent: "Quanto l'app corregge come te" }), el("div", { className: "barre" }, ...l.map(s => { const v = somiglianza(s.accordo), b = el("span", { className: "barra" }); b.style.width = Math.max(2, v) + "%"; return el("div", {}, el("small", { textContent: giorno(s.quando) }), el("div", {}, b), el("b", { textContent: v + "%" })); })),
    el("p", { className: "tenue", textContent: "Su tutti gli errori visti da te o dall'app, quelli visti da tutti e due." }), ...(p.su ? [el("p", { textContent: `Con più errori insieme, l'app avrebbe scelto lo stesso tuo ${p.si} volt${p.si === 1 ? "a" : "e"} su ${p.su}.` })] : []));
}
export function disegnaStorico(box, sedute) {
  if (!sedute.length) { box.replaceChildren(el("p", { className: "tenue", textContent: "Ancora nessuna seduta." })); return; }
  box.replaceChildren(...[...sedute].reverse().map(s => {
    if (s.tipo === "casa") return el("article", {}, el("h3", { textContent: `${giorno(s.quando)}, da solo` }), el("p", { textContent: `${s.ripetizioni} ripetizioni su ${s.previste}, ${s.corrette} corrette${s.dolore == null ? "" : `. Dolore ${s.dolore} su 10`}` }));
    const min = Math.max(1, Math.round(s.durata_s / 60));
    return el("article", {}, el("h3", { textContent: `${giorno(s.quando)}, in diretta` }), el("p", { className: "tenue", textContent: `${min} minut${min === 1 ? "o" : "i"}` }),
      ...s.esercizi.map(e => el("p", { textContent: `${nomeEsercizio(e)}: ${e.ripetizioni} ripetizioni, ${e.corrette} contate${e.massimi_gradi.length ? `, fino a ${Math.max(...e.massimi_gradi)}°` : ""}` })),
      ...(s.correzioni.length ? [el("p", { className: "tenue", textContent: "Hai corretto: " + [...new Set(s.correzioni.map(c => c.testo || PARTI[c.parte]?.nome || "a voce"))].join("; ") })] : []), ...(s.accordo ? ragione(s.accordo).map(t => el("p", { className: "tenue", textContent: t })) : []), ...(s.momenti?.length ? [rivedibili(s.momenti)] : []), ...(s.obiettivo ? [el("p", { textContent: "Da ricordare: " + s.obiettivo })] : []));
  }));
}
