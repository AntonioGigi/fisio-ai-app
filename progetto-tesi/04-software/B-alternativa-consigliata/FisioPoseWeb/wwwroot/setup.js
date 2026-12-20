// Guida al posizionamento: controlla telefono, luce, distanza, inquadratura e orientamento del paziente
// e restituisce il problema più importante con una frase semplice da dire a voce.
// Nessuna dipendenza dal browser: si testa con node (tests/setup.test.mjs).

// Requisiti di inquadratura per esercizio.
//  view: "front" (di fronte) o "side" (di lato); need: punti che devono vedersi;
//  height: frazione ideale dell'altezza dell'immagine occupata dai punti richiesti;
//  landscape: true se il movimento è largo (braccia di lato) e serve il telefono in orizzontale.
const FULL = [0, 11, 12, 23, 24, 25, 26, 27, 28];
export const SETUP = {
  squat: { view: "front", need: FULL, height: [0.55, 0.85], landscape: false },
  // braccia: bastano testa, spalle e gomiti (anche seduti, vicino al telefono o al portatile); altezza dalla testa ai gomiti
  shoulder_abduction: { view: "front", need: [0, 11, 12, 13, 14], height: [0.22, 0.72], landscape: true, upper: true },
  knee_extension: { view: "side", need: [11, 12, 23, 24, 25, 26, 27, 28], height: [0.45, 0.8], landscape: true },
  sit_to_stand: { view: "side", need: [0, 11, 12, 23, 24, 25, 26, 27, 28], height: [0.45, 0.85], landscape: false },
  shoulder_flexion: { view: "side", need: [0, 11, 12, 13, 14], height: [0.22, 0.72], landscape: false, upper: true },
  hip_abduction: { view: "front", need: FULL, height: [0.55, 0.85], landscape: false },
  marching: { view: "side", need: FULL, height: [0.5, 0.85], landscape: false },
  gait: { view: "side", need: FULL, height: [0.35, 0.6], landscape: true },
  default: { view: "front", need: FULL, height: [0.55, 0.85], landscape: false },
};
/** Consigli che non bloccano la partenza. */
export const NON_BLOCKING = new Set(["clothing"]);
const NAMES = { 0: "la testa", 11: "le spalle", 12: "le spalle", 13: "i gomiti", 14: "i gomiti", 15: "le mani", 16: "le mani",
  23: "il bacino", 24: "il bacino", 25: "le ginocchia", 26: "le ginocchia", 27: "i piedi", 28: "i piedi" };

/** Inclinazione del telefono dai sensori (deviceorientation). angle = screen.orientation.angle. */
export function phoneTilt(beta, gamma, angle = 0) {
  if (beta == null || gamma == null) return null;
  const landscape = angle === 90 || angle === 270 || angle === -90;
  if (!landscape) return { pitch: beta - 90, roll: gamma };              // 0, 0 = telefono dritto in verticale
  return { pitch: 90 - Math.abs(gamma), roll: angle === 90 ? -beta : beta };
}

/** Luminosità media e controluce da una piccola immagine in scala di grigi (array di valori 0-255, lato n). */
export function lightStats(gray, n) {
  let all = 0, center = 0, border = 0, nc = 0, nb = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = gray[y * n + x]; all += v;
    const c = x > n / 4 && x < 3 * n / 4 && y > n / 4 && y < 3 * n / 4;
    if (c) { center += v; nc++; } else { border += v; nb++; }
  }
  return { mean: all / (n * n), center: center / nc, border: border / nb };
}

/**
 * @param {object} a
 * @param {Array<{x:number,y:number,visibility?:number}>|null} a.lm  punti normalizzati (0-1) dell'immagine
 * @param {number[][]|null} a.world  punti 3D in metri (MediaPipe worldLandmarks), facoltativi
 * @param {string} a.exercise
 * @param {number} a.aspect  larghezza / altezza dell'immagine
 * @param {{pitch:number, roll:number}|null} [a.tilt]
 * @param {{mean:number, center:number, border:number}|null} [a.light]
 * @returns {{ok:boolean, issues:{key:string,msg:string}[], checks:object, target:{x0:number,x1:number,y0:number,y1:number}}}
 */
export function analyzeSetup({ lm, world = null, exercise, aspect, tilt = null, light = null }) {
  const req = SETUP[exercise] || SETUP.default;
  const issues = [], checks = {};
  const add = (key, msg) => issues.push({ key, msg });
  const [hMin, hMax] = req.height;
  const hIdeal = (hMin + hMax) / 2;
  const target = { x0: 0.5 - 0.5 * hIdeal / aspect * 0.45, x1: 0.5 + 0.5 * hIdeal / aspect * 0.45, y0: 0.5 - hIdeal / 2, y1: 0.5 + hIdeal / 2 };

  // 1. telefono
  if (light && light.mean < 45) add("dark", "C'è poca luce: accendi una luce o mettiti di fronte a una finestra");
  else if (light && light.center < 0.55 * light.border && light.border > 150) add("backlight", "Hai una luce forte alle spalle: mettiti con la finestra davanti, non dietro");
  checks.light = !issues.some(i => i.key === "dark" || i.key === "backlight");
  const portrait = aspect < 1;
  if (req.landscape && portrait) add("landscape", "Gira il telefono in orizzontale: il movimento è largo");
  if (tilt) {
    if (Math.abs(tilt.roll) > 8) add("roll", "Il telefono è storto: raddrizzalo");
    else if (tilt.pitch < -25) add("pitch_back", "Il telefono guarda troppo in alto: mettilo più dritto");
    else if (tilt.pitch > 20) add("pitch_fwd", "Il telefono guarda troppo in basso: mettilo più dritto");
  }
  checks.phone = !issues.some(i => ["landscape", "roll", "pitch_back", "pitch_fwd"].includes(i.key));

  // 2. persona
  if (!lm) { add("nobody", "Non ti vedo: mettiti davanti al telefono"); return finish(); }
  const vis = i => (lm[i]?.visibility ?? 1) >= 0.5;
  const inside = i => lm[i].x > 0.01 && lm[i].x < 0.99 && lm[i].y > 0.01 && lm[i].y < 0.99;
  const missing = req.need.filter(i => !vis(i) || !inside(i));
  const pts = req.need.filter(i => vis(i)).map(i => lm[i]);
  const ys = pts.map(p => p.y), xs = pts.map(p => p.x);
  const headTop = vis(0) ? lm[0].y - 0.12 * (Math.max(...ys) - Math.min(...ys)) : Math.min(...ys);
  const top = Math.min(headTop, ...ys), bottom = Math.max(...ys), h = bottom - top;
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  checks.height = h; checks.center = cx;

  if (missing.length) {
    const cutTop = missing.some(i => i <= 12) || top < 0.01, cutBottom = missing.some(i => i >= 25) || bottom > 0.99;
    const what = [...new Set(missing.map(i => NAMES[i]).filter(Boolean))];
    if (h > hMax * 0.9 || (cutTop && cutBottom)) add("too_close", "Sei troppo vicino: fai un passo indietro");
    else if (cutBottom && !cutTop) add("cut_bottom", `Non vedo ${what.join(" e ")}: allontanati di un passo o abbassa il telefono`);
    else if (cutTop && !cutBottom) add("cut_top", `Non vedo ${what.join(" e ")}: allontanati di un passo o alza il telefono`);
    else add("cut_side", `Non vedo ${what.join(" e ")}: spostati verso il centro`);
  } else if (h > hMax) add("too_close", "Sei un po' troppo vicino: fai un passo indietro");
  else if (h < hMin) add("too_far", "Sei troppo lontano: avvicinati un po'");
  // braccia sopra la testa: deve restare un po' di spazio sopra la testa
  if (req.upper && !missing.length && h <= hMax && top < 0.06)
    add("head_room", "Lascia spazio sopra la testa per le braccia: abbassa un po' il telefono o allontanati appena");
  checks.framing = !issues.some(i => ["too_close", "too_far", "cut_bottom", "cut_top", "cut_side"].includes(i.key));

  // 3. centro (l'immagine non è specchiata: se sei a sinistra nell'immagine, sei spostato alla tua destra)
  if (checks.framing && Math.abs(cx - 0.5) > 0.15) {
    if (req.view === "front") add("off_center", cx < 0.5 ? "Fai un passo alla tua sinistra" : "Fai un passo alla tua destra");
    else add("off_center", "Fai un passo di lato per metterti al centro");
  }
  checks.centered = !issues.some(i => i.key === "off_center");

  // 4. orientamento del corpo (di fronte o di lato)
  const yaw = bodyYaw(lm, world, aspect);
  checks.yaw = yaw;
  if (yaw != null && checks.framing) {
    if (req.view === "front" && yaw > 35) add("turn_front", "Girati verso il telefono");
    if (req.view === "side" && yaw < 50) add("turn_side", "Girati di lato rispetto al telefono");
  }
  checks.orientation = !issues.some(i => i.key === "turn_front" || i.key === "turn_side");

  // 5. vestiti larghi: le articolazioni si vedono ma il modello è incerto (consiglio, non blocca la partenza)
  const joints = req.need.filter(i => [13, 14, 23, 24, 25, 26].includes(i));
  if (checks.framing && joints.length && joints.reduce((s, i) => s + (lm[i]?.visibility ?? 1), 0) / joints.length < 0.72)
    add("clothing", joints.some(i => i >= 23) ? "Vedo male le ginocchia e il bacino: se puoi metti pantaloncini o leggings aderenti"
                                               : "Vedo male le braccia: se puoi metti una maglietta a maniche corte");
  return finish();

  function finish() {
    const order = ["dark", "backlight", "landscape", "roll", "pitch_back", "pitch_fwd", "nobody", "too_close", "cut_bottom", "cut_top",
      "cut_side", "too_far", "head_room", "off_center", "turn_front", "turn_side", "clothing"];
    issues.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
    return { ok: issues.every(i => NON_BLOCKING.has(i.key)), issues, checks, target };
  }
}

/** Rotazione del busto rispetto alla fotocamera, in gradi: 0 = di fronte, 90 = di profilo. */
export function bodyYaw(lm, world, aspect = 1) {
  const hipsSeen = !lm || [23, 24].every(i => (lm[i]?.visibility ?? 1) >= 0.5);
  if (world) {
    const dx = world[12][0] - world[11][0], dz = world[12][2] - world[11][2];
    const a = Math.atan2(Math.abs(dz), Math.abs(dx)) * 180 / Math.PI;
    if (!hipsSeen) return a;            // seduto vicino alla camera: bastano le spalle
    const hx = world[24][0] - world[23][0], hz = world[24][2] - world[23][2];
    const b = Math.atan2(Math.abs(hz), Math.abs(hx)) * 180 / Math.PI;
    return (a + b) / 2;
  }
  if (!lm || !hipsSeen) return null;
  // senza 3D: larghezza delle spalle rispetto all'altezza del busto, in pixel veri (MediaPipe: circa 0,5 di fronte, circa 0 di profilo;
  // misurato sulle registrazioni di riferimento, 0,43-0,45)
  const X = i => lm[i].x * aspect;
  const sw = Math.hypot(X(11) - X(12), lm[11].y - lm[12].y);
  const th = Math.hypot((X(11) + X(12) - X(23) - X(24)) / 2, (lm[11].y + lm[12].y - lm[23].y - lm[24].y) / 2);
  if (th < 1e-3) return null;
  const r = Math.min(1, sw / th / 0.5);
  return Math.acos(r) * 180 / Math.PI;
}
