// La diretta dentro Fisio, dal lato del paziente. main.js la carica solo quando serve: link del paziente, o pulsante "Seduta con il fisioterapista".
// Guida tutto il fisioterapista: fa partire gli esercizi, vede lo stesso schermo del paziente e ci tocca sopra. L'app intanto misura e non dà consigli.
import { SedutaPaziente } from "./paziente.js";
import { completa, disegnaIndicazione, disegnaPunto, PARTI } from "./corpo.js";
import { Diretta } from "./collegamento.js";
import { Guida, DISPOSITIVO } from "./guida.js";

const DURATA = 5;   // secondi: quanto Fisio tiene accesa una parte (MarkS in AppLive.cs)
const STATI = { attesa: "Aspetto il fisioterapista", collegata: "In diretta", incerta: "Collegamento debole", chiuso: "Senza rete, riprovo", uscito: "Il fisioterapista è uscito" };
// nomi degli angoli in Fisio (Posed.Features)
const ANGOLI = { ginocchio: "knee_flex", anca: "hip_flex", spalla: "shoulder_abd" };

function misureDaFisio(v) {
  const m = {}; if (!v?.tracked) return m;
  for (const [k, n] of Object.entries(ANGOLI)) { m[k + "_s"] = v.angles[n + "_L"]; m[k + "_d"] = v.angles[n + "_R"]; }
  m.busto = v.angles.trunk_flex; m.principale = v.angle;
  if (v.exercise === "shoulder_abduction") m.spalla = m[v.side === "R" ? "spalla_d" : "spalla_s"];   // conta il braccio dell'esercizio, non il più alto
  return completa(m);
}
const ferma = s => s?.getTracks().forEach(t => t.stop());
/** Chiede fotocamera e microfono insieme. Restituisce la traccia del microfono, null se non c'è; false se il permesso è negato. */
async function permessi() {
  const audio = { echoCancellation: true, noiseSuppression: true };
  try { const s = await navigator.mediaDevices.getUserMedia({ audio, video: true }); s.getVideoTracks().forEach(t => t.stop()); return s.getAudioTracks()[0] || null; }
  catch (e) {
    if (e.name === "NotAllowedError" || e.name === "SecurityError") return false;
    return navigator.mediaDevices.getUserMedia({ audio }).then(s => s.getAudioTracks()[0], () => null);   // manca uno dei due
  }
}
const giaDati = () => Promise.all(["camera", "microphone"].map(name => navigator.permissions.query({ name }))).then(l => l.every(p => p.state === "granted"), () => false);

let vestita = false;
function vesti() { if (vestita) return; vestita = true; document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: new URL("app.css", import.meta.url).href })); }
/** Una schermata sopra l'app, fuori dalla diretta: domanda(guida) restituisce la risposta. */
async function sopra(domanda) {
  vesti(); const el = Object.assign(document.createElement("div"), { id: "diretta" }), box = Object.assign(document.createElement("div"), { className: "d-guida" }); el.append(box); document.body.append(el);
  try { return await domanda(new Guida(box, () => {})); } finally { el.remove(); }
}
export { indietro } from "./guida.js";
export const scegli = () => sopra(g => g.scegli());
export const chiediCodice = () => sopra(g => g.chiedi());

/**
 * codice: quello del paziente. H: funzioni di Fisio. ospite: chi prova, o un dispositivo su cui l'app non è impostata: non si salva niente.
 * scelta: "si" o "figura" se ha già scelto come entrare. suFine: si è tornati all'app.
 * camera(acceso): la fotocamera di Fisio, per vedersi anche fuori dagli esercizi. parla(testo): la voce dell'app.
 */
export async function apri({ codice, H, ospite, camera, parla, versione, scelta, suFine }) {
  vesti();
  const el = Object.assign(document.createElement("div"), { id: "diretta" });
  el.innerHTML = `<div class="d-sala" hidden><p></p><button class="d-si d-finito" hidden>Ho finito</button></div><canvas class="d-segno" aria-hidden="true"></canvas><video class="d-mio" playsinline autoplay muted hidden></video>
    <div class="d-barra" hidden><video class="d-faccia" playsinline autoplay muted hidden></video><p class="d-stato" role="status"></p><p class="d-registra" role="status" hidden>Ti sta registrando</p><button class="d-altro" aria-expanded="false">Altro</button><button class="d-video"></button><button class="d-voce"></button><button class="d-esci">Esci dalla seduta</button></div>
    <div class="d-guida"></div><audio autoplay></audio>`;
  document.body.append(el); H.Deaf(true);
  const $ = s => el.querySelector(s), guida = new Guida($(".d-guida"), parla), via = () => { H.Deaf(false); el.remove(); if (ospite) location.reload(); else H.Unfollow(); suFine(); return null; };
  // il fisioterapista vede subito a che punto è, così può aiutarlo al telefono anche se il collegamento non è ancora partito
  let rifiuto = null; const rete = new Diretta({ codice, ruolo: "paziente", tracce: [], passo: { p: "ciao", d: DISPOSITIVO }, suStato: (s, perche) => { if (s === "rifiutato") rifiuto = perche || "Questo link non è più valido. Chiedine uno nuovo al fisioterapista."; } });
  const passo = p => rete.passo({ p, d: DISPOSITIVO }), lascia = () => rete.chiudi(); addEventListener("pagehide", lascia);
  const basta = () => { removeEventListener("pagehide", lascia); lascia(); if (rifiuto) H.Notice(rifiuto); return via(); };
  if (!scelta) { scelta = await guida.mostra("ciao", [["figura", "Entra senza farti vedere"], ["no", "Non adesso"]]); if (scelta === "no") return basta(); }
  try { if (navigator.audioSession) navigator.audioSession.type = "play-and-record"; } catch {}   // su iPhone "playback" spegne il microfono
  if (!await giaDati()) { passo("consenti"); await guida.mostra("consenti"); passo("permesso"); }
  let mic; while ((mic = await permessi()) === false) { passo("bloccata"); await guida.mostra("bloccata"); passo("permesso"); }
  if (rifiuto) { mic?.stop(); return basta(); } removeEventListener("pagehide", lascia);

  let accesa = null, seduta, giro, live = true, vuole = null, cam = null, punto = null;
  const cambia = s => {
    if (s.stato === "rifiutato") { chiudi(); H.Notice(s.perche || "Questo invito non è più valido. Chiedine uno nuovo al fisioterapista."); return; }
    H.Quiet(s.stato === "collegata"); H.Blind(!s.mostraVideo);
    $(".d-stato").textContent = STATI[s.stato] || ""; $(".d-stato").dataset.viva = s.stato === "collegata";
    $(".d-video").textContent = s.mostraVideo ? "Nascondi il video" : "Mostra il video";
    $(".d-voce").textContent = s.microfono ? "Spegni il microfono" : "Accendi il microfono"; $(".d-voce").hidden = !mic;
    $(".d-barra").hidden = s.stato === "uscito"; $(".d-finito").hidden = s.stato !== "uscito"; $(".d-registra").hidden = !(s.registra && seduta?.inEsercizio !== false && s.stato === "collegata" && s.mostraVideo); $(".d-faccia").hidden = s.stato !== "collegata" || !s.fisioVideo; el.classList.toggle("d-solo", s.stato !== "collegata");
    $(".d-sala p").textContent = s.stato === "collegata" ? (s.fisioVideo ? "" : "Il fisioterapista ti sente. Il suo video è spento.") : s.stato === "attesa" ? "Resta qui. Il fisioterapista sta arrivando." : STATI[s.stato] || "";
    if (s.punto !== punto) { punto = s.punto; if (punto) punto.via = performance.now(); }
    const chiave = s.indicazione ? s.indicazione.parte : null; if (chiave === accesa) return; accesa = chiave; H.Mark(chiave ? PARTI[chiave].segmento : -1, "");
  };
  seduta = new SedutaPaziente({ codice, microfono: mic, mostraVideo: scelta === "si", durata: DURATA, dentroFisio: true, versione, ospite, rete, suAvvia: id => { guida.chiudi(); H.Launch(id); },
    archivio: { riepilogo: () => ospite ? null : JSON.parse(H.Recap() || "null"), leggi: () => ospite ? { correzioni: [] } : JSON.parse(H.KeepNotes()), salva: m => !ospite && H.TakeNotes(JSON.stringify(m)), giudica: (data, id, ok) => !ospite && !!H.Judge?.(data, id, ok) },
    suCambio: cambia, suVideo: t => ($(".d-faccia").srcObject = new MediaStream([t])), suAudio: t => { const a = $("audio"); a.srcObject = new MediaStream([t]); a.play().catch(() => {}); } });
  // se il browser non fa partire la voce da sola (capita su iPhone), parte al primo tocco
  addEventListener("pointerdown", sblocca); function sblocca() { const a = el.querySelector("audio"); if (a?.srcObject && a.paused) a.play().catch(() => {}); }
  $(".d-barra").hidden = false; cambia(seduta.s);
  $(".d-video").onclick = () => seduta.mostra(!seduta.s.mostraVideo);
  $(".d-voce").onclick = () => seduta.parla(!seduta.s.microfono);
  $(".d-altro").onclick = () => { const a = el.classList.toggle("d-aperta"); $(".d-altro").setAttribute("aria-expanded", a); $(".d-altro").textContent = a ? "Chiudi" : "Altro"; };
  $(".d-esci").onclick = $(".d-finito").onclick = chiudi;
  giro = setInterval(() => {
    if (H.Where() === "Live" !== live) { live = !live; el.classList.toggle("d-fuori", !live); $(".d-sala").hidden = live; seduta.dove(live); }
    // la fotocamera della chiamata: ci si vede già mentre si aspetta, così si capisce se si è inquadrati
    const v = seduta.s.mostraVideo; if (v !== vuole) { vuole = v; camera(v).then(c => { if (vuole === v) cam = c; }, e => { console.warn("fotocamera", e); H.Notice("Il fisioterapista ti sente, ma non ti vede: la fotocamera non si apre."); }); }
    seduta.fotocamera(cam?.srcObject?.getVideoTracks()[0]);
    const mio = $(".d-mio"); if (mio.srcObject !== (cam?.srcObject || null)) mio.srcObject = cam?.srcObject || null; mio.hidden = !cam || live;
  }, 250);
  const immagini = setInterval(() => { if (cam && !live && cam.readyState >= 2) seduta?.chiamata(cam, cam.videoWidth, cam.videoHeight); }, 50);
  addEventListener("pagehide", chiudi);
  function chiudi() {
    if (!seduta) return; const s = seduta; seduta = null; clearInterval(giro); clearInterval(immagini); camera(false); removeEventListener("pointerdown", sblocca); removeEventListener("pagehide", chiudi); s.chiudi(); H.Quiet(false); H.Blind(false); H.Mark(-1, "");
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {} setTimeout(via, ospite ? 300 : 0);   // l'ospite torna all'app normale, senza tracce della prova
  }
  // intanto si è già collegati: il fisioterapista può spiegare a voce le ultime due cose
  (async () => { for (const p of ["appoggia", "passi"]) { seduta?.passo(p); await guida.mostra(p); if (!seduta) return; } guida.chiudi(); seduta.passo(""); })();

  /** Indicazioni del fisioterapista sopra lo schermo del paziente, negli stessi punti in cui le vede lui. */
  function segna(schermo) {
    const t = $(".d-segno"), k = Math.min(devicePixelRatio || 1, 2), W = Math.round(schermo.clientWidth * k), H2 = Math.round(schermo.clientHeight * k); if (t.width !== W || t.height !== H2) { t.width = W; t.height = H2; }
    const g = t.getContext("2d"), ora = performance.now(), i = seduta.s.indicazione, p = punto && ora - punto.via < 3000 ? punto : null; if (!i && !p) { if (segna.sporco) g.clearRect(0, 0, W, H2); segna.sporco = false; return; }
    segna.sporco = true; g.clearRect(0, 0, W, H2); const e = seduta.puntiSchermo; if (i && e) disegnaIndicazione(g, e.map(q => [q[0] * W, q[1] * H2, q[2]]), i, ora / 1000); if (p) disegnaPunto(g, p.x * W, p.y * H2, Math.max(W, H2), (ora - p.via) / 1000);
  }
  return {
    /** Chiamata da main.js dopo ogni immagine analizzata. punti: 17 x (x, y, sicurezza) in fila, vuoto se non si vede nessuno. ritardo: da quanti millisecondi è stata presa quell'immagine. */
    immagine(img, w, h, punti, ritardo = 0) {
      if (!seduta) return; const t = H.Live(), v = t ? JSON.parse(t) : null, m = H.OnScreen(); if (!v) return;
      if (v.exercise + v.side !== seduta.quale) { seduta.quale = v.exercise + v.side; seduta.errori(JSON.parse(H.Rules())); }
      const su = m.length && punti.length ? Array.from({ length: 17 }, (_, i) => { const x = punti[3 * i], y = punti[3 * i + 1], d = m[6] * x + m[7] * y + m[8]; return [(m[0] * x + m[1] * y + m[2]) / d, (m[3] * x + m[4] * y + m[5]) / d, punti[3 * i + 2]]; }) : null;
      seduta.daFisio(su, { misure: misureDaFisio(v), ripetizioni: v.reps, esercizio: v.exercise, lato: v.side, fase: v.stage, errori: v.errors, tentativi: v.tries, erroriUltima: v.repErrors, picco: v.peak, angoli: v.angles, dubbi: v.think, ritardo: Math.round(ritardo), camera: punti.length ? Array.from({ length: 51 }, (_, i) => Math.round(i % 3 === 0 ? punti[i] / w * 1000 : i % 3 === 1 ? punti[i] / h * 1000 : punti[i] * 100)) : undefined });
    },
    /** Chiamata da main.js subito dopo aver disegnato lo schermo dell'app: è quello che vede anche il fisioterapista. */
    schermo(tela) { if (!seduta) return; if (H.Where() === "Live") seduta.schermo(tela); segna(tela); },
  };
}
