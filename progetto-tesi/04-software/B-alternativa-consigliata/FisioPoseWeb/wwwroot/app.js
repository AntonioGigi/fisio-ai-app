// Interfaccia dell'app: fotocamera, MediaPipe nel browser, disegno, voce e schermate.
import { FilesetResolver, PoseLandmarker } from "./vendor/vision_bundle.mjs";
import { EXERCISES, ERROR_IT, CONNECTIONS, Session, Ghost, analyzeGait } from "./logic.js";
import { buildWeek, weekHtml } from "./weekly.js";
import { Coach, SetupVoice } from "./coach.js";
import { analyzeSetup, phoneTilt, lightStats, SETUP, NON_BLOCKING } from "./setup.js";
import { Avatar3D, placement, placeDefault, placeOnPatient, projectPose, vfovFor, overlap, preparePoses, UPPER_IDX } from "./avatar.js";

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ICONS = {
  squat: '<svg viewBox="0 0 64 64" fill="none" stroke="#ff7a4d" stroke-width="4" stroke-linecap="round"><circle cx="30" cy="10" r="6"/><path d="M30 17l-4 16 14 4 0 18M26 33l-8 10 6 12M28 22l18 2"/></svg>',
  shoulder_abduction: '<svg viewBox="0 0 64 64" fill="none" stroke="#ff7a4d" stroke-width="4" stroke-linecap="round"><circle cx="32" cy="10" r="6"/><path d="M32 17v22M32 39l-6 18M32 39l6 18M32 21l20-10M32 21l-10 16"/></svg>',
  knee_extension: '<svg viewBox="0 0 64 64" fill="none" stroke="#ff7a4d" stroke-width="4" stroke-linecap="round"><circle cx="18" cy="10" r="6"/><path d="M18 17v20h20l18-6M12 37v20M38 37v8"/></svg>',
  sit_to_stand: '<svg viewBox="0 0 64 64" fill="none" stroke="#ff7a4d" stroke-width="4" stroke-linecap="round"><circle cx="30" cy="9" r="6"/><path d="M30 16l-2 20M28 36l4 20M28 22l12 6M10 34h16M14 34v22M10 34V18"/></svg>',
  shoulder_flexion: '<svg viewBox="0 0 64 64" fill="none" stroke="#ff7a4d" stroke-width="4" stroke-linecap="round"><circle cx="28" cy="10" r="6"/><path d="M28 17v22M28 39l-4 18M28 39l4 18M28 21l12-16"/></svg>',
  hip_abduction: '<svg viewBox="0 0 64 64" fill="none" stroke="#ff7a4d" stroke-width="4" stroke-linecap="round"><circle cx="30" cy="9" r="6"/><path d="M30 16v22M30 38l-2 19M30 38l16 14M30 21l-10 14M30 21l10 14"/></svg>',
  marching: '<svg viewBox="0 0 64 64" fill="none" stroke="#ff7a4d" stroke-width="4" stroke-linecap="round"><circle cx="30" cy="9" r="6"/><path d="M30 16v22M30 38l-2 19M30 38l14 0 0 12M30 21l-8 14M30 21l8 14"/></svg>',
  gait: '<svg viewBox="0 0 64 64" fill="none" stroke="#ff7a4d" stroke-width="4" stroke-linecap="round"><circle cx="34" cy="9" r="6"/><path d="M34 16l-4 20-10 20M30 36l10 8 0 13M33 22l-12 8M33 22l12 6"/></svg>',
};
const CARDS = [
  { id: "squat", t: "Squat", d: "Gambe e controllo del tronco" },
  { id: "shoulder_abduction", t: "Abduzione di spalla", d: "Alzare il braccio di lato" },
  { id: "knee_extension", t: "Estensione del ginocchio", d: "Da seduto, con tenuta" },
  { id: "sit_to_stand", t: "Alzarsi dalla sedia", d: "Forza delle gambe ed equilibrio" },
  { id: "shoulder_flexion", t: "Flessione di spalla", d: "Alzare il braccio in avanti" },
  { id: "hip_abduction", t: "Abduzione d'anca", d: "Gamba di lato, in piedi" },
  { id: "marching", t: "Marcia sul posto", d: "Ginocchia alternate in alto" },
  { id: "gait", t: "Analisi del cammino", d: "Cadenza, passo e simmetria" },
];

// ------------------------------------------------------------------ impostazioni ricordate
const SETTINGS = ["patient", "side", "target", "camera", "wide", "model", "voice", "commands", "ghost", "lead", "silhouette", "countreps"];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const saved = store.get("fisio_settings", {});
SETTINGS.forEach(k => { const e = $(k); if (k in saved) e.type === "checkbox" ? (e.checked = saved[k]) : (e.value = saved[k]); });
const cfg = () => Object.fromEntries(SETTINGS.map(k => [k, $(k).type === "checkbox" ? $(k).checked : $(k).value]));
document.addEventListener("change", () => store.set("fisio_settings", cfg()));

// ------------------------------------------------------------------ schermate
function show(id) { document.querySelectorAll(".screen").forEach(s => s.classList.toggle("on", s.id === id)); window.scrollTo(0, 0); }
document.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => { stopAll(); show(b.dataset.go); }));
$("cards").innerHTML = CARDS.map(c => `<button class="card" data-ex="${c.id}">${ICONS[c.id]}<b>${c.t}</b><span>${c.d}</span></button>`).join("");

// ------------------------------------------------------------------ voce
let voiceIt = null;
function pickVoice() { const v = speechSynthesis.getVoices(); voiceIt = v.find(x => /it[-_]IT/i.test(x.lang)) || v.find(x => /^it/i.test(x.lang)) || null; }
if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
const lastSaid = {};
// kind: info | setup | ok | error | rep | rep-error | fatigue. Cosa dire e quando lo decide coach.js:
// qui si evita solo di interrompere una correzione con un'altra.
function speak(text, kind = "info", force = false) {
  showMsg(text, kind);
  if (!cfg().voice || !("speechSynthesis" in window)) return;
  const now = performance.now();
  if (!force && now - (lastSaid[text] || -1e9) < 3000) return;
  lastSaid[text] = now;
  if (!text.trim()) return;
  if (kind === "error" && speechSynthesis.speaking) return;
  if (kind !== "error") speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "it-IT"; if (voiceIt) u.voice = voiceIt; u.rate = 1.05;
  speechSynthesis.speak(u);
}
let msgTimer = 0;
function showMsg(text, kind) {
  if (!text) return;
  const el = $("msg");
  const k = { "rep-error": "error", rep: "ok", setup: "info", ok: "ok" }[kind] || kind;
  const shown = text.replace(/^\d+(\.\s*|$)/, "");
  if (!shown) return;
  el.className = "msg " + k; el.textContent = shown;
  clearTimeout(msgTimer); msgTimer = setTimeout(() => (el.className = "msg"), 2600);
}

// ------------------------------------------------------------------ comandi vocali
let recog = null;
function startCommands(handlers) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!cfg().commands || !SR) return;
  recog = new SR(); recog.lang = "it-IT"; recog.continuous = true; recog.interimResults = false;
  recog.onresult = e => {
    const t = e.results[e.results.length - 1][0].transcript.toLowerCase();
    if (/\b(inizia|via|parti|start)\b/.test(t)) handlers.start?.();
    else if (/\b(pausa|aspetta|ferma)\b/.test(t)) handlers.pause?.();
    else if (/\b(riprendi|continua|vai)\b/.test(t)) handlers.resume?.();
    else if (/\b(fine|basta|stop|termina)\b/.test(t)) handlers.stop?.();
    else if (/\bquant/.test(t)) handlers.count?.();
  };
  recog.onend = () => { if (recog) try { recog.start(); } catch {} };
  try { recog.start(); } catch {}
}
function stopCommands() { const r = recog; recog = null; try { r?.stop(); } catch {} }

// ------------------------------------------------------------------ modello di visione
let landmarker = null, loadedModel = null;
async function loadModel(kind) {
  const seg = !!cfg().silhouette, key = kind + (seg ? "+seg" : "");
  if (landmarker && loadedModel === key) return landmarker;
  try { landmarker?.close(); } catch {}
  $("status").textContent = "Carico il modello di visione...";
  const fileset = await FilesetResolver.forVisionTasks("./vendor/wasm");
  const opts = d => ({ baseOptions: { modelAssetPath: `./models/pose_landmarker_${kind}.task`, delegate: d },
    runningMode: "VIDEO", numPoses: 1, minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
    outputSegmentationMasks: seg });
  try { landmarker = await PoseLandmarker.createFromOptions(fileset, opts("GPU")); }
  catch { landmarker = await PoseLandmarker.createFromOptions(fileset, opts("CPU")); }
  loadedModel = key;
  $("status").textContent = "Pronto. Scegli un esercizio.";
  return landmarker;
}
loadModel(cfg().model).catch(e => ($("status").textContent = "Errore nel caricare il modello: " + e.message));

// ------------------------------------------------------------------ fotocamera
const video = $("video"), canvas = $("canvas"), ctx = canvas.getContext("2d");
let stream = null, facing = cfg().camera;
let wideInfo = "";
async function openCamera() {
  stream?.getTracks().forEach(t => t.stop());
  const base = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };
  stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, ...base } });
  wideInfo = "";
  if (facing === "environment" && cfg().wide) {
    // 1) Android: zoom sotto 1 sulla fotocamera principale (passa al grandangolo dove il telefono lo permette)
    const track = stream.getVideoTracks()[0], caps = track.getCapabilities?.() || {};
    if (caps.zoom && caps.zoom.min < 1) {
      try { await track.applyConstraints({ advanced: [{ zoom: caps.zoom.min }] }); wideInfo = `grandangolo (zoom ${caps.zoom.min})`; } catch {}
    }
    // 2) iPhone e altri: una fotocamera posteriore chiamata "ultra wide" / "grandangolo"
    if (!wideInfo) {
      const cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "videoinput");
      const wide = cams.find(d => /ultra|grandangol|wide/i.test(d.label) && !/front|anterior|frontal|dual|triple/i.test(d.label));
      if (wide) {
        stream.getTracks().forEach(t => t.stop());
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { deviceId: { exact: wide.deviceId }, ...base } });
        wideInfo = "grandangolo";
      }
    }
  }
  video.srcObject = stream; await video.play();
  canvas.width = video.videoWidth; canvas.height = video.videoHeight;
  [video, canvas, avatarCanvas].forEach(e => e.classList.toggle("mirror", facing === "user"));
  aspect = video.videoWidth / video.videoHeight; vfov = vfovFor(aspect);
  avatar?.resize(video.videoWidth, video.videoHeight, vfov);
}

// ------------------------------------------------------------------ sensori: inclinazione del telefono e luce
let tilt = null, light = null;
window.addEventListener("deviceorientation", e => { tilt = phoneTilt(e.beta, e.gamma, screen.orientation?.angle ?? window.orientation ?? 0); });
async function askMotionPermission() {   // iPhone: serve il permesso, chiesto con un tocco
  try { if (typeof DeviceOrientationEvent?.requestPermission === "function") await DeviceOrientationEvent.requestPermission(); } catch {}
}
const lightCanvas = document.createElement("canvas"); lightCanvas.width = lightCanvas.height = 24;
const lightCtx = lightCanvas.getContext("2d", { willReadFrequently: true });
function measureLight() {
  lightCtx.drawImage(video, 0, 0, 24, 24);
  const d = lightCtx.getImageData(0, 0, 24, 24).data, g = new Uint8Array(576);
  for (let i = 0; i < 576; i++) g[i] = 0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2];
  light = lightStats(g, 24);
}

// ------------------------------------------------------------------ avatar 3D e sagoma del paziente
const avatarCanvas = $("avatar");
let avatar = null, THREE = null, aspect = 16 / 9, vfov = 40, avatarPoses = null, avatarYaw = 0;
async function ensureAvatar() {
  if (avatar || !cfg().ghost) return avatar;
  try { THREE = await import("./vendor/three.min.mjs"); avatar = new Avatar3D(avatarCanvas, THREE); }
  catch (e) { console.warn("avatar 3D non disponibile", e); avatar = null; }
  return avatar;
}
const maskCanvas = document.createElement("canvas"), maskCtx = maskCanvas.getContext("2d");
function drawSilhouette(mask) {
  // la maschera ha la risoluzione dell'immagine: la riduciamo di 4 volte per restare veloci anche sul telefono
  const w = mask.width, h = mask.height, step = 4, mw = Math.ceil(w / step), mh = Math.ceil(h / step);
  const src = mask.getAsFloat32Array();
  if (maskCanvas.width !== mw) { maskCanvas.width = mw; maskCanvas.height = mh; }
  const img = maskCtx.createImageData(mw, mh), d = img.data;
  for (let y = 0, k = 0; y < mh; y++) for (let x = 0; x < mw; x++, k += 4) {
    const v = src[(y * step) * w + x * step];
    if (v > 0.5) { d[k] = 40; d[k + 1] = 220; d[k + 2] = 150; d[k + 3] = Math.min(255, (v - 0.5) * 2 * 150); }
  }
  maskCtx.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.drawImage(maskCanvas, 0, 0, canvas.width, canvas.height);
}
let wake = null;
async function keepAwake() { try { wake = await navigator.wakeLock?.request("screen"); } catch {} }

// ------------------------------------------------------------------ ciclo principale
let refs = null;
fetch("references.json").then(r => r.json()).then(j => (refs = j)).catch(() => (refs = {}));
let mode = null, sess = null, ghost = null, running = false, paused = false, raf = 0, lastT = -1, fpsEst = 0, gaitFrames = [];
let exName = null, phase = "idle", countdownEnd = 0, fpsSamples = [], coach = null, setupVoice = null, okSince = 0, lastLight = 0;
let curLm = null, avatarAnchored = false, clothingSince = 0, clothingSaid = false;
let avatarPl = null, facingSign = -1, setupFit = 0, avatarPosesAlt = null, demoT0 = 0, syncFit = 0, lowSyncSince = 0;

function drawSkeleton(pts, highlight, color = "#3ddc84", width = 5) {
  ctx.lineCap = "round";
  for (const [a, b] of CONNECTIONS) {
    const bad = highlight?.has(a) || highlight?.has(b);
    ctx.strokeStyle = bad ? "#ff4d4d" : color; ctx.lineWidth = bad ? width + 3 : width;
    ctx.beginPath(); ctx.moveTo(pts[a][0], pts[a][1]); ctx.lineTo(pts[b][0], pts[b][1]); ctx.stroke();
  }
  for (let i = 11; i < 33; i++) {
    ctx.fillStyle = highlight?.has(i) ? "#ff4d4d" : "#fff";
    ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], highlight?.has(i) ? 9 : 5, 0, 7); ctx.fill();
  }
}

function frame() {
  raf = requestAnimationFrame(frame);
  if (!running || video.readyState < 2 || video.currentTime === lastT) return;
  lastT = video.currentTime;
  const now = performance.now();
  const res = landmarker.detectForVideo(video, now);
  fpsSamples.push(now); while (fpsSamples.length && now - fpsSamples[0] > 2000) fpsSamples.shift();
  fpsEst = fpsSamples.length / 2;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const mask = res.segmentationMasks?.[0];
  if (mask) { try { drawSilhouette(mask); } catch {} finally { mask.close?.(); } }
  const lm = res.landmarks?.[0], wl = res.worldLandmarks?.[0];
  let world = null, img = null;
  if (lm && wl) {
    const vis = lm.slice(11, 29).reduce((s, p) => s + (p.visibility ?? 1), 0) / 18;
    img = lm.map(p => [p.x * canvas.width, p.y * canvas.height]);
    if (vis >= 0.4) world = wl.map(p => [p.x, p.y, p.z]);
  }
  curLm = lm || null;
  if (phase === "setup") return setupFrame(now, lm, wl, img);
  if (phase === "countdown") {
    const left = Math.ceil((countdownEnd - now) / 1000);
    $("countdown").textContent = left > 0 ? left : "";
    $("hint").textContent = "";
    drawAvatar("target", img, now, null);
    if (img) drawSkeleton(img, null, "#4db3ff", thin());
    if (left <= 0) beginExercise();
    return;
  }
  if (paused) { if (img) drawSkeleton(img, null, "#a9cfc9"); return; }
  if (mode === "gait") {
    gaitFrames.push(world);
    if (img) drawSkeleton(img, null);
    $("reps").textContent = Math.round(gaitFrames.length / Math.max(fpsEst, 1));
    $("hint").textContent = world ? "" : "Non ti vedo per intero";
    return;
  }
  const st = sess.process(world);
  const t = now / 1000;
  if (st.person) {
    coach.frame(st.calibrated ? st.errors : [], t);
    if (st.newRep) {
      const r = st.newRep;
      const extra = r.dtw_score != null && r.dtw_score < 55 ? "Guarda l'avatar e prova a seguirlo meglio" : "";
      coach.rep(r, t, extra);
    }
  }
  let syncHint = "";
  if (cfg().lead) {
    // l'avatar fa l'esercizio al ritmo giusto, fermo dove il paziente è entrato: il paziente lo segue sovrapponendosi
    const ap = drawAvatar("lead", img, now, st);
    if (ap && img) {
      syncFit = 0.85 * syncFit + 0.15 * overlapFor(ap, img);
      avatar?.setColor(syncFit > 0.5 ? "#5dff9f" : "#7fe7ff");
      if (syncFit < 0.35) { lowSyncSince ||= now; if (now - lowSyncSince > 3000) syncHint = "Segui la sagoma: muoviti insieme a lei"; }
      else lowSyncSince = 0;
    }
  } else drawAvatar("follow", img, now, st);
  if (img) drawSkeleton(img, st.highlight, "#3ddc84", thin());
  $("hint").textContent = !st.person ? "Non ti vedo per intero: allontanati o sposta il telefono" : !st.calibrated ? "Resta fermo un attimo..." : syncHint;
  if (st.person) updateHud(st);
}

const thin = () => (cfg().silhouette ? 3 : 5);

// Preparazione: la voce guida finché il paziente non è nella posizione giusta (dentro l'avatar), poi parte il conto alla rovescia.
function setupFrame(now, lm, wl, img) {
  if (now - lastLight > 500) { lastLight = now; try { measureLight(); } catch {} }
  const world = wl ? wl.map(p => [p.x, p.y, p.z]) : null;
  const a = analyzeSetup({ lm: lm || null, world, exercise: exName, aspect, tilt, light });
  // vestiti larghi: consiglio che non blocca, solo se dura più di 2 secondi, detto una volta sola
  const clothing = a.issues.find(i => i.key === "clothing");
  if (!clothing) clothingSince = 0; else clothingSince ||= now;
  const advice = clothing && !clothingSaid && now - clothingSince > 2000 ? clothing : null;
  if (advice) clothingSaid = true;
  const issue = a.issues.find(i => !NON_BLOCKING.has(i.key)) || advice || null;
  let fit = 0;
  // l'avatar mostra l'esercizio in continuazione; quando il paziente ci entra si ferma nella posizione di partenza
  const ap = drawAvatar(setupFit > 0.45 ? "target" : "demo", img, now, null);
  if (ap && img) fit = overlapFor(ap, img);
  setupFit = fit;
  const ready = a.ok && (!ap || fit > 0.45);
  if (ready) okSince ||= now; else okSince = 0;
  avatar?.setColor(ready ? "#5dff9f" : "#7fe7ff");
  if (img) drawSkeleton(img, null, ready ? "#5dff9f" : "#4db3ff", thin());
  $("hint").textContent = issue ? issue.msg : ready ? "Perfetto: resta fermo" : "Entra nella sagoma";
  setupVoice.update(issue || (ready ? null : { key: "enter", msg: avatarPoses ? "Guarda la sagoma: ti mostra l'esercizio. Poi mettiti dentro di lei" : "Mettiti in posizione" }), now / 1000);
  $("setupBar").style.width = Math.round(100 * Math.min(1, (okSince ? (now - okSince) / 1500 : 0))) + "%";
  if (okSince && now - okSince > 1500) startCountdown();
}
function startCountdown() {
  phase = "countdown"; countdownEnd = performance.now() + 3000; $("skipBtn").hidden = true; $("setupBar").parentElement.hidden = true;
  speak("Perfetto. Si parte tra tre secondi", "ok", true);
}

// Quale fotogramma del movimento di riferimento mostrare al tempo `now`: l'esercizio intero, poi una pausa
// nella posizione di partenza (DEMO_PAUSE_S), e da capo. Restituisce anche il numero del giro (per alternare le gambe).
const DEMO_PAUSE_S = 1.2;
function demoFrame(now) {
  const ref = refs[exName], n = ref.poses.length, fps = ref.fps || 30;
  const cycle = n / fps + DEMO_PAUSE_S, t = Math.max(0, (now - demoT0) / 1000), k = Math.floor(t / cycle), u = t - k * cycle;
  return { i: u < DEMO_PAUSE_S ? 0 : Math.min(n - 1, Math.floor((u - DEMO_PAUSE_S) * fps)), lap: k };
}
// le pose dell'avatar per il lato che lavora (e per l'altro, negli esercizi a gambe alternate come la marcia)
function prepareAvatar(yaw) {
  const ref = refs[exName], side = sessSide();
  avatarPoses = preparePoses(ref, { side, yaw });
  avatarPosesAlt = exName === "marching" && cfg().side === "auto" ? preparePoses(ref, { side: side === "L" ? "R" : "L", yaw }) : null;
}

// Disegna l'avatar 3D, sempre nel punto della stanza dove il paziente deve stare, tranne in "follow".
// "target": fermo nella posizione di partenza; "demo": mostra l'esercizio in continuazione (preparazione);
// "lead": fa l'esercizio al ritmo giusto e il paziente lo segue; "follow": si muove con il paziente, sopra di lui.
// Restituisce la proiezione sullo schermo della posa da confrontare con il paziente
// (in "demo" la posizione di partenza, in cui il paziente deve entrare).
function drawAvatar(kind, img, now, st) {
  if (!avatar || !avatarPoses) return null;
  const W = canvas.width, H = canvas.height, req = SETUP[exName] || SETUP.default;
  if (req.view === "side" && img) {
    // di profilo: l'avatar guarda dalla stessa parte del paziente (naso davanti alle spalle)
    const s = (img[0][0] - (img[11][0] + img[12][0]) / 2) < 0 ? -1 : 1;
    if (s !== facingSign) { facingSign = s; prepareAvatar(90 * facingSign); }
  }
  let pose = avatarPoses[0];
  if (kind === "demo" || kind === "lead") {
    const { i, lap } = demoFrame(now);
    pose = (avatarPosesAlt && lap % 2 ? avatarPosesAlt : avatarPoses)[i];
  }
  if (kind === "follow" && ghost && st?.person) {
    const g = ghost.poseFor(st.primary), i = Math.max(0, refs[exName].poses.indexOf(g));
    pose = avatarPoses[i];
  }
  avatar.setUpperOnly(!!req.upper);
  let pl;
  if (kind === "follow" && img) {
    const hip = [(img[23][0] + img[24][0]) / 2, (img[23][1] + img[24][1]) / 2];
    const sh = [(img[11][0] + img[12][0]) / 2, (img[11][1] + img[12][1]) / 2];
    const target = placement({ mode: "follow", pose, vfovDeg: vfov, imgW: W, imgH: H, hipPx: hip, torsoPx: Math.hypot(sh[0] - hip[0], sh[1] - hip[1]) });
    // movimento morbido per non far tremare l'avatar
    pl = avatarPl ? blendPl(avatarPl, target, 0.25) : target;
  } else if (phase === "setup") {
    // l'avatar si mette dove è il paziente, alla sua scala (stima della distanza dalle sue misure):
    // niente sagoma piccola "dentro il muro" quando si è vicini alla camera
    const vis = i => (curLm?.[i]?.visibility ?? 0) >= 0.5;
    const t = placeOnPatient({ pose: avatarPoses[0], img, vis, vfovDeg: vfov, imgW: W, imgH: H, front: req.view === "front", upper: !!req.upper });
    if (t) { pl = avatarPl && avatarAnchored ? blendPl(avatarPl, t, 0.2) : t; avatarAnchored = true; }
    else pl = avatarAnchored && avatarPl ? avatarPl : defaultPl(W, H, req);
  } else {
    // conto alla rovescia ed esercizio: resta dove il paziente è entrato, così l'avatar non "salta" mentre si muove
    pl = avatarPl || defaultPl(W, H, req);
  }
  avatarPl = pl;
  avatar.draw(pose, pl);
  return projectPose(kind === "demo" ? avatarPoses[0] : pose, pl, vfov, W, H);
}
const defaultPl = (W, H, req) => placeDefault({ pose: avatarPoses[0], vfovDeg: vfov, imgW: W, imgH: H, fill: (req.height[0] + req.height[1]) / 2, upper: !!req.upper });
const blendPl = (a, b, k) => Object.fromEntries(Object.keys(b).map(key => [key, a[key] + k * (b[key] - a[key])]));
// esercizi delle braccia: si confrontano solo spalle, gomiti e polsi (il paziente può essere seduto)
const overlapFor = (ap, img) => (SETUP[exName] || SETUP.default).upper ? overlap(ap, img, UPPER_IDX) : overlap(ap, img);
const sessSide = () => { const c = cfg(); return c.side === "auto" ? (refs?.[exName]?.side || "L") : c.side; };

function updateHud(st) {
  $("reps").textContent = st.reps;
  const ex = sess.ex, v = Number.isFinite(st.primary) ? st.primary : 0, top = ex.target * 1.2;
  $("meterFill").style.height = Math.max(0, Math.min(100, 100 * v / top)) + "%";
  $("meterFill").classList.toggle("reached", v >= 0.85 * ex.target);
  $("meterTarget").style.bottom = (100 * ex.target / top) + "%";
  $("meterVal").textContent = Math.round(v);
  if (st.newRep) {
    const r = st.newRep;
    $("quality").textContent = `Qualità ${Math.round(r.quality)}`;
    $("ref").textContent = r.dtw_score != null ? `Terapista ${Math.round(r.dtw_score)}%` : "Terapista -";
  }
}

function stopAll() {
  running = false; cancelAnimationFrame(raf); stopCommands();
  try { avatar?.clear(); } catch {}
  stream?.getTracks().forEach(t => t.stop()); stream = null;
  try { wake?.release(); } catch {} wake = null;
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}

// ------------------------------------------------------------------ flusso
document.querySelectorAll(".card").forEach(c => c.addEventListener("click", () => {
  mode = c.dataset.ex === "gait" ? "gait" : "exercise"; exName = c.dataset.ex;
  if (mode === "gait") {
    $("prepTitle").textContent = "Analisi del cammino";
    $("prepView").textContent = "Appoggia il telefono in orizzontale all'altezza del bacino, di lato rispetto al percorso, a 3-4 metri.";
    $("prepIntro").textContent = "Cammina al tuo passo normale da un lato all'altro dell'inquadratura, anche avanti e indietro, per almeno 10 secondi. Poi premi Fine.";
  } else {
    const ex = EXERCISES[exName];
    $("prepTitle").textContent = ex.label;
    $("prepView").textContent = ex.view;
    $("prepIntro").textContent = ex.intro;
  }
  show("prep");
}));

$("startBtn").addEventListener("click", startRun);
async function startRun() {
  const c = cfg();
  if ("speechSynthesis" in window) speechSynthesis.speak(new SpeechSynthesisUtterance(""));  // sblocca la voce su iPhone
  await askMotionPermission();
  try {
    await loadModel(c.model);
    facing = c.camera;
    await ensureAvatar();
    await openCamera();
  } catch (e) {
    alertBox(e.name === "NotAllowedError" ? "Serve il permesso di usare la fotocamera." :
      !window.isSecureContext ? "Il browser blocca la fotocamera perché la pagina non è sicura (https). Aprila dal link https indicato dal PC." :
      "Non riesco ad aprire la fotocamera: " + e.message);
    return;
  }
  show("run"); keepAwake();
  $("exLabel").textContent = mode === "gait" ? "secondi registrati" : "ripetizioni · " + EXERCISES[exName].label;
  $("quality").textContent = "Qualità -"; $("ref").textContent = "Terapista -"; $("reps").textContent = "0";
  document.querySelector(".meter").style.display = mode === "gait" ? "none" : "";
  $("ref").style.display = mode === "gait" ? "none" : "";
  paused = false; running = true; gaitFrames = []; okSince = 0; avatarPl = null; facingSign = 0; avatarAnchored = false; clothingSince = 0; clothingSaid = false;
  const ref = refs?.[exName];
  const req = SETUP[exName] || SETUP.default;
  avatarPoses = avatarPosesAlt = null; demoT0 = performance.now(); syncFit = 0; setupFit = 0; lowSyncSince = 0;
  if (avatar && c.ghost && ref?.poses) prepareAvatar(req.view === "side" ? -90 : 0);
  if (avatar) avatar.visible = !!avatarPoses;
  setupVoice = new SetupVoice({ say: (t, k) => speak(t, k, true) });
  phase = "setup"; $("skipBtn").hidden = false; $("setupBar").style.width = "0"; $("setupBar").parentElement.hidden = false;
  speak(mode === "gait" ? "Appoggia il telefono su un mobile o una mensola, di lato rispetto al percorso. Ti guido io." :
    "Appoggia il telefono su qualcosa di alto e stabile, come un mobile o una mensola, e allontanati. Ti guido io.", "info", true);
  startCommands({ start: () => (phase === "setup" ? startCountdown() : (countdownEnd = performance.now())), pause: togglePause, resume: () => paused && togglePause(),
    stop: finish, count: () => sess && speak(`Hai fatto ${sess.reps.length} ripetizioni`, "info", true) });
  cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}

function beginExercise() {
  phase = "go"; $("countdown").textContent = "";
  const fps = Math.max(8, Math.min(30, Math.round(fpsEst) || 30));
  if (mode === "gait") { speak("Via, cammina", "info", true); gaitFps = fps; return; }
  const c = cfg(), ref = refs?.[exName] || null;
  // la sessione misura; cosa dire lo decide l'allenatore vocale (coach.js). Dalla sessione passa solo l'avviso di fatica.
  sess = new Session(exName, { fps, side: c.side, target: c.target ? +c.target : null, reference: ref, patient: c.patient || "paziente",
    say: (t, k) => k === "fatigue" && speak(t, "fatigue", true) });
  coach = new Coach({ say: (t, k) => speak(t, k, true), countReps: c.countreps });
  ghost = c.ghost && ref?.poses ? new Ghost(ref, exName) : null;
  demoT0 = performance.now(); syncFit = 0; lowSyncSince = 0;   // l'avatar riparte dall'inizio insieme al paziente
  speak(c.ghost && c.lead && ref?.poses ? "Via: muoviti insieme alla sagoma" : "Via", "info", true);
}
let gaitFps = 30;

function togglePause() { paused = !paused; $("pauseBtn").textContent = paused ? "Riprendi" : "Pausa"; speak(paused ? "In pausa" : "Riprendiamo", "info", true); }
$("pauseBtn").addEventListener("click", togglePause);
$("stopBtn").addEventListener("click", finish);
$("skipBtn").addEventListener("click", () => phase === "setup" && startCountdown());
$("flipBtn").addEventListener("click", async () => { facing = facing === "user" ? "environment" : "user"; try { await openCamera(); } catch {} });

let lastSummary = null;
function finish() {
  const wasMode = mode; stopAll();
  if (wasMode === "gait") return finishGait();
  if (!sess || !sess.reps.length) { show("home"); return; }
  lastSummary = sess.summary();
  const hist = store.get("fisio_sessions", []); hist.push(lastSummary); store.set("fisio_sessions", hist.slice(-200));
  renderSummary(lastSummary);
  const s = lastSummary;
  speak(`Fine. ${s.n_reps} ripetizioni, ${s.n_correct} corrette. Qualità media ${Math.round(s.quality_mean)} su cento.`, "info", true);
}

function stat(v, l) { return `<div class="stat"><b>${esc(v)}</b><span>${esc(l)}</span></div>`; }
function renderSummary(s) {
  $("sumTitle").textContent = s.exercise_label;
  $("sumStats").innerHTML = stat(s.n_reps, "ripetizioni") + stat(`${s.n_correct}/${s.n_reps}`, "corrette") +
    stat(Math.round(s.quality_mean), "qualità media su 100") + stat(Math.round(s.peak_mean) + "°", `ampiezza media (obiettivo ${s.target}°)`) +
    (s.dtw_mean != null ? stat(Math.round(s.dtw_mean) + "%", "somiglianza col terapista") : "") +
    (s.symmetry_mean != null ? stat(Math.round(s.symmetry_mean) + "%", "asimmetria destra-sinistra") : "");
  const notes = Object.entries(s.errors_it).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="note">${esc(k)}: ${v} volte</div>`);
  if (s.fatigue_level) notes.unshift(`<div class="note">Fatica: ${esc(s.fatigue_reason)}</div>`);
  $("sumNotes").innerHTML = notes.join("");
  $("sumReps").innerHTML = s.reps.map(r => {
    const q = Math.round(r.quality), cl = q >= 80 ? "" : q >= 60 ? "mid" : "low";
    return `<div class="rep"><b>${r.index}</b><div class="bar"><i class="${cl}" style="width:${q}%"></i></div><span>${q}</span>` +
      (r.errors.length ? `<em>${esc(r.errors.map(e => ERROR_IT[e] || e).join(", "))}</em>` : "") + "</div>";
  }).join("");
  $("saveMsg").textContent = "";
  show("summary");
}

function finishGait() {
  let r;
  try { r = analyzeGait(gaitFrames, gaitFps); } catch (e) { alertBox(e.message); show("home"); return; }
  const pad = n => String(n).padStart(2, "0"), d = new Date();
  lastSummary = { ...r, patient: cfg().patient || "paziente", exercise: "gait", exercise_label: "Analisi del cammino", source: "app telefono",
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}` };
  const hist = store.get("fisio_sessions", []); hist.push(lastSummary); store.set("fisio_sessions", hist.slice(-200));
  $("sumTitle").textContent = "Analisi del cammino";
  $("sumStats").innerHTML = stat(Math.round(r.cadence_steps_min), "passi al minuto") + stat(r.step_length_m.toFixed(2) + " m", "lunghezza del passo (stima)") +
    stat(Math.round(r.asym_step_length_pct) + "%", "asimmetria del passo") + stat(r.speed_m_s.toFixed(2) + " m/s", "velocità (stima)") +
    stat(r.n_steps, "passi analizzati") + stat(Number.isFinite(r.stride_cv_pct) ? r.stride_cv_pct.toFixed(1) + "%" : "-", "irregolarità del ritmo");
  $("sumNotes").innerHTML = r.notes.map(n => `<div class="note">${esc(n)}</div>`).join("");
  $("sumReps").innerHTML = ""; $("saveMsg").textContent = "";
  show("summary");
  speak(`Analisi finita. ${Math.round(r.cadence_steps_min)} passi al minuto. ${r.notes[0]}`, "info", true);
}

$("againBtn").addEventListener("click", () => show("prep"));
function fileName(s) { return s.date.replace(/[-:]/g, "").replace("T", "_") + "_" + (s.exercise === "gait" ? "cammino" : s.exercise) + ".json"; }
$("saveBtn").addEventListener("click", () => {
  if (!lastSummary) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(lastSummary, null, 1)], { type: "application/json" }));
  a.download = fileName(lastSummary); a.click();
  $("saveMsg").textContent = "File scaricato: copialo nella cartella data/sessions del PC per vederlo nella dashboard.";
});
// se l'app e servita dal PC (app/server.py) si puo salvare direttamente nella cartella della dashboard
fetch("api/ping").then(r => r.ok && ($("pcBtn").hidden = false)).catch(() => {});
$("pcBtn").addEventListener("click", async () => {
  try {
    const r = await fetch("api/session", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: fileName(lastSummary), data: lastSummary }) });
    $("saveMsg").textContent = r.ok ? "Salvata sul PC: la trovi nella dashboard." : "Il PC non ha accettato il file.";
  } catch { $("saveMsg").textContent = "PC non raggiungibile."; }
});

// ------------------------------------------------------------------ storico
$("openHistory").addEventListener("click", () => {
  const h = store.get("fisio_sessions", []).slice().reverse();
  $("histList").innerHTML = h.length ? h.map((s, i) => `<div class="hist"><div><b>${esc(s.exercise_label)}</b><br><small>${esc(s.date.replace("T", " ").slice(0, 16))} · ${esc(s.patient)}</small></div>` +
    `<div>${s.exercise === "gait" ? Math.round(s.cadence_steps_min) + " passi/min" : Math.round(s.quality_mean) + "/100 · " + s.n_reps + " rip."}</div></div>`).join("")
    : '<p class="small">Ancora nessuna seduta.</p>';
  show("history");
});

// report della settimana (in corso, o la precedente se questa è ancora vuota), aperto in una nuova scheda da stampare o condividere
$("weekBtn").addEventListener("click", () => {
  const patient = cfg().patient || "", all = store.get("fisio_sessions", []).filter(s => !patient || s.patient === patient);
  let w = buildWeek(all, new Date());
  if (!w.sessions) { const p = buildWeek(all, new Date(Date.now() - 7 * 86400000)); if (p.sessions) w = p; }
  const url = URL.createObjectURL(new Blob([weekHtml(w, patient)], { type: "text/html" }));
  if (!window.open(url, "_blank")) location.href = url;
});

// finestra di avviso dentro la pagina
function alertBox(text) { $("status").textContent = text; show("home"); $("status").scrollIntoView(); }
