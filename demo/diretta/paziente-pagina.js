// Pagina del paziente per provare la diretta senza il resto di Fisio: fotocamera, riconoscimento e disegno a tutto schermo.
import { FilesetResolver, PoseLandmarker } from "../vendor/vision_bundle.mjs";
import { SedutaPaziente } from "./paziente.js";
import { pulisciCodice } from "./collegamento.js";
import { DA_MEDIAPIPE, ESERCIZI, PARTI, COLORI, disegnaFigura, disegnaScheletro, disegnaIndicazione } from "./corpo.js";

const $ = id => document.getElementById(id), cam = $("cam"), scena = $("scena"), g = scena.getContext("2d");
let seduta = null, flusso = null, modello = null, ultimo = null, sveglia = null, frontale = true;

// il codice sta dopo il cancelletto: non arriva al sito e si toglie subito dall'indirizzo
const dato = pulisciCodice(location.hash.slice(1));
if (dato) { $("codice").value = dato; $("chiediCodice").hidden = true; history.replaceState(null, "", location.pathname); }

const lavoro = document.createElement("canvas"), lg = lavoro.getContext("2d");
function carica() {
  return modello ??= (async () => {
    const f = await FilesetResolver.forVisionTasks("../vendor/wasm"), o = d => ({ baseOptions: { modelAssetPath: "../models/pose_landmarker_full.task", delegate: d }, runningMode: "VIDEO", numPoses: 1 });
    try { return await PoseLandmarker.createFromOptions(f, o("GPU")); } catch { return await PoseLandmarker.createFromOptions(f, o("CPU")); }
  })().catch(e => { modello = null; throw e; });
}
carica().catch(() => {});

const avviso = t => { $("avviso").textContent = t; $("avviso").hidden = !t; };
$("modulo").addEventListener("submit", async e => {
  e.preventDefault(); const codice = pulisciCodice($("codice").value), modo = e.submitter?.value || "figura";
  if (codice.length !== 10) { avviso("Il codice ha 10 lettere e numeri. Lo trovi nel messaggio del fisioterapista."); $("codice").focus(); return; }
  avviso(""); $("modulo").querySelectorAll("button").forEach(b => (b.disabled = true));
  try {
    const video = { facingMode: "user", width: { ideal: 960 }, height: { ideal: 540 }, frameRate: { ideal: 30 } }, audio = { echoCancellation: true, noiseSuppression: true };
    try { flusso = await navigator.mediaDevices.getUserMedia({ video, audio }); }
    catch (x) { if (x.name === "NotFoundError") flusso = await navigator.mediaDevices.getUserMedia({ video }); else throw x; }   // senza microfono si può fare lo stesso
    cam.srcObject = new MediaStream(flusso.getVideoTracks()); await cam.play();
    frontale = flusso.getVideoTracks()[0].getSettings().facingMode !== "environment";
    $("inizio").hidden = true; $("seduta").hidden = false;
    seduta = new SedutaPaziente({ codice, microfono: flusso.getAudioTracks()[0], mostraVideo: modo === "video", suCambio: mostra,
      suVideo: t => { $("faccia").srcObject = new MediaStream([t]); },
      suAudio: t => { $("voce").srcObject = new MediaStream([t]); $("voce").play().catch(() => {}); } });
    mostra(seduta.s); navigator.wakeLock?.request("screen").then(w => (sveglia = w)).catch(() => {});
    giro(await carica());
  } catch (x) {
    console.warn(x); chiudi(); $("seduta").hidden = true; $("inizio").hidden = false;
    avviso(x.name === "NotAllowedError" ? "Per la seduta serve il permesso di usare la fotocamera e il microfono. Tocca il lucchetto accanto all'indirizzo e scegli Consenti." : "Non riesco ad aprire la fotocamera. Chiudi le altre app che la usano e riprova.");
  } finally { $("modulo").querySelectorAll("button").forEach(b => (b.disabled = false)); }
});

let tCam = -1;
function giro(m) {
  if (!seduta) return;
  if (cam.readyState >= 2 && cam.currentTime !== tCam) {
    tCam = cam.currentTime; const k = Math.min(1, 640 / Math.max(cam.videoWidth, cam.videoHeight)), w = Math.round(cam.videoWidth * k), h = Math.round(cam.videoHeight * k);
    if (lavoro.width !== w || lavoro.height !== h) { lavoro.width = w; lavoro.height = h; }
    lg.drawImage(cam, 0, 0, w, h);
    try {
      const r = m.detectForVideo(lavoro, performance.now()), l = r.landmarks?.[0], s = r.worldLandmarks?.[0];
      const p = l && DA_MEDIAPIPE.map(i => [l[i].x * w, l[i].y * h, l[i].visibility ?? 0.9]), q = s && DA_MEDIAPIPE.map(i => [s[i].x, s[i].y, s[i].z]);
      ultimo = { w, h, p }; seduta.fotogramma(lavoro, w, h, p, q); disegna();
    } catch (e) { console.error(e); }
  }
  requestAnimationFrame(() => giro(m));
}
function disegna() {
  const d = Math.min(devicePixelRatio || 1, 2), W = Math.round(innerWidth * d), H = Math.round(innerHeight * d); if (scena.width !== W || scena.height !== H) { scena.width = W; scena.height = H; }
  const { w, h, p } = ultimo, k = Math.max(W / w, H / h), stretto = Math.min(W / w, H / h), z = k / stretto > 1.35 ? stretto : k;   // si taglia solo se si perde poco: la figura deve restare intera
  g.fillStyle = COLORI.fondo; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2, H / 2); g.scale(frontale ? -z : z, z); g.translate(-w / 2, -h / 2);   // specchiato, come davanti a uno specchio
  // con "solo la figura" il paziente vede esattamente quello che vede il fisioterapista
  if (seduta?.s.mostraVideo) { g.globalAlpha = 0.72; g.drawImage(cam, 0, 0, w, h); g.globalAlpha = 1; } else if (p) disegnaFigura(g, p);
  if (p) { disegnaScheletro(g, p); disegnaIndicazione(g, p, seduta?.s.indicazione, performance.now() / 1000); } g.restore();
}

const STATI = { attesa: "Aspetto il fisioterapista", collegata: "In diretta", incerta: "Collegamento debole, aspetta un attimo", chiuso: "Senza rete, riprovo", uscito: "Il fisioterapista è uscito" };
function mostra(s) {
  if (s.stato === "rifiutato") { chiudi(); $("seduta").hidden = true; $("inizio").hidden = false; $("chiediCodice").hidden = false; avviso(s.perche || "Questo codice non è valido."); return; }
  $("stato").textContent = STATI[s.stato] || ""; $("stato").className = "pillola spia" + (s.stato === "collegata" ? " viva" : s.stato === "attesa" ? "" : " male");
  $("nomeEs").textContent = ESERCIZI[s.esercizio].nome; $("rip").textContent = s.ripetizioni;
  $("bVideo").textContent = s.mostraVideo ? "Nascondi il mio video" : "Mostra il mio video"; $("bVoce").textContent = s.microfono ? "Spegni il microfono" : "Accendi il microfono"; $("bVoce").hidden = !seduta?.mic && !s.microfono;
  $("messaggio").hidden = !s.messaggio; if (s.messaggio) $("messaggio").textContent = s.messaggio; $("messaggio").classList.toggle("bene", s.bene);
  // la frase sta in alto se si corregge una parte bassa e viceversa, così non copre mai la freccia
  const q = PARTI[s.indicazione?.parte]?.punti; if (q && ultimo?.p) $("messaggio").classList.toggle("alto", q.reduce((a, i) => a + ultimo.p[i][1], 0) / q.length > ultimo.h * 0.5);
  $("faccia").hidden = s.stato !== "collegata" || !s.fisioVideo;
}
$("bVideo").onclick = () => seduta.mostra(!seduta.s.mostraVideo);
$("bVoce").onclick = () => seduta.parla(!seduta.s.microfono);
$("esci").onclick = () => { const n = seduta.s.ripetizioni; chiudi(); $("seduta").hidden = true; $("fine").hidden = false; $("fineTesto").textContent = n ? `Hai fatto ${n} ripetizioni. Fotocamera e microfono sono spenti.` : "Fotocamera e microfono sono spenti."; };
$("ancora").onclick = () => { $("fine").hidden = true; $("inizio").hidden = false; };
function chiudi() { seduta?.chiudi(); seduta = null; flusso?.getTracks().forEach(t => t.stop()); flusso = null; cam.srcObject = null; sveglia?.release().catch(() => {}); sveglia = null; g.clearRect(0, 0, scena.width, scena.height); }
addEventListener("pagehide", chiudi);
