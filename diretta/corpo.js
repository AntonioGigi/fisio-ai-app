// Il corpo visto dalla diretta: 17 punti (gli stessi di Fisio), parti toccabili, misure e disegno.
export const PUNTI = 17;
// da MediaPipe (33 punti) ai 17 punti COCO usati da Fisio
export const DA_MEDIAPIPE = [0, 2, 5, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
const SPALLA_S = 5, SPALLA_D = 6, GOMITO_S = 7, GOMITO_D = 8, POLSO_S = 9, POLSO_D = 10, ANCA_S = 11, ANCA_D = 12, GIN_S = 13, GIN_D = 14, CAV_S = 15, CAV_D = 16;

/** Parti che il fisioterapista può toccare. segmento = numero del Segment di Fisio (GuidedSet) che si accende nell'app. */
export const PARTI = {
  busto: { nome: "Busto", punti: [SPALLA_S, SPALLA_D, ANCA_D, ANCA_S], segmento: 0 },
  braccio_s: { nome: "Braccio sinistro", punti: [SPALLA_S, GOMITO_S], segmento: 1 }, braccio_d: { nome: "Braccio destro", punti: [SPALLA_D, GOMITO_D], segmento: 2 },
  avambraccio_s: { nome: "Avambraccio sinistro", punti: [GOMITO_S, POLSO_S], segmento: 3 }, avambraccio_d: { nome: "Avambraccio destro", punti: [GOMITO_D, POLSO_D], segmento: 4 },
  coscia_s: { nome: "Coscia sinistra", punti: [ANCA_S, GIN_S], segmento: 5 }, coscia_d: { nome: "Coscia destra", punti: [ANCA_D, GIN_D], segmento: 6 },
  gamba_s: { nome: "Gamba sinistra", punti: [GIN_S, CAV_S], segmento: 7 }, gamba_d: { nome: "Gamba destra", punti: [GIN_D, CAV_D], segmento: 8 },
  testa: { nome: "Testa", punti: [0], segmento: 0 },
  spalla_s: { nome: "Spalla sinistra", punti: [SPALLA_S], segmento: 1 }, spalla_d: { nome: "Spalla destra", punti: [SPALLA_D], segmento: 2 },
  gomito_s: { nome: "Gomito sinistro", punti: [GOMITO_S], segmento: 3 }, gomito_d: { nome: "Gomito destro", punti: [GOMITO_D], segmento: 4 },
  anca_s: { nome: "Anca sinistra", punti: [ANCA_S], segmento: 5 }, anca_d: { nome: "Anca destra", punti: [ANCA_D], segmento: 6 },
  ginocchio_s: { nome: "Ginocchio sinistro", punti: [GIN_S], segmento: 7 }, ginocchio_d: { nome: "Ginocchio destro", punti: [GIN_D], segmento: 8 },
  piede_s: { nome: "Piede sinistro", punti: [CAV_S], segmento: 7 }, piede_d: { nome: "Piede destro", punti: [CAV_D], segmento: 8 },
};

/**
 * Frasi pronte per ogni zona: il paziente le legge in grande, oltre a sentire la voce.
 * Con i punti e la freccia restano solo quelle che non contraddicono la direzione indicata.
 */
export function frasi(parte, punti, freccia) {
  const z = parte.replace(/_[sd]$/, ""), tutte = FRASI[z] || []; if (!punti || !freccia) return tutte;
  const su = /^Alza|^Stendi|più dritto|un po' meno/, giu = /^Abbassa|Scendi di più|^Piega|a terra/, lato = /in fuori|in dentro/, dietro = /indietro/, avanti = /in avanti/;
  const senza = (...no) => tutte.filter(t => ![/ferm|rilassat/, ...no].some(r => r.test(t)));   // con una freccia si chiede un movimento
  if (Math.abs(freccia[0]) < Math.abs(freccia[1])) return senza(lato, dietro, avanti, freccia[1] < 0 ? giu : su);
  const larghe = [SPALLA_S, SPALLA_D].every(i => vis(punti[i])) ? Math.abs(punti[SPALLA_S][0] - punti[SPALLA_D][0]) : 0;
  if (larghe < statura(punti) * 0.12) {   // paziente di profilo: destra e sinistra sono avanti e indietro, e il naso dice dov'è avanti
    const o = [3, 4].map(i => punti[i]).filter(vis), davanti = o.length && Math.sign(freccia[0]) === Math.sign(punti[0][0] - o.reduce((s, p) => s + p[0], 0) / o.length);
    return senza(lato, su, giu, davanti ? dietro : avanti);
  }
  if (!/_[sd]$/.test(parte)) return senza(su, giu, dietro, avanti);
  const fuori = Math.sign(punti[PARTI[parte].punti[0]][0] - (punti[ANCA_S][0] + punti[ANCA_D][0]) / 2) === Math.sign(freccia[0]);
  return senza(su, giu, dietro, avanti, fuori ? /in dentro/ : /in fuori/);
}
const FRASI = {
    busto: ["Busto più dritto", "Piegati un po' in avanti", "Non girarti di lato"], testa: ["Guarda avanti", "Mento in dentro"],
    spalla: ["Abbassa la spalla", "Spalla rilassata"], braccio: ["Alza di più il braccio", "Abbassa un po' il braccio"], gomito: ["Gomito più dritto", "Gomito vicino al corpo"],
    avambraccio: ["Gomito più dritto"], anca: ["Bacino indietro", "Bacino fermo"], coscia: ["Scendi di più", "Scendi un po' meno"],
    ginocchio: ["Ginocchio più in fuori", "Ginocchio più in dentro", "Ginocchio più indietro", "Piega di più", "Stendi bene"], gamba: ["Ginocchio più in fuori", "Ginocchio più in dentro", "Ginocchio più indietro"], piede: ["Tallone a terra", "Piede più in fuori", "Piede più in dentro"],
};

export const ESERCIZI = {
  squat: { nome: "Squat", misura: "Ginocchio", valore: m => m.ginocchio, alto: 55, basso: 25 },
  sit_to_stand: { nome: "Alzarsi dalla sedia", misura: "Ginocchio", valore: m => m.ginocchio, alto: 65, basso: 25 },
  shoulder_abduction: { nome: "Alzare il braccio di lato", misura: "Spalla", valore: m => m.spalla, alto: 60, basso: 30 },
  // questi si fanno solo dentro Fisio, che manda già la sua misura
  shoulder_flexion: { nome: "Alzare il braccio davanti", misura: "Spalla", valore: m => m.principale, alto: 60, basso: 30, soloFisio: true },
  knee_extension: { nome: "Stendere il ginocchio", misura: "Ginocchio", valore: m => m.principale, alto: 45, basso: 24, soloFisio: true },
  hip_abduction: { nome: "Gamba di lato", misura: "Anca", valore: m => m.principale, alto: 18, basso: 10, soloFisio: true },
  lunge: { nome: "Affondo", misura: "Ginocchia", valore: m => m.principale, alto: 60, basso: 50, soloFisio: true },
  marching: { nome: "Marcia sul posto", misura: "Anca", valore: m => m.principale, alto: 35, basso: 15, soloFisio: true },
};

// ------------------------------------------------------------------ misure
const vis = p => (p && p[2] >= 0.5);
const sub = (a, b) => a.map((v, i) => v - b[i]);
function angolo(a, b) {
  const d = a.reduce((s, v, i) => s + v * b[i], 0), n = Math.hypot(...a) * Math.hypot(...b);
  return n ? Math.acos(Math.max(-1, Math.min(1, d / n))) * 180 / Math.PI : NaN;
}
/**
 * Angoli in gradi dai punti. spazio = gli stessi 17 punti in tre dimensioni, in metri (y verso il basso); punti = quelli sull'immagine, per sapere se si vedono.
 * Dentro Fisio non si usa: lì arrivano già le misure dell'app, più precise.
 */
export function misure(punti, spazio) {
  const m = {}; if (!punti || !spazio) return m;
  const piega = (a, b, c) => [a, b, c].every(i => vis(punti[i])) ? 180 - angolo(sub(spazio[a], spazio[b]), sub(spazio[c], spazio[b])) : NaN;
  const spalla = (s, g, a) => [s, g, a].every(i => vis(punti[i])) ? angolo(sub(spazio[g], spazio[s]), sub(spazio[a], spazio[s])) : NaN;
  m.ginocchio_s = piega(ANCA_S, GIN_S, CAV_S); m.ginocchio_d = piega(ANCA_D, GIN_D, CAV_D);
  m.anca_s = piega(SPALLA_S, ANCA_S, GIN_S); m.anca_d = piega(SPALLA_D, ANCA_D, GIN_D);
  m.spalla_s = spalla(SPALLA_S, GOMITO_S, ANCA_S); m.spalla_d = spalla(SPALLA_D, GOMITO_D, ANCA_D);
  if ([SPALLA_S, SPALLA_D, ANCA_S, ANCA_D].every(i => vis(punti[i]))) {
    const medio = (a, b) => spazio[a].map((v, i) => (v + spazio[b][i]) / 2);
    m.busto = angolo(sub(medio(SPALLA_S, SPALLA_D), medio(ANCA_S, ANCA_D)), [0, -1, 0]);
  }
  for (const k of Object.keys(m)) if (Number.isNaN(m[k])) delete m[k];
  return completa(m);
}
/** Valore unico dell'esercizio: per il ginocchio la media dei due lati visibili, per la spalla il braccio più alto. */
export function completa(m) {
  const lati = (k, f) => { const v = [m[k + "_s"], m[k + "_d"]].filter(x => x !== undefined); return v.length ? f(v) : undefined; };
  const media = v => v.reduce((a, b) => a + b, 0) / v.length;
  m.ginocchio ??= lati("ginocchio", media); m.anca ??= lati("anca", media); m.spalla ??= lati("spalla", v => Math.max(...v));
  return m;
}

/** Conta le ripetizioni: una va da sotto "basso" a sopra "alto" e ritorno. Nella sedia si parte seduti, quindi vale l'alzata completa. */
export class Conteggio {
  constructor(esercizio) { this.cambia(esercizio); }
  cambia(e) { this.e = ESERCIZI[e] || { nome: e, misura: "Angolo", valore: m => m.principale, alto: 45, basso: 20 }; this.fatte = 0; this.su = false; this.picco = 0; this.ultima = undefined; }
  aggiungi(v) {
    if (v === undefined) return false;
    if (v > this.e.alto) { this.su = true; this.picco = Math.max(this.picco, v); }
    else if (v < this.e.basso && this.su) { this.su = false; this.fatte++; this.ultima = this.picco; this.picco = 0; return true; }
    return false;
  }
}

// ------------------------------------------------------------------ tocco
const dist = (p, a, b) => {
  const vx = b[0] - a[0], vy = b[1] - a[1], l = vx * vx + vy * vy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / l)) : 0;
  return Math.hypot(p[0] - a[0] - t * vx, p[1] - a[1] - t * vy);
};
function dentro(p, poli) {
  let c = false;
  for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) if ((poli[i][1] > p[1]) !== (poli[j][1] > p[1]) && p[0] < (poli[j][0] - poli[i][0]) * (p[1] - poli[i][1]) / (poli[j][1] - poli[i][1]) + poli[i][0]) c = !c;
  return c;
}
/** Altezza del corpo inquadrato, nelle stesse unità dei punti: serve per dare misure proporzionate alla persona. */
export function statura(punti) {
  const y = punti.filter(vis).map(p => p[1]); return y.length < 4 ? 0 : Math.max(...y) - Math.min(...y);
}
/** Parte del corpo più vicina al punto toccato, o null se si è toccato lontano. x, y e punti in pixel dell'immagine. */
export function parteToccata(punti, x, y) {
  if (!punti) return null;
  const h = statura(punti); if (!h) return null;
  const p = [x, y]; let meglio = null, d0 = h * 0.12;
  // le articolazioni vincono da vicino, altrimenti conta il segmento
  for (const [k, q] of Object.entries(PARTI)) {
    if (!q.punti.every(i => vis(punti[i]))) continue;
    const a = q.punti.map(i => punti[i]); let d;
    if (a.length === 1) { d = Math.hypot(x - a[0][0], y - a[0][1]); if (d > h * (k === "testa" ? 0.09 : 0.055)) continue; d *= 0.5; }
    else if (a.length === 2) d = dist(p, a[0], a[1]);
    else d = dentro(p, a) ? h * 0.05 : Math.min(...a.map((v, i) => dist(p, v, a[(i + 1) % 4])));
    if (d < d0) { d0 = d; meglio = k; }
  }
  return meglio;
}

// ------------------------------------------------------------------ disegno
const OSSA = [[SPALLA_S, SPALLA_D], [ANCA_S, ANCA_D], [SPALLA_S, ANCA_S], [SPALLA_D, ANCA_D], [SPALLA_S, GOMITO_S], [GOMITO_S, POLSO_S], [SPALLA_D, GOMITO_D], [GOMITO_D, POLSO_D],
  [ANCA_S, GIN_S], [GIN_S, CAV_S], [ANCA_D, GIN_D], [GIN_D, CAV_D]];
export const COLORI = { fondo: "#030d0b", corpo: "#f4fbf8", menta: "#9bf3d6", errore: "#ff4a45" };

/** Figura piena: si usa quando il video è spento, al posto della persona. */
export function disegnaFigura(g, punti) {
  const h = statura(punti || []); if (!h) return;
  g.save(); g.lineCap = g.lineJoin = "round"; g.strokeStyle = g.fillStyle = "#5f7f76";
  const linea = (a, b, w) => { if (!vis(punti[a]) || !vis(punti[b])) return; g.lineWidth = h * w; g.beginPath(); g.moveTo(...punti[a].slice(0, 2)); g.lineTo(...punti[b].slice(0, 2)); g.stroke(); };
  const tronco = PARTI.busto.punti.map(i => punti[i]);
  if (tronco.every(vis)) { g.lineWidth = h * 0.09; g.beginPath(); tronco.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke(); g.fill(); }
  linea(ANCA_S, GIN_S, 0.09); linea(ANCA_D, GIN_D, 0.09); linea(GIN_S, CAV_S, 0.065); linea(GIN_D, CAV_D, 0.065);
  linea(SPALLA_S, GOMITO_S, 0.055); linea(SPALLA_D, GOMITO_D, 0.055); linea(GOMITO_S, POLSO_S, 0.045); linea(GOMITO_D, POLSO_D, 0.045);
  if (vis(punti[0])) { const o = [3, 4].map(i => punti[i]).filter(vis), c = o.length === 2 ? [(o[0][0] + o[1][0]) / 2, (o[0][1] + o[1][1]) / 2] : punti[0]; g.beginPath(); g.ellipse(c[0], c[1], h * 0.05, h * 0.066, 0, 0, 7); g.fill(); }
  g.restore();
}
export function disegnaScheletro(g, punti) {
  const h = statura(punti || []); if (!h) return;
  g.save(); g.lineCap = "round";
  for (const [w, c] of [[0.016, "rgba(3,13,11,.55)"], [0.008, COLORI.corpo]]) {
    g.strokeStyle = c; g.lineWidth = Math.max(1.5, h * w); g.beginPath();
    for (const [a, b] of OSSA) if (vis(punti[a]) && vis(punti[b])) { g.moveTo(punti[a][0], punti[a][1]); g.lineTo(punti[b][0], punti[b][1]); }
    g.stroke();
  }
  g.fillStyle = COLORI.menta;
  for (let i = 5; i < PUNTI; i++) if (vis(punti[i])) { g.beginPath(); g.arc(punti[i][0], punti[i][1], Math.max(2.5, h * 0.012), 0, 7); g.fill(); }
  g.restore();
}
/** Il fisioterapista ha toccato un punto fuori dal corpo: un cerchio che si allarga e sparisce. t: secondi dal tocco. */
export function disegnaPunto(g, x, y, lato, t) {
  const f = (t * 1.1) % 1, r = lato * 0.022; g.save(); g.strokeStyle = g.fillStyle = COLORI.errore; g.lineWidth = lato * 0.004; g.globalAlpha = Math.min(1, 3 - t); g.beginPath(); g.arc(x, y, r * 0.45, 0, 7); g.fill(); g.globalAlpha *= 1 - f; g.beginPath(); g.arc(x, y, r * (0.6 + f * 1.6), 0, 7); g.stroke(); g.restore();
}
/** Accende la parte indicata; se c'è una freccia mostra anche verso dove portarla. t in secondi, per il battito. */
export function disegnaIndicazione(g, punti, ind, t) {
  const q = PARTI[ind?.parte], h = statura(punti || []); if (!q || !h || !q.punti.every(i => vis(punti[i]))) return;
  const a = q.punti.map(i => punti[i]), b = 0.82 + 0.18 * Math.sin(t * 6), cx = a.reduce((s, p) => s + p[0], 0) / a.length, cy = a.reduce((s, p) => s + p[1], 0) / a.length;
  g.save(); g.lineCap = g.lineJoin = "round"; g.strokeStyle = g.fillStyle = COLORI.errore;
  if (a.length === 1) {
    g.globalAlpha = 0.35 * b; g.beginPath(); g.arc(cx, cy, h * 0.062, 0, 7); g.fill();
    g.globalAlpha = b; g.lineWidth = h * 0.012; g.beginPath(); g.arc(cx, cy, h * 0.062, 0, 7); g.stroke();
  } else {
    const forma = () => { g.beginPath(); a.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (a.length > 2) g.closePath(); };
    g.globalAlpha = 0.35 * b; g.lineWidth = h * 0.085; forma(); g.stroke(); if (a.length > 2) g.fill();
    g.globalAlpha = b; g.lineWidth = h * 0.024; forma(); g.stroke();
  }
  if (ind.freccia) {
    const [dx, dy] = ind.freccia, n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n, r = a.length === 1 ? h * 0.085 : h * 0.06, l = h * 0.2, s = h * 0.055;
    const x0 = cx + ux * r, y0 = cy + uy * r, x1 = x0 + ux * l, y1 = y0 + uy * l;
    g.globalAlpha = 1;
    for (const [c, w] of [["rgba(3,13,11,.6)", 0.036], [COLORI.errore, 0.022]]) {
      g.strokeStyle = c; g.lineWidth = h * w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1);
      g.moveTo(x1 - (ux - uy * 0.8) * s, y1 - (uy + ux * 0.8) * s); g.lineTo(x1, y1); g.lineTo(x1 - (ux + uy * 0.8) * s, y1 - (uy - ux * 0.8) * s); g.stroke();
    }
  }
  g.restore();
}
