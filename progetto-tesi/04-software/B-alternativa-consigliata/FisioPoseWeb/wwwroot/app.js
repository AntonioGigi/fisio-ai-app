import { PoseLandmarker, FilesetResolver } from "./vendor/vision_bundle.mjs";
import { BONES, computeAngles } from "./angles.js";

const $ = id => document.getElementById(id);
const video = $("video"), canvas = $("canvas"), ctx = canvas.getContext("2d");
const MIN_VIS = 0.5;

let landmarker = null, loadedModel = null, stream = null, running = false, lastTs = -1, fps = 0, lastFrame = performance.now();

async function listCameras() {
  // Serve un permesso iniziale per vedere i nomi delle camere.
  try { (await navigator.mediaDevices.getUserMedia({ video: true })).getTracks().forEach(t => t.stop()); } catch { /* gestito all'avvio */ }
  const cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "videoinput");
  $("camera").innerHTML = cams.map((c, i) => `<option value="${c.deviceId}">${escapeHtml(c.label || "Camera " + (i + 1))}</option>`).join("");
}

function escapeHtml(s) { return s.replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch])); }

async function loadModel(kind) {
  if (landmarker && loadedModel === kind) return;
  $("status").textContent = "Carico il modello...";
  landmarker?.close();
  const vision = await FilesetResolver.forVisionTasks("./vendor/wasm");
  const options = delegate => ({
    baseOptions: { modelAssetPath: `./models/pose_landmarker_${kind}.task`, delegate },
    runningMode: "VIDEO", numPoses: 1,
    minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
  });
  try { landmarker = await PoseLandmarker.createFromOptions(vision, options("GPU")); }
  catch { landmarker = await PoseLandmarker.createFromOptions(vision, options("CPU")); }
  loadedModel = kind;
}

async function start() {
  try {
    await loadModel($("model").value);
    const deviceId = $("camera").value;
    stream = await navigator.mediaDevices.getUserMedia({
      video: { deviceId: deviceId ? { exact: deviceId } : undefined, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false,
    });
    video.srcObject = stream;
    await video.play();
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    running = true; $("start").textContent = "Ferma";
    requestAnimationFrame(loop);
  } catch (e) {
    $("status").textContent = "Errore: " + e.message;
    stop();
  }
}

function stop() {
  running = false;
  stream?.getTracks().forEach(t => t.stop()); stream = null;
  $("start").textContent = "Avvia";
}

function loop() {
  if (!running) return;
  const now = performance.now();
  if (video.readyState >= 2 && now !== lastTs) {
    lastTs = now;
    const res = landmarker.detectForVideo(video, now);
    draw(res);
    const dt = (now - lastFrame) / 1000; lastFrame = now;
    fps = fps ? 0.9 * fps + 0.1 / dt : 1 / dt;
  }
  requestAnimationFrame(loop);
}

function draw(res) {
  const w = canvas.width, h = canvas.height, mirror = $("mirror").checked;
  ctx.save();
  if (mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); }
  ctx.drawImage(video, 0, 0, w, h);
  ctx.restore();

  const image = res.landmarks?.[0], world = res.worldLandmarks?.[0];
  if (!image || !world) { $("status").textContent = `${fps.toFixed(0)} fps - nessuna persona`; renderTable([]); return; }

  const P = i => [mirror ? (1 - image[i].x) * w : image[i].x * w, image[i].y * h];
  const ok = i => (image[i].visibility ?? 1) >= MIN_VIS;
  const s = Math.max(1, w / 640);

  ctx.lineWidth = 4 * s; ctx.lineCap = "round"; ctx.strokeStyle = "rgba(0,200,170,.9)";
  for (const [a, b] of BONES) if (ok(a) && ok(b)) { ctx.beginPath(); ctx.moveTo(...P(a)); ctx.lineTo(...P(b)); ctx.stroke(); }
  ctx.fillStyle = "#ffc800";
  for (let i = 11; i < image.length; i++) if (ok(i)) { const [x, y] = P(i); ctx.beginPath(); ctx.arc(x, y, 5 * s, 0, 2 * Math.PI); ctx.fill(); }

  const angles = computeAngles(world, image, MIN_VIS);
  if ($("showAngles").checked) {
    ctx.font = `bold ${Math.round(14 * s)}px Segoe UI, sans-serif`; ctx.textBaseline = "middle";
    for (const a of angles) {
      const [x, y] = P(a.joint), label = `${a.value.toFixed(0)}°`, tw = ctx.measureText(label).width;
      ctx.fillStyle = "rgba(0,0,0,.65)"; ctx.fillRect(x + 8, y - 10 * s, tw + 6, 20 * s);
      ctx.fillStyle = "#fff"; ctx.fillText(label, x + 11, y);
    }
  }
  renderTable(angles);
  $("status").textContent = `${fps.toFixed(0)} fps - modello ${loadedModel}`;
}

function renderTable(angles) {
  const body = document.querySelector("#angles tbody");
  body.replaceChildren(...angles.map(a => {
    const tr = document.createElement("tr");
    const n = document.createElement("td"); n.textContent = a.name;
    const v = document.createElement("td"); v.textContent = `${a.value.toFixed(0)}°`;
    tr.append(n, v); return tr;
  }));
}

$("start").addEventListener("click", () => (running ? stop() : start()));
$("model").addEventListener("change", () => { if (running) { stop(); start(); } });
listCameras();
