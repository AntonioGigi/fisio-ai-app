// Schermo del fisioterapista: i suoi pazienti con lo storico e, in seduta, lo stesso schermo che vede il paziente, da toccare per correggere.
import { Diretta, locale, nuovoCodice } from "./collegamento.js";
import { ESERCIZI, PARTI, COLORI, parteToccata, statura, disegnaIndicazione, disegnaPunto } from "./corpo.js";
import { impara } from "./ordine.js";
import { aiuto } from "./guida.js";
import { Registro, revisione, effetto, fraseEffetto } from "./correzioni.js";
import * as archivio from "./archivio.js";
import { Seduta, daCasa, disegnaStorico, disegnaFrasi, disegnaSomiglianza, giorno, nomeEsercizio, unLato } from "./storico.js";
import { ascolta, intendi } from "./ascolto.js";
import * as minuti from "./minuti.js";
import { Registratore, puoRegistrare, disegnaVideo, svuotaTutti, scaduti } from "./video.js";

const $ = id => document.getElementById(id), tela = $("tela"), g = tela.getContext("2d"), paz = $("paz");
const el = (n, dati = {}, ...dentro) => { const x = Object.assign(document.createElement(n), dati); x.append(...dentro); return x; };
const avvisa = t => { $("avviso").textContent = t || ""; $("avviso").hidden = !t; };

// ------------------------------------------------------------------ pazienti
let chi = null, codice = "", pass = null;   // pass: il biglietto di PhysioMind, { stanza, biglietto, paziente, prima }; sta solo in memoria. paziente: da salvare quando il servizio accetta il biglietto
// chi: il paziente aperto, null per una prova
const daPhysio = () => !!chi?.physio;   // il link di questo paziente si crea e si cambia in PhysioMind
const conBiglietto = () => pass?.stanza === codice ? pass.biglietto : undefined;
const indirizzo = () => new URL("../", location.href).href + (chi ? "#paziente=" + codice : "#diretta=" + codice + "&ospite");
async function casa() {
  chi = null; avvisa(); $("scheda").hidden = true; $("casa").hidden = false; const pazienti = await archivio.tutte("pazienti"), sedute = await archivio.tutte("sedute");
  $("elenco").replaceChildren(...pazienti.map(p => { const u = sedute.filter(s => s.paziente === p.id).at(-1); return el("button", { onclick: () => scheda(p) }, p.nome, el("small", { textContent: u ? "Ultima seduta " + giorno(u.quando) : "Nessuna seduta" })); })); $("nessuno").hidden = pazienti.length > 0;
  const l = await minuti.tutti(), righe = pazienti.map(p => [p, minuti.somma(l.filter(x => x.paziente === p.id))]).filter(([, s]) => s.mese.tutto || s.settimana.tutto), cella = s => el("td", { textContent: s.tutto ? minuti.inMinuti(s.tutto) : "–" });
  $("tempo").hidden = !l.length; $("tempi").replaceChildren(...righe.map(([p, s]) => el("tr", {}, el("td", { textContent: p.nome }), cella(s.settimana), cella(s.mese))));
}
async function scheda(p) {
  chi = p; codice = p ? p.codice : nuovoCodice(); avvisa(); $("casa").hidden = true; $("scheda").hidden = false; $("sicuro").hidden = true;
  $("chi").textContent = p ? p.nome : "Una prova"; $("invito").textContent = indirizzo(); $("titoloInvito").textContent = p ? "Il suo link, sempre lo stesso" : "Link per questa prova"; $("delPaziente").hidden = !p; $("chi").focus();
  // il paziente che arriva da PhysioMind ha già il suo link, che si manda e si cambia da lì
  for (const id of ["invito", "copia", "copiaMessaggio", "cambiaInvito"]) $(id).hidden = daPhysio() && id !== "invito"; if (daPhysio()) { $("titoloInvito").textContent = "Il suo link"; $("invito").textContent = "È quello che hai creato in PhysioMind: il paziente entra da lì."; } if (conBiglietto()) $("chiediChiave").hidden = true;
  if (!p) return; $("consenso").checked = !!p.consenso; $("senza").hidden = !!p.consenso; $("consensoVideo").checked = !!p.consensoVideo; $("consensoVideo").disabled = !p.consenso; $("senzaVideo").hidden = true; $("lavoro").hidden = !p.obiettivo; $("obiettivo").textContent = p.obiettivo || "";
  const sue = (await archivio.tutte("sedute")).filter(s => s.paziente === p.id); disegnaStorico($("storico"), sue); disegnaFrasi($("frasi"), sue); disegnaSomiglianza($("somiglianza"), sue);
  const filmati = (await archivio.tutte("filmati")).filter(f => f.paziente === p.id); if (chi !== p) return; disegnaVideo($("video"), filmati, { nomePaziente: p.nome, suGiudizio: g => insegna(p, g), consegnato: id => !(p.daGiudicare || []).some(x => x.id === id), suCambio: () => chi === p && !rete && scheda(p) }); disegnaImparato($("imparato"), sue, filmati);
  const l = (await minuti.tutti()).filter(x => x.paziente === p.id), s = minuti.somma(l), frase = (q, x) => el("p", { textContent: `${q}: ${x.tutto ? `${minuti.inMinuti(x.tutto)}${x.tutto >= 60 && x.diretta && x.scheda ? `, di cui ${minuti.inMinuti(x.diretta)} in diretta` : x.scheda && x.diretta ? "" : x.diretta ? " in diretta" : " sulla scheda"}` : "niente"}.` });
  if (chi !== p) return; $("suoTempo").hidden = !s.mese.tutto && !s.settimana.tutto; $("suoTempo").replaceChildren(el("h2", { textContent: "Il tuo tempo per questo paziente" }), frase("Questa settimana", s.settimana), frase("Questo mese", s.mese));
}
/** Salva un paziente. Finché il biglietto non è accettato il suo codice resta quello di prima, e un paziente nuovo aspetta: un link falso non cambia l'archivio. */
const salva = async p => { const { prima } = pass?.paziente?.id === p.id ? pass : {}; if (prima === null) return; await archivio.metti("pazienti", prima ? { ...p, codice: prima.codice, physio: prima.physio } : p); };
const tieni = () => salva(chi);
$("nuovo").onsubmit = async e => { e.preventDefault(); const nome = $("nome").value.trim(); if (!nome) return; const p = { v: 1, id: archivio.nuovoId(), nome, codice: nuovoCodice(), consenso: "", obiettivo: "", quando: new Date().toISOString() }; await archivio.metti("pazienti", p); $("nome").value = ""; scheda(p); };
$("prova").onclick = () => scheda(null); $("indietro").onclick = casa;
$("consenso").onchange = async () => { chi.consenso = $("consenso").checked ? new Date().toISOString() : ""; $("senza").hidden = !!chi.consenso; $("consensoVideo").disabled = !chi.consenso; if (!chi.consenso) { $("consensoVideo").checked = false; chi.consensoVideo = ""; } await tieni(); offriCancella(); };
$("consensoVideo").onchange = async () => { chi.consensoVideo = $("consensoVideo").checked ? new Date().toISOString() : ""; await tieni(); offriCancella(); };
/** Senza più il consenso ai video si propone subito di cancellare quelli già fatti. */
async function offriCancella() {
  const p = chi, l = (await archivio.tutte("filmati")).filter(f => f.paziente === p.id && f.video); $("senzaVideo").hidden = !!p.consensoVideo || !l.length; if ($("senzaVideo").hidden) return;
  $("senzaVideo").replaceChildren(el("p", { textContent: `Hai tolto il consenso ai video. ${l.length === 1 ? "C'è ancora un video salvato" : `Ci sono ancora ${l.length} video salvati`}.` }), el("button", { type: "button", textContent: "Cancella i video", onclick: async () => { await svuotaTutti(l); $("senzaVideo").hidden = true; if (chi === p) scheda(p); } }));
}
/** I suoi sì e i suoi no dati rivedendo un video: restano qui finché l'app del paziente non conferma di averli. */
async function insegna(p, x) { p.daGiudicare = [...(p.daGiudicare || []).filter(y => y.id !== x.id), x]; await salva(p); }
/** Che cosa ha detto il fisioterapista delle correzioni dell'app, contato su dirette e video. */
function disegnaImparato(box, sedute, filmati) {
  const c = {}, uno = (es, e, g) => { if (!["falso", "confermato", "mancato"].includes(g)) return; const x = c[es + "|" + e] ??= { es, e, falso: 0, confermato: 0, mancato: 0 }; x[g]++; };
  for (const s of sedute) for (const g of s.giudizi || []) uno(g.esercizio, g.errore, g.giudizio); const testi = {}; for (const f of filmati) { for (const r of f.regole || []) testi[f.esercizio + "|" + r.key] = r.text; for (const [k, g] of Object.entries(f.giudizi || {})) uno(f.esercizio, k.split("|")[1], g); }
  for (const s of sedute) for (const g of s.giudizi || []) if (g.testo) testi[g.esercizio + "|" + g.errore] = g.testo;
  const l = Object.values(c).filter(x => testi[x.es + "|" + x.e]).sort((a, b) => b.falso + b.confermato + b.mancato - a.falso - a.confermato - a.mancato).slice(0, 6), v = n => n === 1 ? "una volta" : n + " volte"; box.hidden = !l.length; if (box.hidden) return;
  box.replaceChildren(el("h2", { textContent: "Che cosa le hai insegnato" }), ...l.map(x => el("p", { textContent: `${ESERCIZI[x.es]?.nome || x.es}, «${testi[x.es + "|" + x.e]}»: ${[x.falso ? `le hai detto no ${v(x.falso)}` : "", x.confermato ? `le hai dato ragione ${v(x.confermato)}` : "", x.mancato ? `non l'aveva visto ${v(x.mancato)}` : ""].filter(Boolean).join(", ")}.` })));
}
async function copia(b, testo) { const t = b.textContent; try { await navigator.clipboard.writeText(testo); b.textContent = "Copiato"; } catch { getSelection().selectAllChildren($("invito")); b.textContent = "Non riesco: copialo a mano"; } setTimeout(() => (b.textContent = t), 2500); }
$("copia").onclick = e => copia(e.currentTarget, indirizzo());
$("copiaMessaggio").onclick = e => copia(e.currentTarget, chi ? `Ciao! Questo è il tuo link, sempre lo stesso: ${indirizzo()} Ci trovi i tuoi esercizi di ogni giorno e, all'ora dell'appuntamento, la seduta insieme a me. Conservalo.` : `Ciao! Per la seduta insieme tocca questo link: ${indirizzo()}`);
let conferma = null;
function chiedi(testo, si, fai) { $("sicuroTesto").textContent = testo; $("si").textContent = si; $("sicuro").hidden = false; conferma = fai; }
$("cambiaInvito").onclick = () => chiedi("Quello di adesso smette di funzionare: dovrai mandargli il nuovo.", "Sì, cambialo", async () => { chi.codice = nuovoCodice(); await tieni(); scheda(chi); });
$("rimuovi").onclick = () => chiedi("Cancello da questo computer il paziente, lo storico e le correzioni. Non si può annullare.", "Sì, rimuovi", async () => { const { id } = chi; chi = null; await minuti.scorda(); await archivio.dimentica(id); casa(); });
$("si").onclick = () => conferma(); $("no").onclick = () => ($("sicuro").hidden = true);
$("esporta").onclick = async () => { const a = el("a", { href: URL.createObjectURL(new Blob([await archivio.esporta()], { type: "application/json" })), download: "fisio-archivio.json" }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$("esportaMinuti").onclick = async () => {
  const nomi = Object.fromEntries((await archivio.tutte("pazienti")).map(p => [p.id, p.nome])), a = el("a", { href: URL.createObjectURL(new Blob([minuti.tabella(await minuti.tutti(), nomi)], { type: "text/csv" })), download: "fisio-minuti.csv" }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$("importa").onclick = () => $("file").click();
$("file").onchange = async () => { const f = $("file").files[0]; $("file").value = ""; if (!f) return; try { await archivio.importa(await f.text()); await casa(); } catch (e) { console.warn("importa", e); avvisa("Questo file non è un archivio di Fisio."); } };
archivio.tutte("altro").then(l => { const k = l.find(x => x.id === "chiave"); if (k) $("chiave").value = k.valore; $("chiediChiave").hidden = locale || !!k; }, () => {});
if (location.hostname.endsWith(".workers.dev")) (async () => {   // il primo indirizzo di prova: tutto si è spostato nel link unico
  const NUOVA = "https://antoniogigi.github.io/fisio-ai-app/diretta/fisioterapista.html"; if (!(await archivio.tutte("pazienti")).length) { location.replace(NUOVA); return; }
  avvisa("Questa pagina si è spostata nel link unico. Apri Archivio, tocca Esporta, poi nella pagina nuova tocca Importa."); $("avviso").append(" ", el("a", { href: NUOVA, textContent: "Vai alla pagina nuova" }));
})().catch(() => {});
/** Arrivo da PhysioMind (#stanza=…&biglietto=…&paziente=…&nome=P3): si apre quel paziente, senza chiedere la chiave. Il biglietto sparisce subito dall'indirizzo. */
async function daPhysioMind(inSeduta = false) {
  const q = new URLSearchParams(location.hash.slice(1)), stanza = q.get("stanza") || "", biglietto = q.get("biglietto") || "", physio = q.get("paziente") || "", nome = (q.get("nome") || "P").slice(0, 12);
  if (!q.has("biglietto")) return false; history.replaceState(null, "", location.pathname + location.search); if (inSeduta) return false;   // a seduta aperta si toglie soltanto dall'indirizzo
  if (!/^[A-HJ-NP-Z2-9]{10}$/.test(stanza) || !/^[0-9a-f]{48}$/.test(biglietto) || !/^[0-9a-f-]{36}$/.test(physio)) return false;
  const pazienti = await archivio.tutte("pazienti"); let p = pazienti.find(x => x.physio === physio) ?? pazienti.find(x => x.codice === stanza);
  const prima = p ?? null;
  // stesso paziente con un link nuovo: cambia il codice, lo storico resta. I consensi li segna sempre il fisioterapista, qui
  if (!p) p = { v: 1, id: archivio.nuovoId(), nome, codice: stanza, physio, consenso: "", obiettivo: "", quando: new Date().toISOString() }; else p = { ...p, physio, codice: stanza };
  pass = { stanza, biglietto, paziente: p, prima }; await scheda(p); return true;
}
addEventListener("hashchange", () => { daPhysioMind(!!rete).catch(e => console.warn("PhysioMind", e)); });
daPhysioMind().then(si => si || casa()).catch(e => { console.warn("archivio", e); avvisa("Questo browser non lascia salvare l'archivio: usa una finestra normale, non in incognito."); });

// ------------------------------------------------------------------ seduta
let rete = null, mio = null, viva = false, inizio = 0, info = { video: true }, foto = null, scelta = null, preso = null, punto = null, esercizio = "", serie = [], ultimaVista = "", registro = null, seduta = null, orecchio = null, chiamata = false;
// il tempo si conta solo se il paziente ha firmato: senza consenso non resta niente. In sala conta come diretta da quando il paziente comincia a entrare
let sala = "";
minuti.conta(() => !chi?.consenso ? null : rete && (viva || fermo) ? { paziente: chi.id, tipo: "diretta", seduta: sala ||= archivio.nuovoId() } : { paziente: chi.id, tipo: "scheda" });
function avvia(id) { $("riepilogo").hidden = true; seduta?.nuova(); rete?.manda({ t: info.fisio ? "avvia" : "esercizio", id }); }
for (const [id, e] of Object.entries(ESERCIZI)) $("esercizi").append(unLato.includes(id)
  ? el("div", { className: "lati" }, el("span", { textContent: e.nome }), ...[["L", "Sinistra"], ["R", "Destra"]].map(([l, t]) => { const b = el("button", { textContent: t, onclick: () => avvia(id + ":" + l) }); b.dataset.id = id + ":" + l; b.setAttribute("aria-label", `${e.nome}, ${t.toLowerCase()}`); return b; }))
  : (() => { const b = el("button", { textContent: e.nome, onclick: () => avvia(id) }); b.dataset.id = id; return b; })());
function inCorso(id) { for (const b of $("esercizi").querySelectorAll("button")) b.setAttribute("aria-pressed", b.dataset.id === id); }
$("ferma").onclick = () => avvia("");

$("entra").onclick = async () => {
  if (!locale && !conBiglietto() && !$("chiave").value.trim()) { $("chiediChiave").hidden = false; $("chiave").focus(); avvisa(daPhysio() ? "Riapri «Seduta in diretta» da PhysioMind, oppure scrivi la tua chiave." : "Scrivi la tua chiave: serve solo la prima volta."); return; }
  $("entra").disabled = true; avvisa(); const audio = { echoCancellation: true, noiseSuppression: true };
  try { mio = await navigator.mediaDevices.getUserMedia({ audio, video: { width: { ideal: 480 }, height: { ideal: 360 }, frameRate: { ideal: 20 } } }); }
  catch { try { mio = await navigator.mediaDevices.getUserMedia({ audio }); } catch { mio = new MediaStream(); } }   // senza permessi può comunque guardare e toccare
  const mic = mio.getAudioTracks()[0], cam = mio.getVideoTracks()[0]; $("bMic").hidden = !mic; $("bCam").hidden = !cam;
  if (cam) { $("io").srcObject = new MediaStream([cam]); $("io").hidden = false; }
  $("bRec").hidden = !(chi?.consenso && chi.consensoVideo && puoRegistrare()); $("conChi").textContent = chi ? chi.nome : "Prova"; $("prima").hidden = true; $("sala").hidden = false; stato("attesa"); inizio = 0;
  rete = new Diretta({ codice, ruolo: "fisio", chiave: $("chiave").value.trim() || undefined, biglietto: conBiglietto(), tracce: mio.getTracks(), suStato: stato, suMessaggio: arrivo,
    suTraccia: t => { if (t.kind === "video") { paz.srcObject = new MediaStream([t]); paz.play().catch(() => {}); } else { $("voce").srcObject = new MediaStream([t]); $("voce").play().catch(() => {}); } } });
  rete.suPulita = t => { limpida = t; t.onunmute = () => nastro?.immagine(t); t.onmute = () => nastro?.ferma(); nastro?.immagine(t); };
  requestAnimationFrame(disegna);
};
let nastro = null;
/** Il video degli esercizi: solo con il suo consenso. Si può spegnere in ogni momento. */
function registra(si) {
  if (si && !nastro && chi?.consensoVideo) { nastro = new Registratore({ paziente: chi.id, seduta: seduta?.d.id || "", voce: mio?.getAudioTracks()[0], suStato: () => comeRegistra(), suErrore: () => { registra(false); $("bRec").textContent = "Non riesco a salvare il video"; } }); nastro.immagine(limpida); if (ultimeRegole) nastro.errori(ultimeRegole); }
  if (!si && nastro) { const n = nastro; nastro = null; n.chiudi(); }
  comeRegistra(); rete?.manda({ t: "registra", si: !!nastro });
}
/** Il pulsante dice sempre che cosa succede davvero, anche quando il video manca per scelta o per impostazioni del paziente. */
function comeRegistra() {
  const b = $("bRec"), vivo = !!nastro?.ora; b.classList.toggle("vivo", vivo); b.setAttribute("aria-pressed", !!nastro); b.disabled = !!info.ospite;
  b.textContent = info.ospite ? "Non registro: app non ancora impostata" : !nastro ? "Video non registrato" : vivo ? "Sto registrando" : info.video === false ? "Non registro: si vede solo la figura" : "Registro gli esercizi";
}
let limpida = null, ultimeRegole = null, spento = false; $("bRec").onclick = () => { spento = !!nastro; registra(!spento); };
scaduti().catch(e => console.warn("video scaduti", e));
const tutte = () => archivio.tutte("sedute").catch(() => []);
const STATI = { attesa: "Aspetto il paziente", collegata: "In diretta", incerta: "Collegamento debole", chiuso: "Senza rete, riprovo", uscito: "Il paziente è uscito" };
let fermo = null;   // il paziente sta ancora entrando: a che passaggio è, e da quando
/** Aiuto al telefono: che cosa ha davanti il paziente e che cosa dirgli. */
function soccorri() {
  const a = fermo && aiuto(fermo.p, fermo.d), box = $("soccorso"); box.hidden = !a; if (!a) return; $("attesa").hidden = true;
  if (box.dataset.p !== fermo.p + fermo.d) { box.dataset.p = fermo.p + fermo.d; $("socDove").textContent = a.dove; $("socDigli").textContent = a.digli; $("socSchermo").innerHTML = a.schermata; }
  const m = Math.floor((Date.now() - fermo.da) / 60000); $("socTempo").textContent = m ? `Fermo qui da ${m} minut${m === 1 ? "o" : "i"}` : "È appena arrivato qui"; $("socTempo").className = m ? "fermo" : "tenue";
}
setInterval(soccorri, 5000);
function stato(s, perche) {
  // il servizio ha accettato il biglietto: adesso il paziente si può salvare
  if (rete && pass?.paziente && pass.paziente === chi && ["attesa", "passo", "collegata"].includes(s)) { pass.paziente = null; tieni().catch(e => console.warn("archivio", e)); }
  if (s === "passo") { if (fermo?.p !== perche.p) fermo = { p: String(perche.p), d: String(perche.d), da: Date.now() }; viva = false; $("stato").textContent = "Sta entrando"; $("stato").className = "spia"; soccorri(); return; }
  if (s !== "dati") { fermo = null; soccorri(); }
  if (s === "dati") { rete.manda({ t: "seduta", salva: !!chi?.consenso }); if (!$("bRec").hidden) registra(!spento); mostrami(); return; }
  if (s === "rifiutato") { esci(); $("chiediChiave").hidden = locale; avvisa(perche || "Il servizio non ti ha fatto entrare. Controlla la chiave."); return; }
  if (s === "collegata" && !viva && !locale && $("chiave").value.trim()) archivio.metti("altro", { id: "chiave", valore: $("chiave").value.trim() }).then(() => ($("chiediChiave").hidden = true), () => {});   // ha funzionato: non la si chiede più
  viva = s === "collegata" || (viva && s === "incerta"); if (s === "collegata") { inizio ||= Date.now(); if (chi?.consenso) seduta ??= new Seduta(chi.id); }
  $("stato").textContent = STATI[s] || s; $("stato").className = "spia" + (s === "collegata" ? " viva" : s === "attesa" ? "" : " male");
  $("attesa").textContent = s === "attesa" ? "Il paziente non ha ancora aperto il link. Appena lo apre vedi qui a che punto è, e che cosa dirgli se si ferma." : s === "uscito" ? "Il paziente è uscito. Se riapre il link vi ricollegate." : ""; $("attesa").hidden = viva;
  conta(); if (!viva) { nastro?.ferma(); foto = null; $("sola").hidden = true; scelta = null; }
}
const PASSI = { appoggia: "Sta appoggiando il telefono. Aiutalo a voce, se serve.", passi: "Sta facendo tre passi indietro. Digli quando lo vedi tutto." };
function arrivo(m) {
  if (m.t === "info") {
    info = m; const fuori = m.fisio && !m.inEsercizio; chiamata = fuori && m.chiamata; if (fuori) { nastro?.ferma(); $("pensa").hidden = true; foto = null; scelta = null; esercizio = ""; inCorso(""); }
    comeRegistra(); $("sola").textContent = PASSI[m.passo] || (m.video ? "" : "Il paziente mostra solo la figura"); $("sola").hidden = !$("sola").textContent;
    $("attesa").textContent = fuori && !chiamata ? "Il paziente non mostra il video. Vi sentite comunque, e nell'esercizio vedi la sua figura." : ""; $("attesa").hidden = !$("attesa").textContent;
    $("ferma").hidden = fuori || !m.fisio; $("numeri").hidden = fuori; $("esercizi").hidden = !fuori && !!m.fisio; if (fuori) $("titoloEs").textContent = "Fai partire un esercizio";
  }
  if (m.t === "spenta") scelta = null;
  if (m.t === "riepilogo") { riepiloga(m.r); $("bRiep").hidden = false; if (chi?.consenso) for (const s of daCasa(chi.id, m.r)) if (s.quando > "2") archivio.metti("sedute", s).catch(e => console.warn("storico", e)); }
  if (m.t === "salva" && chi) {
    attive = m.attive;
    if (m.ricevuto && m.ricevuto === chi.daDire?.id) { delete chi.daDire; tieni(); }
    if (registro) registro.arrivate(m);
    else {
      registro = new Registro({ codice: chi.id, attive: m.attive, obiettivo: m.obiettivo || chi.obiettivo, tiene: m.tiene, microfono: mio?.getAudioTracks()[0], suCambio: conta, suEffetto: servita, abitudini: chi.abitudini || {} }); registro.suCorrezione = c => nastro?.corretto(c); registro.messaggio = m.messaggio || null; if (m.tiene) consegna(); const r = registro, traccia = mio?.getAudioTracks()[0];
      if (traccia) ascolta(traccia, sentito).then(basta => { if (registro === r) orecchio = basta; else basta(); }, e => console.warn("ascolto", e));
    }
    conta();
  }
  if (m.t === "prova") giudicata(m);
  if (m.t === "imparato") { if (chi?.daGiudicare) { chi.daGiudicare = chi.daGiudicare.filter(x => !m.id.includes(x.id)); tieni(); } return; }
  if (m.t === "errori") { ultimeRegole = m.r; registro?.errori(m.r); nastro?.errori(m.r); $("pensieri").replaceChildren(); pensato = 0; $("pensa").hidden = true; }
  if (m.t !== "p") return; registro?.dati(m); seduta?.dati(m); nastro?.dati(m); pensa(m); if (m.e && m.e !== esercizio) { esercizio = m.e; serie = []; $("nomeMisura").textContent = ESERCIZI[m.e]?.misura || "Angolo"; } if (info.fisio) $("titoloEs").textContent = nomeEsercizio({ id: m.e, lato: m.l }); inCorso(unLato.includes(m.e) ? m.e + ":" + m.l : m.e);
  foto = { w: m.w, h: m.h, m: m.m, p: m.p && Array.from({ length: m.p.length / 3 }, (_, i) => [m.p[3 * i], m.p[3 * i + 1], m.p[3 * i + 2] / 100]) };
  const gradi = x => x === undefined ? "–" : x + "°", e = ESERCIZI[esercizio] || { misura: "Angolo", valore: x => x.principale }, v = e.valore(m.m), k = e.misura.toLowerCase(), t = performance.now();
  $("adesso").textContent = gradi(v); $("rip").textContent = m.r; $("ripNome").textContent = m.f === "Setup" ? "si sta posizionando" : m.r === 1 ? "ripetizione" : "ripetizioni"; $("ultima").textContent = gradi(m.u); $("busto").textContent = gradi(m.m.busto);
  const righe = [...new Set([k, "ginocchio", "anca", "spalla"])].map(n => `<tr><td>${n[0].toUpperCase() + n.slice(1)}</td><td>${gradi(m.m[n + "_s"])}</td><td>${gradi(m.m[n + "_d"])}</td></tr>`).join("");
  if (righe !== ultimaVista) $("lati").innerHTML = ultimaVista = righe;
  serie.push([t, v]); while (serie.length && serie[0][0] < t - 20000) serie.shift(); grafico(t, e);
}
/** Una frase del fisioterapista: se è una correzione che l'app conosce, la impara da sola. */
function sentito(parole) {
  if (!registro || !foto || info.inEsercizio === false) return; const d = intendi(parole, registro.regole[esercizio] || []); if (!d) return;
  const c = registro.detto(d); if (c) righe.set(c, storia(`A voce: ${d.testo.toLowerCase()}`, "voce" + d.errore));
}
function conta() {
  const n = registro?.lista.length || 0; $("bRiv").hidden = !registro; $("bRiv").textContent = n ? `Rivedi le correzioni (${n})` : "Che cosa ricordargli";
  $("salvo").textContent = registro ? "L'app le impara. A fine seduta scegli quali tenere." : "Valgono solo adesso: non si salvano.";
}
async function rivedi(chiude) {
  const prima = await tutte(), imparato = () => { annotaSeduta(); return seduta ? impara([...prima.filter(s => s.id !== seduta.d.id), seduta.d], chi.id, registro.regole) : {}; };
  const r = await revisione($("revisione"), registro, chiude, imparato); if (!r) return false; if (r === "dopo") return true;
  if (r.obiettivo) { chi.obiettivo = r.obiettivo.testo; await tieni(); }
  if (r.ordine) { chi.abitudini = { ...chi.abitudini, ...r.ordine }; registro.abitudini = chi.abitudini; await tieni(); }
  if (seduta) seduta.d.giudizi = [...(seduta.d.giudizi || []), ...r.giudizi];
  const reg = registro; date.push(...r.scelte.map(x => x.c).filter(c => c.seguito)); await reg.conferma(r, m => !!rete?.manda(m));
  if (r.messaggio) { chi.daDire = { id: archivio.nuovoId(), ...r.messaggio }; await tieni(); }
  const partito = consegna();
  for (let i = 0; (reg.inViaggio?.length || partito && chi.daDire) && i < 50; i++) await new Promise(ok => setTimeout(ok, 100));   // si aspetta che l'app del paziente confermi
  return true;
}
/** Il messaggio personale resta qui finché l'app del paziente non conferma di averlo: se è già uscito, gli arriva alla prossima seduta. */
function consegna() {
  // i giudizi dati sui video: spariscono da qui solo quando l'app risponde di averli
  if (chi?.daGiudicare?.length && registro?.tiene) { for (let i = 0; i < chi.daGiudicare.length; i += 20) rete?.manda({ t: "giudizi", l: chi.daGiudicare.slice(i, i + 20) }); }
  const d = chi?.daDire; if (!d) return false; let ok = true; for (let i = 0; ok && d.audio && i < d.audio.length; i += 12000) ok = !!rete?.manda({ t: "voce", id: "messaggio", d: d.audio.slice(i, i + 12000) });
  return ok && !!rete?.manda({ t: "correzioni", togli: [], aggiungi: [], messaggio: { id: d.id, testo: d.testo } });
}
/** Che cosa pensa l'app dell'ultima ripetizione, anche quando con il paziente sta zitta. Il «No» vale subito, solo per questo paziente. */
let pensato = 0;
function pensa(m) {
  if (!registro || !m.n || m.n === pensato) return; pensato = m.n; const regole = registro.regole[m.e] || [], lato = registro.lato || "", l = (m.y || (m.z || []).map(error => ({ error }))).filter(x => regole.some(r => r.key === x.error)); $("pensa").hidden = false;
  $("pensieri").replaceChildren(...(l.length ? l.slice(0, 2).map(x => {
    const testo = regole.find(r => r.key === x.error).text, no = el("button", { type: "button", textContent: "No, andava bene", onclick: () => { const g = { esercizio: m.e, errore: x.error, lato, giudizio: "falso", angoli: m.g || {}, picco: Math.round(m.u || 0) }; if (!rete?.manda({ t: "giudizio", g })) return; registro?.negati.add([m.e, lato, x.error].join()); if (!nastro?.giudicato(m.n, x.error, "falso") && seduta) seduta.d.giudizi = [...(seduta.d.giudizi || []), { ...g, testo }]; no.replaceWith(el("small", { textContent: "Ho capito: con questo paziente sarò più prudente." })); } });
    return el("div", {}, el("p", {}, `Ripetizione ${m.n}: «${testo}»`, ...(x.sure === undefined ? [] : [el("small", { textContent: x.sure >= .75 ? "È sicura" : x.sure >= .5 ? "Abbastanza sicura" : "Non è sicura" })])), no); }) : [el("p", { textContent: `Ripetizione ${m.n}: va bene.` })]));
}
let date = [];   // correzioni di questa seduta già riviste
$("bRiv").onclick = () => rivedi(false);
/** Che la correzione sia servita si vede subito, accanto a quella appena data. */
const righe = new Map();
function servita(c) { const li = righe.get(c), e = li && effetto(c); if (!e) return; let p = li.querySelector("small"); if (!p) { p = el("small"); li.lastElementChild.append(p); } p.textContent = fraseEffetto(e); p.className = "effetto " + e.esito; }
function annotaSeduta() {
  if (!seduta?.d.esercizi.length) return null; const tutte = [...new Set([...date, ...(registro?.lista || []).filter(c => c.seguito)])];
  if (registro) { seduta.d.accordo = { ...registro.conto(tutte), versione: info.versione || "" }; seduta.d.lasciati = registro.lasciati(tutte); seduta.d.momenti = registro.daRivedere(); }   // serve anche alla tesi: quanto l'app e il fisioterapista sono d'accordo, per versione
  if (prove.length) seduta.d.prove = prove;
  return seduta.chiudi(tutte, chi?.obiettivo || "");
}
function annota() { const d = annotaSeduta(); return d && archivio.metti("sedute", d).catch(e => console.warn("storico", e)); }
setInterval(annota, 15000);   // se il computer si spegne si perde al massimo un quarto di minuto

let prove = [], bottoni = {};   // prove della causa giudicate in questa seduta
/** La prova della causa: l'app ha fatto fare quattro ripetizioni più corte e dice che cosa ha visto. Se sia davvero così lo decide il fisioterapista. */
function provaCausa(t) {
  const box = el("div", { className: "prova" }), esito = el("p", { className: "tenue" }), riga = el("div", { className: "riga" }), k = t.date + t.id; esito.setAttribute("role", "status"); box.append(el("p", { textContent: `${t.day ? t.day[0].toUpperCase() + t.day.slice(1) + ". " : ""}${t.text}` }), riga, esito);
  const mostra = x => { riga.hidden = x !== null && x !== undefined; esito.textContent = x === true ? "L'hai confermato." : x === false ? "Hai detto che non è così." : ""; esito.hidden = !esito.textContent; }; mostra(t.confirmed); if (!t.ask) { riga.hidden = true; return box; }
  const b = [["Confermo", true], ["Non è così", false]].map(([testo, ok]) => el("button", { type: "button", textContent: testo, onclick: () => { for (const x of b) x.disabled = true; if (!rete?.manda({ t: "prova", date: t.date, id: t.id, ok })) bottoni[k](null); } })); riga.append(...b);
  bottoni[k] = m => { for (const x of b) x.disabled = false; if (m?.fatto) { t.confirmed = m.ok; mostra(m.ok); prove = [...prove.filter(p => p.quando + p.id !== k), { quando: t.date, id: t.id, testo: t.text, confermato: m.ok }]; } else { esito.textContent = "Non sono riuscito a salvarlo sul suo dispositivo, riprova."; esito.hidden = false; } }; return box;
}
const giudicata = m => bottoni[String(m.date) + m.id]?.(m);
let attive = [];   // le correzioni che la sua app gli sta ripetendo
/** La consegna fra una seduta e l'altra: da dove partire, com'è andato con le sue correzioni, che cosa verificare. I numeri completi stanno sotto. */
function riepiloga(r) {
  const el = (n, testo, classe) => { const x = document.createElement(n); if (testo !== undefined) x.textContent = testo; if (classe) x.className = classe; return x; }, box = $("riepilogo"), parte = (titolo, ...dentro) => { const d = el("div"); d.append(el("h3", titolo), ...dentro); return d; };
  const titolo = el("h2", "Com'è andata a casa"); titolo.id = "rT"; const u = r.sessions[0], quando = el("p", `Ultima seduta da solo: ${u.day}, ${u.done} ripetizioni su ${u.planned}${u.pain == null ? "" : `, dolore ${u.pain} su 10`}.`, "tenue");
  const fatica = ["", "facile", "giusta", "faticosa"], tab = righe => { const t = el("table"), h = el("thead"), b = el("tbody"), r0 = el("tr"); r0.append(el("th", ""), ...r.sessions.map(s => el("th", s.day))); h.append(r0); b.append(...righe); t.append(h, b); return t; };
  const riga = (nome, valori, sotto, classe) => { const tr = el("tr", undefined, classe), td = el("td", nome); if (sotto) td.append(el("small", sotto)); tr.append(td, ...valori.map(v => el("td", v ?? "–"))); return tr; };
  // da dove partire: i tre punti più importanti, ognuno con il suo esercizio pronto
  const partenze = r.points.slice(0, 3).map(p => { const li = el("li"), s = el("span", p.text), b = el("button", "Fallo partire"); s.append(el("small", `${p.exercise}: ${p.values.find(v => v)}${p.often ? ", in tutte e due le ultime sedute" : ""}`)); b.setAttribute("aria-label", `Fai partire ${p.exercise}`); b.onclick = () => avvia(p.id); li.append(s, ...(p.id ? [b] : [])); return li; }), lista = el("ol", undefined, "partenze"); lista.append(...partenze);
  // le sue correzioni: dette dall'app, e mantenute alla prima seduta da solo
  const sue = attive.filter(a => a.errore && a.dette).map(a => el("p", `«${a.testo}»: l'app l'ha ripetuta ${a.dette === 1 ? "una volta" : a.dette + " volte"}, e l'errore è sparito ${a.riuscite === 1 ? "una volta" : a.riuscite + " volte"}.`));
  const tiene = (r.kept || []).map(k => el("p", `«${k.text}»: con te l'errore c'era in ${k.was} ripetizioni su ${k.of}, ${k.day} da solo in ${k.now} su ${k.nowOf}. ${k.now / k.nowOf <= k.was / k.of / 2 ? "L'ha mantenuta." : k.now / k.nowOf < k.was / k.of ? "L'ha mantenuta in parte." : "Non l'ha mantenuta: riparti da qui."}`));
  const numeri = el("details"); numeri.append(el("summary", "Tutti i numeri"), ...(r.points.length ? [tab(r.points.map(p => riga(p.text, p.values, p.exercise, p.often ? "spesso" : "")))] : []), tab([riga("Ripetizioni fatte", r.sessions.map(s => `${s.done} su ${s.planned}${s.short ? ", breve" : ""}`)), riga("Corrette", r.sessions.map(s => String(s.correct))),
    riga("Dolore", r.sessions.map(s => s.pain == null ? "non indicato" : `${s.pain} su 10${s.painHigh ? ", oltre la soglia" : ""}`)), riga("Fatica", r.sessions.map(s => fatica[s.effort] || "non indicata"))]));
  const vai = el("button", "Vai al paziente", "primo"); vai.onclick = () => ($("riepilogo").hidden = true);
  const traguardo = r.goal ? [el("p", `Il suo traguardo: ${r.goal[0].toLowerCase()}${r.goal.slice(1)}.`)] : [];
  box.replaceChildren(titolo, quando, ...traguardo, ...r.alerts.map(a => el("p", a, "avviso")), parte("Da dove partire", partenze.length ? lista : el("p", "Da solo è andato bene: nessun errore ripetuto e nessun esercizio lasciato a metà.")),
    ...(tiene.length || sue.length ? [parte("Le tue correzioni, a casa", ...tiene, ...sue)] : []), ...(r.tests?.length ? [parte("La prova della causa", ...r.tests.map(provaCausa))] : []), ...(r.hypotheses?.length ? [parte("Perché potrebbe succedere", el("p", "Sono ipotesi dell'app, da verificare tu.", "tenue"), ...r.hypotheses.map(h => el("p", h)))] : []), numeri, vai);
}
$("bRiep").onclick = () => ($("riepilogo").hidden = !$("riepilogo").hidden);
function grafico(t, e) {
  const c = $("grafico"), d = devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight, q = c.getContext("2d"); if (!W) return; if (c.width !== Math.round(W * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
  q.setTransform(d, 0, 0, d, 0, 0); q.clearRect(0, 0, W, H); const max = Math.max(100, ...serie.map(s => s[1] || 0)), y = v => H - 4 - (H - 10) * v / max;
  q.strokeStyle = "#24443c"; q.lineWidth = 1; q.beginPath(); q.moveTo(0, y(0)); q.lineTo(W, y(0)); q.stroke();
  q.strokeStyle = COLORI.menta; q.lineWidth = 2; q.lineJoin = "round"; q.beginPath(); let su = false;
  for (const [a, v] of serie) { if (v === undefined) { su = false; continue; } const x = W - (t - a) / 20000 * W; su ? q.lineTo(x, y(v)) : q.moveTo(x, y(v)); su = true; } q.stroke();
}

// ------------------------------------------------------------------ immagine e tocco
let vista = { k: 1, x: 0, y: 0 };
function disegna() {
  if (!rete) return; requestAnimationFrame(disegna);
  const d = Math.min(devicePixelRatio || 1, 2), W = Math.round(tela.clientWidth * d), H = Math.round(tela.clientHeight * d); if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H; }
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H); const s = inizio ? Math.floor((Date.now() - inizio) / 1000) : 0; $("durata").textContent = inizio ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "";
  // l'immagine è lo schermo del paziente, già con la guida, la sua figura e la parte accesa: si vede e si tocca la stessa cosa. Fra un esercizio e l'altro è la sua fotocamera.
  if (!viva || paz.readyState < 2 || !paz.videoWidth || (info.fisio && !info.inEsercizio && !chiamata)) return;
  const w = foto?.w || paz.videoWidth, h = foto?.h || paz.videoHeight, k = Math.min(W / w, H / h); vista = { k: k / d, x: (W - w * k) / 2 / d, y: (H - h * k) / 2 / d, w, h };
  g.save(); g.translate((W - w * k) / 2, (H - h * k) / 2); g.scale(k, k); g.drawImage(paz, 0, 0, w, h);
  if (preso) disegnaIndicazione(g, foto?.p || [], { parte: preso.parte, freccia: freccia(preso) }, performance.now() / 1000);
  if (punto) { const t = (performance.now() - punto.t) / 1000; if (t < 3) disegnaPunto(g, punto.x * w, punto.y * h, Math.max(w, h), t); else punto = null; }
  g.restore();
}
const dove = e => { const r = tela.getBoundingClientRect(); return [(e.clientX - r.left - vista.x) / vista.k, (e.clientY - r.top - vista.y) / vista.k]; };
const freccia = p => { const dx = p.x1 - p.x0, dy = p.y1 - p.y0, n = Math.hypot(dx, dy); return n > p.h * 0.07 ? [+(dx / n).toFixed(2), +(dy / n).toFixed(2)] : undefined; };
tela.addEventListener("pointerdown", e => {
  if (e.button || !foto) return; const [x, y] = dove(e); if (x < 0 || y < 0 || x > foto.w || y > foto.h) return; const parte = foto.p && parteToccata(foto.p, x, y);
  if (!parte) { punto = { x: x / foto.w, y: y / foto.h, t: performance.now() }; rete.manda({ t: "punto", x: +punto.x.toFixed(4), y: +punto.y.toFixed(4) }); return; }   // fuori dal corpo: un cerchio, per esempio sulla guida o sul pavimento
  tela.setPointerCapture(e.pointerId); preso = { parte, x0: x, y0: y, x1: x, y1: y, h: statura(foto.p) };
});
tela.addEventListener("pointermove", e => { if (preso) [preso.x1, preso.y1] = dove(e); });
tela.addEventListener("pointercancel", () => (preso = null));
tela.addEventListener("pointerup", () => {
  if (!preso) return; const p = preso, f = freccia(p); preso = null;
  if (!f && scelta?.parte === p.parte) { rete.manda({ t: "togli" }); scelta = null; return; }   // un secondo tocco spegne
  const i = { parte: p.parte, freccia: f }; if (!rete.manda({ t: "indica", ...i })) return; scelta = i; const c = registro?.segna(i), li = storia(PARTI[i.parte].nome + (f ? ", con la direzione" : ""), i.parte); if (c) righe.set(c, li);
});
function storia(t, parte) {
  const s = Math.floor((Date.now() - inizio) / 1000), l = $("storia"), prima = l.firstElementChild; $("sezStoria").hidden = false;
  if (prima && prima.dataset.parte === parte && s - prima.dataset.s < 8) prima.remove();   // due tocchi vicini sono la stessa correzione
  const li = el("li", {}, el("time", { textContent: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` }), el("span", {}, t)); li.dataset.parte = parte; li.dataset.s = s; l.prepend(li); return li;
}
$("bMic").onclick = () => { const t = mio.getAudioTracks()[0]; t.enabled = !t.enabled; $("bMic").setAttribute("aria-pressed", t.enabled); $("bMic").textContent = t.enabled ? "Microfono acceso" : "Microfono spento"; };
$("bCam").onclick = () => { const t = mio.getVideoTracks()[0]; t.enabled = !t.enabled; $("bCam").setAttribute("aria-pressed", t.enabled); $("bCam").textContent = t.enabled ? "Mi vede" : "Non mi vede"; $("io").hidden = !t.enabled; mostrami(); };
function mostrami() { rete?.manda({ t: "fisio", video: !!mio?.getVideoTracks()[0]?.enabled }); }
function esci() {
  nastro?.chiudi(); nastro = limpida = ultimeRegole = null; spento = false; pensato = 0; $("pensa").hidden = true; $("bRec").classList.remove("vivo");
  orecchio?.(); orecchio = null; registro?.chiudi(); registro = seduta = null; date = []; prove = []; bottoni = {}; sala = ""; righe.clear(); attive = []; fermo = null; soccorri(); rete?.chiudi(); rete = null; viva = false; mio?.getTracks().forEach(t => t.stop()); mio = null; foto = scelta = punto = null; esercizio = "";
  $("sala").hidden = true; $("prima").hidden = false; $("entra").disabled = false; $("storia").replaceChildren(); $("sezStoria").hidden = $("numeri").hidden = $("ferma").hidden = $("riepilogo").hidden = $("bRiep").hidden = $("revisione").hidden = $("sola").hidden = true; inCorso("");
}
$("esci").onclick = async () => {
  if (registro && $("revisione").hidden && (registro.lista.length || registro.dubbi().length || seduta?.d.esercizi.length) && !await rivedi(true)) return;
  const n = nastro; await annota(); const p = chi; esci(); await n?.finita; if (p) scheda(p); else casa();
};
addEventListener("pagehide", () => rete?.chiudi());
