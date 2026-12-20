// Logica del sistema, portata dal pacchetto Python fisio_ai (stessi angoli, soglie, regole e punteggi).
// Nessuna dipendenza dal browser: si puo testare con node (vedi tests/test_web_logic.mjs).

export const LM = { NOSE: 0, L_EAR: 7, R_EAR: 8, L_SH: 11, R_SH: 12, L_EL: 13, R_EL: 14, L_WR: 15, R_WR: 16,
  L_HIP: 23, R_HIP: 24, L_KNEE: 25, R_KNEE: 26, L_ANK: 27, R_ANK: 28, L_HEEL: 29, R_HEEL: 30, L_FOOT: 31, R_FOOT: 32 };
export const SIDE = {
  L: { shoulder: 11, elbow: 13, wrist: 15, hip: 23, knee: 25, ankle: 27, heel: 29, foot: 31, ear: 7 },
  R: { shoulder: 12, elbow: 14, wrist: 16, hip: 24, knee: 26, ankle: 28, heel: 30, foot: 32, ear: 8 },
};
export const CONNECTIONS = [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[27,29],[29,31],[27,31],[24,26],[26,28],[28,30],[30,32],[28,32]];
export const JOINT_GROUPS = { knees: [25,26], hips: [23,24], trunk: [11,12,23,24], shoulders: [11,12], ankles: [27,28,29,30],
  L_knee: [25], R_knee: [26], L_shoulder: [11], R_shoulder: [12], L_elbow: [13], R_elbow: [14], L_hip: [23], R_hip: [24] };

const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const norm = a => Math.hypot(a[0], a[1], a[2]);
const DEG = 180 / Math.PI;
function angleBetween(u, v) {
  const nu = norm(u), nv = norm(v);
  if (nu < 1e-9 || nv < 1e-9) return NaN;
  return Math.acos(Math.max(-1, Math.min(1, dot(u, v) / (nu * nv)))) * DEG;
}
const jointAngle = (a, b, c) => angleBetween(sub(a, b), sub(c, b));

export const FEATURE_NAMES = ["knee_flex_L","knee_flex_R","hip_flex_L","hip_flex_R","shoulder_abd_L","shoulder_abd_R",
  "elbow_flex_L","elbow_flex_R","trunk_flex","trunk_lateral","knee_valgus","shoulder_hike_L","shoulder_hike_R","heel_lift_L","heel_lift_R"];

// p: array di 33 punti [x, y, z] (coordinate world di MediaPipe, metri, y verso il basso)
export function features(p) {
  const f = {};
  for (const s of ["L", "R"]) {
    const j = SIDE[s];
    const sh = p[j.shoulder], el = p[j.elbow], wr = p[j.wrist], hip = p[j.hip], kn = p[j.knee], an = p[j.ankle];
    f["knee_flex_" + s] = 180 - jointAngle(hip, kn, an);
    f["hip_flex_" + s] = 180 - jointAngle(sh, hip, kn);
    f["shoulder_abd_" + s] = angleBetween(sub(el, sh), sub(hip, sh));
    f["elbow_flex_" + s] = 180 - jointAngle(sh, el, wr);
    f["heel_lift_" + s] = p[j.foot][1] - p[j.heel][1];
  }
  const midHip = [0,1,2].map(k => (p[23][k] + p[24][k]) / 2);
  const midSh = [0,1,2].map(k => (p[11][k] + p[12][k]) / 2);
  const trunk = sub(midSh, midHip);
  f.trunk_flex = angleBetween(trunk, [0, -1, 0]);
  f.trunk_lateral = Math.atan2(trunk[0], -trunk[1]) * DEG;
  const kneeW = Math.abs(p[25][0] - p[26][0]), ankW = Math.abs(p[27][0] - p[28][0]);
  f.knee_valgus = ankW > 0.03 ? kneeW / ankW : 1;
  const shW = Math.max(norm(sub(p[11], p[12])), 1e-3);
  for (const s of ["L", "R"]) f["shoulder_hike_" + s] = norm(sub(p[SIDE[s].ear], p[SIDE[s].shoulder])) / shW;
  return f;
}

export class OneEuro {
  constructor(freq = 30, minCutoff = 1.5, beta = 0.3, dCutoff = 1) { Object.assign(this, { freq, minCutoff, beta, dCutoff }); this.x = null; }
  static alpha(c, f) { const tau = 1 / (2 * Math.PI * c); return 1 / (1 + tau * f); }
  filter(arr) {   // arr: Float64Array
    if (!this.x) { this.x = Float64Array.from(arr); this.dx = new Float64Array(arr.length); return Float64Array.from(arr); }
    const out = new Float64Array(arr.length), ad = OneEuro.alpha(this.dCutoff, this.freq);
    for (let i = 0; i < arr.length; i++) {
      const dx = (arr[i] - this.x[i]) * this.freq, dxh = ad * dx + (1 - ad) * this.dx[i];
      const a = OneEuro.alpha(this.minCutoff + this.beta * Math.abs(dxh), this.freq);
      out[i] = a * arr[i] + (1 - a) * this.x[i]; this.dx[i] = dxh;
    }
    this.x = out; return out;
  }
}

// ------------------------------------------------------------------ esercizi (come fisio_ai/exercises.py)
export const ERROR_IT = { ok: "Corretta", shallow: "Poco profondo", partial: "ROM incompleto", trunk_lean: "Compenso con il tronco",
  valgus: "Ginocchia in valgo", asymmetry: "Asimmetria", shoulder_hike: "Spalla elevata", elbow_flexed: "Gomito flesso",
  trunk_back: "Tronco all'indietro", hip_lift: "Coscia sollevata", too_fast: "Troppo veloce", no_hold: "Senza tenuta",
  heel_lift: "Talloni sollevati", trunk_side: "Busto inclinato di lato", back_arch: "Schiena inarcata", lean_back: "Busto instabile" };

const bget = (b, k, d) => (b && k in b ? b[k] : d);
export const EXERCISES = {
  squat: {
    name: "squat", label: "Squat", view: "Telefono in verticale a 2-3 metri, di fronte o di tre quarti. Devi vederti dalla testa ai piedi.",
    unilateral: false, target: 90, start: 20, end: 12, minDur: 0.5, hold: 0,
    primary: (f) => (f.knee_flex_L + f.knee_flex_R) / 2,
    channels: () => ["knee_flex_L", "knee_flex_R", "hip_flex_L", "hip_flex_R", "trunk_flex"],
    frameRules: [
      { key: "trunk_lean", msg: "Tieni il busto più dritto", check: f => f.trunk_flex > 45, joints: () => "trunk" },
      { key: "valgus", msg: "Spingi le ginocchia verso l'esterno", check: f => f.knee_valgus < 0.75 && (f.knee_flex_L + f.knee_flex_R) / 2 > 35, joints: () => "knees" },
      { key: "asymmetry", msg: "Distribuisci il peso su entrambe le gambe", check: f => Math.abs(f.knee_flex_L - f.knee_flex_R) > 15, joints: () => "knees" },
      { key: "heel_lift", msg: "Tieni i talloni a terra", check: (f, b) => Math.max(f.heel_lift_L - bget(b, "heel_lift_L", 0), f.heel_lift_R - bget(b, "heel_lift_R", 0)) > 0.035, joints: () => "ankles" },
    ],
    repRules: [
      { key: "shallow", msg: "Scendi di più", check: (r, e) => r.peak < 0.85 * e.target },
      { key: "too_fast", msg: "Più lentamente, controlla il movimento", check: r => r.duration_s < 1.4 },
    ],
    intro: "Piedi alla larghezza delle spalle. Scendi lentamente come per sederti, con il busto dritto, e risali.",
  },
  shoulder_abduction: {
    name: "shoulder_abduction", label: "Abduzione di spalla", view: "Telefono di fronte a te, a 2 metri. Devono vedersi busto, testa e braccia.",
    unilateral: true, target: 90, start: 25, end: 18, minDur: 0.5, hold: 0,
    primary: (f, s) => f["shoulder_abd_" + s],
    channels: s => ["shoulder_abd_" + s, "elbow_flex_" + s, "trunk_lateral", "shoulder_hike_" + s],
    frameRules: [
      { key: "trunk_side", msg: "Non inclinare il busto di lato", check: (f, b) => Math.abs(f.trunk_lateral - bget(b, "trunk_lateral", 0)) > 8, joints: () => "trunk" },
      { key: "shoulder_hike", msg: "Abbassa la spalla, non portarla verso l'orecchio", check: (f, b, s) => bget(b, "shoulder_hike_" + s, f["shoulder_hike_" + s]) - f["shoulder_hike_" + s] > 0.08, joints: s => s + "_shoulder" },
      { key: "elbow_flexed", msg: "Tieni il gomito disteso", check: (f, b, s) => f["elbow_flex_" + s] > 30, joints: s => s + "_elbow" },
    ],
    repRules: [
      { key: "partial", msg: "Alza di più il braccio", check: (r, e) => r.peak < 0.85 * e.target },
      { key: "too_fast", msg: "Più lentamente, controlla il movimento", check: r => r.duration_s < 1.4 },
    ],
    intro: "Braccio lungo il fianco, gomito disteso. Alzalo di lato fino all'altezza della spalla e riabbassalo piano.",
  },
  knee_extension: {
    name: "knee_extension", label: "Estensione del ginocchio", view: "Seduto su una sedia, telefono di lato a 2 metri, con la gamba che lavora verso il telefono.",
    unilateral: true, target: 80, start: 18, end: 10, minDur: 0.5, hold: 1.0,
    primary: (f, s) => 90 - f["knee_flex_" + s],
    channels: s => ["knee_flex_" + s, "hip_flex_" + s, "trunk_flex"],
    frameRules: [
      { key: "trunk_back", msg: "Resta seduto con la schiena dritta", check: (f, b) => f.trunk_flex - bget(b, "trunk_flex", 0) > 12, joints: () => "trunk" },
      { key: "hip_lift", msg: "Non sollevare la coscia dalla sedia", check: (f, b, s) => f["hip_flex_" + s] - bget(b, "hip_flex_" + s, f["hip_flex_" + s]) > 12, joints: s => s + "_hip" },
    ],
    repRules: [
      { key: "partial", msg: "Distendi completamente il ginocchio", check: (r, e) => r.peak < 0.85 * e.target },
      { key: "no_hold", msg: "Mantieni la gamba tesa per un secondo", check: (r, e) => r.hold_s < 0.8 * e.hold },
      { key: "too_fast", msg: "Più lentamente, controlla il movimento", check: r => r.duration_s < 1.4 },
    ],
    intro: "Seduto con la schiena appoggiata. Distendi il ginocchio fino a tenere la gamba dritta, tieni un secondo, e torna giù.",
  },
  // ---------------------------------------------------------------- esercizi aggiunti (v0.5)
  // Soglie iniziali dalla letteratura clinica e dai protocolli di esercizio a casa; da validare nello studio pilota.
  sit_to_stand: {
    name: "sit_to_stand", label: "Alzarsi dalla sedia", view: "Sedia senza ruote contro il muro. Telefono di lato a 2-3 metri: devi vederti dalla testa ai piedi anche in piedi.",
    unilateral: false, target: 85, start: 20, end: 12, minDur: 0.8, hold: 0,
    primary: (f) => 90 - (f.knee_flex_L + f.knee_flex_R) / 2,
    channels: () => ["knee_flex_L", "knee_flex_R", "hip_flex_L", "hip_flex_R", "trunk_flex"],
    frameRules: [
      { key: "trunk_lean", msg: "Non piegarti troppo in avanti", check: f => f.trunk_flex > 65, joints: () => "trunk" },
    ],
    repRules: [
      { key: "partial", msg: "Alzati del tutto, con ginocchia e anche distese", check: (r, e) => r.peak < 0.85 * e.target },
      { key: "too_fast", msg: "Siediti piano, non lasciarti cadere", check: r => r.duration_s < 1.8 },
    ],
    intro: "Seduto sul bordo della sedia, piedi appoggiati un po' indietro. Porta il busto in avanti, alzati fino a stare dritto, poi siediti piano.",
  },
  shoulder_flexion: {
    name: "shoulder_flexion", label: "Flessione di spalla", view: "In piedi, telefono di lato a 2 metri, con il braccio che lavora verso il telefono.",
    unilateral: true, target: 150, start: 25, end: 18, minDur: 0.6, hold: 0,
    primary: (f, s) => f["shoulder_abd_" + s],
    channels: s => ["shoulder_abd_" + s, "elbow_flex_" + s, "trunk_flex"],
    frameRules: [
      { key: "back_arch", msg: "Non inarcare la schiena", check: (f, b, s) => Math.abs(f.trunk_flex - bget(b, "trunk_flex", 0)) > 10 && f["shoulder_abd_" + s] > 90, joints: () => "trunk" },
      { key: "elbow_flexed", msg: "Tieni il gomito disteso", check: (f, b, s) => f["elbow_flex_" + s] > 30, joints: s => s + "_elbow" },
    ],
    repRules: [
      { key: "partial", msg: "Alza di più il braccio", check: (r, e) => r.peak < 0.85 * e.target },
      { key: "too_fast", msg: "Più lentamente, controlla il movimento", check: r => r.duration_s < 1.4 },
    ],
    intro: "Braccio lungo il fianco, pollice in alto. Alzalo in avanti e in alto fin dove riesci senza dolore, poi riabbassalo piano.",
  },
  hip_abduction: {
    name: "hip_abduction", label: "Abduzione d'anca in piedi", view: "Di fronte al telefono a 2-3 metri, vicino a una sedia o a un muro per appoggiarti con una mano.",
    unilateral: true, target: 35, start: 12, end: 7, minDur: 0.5, hold: 0,
    primary: (f, s) => f["hip_flex_" + s],
    channels: s => ["hip_flex_" + s, "trunk_lateral"],
    frameRules: [
      { key: "trunk_side", msg: "Non inclinare il busto di lato", check: (f, b) => Math.abs(f.trunk_lateral - bget(b, "trunk_lateral", 0)) > 10, joints: () => "trunk" },
    ],
    repRules: [
      { key: "partial", msg: "Porta la gamba un po' più in fuori", check: (r, e) => r.peak < 0.8 * e.target },
      { key: "too_fast", msg: "Più lentamente, controlla il movimento", check: r => r.duration_s < 1.4 },
    ],
    intro: "In piedi dritto, appoggiato con una mano. Porta la gamba tesa di lato, con la punta in avanti, e riportala giù piano.",
  },
  marching: {
    name: "marching", label: "Marcia sul posto", view: "Telefono di lato a 2-3 metri, vicino a un muro o a una sedia per sicurezza.",
    unilateral: true, target: 70, start: 25, end: 15, minDur: 0.3, hold: 0,
    primary: (f, s) => f["hip_flex_" + s],
    channels: s => ["hip_flex_" + s, "knee_flex_" + s, "trunk_flex"],
    frameRules: [
      { key: "lean_back", msg: "Non andare indietro con il busto", check: (f, b) => bget(b, "trunk_flex", 0) - f.trunk_flex > 12 || f.trunk_flex - bget(b, "trunk_flex", 0) > 20, joints: () => "trunk" },
    ],
    repRules: [
      { key: "partial", msg: "Alza di più il ginocchio", check: (r, e) => r.peak < 0.8 * e.target },
      { key: "too_fast", msg: "Più lentamente, controlla il movimento", check: r => r.duration_s < 0.8 },
    ],
    intro: "In piedi dritto. Alza un ginocchio verso il petto, appoggia il piede e alterna le gambe, con calma.",
  },
};

// ------------------------------------------------------------------ ripetizioni
export class RepCounter {
  constructor(start, end, minPeak, minFrames) { Object.assign(this, { start, end, minPeak, minFrames }); this.reset(); }
  reset() { this.active = false; this.count = 0; this.i = -1; this.s0 = 0; this.lastRest = 0; this.peak = -Infinity; }
  update(v) {
    this.i++;
    if (Number.isNaN(v)) return null;
    if (!this.active) {
      if (v < this.end) this.lastRest = this.i;
      if (v > this.start) { this.active = true; this.s0 = this.lastRest; this.peak = v; }
      return null;
    }
    this.peak = Math.max(this.peak, v);
    if (v < this.end) {
      this.active = false; this.lastRest = this.i;
      const w = { start: this.s0, end: this.i + 1, peak: this.peak };
      if (w.peak >= this.minPeak && w.end - w.start >= this.minFrames) { this.count++; return w; }
    }
    return null;
  }
}

export function repMetrics(prim, fps) {
  let peak = -Infinity, iPeak = 0, min = Infinity;
  prim.forEach((v, i) => { if (v > peak) { peak = v; iPeak = i; } if (v < min) min = v; });
  const tol = Math.max(0.07 * peak, 2);
  const hold = prim.filter(v => v >= peak - tol).length / fps;
  let pv = 0;
  for (let i = 1; i < prim.length; i++) pv = Math.max(pv, Math.abs(prim[i] - prim[i - 1]) * fps);
  return { peak, rom: peak - min, duration_s: prim.length / fps, time_to_peak_s: iPeak / fps, hold_s: hold, peak_velocity: pv };
}
export const symmetryIndex = (l, r) => { const m = (Math.abs(l) + Math.abs(r)) / 2; return m > 1e-6 ? 100 * Math.abs(l - r) / m : 0; };

// ------------------------------------------------------------------ DTW (come fisio_ai/dtw.py)
export function dtw(a, b, band = 0.25) {
  const n = a.length, m = b.length, w = Math.max(Math.floor(band * Math.max(n, m)), Math.abs(n - m) + 1);
  const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(Infinity));
  D[0][0] = 0;
  const cost = (i, j) => Math.sqrt(a[i].reduce((s, x, k) => s + (x - b[j][k]) ** 2, 0));
  for (let i = 1; i <= n; i++)
    for (let j = Math.max(1, i - w); j <= Math.min(m, i + w); j++)
      D[i][j] = cost(i - 1, j - 1) + Math.min(D[i - 1][j], D[i][j - 1], D[i - 1][j - 1]);
  let i = n, j = m; const path = [];
  while (i > 0 && j > 0) {
    path.push([i - 1, j - 1]);
    const c = [D[i - 1][j - 1], D[i - 1][j], D[i][j - 1]], k = c.indexOf(Math.min(...c));
    if (k === 0) { i--; j--; } else if (k === 1) i--; else j--;
  }
  path.reverse();
  return { dist: D[n][m] / path.length, path };
}
export function compareRef(rep, ref, names, scale = 15) {
  const { dist, path } = dtw(rep, ref.template);
  const per = {};
  names.forEach((c, k) => { per[c] = path.reduce((s, [i, j]) => s + Math.abs(rep[i][k] - ref.template[j][k]), 0) / path.length; });
  const worst = Object.keys(per).reduce((a, b) => (per[a] >= per[b] ? a : b));
  return { dtw_score: 100 * Math.exp(-dist / scale), per_channel: per, worst_channel: worst };
}

// ------------------------------------------------------------------ fatica
export function assessFatigue(q, r, d, win = 3) {
  const n = q.length;
  if (n < 2 * win + 1) return { level: 0, index: 0, reason: "", message: "" };
  const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
  const head = Math.max(win * 2, Math.floor(n / 2));
  const bestMean = xs => mean([...xs.slice(0, head)].sort((a, b) => a - b).slice(-win));
  const baseQ = bestMean(q), baseR = bestMean(r);
  const dh = [...d.slice(0, win * 2)].sort((a, b) => a - b), baseD = (dh[(dh.length - 1) >> 1] + dh[dh.length >> 1]) / 2;
  const lq = mean(q.slice(-win)), lr = mean(r.slice(-win)), ld = mean(d.slice(-win));
  const dq = Math.max(0, (baseQ - lq) / Math.max(baseQ, 1e-6)), dr = Math.max(0, (baseR - lr) / Math.max(baseR, 1e-6));
  const slow = Math.max(0, (ld - baseD) / Math.max(baseD, 1e-6));
  const xm = (n - 1) / 2, ym = mean(q);
  const slope = q.reduce((s, y, i) => s + (i - xm) * (y - ym), 0) / q.reduce((s, _, i) => s + (i - xm) ** 2, 0);
  const index = Math.max(dq, dr, 0.5 * slow), reasons = [];
  if (dq > 0.12) reasons.push(`qualità -${Math.round(100 * dq)}%`);
  if (dr > 0.12) reasons.push(`ROM -${Math.round(100 * dr)}%`);
  if (slow > 0.3) reasons.push(`ripetizioni più lente (+${Math.round(100 * slow)}%)`);
  if (index > 0.2 && slope < 0) return { level: 2, index, reason: reasons.join(", "), message: "Sembri stanco: fai una pausa di un minuto" };
  if (index > 0.12 && slope < 0) return { level: 1, index, reason: reasons.join(", "), message: "Attenzione alla qualità: rallenta e concentrati" };
  return { level: 0, index, reason: "", message: "" };
}

const CHANNEL_IT = { knee_flex: "la flessione del ginocchio", hip_flex: "la flessione dell'anca", shoulder_abd: "l'altezza del braccio",
  elbow_flex: "il gomito", trunk_flex: "l'inclinazione del tronco", trunk_lateral: "l'inclinazione laterale del tronco", shoulder_hike: "la spalla" };
export const channelIt = c => CHANNEL_IT[c.replace(/_[LR]$/, "")] || c;
const swapSide = c => c.replace(/_([LR])$/, (_, s) => "_" + (s === "L" ? "R" : "L"));

// ------------------------------------------------------------------ seduta (come fisio_ai/session.py)
export class Session {
  constructor(exName, { fps = 30, side = "auto", target = null, reference = null, patient = "paziente", say = () => {} } = {}) {
    const ex = EXERCISES[exName];
    this.ex = { ...ex, target: target || ex.target };
    this.fps = fps; this.patient = patient; this.say = say;
    this.sideMode = ex.unilateral ? side : "B";
    this.side = ex.unilateral ? (side === "auto" ? "L" : side) : "B";
    this.reference = reference;
    this.counter = new RepCounter(this.ex.start, this.ex.end, 0.35 * this.ex.target, Math.round(this.ex.minDur * fps));
    this.filter = new OneEuro(fps);
    this.calibFrames = Math.round(fps); this.baseline = null; this.restBuf = [];
    this.feats = []; this.prim = []; this.hits = [];
    this.persist = Object.fromEntries(this.ex.frameRules.map(r => [r.key, 0]));
    this.reps = []; this.fatigue = { level: 0, index: 0, reason: "", message: "" };
    this.started = new Date();
  }
  get s() { return this.side === "B" ? "L" : this.side; }
  process(world) {
    if (!world) { this.feats.push(null); this.prim.push(NaN); this.hits.push([]); this.counter.update(NaN); return { person: false }; }
    const flat = this.filter.filter(Float64Array.from(world.flat()));
    const p = Array.from({ length: 33 }, (_, i) => [flat[3 * i], flat[3 * i + 1], flat[3 * i + 2]]);
    const f = features(p), ex = this.ex;
    if (ex.unilateral && this.sideMode === "auto" && !this.counter.active) {
      const vL = ex.primary(f, "L"), vR = ex.primary(f, "R"), best = vL >= vR ? "L" : "R";
      const vb = Math.max(vL, vR), vc = ex.primary(f, this.side);
      if (vb > ex.end && vb - vc > 5) this.side = best;
    }
    const prim = ex.primary(f, this.s);
    if (!this.baseline && prim < ex.end) {
      this.restBuf.push(f);
      if (this.restBuf.length >= this.calibFrames) {
        this.baseline = {};
        for (const k of FEATURE_NAMES) { const v = this.restBuf.map(r => r[k]).sort((a, b) => a - b); this.baseline[k] = v[v.length >> 1]; }
      }
    }
    this.feats.push(f); this.prim.push(prim);
    const hits = [], highlight = new Set();
    if ((this.counter.active || prim > ex.start) && this.baseline) {
      for (const r of ex.frameRules) {
        if (r.check(f, this.baseline, this.s)) {
          if (++this.persist[r.key] >= Math.round(0.25 * this.fps)) {
            hits.push(r.key); (JOINT_GROUPS[r.joints(this.s)] || []).forEach(j => highlight.add(j));
            this.say(r.msg, "error");
          }
        } else this.persist[r.key] = 0;
      }
    }
    this.hits.push(hits);
    const win = this.counter.update(prim);
    const newRep = win ? this.finishRep(win) : null;
    return { person: true, primary: prim, side: this.side, reps: this.counter.count, active: this.counter.active,
      calibrated: !!this.baseline, highlight, errors: hits, newRep, lastRep: this.reps.at(-1), fatigue: this.fatigue, features: f };
  }
  channels(a, b, names) { return this.feats.slice(a, b).filter(Boolean).map(f => names.map(c => f[c])); }
  finishRep(w) {
    const ex = this.ex, m = repMetrics(this.prim.slice(w.start, w.end), this.fps);
    const frameErr = new Set(this.hits.slice(w.start, w.end).flat());
    const repErr = ex.repRules.filter(r => r.check(m, ex)).map(r => r.key);
    const errors = [...new Set([...frameErr, ...repErr])].sort();
    let symmetry = null;
    if (!ex.unilateral) {
      const k = this.channels(w.start, w.end, ["knee_flex_L", "knee_flex_R"]);
      const ptp = i => Math.max(...k.map(r => r[i])) - Math.min(...k.map(r => r[i]));
      symmetry = symmetryIndex(ptp(0), ptp(1));
    }
    let d = null;
    if (this.reference) {
      let names = this.reference.channels;
      if (ex.unilateral && this.reference.side !== this.s) names = names.map(swapSide);
      d = compareRef(this.channels(w.start, w.end, names), this.reference, names);
    }
    const romS = Math.min(1, m.peak / ex.target);
    const formS = Math.max(0, 1 - 0.3 * errors.filter(e => e !== "shallow" && e !== "partial").length);
    let tempoS = Math.min(1, m.duration_s / 1.4);
    if (ex.hold) tempoS *= Math.min(1, 0.5 + 0.5 * m.hold_s / ex.hold);
    const symS = 1 - Math.min(1, (symmetry || 0) / 30);
    let quality = 100 * (0.4 * romS + 0.35 * formS + 0.15 * tempoS + 0.1 * symS);
    if (d) quality = 0.7 * quality + 0.3 * d.dtw_score;
    const rep = { index: this.reps.length + 1, start: w.start, end: w.end, side: this.s, ...m, jerk_changes: 0, symmetry, errors, quality,
      dtw_score: d ? d.dtw_score : null, dtw_worst: d ? d.worst_channel : null, dtw_per_channel: d ? d.per_channel : null,
      predicted: null, predicted_conf: null };
    this.reps.push(rep);
    // voce: prima il numero, poi l'errore o il confronto o i complimenti
    const msgs = Object.fromEntries([...ex.frameRules, ...ex.repRules].map(r => [r.key, r.msg]));
    let tail = "";
    if (repErr.length) tail = msgs[repErr.sort()[0]];
    else if (d && d.dtw_score < 55) tail = "Rispetto al terapista, controlla " + channelIt(d.worst_channel);
    else if (quality >= 85 && !frameErr.size) tail = "Ottimo!";
    this.say(`${rep.index}. ${tail}`, "rep");
    const prev = this.fatigue.level;
    this.fatigue = assessFatigue(this.reps.map(r => r.quality), this.reps.map(r => r.rom), this.reps.map(r => r.duration_s));
    if (this.fatigue.level > prev) this.say(this.fatigue.message, "fatigue");
    return rep;
  }
  summary() {
    const r = this.reps, mean = xs => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
    const errors = {};
    r.forEach(x => x.errors.forEach(e => (errors[e] = (errors[e] || 0) + 1)));
    const pad = n => String(n).padStart(2, "0"), d = this.started;
    const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    return { patient: this.patient, exercise: this.ex.name, exercise_label: this.ex.label, side: this.side, date,
      target: this.ex.target, fps: this.fps, n_reps: r.length, n_correct: r.filter(x => !x.errors.length).length,
      peak_mean: mean(r.map(x => x.peak)), peak_max: r.length ? Math.max(...r.map(x => x.peak)) : null,
      rom_mean: mean(r.map(x => x.rom)), duration_mean: mean(r.map(x => x.duration_s)), quality_mean: mean(r.map(x => x.quality)),
      dtw_mean: mean(r.filter(x => x.dtw_score != null).map(x => x.dtw_score)),
      symmetry_mean: mean(r.filter(x => x.symmetry != null).map(x => x.symmetry)),
      errors, errors_it: Object.fromEntries(Object.entries(errors).map(([k, v]) => [ERROR_IT[k] || k, v])),
      fatigue_index: this.fatigue.index, fatigue_level: this.fatigue.level, fatigue_reason: this.fatigue.reason,
      source: "app telefono", reps: r };
  }
}

// ------------------------------------------------------------------ sagoma fantasma (come fisio_ai/ghost.py)
export class Ghost {
  constructor(ref, exName, lead = 12) {
    this.ref = ref; this.ex = EXERCISES[exName]; this.lead = lead;
    const side = this.ex.unilateral ? ref.side : "L";
    this.prim = ref.poses.map(p => this.ex.primary(features(p), side));
    this.iPeak = this.prim.indexOf(Math.max(...this.prim)); this.phase = "riposo"; this.max = 0;
  }
  poseFor(v) {
    if (Number.isNaN(v)) return this.ref.poses[0];
    if (this.phase === "riposo" && v > this.ex.start) { this.phase = "su"; this.max = v; }
    else if (this.phase === "su") { this.max = Math.max(this.max, v); if (v < this.max - 6) this.phase = "giu"; }
    else if (this.phase === "giu" && v < this.ex.end) this.phase = "riposo";
    if (this.phase === "giu") {
      for (let k = this.iPeak; k < this.prim.length; k++) if (this.prim[k] <= v - this.lead) return this.ref.poses[k];
      return this.ref.poses.at(-1);
    }
    for (let k = 0; k <= this.iPeak; k++) if (this.prim[k] >= v + this.lead) return this.ref.poses[k];
    return this.ref.poses[this.iPeak];
  }
}
// trasformazione di similitudine 2D (Umeyama) da src a dst, punti [x, y]
export function fitSimilarity(src, dst) {
  const n = src.length, ms = [0, 0], md = [0, 0];
  src.forEach(p => { ms[0] += p[0] / n; ms[1] += p[1] / n; }); dst.forEach(p => { md[0] += p[0] / n; md[1] += p[1] / n; });
  let a = 0, b = 0, varS = 0;
  for (let i = 0; i < n; i++) {
    const sx = src[i][0] - ms[0], sy = src[i][1] - ms[1], dx = dst[i][0] - md[0], dy = dst[i][1] - md[1];
    a += sx * dx + sy * dy; b += sx * dy - sy * dx; varS += sx * sx + sy * sy;
  }
  const th = Math.atan2(b, a), s = Math.hypot(a, b) / Math.max(varS, 1e-12), c = Math.cos(th), si = Math.sin(th);
  return p => [s * (c * (p[0] - ms[0]) - si * (p[1] - ms[1])) + md[0], s * (si * (p[0] - ms[0]) + c * (p[1] - ms[1])) + md[1]];
}
export const GHOST_ANCHORS = [11, 12, 23, 24, 25, 26];

// ------------------------------------------------------------------ cammino (come fisio_ai/gait.py, versione semplificata)
function smooth(x, w) {
  const h = w >> 1;
  return x.map((_, i) => { let s = 0, c = 0; for (let k = Math.max(0, i - h); k <= Math.min(x.length - 1, i + h); k++) { s += x[k]; c++; } return s / c; });
}
function peaks(x, dist, prom) {
  const out = [];
  for (let i = 1; i < x.length - 1; i++) {
    if (x[i] < prom) continue;
    let ok = true;
    for (let k = Math.max(0, i - dist); k <= Math.min(x.length - 1, i + dist); k++) if (x[k] > x[i] || (x[k] === x[i] && k < i)) { ok = false; break; }
    if (ok) out.push(i);
  }
  return out;
}
export function analyzeGait(seq, fps) {
  const frames = seq.filter(Boolean);
  if (frames.length < fps * 3) throw new Error("Registrazione troppo corta: cammina almeno 5 secondi");
  const d = frames.map(p => [p[29][0] - p[30][0], p[29][2] - p[30][2]]);
  const mx = d.reduce((s, v) => s + v[0], 0) / d.length, mz = d.reduce((s, v) => s + v[1], 0) / d.length;
  let sxx = 0, sxz = 0, szz = 0;
  d.forEach(([x, z]) => { sxx += (x - mx) ** 2; sxz += (x - mx) * (z - mz); szz += (z - mz) ** 2; });
  const th = 0.5 * Math.atan2(2 * sxz, sxx - szz);
  let u = [Math.cos(th), Math.sin(th)];
  const fwd = frames.reduce((s, p) => [s[0] + p[31][0] - p[29][0] + p[32][0] - p[30][0], s[1] + p[31][2] - p[29][2] + p[32][2] - p[30][2]], [0, 0]);
  if (u[0] * fwd[0] + u[1] * fwd[1] < 0) u = [-u[0], -u[1]];
  const s = smooth(d.map(([x, z]) => x * u[0] + z * u[1]), Math.max(5, Math.round(fps * 0.17) | 1));
  const sd = Math.sqrt(s.reduce((a, v) => a + v * v, 0) / s.length);
  const dist = Math.round(0.25 * fps);
  const ev = [...peaks(s, dist, 0.35 * sd).map(i => [i, "L"]), ...peaks(s.map(v => -v), dist, 0.35 * sd).map(i => [i, "R"])].sort((a, b) => a[0] - b[0]);
  const alt = [];
  for (const e of ev) {
    if (alt.length && alt.at(-1)[1] === e[1]) { if (Math.abs(s[e[0]]) > Math.abs(s[alt.at(-1)[0]])) alt[alt.length - 1] = e; continue; }
    alt.push(e);
  }
  if (alt.length < 4) throw new Error(`Trovati solo ${alt.length} appoggi: servono almeno 4 passi nell'inquadratura`);
  const steps = alt.slice(1).map((e, k) => ({ side: e[1], time_s: (e[0] - alt[k][0]) / fps, length_m: Math.abs(s[e[0]]) }));
  const mean = xs => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
  const by = sd2 => steps.filter(x => x.side === sd2);
  const stride = [];
  for (const sd2 of ["L", "R"]) { const idx = alt.filter(e => e[1] === sd2).map(e => e[0]); for (let k = 1; k < idx.length; k++) stride.push((idx[k] - idx[k - 1]) / fps); }
  const stepTime = mean(steps.map(x => x.time_s)), stepLen = mean(steps.map(x => x.length_m)), cad = 60 / stepTime;
  const sm = mean(stride), cv = stride.length > 1 ? 100 * Math.sqrt(mean(stride.map(x => (x - sm) ** 2))) / sm : NaN;
  const knee = {};
  for (const sd2 of ["L", "R"]) {
    const idx = alt.filter(e => e[1] === sd2).map(e => e[0]), pk = [];
    for (let k = 1; k < idx.length; k++) pk.push(Math.max(...frames.slice(idx[k - 1], idx[k]).map(p => features(p)["knee_flex_" + sd2])));
    knee[sd2] = mean(pk);
  }
  const r = { n_steps: steps.length, cadence_steps_min: cad, step_time_s: stepTime, step_length_m: stepLen, speed_m_s: stepLen * cad / 60,
    step_length_L: mean(by("L").map(x => x.length_m)), step_length_R: mean(by("R").map(x => x.length_m)),
    step_time_L: mean(by("L").map(x => x.time_s)), step_time_R: mean(by("R").map(x => x.time_s)),
    stride_time_s: sm, stride_cv_pct: cv, knee_swing_peak_L: knee.L, knee_swing_peak_R: knee.R };
  r.asym_step_length_pct = symmetryIndex(r.step_length_L, r.step_length_R);
  r.asym_step_time_pct = symmetryIndex(r.step_time_L, r.step_time_R);
  const notes = [];
  if (r.asym_step_length_pct > 10) notes.push(`Passo ${r.step_length_R < r.step_length_L ? "destro" : "sinistro"} più corto (${r.asym_step_length_pct.toFixed(0)}% di asimmetria)`);
  if (r.asym_step_time_pct > 10) notes.push(`Tempi del passo asimmetrici (${r.asym_step_time_pct.toFixed(0)}%)`);
  if (r.cadence_steps_min < 90) notes.push(`Cadenza bassa (${r.cadence_steps_min.toFixed(0)} passi al minuto)`);
  if (r.stride_cv_pct > 5) notes.push(`Ritmo irregolare (variabilità ${r.stride_cv_pct.toFixed(1)}%)`);
  for (const [k, nome] of [["L", "sinistro"], ["R", "destro"]]) if (r["knee_swing_peak_" + k] < 45) notes.push(`Poca flessione del ginocchio ${nome} (${r["knee_swing_peak_" + k].toFixed(0)} gradi)`);
  r.notes = notes.length ? notes : ["Nessuna anomalia evidente con le soglie attuali"];
  return r;
}
