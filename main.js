// Fisio nel browser: avvia il codice di Fisio (C# compilato in WebAssembly), gli dà schermo, tocchi, fotocamera, voce e memoria.
// Il riconoscimento del corpo lo fa MediaPipe sul telefono; a Fisio arrivano gli stessi 17 punti che gli darebbe YOLO.
import { dotnet } from "./_framework/dotnet.js";
import { FilesetResolver, PoseLandmarker } from "./vendor/vision_bundle.mjs";

const VERSION = "web 0.10";
const $ = id => document.getElementById(id);
const canvas = $("screen");
let ctx = null;   // contesto 2D, solo se manca WebGL
const bootText = t => ($("bootText").textContent = t);
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

// ------------------------------------------------------------------ voce: le frasi registrate con la voce di Antonio, altrimenti la voce del telefono
// elenco delle frasi registrate (voce/elenco.json: nomi dei file presenti)
let clips = new Set();
fetch("voce/elenco.json").then(r => (r.ok ? r.json() : [])).then(j => (clips = new Set(j))).catch(() => {});
let player = new Audio(), ttsVoice = null;
function pickVoice() {
  const it = speechSynthesis.getVoices().filter(v => /^it/i.test(v.lang));
  const rank = v => (/premium|enhanced|migliorat|neural|natural/i.test(v.name) ? 40 : 0) + (/google/i.test(v.name) ? 20 : 0) + (/compact|espeak/i.test(v.name) ? -30 : 0) + (v.localService ? 2 : 0);
  ttsVoice = it.sort((a, b) => rank(b) - rank(a))[0] || null;
}
if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function speak(text, clip, live) {
  // a esercizio finito l'app non parla più
  if (!live) return;
  hush();
  if (clips.has(clip)) { player.src = "voce/" + clip; player.play().catch(() => tts(text)); return; }
  tts(text);
}
function hush() { player.pause(); if ("speechSynthesis" in window) speechSynthesis.cancel(); }
function tts(text) {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text); u.lang = ttsVoice?.lang || "it-IT"; if (ttsVoice) u.voice = ttsVoice; u.rate = 1;
  speechSynthesis.speak(u);
}

// ------------------------------------------------------------------ suoni brevi (generati da Fisio)
let audio = null; const sounds = {};
function sound(name, view, rate) {
  audio ??= new (window.AudioContext || window.webkitAudioContext)();
  if (view && view.length) {
    const bytes = view.slice(), pcm = new Int16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength >> 1);
    const b = audio.createBuffer(1, pcm.length, rate), ch = b.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) ch[i] = pcm[i] / 32768;
    sounds[name] = b;
  }
  view?.dispose?.();
  if (!sounds[name]) return;
  const s = audio.createBufferSource(); s.buffer = sounds[name]; s.connect(audio.destination); s.start();
}
function unlockAudio() {
  audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.();
  if (!unlockAudio.done) {
    unlockAudio.done = true;
    if ("speechSynthesis" in window) speechSynthesis.speak(new SpeechSynthesisUtterance(""));
    player.muted = true; player.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA="; player.play().catch(() => {}).finally(() => (player.muted = false));
    // inclinazione del telefono: su iPhone va chiesta con un tocco
    if (typeof DeviceMotionEvent?.requestPermission === "function") DeviceMotionEvent.requestPermission().then(s => s === "granted" && listenMotion()).catch(() => {});
    else listenMotion();
  }
}

// ------------------------------------------------------------------ avvio di .NET
bootText("Apro Fisio...");
const runtime = await dotnet.withApplicationArguments().create();
const { setModuleImports, getAssemblyExports, getConfig, runMain } = runtime;
let H = null;   // funzioni esportate da C#

setModuleImports("fisio", {
  speak, hush, sound,
  startCamera: front => startCamera(front),
  stopCamera: () => stopCamera(),
  keepAwake: on => keepAwake(on),
  shareFile: (name, content) => shareFile(name, content),
  pickFile: () => $("file").click(),
});
const exp = await getAssemblyExports(getConfig().mainAssemblyName);
H = exp.FisioPoseYolo.Web.Host;
await runMain();

// file del paziente salvati nel browser (cifrati da Fisio stesso)
const FILES = "fisio_files";
let stored = {};
try { stored = JSON.parse(localStorage.getItem(FILES) || "{}"); } catch {}
for (const [rel, b64] of Object.entries(stored)) { try { H.PutFile(rel, b64); } catch (e) { console.warn("file", rel, e); } }
function persist() {
  let changed;
  try { changed = H.ChangedFiles(); } catch { return; }
  if (!changed) return;
  const parts = changed.split("\n");
  for (let i = 0; i + 1 < parts.length; i += 2) { if (parts[i + 1]) stored[parts[i]] = parts[i + 1]; else delete stored[parts[i]]; }
  try { localStorage.setItem(FILES, JSON.stringify(stored)); } catch (e) { console.warn("memoria piena", e); }
}
setInterval(persist, 2000);
document.addEventListener("visibilitychange", () => { if (document.hidden) { persist(); stopCameraTracks(); } else if (wantCamera) startCamera(camFront); });

const dots = /iPhone|Android/.test(navigator.userAgent) ? 7000 : 9000;
H.Start(VERSION, dots);
// la scheda grafica disegna direttamente sullo schermo (come su Android); altrimenti si copia l'immagine
let gpu = false;
try {
  const GL = runtime.Module.GL;
  const handle = GL?.createContext(canvas, { majorVersion: 2, minorVersion: 0, alpha: false, depth: false, stencil: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: "high-performance" });
  if (handle) { GL.makeContextCurrent(handle); gpu = H.InitGl(); }
} catch (e) { console.warn("WebGL", e); }
if (!gpu) ctx = canvas.getContext("2d", { alpha: false });
if (location.search.includes("prova")) window.__fisio = H;   // solo per le prove automatiche
$("boot").remove();

// ------------------------------------------------------------------ disegno
const probe = document.createElement("div");
probe.style.cssText = "position:fixed;left:env(safe-area-inset-left);top:env(safe-area-inset-top);right:env(safe-area-inset-right);bottom:env(safe-area-inset-bottom);pointer-events:none;visibility:hidden";
document.body.appendChild(probe);
const stat = { skia: 0, draw: 0, nd: 0, frame: 0, pose: 0, nf: 0 };
if (location.search.includes("prova")) setInterval(() => { console.log(`skia ${(stat.skia / Math.max(1, stat.nd)).toFixed(0)} disegno ${(stat.draw / Math.max(1, stat.nd)).toFixed(0)} ms x${stat.nd}, fisio ${(stat.frame / Math.max(1, stat.nf)).toFixed(0)} ms, mediapipe ${(stat.pose / Math.max(1, stat.nf)).toFixed(0)} ms x${stat.nf}, scala ${scale} gpu ${gpu}`); Object.keys(stat).forEach(k => (stat[k] = 0)); }, 3000);
let scale = Math.min(window.devicePixelRatio || 1, 2), slowFrames = 0;
function insets() { const s = getComputedStyle(probe); return [s.left, s.top, s.right, s.bottom].map(v => parseFloat(v) || 0); }
function draw() {
  const w = canvas.clientWidth, h = canvas.clientHeight, pw = Math.round(w * scale), ph = Math.round(h * scale);
  if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
  const t0 = performance.now();
  const [l, t, r, b] = insets();
  if (gpu) { H.RenderGl(pw, ph, scale, l, t, r, b); stat.skia += performance.now() - t0; }
  else {
    const ptr = H.Render(pw, ph, scale, l, t, r, b); stat.skia += performance.now() - t0;
    if (!ptr) return;
    const heap = runtime.localHeapViewU8();
    ctx.putImageData(new ImageData(new Uint8ClampedArray(heap.buffer, ptr, pw * ph * 4), pw, ph), 0, 0);
  }
  // se il telefono fatica, si disegna a una risoluzione un po' più bassa
  const ms = performance.now() - t0; stat.draw += ms; stat.nd++;
  if (ms > 30 && ++slowFrames > 20 && scale > 1.25) { scale = Math.max(1.25, scale - 0.25); slowFrames = 0; } else if (ms < 30) slowFrames = 0;
}
function loop() { requestAnimationFrame(loop); try { draw(); } catch (e) { console.error(e); } }
requestAnimationFrame(loop);

// ------------------------------------------------------------------ tocchi
const kinds = { pointerdown: 0, pointermove: 1, pointerup: 2, pointercancel: 3 };
let down = false;
for (const ev of Object.keys(kinds)) canvas.addEventListener(ev, e => {
  if (ev === "pointerdown") { down = true; unlockAudio(); canvas.setPointerCapture?.(e.pointerId); }
  if (ev === "pointermove" && !down && e.pointerType !== "mouse") return;
  if (ev === "pointerup" || ev === "pointercancel") down = false;
  const r = canvas.getBoundingClientRect();
  H.Touch(kinds[ev], e.clientX - r.left, e.clientY - r.top);
  // il tocco va elaborato subito: su iPhone file, voce e condivisione funzionano solo dentro il gesto
  if (ev === "pointerup") draw();
  e.preventDefault();
}, { passive: false });
canvas.addEventListener("wheel", e => { H.Wheel(e.deltaY); e.preventDefault(); }, { passive: false });
document.addEventListener("keydown", e => { if (e.key === "Escape" || e.key === "Backspace") H.Back(); });
history.pushState({ fisio: 1 }, "");
window.addEventListener("popstate", () => { H.Back(); history.pushState({ fisio: 1 }, ""); });

// file di programma scelto dal paziente
$("file").addEventListener("change", async e => { const f = e.target.files?.[0]; H.Picked(f ? await f.text() : ""); e.target.value = ""; });
async function shareFile(name, content) {
  const file = new File([content], name, { type: "application/json" });
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; } } catch (e) { if (e.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
let wake = null;
async function keepAwake(on) { try { if (on) wake = await navigator.wakeLock?.request("screen"); else { await wake?.release(); wake = null; } } catch {} }

// ------------------------------------------------------------------ inclinazione del telefono (come il sensore di gravità su Android)
function listenMotion() {
  window.addEventListener("devicemotion", e => {
    const g = e.accelerationIncludingGravity; if (!g || g.x == null) return;
    // gli assi del web sono quelli di Android; Safari su iPhone li dà con il segno opposto
    let x = g.x, y = g.y, z = g.z; if (isIOS) { x = -x; y = -y; z = -z; }
    const rot = ((screen.orientation?.angle ?? window.orientation ?? 0) + 360) % 360 / 90;
    const [sx, sy] = rot === 1 ? [-y, x] : rot === 2 ? [-x, -y] : rot === 3 ? [y, -x] : [x, y];
    const up = camFront ? [-sx, sy, -z] : [sx, sy, z];
    if (Math.hypot(...up) > 1) H.Gravity(up[0], up[1], up[2]);
  });
}

// ------------------------------------------------------------------ fotocamera e riconoscimento
const video = $("cam");
let stream = null, wantCamera = false, camFront = false, landmarker = null, loadingModel = null, frameCb = 0;
const work = document.createElement("canvas"), wctx = work.getContext("2d", { willReadFrequently: true });
// da MediaPipe (33 punti) ai 17 punti COCO usati da YOLO e quindi da Fisio
const COCO = [0, 2, 5, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];

async function loadModel() {
  if (landmarker) return landmarker;
  loadingModel ??= (async () => {
    const fileset = await FilesetResolver.forVisionTasks("./vendor/wasm");
    const opts = d => ({ baseOptions: { modelAssetPath: "./models/pose_landmarker_full.task", delegate: d }, runningMode: "VIDEO", numPoses: 1,
      minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5 });
    try { landmarker = await PoseLandmarker.createFromOptions(fileset, opts("GPU")); }
    catch { landmarker = await PoseLandmarker.createFromOptions(fileset, opts("CPU")); }
    return landmarker;
  })();
  return loadingModel;
}
loadModel().catch(e => console.warn("modello", e));

async function startCamera(front) {
  wantCamera = true; camFront = front;
  try {
    stopCameraTracks();
    stream = await navigator.mediaDevices.getUserMedia({ audio: false,
      video: { facingMode: front ? "user" : "environment", width: { ideal: 960 }, height: { ideal: 540 }, frameRate: { ideal: 30 } } });
    if (!wantCamera) { stopCameraTracks(); return; }
    video.srcObject = stream; await video.play();
    await loadModel();
    scheduleFrame();
  } catch (e) {
    console.warn("fotocamera", e);
    if (e.name === "NotAllowedError") H.CameraDenied();
    else H.Notice(window.isSecureContext ? "Non riesco ad aprire la fotocamera. Chiudi le altre app che la usano e riprova." : "Il browser blocca la fotocamera: apri l'app dal suo indirizzo https.");
  }
}
function stopCameraTracks() { stream?.getTracks().forEach(t => t.stop()); stream = null; if (frameCb && video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frameCb); frameCb = 0; }
function stopCamera() { wantCamera = false; stopCameraTracks(); }
function scheduleFrame() {
  if (!stream) return;
  if (video.requestVideoFrameCallback) frameCb = video.requestVideoFrameCallback(onFrame);
  else setTimeout(() => onFrame(performance.now()), 33);
}
let lastVideoT = -1;
function onFrame(now) {
  if (!stream) return;
  try {
    if (video.readyState >= 2 && video.currentTime !== lastVideoT && landmarker) {
      lastVideoT = video.currentTime;
      // immagine ridotta a 640 px sul lato lungo: abbastanza per il riconoscimento e veloce da passare a Fisio
      const vw = video.videoWidth, vh = video.videoHeight, k = Math.min(1, 640 / Math.max(vw, vh));
      const w = Math.round(vw * k), h = Math.round(vh * k);
      if (work.width !== w || work.height !== h) { work.width = w; work.height = h; }
      wctx.drawImage(video, 0, 0, w, h);
      const taken = performance.now(), t0 = taken;
      const res = landmarker.detectForVideo(work, t0);
      const ms = performance.now() - t0;
      const lm = res.landmarks?.[0];
      const pts = lm ? COCO.flatMap(i => [lm[i].x * w, lm[i].y * h, Math.max(0, Math.min(1, lm[i].visibility ?? 0.9))]) : [];
      const img = wctx.getImageData(0, 0, w, h);
      const tf = performance.now();
      H.Frame(new Uint8Array(img.data.buffer), w, h, pts, 0.75, ms, (performance.now() - taken) / 1000);
      stat.frame += performance.now() - tf; stat.pose += ms; stat.nf++;
    }
  } catch (e) { console.error(e); }
  scheduleFrame();
}
