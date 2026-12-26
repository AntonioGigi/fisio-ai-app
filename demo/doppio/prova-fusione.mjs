// Prova senza telefoni: una persona finta fa squat e alza le braccia davanti a due fotocamere finte, con punti imprecisi, orologi sfasati e focali diverse.
// Dice se i conti tornano, non quanto sarà precisa l'app sulle persone vere. Si avvia con: node prova-fusione.mjs
import { Orologio, allora, calibra, altra, unisci, angoli } from "./fusione.js";
let seme = 7; const caso = () => ((seme = (seme * 16807) % 2147483647) / 2147483647), normale = () => Math.sqrt(-2 * Math.log(caso() + 1e-12)) * Math.cos(2 * Math.PI * caso());
const G = Math.PI / 180, L = { gamba: 0.42, coscia: 0.43, busto: 0.5, braccio: 0.3, avambraccio: 0.26 };
/** Persona alla distanza 3 m, rivolta alla prima fotocamera (z in avanti, y in basso). Squat, poi braccia. */
function persona(t) {
  const u = x => (1 - Math.cos(Math.PI * 2 * x)) / 2, squat = t % 16000 < 9000 ? u((t % 3000) / 3000) : 0, br = t % 16000 >= 9000 ? u(((t % 16000) - 9000) / 3500) : 0, k = 90 * G * squat, ti = 0.38 * k, co = k - ti, bu = 0.42 * k, q = [];
  const suolo = 1.1, ginocchio = l => [l * 0.12, suolo - 0.08 - L.gamba * Math.cos(ti), 3 - L.gamba * Math.sin(ti)], anca = l => { const g = ginocchio(l); return [l * 0.1, g[1] - L.coscia * Math.cos(co), g[2] + L.coscia * Math.sin(co)]; };
  for (const [l, o] of [[1, 0], [-1, 1]]) {      // l = 1: lato sinistro della persona, a destra nell'immagine
    q[15 + o] = [l * 0.11, suolo - 0.08, 3]; q[13 + o] = ginocchio(l); const a = q[11 + o] = anca(l), s = q[5 + o] = [l * 0.19, a[1] - L.busto * Math.cos(bu), a[2] - L.busto * Math.sin(bu)], al = (8 + 95 * br) * G, av = 60 * G * squat;
    const d = [l * Math.sin(al), Math.cos(al) * Math.cos(av), -Math.cos(al) * Math.sin(av)], e = q[7 + o] = s.map((v, i) => v + d[i] * L.braccio); q[9 + o] = e.map((v, i) => v + d[i] * L.avambraccio);
  }
  const c = [0, 1, 2].map(i => (q[5][i] + q[6][i]) / 2); q[0] = [0, c[1] - 0.2, c[2] - 0.1]; q[1] = [0.03, c[1] - 0.23, c[2] - 0.08]; q[2] = [-0.03, c[1] - 0.23, c[2] - 0.08]; q[3] = [0.07, c[1] - 0.2, c[2]]; q[4] = [-0.07, c[1] - 0.2, c[2]]; return q;
}
/** Fotocamera girata di g gradi intorno alla persona, a 3 metri. rumore = imprecisione dei punti in metri; una parte resta uguale nel tempo, come nei modelli veri. */
function fotocamera(gradi, f, rumore, alza = 0) {
  const a = gradi * G, c = Math.cos(a), s = Math.sin(a), b = alza * G, fisso = Array.from({ length: 17 }, () => [normale() * rumore * 0.6, normale() * rumore * 0.6]), w = 640, h = 480;
  const dentro = p => { const x = p[0], y = p[1] - 0.1, z = p[2] - 3, X = c * x + s * z, Z = -s * x + c * z; return [X, Math.cos(b) * y - Math.sin(b) * Z, Math.sin(b) * y + Math.cos(b) * Z + 3]; };
  return (q, t) => { const v = q.map(dentro), m = v[11].map((x, i) => (x + v[12][i]) / 2), k = f * w; return { t, w, h, p: v.map((p, i) => [w / 2 + k * (p[0] + fisso[i][0] + normale() * rumore * 0.4) / p[2], h / 2 + k * (p[1] + fisso[i][1] + normale() * rumore * 0.4) / p[2], 0.95]),
    s: v.map((p, i) => [p[0] - m[0] + fisso[i][0], p[1] - m[1] + fisso[i][1], (p[2] - m[2]) * 0.8 + fisso[i][0]]) }; };   // da sola una fotocamera schiaccia la profondità
}
// con punti molto imprecisi la posizione si sbaglia di più, come sulle persone vere (circa 10°, fino a 35°): conta che gli angoli del corpo restino migliori
let male = 0; const controlla = (ok, testo) => { console.log(ok ? "OK  " : "NO  ", testo); if (!ok) male++; };
const o = new Orologio(); for (let i = 0; i < 20; i++) { const va = 5 + caso() * 30, torna = 5 + caso() * 30, t = i * 200; o.aggiungi(t, t + va + 123456, t + va + torna); } controlla(Math.abs(o.scarto - 123456) <= o.incertezza + 1, `orologi: scarto trovato entro ${Math.abs(o.scarto - 123456).toFixed(1)} ms`);
for (const [gradi, rumore, ritardo] of [[90, 0.012, 60], [60, 0.012, -90], [45, 0.012, 40], [-80, 0.012, 60], [90, 0.025, 100]]) {
  const A = fotocamera(0, 0.74, rumore, 6), B = fotocamera(gradi, 0.8, rumore, -4), prime = [], seconde = []; for (let t = 0; t < 16000; t += 40) prime.push(A(persona(t), t));
  for (let t = 13; t < 16200; t += 62) { seconde.push(B(persona(t), t + ritardo + normale() * 4)); }
  const via = performance.now(), c = calibra(prime, seconde, 176), ms = performance.now() - via, uno = [], due = [];
  if (!c) { controlla(false, `${gradi}°: non calibrata`); continue; }
  for (const a of prime.filter((_, i) => i % 5 === 0)) { const vero = angoli(persona(a.t)), q = unisci(c, a, altra(c, seconde, a.t)), d = q && angoli(q), s = angoli(a.s); if (!q || q[13]?.viste !== 2) continue; for (const k of ["ginocchio_s", "ginocchio_d", "anca_s", "anca_d", "spalla_s", "spalla_d"]) { due.push(Math.abs(d[k] - vero[k])); uno.push(Math.abs(s[k] - vero[k])); } }
  const m = l => l.reduce((x, y) => x + y, 0) / l.length; controlla(m(due) < m(uno) && Math.abs(c.angolo - Math.abs(gradi)) < (rumore > 0.02 ? 20 : 8) && Math.abs(c.ritardo - ritardo) < 25 && !c.dubbi.length,
    `seconda a ${gradi}°, punti imprecisi di ${rumore * 100} cm: angolo trovato ${c.angolo.toFixed(0)}°, sfasamento ${c.ritardo.toFixed(0)} ms (vero ${ritardo}), errore medio ${m(due).toFixed(1)}° con due contro ${m(uno).toFixed(1)}° con una, coscia ${c.misure.coscia_s} cm, ${ms.toFixed(0)} ms di calcolo`);
}
{ // una seconda vista con il braccio messo male: i raggi quasi si toccano, ma il gomito non torna e va segnalato
  const A = fotocamera(0, 0.74, 0.005), B = fotocamera(90, 0.8, 0.005), prime = [], seconde = []; for (let t = 0; t < 12000; t += 40) { prime.push(A(persona(t), t)); const v = B(persona(t), t); v.p[7][0] += 60; seconde.push(v); }
  const c = calibra(prime, seconde, 176); controlla(c?.dubbi.some(k => k === "spalla_s" || k === "gomito_s"), `braccio letto male di lato: segnalato (${c?.dubbi.join(", ")}), con uno scarto di soli ${c?.scarto.toFixed(1)} cm`);
}
controlla(calibra([], [], 170) === null && allora([], 5) === null, "senza viste non si inventa niente"); process.exit(male ? 1 : 0);
