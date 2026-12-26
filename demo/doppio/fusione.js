// Due viste della stessa persona, prese da due dispositivi: dove sono le fotocamere una rispetto all'altra, di quanto è sfasato il tempo,
// e dove stanno le articolazioni nello spazio. Non serve una scacchiera: si usa il corpo che si muove. Solo calcolo, niente schermo né rete.
//
// Una vista è { t, w, h, p, s }: t in millisecondi (stesso orologio per le due, vedi Orologio), p = 17 punti [x, y, sicurezza] in pixel,
// s = gli stessi 17 in tre dimensioni secondo la singola fotocamera, in metri (x a destra, y in basso, z in avanti).
// Gradi medi di differenza fra due viste e una oltre i quali non ci si fida. Scelti su 53 riprese doppie (REHAB24-6), da riprovare su altre persone.
// Ginocchio e anca hanno più margine: lì, quando le viste non concordano, di solito sbaglia quella singola.
export const DUBBIO = { spalla: 16, altre: 25 };
export const FOCALE = 0.75;                      // di partenza, divisa per il lato lungo: la stessa di Fisio
const USATI = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
const OSSA = [[5, 7], [7, 9], [6, 8], [8, 10], [11, 13], [13, 15], [12, 14], [14, 16], [5, 6], [11, 12]];
const VEDE = 0.5;

const meno = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], piu = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], per = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], lungo = a => Math.hypot(a[0], a[1], a[2]);
const gira = (R, v) => [punto(R[0], v), punto(R[1], v), punto(R[2], v)], girata = R => [0, 1, 2].map(i => [R[0][i], R[1][i], R[2][i]]);
const mult = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const mediana = l => { const s = [...l].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };
/** Rotazione da un vettore (asse per angolo). */
function ruota(r) {
  const a = lungo(r); if (a < 1e-9) return [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const [x, y, z] = per(r, 1 / a), c = Math.cos(a), s = Math.sin(a), k = 1 - c;
  return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]];
}

// ------------------------------------------------------------------ tempo
/** Differenza fra gli orologi dei due dispositivi, dai messaggi di andata e ritorno: valgono i più veloci. */
export class Orologio {
  constructor() { this.prove = []; }
  /** inviato e tornato sul mio orologio, altro sull'orologio dell'altro. */
  aggiungi(inviato, altro, tornato) { this.prove.push({ giro: tornato - inviato, scarto: altro - (inviato + tornato) / 2 }); if (this.prove.length > 60) this.prove.shift(); }
  get pronto() { return this.prove.length >= 5; }
  /** Da sottrarre all'orologio dell'altro per avere il mio. L'errore non supera metà del giro più veloce. */
  get scarto() { return mediana([...this.prove].sort((a, b) => a.giro - b.giro).slice(0, 5).map(p => p.scarto)); }
  get incertezza() { return Math.min(...this.prove.map(p => p.giro)) / 2; }
}

/** I punti dell'altra vista all'istante t, fra le due immagini vicine. Null se in quel momento non ce ne sono. */
export function allora(viste, t) {
  let b = viste.length - 1; if (b < 1 || t > viste[b].t + 40 || t < viste[0].t) return null; while (b > 1 && viste[b - 1].t > t) b--;
  const A = viste[b - 1], B = viste[b], d = B.t - A.t; if (d <= 0 || d > 250 || !A.p || !B.p) return null; const k = Math.min(1.3, (t - A.t) / d);
  const fra = (x, y) => x.map((v, i) => v + (y[i] - v) * k);
  return { t, w: B.w, h: B.h, p: A.p.map((q, i) => { const r = fra(q, B.p[i]); r[2] = Math.min(q[2], B.p[i][2]); return r; }), s: A.s && B.s ? A.s.map((q, i) => fra(q, B.s[i])) : null };
}

// ------------------------------------------------------------------ dalle immagini allo spazio
const raggio = (v, i, f) => { const L = f * Math.max(v.w, v.h); return [(v.p[i][0] - v.w / 2) / L, (v.p[i][1] - v.h / 2) / L, 1]; };
/** Mette il corpo tridimensionale di una sola fotocamera alla distanza in cui cade sui suoi punti nell'immagine. */
function posto(v, f) {
  if (!v.s) return null; const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0]; let n = 0;
  for (const i of USATI) {
    if (v.p[i][2] < VEDE) continue; const [x, y] = raggio(v, i, f), s = v.s[i]; n++;
    for (const [r, c] of [[[1, 0, -x], x * s[2] - s[0]], [[0, 1, -y], y * s[2] - s[1]]]) for (let a = 0; a < 3; a++) { b[a] += r[a] * c; for (let d = 0; d < 3; d++) M[a][d] += r[a] * r[d]; }
  }
  const T = n >= 6 ? risolvi(M, b) : null; return T && T[2] > 0.3 ? v.s.map(s => piu(s, T)) : null;
}
function risolvi(M, b) {
  const n = b.length, A = M.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; if (Math.abs(A[p][c]) < 1e-12) return null; [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const k = A[r][c] / A[c][c]; for (let j = c; j <= n; j++) A[r][j] -= k * A[c][j]; }
  }
  return A.map((r, i) => r[n] / r[i]);
}
/** Rotazione e spostamento che portano i punti B sui punti A (Horn, con il quaternione). */
function sovrapponi(A, B) {
  const n = A.length, media = l => per(l.reduce(piu, [0, 0, 0]), 1 / n), a = media(A), b = media(B), S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let k = 0; k < n; k++) { const x = meno(B[k], b), y = meno(A[k], a); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) S[i][j] += x[i] * y[j]; }
  const N = [[S[0][0] + S[1][1] + S[2][2], S[1][2] - S[2][1], S[2][0] - S[0][2], S[0][1] - S[1][0]], [0, S[0][0] - S[1][1] - S[2][2], S[0][1] + S[1][0], S[2][0] + S[0][2]], [0, 0, S[1][1] - S[0][0] - S[2][2], S[1][2] + S[2][1]], [0, 0, 0, S[2][2] - S[0][0] - S[1][1]]];
  for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) N[i][j] = N[j][i];
  const sposta = Math.max(...N.map(r => r.reduce((s, v) => s + Math.abs(v), 0))) || 1; let q = [1, 0.3, 0.2, 0.1];
  for (let it = 0; it < 300; it++) { q = N.map((r, i) => r.reduce((s, v, j) => s + v * q[j], 0) + sposta * q[i]); const l = Math.hypot(...q); q = q.map(v => v / l); }
  const [w, x, y, z] = q, R = [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]];
  return { R, T: meno(a, gira(R, b)) };
}
/** Punto più vicino ai due raggi, nello spazio della prima fotocamera. scarto = quanto i raggi si mancano, in metri. */
function incrocia(c, a, b, i) {
  const ra = raggio(a, i, c.fa), rb = gira(c.R, raggio(b, i, c.fb)), aa = punto(ra, ra), bb = punto(rb, rb), ab = punto(ra, rb), d = aa * bb - ab * ab; if (d < 1e-6) return null;
  const at = punto(ra, c.T), bt = punto(rb, c.T), u = (at * bb - bt * ab) / d, v = (at * ab - bt * aa) / d; if (u < 0.2 || v < 0.2) return null;
  const A = per(ra, u), B = piu(per(rb, v), c.T), pa = a.p[i][2] ** 2, pb = b.p[i][2] ** 2; return { x: piu(per(A, pa / (pa + pb)), per(B, pb / (pa + pb))), scarto: lungo(meno(A, B)), u, v };
}

// ------------------------------------------------------------------ dove sono le due fotocamere
/**
 * Trova la posizione della seconda fotocamera rispetto alla prima, le due focali e lo sfasamento che resta fra le due riprese.
 * prime e seconde: viste raccolte mentre la persona si muove (almeno una decina di secondi). altezza in cm, se si conosce: dà le misure vere del corpo.
 * Restituisce null se le viste buone sono troppo poche.
 */
export function calibra(prime, seconde, altezza) {
  const buone = prime.filter(a => a.p && a.s && USATI.filter(i => a.p[i][2] >= VEDE).length >= 8), passo = Math.max(1, Math.floor(buone.length / 45)), campione = buone.filter((_, i) => i % passo === 0);
  if (campione.length < 12) return null;
  // destra e sinistra non si provano scambiate: su 53 riprese doppie vere MediaPipe non le ha mai confuse, mentre provarlo faceva scegliere lo scambio per sbaglio
  const A = [], B = [];
  for (const a of campione) { const b = allora(seconde, a.t); if (!b?.s) continue; const x = posto(a, FOCALE), y = posto(b, FOCALE); if (x && y) for (const i of USATI) if (Math.min(a.p[i][2], b.p[i][2]) >= VEDE) { A.push(x[i]); B.push(y[i]); } }
  if (A.length < 80) return null; const { R, T } = sovrapponi(A, B), base = lungo(T) || 1;
  // 3 rotazioni, 3 spostamenti, 2 focali, 1 tempo: si aggiustano finché i raggi si incrociano e le ossa restano lunghe uguali
  let x = [0, 0, 0, ...per(T, 1 / base), 0, 0, 0];
  const camera = y => ({ R: mult(ruota(y), R), T: per(y.slice(3, 6), base / (lungo(y.slice(3, 6)) || 1)), fa: FOCALE * Math.exp(y[6]), fb: FOCALE * Math.exp(y[7]), ritardo: y[8] * 100, base });
  const errori = y => {
    const c = camera(y), e = [], ossa = OSSA.map(() => []);
    for (const a of campione) {
      const b = allora(seconde, a.t + c.ritardo), pos = {};
      for (const i of USATI) { const buono = b && Math.min(a.p[i][2], b.p[i][2]) >= VEDE, q = buono && incrocia(c, a, b, i); if (q) pos[i] = q.x; e.push(q ? morbido(q.scarto / 0.02) : buono ? 3 : 0); }
      OSSA.forEach(([i, j], k) => ossa[k].push(pos[i] && pos[j] ? lungo(meno(pos[i], pos[j])) : NaN));
    }
    for (const l of ossa) { const m = mediana(l.filter(v => !Number.isNaN(v))); for (const v of l) e.push(Number.isNaN(v) || Number.isNaN(m) ? 0 : morbido((v - m) / 0.03)); }
    e.push(y[6] / 0.02, y[7] / 0.02); return e;      // le focali dei telefoni si somigliano: si spostano solo se serve davvero
  };
  const r = aggiusta(errori, x), c = { ...camera(r.x), costo: r.costo }, scarti = [];
  for (const a of campione) { const b = altra(c, seconde, a.t); if (b) for (const i of USATI) if (Math.min(a.p[i][2], b.p[i][2]) >= VEDE) { const q = incrocia(c, a, b, i); if (q) scarti.push(q.scarto); } }
  c.angolo = Math.acos(Math.max(-1, Math.min(1, c.R[2][2]))) * 180 / Math.PI; c.viste = campione.length; c.scala = 1;
  // le lunghezze: con l'altezza vera si toglie l'incertezza sulla distanza (dalla spalla alla caviglia c'è circa il 78% dell'altezza)
  const pose = campione.map(a => unisci(c, a, altra(c, seconde, a.t))).filter(Boolean);
  if (altezza) { const alti = pose.map(q => alto(q)).filter(v => !Number.isNaN(v)).sort((x, y) => x - y), su = alti[Math.floor(alti.length * 0.9)]; if (su) c.scala = altezza / 100 * 0.779 / su; }
  c.scarto = mediana(scarti) * c.scala * 100; c.misure = lunghezze(pose, c.scala); c.dubbi = dubbi(c, campione, seconde); return c;
}
/** Lo scarto fra i raggi può essere piccolo anche con angoli molto sbagliati: si confrontano gli angoli uniti con quelli della prima vista. Restituisce le articolazioni che non tornano. */
function dubbi(c, campione, seconde) {
  const diff = {}; for (const a of campione) { const q = unisci(c, a, altra(c, seconde, a.t)), due = q && angoli(q), una = angoli(a.s); for (const k in una) if (due?.[k] !== undefined && k !== "busto") (diff[k] ??= []).push(Math.abs(due[k] - una[k])); }
  return Object.keys(diff).filter(k => diff[k].reduce((x, y) => x + y, 0) / diff[k].length > (k.startsWith("spalla") ? DUBBIO.spalla : DUBBIO.altre));
}
const morbido = v => (Math.abs(v) <= 1.5 ? v : Math.sign(v) * Math.sqrt(3 * Math.abs(v) - 2.25));      // un punto sbagliato conta, ma non comanda
function aggiusta(f, x) {
  let e = f(x), costo = e.reduce((s, v) => s + v * v, 0), freno = 1e-2; const n = x.length;
  for (let giro = 0; giro < 40; giro++) {
    const J = x.map((_, k) => { const d = k === 8 ? 0.02 : 1e-4, y = [...x]; y[k] += d; return f(y).map((v, i) => (v - e[i]) / d); }), H = J.map(a => J.map(b => a.reduce((s, v, i) => s + v * b[i], 0))), g = J.map(a => -a.reduce((s, v, i) => s + v * e[i], 0)); let giu = false;
    for (let prova = 0; prova < 8 && !giu; prova++) {
      const passo = risolvi(H.map((r, i) => r.map((v, j) => (i === j ? v * (1 + freno) + 1e-9 : v))), g); if (!passo) { freno *= 10; continue; }
      const y = x.map((v, i) => v + passo[i]); y[8] = Math.max(-3, Math.min(3, y[8])); const ey = f(y), cy = ey.reduce((s, v) => s + v * v, 0);
      if (cy < costo) { giu = costo - cy > costo * 1e-5; x = y; e = ey; costo = cy; freno = Math.max(1e-6, freno / 5); if (!giu) return { x, costo }; } else freno *= 6;
    }
    if (!giu) break;
  }
  return { x, costo };
}
const mezzo = (q, i, j) => (q[i] && q[j] ? per(piu(q[i], q[j]), 0.5) : null);
const tratto = (q, i, j) => (q[i] && q[j] ? lungo(meno(q[i], q[j])) : NaN);
function alto(q) { const s = mezzo(q, 5, 6), a = mezzo(q, 11, 12), g = mezzo(q, 13, 14), c = mezzo(q, 15, 16); return s && a && g && c ? lungo(meno(s, a)) + lungo(meno(a, g)) + lungo(meno(g, c)) : NaN; }
function lunghezze(pose, k) {
  const l = f => Math.round(mediana(pose.map(f).filter(v => !Number.isNaN(v))) * k * 1000) / 10;
  return { braccio_s: l(q => tratto(q, 5, 7)), braccio_d: l(q => tratto(q, 6, 8)), avambraccio_s: l(q => tratto(q, 7, 9)), avambraccio_d: l(q => tratto(q, 8, 10)), coscia_s: l(q => tratto(q, 11, 13)), coscia_d: l(q => tratto(q, 12, 14)), gamba_s: l(q => tratto(q, 13, 15)), gamba_d: l(q => tratto(q, 14, 16)), spalle: l(q => tratto(q, 5, 6)), bacino: l(q => tratto(q, 11, 12)) };
}

// ------------------------------------------------------------------ uso
/** La seconda vista all'istante t della prima, già corretta per lo sfasamento. */
export function altra(c, seconde, t) {
  return allora(seconde, t + c.ritardo);
}
/**
 * I 17 punti nello spazio, in metri, visti dalla prima fotocamera. Dove una delle due non vede bene si resta con quella che vede.
 * Ogni punto ha una proprietà "viste": 2, 1 oppure manca del tutto (null).
 */
export function unisci(c, a, b) {
  if (!a?.p) return null; const soloA = posto(a, c.fa), daB = b && posto(b, c.fb), soloB = daB && daB.map(q => piu(gira(c.R, q), c.T)), k = c.scala || 1;
  const q = a.p.map((p, i) => { if (!b || Math.min(p[2], b.p[i][2]) < VEDE) return null; const r = incrocia(c, a, b, i); return r && r.scarto < 0.25 ? r.x : null; });
  const sicuri = q.map((v, i) => (v ? i : -1)).filter(i => i >= 0);
  return q.map((v, i) => {
    let x = v, viste = 2; if (!x) {
      const una = b && b.p[i][2] > a.p[i][2] ? soloB : soloA, altroLato = una === soloB ? b : a; viste = 1; if (!una || altroLato.p[i][2] < VEDE) return null;
      const vicini = sicuri.length ? sicuri : null, d = vicini ? per(vicini.reduce((s, j) => piu(s, meno(q[j], una[j])), [0, 0, 0]), 1 / vicini.length) : [0, 0, 0]; x = piu(una[i], d);
    }
    x = per(x, k); x.viste = viste; return x;
  });
}

/** Angoli in gradi dai punti nello spazio, con gli stessi nomi della diretta. su = verso l'alto per la prima fotocamera (dal sensore, se c'è). */
export function angoli(q, su = [0, -1, 0]) {
  const m = {}, ang = (u, v) => Math.acos(Math.max(-1, Math.min(1, punto(u, v) / (lungo(u) * lungo(v))))) * 180 / Math.PI;
  const piega = (n, a, b, c) => { if (q[a] && q[b] && q[c]) m[n] = 180 - ang(meno(q[a], q[b]), meno(q[c], q[b])); };
  piega("ginocchio_s", 11, 13, 15); piega("ginocchio_d", 12, 14, 16); piega("anca_s", 5, 11, 13); piega("anca_d", 6, 12, 14); piega("gomito_s", 5, 7, 9); piega("gomito_d", 6, 8, 10);
  for (const [n, s, g, a] of [["spalla_s", 5, 7, 11], ["spalla_d", 6, 8, 12]]) if (q[s] && q[g] && q[a]) m[n] = ang(meno(q[g], q[s]), meno(q[a], q[s]));
  const s = mezzo(q, 5, 6), b = mezzo(q, 11, 12); if (s && b) m.busto = ang(meno(s, b), su); return m;
}
