// Riconoscimento del corpo in un processo a parte (Web Worker): così lo schermo continua a disegnare mentre MediaPipe lavora.
// Riceve un'immagine per volta e restituisce i 33 punti (nell'immagine e in 3D) e, se richiesto, il contorno della persona.
let landmarker = null;
self.onmessage = async e => {
  const m = e.data;
  try {
    if (m.model) {
      const { FilesetResolver, PoseLandmarker } = await import(new URL("vendor/vision_bundle.mjs", m.base).href);
      const files = await FilesetResolver.forVisionTasks(new URL("vendor/wasm", m.base).href);
      const make = d => PoseLandmarker.createFromOptions(files, { ...m.options, baseOptions: { modelAssetBuffer: m.model.slice(), delegate: d }, canvas: new OffscreenCanvas(1, 1) });
      let device = "GPU"; try { landmarker = await make(device); } catch { landmarker = await make(device = "CPU"); }
      // la prima immagine è lenta perché prepara la scheda grafica: si fa ora, a vuoto
      const c = new OffscreenCanvas(640, 360); c.getContext("2d").fillRect(0, 0, 640, 360); landmarker.detectForVideo(c, 1);
      self.postMessage({ ready: device }); return;
    }
    const t0 = performance.now(), r = landmarker.detectForVideo(m.image, m.at);
    const p = r.landmarks?.[0], v = r.worldLandmarks?.[0], seg = r.segmentationMasks?.[0], ms = performance.now() - t0; let mask = null;
    if (seg && m.outline) {
      const a = seg.getAsFloat32Array(), sw = seg.width, sh = seg.height, st = Math.max(1, Math.round(Math.max(sw, sh) / 320)), w = Math.floor(sw / st), h = Math.floor(sh / st), d = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = a[y * st * sw + x * st] * 255;
      mask = { d, w, h };
    }
    r.segmentationMasks?.forEach(s => s.close()); m.image.close?.();
    self.postMessage({ points: p ? p.map(q => [q.x, q.y, q.visibility ?? 0.9]) : null, world: v ? v.map(q => [q.x, q.y, q.z]) : null, ms, mask }, mask ? [mask.d.buffer] : []);
  } catch (x) { m.image?.close?.(); self.postMessage({ error: String(x?.message ?? x) }); }
};
