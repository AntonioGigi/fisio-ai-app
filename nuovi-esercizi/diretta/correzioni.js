// Le correzioni date in diretta, salvate solo se il paziente ha firmato il consenso.
// Qui, dal fisioterapista: momento, errore, frase, voce del fisioterapista e movimento della figura intorno al tocco. Mai il video, mai la voce del paziente.
// Al paziente vanno solo quelle approvate a fine seduta, senza il movimento.
import * as archivio from "./archivio.js";
import { primoDellApp } from "./ordine.js";
import { ESERCIZI, PARTI, COLORI, disegnaFigura, disegnaScheletro, disegnaIndicazione, statura } from "./corpo.js";

const PRIMA = 3000, DOPO = 4000, HZ = 10;            // movimento tenuto intorno al tocco, in millisecondi
const VOCE_PRIMA = 2, VOCE_DOPO = 5, CODA = 7;       // voce tenuta intorno al tocco, in secondi

// ------------------------------------------------------------------ voce del fisioterapista
/** Tiene in memoria gli ultimi secondi del microfono; se ne salva un pezzo solo quando si dà una correzione. */
class Microfono {
  constructor(traccia, tenuti = CODA + VOCE_DOPO) { this.tenuti = tenuti; this.pezzi = []; this.n = 0; this.pronto = this.#apri(traccia).catch(e => console.warn("voce non salvata", e)); }
  async #apri(traccia) {
    const a = this.a = new AudioContext(); await a.audioWorklet.addModule(new URL("voce-lavoro.js", import.meta.url)); if (a.state === "suspended") await a.resume();
    const nodo = new AudioWorkletNode(a, "voce-fisio"), muto = a.createGain(); muto.gain.value = 0;
    this.sorgente = a.createMediaStreamSource(new MediaStream([traccia])); this.sorgente.connect(nodo).connect(muto).connect(a.destination);
    nodo.port.onmessage = e => { this.pezzi.push(e.data); this.n += e.data.length; while (this.n > this.tenuti * a.sampleRate) this.n -= this.pezzi.shift().length; };
  }
  /** Gli ultimi secondi come WAV in base64, senza i silenzi ai bordi; null se non si è parlato. hz: campioni al secondo. */
  ultimi(s, hz = 16000) {
    if (!this.n) return null; const f = this.a.sampleRate, tutto = new Float32Array(this.n); let o = 0; for (const p of this.pezzi) { tutto.set(p, o); o += p.length; }
    const x = tutto.subarray(Math.max(0, tutto.length - Math.round(s * f))), passo = f / hz, y = new Float32Array(Math.floor(x.length / passo));
    for (let i = 0; i < y.length; i++) { const a = Math.floor(i * passo), b = Math.max(a + 1, Math.floor((i + 1) * passo)); let t = 0; for (let j = a; j < b; j++) t += x[j]; y[i] = t / (b - a); }
    const q = Math.round(hz / 50), forza = Array.from({ length: Math.floor(y.length / q) }, (_, i) => Math.sqrt(y.subarray(i * q, (i + 1) * q).reduce((t, v) => t + v * v, 0) / q)), max = Math.max(...forza, 0); if (max < 0.01) return null;
    const parla = v => v > Math.max(0.006, max * 0.12), da = Math.max(0, forza.findIndex(parla) - 8), a = Math.min(forza.length, forza.findLastIndex(parla) + 10); if (a - da < 25) return null;
    const pezzo = y.subarray(da * q, a * q), punta = pezzo.reduce((t, v) => Math.max(t, Math.abs(v)), 0), k = Math.min(6, 0.85 / punta);
    const b = new DataView(new ArrayBuffer(44 + pezzo.length * 2)), testo = (p, t) => [...t].forEach((c, i) => b.setUint8(p + i, c.charCodeAt(0)));
    testo(0, "RIFF"); b.setUint32(4, 36 + pezzo.length * 2, true); testo(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, hz, true); b.setUint32(28, hz * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); testo(36, "data"); b.setUint32(40, pezzo.length * 2, true);
    pezzo.forEach((v, i) => b.setInt16(44 + i * 2, v * k * 32767, true));
    const u = new Uint8Array(b.buffer); let s64 = ""; for (let i = 0; i < u.length; i += 8192) s64 += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s64);
  }
  chiudi() { this.sorgente?.disconnect(); this.a?.close(); this.pezzi = []; this.n = 0; }
}

/** Il messaggio personale: al massimo 15 secondi, e l'audio deve stare in 400.000 caratteri. Più è lungo, meno campioni al secondo; mai sotto quelli che servono per capire bene la voce. */
export const DURA_MESSAGGIO = 15;
const campioni = s => Math.min(16000, Math.floor(395000 * 3 / 4 / 2 / s / 50) * 50);

// ------------------------------------------------------------------ prima e dopo
const DOPO_RIP = 5;   // la ripetizione in corso quando si corregge, che conta ancora come "prima", e le quattro dopo
/** La correzione è servita? Confronta le ripetizioni prima e dopo. Null se l'app non vedeva quell'errore, o se è troppo presto per dirlo. */
export function effetto(c) {
  if (!c.errore || !c.primaRip) return null; const con = l => l.filter(z => z.includes(c.errore)).length, prima = [...c.primaRip, ...c.ripetizioniDopo.slice(0, 1)], dopo = c.ripetizioniDopo.slice(1); if (dopo.length < 2 || !con(prima)) return null;
  const a = con(prima) / prima.length, b = con(dopo) / dopo.length; return { prima: [con(prima), prima.length], dopo: [con(dopo), dopo.length], esito: b <= a / 2 ? "meglio" : b < a ? "poco" : "uguale" };
}
const ESITI = { meglio: "è migliorato", poco: "è migliorato un po'", uguale: "non è cambiato" };
export const fraseEffetto = e => `Errore in ${e.prima[0]} ripetizion${e.prima[0] === 1 ? "e" : "i"} su ${e.prima[1]} prima, in ${e.dopo[0]} su ${e.dopo[1]} dopo: ${ESITI[e.esito]}.`;

// ------------------------------------------------------------------ raccolta durante la seduta
export class Registro {
  /** codice: il paziente, come nell'archivio. attive: correzioni che la sua app sta già ripetendo. tiene: falso se sul suo dispositivo l'app non è impostata. */
  constructor({ codice, attive, obiettivo = "", tiene = true, microfono, suCambio, suEffetto = () => {}, abitudini = {} }) {
    this.negati = new Set(); this.suEffetto = suEffetto; this.abitudini = abitudini; this.ultime = {}; this.momenti = {}; this.primo = { uguali: 0, su: 0 };
    this.obiettivo = obiettivo; this.tiene = tiene; this.nonDette = {}; this.codice = codice; this.attive = attive; this.suCambio = suCambio; this.lista = []; this.scia = []; this.aperte = []; this.regole = {}; this.rip = -1;
    this.traccia = microfono; this.messaggio = null; this.mic = microfono && new Microfono(microfono); this.pronta = archivio.tutte("voci").then(l => { this.lista = [...l.filter(c => c.paziente === codice && c.stato !== "inviata"), ...this.lista]; suCambio(); }).catch(e => console.warn("archivio", e));
  }
  /** Errori che l'app sa riconoscere nell'esercizio in corso. */
  errori(r) { if (!r) return; this.regole[r.exercise] = r.errors; this.lato = r.side; }
  /** Ogni immagine: m è il messaggio "p" del paziente. */
  dati(m) {
    const t = performance.now(); this.ora = m;
    if (m.p && t - (this.scia.at(-1)?.t || 0) >= 900 / HZ) this.scia.push({ t, w: m.w, h: m.h, p: m.p, e: m.k || [] });
    while (this.scia.length && this.scia[0].t < t - PRIMA - DOPO - 500) this.scia.shift();
    if (m.n !== undefined && m.n !== this.rip) {
      // la prima ripetizione che finisce dopo il tocco è quella corretta; le altre dicono se la correzione è servita
      // gli errori che l'app avrebbe corretto e il fisioterapista no: a fine seduta gli si chiede chi aveva ragione
      if (m.n > this.rip && this.rip >= 0) for (const e of m.z || []) { const k = [m.e, this.lato || "", e].join(), v = this.nonDette[k] ??= { esercizio: m.e, lato: this.lato || "", errore: e, volte: 0 }; v.volte++; v.angoli = m.g || {}; v.picco = m.u || 0; }
      if (m.n > this.rip && this.rip >= 0) {
        for (const c of this.lista) if (c.seguito && c.esercizio === m.e && c.ripetizioniDopo.length < DOPO_RIP) { c.ripetizioniDopo.push(m.z || []); if (!this.aperte.includes(c)) { this.#salva(c); this.suEffetto(c); } }
        const u = this.ultime[m.e + (this.lato || "")] ??= []; u.push(m.z || []); if (u.length > 3) u.shift();
        if (m.z?.length) this.#momento(m, t);
      }
      this.inizioRip = t;
      this.rip = m.n;
    }
  }
  /** Una ripetizione con un errore: per ogni errore si tiene la più chiara, con il movimento, da rivedere a fine seduta. */
  #momento(m, t) {
    const regole = this.regole[m.e] || [], p = k => regole.find(r => r.key === k)?.priority ?? 9, z = m.z.filter(k => p(k) < 9).sort((a, b) => p(a) - p(b)), k = z[0]; if (!k) return;
    const chiave = [m.e, this.lato || "", k].join(), o = this.momenti[chiave] ??= { esercizio: m.e, lato: this.lato || "", errore: k, volte: 0, peso: -1 }; o.volte++;
    const da = Math.max(t - PRIMA - DOPO, (this.inizioRip || 0) - 300), s = this.scia.filter(x => x.t >= da), peso = z.length + s.filter(x => x.e.includes(k)).length / Math.max(1, s.length); if (s.length < 8 || peso <= o.peso) return;
    const parti = regole.find(r => r.key === k)?.parts || [];
    Object.assign(o, { peso, ripetizione: m.n, testo: regole.find(r => r.key === k).text, priorita: p(k), parte: Object.keys(PARTI).find(x => PARTI[x].segmento === parti[0]) || null, movimento: { w: s[0].w, h: s[0].h, f: s.map(x => [Math.round(x.t - s[0].t), ...x.p]) } });
  }
  /** Le tre ripetizioni più importanti: prima gli errori che contano di più, poi i più frequenti. */
  daRivedere() {
    return Object.values(this.momenti).filter(o => o.movimento).sort((a, b) => a.priorita - b.priorita || b.volte - a.volte).slice(0, 3)
      .map(({ peso, priorita, ...o }) => ({ ...o, corretto: this.lista.some(c => c.seguito && c.esercizio === o.esercizio && c.errore === o.errore) }));
  }
  /** Errori ripetuti che ha visto l'app e che il fisioterapista non ha corretto in questa seduta. lista: le correzioni della seduta. */
  lasciati(lista) { return Object.values(this.nonDette).filter(v => v.volte > 1 && !lista.some(c => c.esercizio === v.esercizio && c.errore === v.errore)).map(v => ({ esercizio: v.esercizio, errore: v.errore, volte: v.volte })); }
  /** Quante volte l'app era d'accordo: errori che ha visto anche lei, che le sono sfuggiti, e che ha visto solo lei (forse di troppo, non per forza sbagliati). lista: le correzioni della seduta. */
  conto(lista) {
    const mie = lista.filter(c => c.seguito && c.erroriVisti && c.errore), insieme = mie.filter(c => c.erroriVisti.includes(c.errore)).length;
    return { primo: this.primo, insieme, sfuggiti: mie.length - insieme, soloApp: Object.values(this.nonDette).filter(v => v.volte > 1 && !lista.some(c => c.esercizio === v.esercizio && c.errore === v.errore)).length };
  }
  /** Errori visti dall'app almeno due volte e mai corretti dal fisioterapista: i più frequenti, al massimo tre. */
  dubbi() {
    return Object.values(this.nonDette).filter(v => v.volte > 1 && !this.negati.has([v.esercizio, v.lato, v.errore].join()) && !this.lista.some(c => c.esercizio === v.esercizio && c.errore === v.errore)).sort((a, b) => b.volte - a.volte).slice(0, 3)
      .map(v => ({ ...v, testo: (this.regole[v.esercizio] || []).find(r => r.key === v.errore)?.text || v.errore }));
  }
  /** Quello che ha appena detto, riconosciuto dal computer (ascolto.js): { testo, errore }. Se ha anche toccato il corpo è la stessa correzione. */
  detto(d) {
    const u = this.aperte.at(-1); if (u && performance.now() - u.t0 < 8000) { u.testo ||= d.testo; u.sentito ||= d.errore; return u.parte ? null : u; }
    this.segna({ testo: d.testo }, true); const c = this.aperte.at(-1); if (c) c.sentito = d.errore; return c;
  }
  /** Una correzione appena data. Tocco e frase subito dopo sulla stessa parte sono la stessa. aVoce: si salva ciò che si è appena detto. */
  segna({ parte = null, freccia, testo = "" }, aVoce) {
    const o = this.ora; if (!o?.e) return; const t = performance.now(), u = this.aperte.at(-1);
    if (u && parte && u.parte === parte && t - u.t0 < 8000) { u.testo = testo || u.testo; u.freccia = freccia || u.freccia; return u; }
    const c = { v: 1, id: archivio.nuovoId(), paziente: this.codice, stato: "bozza", quando: new Date().toISOString(), esercizio: o.e, lato: this.lato || "", ripetizione: o.r, fase: o.f, parte, freccia, testo, errore: "", misure: o.m, angoli: o.g || {}, movimento: null, primaRip: [...(this.ultime[o.e + (this.lato || "")] || [])], ripetizioniDopo: [], audio: null };
    Object.defineProperties(c, { t0: { value: t }, seguito: { value: true } }); this.lista.push(c); this.aperte.push(c); this.suCorrezione?.(c);
    c.fine = setTimeout(() => this.#finisci(c, aVoce), aVoce ? 600 : Math.max(DOPO, VOCE_DOPO * 1000)); this.suCambio(); return c;
  }
  #finisci(c, aVoce) {
    clearTimeout(c.fine); delete c.fine; if (!this.aperte.includes(c)) return; this.aperte.splice(this.aperte.indexOf(c), 1);
    const passati = (performance.now() - c.t0) / 1000; c.audio = this.mic?.ultimi(aVoce ? CODA : Math.min(CODA, VOCE_PRIMA + passati)) || null;
    const s = this.scia.filter(x => x.t >= c.t0 - PRIMA && x.t <= c.t0 + DOPO); if (s.length) c.movimento = { w: s[0].w, h: s[0].h, f: s.map(x => [Math.round(x.t - c.t0), ...x.p]) };
    // l'errore che l'app vedeva in quel momento, meglio se riguarda la parte toccata; se non ne vedeva, quello della ripetizione appena finita
    const seg = PARTI[c.parte]?.segmento, regole = this.regole[c.esercizio] || [], conta = {}; for (const x of s) for (const e of x.e) conta[e] = (conta[e] || 0) + 1; for (const e of c.ripetizioniDopo[0] || []) conta[e] ??= 0.5;
    const tocca = e => regole.find(r => r.key === e)?.parts.includes(seg), visti = Object.keys(conta).filter(e => regole.some(r => r.key === e)).sort((a, b) => tocca(b) - tocca(a) || conta[b] - conta[a]);
    c.erroriVisti = visti; c.errore = regole.some(r => r.key === c.sentito) ? c.sentito : seg === undefined || visti.some(tocca) ? visti.find(tocca) || visti[0] || "" : ""; c.testo ||= regole.find(r => r.key === c.errore)?.text || "";
    // con più errori insieme: l'app avrebbe scelto lo stesso?
    if (visti.length > 1 && visti.includes(c.errore)) { this.primo.su++; if (primoDellApp(visti, regole, this.abitudini[c.esercizio]) === c.errore) this.primo.uguali++; }
    this.#salva(c); this.suCambio(); this.suEffetto(c);
  }
  #salva(c) { return archivio.metti("voci", c).catch(e => console.warn("correzione non salvata", e)); }
  chiudiAperte() { for (const c of [...this.aperte]) this.#finisci(c); }

  /** Applica le scelte della schermata finale. manda(m) è falso se il paziente non è più collegato. Restituisce quante ne partono. */
  async conferma({ scelte, togli: daTogliere, giudizi = [], obiettivo, ordine }, manda) {
    if (!this.tiene) manda = () => false;   // si riprovano a consegnare alla prossima diretta
    const buone = scelte.filter(x => x.tieni).map(x => x.c); for (const x of scelte) if (!x.tieni) await archivio.togli("voci", x.c.id);
    let ok = true; for (const c of buone) for (let i = 0; ok && c.usaVoce && c.audio && i < c.audio.length; i += 12000) ok = manda({ t: "voce", id: c.id, d: c.audio.slice(i, i + 12000) });
    // un errore che l'app conosce ma non aveva visto: lo sa solo adesso, che il fisioterapista l'ha confermato
    for (const c of buone) if (ok && c.errore && c.erroriVisti && !c.erroriVisti.includes(c.errore)) manda({ t: "giudizio", g: { esercizio: c.esercizio, errore: c.errore, lato: c.lato, giudizio: "mancato", angoli: c.angoli || {}, picco: Math.round(c.misure?.principale || 0) } });
    for (const g of giudizi) if (g.giudizio === "falso") ok &&= manda({ t: "giudizio", g });
    const o = obiettivo && { testo: obiettivo.testo }; if (obiettivo?.audio) for (let i = 0; ok && i < obiettivo.audio.length; i += 12000) ok = manda({ t: "voce", id: "obiettivo", d: obiettivo.audio.slice(i, i + 12000) });
    ok &&= manda({ t: "correzioni", obiettivo: o, ordine, togli: daTogliere, aggiungi: buone.map(c => ({ id: c.id, esercizio: c.esercizio, errore: c.errore, lato: c.lato, segmento: PARTI[c.parte]?.segmento ?? -1, testo: c.testo })) });
    for (const c of buone) { c.stato = "da inviare"; await this.#salva(c); } this.inViaggio = ok ? buone : []; this.lista = ok ? [] : buone; this.suCambio(); return ok ? buone.length : 0;
  }
  /** L'app del paziente conferma di averle salvate. */
  async arrivate(m) { this.attive = m.attive; this.obiettivo = m.obiettivo || ""; this.messaggio = m.messaggio || null; this.tiene = m.tiene; for (const c of this.inViaggio || []) { c.stato = "inviata"; await this.#salva(c); } this.inViaggio = []; }
  chiudi() { this.smetti?.(); for (const c of this.aperte) clearTimeout(c.fine); this.mic?.chiudi(); this.fermo = true; }
}

// ------------------------------------------------------------------ schermata di fine seduta
const el = (n, dati = {}, ...dentro) => { const x = Object.assign(document.createElement(n), dati); x.append(...dentro); return x; };
let suono = null;
const faiSentire = audio => { suono?.pause(); suono = new Audio("data:audio/wav;base64," + audio); suono.play().catch(() => {}); };
/** «Registra un messaggio per lui»: si riascolta prima di mandarlo. valore() è undefined se non cambia niente, con testo vuoto e senza audio se va tolto. */
function messaggioPerLui(registro) {
  const c = registro.messaggio; let audio = null, reg = null, togliere = false, conto = 0;
  const testo = el("input", { maxLength: 200, placeholder: "Per esempio: ottimo lavoro oggi, continua così" }), stato = el("p", { className: "tenue" }), riga = el("div", { className: "riga" }); stato.setAttribute("role", "status");
  const riascolta = el("button", { type: "button", textContent: "Riascolta", hidden: true, onclick: () => faiSentire(audio) }), butta = el("button", { type: "button", textContent: "Cancella", hidden: true, onclick: () => { suono?.pause(); audio = null; disegna(); } });
  const registra = el("button", { type: "button", hidden: !registro.traccia || registro.traccia.readyState !== "live", onclick: () => reg ? smetti() : comincia() });
  const disegna = (t = "") => { registra.textContent = reg ? "Ho finito" : audio ? "Registralo di nuovo" : "Registra un messaggio per lui"; registra.setAttribute("aria-pressed", !!reg); riascolta.hidden = butta.hidden = !!reg || !audio; stato.textContent = t || (audio ? "Riascoltalo: parte solo quando salvi." : ""); stato.hidden = !stato.textContent; };
  // mentre registra il paziente non lo sente: si ascolta una copia del microfono e la chiamata resta muta
  async function comincia() {
    suono?.pause(); const mia = registro.traccia, era = mia.enabled, copia = mia.clone(); copia.enabled = true; mia.enabled = false; const mic = new Microfono(copia, DURA_MESSAGGIO + 1); reg = { mic, chiudi: () => { clearInterval(conto); mic.chiudi(); copia.stop(); mia.enabled = era; reg = null; registro.smetti = null; } }; registro.smetti = () => reg?.chiudi(); const questa = reg; disegna("Un momento…");
    await mic.pronto; if (reg !== questa) return; if (!mic.a || !mic.sorgente) { reg.chiudi(); disegna("Non riesco a registrare. Puoi scriverlo qui sotto."); return; }
    reg.da = performance.now(); const resta = () => { const s = DURA_MESSAGGIO - (performance.now() - questa.da) / 1000; if (s <= 0) smetti(); else stato.textContent = `Parla pure, adesso non ti sente. Ancora ${Math.ceil(s)} second${Math.ceil(s) === 1 ? "o" : "i"}.`; }; stato.hidden = false; resta(); conto = setInterval(resta, 250);
  }
  function smetti() { if (!reg) return; const s = reg.da ? Math.min(DURA_MESSAGGIO, (performance.now() - reg.da) / 1000 + 0.2) : 0, a = s ? reg.mic.ultimi(s, campioni(Math.max(s, 1))) : null; reg.chiudi(); if (a) audio = a; disegna(a ? "" : "Non ho sentito la tua voce, riprova."); }
  const adesso = c && el("div", { className: "riga" }, el("p", { textContent: `Adesso nella sua app: ${c.testo ? `«${c.testo}»` : "un messaggio a voce"}${c.voce && c.testo ? ", con la tua voce" : ""}.` })), via = c && el("button", { type: "button", textContent: "Toglilo", onclick: () => { togliere = !togliere; via.textContent = togliere ? "Rimettilo" : "Toglilo"; adesso.classList.toggle("scartata", togliere); } }); adesso?.append(via);
  riga.append(registra, riascolta, butta); disegna();
  return { smetti, nodo: el("div", { className: "lavoro messaggio" }, el("h3", { textContent: "Un messaggio per lui" }), el("p", { className: "tenue", textContent: `Lo trova nella prima schermata e lo ascolta con un tocco. Al massimo ${DURA_MESSAGGIO} secondi.${c ? " Uno nuovo prende il posto di quello di adesso." : ""}` }), ...(adesso ? [adesso] : []), riga, stato, el("label", {}, "Se vuoi, scrivilo anche", testo)),
    valore: () => { const t = testo.value.trim(); return t || audio ? { testo: t, audio } : togliere ? { testo: "", audio: null } : undefined; } };
}
function rivedi(c, tela, sempre) {
  const m = c.movimento, g = tela.getContext("2d"), f = m.f.map(r => Array.from({ length: 17 }, (_, i) => [r[1 + 3 * i], r[2 + 3 * i], r[3 + 3 * i] / 100])), t0 = m.f[0][0], dura = m.f.at(-1)[0] - t0 + 500;
  // si inquadra tutto lo spazio in cui si muove la figura
  const v = f.flat().filter(p => p[2] >= 0.5), h = Math.max(...f.map(p => statura(p))), x0 = Math.min(...v.map(p => p[0])) - h * 0.2, x1 = Math.max(...v.map(p => p[0])) + h * 0.2, y0 = Math.min(...v.map(p => p[1])) - h * 0.12, y1 = Math.max(...v.map(p => p[1])) + h * 0.08, k = Math.min(tela.width / (x1 - x0), tela.height / (y1 - y0));
  const via = performance.now(); (function giro() {
    if (!tela.isConnected) return; requestAnimationFrame(giro); const t = t0 + (performance.now() - via) % dura; let i = m.f.findIndex(r => r[0] > t); i = i < 0 ? f.length - 1 : Math.max(0, i - 1);
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = COLORI.fondo; g.fillRect(0, 0, tela.width, tela.height); g.setTransform(k, 0, 0, k, tela.width / 2 - k * (x0 + x1) / 2, tela.height / 2 - k * (y0 + y1) / 2);
    disegnaFigura(g, f[i]); disegnaScheletro(g, f[i]); if ((sempre || t > 0) && c.parte) disegnaIndicazione(g, f[i], c, performance.now() / 1000);
  })();
}
/** Il conto in parole semplici, vuoto se non c'è niente da dire. */
export function ragione(c) {
  const n = c.insieme + c.sfuggiti, r = []; if (n) r.push(n === 1 ? (c.insieme ? "La tua correzione l'aveva vista anche l'app." : "La tua correzione all'app era sfuggita.") : `Delle tue ${n} correzioni l'app ne aveva viste ${c.insieme}.`);
  if (c.soloApp) r.push(c.soloApp === 1 ? "Un errore l'ha visto solo l'app." : `${c.soloApp} errori li ha visti solo l'app.`); return r;
}
/** Le ripetizioni da rivedere, una accanto all'altra. sotto(m): che cosa aggiungere sotto a ciascuna. */
export function disegnaMomenti(momenti, sotto = () => []) {
  return el("div", { className: "momenti" }, ...momenti.map(m => {
    const tela = el("canvas", { width: 300, height: 340 }); tela.setAttribute("aria-label", "La ripetizione, rifatta dalla figura"); queueMicrotask(() => rivedi(m, tela, true));
    return el("figure", {}, tela, el("figcaption", {}, el("strong", { textContent: m.testo }), el("small", { textContent: `${ESERCIZI[m.esercizio]?.nome || m.esercizio}, ripetizione ${m.ripetizione}. ${m.volte === 1 ? "Una volta" : m.volte + " volte"} nella seduta.` }), ...sotto(m)));
  }));
}
/** Disegna la revisione nel riquadro. imparato: come corregge, da ordine.js. chiude: si sta uscendo dalla seduta. Risolve con { scelte, togli } oppure null se si torna indietro, o "dopo". */
export function revisione(box, registro, chiude, imparato = () => ({})) {
  registro.chiudiAperte(); const abitudini = imparato(); const togliere = new Set();
  return new Promise(ok => {
    const messaggio = messaggioPerLui(registro), via = r => { registro.smetti?.(); suono?.pause(); box.hidden = true; box.replaceChildren(); ok(r); };
    const voci = registro.lista.map(c => {
      const regole = registro.regole[c.esercizio] || [], s = { c, tieni: !!c.testo }; c.usaVoce ??= !!c.audio;
      const tela = el("canvas", { width: 300, height: 340 }); tela.setAttribute("aria-label", "Il movimento della figura intorno alla correzione"); if (c.movimento) queueMicrotask(() => rivedi(c, tela)); else tela.hidden = true;
      const frase = el("input", { value: c.testo, maxLength: 90, required: s.tieni, placeholder: "Scrivi la frase da ripetere" }), quando = el("select"), tieni = el("input", { type: "checkbox", checked: s.tieni }), voce = el("input", { type: "checkbox", checked: c.usaVoce });
      const noti = regole.length || !c.errore ? regole : [{ key: c.errore, text: c.errore }];
      quando.append(...noti.map(r => new Option(`quando l'app direbbe «${r.text}»`, r.key)), new Option("all'inizio dell'esercizio, come promemoria", "")); quando.value = c.errore;
      frase.oninput = () => { c.testo = frase.value.trim(); if (c.testo && !tieni.checked) { tieni.checked = true; tieni.onchange(); } };   // un tocco senza parole valeva solo in quel momento: si tiene se gli si dà una frase
      quando.onchange = () => (c.errore = quando.value); voce.onchange = () => (c.usaVoce = voce.checked);
      const art = el("article", {}, tela, el("div", {},
        el("h3", { textContent: `${c.parte ? PARTI[c.parte].nome : "Solo a voce"}, ${(ESERCIZI[c.esercizio]?.nome || c.esercizio).toLowerCase()}` }), el("p", { className: "tenue", textContent: `${new Date(c.quando).toLocaleString("it-IT", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}, dopo ${c.ripetizione} ripetizion${c.ripetizione === 1 ? "e" : "i"}` }), ...(effetto(c) ? [el("p", { className: "effetto " + effetto(c).esito, textContent: fraseEffetto(effetto(c)) })] : []),
        el("label", {}, "Che cosa dice l'app", frase), el("label", {}, "Quando lo dice", quando),
        c.audio ? el("div", { className: "riga" }, el("button", { type: "button", textContent: "Riascolta la tua voce", onclick: () => { suono?.pause(); suono = new Audio("data:audio/wav;base64," + c.audio); suono.play().catch(() => {}); } }), el("label", { className: "spunta" }, voce, "Usa la mia voce")) : el("p", { className: "tenue", textContent: "Qui non hai parlato: la dirà la voce dell'app." }),
        el("label", { className: "spunta" }, tieni, "Tieni questa correzione")));
      tieni.onchange = () => { s.tieni = tieni.checked; frase.required = s.tieni; art.classList.toggle("scartata", !s.tieni); }; tieni.onchange(); return { s, art, frase };
    });
    const attive = registro.attive.map(a => { const b = el("button", { type: "button", textContent: "Togli" }), li = el("li", {}, el("span", {}, a.testo, el("small", { textContent: `${ESERCIZI[a.esercizio]?.nome || a.esercizio}. ${a.dette ? `Ripetuta ${a.dette === 1 ? "una volta" : a.dette + " volte"}, subito dopo l'errore è sparito ${a.riuscite === 1 ? "una volta" : a.riuscite + " volte"}` : a.errore ? "Non ancora ripetuta" : "Promemoria all'inizio"}` })), b);
      b.onclick = () => { const via = !togliere.has(a.id); via ? togliere.add(a.id) : togliere.delete(a.id); li.classList.toggle("scartata", via); b.textContent = via ? "Rimetti" : "Togli"; }; return li; });
    // la cosa su cui lavorare: una sola, scritta o detta
    const prima = {}; for (const c of registro.lista) if (c.testo) prima[c.testo] = (prima[c.testo] || 0) + 1; const spesso = Object.entries(prima).sort((a, b) => b[1] - a[1])[0]?.[0] || "";
    const cosa = el("input", { value: registro.obiettivo || spesso, maxLength: 90, placeholder: "Per esempio: piega le ginocchia lentamente" }); let audio = null, da = 0;
    const ascolta = el("button", { type: "button", textContent: "Riascolta", hidden: true, onclick: () => { suono?.pause(); suono = new Audio("data:audio/wav;base64," + audio); suono.play().catch(() => {}); } });
    const dillo = el("button", { type: "button", textContent: "Dillo con la tua voce", hidden: !registro.mic, onclick: () => {
      if (!da) { da = performance.now(); dillo.textContent = "Ho finito"; dillo.setAttribute("aria-pressed", true); return; }
      audio = registro.mic.ultimi(Math.min(CODA + VOCE_DOPO, (performance.now() - da) / 1000 + 0.3)); da = 0; dillo.setAttribute("aria-pressed", false); dillo.textContent = audio ? "Ripetilo" : "Non ho sentito, riprova"; ascolta.hidden = !audio; } });
    const lavoro = el("div", { className: "lavoro" }, el("label", {}, "La cosa su cui lavorare fino alla prossima seduta", cosa), el("p", { className: "tenue", textContent: "L'app gliela ricorda all'inizio di ogni esercizio. Una sola, breve. Lascia vuoto per non dire niente." }), el("div", { className: "riga" }, dillo, ascolta));
    // chi aveva ragione, l'app o il fisioterapista che non ha corretto
    const dubbi = registro.dubbi().map(d => { const x = { d, bene: null }, si = el("button", { type: "button", textContent: "Andava bene" }), no = el("button", { type: "button", textContent: "Era un errore" }), preme = v => { x.bene = x.bene === v ? null : v; si.setAttribute("aria-pressed", x.bene === true); no.setAttribute("aria-pressed", x.bene === false); }; preme(null);
      si.onclick = () => preme(true); no.onclick = () => preme(false); x.li = el("li", {}, el("span", {}, `«${d.testo}»`, el("small", { textContent: `${ESERCIZI[d.esercizio]?.nome || d.esercizio}, ${d.volte} ripetizioni` })), x.scelta = el("div", { className: "riga" }, si, no)); return x; });
    // le ripetizioni da rivedere: se è un errore non corretto, la domanda sta sotto alla figura e non si ripete nell'elenco
    const momenti = registro.daRivedere(), sotto = m => { const x = dubbi.find(x => x.d.esercizio === m.esercizio && x.d.lato === m.lato && x.d.errore === m.errore); if (!x) return m.corretto ? [el("small", { textContent: "L'hai corretto tu." })] : []; x.mostrato = true; return [el("small", { textContent: "Non hai detto niente. Aveva ragione l'app?" }), x.scelta]; };
    const figure = momenti.length ? [el("div", {}, el("h3", { textContent: momenti.length === 1 ? "La ripetizione da rivedere" : `Le ${momenti.length} ripetizioni da rivedere` }), disegnaMomenti(momenti, sotto))] : [], altri = dubbi.filter(x => !x.mostrato);
    // che cosa ha imparato da come corregge: vale solo se lui lo lascia spuntato
    const nomi = (id, l) => l.map(k => `«${registro.regole[id].find(r => r.key === k)?.text || k}»`), abito = Object.entries(abitudini).map(([id, a]) => { const si = el("input", { type: "checkbox", checked: true }), p = nomi(id, a.primi), l = nomi(id, a.lascia);
      return { id, a, si, li: el("li", {}, el("div", {}, el("strong", { textContent: ESERCIZI[id]?.nome || id }), ...(p.length ? [el("p", { textContent: `Correggi prima ${p[0]}, poi ${p.slice(1).join(", poi ")}.` })] : []), ...(l.length ? [el("p", { textContent: `Di solito lasci passare ${l.join(" e ")}.` })] : [])), el("label", { className: "spunta" }, si, "Giusto")) }; });
    const lezione = abito.length ? [el("div", {}, el("h3", { textContent: "Ho imparato questo da te" }), el("p", { className: "tenue", textContent: "Quando è da solo, l'app corregge in quest'ordine e dice quello che lasci passare solo se insiste. Le correzioni di sicurezza restano sempre davanti. Togli la spunta se ho capito male." }), el("ul", {}, ...abito.map(x => x.li)))] : [];
    const avviso = el("p", { className: "avviso", hidden: true }); avviso.setAttribute("role", "alert");
    const salva = el("button", { className: "primo", type: "button", textContent: chiude ? "Salva e chiudi la seduta" : "Salva e torna alla seduta", onclick: () => {
      const vuota = voci.find(v => v.s.tieni && !v.s.c.testo); if (vuota) { avviso.textContent = "Manca una frase: scrivila, oppure non tenere quella correzione."; avviso.hidden = false; vuota.frase.focus(); return; }
      const chiave = c => [c.esercizio, c.errore, c.lato].join(), tenute = voci.filter(v => v.s.tieni && v.s.c.errore), doppia = tenute.find((v, i) => tenute.findIndex(u => chiave(u.s.c) === chiave(v.s.c)) < i);
      if (doppia) { avviso.textContent = "Due correzioni sono legate allo stesso errore: tienine una sola, oppure cambia quando dirla."; avviso.hidden = false; doppia.art.scrollIntoView({ block: "center" }); return; }
      const testo = cosa.value.trim(); messaggio.smetti();
      via({ messaggio: registro.tiene ? messaggio.valore() : undefined, scelte: voci.map(v => v.s), togli: [...togliere], obiettivo: testo !== registro.obiettivo || audio ? { testo, audio: testo ? audio : null } : undefined,
        giudizi: dubbi.filter(x => x.bene !== null).map(x => ({ esercizio: x.d.esercizio, errore: x.d.errore, lato: x.d.lato, giudizio: x.bene ? "falso" : "confermato", angoli: x.d.angoli, picco: Math.round(x.d.picco) })),
        ordine: abito.length ? Object.fromEntries(abito.map(x => [x.id, x.si.checked ? { primi: x.a.primi, lascia: x.a.lascia } : {}])) : undefined }); } });
    const titolo = el("h2", { id: "revT", tabIndex: -1, textContent: chiude ? "Prima di chiudere" : "Che cosa ricordare al paziente" });
    box.replaceChildren(titolo, lavoro,
      ...(registro.tiene ? [] : [el("p", { className: "avviso", textContent: "Sul dispositivo del paziente l'app non è ancora impostata: tengo tutto qui e te lo ripropongo alla prossima seduta." })]),
      ...figure, ...lezione,
      ...(altri.length ? [el("div", {}, el("h3", { textContent: "Qui non hai detto niente: aveva ragione l'app?" }), el("p", { className: "tenue", textContent: "L'app avrebbe corretto questo. La tua risposta la tara sul paziente." }), el("ul", {}, ...altri.map(x => x.li)))] : []),
      el("div", {}, el("h3", { textContent: "Le tue correzioni" }), el("p", { className: "tenue", textContent: "Quando il paziente è da solo e rifà lo stesso errore, l'app gli ripete quelle che tieni." }), ...ragione(registro.conto(registro.lista)).map(t => el("p", { textContent: t }))), ...voci.map(v => v.art),
      ...(voci.length ? [] : [el("p", { className: "tenue", textContent: "In questa seduta non ce ne sono di nuove." })]), ...(attive.length ? [el("div", {}, el("h3", { textContent: "Già salvate nelle sedute prima" }), el("ul", {}, ...attive))] : []), avviso,
      ...(registro.tiene ? [messaggio.nodo] : []), el("div", { className: "riga" }, salva, ...(chiude && voci.length ? [el("button", { type: "button", textContent: "Chiudi e decidi la prossima volta", onclick: () => via("dopo") })] : []), el("button", { type: "button", textContent: "Torna alla seduta", onclick: () => via(null) })));
    box.hidden = false; box.scrollTop = 0; titolo.focus();
  });
}
