// Le correzioni date in diretta, salvate solo se il paziente ha detto di sì.
// Qui, dal fisioterapista: momento, errore, frase, voce del fisioterapista e movimento della figura intorno al tocco. Mai il video, mai la voce del paziente.
// Al paziente vanno solo quelle approvate a fine seduta, senza il movimento.
import { ESERCIZI, PARTI, COLORI, disegnaFigura, disegnaScheletro, disegnaIndicazione, statura } from "./corpo.js";

const PRIMA = 3000, DOPO = 4000, HZ = 10;            // movimento tenuto intorno al tocco, in millisecondi
const VOCE_PRIMA = 2, VOCE_DOPO = 5, CODA = 7;       // voce tenuta intorno al tocco, in secondi

// ------------------------------------------------------------------ archivio su questo computer, cifrato con una chiave che il browser non fa uscire
const fatto = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let base;
async function archivio() {
  return base ??= (async () => {
    const r = indexedDB.open("fisio-correzioni", 1); r.onupgradeneeded = () => { r.result.createObjectStore("chiave"); r.result.createObjectStore("voci"); };
    const db = await fatto(r); let k = await fatto(db.transaction("chiave").objectStore("chiave").get(1));
    if (!k) { k = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); await fatto(db.transaction("chiave", "readwrite").objectStore("chiave").put(k, 1)); }
    return { db, k };
  })();
}
async function scrivi(c) {
  const { db, k } = await archivio(), iv = crypto.getRandomValues(new Uint8Array(12)), dati = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, new TextEncoder().encode(JSON.stringify(c)));
  await fatto(db.transaction("voci", "readwrite").objectStore("voci").put({ iv, dati }, c.id));
}
async function togli(id) { const { db } = await archivio(); await fatto(db.transaction("voci", "readwrite").objectStore("voci").delete(id)); }
export async function tutte() {
  const { db, k } = await archivio(), l = [];
  for (const v of await fatto(db.transaction("voci").objectStore("voci").getAll())) try { l.push(JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: v.iv }, k, v.dati)))); } catch (e) { console.warn("correzione illeggibile", e); }
  return l.sort((a, b) => a.quando.localeCompare(b.quando));
}
export async function cancellaTutte() { const { db } = await archivio(); await fatto(db.transaction("voci", "readwrite").objectStore("voci").clear()); }

// ------------------------------------------------------------------ voce del fisioterapista
/** Tiene in memoria gli ultimi secondi del microfono; se ne salva un pezzo solo quando si dà una correzione. */
class Microfono {
  constructor(traccia) { this.pezzi = []; this.n = 0; this.pronto = this.#apri(traccia).catch(e => console.warn("voce non salvata", e)); }
  async #apri(traccia) {
    const a = this.a = new AudioContext(); await a.audioWorklet.addModule(new URL("voce-lavoro.js", import.meta.url)); if (a.state === "suspended") await a.resume();
    const nodo = new AudioWorkletNode(a, "voce-fisio"), muto = a.createGain(); muto.gain.value = 0;
    this.sorgente = a.createMediaStreamSource(new MediaStream([traccia])); this.sorgente.connect(nodo).connect(muto).connect(a.destination);
    nodo.port.onmessage = e => { this.pezzi.push(e.data); this.n += e.data.length; while (this.n > (CODA + VOCE_DOPO) * a.sampleRate) this.n -= this.pezzi.shift().length; };
  }
  /** Gli ultimi secondi come WAV in base64, senza i silenzi ai bordi; null se non si è parlato. */
  ultimi(s) {
    if (!this.n) return null; const f = this.a.sampleRate, tutto = new Float32Array(this.n); let o = 0; for (const p of this.pezzi) { tutto.set(p, o); o += p.length; }
    const x = tutto.subarray(Math.max(0, tutto.length - Math.round(s * f))), passo = f / 16000, y = new Float32Array(Math.floor(x.length / passo));
    for (let i = 0; i < y.length; i++) { const a = Math.floor(i * passo), b = Math.max(a + 1, Math.floor((i + 1) * passo)); let t = 0; for (let j = a; j < b; j++) t += x[j]; y[i] = t / (b - a); }
    const q = 320, forza = Array.from({ length: Math.floor(y.length / q) }, (_, i) => Math.sqrt(y.subarray(i * q, (i + 1) * q).reduce((t, v) => t + v * v, 0) / q)), max = Math.max(...forza, 0); if (max < 0.01) return null;
    const parla = v => v > Math.max(0.006, max * 0.12), da = Math.max(0, forza.findIndex(parla) - 8), a = Math.min(forza.length, forza.findLastIndex(parla) + 10); if (a - da < 25) return null;
    const pezzo = y.subarray(da * q, a * q), punta = pezzo.reduce((t, v) => Math.max(t, Math.abs(v)), 0), k = Math.min(6, 0.85 / punta);
    const b = new DataView(new ArrayBuffer(44 + pezzo.length * 2)), testo = (p, t) => [...t].forEach((c, i) => b.setUint8(p + i, c.charCodeAt(0)));
    testo(0, "RIFF"); b.setUint32(4, 36 + pezzo.length * 2, true); testo(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 16000, true); b.setUint32(28, 32000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); testo(36, "data"); b.setUint32(40, pezzo.length * 2, true);
    pezzo.forEach((v, i) => b.setInt16(44 + i * 2, v * k * 32767, true));
    const u = new Uint8Array(b.buffer); let s64 = ""; for (let i = 0; i < u.length; i += 8192) s64 += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s64);
  }
  chiudi() { this.sorgente?.disconnect(); this.a?.close(); this.pezzi = []; this.n = 0; }
}

// ------------------------------------------------------------------ raccolta durante la seduta
const nuovoId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, "0")).join("");

export class Registro {
  /** codice: nome a caso del paziente. attive: correzioni che la sua app sta già ripetendo. */
  constructor({ codice, attive, microfono, suCambio }) {
    this.codice = codice; this.attive = attive; this.suCambio = suCambio; this.lista = []; this.scia = []; this.aperte = []; this.regole = {}; this.rip = -1;
    this.mic = microfono && new Microfono(microfono); this.pronta = tutte().then(l => { this.lista = [...l.filter(c => c.paziente === codice && c.stato !== "inviata"), ...this.lista]; suCambio(); }).catch(e => console.warn("archivio", e));
  }
  /** Errori che l'app sa riconoscere nell'esercizio in corso. */
  errori(r) { this.regole[r.exercise] = r.errors; this.lato = r.side; }
  /** Ogni immagine: m è il messaggio "p" del paziente. */
  dati(m) {
    const t = performance.now(); this.ora = m; const visti = [...(m.k || []), ...(m.n > this.rip && this.rip >= 0 ? m.z || [] : [])];
    this.alta = [...(this.alta || []).filter(x => x.t > t - 8000), { t, a: m.m.principale || 0, g: m.g }];
    // già giudicato: non si richiede finché l'app continua a segnalare lo stesso errore, ma alla ripetizione dopo sì
    if (this.giudicato && visti.includes(this.giudicato.errore)) this.giudicato.t = t; else if (this.giudicato && t - this.giudicato.t > 1000) this.giudicato = null;
    const nuovo = visti.find(x => x !== this.giudicato?.errore); if (nuovo) this.visto = { t, e: m.e, errore: nuovo, g: m.g };
    if (m.p && t - (this.scia.at(-1)?.t || 0) >= 900 / HZ) this.scia.push({ t, w: m.w, h: m.h, p: m.p, e: m.k || [] });
    while (this.scia.length && this.scia[0].t < t - PRIMA - DOPO - 500) this.scia.shift();
    if (m.n !== undefined && m.n !== this.rip) {
      // la prima ripetizione che finisce dopo il tocco è quella corretta; le altre dicono se la correzione è servita
      if (m.n > this.rip && this.rip >= 0) for (const c of this.lista) if (c.seguito && c.esercizio === m.e && c.ripetizioniDopo.length < 4) { c.ripetizioniDopo.push(m.z || []); if (!this.aperte.includes(c)) this.#salva(c); }
      this.rip = m.n;
    }
  }
  /** L'errore che l'app ha appena segnalato, o null: serve per dirle che ha sbagliato. */
  appenaVisto() { const v = this.visto; if (!v || performance.now() - v.t > 8000 || v.e !== this.ora?.e) return null; return { key: v.errore, text: (this.regole[v.e] || []).find(r => r.key === v.errore)?.text || v.errore }; }
  /** Giudizio su ciò che vede l'app, per tararla su questo paziente: "falso", "mancato" o "giusto". Al paziente arrivano solo numeri. */
  giudizio(tipo, dati = {}) {
    const alto = (this.alta || []).reduce((a, b) => (b.a > a.a ? b : a), { a: 0 }), v = tipo === "falso" ? this.visto : null; if (!this.ora?.e || tipo === "falso" && !this.appenaVisto()) return null; if (v) { this.giudicato = { errore: v.errore, t: performance.now() }; this.visto = null; }
    return { t: "giudizio", g: { esercizio: this.ora.e, errore: v?.errore || "", lato: this.lato || "", giudizio: tipo, angoli: v?.g || alto.g || {}, picco: Math.round(alto.a), ...dati } };
  }
  /** Una correzione appena data. Tocco e frase subito dopo sulla stessa parte sono la stessa. aVoce: si salva ciò che si è appena detto. */
  segna({ parte = null, freccia, testo = "" }, aVoce) {
    const o = this.ora; if (!o?.e) return; const t = performance.now(), u = this.aperte.at(-1);
    if (u && parte && u.parte === parte && t - u.t0 < 8000) { u.testo = testo || u.testo; u.freccia = freccia || u.freccia; return; }
    const c = { v: 1, id: nuovoId(), paziente: this.codice, stato: "bozza", quando: new Date().toISOString(), esercizio: o.e, lato: this.lato || "", ripetizione: o.r, fase: o.f, parte, freccia, testo, errore: "", misure: o.m, angoli: o.g || {}, movimento: null, ripetizioniDopo: [], audio: null };
    Object.defineProperties(c, { t0: { value: t }, seguito: { value: true } }); this.lista.push(c); this.aperte.push(c);
    c.fine = setTimeout(() => this.#finisci(c, aVoce), aVoce ? 600 : Math.max(DOPO, VOCE_DOPO * 1000)); this.suCambio();
  }
  #finisci(c, aVoce) {
    clearTimeout(c.fine); delete c.fine; if (!this.aperte.includes(c)) return; this.aperte.splice(this.aperte.indexOf(c), 1);
    const passati = (performance.now() - c.t0) / 1000; c.audio = this.mic?.ultimi(aVoce ? CODA : Math.min(CODA, VOCE_PRIMA + passati)) || null;
    const s = this.scia.filter(x => x.t >= c.t0 - PRIMA && x.t <= c.t0 + DOPO); if (s.length) c.movimento = { w: s[0].w, h: s[0].h, f: s.map(x => [Math.round(x.t - c.t0), ...x.p]) };
    // l'errore che l'app vedeva in quel momento, meglio se riguarda la parte toccata; se non ne vedeva, quello della ripetizione appena finita
    const seg = PARTI[c.parte]?.segmento, regole = this.regole[c.esercizio] || [], conta = {}; for (const x of s) for (const e of x.e) conta[e] = (conta[e] || 0) + 1; for (const e of c.ripetizioniDopo[0] || []) conta[e] ??= 0.5;
    const tocca = e => regole.find(r => r.key === e)?.parts.includes(seg), visti = Object.keys(conta).filter(e => regole.some(r => r.key === e)).sort((a, b) => tocca(b) - tocca(a) || conta[b] - conta[a]);
    c.erroriVisti = visti; c.errore = seg === undefined || visti.some(tocca) ? visti.find(tocca) || visti[0] || "" : ""; c.testo ||= regole.find(r => r.key === c.errore)?.text || "";
    this.#salva(c); this.suCambio();
  }
  #salva(c) { return scrivi(c).catch(e => console.warn("correzione non salvata", e)); }
  chiudiAperte() { for (const c of [...this.aperte]) this.#finisci(c); }

  /** Applica le scelte della schermata finale. manda(m) è falso se il paziente non è più collegato. Restituisce quante ne partono. */
  async conferma(scelte, daTogliere, manda) {
    const buone = scelte.filter(x => x.tieni).map(x => x.c); for (const x of scelte) if (!x.tieni) await togli(x.c.id);
    let ok = true; for (const c of buone) for (let i = 0; ok && c.usaVoce && c.audio && i < c.audio.length; i += 12000) ok = manda({ t: "voce", id: c.id, d: c.audio.slice(i, i + 12000) });
    // un errore che l'app conosce ma non aveva visto: lo sa solo adesso, che il fisioterapista l'ha confermato
    for (const c of buone) if (ok && c.errore && c.erroriVisti && !c.erroriVisti.includes(c.errore)) manda({ t: "giudizio", g: { esercizio: c.esercizio, errore: c.errore, lato: c.lato, giudizio: "mancato", angoli: c.angoli || {}, picco: Math.round(c.misure?.principale || 0) } });
    ok &&= manda({ t: "correzioni", togli: daTogliere, aggiungi: buone.map(c => ({ id: c.id, esercizio: c.esercizio, errore: c.errore, lato: c.lato, segmento: PARTI[c.parte]?.segmento ?? -1, testo: c.testo })) });
    for (const c of buone) { c.stato = "da inviare"; await this.#salva(c); } this.inViaggio = ok ? buone : []; this.lista = ok ? [] : buone; this.suCambio(); return ok ? buone.length : 0;
  }
  /** L'app del paziente conferma di averle salvate. */
  async arrivate(attive) { this.attive = attive; for (const c of this.inViaggio || []) { c.stato = "inviata"; await this.#salva(c); } this.inViaggio = []; }
  chiudi() { for (const c of this.aperte) clearTimeout(c.fine); this.mic?.chiudi(); this.fermo = true; }
}

// ------------------------------------------------------------------ schermata di fine seduta
const el = (n, dati = {}, ...dentro) => { const x = Object.assign(document.createElement(n), dati); x.append(...dentro); return x; };
let suono = null;
function rivedi(c, tela) {
  const m = c.movimento, g = tela.getContext("2d"), f = m.f.map(r => Array.from({ length: 17 }, (_, i) => [r[1 + 3 * i], r[2 + 3 * i], r[3 + 3 * i] / 100])), t0 = m.f[0][0], dura = m.f.at(-1)[0] - t0 + 500;
  // si inquadra tutto lo spazio in cui si muove la figura
  const v = f.flat().filter(p => p[2] >= 0.5), h = Math.max(...f.map(p => statura(p))), x0 = Math.min(...v.map(p => p[0])) - h * 0.2, x1 = Math.max(...v.map(p => p[0])) + h * 0.2, y0 = Math.min(...v.map(p => p[1])) - h * 0.12, y1 = Math.max(...v.map(p => p[1])) + h * 0.08, k = Math.min(tela.width / (x1 - x0), tela.height / (y1 - y0));
  const via = performance.now(); (function giro() {
    if (!tela.isConnected) return; requestAnimationFrame(giro); const t = t0 + (performance.now() - via) % dura; let i = m.f.findIndex(r => r[0] > t); i = i < 0 ? f.length - 1 : Math.max(0, i - 1);
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = COLORI.fondo; g.fillRect(0, 0, tela.width, tela.height); g.setTransform(k, 0, 0, k, tela.width / 2 - k * (x0 + x1) / 2, tela.height / 2 - k * (y0 + y1) / 2);
    disegnaFigura(g, f[i]); disegnaScheletro(g, f[i]); if (t > 0 && c.parte) disegnaIndicazione(g, f[i], c, performance.now() / 1000);
  })();
}
/** Disegna la revisione nel riquadro. chiude: si sta uscendo dalla seduta. Risolve con { scelte, togli } oppure null se si torna indietro, o "dopo". */
export function revisione(box, registro, chiude) {
  registro.chiudiAperte(); const togliere = new Set();
  return new Promise(ok => {
    const via = r => { suono?.pause(); box.hidden = true; box.replaceChildren(); ok(r); };
    const voci = registro.lista.map(c => {
      const regole = registro.regole[c.esercizio] || [], s = { c, tieni: true }; c.usaVoce ??= !!c.audio;
      const tela = el("canvas", { width: 300, height: 340 }); tela.setAttribute("aria-label", "Il movimento della figura intorno alla correzione"); if (c.movimento) queueMicrotask(() => rivedi(c, tela)); else tela.hidden = true;
      const frase = el("input", { value: c.testo, maxLength: 90, required: true, placeholder: "Scrivi la frase da ripetere" }), quando = el("select"), tieni = el("input", { type: "checkbox", checked: true }), voce = el("input", { type: "checkbox", checked: c.usaVoce });
      const noti = regole.length || !c.errore ? regole : [{ key: c.errore, text: c.errore }];
      quando.append(...noti.map(r => new Option(`quando l'app direbbe «${r.text}»`, r.key)), new Option("all'inizio dell'esercizio, come promemoria", "")); quando.value = c.errore;
      frase.oninput = () => (c.testo = frase.value.trim()); quando.onchange = () => (c.errore = quando.value); voce.onchange = () => (c.usaVoce = voce.checked);
      const art = el("article", {}, tela, el("div", {},
        el("h3", { textContent: `${c.parte ? PARTI[c.parte].nome : "Solo a voce"}, ${(ESERCIZI[c.esercizio]?.nome || c.esercizio).toLowerCase()}` }), el("p", { className: "tenue", textContent: `${new Date(c.quando).toLocaleString("it-IT", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}, dopo ${c.ripetizione} ripetizion${c.ripetizione === 1 ? "e" : "i"}` }),
        el("label", {}, "Che cosa dice l'app", frase), el("label", {}, "Quando lo dice", quando),
        c.audio ? el("div", { className: "riga" }, el("button", { type: "button", textContent: "Riascolta la tua voce", onclick: () => { suono?.pause(); suono = new Audio("data:audio/wav;base64," + c.audio); suono.play().catch(() => {}); } }), el("label", { className: "spunta" }, voce, "Usa la mia voce")) : el("p", { className: "tenue", textContent: "Qui non hai parlato: la dirà la voce dell'app." }),
        el("label", { className: "spunta" }, tieni, "Tieni questa correzione")));
      tieni.onchange = () => { s.tieni = tieni.checked; frase.required = s.tieni; art.classList.toggle("scartata", !s.tieni); }; return { s, art, frase };
    });
    const attive = registro.attive.map(a => { const b = el("button", { type: "button", textContent: "Togli" }), li = el("li", {}, el("span", {}, a.testo, el("small", { textContent: `${ESERCIZI[a.esercizio]?.nome || a.esercizio}. ${a.dette ? `Ripetuta ${a.dette === 1 ? "una volta" : a.dette + " volte"}, subito dopo l'errore è sparito ${a.riuscite === 1 ? "una volta" : a.riuscite + " volte"}` : a.errore ? "Non ancora ripetuta" : "Promemoria all'inizio"}` })), b);
      b.onclick = () => { const via = !togliere.has(a.id); via ? togliere.add(a.id) : togliere.delete(a.id); li.classList.toggle("scartata", via); b.textContent = via ? "Rimetti" : "Togli"; }; return li; });
    const avviso = el("p", { className: "avviso", hidden: true }); avviso.setAttribute("role", "alert");
    const salva = el("button", { className: "primo", type: "button", textContent: chiude ? "Salva e chiudi la seduta" : "Salva e torna alla seduta", onclick: () => {
      const vuota = voci.find(v => v.s.tieni && !v.s.c.testo); if (vuota) { avviso.textContent = "Manca una frase: scrivila, oppure non tenere quella correzione."; avviso.hidden = false; vuota.frase.focus(); return; }
      const chiave = c => [c.esercizio, c.errore, c.lato].join(), tenute = voci.filter(v => v.s.tieni && v.s.c.errore), doppia = tenute.find((v, i) => tenute.findIndex(u => chiave(u.s.c) === chiave(v.s.c)) < i);
      if (doppia) { avviso.textContent = "Due correzioni sono legate allo stesso errore: tienine una sola, oppure cambia quando dirla."; avviso.hidden = false; doppia.art.scrollIntoView({ block: "center" }); return; }
      via({ scelte: voci.map(v => v.s), togli: [...togliere] }); } });
    const titolo = el("h2", { id: "revT", tabIndex: -1, textContent: "Correzioni da ricordare al paziente" });
    box.replaceChildren(titolo, el("p", { textContent: "Quelle che tieni restano nell'app del paziente. Quando è da solo e rifà lo stesso errore, l'app gliele ripete e accende la parte." }), ...voci.map(v => v.art),
      ...(voci.length ? [] : [el("p", { className: "tenue", textContent: "In questa seduta non ce ne sono di nuove." })]), ...(attive.length ? [el("div", {}, el("h3", { textContent: "Già salvate nelle sedute prima" }), el("ul", {}, ...attive))] : []), avviso,
      el("div", { className: "riga" }, salva, ...(chiude && voci.length ? [el("button", { type: "button", textContent: "Chiudi e decidi la prossima volta", onclick: () => via("dopo") })] : []), el("button", { type: "button", textContent: "Torna alla seduta", onclick: () => via(null) })));
    box.hidden = false; box.scrollTop = 0; titolo.focus();
  });
}
