// I video degli esercizi fatti in diretta: solo sul computer del fisioterapista, cifrati, e solo se il paziente ha firmato il consenso alla registrazione.
// Si registra l'esercizio, non la conversazione: la fotocamera del paziente e la voce del fisioterapista, mai la voce del paziente.
// Insieme si salvano i punti del corpo e che cosa ha visto l'app: così il video si rivede ripetizione per ripetizione e l'app impara dai sì e dai no.
import * as archivio from "./archivio.js";
import { nomeEsercizio } from "./storico.js";
import { PARTI, disegnaScheletro } from "./corpo.js";

export const GIORNI = 30;   // poi si cancellano il video e i punti del corpo; restano ripetizioni, angoli ed errori
const PEZZO = 4000, HZ = 12;
const formato = () => ["video/webm;codecs=vp8,opus", "video/webm", "video/mp4"].find(t => window.MediaRecorder?.isTypeSupported(t));
export const puoRegistrare = () => !!formato();
const el = (n, dati = {}, ...dentro) => { const x = Object.assign(document.createElement(n), dati); x.append(...dentro); return x; };
const nome = f => nomeEsercizio({ id: f.esercizio, lato: f.lato });
const durata = ms => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

// ------------------------------------------------------------------ registrazione
/** Una registrazione per ogni esercizio. suStato(vero) quando registra davvero. */
export class Registratore {
  constructor({ paziente, seduta, voce, suStato = () => {}, suErrore = () => {} }) { Object.assign(this, { paziente, seduta, voce, suStato, suErrore }); this.traccia = null; this.ora = null; this.regole = {}; }
  /** La fotocamera del paziente, pulita, è arrivata o è cambiata. */
  immagine(traccia) { if (this.traccia === traccia) return; this.ferma(); this.traccia = traccia; }
  #inizia(m) {
    const tipo = formato(); if (!tipo || !this.traccia || this.traccia.readyState !== "live" || this.traccia.muted) return;
    const f = { v: 1, id: archivio.nuovoId(), paziente: this.paziente, seduta: this.seduta, esercizio: m.e, lato: m.l || "", quando: new Date().toISOString(), durata: 0, tipo, byte: 0, video: true, ripetizioni: [], correzioni: [], giudizi: {}, regole: this.regole[m.e] || [] };
    const r = new MediaRecorder(new MediaStream([this.traccia, ...(this.voce ? [this.voce] : [])]), { mimeType: tipo, videoBitsPerSecond: 1200000, audioBitsPerSecond: 48000 });
    const o = this.ora = { f, r, via: performance.now(), n: 0, scia: [], rip: m.n || 0, inizioRip: 0, coda: Promise.resolve() };
    r.ondataavailable = e => { if (!e.data.size) return; const n = o.n++; o.coda = o.coda.then(async () => { await archivio.mettiPezzo(f.id, n, await e.data.arrayBuffer()); f.byte += e.data.size; if (n % 4 === 0) await this.#salva(o); }).catch(x => { console.warn("video", x); if (this.ora === o) this.ferma(); this.suErrore(x); }); };
    r.onerror = e => { console.warn("video", e.error); if (this.ora === o) this.ferma(); };
    r.onstart = () => (o.via = performance.now()); r.start(PEZZO); this.suStato(true);
  }
  #salva(o) { o.f.durata = Math.round((o.fine || performance.now()) - o.via); return archivio.metti("filmati", { ...o.f, correzioni: o.f.correzioni.map(pulita) }); }
  errori(r) { if (r) this.regole[r.exercise] = r.errors; }
  /** Ogni immagine misurata dall'app del paziente. c: punti del corpo sulla fotocamera, in millesimi. */
  dati(m) {
    if (!m.q) { this.ferma(); return; }   // la fotocamera non sta uscendo dal dispositivo del paziente: niente da registrare
    let o = this.ora; if (o && (o.f.esercizio !== m.e || o.f.lato !== (m.l || "") || (m.n || 0) < o.rip)) { this.ferma(); o = null; }
    if (!o) { if (m.e) this.#inizia(m); return; }
    const t = Math.round(performance.now() - o.via); o.f.regole = this.regole[m.e] || o.f.regole;
    const preso = Math.max(0, t - (m.o || 0)), prima = o.scia.at(-1)?.[0] ?? -1000;   // i punti arrivano un po' dopo la loro immagine
    if (m.c && preso - prima >= 900 / HZ) o.scia.push([preso, Math.round(m.m?.principale ?? -1), ...m.c]);
    if (m.n > o.rip) { o.f.ripetizioni.push({ n: m.n, da: o.inizioRip, a: t, errori: m.z || [], dubbi: m.y || null, picco: m.u || 0, angoli: m.g || {} }); o.rip = m.n; o.inizioRip = t; }
  }
  /** Il fisioterapista ha corretto adesso. c è la correzione di correzioni.js: frase ed errore si completano dopo qualche secondo. */
  corretto(c) { if (this.ora && !this.ora.f.correzioni.some(x => x.id === c.id)) this.ora.f.correzioni.push({ id: c.id, t: Math.round(performance.now() - this.ora.via), viva: c }); }
  /** Un no detto in diretta resta scritto anche nel video. Falso se quella ripetizione non è registrata. */
  giudicato(n, errore, voto) { const f = this.ora?.f; if (!f?.ripetizioni.some(r => r.n === n)) return false; f.giudizi[n + "|" + errore] = voto; return true; }
  ferma() {
    const o = this.ora; if (!o) return; this.ora = null; o.fine = performance.now(); this.suStato(false);
    const chiusa = new Promise(ok => { if (o.r.state === "inactive") return ok(); o.r.addEventListener("stop", ok, { once: true }); setTimeout(ok, 4000); o.r.stop(); });
    // la correzione può ancora arrivare: si aspetta che sia completa
    this.finita = Promise.all([this.finita, chiusa.then(() => o.coda)]).then(async () => { for (let i = 0; i < 60 && o.f.correzioni.some(c => c.viva?.fine); i++) await new Promise(ok => setTimeout(ok, 100));
      if (!o.n || o.fine - o.via < 3000 && !o.f.ripetizioni.length) { await archivio.togliFilmato(o.f.id); return; }   // partito per sbaglio
      await o.coda; await archivio.mettiPezzo(o.f.id, "scia", new TextEncoder().encode(JSON.stringify(o.scia))); await this.#salva(o); }).catch(e => { console.warn("video", e); this.suErrore(e); });
  }
  async chiudi() { this.ferma(); await this.finita; }
}
/** Le correzioni in corso si salvano senza il movimento e senza la voce: ci sono già nel video. */
const pulita = c => c.viva ? { id: c.id, t: c.t, parte: c.viva.parte, errore: c.viva.errore, testo: c.viva.testo } : c;

/** Alla scadenza spariscono video e punti; le misure restano. */
export async function scaduti() {
  const limite = Date.now() - GIORNI * 864e5; for (const f of await archivio.tutte("filmati")) if (f.video && Date.parse(f.quando) < limite) await svuota(f);
}
export async function svuotaTutti(l) { for (const f of l) await svuota(f); }
async function svuota(f) { await archivio.togliPezzi(f.id); f.video = false; f.byte = 0; await archivio.metti("filmati", f); }

// ------------------------------------------------------------------ analisi
/** Il movimento vero e proprio di una ripetizione, senza l'attesa prima e dopo. */
function tratto(r, scia) {
  const a = scia.filter(x => x[0] >= r.da && x[0] <= r.a && x[1] >= 0); if (a.length < 9) return []; let c = 0; a.forEach((x, i) => { if (x[1] > a[c][1]) c = i; });
  const soglia = l => Math.min(...l.map(x => x[1])) + Math.max(4, a[c][1] * .06), s1 = soglia(a.slice(0, c + 1)), s2 = soglia(a.slice(c)); let da = c, fino = c;
  while (da > 0 && a[da][1] > s1) da--; while (fino < a.length - 1 && a[fino][1] > s2) fino++; return a.slice(da, fino + 1);
}
/** Che cosa dicono i numeri di una ripetizione: durata, ampiezza, differenza fra i lati e quante volte il movimento è tornato indietro prima del tempo. */
export function misura(r, scia, esercizio) {
  const b = tratto(r, scia), a = b.map(x => x[1]), g = r.angoli, coppia = (["squat", "sit_to_stand"].includes(esercizio) ? [["ginocchio", "knee_flex"], ["anca", "hip_flex"]] : []).map(([n, k]) => [n, g[k + "_L"], g[k + "_R"]]).filter(x => x[1] !== undefined && x[2] !== undefined);
  // gli scatti: cambi di direzione dell'angolo abbastanza grandi da non essere tremolio della misura, oltre all'unica andata e ritorno di una ripetizione
  const s = Math.max(10, r.picco * .15); let cambi = 0, verso = 0, estremo = a[0]; for (const v of a) { if (verso >= 0 && v < estremo - s) { if (verso > 0) cambi++; verso = -1; estremo = v; } else if (verso <= 0 && v > estremo + s) { if (verso < 0) cambi++; verso = 1; estremo = v; } else estremo = verso > 0 ? Math.max(estremo, v) : verso < 0 ? Math.min(estremo, v) : estremo; }
  return { secondi: ((b.length ? b.at(-1)[0] - b[0][0] : r.a - r.da)) / 1000, ampiezza: r.picco, lati: coppia, scatti: a.length > 8 ? Math.max(0, cambi - 1) : null };
}
/** La correzione vale per la ripetizione in corso quando è stata data; se è arrivata subito dopo la fine, per quella appena finita. */
export const correzioniDi = (f, i) => f.correzioni.filter(c => { const p = f.ripetizioni.findIndex(r => c.t - 1200 <= r.a); return p === i; });
/** Un riassunto di quanto app e fisioterapista hanno visto le stesse cose in questo esercizio. */
export function accordo(f) {
  let insieme = 0, app = 0, tuoi = 0; f.ripetizioni.forEach((r, i) => { const c = correzioniDi(f, i).map(x => x.errore).filter(Boolean); insieme += c.filter(e => r.errori.includes(e)).length; app += r.errori.length; tuoi += c.length; });
  const g = Object.values(f.giudizi); return { insieme, app, tuoi, si: g.filter(x => x === "confermato").length, no: g.filter(x => x === "falso").length, mancati: g.filter(x => x === "mancato").length };
}

// ------------------------------------------------------------------ elenco e revisione
export function disegnaVideo(box, filmati, { suGiudizio, consegnato, suCambio, nomePaziente }) {
  const l = filmati.filter(f => f.video && f.durata).reverse(); box.hidden = !l.length; if (box.hidden) return;
  const svuotali = el("button", { type: "button", hidden: l.length < 2, textContent: "Cancella tutti i video", onclick: async () => { if (svuotali.dataset.sicuro) { await svuotaTutti(l); suCambio(); return; } svuotali.dataset.sicuro = 1; svuotali.textContent = "Sì, cancella tutti i video"; setTimeout(() => { delete svuotali.dataset.sicuro; svuotali.textContent = "Cancella tutti i video"; }, 6000); } });
  box.replaceChildren(el("h2", { textContent: "Video degli esercizi in diretta" }), el("p", { className: "tenue", textContent: `Stanno solo su questo computer, cifrati. Dopo ${GIORNI} giorni si cancellano da soli e restano le misure.` }), el("ul", { className: "video" }, ...l.map(f => {
    const via = new Date(Date.parse(f.quando) + GIORNI * 864e5), q = new Date(f.quando), n = f.ripetizioni.length, togli = el("button", { type: "button", textContent: "Cancella", onclick: async () => {
      if (togli.dataset.sicuro) { await svuota(f); suCambio(); return; } togli.dataset.sicuro = 1; togli.textContent = "Sì, cancella il video"; setTimeout(() => { delete togli.dataset.sicuro; togli.textContent = "Cancella"; }, 6000); } });
    const salva = el("button", { type: "button", textContent: "Scarica", onclick: async () => {
      if (!salva.dataset.sicuro) { salva.dataset.sicuro = 1; salva.textContent = `Scarica senza protezione, lo cancello entro il ${via.toLocaleDateString("it-IT", { day: "numeric", month: "long" })}`; setTimeout(() => { delete salva.dataset.sicuro; salva.textContent = "Scarica"; }, 8000); return; }
      salva.disabled = true; try { const a = el("a", { href: URL.createObjectURL(await intero(f)), download: `${nomePaziente}-${f.quando.slice(0, 10)}-${f.esercizio}.${f.tipo.includes("mp4") ? "mp4" : "webm"}`.replace(/[^\w.-]+/g, "_") }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } finally { salva.disabled = false; } } });
    return el("li", {}, el("div", {}, el("strong", { textContent: nome(f) }), el("small", { textContent: `${q.toLocaleString("it-IT", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}, ${durata(f.durata)}, ${n} ripetizion${n === 1 ? "e" : "i"}. Si cancella il ${via.toLocaleDateString("it-IT", { day: "numeric", month: "long" })}.` })),
      el("div", { className: "riga" }, el("button", { type: "button", textContent: "Rivedi", onclick: () => rivedi(f, { suGiudizio, consegnato, suCambio }) }), salva, togli));
  })), el("p", { className: "tenue", textContent: "Il file che scarichi non è cifrato e non si cancella da solo: conservalo come una cartella clinica." }), svuotali);
}
const intero = async f => new Blob(await archivio.pezzi(f.id), { type: f.tipo.split(";")[0] });

/** Il video a tutta pagina, con le ripetizioni sotto. Si risponde solo se si vuole. */
async function rivedi(f, { suGiudizio, consegnato, suCambio }) {
  const url = URL.createObjectURL(await intero(f)), s = await archivio.pezzo(f.id, "scia"), scia = s ? JSON.parse(new TextDecoder().decode(s)) : [], testo = k => f.regole.find(r => r.key === k)?.text || k;
  const v = el("video", { src: url, playsInline: true, controls: true }), tela = el("canvas"), g = tela.getContext("2d"), sotto = el("div", { className: "cartella" }), strisce = el("div", { className: "strisce" }); let scelta = -1, figura = true, fine = 0;
  const chiudi = () => { v.pause(); box.remove(); URL.revokeObjectURL(url); document.removeEventListener("keydown", tasto); prima?.focus?.(); suCambio(); }, prima = document.activeElement, tasto = e => { if (e.key === "Escape") chiudi(); };
  const esci = el("button", { type: "button", textContent: "Chiudi", onclick: chiudi }), lento = el("button", { type: "button", textContent: "Rallenta", onclick: () => { v.playbackRate = v.playbackRate === 1 ? 0.5 : 1; lento.setAttribute("aria-pressed", v.playbackRate !== 1); } }), punti = el("button", { type: "button", textContent: "Punti del corpo", onclick: () => { figura = !figura; punti.setAttribute("aria-pressed", figura); } });
  lento.setAttribute("aria-pressed", false); punti.setAttribute("aria-pressed", true);
  const box = el("section", { id: "cinema" }, el("header", {}, el("h1", { textContent: nome(f) }), el("div", { className: "riga" }, lento, punti, esci)), el("div", { className: "schermo" }, v, tela), el("div", { className: "sotto" }, strisce, sotto)); box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Video di " + nome(f)); document.body.append(box); document.addEventListener("keydown", tasto); esci.focus();
  // un file registrato dal vivo non dice quanto dura: lo si scopre cercandone la fine
  v.addEventListener("loadedmetadata", () => { if (v.duration !== Infinity) return; v.currentTime = 1e7; v.addEventListener("timeupdate", () => (v.currentTime = 0), { once: true }); }, { once: true });
  // i punti seguono l'immagine che si vede davvero, non l'orologio del video
  let istante = null; if (v.requestVideoFrameCallback) { const vista = (_, d) => { istante = d.mediaTime; if (box.isConnected) v.requestVideoFrameCallback(vista); }; v.requestVideoFrameCallback(vista); }
  (function giro() {
    if (!box.isConnected) return; requestAnimationFrame(giro); const W = v.videoWidth, H = v.videoHeight; if (!W) return; if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H; box.style.setProperty("--forma", W + "/" + H); } g.clearRect(0, 0, W, H);
    const t = (istante ?? v.currentTime) * 1000; if (fine && t >= fine) { v.pause(); fine = 0; }
    const i = f.ripetizioni.findIndex(r => t >= r.da && t < r.a); for (const [k, b] of [...strisce.children].entries()) b.classList.toggle("ora", k === i);
    if (!figura || !scia.length) return; let k = scia.findIndex(x => x[0] > t); k = k < 0 ? scia.length - 1 : Math.max(0, k - 1); const x = scia[k]; if (Math.abs(x[0] - t) > 400) return;
    disegnaScheletro(g, Array.from({ length: 17 }, (_, j) => [x[2 + 3 * j] * W / 1000, x[3 + 3 * j] * H / 1000, x[4 + 3 * j] / 100]));
  })();
  const giudica = async (i, e, voto) => { const r = f.ripetizioni[i], k = r.n + "|" + e; if (f.giudizi[k] === voto) return; f.giudizi[k] = voto; await archivio.metti("filmati", f); suGiudizio({ id: f.id + "|" + k, g: { esercizio: f.esercizio, errore: e, lato: f.lato, giudizio: voto, angoli: r.angoli, picco: Math.round(r.picco) } }); mostra(); };
  function scegli(i) { scelta = i; const r = f.ripetizioni[i]; v.currentTime = Math.max(0, r.da, (tratto(r, scia)[0]?.[0] || 0) - 700) / 1000; fine = r.a; v.play().catch(() => {}); mostra(); }
  function mostra() {
    strisce.replaceChildren(...f.ripetizioni.map((r, i) => { const c = correzioniDi(f, i).length, b = el("button", { type: "button", onclick: () => scegli(i) }, el("b", { textContent: r.n }), el("small", { textContent: [r.errori.length ? "app" : "", c ? "tu" : ""].filter(Boolean).join(" e ") || "bene" })); b.setAttribute("aria-pressed", i === scelta); b.setAttribute("aria-label", `Ripetizione ${r.n}: ${r.errori.length ? "errore visto dall'app" : "nessun errore visto dall'app"}${c ? ", corretta da te" : ""}`); return b; }));
    if (scelta < 0) { const a = accordo(f); sotto.replaceChildren(el("p", { textContent: f.ripetizioni.length ? `In ${f.ripetizioni.length} ripetizioni l'app ha visto ${a.app === 1 ? "un errore" : a.app + " errori"}; tu hai corretto ${a.tuoi === 1 ? "una volta" : a.tuoi + " volte"}${a.tuoi ? `, ${a.insieme === 1 ? "una volta" : a.insieme + " volte"} sullo stesso errore` : ""}.` : "Nessuna ripetizione contata." }), el("p", { className: "tenue", textContent: "Tocca una ripetizione per rivederla e dire all'app se aveva ragione." })); return; }
    const r = f.ripetizioni[scelta], m = misura(r, scia, f.esercizio), mie = correzioniDi(f, scelta), num = (t, d) => el("div", {}, el("small", { textContent: t }), el("b", { textContent: d }));
    const domanda = (e, sicuro) => {
      if (mie.some(c => c.errore === e)) return el("p", { textContent: `Anche l'app ha visto: «${testo(e)}».` });
      const voto = f.giudizi[r.n + "|" + e], chiusa = voto && consegnato(f.id + "|" + r.n + "|" + e), b = [["confermato", "Aveva ragione"], ["falso", "No, andava bene"]].map(([k, t]) => { const x = el("button", { type: "button", textContent: t, onclick: () => giudica(scelta, e, k) }); x.setAttribute("aria-pressed", voto === k); x.disabled = !!chiusa; return x; });
      return el("div", { className: "domanda" }, el("p", {}, el("strong", { textContent: "L'app: " }), `«${testo(e)}»${sicuro === false ? ", ma non era sicura" : ""}`), el("div", { className: "riga" }, ...b), ...(voto ? [el("p", { className: "tenue", textContent: chiusa ? "L'app lo ha già imparato." : "L'app lo impara al prossimo collegamento." })] : [])); };
    const visti = r.errori, incerti = (r.dubbi || []).filter(d => !visti.includes(d.error)), altri = f.regole.filter(x => !visti.includes(x.key) && !incerti.some(d => d.error === x.key) && !f.giudizi[r.n + "|" + x.key] && !mie.some(c => c.errore === x.key)), mancati = f.regole.filter(x => f.giudizi[r.n + "|" + x.key] === "mancato");
    const lista = el("select", {}, new Option("Scegli l'errore", ""), ...altri.map(x => new Option(x.text, x.key))); lista.setAttribute("aria-label", "Un errore che l'app non ha visto"); lista.onchange = () => lista.value && giudica(scelta, lista.value, "mancato");
    sotto.replaceChildren(el("h2", { textContent: `Ripetizione ${r.n}` }), ...(mie.length ? [el("p", {}, el("strong", { textContent: "Tu: " }), mie.map(c => c.testo ? `«${c.testo}»` : PARTI[c.parte]?.nome || "a voce").join(", "))] : []), ...visti.map(e => domanda(e)), ...incerti.map(d => domanda(d.error, false)), ...(visti.length + incerti.length ? [] : [el("p", { textContent: "L'app non ha visto errori." })]),
      ...mancati.map(x => el("p", { textContent: `Hai segnato: «${x.text}». L'app non l'aveva visto.` })), ...(altri.length ? [el("label", {}, "C'era un errore che l'app non ha visto?", lista)] : []),
      el("div", { className: "numeri" }, num("Durata", `${m.secondi.toFixed(1).replace(".", ",")} s`), ...(m.ampiezza ? [num("Ampiezza", m.ampiezza + "°")] : []), ...(m.scatti === null ? [] : [num("Scatti nel movimento", m.scatti || "nessuno")]), ...m.lati.map(([n, a, b]) => num(`Differenza ${n === "ginocchio" ? "fra le ginocchia" : "fra le anche"}`, Math.abs(Math.round(a - b)) + "°"))));
  }
  mostra();
}
