// Schermo del fisioterapista: vede il paziente (o la sola figura), le misure, gli parla e tocca la parte da correggere.
import { Diretta, locale, nuovoCodice } from "./collegamento.js";
import { ESERCIZI, PARTI, COLORI, frasi, parteToccata, statura, disegnaIndicazione } from "./corpo.js";
import { Registro, revisione, tutte, cancellaTutte } from "./correzioni.js";

const $ = id => document.getElementById(id), tela = $("tela"), g = tela.getContext("2d"), paz = $("paz");
let codice, rete = null, mio = null, viva = false, inizio = 0, info = { video: true, microfono: true }, foto = null, scelta = null, preso = null, esercizio = "squat", serie = [], ultimaVista = "", registro = null, chiamata = false;

function mostraInvito() { const p = $("perProva").checked; $("invito").textContent = new URL("../", location.href).href + "#diretta=" + codice + (p ? "&ospite" : ""); $("comeProva").hidden = !p; }
function invito() { codice = nuovoCodice(); mostraInvito(); }
invito(); $("altro").onclick = invito; $("perProva").onchange = mostraInvito;
$("copia").onclick = async () => { try { await navigator.clipboard.writeText($("invito").textContent); $("copia").textContent = "Copiato"; } catch { getSelection().selectAllChildren($("invito")); $("copia").textContent = "Selezionato: ora copialo"; } setTimeout(() => ($("copia").textContent = "Copia l'indirizzo"), 2500); };
$("chiediChiave").hidden = locale;

for (const [id, e] of Object.entries(ESERCIZI)) { const b = document.createElement("button"); b.textContent = e.nome; b.dataset.id = id; b.hidden = !!e.soloFisio; b.onclick = () => cambia(id); $("esercizi").append(b); }
function cambia(id) { rete?.manda({ t: info.ospite ? "avvia" : "esercizio", id }); scegli(id); }
$("ferma").onclick = () => rete?.manda({ t: "avvia", id: "" });
function scegli(id) { esercizio = id; serie = []; for (const b of $("esercizi").children) b.setAttribute("aria-pressed", b.dataset.id === id); $("nomeMisura").textContent = ESERCIZI[id]?.misura || "Angolo"; }
cambia("squat");

$("entra").onclick = async () => {
  $("entra").disabled = true; $("avviso").hidden = true;
  const audio = { echoCancellation: true, noiseSuppression: true };
  try { mio = await navigator.mediaDevices.getUserMedia({ audio, video: { width: { ideal: 480 }, height: { ideal: 360 }, frameRate: { ideal: 20 } } }); }
  catch { try { mio = await navigator.mediaDevices.getUserMedia({ audio }); } catch { mio = new MediaStream(); } }   // senza permessi può comunque guardare e toccare
  const mic = mio.getAudioTracks()[0], cam = mio.getVideoTracks()[0]; $("bMic").hidden = !mic; $("bCam").hidden = !cam;
  if (cam) { $("io").srcObject = new MediaStream([cam]); $("io").hidden = false; }
  $("prima").hidden = true; $("sala").hidden = false; stato("attesa"); inizio = 0;
  rete = new Diretta({ codice, ruolo: "fisio", chiave: $("chiave").value, tracce: mio.getTracks(), suStato: stato, suMessaggio: arrivo,
    suTraccia: t => { if (t.kind === "video") { paz.srcObject = new MediaStream([t]); paz.play().catch(() => {}); } else { $("voce").srcObject = new MediaStream([t]); $("voce").play().catch(() => {}); } } });
  requestAnimationFrame(disegna);
};
const STATI = { attesa: "Aspetto il paziente", collegata: "In diretta", incerta: "Collegamento debole", chiuso: "Senza rete, riprovo", uscito: "Il paziente è uscito" };
function stato(s, perche) {
  if (s === "dati") { rete.manda({ t: "esercizio", id: esercizio }); mostrami(); return; }
  if (s === "rifiutato") { esci(); $("avviso").textContent = perche || "Il servizio non ti ha fatto entrare. Controlla la chiave."; $("avviso").hidden = false; return; }
  viva = s === "collegata" || (viva && s === "incerta"); if (s === "collegata") inizio ||= Date.now();
  $("stato").textContent = STATI[s] || s; $("stato").className = "spia" + (s === "collegata" ? " viva" : s === "attesa" ? "" : " male");
  $("attesa").textContent = s === "attesa" ? "Quando il paziente apre l'indirizzo che gli hai mandato, lo vedi qui." : s === "uscito" ? "Il paziente è uscito dalla seduta. Se riapre l'indirizzo vi ricollegate." : ""; $("attesa").hidden = viva;
  conta(); if (!viva) { foto = null; $("sola").hidden = true; evidenzia(null); }
}
function arrivo(m) {
  if (m.t === "info") { info = m; $("sola").hidden = m.video; $("sezEs").hidden = !!m.fisio && !m.ospite;
    const fuori = m.fisio && !m.inEsercizio; chiamata = fuori && m.chiamata; if (fuori) { foto = null; evidenzia(null); } $("attesa").textContent = fuori && !chiamata ? "Fra un esercizio e l'altro il paziente non mostra il video. Vi sentite comunque." : ""; $("attesa").hidden = !fuori || chiamata;
    // un ospite non ha un programma: gli esercizi si fanno partire da qui
    if (m.ospite) { $("sezEs").parentElement.prepend($("sezEs")); $("titoloEs").textContent = "Fai partire un esercizio"; for (const b of $("esercizi").children) { b.hidden = false; if (fuori) b.setAttribute("aria-pressed", false); } $("ferma").hidden = fuori; } }
  if (m.t === "spenta") evidenzia(null);
  if (m.t === "riepilogo") { const primo = $("bRiep").hidden; $("bRiep").hidden = false; riepiloga(m.r); if (primo) $("riepilogo").hidden = false; }
  if (m.t === "salva") { if (registro?.codice === m.codice) registro.arrivate(m.attive); else { registro?.chiudi(); registro = new Registro({ codice: m.codice, attive: m.attive, microfono: mio?.getAudioTracks()[0], suCambio: conta }); } conta(); }
  if (m.t === "errori") registro?.errori(m.r);
  if (m.t !== "p") return; registro?.dati(m); const falso = registro?.appenaVisto(); $("bFalso").hidden = !falso; if (falso) $("bFalso").textContent = `Non è un errore: «${falso.text}»`;
  if (m.e && m.e !== esercizio) scegli(m.e);   // dentro Fisio l'esercizio lo decide il programma
  $("app").hidden = !m.e; if (m.e) $("app").textContent = `${ESERCIZI[m.e]?.nome || m.e}. ${m.f === "Setup" ? "Si sta posizionando" : m.c ? "L'app corregge: " + m.c : "Esercizio in corso"}`;
  foto = { w: m.w, h: m.h, m: m.m, p: m.p && Array.from({ length: m.p.length / 3 }, (_, i) => [m.p[3 * i], m.p[3 * i + 1], m.p[3 * i + 2] / 100]) };
  const gradi = x => x === undefined ? "–" : x + "°", e = ESERCIZI[esercizio] || { misura: "Angolo", valore: x => x.principale }, v = e.valore(m.m), k = e.misura.toLowerCase(), t = performance.now();
  $("adesso").textContent = gradi(v); $("rip").textContent = m.r; $("ultima").textContent = gradi(m.u); $("busto").textContent = gradi(m.m.busto);
  const righe = [...new Set([k, "ginocchio", "anca", "spalla"])].map(n => `<tr><td>${n[0].toUpperCase() + n.slice(1)}</td><td>${gradi(m.m[n + "_s"])}</td><td>${gradi(m.m[n + "_d"])}</td></tr>`).join("");
  if (righe !== ultimaVista) $("lati").innerHTML = ultimaVista = righe;
  serie.push([t, v]); while (serie.length && serie[0][0] < t - 20000) serie.shift(); grafico(t, e);
}
/** Correzioni che si stanno salvando, solo se il paziente ha detto di sì. */
function conta() {
  const n = registro?.lista.length || 0; $("bRiv").hidden = $("bDetto").hidden = !registro; if (!registro) $("bFalso").hidden = true; $("bRiv").textContent = n ? `Rivedi le correzioni (${n})` : "Correzioni salvate";
  $("salvo").textContent = registro ? "Le correzioni si salvano: a fine seduta scegli quali tenere." : "Il paziente non ha scelto di salvarle: valgono solo adesso."; $("salvo").hidden = !viva;
}
async function rivedi(chiude) {
  const r = await revisione($("revisione"), registro, chiude); if (!r) return false; if (r === "dopo") return true;
  const reg = registro, n = await reg.conferma(r.scelte, r.togli, m => !!rete?.manda(m)); if (!n && !r.togli.length) return true;
  for (let i = 0; reg.inViaggio?.length && i < 50; i++) await new Promise(ok => setTimeout(ok, 100));   // si aspetta che l'app del paziente confermi
  return true;
}
$("bRiv").onclick = () => rivedi(false);
$("bDetto").onclick = () => { registro.segna({}, true); storia("Correzione a voce salvata"); };
async function deposito() { const l = await tutte().catch(() => []); $("deposito").hidden = !l.length; $("quante").textContent = l.length === 1 ? "Su questo computer c'è una correzione salvata." : `Su questo computer ci sono ${l.length} correzioni salvate.`; $("sicuro").hidden = true; }
deposito();
$("esporta").onclick = async () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ formato: "fisio-correzioni", versione: 1, correzioni: await tutte() })], { type: "application/json" })); a.download = "fisio-correzioni.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$("cancella").onclick = () => ($("sicuro").hidden = false); $("no").onclick = () => ($("sicuro").hidden = true); $("si").onclick = async () => { await cancellaTutte(); deposito(); };

/** Che cosa non è andato nelle ultime due sedute: si apre da solo quando il paziente entra, poi resta sotto "Sedute precedenti". */
function riepiloga(r) {
  const el = (n, testo, classe) => { const x = document.createElement(n); if (testo !== undefined) x.textContent = testo; if (classe) x.className = classe; return x; }, box = $("riepilogo"), titolo = el("h2", r.sessions.length > 1 ? "Com'è andata nelle ultime due sedute" : "Com'è andata nell'ultima seduta"); titolo.id = "rT";
  const fatica = ["", "facile", "giusta", "faticosa"], tab = (righe, testa) => { const t = el("table"), h = el("thead"), b = el("tbody"), r0 = el("tr"); r0.append(el("th", testa), ...r.sessions.map(s => el("th", s.day))); h.append(r0); b.append(...righe); t.append(h, b); return t; };
  const riga = (nome, valori, sotto, classe) => { const tr = el("tr", undefined, classe), td = el("td", nome); if (sotto) td.append(el("small", sotto)); tr.append(td, ...valori.map(v => el("td", v ?? "–"))); return tr; };
  const vai = el("button", "Vai al paziente", "primo"); vai.onclick = () => ($("riepilogo").hidden = true);
  const errori = el("div"); errori.append(el("h3", "Che cosa correggere"), r.points.length ? tab(r.points.map(p => riga(p.text, p.values, p.exercise + (p.often ? ", in tutte e due le sedute" : ""), p.often ? "spesso" : "")), "") : el("p", "Nessun errore ripetuto e nessun esercizio lasciato a metà.", "tenue"));
  const generale = el("div"); generale.append(el("h3", "In generale"), tab([riga("Ripetizioni fatte", r.sessions.map(s => `${s.done} su ${s.planned}${s.short ? ", breve" : ""}`)), riga("Corrette", r.sessions.map(s => String(s.correct))),
    riga("Dolore", r.sessions.map(s => s.pain == null ? "non indicato" : `${s.pain} su 10${s.painHigh ? ", oltre la soglia" : ""}`)), riga("Fatica", r.sessions.map(s => fatica[s.effort] || "non indicata"))], ""));
  box.replaceChildren(titolo, ...r.alerts.map(a => el("p", a, "avviso")), errori, generale, vai);
}
$("bRiep").onclick = () => ($("riepilogo").hidden = !$("riepilogo").hidden);
function grafico(t, e) {
  const c = $("grafico"), d = devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight, q = c.getContext("2d"); if (c.width !== Math.round(W * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
  q.setTransform(d, 0, 0, d, 0, 0); q.clearRect(0, 0, W, H); const max = Math.max(100, ...serie.map(s => s[1] || 0)), y = v => H - 4 - (H - 10) * v / max;
  q.strokeStyle = "#333338"; q.lineWidth = 1; q.beginPath(); q.moveTo(0, y(0)); q.lineTo(W, y(0)); q.stroke();
  q.strokeStyle = COLORI.menta; q.lineWidth = 2; q.lineJoin = "round"; q.beginPath(); let su = false;
  for (const [a, v] of serie) { if (v === undefined) { su = false; continue; } const x = W - (t - a) / 20000 * W; su ? q.lineTo(x, y(v)) : q.moveTo(x, y(v)); su = true; } q.stroke();
}

// ------------------------------------------------------------------ immagine e tocco
let vista = { k: 1, x: 0, y: 0 };
function disegna() {
  if (!rete) return; requestAnimationFrame(disegna);
  const d = Math.min(devicePixelRatio || 1, 2), W = Math.round(tela.clientWidth * d), H = Math.round(tela.clientHeight * d); if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H; }
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H); if (viva && chiamata && paz.readyState >= 2 && paz.videoWidth) { const k = Math.min(W / paz.videoWidth, H / paz.videoHeight); g.drawImage(paz, (W - paz.videoWidth * k) / 2, (H - paz.videoHeight * k) / 2, paz.videoWidth * k, paz.videoHeight * k); }
  if (!viva || !foto) { orologio(); return; }
  const { w, h } = foto, k = Math.min(W / w, H / h); vista = { k: k / d, x: (W - w * k) / 2 / d, y: (H - h * k) / 2 / d };
  g.save(); g.translate((W - w * k) / 2, (H - h * k) / 2); g.scale(k, k);
  if (paz.readyState >= 2) g.drawImage(paz, 0, 0, w, h);   // scheletro e parte accesa sono già nell'immagine: si vede ciò che vede il paziente
  if (preso) disegnaIndicazione(g, foto.p || [], { parte: preso.parte, freccia: freccia(preso) }, performance.now() / 1000);
  g.restore(); orologio();
}
function orologio() {
  const s = inizio ? Math.floor((Date.now() - inizio) / 1000) : 0; $("durata").textContent = inizio ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "";
}
const dove = e => { const r = tela.getBoundingClientRect(); return [(e.clientX - r.left - vista.x) / vista.k, (e.clientY - r.top - vista.y) / vista.k]; };
const freccia = p => { const dx = p.x1 - p.x0, dy = p.y1 - p.y0, n = Math.hypot(dx, dy); return n > p.h * 0.07 ? [+(dx / n).toFixed(2), +(dy / n).toFixed(2)] : undefined; };
tela.addEventListener("pointerdown", e => {
  if (e.button || !foto?.p) return; const [x, y] = dove(e), parte = parteToccata(foto.p, x, y); if (!parte) return;
  tela.setPointerCapture(e.pointerId); preso = { parte, x0: x, y0: y, x1: x, y1: y, h: statura(foto.p) };
});
tela.addEventListener("pointermove", e => { if (preso) [preso.x1, preso.y1] = dove(e); });
tela.addEventListener("pointercancel", () => (preso = null));
tela.addEventListener("pointerup", () => {
  if (!preso) return; const p = preso, f = freccia(p); preso = null;
  if (!f && scelta?.parte === p.parte) { rete.manda({ t: "togli" }); evidenzia(null); return; }   // un secondo tocco spegne
  indica({ parte: p.parte, freccia: f }, foto?.p);
});
function indica(i, punti = i.punti) { delete i.punti; if (!rete.manda({ t: "indica", ...i })) return; evidenzia({ ...i, punti }); registro?.segna(i); storia(PARTI[i.parte].nome + (i.testo ? ": " + i.testo.toLowerCase() : i.freccia ? ", con direzione" : ""), i.parte); }
function evidenzia(i) {
  scelta = i; $("parte").hidden = !i; $("aiuto").hidden = !!i; $("togli").disabled = !i; $("frasi").replaceChildren();
  if (!i) return; $("parte").textContent = PARTI[i.parte].nome;
  for (const t of frasi(i.parte, i.punti, i.freccia)) { const b = document.createElement("button"); b.textContent = t; b.setAttribute("aria-pressed", t === i.testo); b.onclick = () => indica({ ...i, testo: t }); $("frasi").append(b); }
}
function storia(t, parte) {
  const s = Math.floor((Date.now() - inizio) / 1000), l = $("storia"), prima = l.firstElementChild; $("sezStoria").hidden = false;
  if (prima && parte && prima.dataset.parte === parte && s - prima.dataset.s < 8) prima.remove();   // tocco e frase subito dopo sono la stessa correzione
  const li = document.createElement("li"), o = document.createElement("time"); li.dataset.parte = parte; li.dataset.s = s; o.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; li.append(o, t); l.prepend(li);
}
$("bene").onclick = () => { if (!rete.manda({ t: "bene" })) return; evidenzia(null); const g = registro?.giudizio("giusto"); if (g) rete.manda(g); };
$("bFalso").onclick = () => { const e = registro.appenaVisto(), g = registro.giudizio("falso"); $("bFalso").hidden = true; if (g && rete.manda(g)) storia(`L'app si era sbagliata: «${e.text}»`); };
$("togli").onclick = () => { rete.manda({ t: "togli" }); evidenzia(null); };
$("bMic").onclick = () => { const t = mio.getAudioTracks()[0]; t.enabled = !t.enabled; $("bMic").setAttribute("aria-pressed", t.enabled); $("bMic").textContent = t.enabled ? "Microfono acceso" : "Microfono spento"; };
$("bCam").onclick = () => { const t = mio.getVideoTracks()[0]; t.enabled = !t.enabled; $("bCam").setAttribute("aria-pressed", t.enabled); $("bCam").textContent = t.enabled ? "Mi vede" : "Non mi vede"; $("io").hidden = !t.enabled; mostrami(); };
function mostrami() { rete?.manda({ t: "fisio", video: !!mio?.getVideoTracks()[0]?.enabled }); }
function esci() { registro?.chiudi(); registro = null; conta(); deposito(); rete?.chiudi(); rete = null; viva = false; mio?.getTracks().forEach(t => t.stop()); mio = null; $("sala").hidden = true; $("prima").hidden = false; $("entra").disabled = false; $("storia").replaceChildren(); $("sezStoria").hidden = true; $("riepilogo").hidden = $("bRiep").hidden = $("revisione").hidden = true; evidenzia(null); }
$("esci").onclick = async () => { if (registro && $("revisione").hidden && registro.lista.length && !await rivedi(true)) return; esci(); invito(); };
addEventListener("pagehide", () => rete?.chiudi());
