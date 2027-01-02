// Fisio nel browser: avvia il codice di Fisio (C# compilato in WebAssembly), gli dà schermo, tocchi, fotocamera, voce e memoria.
// Il riconoscimento del corpo lo fa MediaPipe sul telefono; a Fisio arrivano gli stessi 17 punti che gli darebbe YOLO.
import { dotnet } from "./_framework/dotnet.js";
import { Area, chiama, leggiCodice, leggiProgramma, persona, prendiLink, ricordo } from "./area/dati.js";

// dentro l'app Android la pagina è la stessa: la finestra che la ospita (FisioContenitore) presta le funzioni del telefono
const APP = window.FisioApp ?? null;
const VERSION = (APP ? "app" : "web") + " 0.33.4";
// l'indirizzo di prova di prima porta al link unico, con lo stesso codice
if (location.hostname.endsWith(".workers.dev")) location.replace("https://antoniogigi.github.io/fisio-ai-app/" + location.hash.replace("#diretta=", "#paziente=").replace(/^#paziente=(\w+)&ospite$/, "#diretta=$1&ospite"));
const T0 = performance.now(), log = (...a) => { if (location.search.includes("prova")) console.log(`[${((performance.now() - T0) / 1000).toFixed(1)} s]`, ...a); };
// dalla seconda apertura i file grandi si prendono dal telefono (vedi sw.js)
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(e => console.warn("sw", e));
try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {}   // si sente anche con l'iPhone in silenzioso
const $ = id => document.getElementById(id);
const canvas = $("screen");
let ctx = null;   // contesto 2D, solo se manca WebGL
const bootText = t => ($("bootText").textContent = t);
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

// computer con la webcam: indicazioni diverse su dove metterlo
const desktop = !isIOS && !/Android/i.test(navigator.userAgent);

// ------------------------------------------------------------------ voce: le frasi registrate, altrimenti la voce del dispositivo
// elenco delle frasi registrate (voce/elenco.json: nomi dei file presenti)
const clips = new Map();   // nome -> indirizzo dell'audio: prima quello del sito, poi quello già scaricato, che parte subito
async function loadVoice() {
  const r = await fetch("voce/elenco.json"); if (!r.ok) return;
  const { v, file } = await r.json(), todo = [...file];
  for (const f of file) clips.set(f, `voce/${f}?v=${v}`);
  await new Promise(r => setTimeout(r, 4000));   // all'apertura il telefono ha già da fare: le frasi si preparano dopo, poche alla volta
  const one = async () => { for (let f; (f = todo.shift());) { try { const a = await fetch(`voce/${f}?v=${v}`); if (a.ok) clips.set(f, URL.createObjectURL(await a.blob())); } catch {} } };
  await Promise.all([one(), one()]); log("voce pronta", clips.size);
}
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
  hush(); clip = clip.replace(".ogg", ".mp3");
  if (clips.has(clip)) play(clips.get(clip), `voce/${clip}`); else tts(text);
}
/**
 * Una voce sola alla volta. Quando una frase ne interrompe un'altra, il browser segnala la prima come "non riuscita": non va letta dalla voce del dispositivo,
 * altrimenti si sente sopra quella nuova. Se una registrazione non parte davvero si riprova una volta dal sito, poi si tace: la frase resta scritta sullo schermo.
 */
let turn = 0;
function play(src, again) {
  const mine = ++turn; player.src = src;
  player.play().catch(e => { if (mine === turn && e.name !== "AbortError" && e.name !== "NotAllowedError" && again) play(again); });
}
/** La voce del fisioterapista, registrata in diretta e salvata su questo dispositivo. */
let clipUrl = "";
function speakClip(text, wav, live) {
  if (!live) return;
  hush(); URL.revokeObjectURL(clipUrl); clipUrl = URL.createObjectURL(new Blob([wav], { type: "audio/wav" }));
  play(clipUrl);
}
/** Volume e velocità scelti dal paziente: valgono per le frasi registrate e per la voce del dispositivo. */
let loud = 1, pace = 1;
function tuneVoice(volume, rate) { loud = volume; pace = rate; player.volume = volume; player.defaultPlaybackRate = player.playbackRate = rate; player.preservesPitch = true; }
function hush() { turn++; player.pause(); APP?.hush(); if ("speechSynthesis" in window) speechSynthesis.cancel(); }
function tts(text) {
  if (APP) { APP.speak(text, pace, loud); return; }
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text); u.lang = ttsVoice?.lang || "it-IT"; if (ttsVoice) u.voice = ttsVoice; u.rate = pace; u.volume = loud;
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

// ------------------------------------------------------------------ comandi a voce (Vosk, tutto nel browser: l'audio non esce)
// il riconoscitore e il modello italiano (37 MB in tutto) si scaricano solo se il paziente attiva i comandi
let ear = null, wantEar = false, earStream = null, earCtx = null, earNode = null;
async function loadEar() {
  if (!window.Vosk) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "vendor/vosk.js"; s.onload = ok; s.onerror = () => no(new Error("vosk.js")); document.head.appendChild(s); });
  const model = await window.Vosk.createModel(new URL("models/voce-it.tar.gz", location.href).href, -1);
  return model;
}
function warmEar() { ear ??= loadEar(); ear.catch(e => { console.warn("preparazione ascolto", e); ear = null; }); }
async function listen(on) {
  wantEar = on;
  if (!on) { earNode?.disconnect(); earStream?.getTracks().forEach(t => t.stop()); earNode = earStream = null; earCtx?.suspend(); try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {} return; }
  H.Ear("Loading");
  try {
    try { if (navigator.audioSession) navigator.audioSession.type = "play-and-record"; } catch {}
    const s = await navigator.mediaDevices.getUserMedia({ video: false, audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    if (!wantEar || earStream) { s.getTracks().forEach(t => t.stop()); return; } earStream = s;
    ear ??= loadEar(); const model = await ear; if (!wantEar || earStream !== s) return;
    earCtx ??= new (window.AudioContext || window.webkitAudioContext)(); await earCtx.resume();
    const rec = new model.KaldiRecognizer(earCtx.sampleRate, H.Grammar()); rec.setWords(true);
    rec.on("result", m => { const r = m.result; if (r?.text) log("sentito", r.text); if (r) H.Heard(JSON.stringify(r)); });
    rec.on("partialresult", m => H.Hearing(m.result?.partial ?? ""));
    const node = earCtx.createScriptProcessor(4096, 1, 1); node.onaudioprocess = e => { try { rec.acceptWaveform(e.inputBuffer); } catch (x) { console.warn("ascolto", x); } };
    const src = earCtx.createMediaStreamSource(s); src.connect(node); node.connect(earCtx.destination);
    earNode = { disconnect() { src.disconnect(); node.disconnect(); node.onaudioprocess = null; rec.remove(); } };
    log("ascolto pronto"); H.Ear("On");
  } catch (e) {
    console.warn("comandi a voce", e); earStream?.getTracks().forEach(t => t.stop()); earStream = null; if (e.name !== "NotAllowedError") ear = null;
    if (wantEar) H.Ear(e.name === "NotAllowedError" ? "Denied" : "Failed");
  }
}

// ------------------------------------------------------------------ riconoscimento del corpo
// landmarker: riconoscimento nella pagina; helper: lo stesso in un processo a parte, che non ferma il disegno. Se ne usa uno solo.
let landmarker = null, helper = null, loadingModel = null;
const OPTIONS = { runningMode: "VIDEO", numPoses: 1, outputSegmentationMasks: true, minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5 };
const canHelp = typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined" && typeof createImageBitmap === "function" && !location.search.includes("senzaaiuto");
function startHelper(model) {
  return new Promise((ok, no) => {
    const w = new Worker("riconosci.js"), end = setTimeout(() => fail("non risponde"), 25000);
    const fail = why => { clearTimeout(end); w.terminate(); no(new Error("riconoscimento a parte: " + why)); };
    w.onerror = e => fail(e.message); w.onmessage = e => { if (!e.data.ready) return fail(e.data.error); clearTimeout(end); log("riconoscimento a parte pronto", e.data.ready); w.onerror = null; w.onmessage = null; ok(w); };
    w.postMessage({ model, base: new URL(".", location.href).href, options: OPTIONS });
  });
}
async function loadHere() {
  const { FilesetResolver, PoseLandmarker } = await import("./vendor/vision_bundle.mjs");
  const fileset = await FilesetResolver.forVisionTasks("./vendor/wasm");
  const source = await modelFile.then(b => ({ modelAssetBuffer: b.slice() }), () => ({ modelAssetPath: "./models/pose_landmarker_full.task" }));
  const opts = d => ({ ...OPTIONS, baseOptions: { ...source, delegate: d } });
  let l; try { l = await PoseLandmarker.createFromOptions(fileset, opts("GPU")); }
  catch { l = await PoseLandmarker.createFromOptions(fileset, opts("CPU")); }
  // la prima immagine è lenta perché prepara la scheda grafica: si fa ora, a vuoto
  try { const c = document.createElement("canvas"); c.width = 640; c.height = 360; const g = c.getContext("2d"); g.fillRect(0, 0, 640, 360); l.detectForVideo(c, performance.now()); } catch (e) { console.warn("prova", e); }
  log("riconoscimento pronto"); landmarker = l;
}
async function loadModel() {
  if (landmarker || helper) return;
  loadingModel ??= (async () => {
    if (canHelp) try { helper = await startHelper(await modelFile); helper.onmessage = answered; helper.onerror = () => dropHelper("si è fermato"); return; } catch (e) { console.warn(e); }
    await loadHere();
  })();
  return loadingModel;
}
// il processo a parte non va: si continua nella pagina, senza fermare la seduta
function dropHelper(why) { console.warn("riconoscimento a parte", why); helper?.terminate(); helper = null; asked = null; loadingModel = loadHere(); loadingModel.catch(e => { loadingModel = null; console.warn("modello", e); }); }

// ------------------------------------------------------------------ link creato in PhysioMind (#area=…): il programma si chiede mentre l'app si apre
let primo = null;
function prendiArea() {
  prendiLink(leggiCodice()); return ricordo().codice ? leggiProgramma() : null;
}
primo = prendiArea(); primo?.catch(() => {});

// ------------------------------------------------------------------ avvio di .NET
bootText("Apro Fisio...");
// i file del riconoscimento si scaricano appena finiti quelli dell'app (insieme si rallentano a vicenda) e si accendono dopo la prima schermata
let appLoaded; const afterApp = new Promise(r => (appLoaded = r));
const modelFile = afterApp.then(() => fetch("models/pose_landmarker_full.task")).then(r => r.arrayBuffer()).then(b => new Uint8Array(b));
modelFile.catch(() => {}); afterApp.then(() => fetch("vendor/wasm/vision_wasm_internal.wasm")).then(r => r.arrayBuffer()).catch(() => {});
const runtime = await dotnet.withApplicationArguments().withModuleConfig({ onDownloadResourceProgress: (n, tot) => { if (tot) bootText(n < tot ? `Apro Fisio... ${Math.round(100 * n / tot)}%` : "Ci siamo quasi..."); } }).create();
appLoaded(); log(".NET pronto");
const { setModuleImports, getAssemblyExports, getConfig, runMain } = runtime;
let H = null;   // funzioni esportate da C#

setModuleImports("fisio", {
  speak, speakClip, tuneVoice, hush, sound, listen: on => { listen(on); }, warmEar,
  startCamera: front => startCamera(front),
  stopCamera: () => stopCamera(),
  keepAwake: on => keepAwake(on),
  shareFile: (name, content) => shareFile(name, content),
  pickFile: () => $("file").click(),
  canRemind: () => !!APP, remind: (on, hour, minute) => { APP?.remind(on, hour, minute); tellWeek(); }, openSettings: () => APP?.settings(),
  openLive: () => seduta(), openArea: () => apriArea(),
  tick: () => { try { navigator.vibrate?.(8); } catch {} },
});
const exp = await getAssemblyExports(getConfig().mainAssemblyName);
H = exp.FisioPoseYolo.Web.Host;
await runMain();

// file del paziente salvati nel browser (cifrati da Fisio stesso)
// un ospite che prova la diretta non vede e non cambia i dati di chi usa di solito questo dispositivo
const leggiLink = () => { const m = location.hash.match(/^#(?:paziente|diretta)=([A-HJ-NP-Z2-9]{10})(&ospite)?$/); return m && { codice: m[1], ospite: !!m[2] }; };
const link = leggiLink(); let ospite = !!link?.ospite;
const FILES = "fisio_prova_files";
// la prima volta si aspetta il programma, così si parte già con i dati della persona giusta; dopo no, perché l'ultimo è già qui
if (!ospite && leggiCodice() && primo) {
  let p = await Promise.race([primo.catch(() => null), new Promise(r => setTimeout(r, 6000))]);
  // il link chiede la password prima di tutto il resto, così l'app parte già con il programma della persona giusta
  if (p?.status === "password") try { if (await (await import("./area/area.js")).chiediPassword(p)) { primo = leggiProgramma(); p = await primo.catch(() => null); } } catch (e) { console.warn("password", e); }
  if (p?.status === "open") persona(p.ref);
}
let stored = {};
if (!ospite) try { stored = JSON.parse(localStorage.getItem(FILES) || "{}"); } catch {}
for (const [rel, b64] of Object.entries(stored)) { try { H.PutFile(rel, b64); } catch (e) { console.warn("file", rel, e); } }
let cambiata = false;   // sono arrivati i dati di un'altra persona: si riparte senza salvare sopra i suoi
/** Al promemoria dell'app Android bastano le date delle sedute fatte: così tace quando non serve. */
function tellWeek() { if (APP && !ospite) try { const [days, done] = H.Week().split("|"); APP.progress(+days, done); } catch (e) { console.warn("promemoria", e); } }
function persist() {
  if (ospite || cambiata) return;
  let changed;
  try { changed = H.ChangedFiles(); } catch { return; }
  if (!changed) return;
  const parts = changed.split("\n");
  for (let i = 0; i + 1 < parts.length; i += 2) { if (parts[i + 1]) stored[parts[i]] = parts[i + 1]; else delete stored[parts[i]]; }
  try { localStorage.setItem(FILES, JSON.stringify(stored)); tellWeek(); area?.invia(); } catch (e) { console.warn("memoria piena", e); }
}
let area = null;
const CODICE = "fisio_prova_paziente";   // il codice della seduta in diretta
const codice = () => { try { return localStorage.getItem(CODICE); } catch { return null; } };
function ricorda(c) { try { localStorage.setItem(CODICE, c); } catch {} H.LiveReady(true); }
setInterval(persist, 2000);
document.addEventListener("visibilitychange", () => { if (document.hidden) { persist(); stopCameraTracks(); } else if (wantCamera) startCamera(camFront); else if (callCam) cameraForCall(true).catch(() => {}); });

const dots = /iPhone|Android/.test(navigator.userAgent) ? 7000 : 9000;
H.Start(VERSION, dots, desktop);
if (!ospite && ricordo().codice) await collegaArea(primo);
// la scheda grafica disegna direttamente sullo schermo (come su Android); altrimenti si copia l'immagine
let gpu = false;
try {
  const GL = runtime.Module.GL;
  const handle = GL?.createContext(canvas, { majorVersion: 2, minorVersion: 0, alpha: false, depth: false, stencil: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: "high-performance" });
  if (handle) { GL.makeContextCurrent(handle); gpu = H.InitGl(); }
} catch (e) { console.warn("WebGL", e); }
if (!gpu) ctx = canvas.getContext("2d", { alpha: false });
if (location.search.includes("prova")) window.__fisio = H;   // solo per le prove automatiche
$("boot").remove(); log("prima schermata");
// il riconoscimento blocca lo schermo qualche secondo mentre si prepara: si accende quando il paziente comincia, non quando apre l'app
const TRAIN = new Set(["Prep", "Place", "Live"]), watch = setInterval(() => { if (!TRAIN.has(H.Where())) return; clearInterval(watch); loadModel().catch(e => { loadingModel = null; console.warn("modello", e); }); }, 250);
loadVoice().catch(() => {});

// ------------------------------------------------------------------ un solo link: l'app, gli esercizi del paziente e la seduta in diretta
// #paziente=CODICE è il link fisso del paziente, #diretta=CODICE&ospite quello per far provare. Il codice resta su questo dispositivo, così la diretta si apre anche dalla prima schermata.
let diretta = null, occupata = false;
// nell'app installata il link può essersi aperto nel browser: lì il pulsante c'è sempre, e chiede di incollarlo
H.LiveReady(!ospite && (!!codice() || matchMedia("(display-mode: standalone)").matches || !!window.FisioApp));
/** Apre la seduta. scelta: come entra, se l'ha già detto. */
async function seduta(scelta, prova) {
  if (occupata) return; occupata = true;
  try {
    const m = await import("./diretta/app.js"); let c = prova || codice();
    if (!c) { c = await m.chiediCodice(); if (!c) { occupata = false; return; } ricorda(c); }
    if (prova || !H.Follow()) { ospite = true; H.Guest(); }   // app mai impostata su questo dispositivo: si entra lo stesso, senza salvare
    diretta = await m.apri({ codice: c, H, ospite, camera: cameraForCall, parla: t => speak(t, H.Clip(t), true), versione: VERSION, scelta, suFine: () => { diretta = null; occupata = false; } });
  } catch (e) { occupata = false; console.warn("diretta", e); H.Notice("Non riesco ad aprire la seduta in diretta. Controlla internet e riprova."); }
}
async function entra(l) {
  if (!l) return; if (l.ospite) { if (ospite) seduta(undefined, l.codice); else location.reload(); return; }   // chi prova parte da un'app pulita
  ricorda(l.codice); if (occupata || H.Where() === "Live") return; occupata = true; let come = "solo";
  try { come = await (await import("./diretta/app.js")).scegli(); } catch (e) { console.warn("ingresso", e); } occupata = false; if (come !== "solo") seduta(come);
}
let moduli = null; import("./diretta/app.js").then(m => (moduli = m), () => {});
/** Tasto Indietro: prima chiude ciò che ha aperto la diretta, poi torna indietro nell'app. Falso se si è già alla prima schermata. */
window.fisioBack = () => (!!document.getElementById("diretta") && !!moduli?.indietro()) || chiudiArea() || H.Back();
function chiudiArea() { const b = document.querySelector("#area .a-indietro"); b?.click(); return !!b; }
addEventListener("hashchange", () => { if (leggiCodice()) { prendiArea()?.catch(() => {}); persist(); cambiata = true; location.reload(); return; } entra(leggiLink()); });   // link toccato con l'app già aperta, o passato dall'app Android
entra(link);

// ------------------------------------------------------------------ l'area del paziente, gestita da PhysioMind (vedi area/)
/** Aspetta il primo programma al massimo qualche secondo: senza rete si parte con l'ultimo. */
async function collegaArea(risposta) {
  area ??= new Area({ H, ricorda, suPersona: () => { cambiata = true; location.reload(); } }); area.segna();
  await Promise.race([area.aggiorna(risposta).then(() => area.invia()), new Promise(r => setTimeout(r, leggiCodice() ? 3000 : 1200))]);
}
async function apriArea() {
  if (occupata) return;
  try { const m = await import("./area/area.js"); if (area?.stato === "password") { if (!(await m.chiediPassword(area.studio))) return; await area.aggiorna(); } m.apri({ area, app: APP, condividi: shareFile, inizia: () => { if (!H.Press("start")) H.Notice("Tocca «Inizia» quando sei pronto."); } }); } catch (e) { console.warn("area", e); H.Notice("Non riesco ad aprire la tua area. Controlla internet e riprova."); }
}
addEventListener("online", () => { area?.invia(); if (area && !area.dati) area.aggiorna(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden && area && Date.now() - area.quando > 60000) area.aggiorna().then(() => area.invia()); });
// lo studio vede quanto tempo il paziente usa l'app, come faceva con la pagina di prima
setInterval(() => { if (area?.aperto && !document.hidden) chiama("portal_track", { p_kind: "time", p_item: null, p_seconds: 30 }).catch(() => {}); }, 30000);

// ------------------------------------------------------------------ disegno
const probe = document.createElement("div");
probe.style.cssText = "position:fixed;left:env(safe-area-inset-left);top:env(safe-area-inset-top);right:env(safe-area-inset-right);bottom:env(safe-area-inset-bottom);pointer-events:none;visibility:hidden";
document.body.appendChild(probe);
const stat = { skia: 0, draw: 0, nd: 0, frame: 0, pose: 0, nf: 0 };
if (location.search.includes("prova")) setInterval(() => { console.log(`skia ${(stat.skia / Math.max(1, stat.nd)).toFixed(0)} disegno ${(stat.draw / Math.max(1, stat.nd)).toFixed(0)} ms x${stat.nd}, fisio ${(stat.frame / Math.max(1, stat.nf)).toFixed(0)} ms, mediapipe ${(stat.pose / Math.max(1, stat.nf)).toFixed(0)} ms x${stat.nf}, scala ${scale} gpu ${gpu}`); Object.keys(stat).forEach(k => (stat[k] = 0)); }, 3000);
let scale = Math.min(window.devicePixelRatio || 1, 2), slowFrames = 0;
let lastTouch = performance.now(), lastDraw = 0, lastTick = 0, late = 0, ticks = 0;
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
function loop() {
  requestAnimationFrame(loop); const now = performance.now(), gap = now - lastTick; lastTick = now;
  // la scheda grafica non dice quanto fatica: si capisce dalle immagini in ritardo. Se lo sono quasi tutte, si disegna un po' meno fitto
  if (gap < 400) { ticks++; if (gap > 27) late++; } if (ticks >= 45) { if (late > 32 && scale > 1.25) { scale = Math.max(1.25, scale - 0.25); log("scala", scale); } ticks = late = 0; }
  // non serve disegnare più di 60 volte al secondo, e la metà basta quando nessuno tocca una schermata ferma: il telefono scalda meno
  const calm = now - lastTouch > 8000 && !diretta && !stream; if (now - lastDraw < (calm ? 30 : 14)) return; lastDraw = now;
  try { draw(); diretta?.schermo(canvas); } catch (e) { console.error(e); }
}
requestAnimationFrame(loop);

// ------------------------------------------------------------------ tocchi
const kinds = { pointerdown: 0, pointermove: 1, pointerup: 2, pointercancel: 3 };
let down = false, downX = 0, downY = 0;
for (const ev of Object.keys(kinds)) canvas.addEventListener(ev, e => {
  lastTouch = performance.now();
  if (ev === "pointerdown") { down = true; unlockAudio(); canvas.setPointerCapture?.(e.pointerId); }
  const r = canvas.getBoundingClientRect(), x = e.clientX - r.left; let y = e.clientY - r.top;
  if (e.pointerType === "mouse") {
    if (ev === "pointerdown" && e.button !== 0) return;
    if (ev === "pointermove") canvas.style.cursor = down || H.Hot(x, y) ? "pointer" : "default";
    // con il mouse si scorre con la rotellina: trascinare vale solo in orizzontale (cursori e corpo da girare)
    if (ev === "pointerdown") { downX = x; downY = y; }
    if (ev === "pointermove") { if (Math.abs(x - downX) < 14) return; y = downY; }
  }
  if (ev === "pointermove" && !down) return;
  if (ev === "pointerup" && !down) return;
  if (ev === "pointerup" || ev === "pointercancel") down = false;
  H.Touch(kinds[ev], x, y);
  // il tocco va elaborato subito: su iPhone file, voce e condivisione funzionano solo dentro il gesto
  if (ev === "pointerup") draw();
  e.preventDefault();
}, { passive: false });
canvas.addEventListener("wheel", e => { H.Wheel(e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight * 0.8 : 1)); e.preventDefault(); }, { passive: false });
canvas.addEventListener("contextmenu", e => e.preventDefault());
document.addEventListener("keydown", e => { if (e.key === "Escape" || e.key === "Backspace") { H.Back(); return; }
  const go = { ArrowDown: 80, ArrowUp: -80, PageDown: innerHeight * 0.8, PageUp: -innerHeight * 0.8 }[e.key]; if (go) H.Wheel(go);
});
if (!APP) history.pushState({ fisio: 1 }, "");
if (!APP) window.addEventListener("popstate", () => { fisioBack(); history.pushState({ fisio: 1 }, ""); });

// file di programma scelto dal paziente
$("file").addEventListener("change", async e => { const f = e.target.files?.[0]; H.Picked(f ? await f.text() : ""); e.target.value = ""; });
async function shareFile(name, content) {
  const type = name.endsWith(".ics") ? "text/calendar" : name.endsWith(".html") ? "text/html" : name.endsWith(".csv") ? "text/csv" : "application/json";
  if (APP) { APP.share(name, type, content); return; }
  const file = new File([content], name, { type });
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; } } catch (e) { if (e.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
let wake = null;
async function keepAwake(on) { if (APP) { APP.keepAwake(on); return; } try { if (on) wake = await navigator.wakeLock?.request("screen"); else { await wake?.release(); wake = null; } } catch {} }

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
let stream = null, wantCamera = false, camFront = false, frameCb = 0;
const work = document.createElement("canvas"), wctx = work.getContext("2d", { willReadFrequently: true });
// da MediaPipe (33 punti) ai 17 punti COCO usati da YOLO e quindi da Fisio
const COCO = [0, 2, 5, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28], FEET = [29, 30, 31, 32];   // talloni e punte

async function startCamera(front) {
  wantCamera = true; camFront = front;
  try {
    clearTimeout(offTimer); const t = performance.now();
    if (await openCamera(front)) { if (!frameCb) scheduleFrame(); if (landmarker || helper) return; }   // ancora accesa dalla serie prima
    if (!wantCamera) { if (!callCam) stopCameraTracks(); return; }
    log("fotocamera aperta in", Math.round(performance.now() - t), "ms");
    if (!frameCb) scheduleFrame();   // si vede subito; il giudizio parte appena il riconoscimento è pronto
    await loadModel();
  } catch (e) {
    console.warn("fotocamera", e);
    if (e.name === "NotAllowedError") H.CameraDenied();
    else H.Notice(window.isSecureContext ? "Non riesco ad aprire la fotocamera. Chiudi le altre app che la usano e riprova." : "Il browser blocca la fotocamera: apri l'app dal suo indirizzo https.");
  }
}
/** Accende la fotocamera, una richiesta alla volta. Vero se era già accesa. */
let opening = Promise.resolve();
function openCamera(front) {
  return opening = opening.catch(() => {}).then(async () => {
    if (stream && streamFront === front && stream.getVideoTracks()[0]?.readyState === "live") return true;
    stopCameraTracks(); streamFront = front;
    stream = await navigator.mediaDevices.getUserMedia({ audio: false,
      video: { facingMode: front ? "user" : "environment", width: { ideal: 960 }, height: { ideal: 540 }, frameRate: { ideal: 30 } } });
    video.srcObject = stream; await video.play(); return false;
  });
}
/** In diretta ci si vede anche fra un esercizio e l'altro: la stessa fotocamera, senza riconoscimento. */
let callCam = false;
async function cameraForCall(on) {
  callCam = on; clearTimeout(offTimer); if (!on) { if (!wantCamera) stopCameraTracks(); return null; }
  await openCamera(streamFront ?? true); if (!callCam && !wantCamera) stopCameraTracks(); return callCam ? video : null;
}
function stopCameraTracks() { stream?.getTracks().forEach(t => t.stop()); stream = null; if (frameCb && video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frameCb); frameCb = 0; }
// fra una serie e l'altra resta aperta pochi secondi: riaprirla è lento
let offTimer = 0, streamFront = null;
function stopCamera() { wantCamera = false; clearTimeout(offTimer); if (!callCam) offTimer = setTimeout(stopCameraTracks, 15000); }
function scheduleFrame() {
  frameCb = 0; if (!stream || !wantCamera) return;
  if (video.requestVideoFrameCallback) frameCb = video.requestVideoFrameCallback(onFrame);
  else frameCb = setTimeout(() => onFrame(performance.now()), 33);
}
let lastVideoT = -1, maskTurn = 0, asked = null, lastAt = 0;
const flat = (lm, w, h) => lm ? [...COCO, ...FEET].flatMap(i => [lm[i][0] * w, lm[i][1] * h, Math.max(0, Math.min(1, lm[i][2]))]) : [];
const solid = v => v ? COCO.flatMap(i => v[i]) : [];     // gli stessi 17 punti in 3D, in metri: dicono se un arto viene verso la fotocamera
// quando il riconoscimento segue chi è passato davanti al paziente, quella persona si copre per due immagini: così la perde e trova lui. Sullo schermo non si vede
const veil = document.createElement("canvas"); let leave = [], veiled = 0;
function toDetect(w, h) {
  if (!veiled) { leave = H.Leave(); if (leave.length === 4) veiled = 2; }
  if (!veiled) return work;
  veiled--; veil.width = w; veil.height = h; const c = veil.getContext("2d"), [x0, y0, x1, y1] = leave;
  c.drawImage(work, 0, 0); c.fillStyle = "#777"; c.fillRect(x0 * w, y0 * h, (x1 - x0) * w, (y1 - y0) * h); return veil;
}
function onFrame() {
  if (!stream) return;
  try {
    if (video.readyState >= 2 && video.currentTime !== lastVideoT) {
      lastVideoT = video.currentTime;
      // immagine ridotta a 640 px sul lato lungo: abbastanza per il riconoscimento e veloce da passare a Fisio
      const vw = video.videoWidth, vh = video.videoHeight, k = Math.min(1, 640 / Math.max(vw, vh));
      const w = Math.round(vw * k), h = Math.round(vh * k);
      if (work.width !== w || work.height !== h) { work.width = w; work.height = h; }
      const taken = performance.now(); wctx.drawImage(video, 0, 0, w, h);
      const rgba = new Uint8Array(wctx.getImageData(0, 0, w, h).data.buffer), age = () => (performance.now() - taken) / 1000;
      if (landmarker) {
        const res = landmarker.detectForVideo(toDetect(w, h), taken), ms = performance.now() - taken, seg = res.segmentationMasks?.[0];
        const pts = flat(res.landmarks?.[0]?.map(q => [q.x, q.y, q.visibility ?? 0.9]), w, h);
        H.Frame(rgba, w, h, pts, solid(res.worldLandmarks?.[0]?.map(q => [q.x, q.y, q.z])), 0.75, ms, age(), true); stat.pose += ms; stat.nf++;
        diretta?.immagine(work, w, h, pts, performance.now() - taken);
        // mentre ci si prepara il contorno della persona dà al corpo a puntini la sua corporatura (una volta ogni 4 immagini basta)
        if (seg && maskTurn++ % 4 === 0 && H.WantsOutline()) {
          const a = seg.getAsFloat32Array(), sw = seg.width, sh = seg.height, st = Math.max(1, Math.round(Math.max(sw, sh) / 320)), mw = Math.floor(sw / st), mh = Math.floor(sh / st), m = new Uint8Array(mw * mh);
          for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) m[y * mw + x] = a[y * st * sw + x * st] * 255;
          H.Outline(m, mw, mh, w, h);
        }
        res.segmentationMasks?.forEach(s => s.close());
      } else {
        H.Preview(rgba, w, h, age());     // l'immagine è già pronta da mostrare; i punti arrivano appena il riconoscimento ha finito
        if (helper && asked && taken - asked.taken > 4000) dropHelper("non risponde");
        if (helper && !asked) {
          const mine = asked = { taken, rgba, w, h };
          createImageBitmap(toDetect(w, h)).then(image => { if (asked !== mine || !helper) { image.close(); return; } lastAt = Math.max(lastAt + 1, taken); helper.postMessage({ image, at: lastAt, outline: maskTurn++ % 4 === 0 && H.WantsOutline() }, [image]); }, e => dropHelper(e.message));
        }
      }
    }
  } catch (e) { console.error(e); }
  scheduleFrame();
}
// risposta del riconoscimento a parte
function answered(e) {
  const m = e.data, q = asked; asked = null; if (!q) return;
  if (m.error) { if (++answered.bad > 5) dropHelper(m.error); return; }
  answered.bad = 0; if (!wantCamera) return;
  const pts = flat(m.points, q.w, q.h);
  H.Frame(q.rgba, q.w, q.h, pts, solid(m.world), 0.75, m.ms, (performance.now() - q.taken) / 1000, false); stat.pose += m.ms; stat.nf++;
  diretta?.immagine(work, q.w, q.h, pts, performance.now() - q.taken);
  if (m.mask) H.Outline(m.mask.d, m.mask.w, m.mask.h, q.w, q.h);
}
answered.bad = 0;
