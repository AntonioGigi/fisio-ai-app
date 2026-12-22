// Interfaccia dell'app: fotocamera, MediaPipe nel browser, disegno, voce e schermate.
import { FilesetResolver, PoseLandmarker } from "./vendor/vision_bundle.mjs";
import { EXERCISES, ERROR_IT, CONNECTIONS, Session, analyzeGait, features } from "./logic.js";
import { Guide, GuideClock, checkFraming } from "./guide.js";

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ICONS = {
  squat: '<svg viewBox="0 0 64 64" fill="none" stroke="#ff7a4d" stroke-width="4" stroke-linecap="round"><circle cx="30" cy="10" r="6"/><path d="M30 17l-4 16 14 4 0 18M26 33l-8 10 6 12M28 22l18 2"/></svg>',
  shoulder_abduction: '<svg viewBox="0 0 64 64" fill="none" stroke="#ff7a4d" stroke-width="4" stroke-linecap="round"><circle cx="32" cy="10" r="6"/><path d="M32 17v22M32 39l-6 18M32 39l6 18M32 21l20-10M32 21l-10 16"/></svg>',
  sit_to_stand: '<svg viewBox="0 0 64 64" fill="none" stroke="#ff7a4d" stroke-width="4" stroke-linecap="round"><circle cx="26" cy="9" r="6"/><path d="M26 16l2 18 14 0 0 20M28 34l-8 20M24 22l12 4M10 40h22M12 40v16"/></svg>',
  knee_extension: '<svg viewBox="0 0 64 64" fill="none" stroke="#ff7a4d" stroke-width="4" stroke-linecap="round"><circle cx="18" cy="10" r="6"/><path d="M18 17v20h20l18-6M12 37v20M38 37v8"/></svg>',
  gait: '<svg viewBox="0 0 64 64" fill="none" stroke="#ff7a4d" stroke-width="4" stroke-linecap="round"><circle cx="34" cy="9" r="6"/><path d="M34 16l-4 20-10 20M30 36l10 8 0 13M33 22l-12 8M33 22l12 6"/></svg>',
};
const CARDS = [
  { id: "squat", t: "Squat", d: "Gambe e controllo del tronco" },
  { id: "shoulder_abduction", t: "Abduzione di spalla", d: "Alzare il braccio di lato" },
  { id: "sit_to_stand", t: "Alzarsi dalla sedia", d: "Gambe ed equilibrio" },
  { id: "knee_extension", t: "Estensione del ginocchio", d: "Da seduto, con tenuta" },
  { id: "gait", t: "Analisi del cammino", d: "Cadenza, passo e simmetria" },
];

// ------------------------------------------------------------------ impostazioni ricordate
const SETTINGS = ["patient", "side", "target", "setReps", "camera", "model", "voice", "voiceName", "commands", "ghost", "countreps"];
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
// Voce: si sceglie la voce italiana più naturale tra quelle del telefono (le "migliorate" o neurali prima delle compatte)
let voiceIt = null, voicesIt = [];
const voiceRank = v => (/premium|enhanced|migliorat|neural|natural/i.test(v.name) ? 40 : 0) + (/google/i.test(v.name) ? 20 : 0) +
  (/alice|federica|emma|paola|luca|elsa|isabella|diego|giorgio/i.test(v.name) ? 8 : 0) + (/compact|eloquence|espeak/i.test(v.name) ? -30 : 0) +
  (/it[-_]IT/i.test(v.lang) ? 5 : 0) + (v.localService ? 2 : 0);
function pickVoice() {
  voicesIt = speechSynthesis.getVoices().filter(x => /^it/i.test(x.lang)).sort((a, b) => voiceRank(b) - voiceRank(a));
  const sel = $("voiceName"), want = sel.value || saved.voiceName || "";
  sel.innerHTML = '<option value="">La migliore disponibile</option>' + voicesIt.map(v => `<option value="${esc(v.name)}">${esc(v.name)}</option>`).join("");
  sel.value = voicesIt.some(v => v.name === want) ? want : "";
  voiceIt = voicesIt.find(v => v.name === sel.value) || voicesIt[0] || null;
}
if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
$("voiceName").addEventListener("change", pickVoice);
$("voiceTest").addEventListener("click", () => { pickVoice(); speak("Ciao, sono la tua guida. Ti dico io come muoverti, tu segui la sagoma.", "info", true); });
const lastSaid = {};
function speak(text, kind = "info", force = false) {
  if (kind !== "setup") showMsg(text.replace(/^\d+\.\s*$/, ""), kind);
  if (!cfg().voice || !("speechSynthesis" in window)) return;
  const now = performance.now();
  if (!force && now - (lastSaid[text] || -1e9) < 3000) return;
  lastSaid[text] = now;
  if (kind === "rep" && !cfg().countreps) text = text.replace(/^\d+\.\s*/, "");
  if (!text.trim()) return;
  if (kind === "error" && speechSynthesis.speaking) return;   // non interrompere: il prossimo errore arrivera
  if (kind === "rep" || kind === "fatigue") speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = voiceIt?.lang || "it-IT"; if (voiceIt) u.voice = voiceIt; u.rate = 1; u.pitch = 1;
  speechSynthesis.speak(u);
}
let msgTimer = 0;
function showMsg(text, kind) {
  if (!text) return;
  const el = $("msg");
  const k = kind === "rep" ? (/Ottimo/.test(text) ? "ok" : /Rispetto/.test(text) ? "info" : /\d+\.\s+\S/.test(text) ? "error" : "info") : kind;
  el.className = "msg " + k; el.textContent = text.replace(/^\d+\.\s*/, "") || text;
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
    else if (handlers.number) { const n = parseNumber(t); if (n != null) handlers.number(n); }
  };
  recog.onend = () => { if (recog) try { recog.start(); } catch {} };
  try { recog.start(); } catch {}
}
const NUM_IT = ["zero", "uno", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove", "dieci"];
function parseNumber(t) {
  const d = t.match(/\b(10|[0-9])\b/); if (d) return +d[1];
  const w = t.split(/\s+/).map(x => NUM_IT.indexOf(x.replace("un", "uno").replace(/[^a-z]/g, ""))).find(i => i >= 0);
  return w ?? null;
}
function stopCommands() { const r = recog; recog = null; try { r?.stop(); } catch {} }

// ------------------------------------------------------------------ modello di visione
let landmarker = null, loadedModel = null;
async function loadModel(kind) {
  if (landmarker && loadedModel === kind) return landmarker;
  $("status").textContent = "Carico il modello di visione...";
  const fileset = await FilesetResolver.forVisionTasks("./vendor/wasm");
  const opts = d => ({ baseOptions: { modelAssetPath: `./models/pose_landmarker_${kind}.task`, delegate: d },
    runningMode: "VIDEO", numPoses: 1, minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5 });
  try { landmarker = await PoseLandmarker.createFromOptions(fileset, opts("GPU")); }
  catch { landmarker = await PoseLandmarker.createFromOptions(fileset, opts("CPU")); }
  loadedModel = kind;
  $("status").textContent = "Pronto. Scegli un esercizio.";
  return landmarker;
}
loadModel(cfg().model).catch(e => ($("status").textContent = "Errore nel caricare il modello: " + e.message));

// ------------------------------------------------------------------ fotocamera
const video = $("video"), canvas = $("canvas"), ctx = canvas.getContext("2d");
let stream = null, facing = cfg().camera;
async function openCamera() {
  stream?.getTracks().forEach(t => t.stop());
  stream = await navigator.mediaDevices.getUserMedia({ audio: false,
    video: { facingMode: facing, width: { ideal: 960 }, height: { ideal: 540 }, frameRate: { ideal: 30 } } });
  video.srcObject = stream; await video.play();
  canvas.width = video.videoWidth; canvas.height = video.videoHeight;
  [video, canvas].forEach(e => e.classList.toggle("mirror", facing === "user"));
}
let wake = null;
async function keepAwake() { try { wake = await navigator.wakeLock?.request("screen"); } catch {} }

// ------------------------------------------------------------------ ciclo principale
let refs = null;
fetch("references.json").then(r => r.json()).then(j => (refs = j)).catch(() => (refs = {}));
let mode = null, sess = null, guide = null, clock = null, running = false, paused = false, raf = 0, lastT = -1, fpsEst = 0, gaitFrames = [];
let exName = null, phase = "idle", countdownEnd = 0, fpsSamples = [], exSide = "L";
// preparazione: buffer degli ultimi fotogrammi, da quanto si è fermi e in posizione, ultimo avviso detto
let setupBuf = [], okSince = -1, hintKey = "", hintSince = 0, hintSaid = "", hintSaidAt = -1e9, lastFrameT = 0, followSum = 0, followN = 0, faultSince = {};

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

function drawGuide(pts, faults) {
  ctx.save(); ctx.lineCap = "round"; ctx.globalAlpha = 0.55;
  const bad = new Set(faults.map(f => f.join("-")));
  for (const [a, b] of CONNECTIONS) {
    ctx.strokeStyle = bad.has(a + "-" + b) ? "#ffb347" : "#ffffff"; ctx.lineWidth = 18;
    ctx.beginPath(); ctx.moveTo(pts[a][0], pts[a][1]); ctx.lineTo(pts[b][0], pts[b][1]); ctx.stroke();
  }
  const hx = (pts[7][0] + pts[8][0]) / 2, hy = (pts[7][1] + pts[8][1]) / 2, r = 0.55 * Math.hypot(pts[7][0] - pts[8][0], pts[7][1] - pts[8][1]) + 14;
  ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(hx, hy, r, 0, 7); ctx.fill();
  ctx.restore();
}

// avviso di preparazione: si mostra subito, a voce solo se resta uguale per un attimo (niente avvisi che cambiano di continuo)
function setupHint(fr, now) {
  if (fr.key !== hintKey) { hintKey = fr.key; hintSince = now; }
  $("hint").textContent = fr.hint;
  if (!fr.ok && now - hintSince > 1300 && (hintSaid !== fr.key || now - hintSaidAt > 8000)) {
    speak(fr.hint, "setup", true); hintSaid = fr.key; hintSaidAt = now;
  }
}

function frame() {
  raf = requestAnimationFrame(frame);
  if (!running || video.readyState < 2 || video.currentTime === lastT) return;
  lastT = video.currentTime;
  const now = performance.now(), dt = Math.min(0.2, (now - (lastFrameT || now)) / 1000); lastFrameT = now;
  const res = landmarker.detectForVideo(video, now);
  fpsSamples.push(now); while (fpsSamples.length && now - fpsSamples[0] > 2000) fpsSamples.shift();
  fpsEst = fpsSamples.length / 2;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const lm = res.landmarks?.[0], wl = res.worldLandmarks?.[0];
  let world = null, img = null;
  if (lm && wl) {
    const vis = lm.slice(11, 29).reduce((s, p) => s + (p.visibility ?? 1), 0) / 18;
    img = lm.map(p => [p.x * canvas.width, p.y * canvas.height]);
    if (vis >= 0.4) world = wl.map(p => [p.x, p.y, p.z]);
  }
  if (phase === "countdown") {       // solo per il cammino
    const left = Math.ceil((countdownEnd - now) / 1000);
    $("countdown").textContent = left > 0 ? left : "";
    $("hint").textContent = world ? "Ti vedo. Mettiti all'inizio del percorso." : "Non ti vedo ancora per intero.";
    if (img) drawSkeleton(img, null, "#4db3ff");
    if (left <= 0) beginExercise();
    return;
  }
  if (phase === "setup") {
    const fr = checkFraming(exName, lm || null, world ? features(world) : null);
    if (img) drawSkeleton(img, null, fr.ok ? "#3ddc84" : "#4db3ff");
    setupHint(fr, now);
    if (fr.ok && world) {
      setupBuf.push({ world, img }); if (setupBuf.length > 20) setupBuf.shift();
      // fermo: i punti si spostano poco rispetto a mezzo secondo fa
      const old = setupBuf[Math.max(0, setupBuf.length - 15)].img;
      const moved = Math.max(...[11, 12, 23, 24, 25, 26].map(i => Math.hypot(img[i][0] - old[i][0], img[i][1] - old[i][1]))) / canvas.height;
      if (moved > 0.04) okSince = now; else if (okSince < 0) okSince = now;
    } else { okSince = -1; setupBuf = []; }
    const prog = okSince < 0 ? 0 : Math.min(1, (now - okSince) / 2000);
    $("setupBar").classList.add("on"); $("setupBar").firstElementChild.style.width = 100 * prog + "%";
    if (prog >= 1 && setupBuf.length >= 10) beginExercise();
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
  let hl = st.highlight;
  if (guide) {
    const p = clock.tick(dt, { visible: !!world, patientResting: !sess.counter.active });
    const gImg = guide.toImage(guide.pose(p), img);
    let faults = [];
    if (img && world) {
      const fo = guide.follow(gImg, img);
      // si segnala un segmento solo se resta lontano dalla sagoma per più di mezzo secondo
      const keys = new Set(fo.faults.map(f => f.join("-")));
      for (const k of Object.keys(faultSince)) if (!keys.has(k)) delete faultSince[k];
      for (const k of keys) faultSince[k] ??= now;
      faults = fo.faults.filter(f => now - faultSince[f.join("-")] > 500);
      if (clock.cycle > 0 || p > 0) { followSum += fo.score; followN++; }
      $("follow").textContent = `Sagoma ${Math.round(100 * followSum / Math.max(1, followN))}%`;
    }
    drawGuide(gImg, faults);
  }
  if (img) drawSkeleton(img, hl);
  $("hint").textContent = !st.person ? "Non ti vedo per intero: controlla di stare nell'inquadratura" : clock?.waiting ? "Torna alla posizione di partenza" : "";
  if (st.person) updateHud(st);
  const target = Math.max(1, +cfg().setReps || 10);
  if (sess.reps.length >= target && !sess.counter.active) finish("Serie completata, bravo!");
}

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
  try {
    await loadModel(c.model);
    facing = c.camera;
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
  paused = false; running = true; gaitFrames = []; sess = null; guide = null; clock = null;
  setupBuf = []; okSince = -1; hintKey = ""; hintSaid = ""; hintSaidAt = -1e9; lastFrameT = 0; followSum = 0; followN = 0; faultSince = {};
  $("follow").style.display = mode === "gait" || !c.ghost ? "none" : ""; $("follow").textContent = "Sagoma -";
  if (mode === "gait") {
    phase = "countdown"; countdownEnd = performance.now() + 5000;
    speak("Mettiti all'inizio del percorso. Al via, cammina normalmente.", "info", true);
  } else {
    phase = "setup";
    const ex = EXERCISES[exName];
    exSide = ex.unilateral ? (c.side === "auto" ? "R" : c.side) : "B";
    const lato = ex.unilateral ? ` Lavoriamo con il lato ${exSide === "R" ? "destro" : "sinistro"}.` : "";
    speak(`${ex.label}.${lato} Appoggia il telefono e mettiti in posizione: ti dico io se spostarti.`, "info", true);
  }
  startCommands({ start: () => { if (phase === "countdown") countdownEnd = performance.now(); else if (phase === "setup" && setupBuf.length >= 5) beginExercise(); },
    pause: togglePause, resume: () => paused && togglePause(),
    stop: finish, count: () => sess && speak(`Hai fatto ${sess.reps.length} ripetizioni`, "info", true),
    number: n => {} });
  cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}

function beginExercise() {
  $("countdown").textContent = ""; $("setupBar").classList.remove("on"); $("hint").textContent = "";
  const fps = Math.max(8, Math.min(30, Math.round(fpsEst) || 30));
  phase = "go";
  if (mode === "gait") { speak("Via, cammina", "info", true); gaitFps = fps; return; }
  const c = cfg(), ref = refs?.[exName] || null, ex = EXERCISES[exName];
  const side = ex.unilateral ? exSide : "auto";
  sess = new Session(exName, { fps, side, target: c.target ? +c.target : null, reference: ref, patient: c.patient || "paziente",
    say: (t, k) => speak(t, k, k === "rep" || k === "fatigue") });
  guide = clock = null;
  if (c.ghost && setupBuf.length) {
    // posa di partenza = media degli ultimi fotogrammi da fermo
    const n = setupBuf.length, avg = key => setupBuf[0][key].map((_, i) => setupBuf[0][key][i].map((_, k) => setupBuf.reduce((s, f) => s + f[key][i][k], 0) / n));
    try { guide = new Guide(exName, avg("world"), avg("img"), ex.unilateral ? exSide : "L", sess.ex.target); clock = new GuideClock(exName); }
    catch (e) { console.warn("sagoma non disponibile", e); }
  }
  speak(guide ? "Perfetto. Via: segui la sagoma bianca." : "Perfetto. Via!", "info", true);
}
let gaitFps = 30;

function togglePause() { paused = !paused; $("pauseBtn").textContent = paused ? "Riprendi" : "Pausa"; speak(paused ? "In pausa" : "Riprendiamo", "info", true); }
$("pauseBtn").addEventListener("click", togglePause);
$("stopBtn").addEventListener("click", finish);
$("flipBtn").addEventListener("click", async () => { facing = facing === "user" ? "environment" : "user"; try { await openCamera(); } catch {} });

let lastSummary = null;
function finish(msg) {
  const wasMode = mode; stopAll();
  if (wasMode === "gait") return finishGait();
  if (!sess || !sess.reps.length) { show("home"); return; }
  lastSummary = sess.summary();
  if (followN) lastSummary.follow_mean = 100 * followSum / followN;
  askPain(msg);
}

// ------------------------------------------------------------------ dolore a fine seduta (come in Fisio: soglia 5, avvisa ma non blocca)
const PAIN_LIMIT = 5;
const painWord = v => (v === 0 ? "Nessun dolore" : v <= 3 ? "Lieve" : v <= 6 ? "Moderato" : v <= 9 ? "Forte" : "Il peggiore immaginabile");
const painColor = v => (v <= 3 ? "#3ddc84" : v <= 6 ? "#ffd06b" : "#ff4d5e");
let pain = null, effort = null;
function setPain(v, fromVoice) {
  pain = Math.max(0, Math.min(10, v)); $("painRange").value = pain;
  $("painNum").textContent = pain; $("painNum").style.color = painColor(pain); $("painWord").textContent = painWord(pain);
  $("painAlert").textContent = pain > PAIN_LIMIT ? "Dolore sopra 5: per oggi fermati qui e avvisa il fisioterapista." : "";
  if (fromVoice) speak(`${pain}, ${painWord(pain).toLowerCase()}.` + (pain > PAIN_LIMIT ? " Per oggi fermati e avvisa il fisioterapista." : ""), "info", true);
}
function askPain(msg) {
  pain = null; effort = null;
  $("painNum").textContent = "-"; $("painNum").style.color = ""; $("painWord").textContent = "Tocca la barra"; $("painAlert").textContent = "";
  document.querySelectorAll("#effort button").forEach(b => b.classList.remove("sel"));
  show("pain");
  speak((msg ? msg + " " : "") + "Quanto dolore hai sentito, da zero a dieci?", "info", true);
  startCommands({ number: n => setPain(n, true), stop: () => closePain(true) });
}
$("painRange").addEventListener("input", e => setPain(+e.target.value));
document.querySelectorAll("#effort button").forEach(b => b.addEventListener("click", () => {
  effort = b.dataset.v; document.querySelectorAll("#effort button").forEach(x => x.classList.toggle("sel", x === b));
}));
$("painOk").addEventListener("click", () => closePain(false));
$("painSkip").addEventListener("click", () => closePain(true));
function closePain(skip) {
  stopCommands();
  const s = lastSummary;
  s.dolore = skip ? null : pain; s.fatica_percepita = skip ? null : effort; s.dolore_oltre_soglia = !skip && pain != null && pain > PAIN_LIMIT;
  const hist = store.get("fisio_sessions", []); hist.push(s); store.set("fisio_sessions", hist.slice(-200));
  renderSummary(s);
  speak(`Fine. ${s.n_reps} ripetizioni, ${s.n_correct} corrette. Qualità media ${Math.round(s.quality_mean)} su cento.`, "info", true);
}

function stat(v, l) { return `<div class="stat"><b>${esc(v)}</b><span>${esc(l)}</span></div>`; }
function renderSummary(s) {
  $("sumTitle").textContent = s.exercise_label;
  $("sumStats").innerHTML = stat(s.n_reps, "ripetizioni") + stat(`${s.n_correct}/${s.n_reps}`, "corrette") +
    stat(Math.round(s.quality_mean), "qualità media su 100") + stat(Math.round(s.peak_mean) + "°", `ampiezza media (obiettivo ${s.target}°)`) +
    (s.dtw_mean != null ? stat(Math.round(s.dtw_mean) + "%", "somiglianza col terapista") : "") +
    (s.symmetry_mean != null ? stat(Math.round(s.symmetry_mean) + "%", "asimmetria destra-sinistra") : "") +
    (s.follow_mean != null ? stat(Math.round(s.follow_mean) + "%", "quanto hai seguito la sagoma") : "") +
    (s.dolore != null ? stat(s.dolore + "/10", "dolore a fine seduta") : "");
  const notes = Object.entries(s.errors_it).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="note">${esc(k)}: ${v} volte</div>`);
  if (s.dolore_oltre_soglia) notes.unshift(`<div class="note">Dolore ${s.dolore} su 10, sopra la soglia di ${PAIN_LIMIT}: avvisa il fisioterapista.</div>`);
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

// finestra di avviso dentro la pagina
function alertBox(text) { $("status").textContent = text; show("home"); $("status").scrollIntoView(); }
