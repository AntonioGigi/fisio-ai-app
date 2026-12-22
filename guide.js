// Sagoma guida (come in "Fisio" di Matteo): una figura con le misure del paziente che fa il movimento giusto,
// al ritmo giusto, sovrapposta al video. Il paziente la segue e l'app misura quanto le sta dietro.
// Preparazione: l'app controlla distanza e posizione e parte da sola quando il paziente resta fermo.
// Nessuna dipendenza dal browser: si puo testare con node.

const D = Math.PI / 180;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]);
const unit = a => { const l = len(a); return l > 1e-9 ? mul(a, 1 / l) : [0, 0, 0]; };
const mid = (a, b) => mul(add(a, b), 0.5);
const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(unit(a), unit(b))))) / D;
// rotazione di v attorno all'asse n (unitario) di th radianti (Rodrigues)
function rotate(v, n, th) {
  const c = Math.cos(th), s = Math.sin(th);
  return add(add(mul(v, c), mul(cross(n, v), s)), mul(n, dot(n, v) * (1 - c)));
}
const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (6 * x - 15) + 10); };

// Ritmo di una ripetizione in secondi: pausa, andata, tenuta, ritorno (valori di Fisio; ginocchio con 1 s di tenuta)
export const TEMPO = {
  squat: [0.9, 2.0, 0.4, 1.8],
  sit_to_stand: [1.2, 2.0, 0.8, 2.4],
  shoulder_abduction: [0.9, 2.0, 0.6, 2.0],
  knee_extension: [0.9, 1.8, 1.0, 1.8],
};
export const cycleS = ex => TEMPO[ex].reduce((a, b) => a + b, 0);
// avanzamento 0-1 a u secondi dall'inizio della ripetizione
export function phaseAt(ex, u) {
  const [r, g, h, b] = TEMPO[ex];
  if (u < r) return 0; u -= r;
  if (u < g) return ease(u / g); u -= g;
  if (u < h) return 1; u -= h;
  return u < b ? ease(1 - u / b) : 0;
}

// Cosa deve vedere la fotocamera. h = quota del corpo sull'altezza dell'immagine (dalla testa ai piedi, o ai fianchi per la spalla).
export const SETUP = {
  squat: { need: [0, 11, 12, 23, 24, 25, 26, 27, 28], hMin: 0.40, hMax: 0.88, start: "stand" },
  sit_to_stand: { need: [0, 11, 12, 23, 24, 25, 26, 27, 28], hMin: 0.32, hMax: 0.80, start: "sit" },
  shoulder_abduction: { need: [0, 11, 12, 13, 14, 23, 24], hMin: 0.22, hMax: 0.75, upper: true, start: "stand" },
  knee_extension: { need: [11, 12, 23, 24, 25, 26, 27, 28], hMin: 0.32, hMax: 0.85, start: "sit" },
};

// Segmenti che contano per dire se il paziente segue la sagoma
const WATCH = {
  squat: () => [[23, 25], [24, 26], [25, 27], [26, 28], ["hip", "sh"]],
  sit_to_stand: () => [[23, 25], [24, 26], [25, 27], [26, 28], ["hip", "sh"]],
  shoulder_abduction: s => (s === "R" ? [[12, 14], [14, 16]] : [[11, 13], [13, 15]]),
  knee_extension: s => (s === "R" ? [[26, 28]] : [[25, 27]]),
};
// Punti che restano fermi: la sagoma si aggancia a questi
const ANCHORS = {
  squat: [27, 28, 29, 30, 31, 32], sit_to_stand: [27, 28, 29, 30, 31, 32],
  shoulder_abduction: [11, 12, 23, 24], knee_extension: [11, 12, 23, 24],
};

/**
 * Controlla l'inquadratura. lm: 33 punti normalizzati {x, y, visibility} (0-1 sull'immagine).
 * Restituisce { ok, key, hint }. Niente controlli sull'orientamento: si chiede solo di farsi vedere bene.
 */
export function checkFraming(exName, lm, features) {
  const req = SETUP[exName];
  if (!lm) return { ok: false, key: "none", hint: "Non ti vedo: mettiti davanti al telefono" };
  const vis = i => (lm[i].visibility ?? 1) >= 0.5;
  const missing = req.need.filter(i => !vis(i));
  const pts = req.need.filter(vis).map(i => lm[i]);
  if (pts.length < 3) return { ok: false, key: "none", hint: "Non ti vedo: mettiti davanti al telefono" };
  const ys = pts.map(p => p.y), xs = pts.map(p => p.x);
  // dalla testa (il naso sta circa al 6% dell'altezza sotto la cima) ai piedi o ai fianchi
  const top = Math.min(...ys) - (vis(0) ? 0.06 : 0.1), bottom = Math.max(...ys) + (req.upper ? 0 : 0.03);
  const h = bottom - top, cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const outside = pts.some(p => p.x < 0.02 || p.x > 0.98 || p.y > 0.99) || top < -0.02;
  const lowMissing = missing.some(i => i >= 25), topMissing = missing.some(i => i <= 12);
  if (h > req.hMax || outside || (topMissing && lowMissing)) return { ok: false, key: "too_close", hint: "Sei troppo vicino: fai un passo indietro" };
  if (lowMissing && !req.upper) return { ok: false, key: "feet", hint: "Non vedo le gambe fino ai piedi: allontanati un po' o inclina il telefono verso il basso" };
  if (topMissing) return { ok: false, key: "head", hint: "Non vedo bene testa e spalle: inclina il telefono un po' verso l'alto" };
  if (missing.length) return { ok: false, key: "hidden", hint: "Non vedo bene tutto il corpo: togli gli oggetti davanti a te" };
  if (h < req.hMin) return { ok: false, key: "too_far", hint: "Sei un po' lontano: fai un passo verso il telefono" };
  // nell'immagine la tua sinistra sta a destra (la fotocamera ti guarda)
  if (cx < 0.28) return { ok: false, key: "left", hint: "Spostati un passo alla tua sinistra" };
  if (cx > 0.72) return { ok: false, key: "right", hint: "Spostati un passo alla tua destra" };
  if (features) {
    const k = (features.knee_flex_L + features.knee_flex_R) / 2;
    if (req.start === "sit" && k < 55) return { ok: false, key: "sit", hint: "Siediti sulla sedia per cominciare" };
    if (req.start === "stand" && k > 30) return { ok: false, key: "stand", hint: "Mettiti in piedi dritto per cominciare" };
  }
  return { ok: true, key: "ok", hint: "Perfetto, resta fermo così" };
}

// trasformazione di similitudine 2D (stesso calcolo di logic.js)
function similarity(src, dst) {
  const n = src.length, ms = [0, 0], md = [0, 0];
  src.forEach(p => { ms[0] += p[0] / n; ms[1] += p[1] / n; }); dst.forEach(p => { md[0] += p[0] / n; md[1] += p[1] / n; });
  let a = 0, b = 0, v = 0;
  for (let i = 0; i < n; i++) {
    const sx = src[i][0] - ms[0], sy = src[i][1] - ms[1], dx = dst[i][0] - md[0], dy = dst[i][1] - md[1];
    a += sx * dx + sy * dy; b += sx * dy - sy * dx; v += sx * sx + sy * sy;
  }
  const th = Math.atan2(b, a), s = Math.hypot(a, b) / Math.max(v, 1e-12), c = Math.cos(th), si = Math.sin(th);
  return p => [s * (c * (p[0] - ms[0]) - si * (p[1] - ms[1])) + md[0], s * (si * (p[0] - ms[0]) + c * (p[1] - ms[1])) + md[1]];
}

/**
 * La sagoma. calibWorld: 33 punti world [x,y,z] della posa di partenza (media di qualche fotogramma),
 * calibImg: gli stessi punti in pixel. side: 'L' o 'R' per gli esercizi con un lato solo; target in gradi.
 */
export class Guide {
  constructor(exName, calibWorld, calibImg, side = "L", target) {
    Object.assign(this, { ex: exName, side: side === "R" ? "R" : "L", target, P: calibWorld.map(p => p.slice()) });
    const P = this.P;
    this.up = [0, -1, 0];
    let lat = add(sub(P[23], P[24]), sub(P[11], P[12])); lat[1] = 0; this.lat = unit(lat);    // verso la sinistra del paziente
    let f = cross(this.lat, this.up);
    const toes = mid(sub(P[31], P[29]), sub(P[32], P[30])); toes[1] = 0;
    if (len(toes) > 0.04 && dot(f, toes) < 0) f = mul(f, -1);
    this.f = unit(f);                                                                           // in avanti
    this.L = { shin: {}, thigh: {}, ua: {}, fa: {} };
    for (const [s, h, k, a, sh, e, w] of [["L", 23, 25, 27, 11, 13, 15], ["R", 24, 26, 28, 12, 14, 16]]) {
      this.L.shin[s] = len(sub(P[k], P[a])); this.L.thigh[s] = len(sub(P[h], P[k]));
      this.L.ua[s] = len(sub(P[e], P[sh])); this.L.fa[s] = len(sub(P[w], P[e]));
    }
    this.L.trunk = len(sub(mid(P[11], P[12]), mid(P[23], P[24])));
    this.L.sw = len(sub(P[11], P[12])) / 2;
    // dal mondo (metri) ai pixel della posa di partenza: poi si segue solo lo spostamento dei punti fermi
    const ids = []; for (let i = 11; i < 33; i++) ids.push(i);
    this.toImg = similarity(ids.map(i => calibWorld[i]), ids.map(i => calibImg[i]));
    const o = this.toImg([0, 0, 0]), x1 = this.toImg([1, 0, 0]); this.scale = Math.hypot(x1[0] - o[0], x1[1] - o[1]);   // pixel per metro
    this.anchors = ANCHORS[exName];
    this.anchor0 = this.anchors.map(i => this.toImg(P[i]));
    this.watch = WATCH[exName](this.side);
  }
  sag(a) { return add(mul(this.up, Math.cos(a)), mul(this.f, Math.sin(a))); }   // direzione nel piano sagittale, a in radianti (avanti +)

  /** Posa della sagoma (33 punti world) all'avanzamento p (0 partenza, 1 punto più lontano). */
  pose(p) {
    const P = this.P, Q = P.map(x => x.slice());
    const legsChain = (knee, shin, trunk, arms) => {
      const hips = {};
      for (const [s, h, k, a] of [["L", 23, 25, 27], ["R", 24, 26, 28]]) {
        Q[k] = add(P[a], mul(this.sag(shin), this.L.shin[s]));
        Q[h] = add(Q[k], mul(this.sag(-(knee - shin)), this.L.thigh[s]));
        hips[s] = Q[h];
      }
      const pel = mid(hips.L, hips.R), shm0 = mid(P[11], P[12]), shm = add(pel, mul(this.sag(trunk), this.L.trunk));
      Q[11] = add(shm, mul(this.lat, this.L.sw)); Q[12] = add(shm, mul(this.lat, -this.L.sw));
      // testa: come nella posa di partenza, inclinata con il busto (il collo compensa un po')
      const n = unit(cross(this.up, this.f)), tilt = trunk - angle(sub(shm0, mid(P[23], P[24])), this.up) * D;
      for (let i = 0; i <= 10; i++) Q[i] = add(shm, rotate(sub(P[i], shm0), n, 0.6 * tilt));
      arms();
    };
    if (this.ex === "squat") {
      const k = (4 + (this.target - 4) * p) * D, shin = 0.3 * k;
      legsChain(k, shin, 0.4 * k, () => {
        const a = 82 * p * D, dir = add(mul(this.up, -Math.cos(a)), mul(this.f, Math.sin(a)));   // braccia avanti per l'equilibrio
        for (const [s, sh, e, w] of [["L", 11, 13, 15], ["R", 12, 14, 16]]) {
          const d = unit(add(dir, mul(this.lat, (s === "L" ? 1 : -1) * 0.12)));
          Q[e] = add(Q[sh], mul(d, this.L.ua[s])); Q[w] = add(Q[e], mul(d, this.L.fa[s]));
        }
      });
    } else if (this.ex === "sit_to_stand") {
      const legs = smooth((p - 0.22) / 0.78), lean = p < 0.35 ? smooth(p / 0.35) : 1 - smooth((p - 0.35) / 0.65);
      const knee = (92 * (1 - legs) + 3 * legs) * D, shin = (6 * (1 - legs) + 14 * Math.sin(Math.PI * legs)) * D;
      legsChain(knee, shin, (2 + 36 * lean) * D, () => {
        // mani incrociate sul petto, come nel test della sedia
        for (const [s, sh, e, w, o] of [["L", 11, 13, 15, 12], ["R", 12, 14, 16, 11]]) {
          const out = (s === "L" ? 1 : -1);
          Q[e] = add(Q[sh], mul(unit(add(add(mul(this.up, -0.55), mul(this.f, 0.75)), mul(this.lat, out * 0.1))), this.L.ua[s]));
          Q[w] = add(add(Q[o], mul(this.up, -0.08)), mul(this.f, 0.1));
        }
      });
    } else if (this.ex === "knee_extension") {
      const [h, k, a, heel, foot] = this.side === "R" ? [24, 26, 28, 30, 32] : [23, 25, 27, 29, 31];
      const td = unit(sub(P[k], P[h])), sd = unit(sub(P[a], P[k]));
      const k0 = angle(td, sd), v0 = 90 - k0, kf = 90 - (v0 + (this.target - v0) * p);
      const n = unit(cross(sd, td)), th = (k0 - Math.max(0, kf)) * D;
      if (len(n) > 0) for (const i of [a, heel, foot]) Q[i] = add(P[k], rotate(sub(P[i], P[k]), n, th));
    } else if (this.ex === "shoulder_abduction") {
      const s = this.side, [sh, e, w, h] = s === "R" ? [12, 14, 16, 24] : [11, 13, 15, 23];
      const dd = unit(sub(P[h], P[sh])), out = mul(this.lat, s === "L" ? 1 : -1);
      const a0 = Math.min(angle(sub(P[e], P[sh]), dd), 25), n = unit(cross(dd, out));
      const dir = rotate(dd, n, (a0 + (this.target - a0) * p) * D);
      Q[e] = add(Q[sh], mul(dir, this.L.ua[s])); Q[w] = add(Q[e], mul(dir, this.L.fa[s]));
    }
    return Q;
  }

  /** La posa in pixel, agganciata a dove sono adesso i punti fermi del paziente (img: 33 punti [x,y] o null). */
  toImage(Q, img) {
    let dx = 0, dy = 0;
    if (img) {
      this.anchors.forEach((i, k) => { dx += img[i][0] - this.anchor0[k][0]; dy += img[i][1] - this.anchor0[k][1]; });
      dx /= this.anchors.length; dy /= this.anchors.length;
      this.drift = [dx, dy];
    } else if (this.drift) [dx, dy] = this.drift;
    return Q.map(q => { const r = this.toImg(q); return [r[0] + dx, r[1] + dy]; });
  }

  /**
   * Quanto il paziente segue la sagoma: punteggio 0-1 e segmenti che si discostano di più.
   * Si confrontano i segmenti come vettori nell'immagine (direzione e lunghezza apparente), divisi per la lunghezza vera del segmento:
   * così funziona anche di fronte, dove piegarsi in avanti accorcia i segmenti invece di ruotarli.
   */
  follow(guideImg, img) {
    const pt = (P, i) => (i === "hip" ? mid2(P[23], P[24]) : i === "sh" ? mid2(P[11], P[12]) : P[i]);
    const segLen = (a, b) => (a === "hip" ? this.L.trunk : len(sub(this.P[b], this.P[a]))) * this.scale;
    let sum = 0; const faults = [];
    for (const [a, b] of this.watch) {
      const g = sub2(pt(guideImg, b), pt(guideImg, a)), u = sub2(pt(img, b), pt(img, a));
      const e = Math.hypot(g[0] - u[0], g[1] - u[1]) / Math.max(segLen(a, b), 1);   // 0,35 circa = 20 gradi di differenza
      sum += Math.max(0, Math.min(1, 1 - (e - 0.15) / 0.55));
      if (e > 0.5) faults.push([a, b]);
    }
    return { score: sum / this.watch.length, faults };
  }
}
const mid2 = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const sub2 = (a, b) => [a[0] - b[0], a[1] - b[1]];

/**
 * Orologio della sagoma: va avanti solo quando il paziente si vede e, a fine ripetizione, aspetta che il paziente
 * sia tornato in posizione di partenza (così non resta indietro di un giro).
 */
export class GuideClock {
  constructor(ex) { this.ex = ex; this.u = 0; this.cycle = 0; this.T = cycleS(ex); this.waiting = false; }
  tick(dt, { visible = true, patientResting = true, paused = false } = {}) {
    if (paused || !visible) return phaseAt(this.ex, this.u);
    if (this.u + dt >= this.T) {
      if (!patientResting) { this.waiting = true; this.u = this.T - 1e-6; return 0; }
      this.waiting = false; this.u = this.u + dt - this.T; this.cycle++;
    } else this.u += dt;
    return phaseAt(this.ex, this.u);
  }
}
