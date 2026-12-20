// Test dell'allenatore vocale e della guida al posizionamento: node tests/coach.test.mjs
import assert from "node:assert/strict";
import { Coach, SetupVoice, CUES } from "../wwwroot/coach.js";
import { analyzeSetup, phoneTilt, lightStats, bodyYaw } from "../wwwroot/setup.js";
import { mirrorPose, yawPose, placement, placeDefault, placeOnPatient, preparePoses, projectPose, vfovFor, overlap, poseSize } from "../wwwroot/avatar.js";
import { readFileSync } from "node:fs";

let n = 0; const ok = (name, f) => { f(); n++; console.log("OK  ", name); };

// ---------------------------------------------------------------- allenatore
ok("errore breve durante il movimento: non detto subito", () => {
  const c = new Coach();
  for (let t = 0; t < 1.0; t += 0.033) c.frame(["trunk_lean"], t);
  assert.equal(c.log.length, 0);
});
ok("errore lungo (tenuta): detto una volta sola entro 8 s", () => {
  const c = new Coach();
  for (let t = 0; t < 7; t += 0.033) c.frame(["trunk_lean"], t);
  assert.equal(c.log.filter(x => x.kind === "error").length, 1);
});
ok("fine ripetizione: numero + una sola correzione, la più importante", () => {
  const c = new Coach();
  const tail = c.rep({ index: 1, errors: ["too_fast", "valgus", "shallow"] });
  assert.equal(tail, CUES.valgus.say[0]);
  assert.equal(c.log.at(-1).text, "1. " + CUES.valgus.say[0]);
});
ok("stesso errore in ripetizioni di fila: frasi diverse, alla terza la spiegazione (una volta sola)", () => {
  const c = new Coach(), said = [];
  for (let i = 1; i <= 5; i++) said.push(c.rep({ index: i, errors: ["trunk_lean"] }));
  assert.notEqual(said[0], said[1]);
  assert.equal(said[2], CUES.trunk_lean.explain);
  assert.equal(said.filter(x => x === CUES.trunk_lean.explain).length, 1);
  assert.notEqual(said[3], said[4]);
});
ok("errore corretto dopo il consiglio: 'meglio'", () => {
  const c = new Coach();
  c.rep({ index: 1, errors: ["shallow"] });
  const t = c.rep({ index: 2, errors: [] });
  assert.match(t, /Meglio|così|corretto/);
});
ok("complimenti a sfumare: uno ogni 3 ripetizioni corrette", () => {
  const c = new Coach();
  const tails = [1, 2, 3, 4, 5, 6].map(i => c.rep({ index: i, errors: [] }));
  assert.deepEqual(tails.map(Boolean), [false, false, true, false, false, true]);
});
ok("consiglio già detto durante la ripetizione: non ripetuto a fine ripetizione", () => {
  const c = new Coach();
  for (let t = 0; t < 2; t += 0.033) c.frame(["no_hold"], t);
  c.rep({ index: 1, errors: ["no_hold"] }, 2);
  assert.equal(c.log.at(-1).text, "1");
});
ok("senza conteggio: solo la correzione", () => {
  const c = new Coach({ countReps: false });
  c.rep({ index: 1, errors: ["partial"] });
  assert.equal(c.log.at(-1).text, CUES.partial.say[0]);
});
ok("voce del posizionamento: non ripete lo stesso problema prima di 5 s", () => {
  const v = new SetupVoice();
  for (let t = 0; t < 4.9; t += 0.1) v.update({ key: "too_close", msg: "indietro" }, t);
  assert.equal(v.log.length, 1);
  v.update({ key: "too_close", msg: "indietro" }, 5.2); assert.equal(v.log.length, 2);
  v.update(null, 5.3); assert.equal(v.log.at(-1).text, "Perfetto, resta così");
});

// ---------------------------------------------------------------- posizionamento
const refs = JSON.parse(readFileSync(new URL("../wwwroot/references.json", import.meta.url)));
// posa in piedi proiettata nell'immagine: centro cx, altezza h (frazione dell'immagine)
function standing(cx = 0.5, h = 0.7, aspect = 9 / 16) {
  const p = refs.squat.poses[0], ys = p.map(q => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = h / (y1 - y0 + 0.12);
  return p.map(([x, y]) => ({ x: cx - x * s / aspect, y: 0.5 + (y - (y0 + y1) / 2 + 0.06) * s, visibility: 0.99 }));
}
ok("persona ben inquadrata: nessun problema", () => {
  const a = analyzeSetup({ lm: standing(), exercise: "squat", aspect: 9 / 16, tilt: { pitch: 2, roll: 1 }, light: { mean: 120, center: 120, border: 120 } });
  assert.deepEqual(a.issues, []); assert.ok(a.ok);
});
ok("troppo vicino", () => {
  const a = analyzeSetup({ lm: standing(0.5, 0.97), exercise: "squat", aspect: 9 / 16 });
  assert.equal(a.issues[0].key, "too_close");
});
ok("troppo lontano", () => {
  const a = analyzeSetup({ lm: standing(0.5, 0.35), exercise: "squat", aspect: 9 / 16 });
  assert.equal(a.issues[0].key, "too_far");
});
ok("spostato: direzione dal punto di vista del paziente", () => {
  const a = analyzeSetup({ lm: standing(0.3, 0.7), exercise: "squat", aspect: 9 / 16 });
  assert.equal(a.issues[0].key, "off_center"); assert.match(a.issues[0].msg, /sinistra/);
});
ok("nessuno davanti alla fotocamera", () => assert.equal(analyzeSetup({ lm: null, exercise: "squat", aspect: 0.56 }).issues[0].key, "nobody"));
ok("telefono storto e poca luce: prima la luce", () => {
  const a = analyzeSetup({ lm: standing(), exercise: "squat", aspect: 9 / 16, tilt: { pitch: 0, roll: 15 }, light: { mean: 20, center: 20, border: 20 } });
  assert.deepEqual(a.issues.map(i => i.key), ["dark", "roll"]);
});
ok("abduzione di spalla con telefono in verticale: girarlo in orizzontale", () => {
  const a = analyzeSetup({ lm: standing(0.5, 0.5), exercise: "shoulder_abduction", aspect: 9 / 16 });
  assert.equal(a.issues[0].key, "landscape");
});
ok("inclinazione del telefono dai sensori", () => {
  assert.deepEqual(phoneTilt(90, 0, 0), { pitch: 0, roll: 0 });
  assert.equal(phoneTilt(70, 0, 0).pitch, -20);
  assert.equal(phoneTilt(3, 88, 90).pitch, 2);
});
ok("controluce riconosciuto", () => {
  const g = new Uint8Array(24 * 24).fill(230); for (let y = 6; y < 18; y++) for (let x = 6; x < 18; x++) g[y * 24 + x] = 60;
  const a = analyzeSetup({ lm: standing(), exercise: "squat", aspect: 9 / 16, light: lightStats(g, 24) });
  assert.equal(a.issues[0].key, "backlight");
});
ok("di fronte vs di profilo (3D)", () => {
  const w = refs.squat.poses[0].map(([x, y, z]) => [x, y, z]);
  assert.ok(bodyYaw(null, w) < 15);
  assert.ok(bodyYaw(null, yawPose(w, 90)) > 75);
});

// ---------------------------------------------------------------- avatar
ok("specchio: sinistra e destra scambiate", () => {
  const p = refs.squat.poses[0], m = mirrorPose(p);
  assert.ok(Math.abs(m[23][0] + p[24][0]) < 1e-9 && Math.abs(m[11][1] - p[12][1]) < 1e-9);
});
ok("rotazione di 90 gradi: di profilo, verso sinistra dell'immagine con -90", () => {
  const front = [[0, 0, 1]], r = yawPose(front, -90)[0];
  assert.ok(Math.abs(r[0] + 1) < 1e-9 && Math.abs(r[2]) < 1e-9);
});
ok("avatar 'target': occupa la frazione richiesta dell'immagine", () => {
  const p = refs.squat.poses[0], W = 720, H = 1280, v = vfovFor(W / H);
  const pl = placement({ mode: "target", pose: p, vfovDeg: v, imgW: W, imgH: H, fill: 0.7 });
  const px = projectPose(p, pl, v, W, H), ys = px.map(q => q[1]);
  const frac = (Math.max(...ys) - Math.min(...ys)) / H;
  assert.ok(frac > 0.55 && frac < 0.75, String(frac));
  const xs = px.map(q => q[0]); assert.ok(Math.abs((Math.max(...xs) + Math.min(...xs)) / 2 - W / 2) < 0.05 * W);
});
ok("avatar 'follow': bacino e busto sopra quelli del paziente", () => {
  const p = refs.squat.poses[0], W = 1280, H = 720, v = vfovFor(W / H), size = poseSize(p);
  const pl = placement({ mode: "follow", pose: p, vfovDeg: v, imgW: W, imgH: H, hipPx: [500, 400], torsoPx: 150 });
  const px = projectPose(p, pl, v, W, H);
  const hip = [(px[23][0] + px[24][0]) / 2, (px[23][1] + px[24][1]) / 2];
  assert.ok(Math.hypot(hip[0] - 500, hip[1] - 400) < 3, JSON.stringify(hip));
  assert.ok(size.torso > 0.3 && size.torso < 0.7);
});
ok("sovrapposizione: 1 se coincide, bassa se lontano", () => {
  const p = refs.squat.poses[0], W = 720, H = 1280, v = vfovFor(W / H);
  const px = projectPose(p, placement({ mode: "target", pose: p, vfovDeg: v, imgW: W, imgH: H }), v, W, H);
  assert.equal(overlap(px, px), 1);
  assert.ok(overlap(px, px.map(([x, y]) => [x + 300, y])) < 0.1);
});
ok("avatar sopra il paziente vicino alla camera (solo busto), alla sua distanza", () => {
  const W = 1280, H = 720, v = vfovFor(W / H), p = preparePoses(refs.shoulder_abduction, { side: "B", yaw: 0 })[0];
  const truth = { x: 0.12, y: -0.42, z: -0.9 };
  const img = projectPose(p, truth, v, W, H), vis = i => i < 23;
  const est = placeOnPatient({ pose: p, img, vis, vfovDeg: v, imgW: W, imgH: H, front: true, upper: true });
  assert.ok(Math.abs(est.z - truth.z) < 0.05 && Math.abs(est.x - truth.x) < 0.03 && Math.abs(est.y - truth.y) < 0.03, JSON.stringify(est));
  const sq = preparePoses(refs.squat, { side: "B", yaw: 0 })[0], t2 = { x: -0.3, y: 0.1, z: -2.6 };
  const e2 = placeOnPatient({ pose: sq, img: projectPose(sq, t2, v, W, H), vis: () => true, vfovDeg: v, imgW: W, imgH: H, front: true });
  assert.ok(Math.abs(e2.z - t2.z) < 0.08, JSON.stringify(e2));
  assert.equal(placeOnPatient({ pose: p, img: null, vis: () => true, vfovDeg: v, imgW: W, imgH: H, front: true }), null);
  // senza paziente: braccia alzate dentro l'immagine
  const peak = preparePoses(refs.shoulder_abduction, { side: "B", yaw: 0 }).reduce((a, b) => Math.min(b[15][1], b[16][1]) < Math.min(a[15][1], a[16][1]) ? b : a);
  const pp = projectPose(peak, placeDefault({ pose: p, vfovDeg: v, imgW: W, imgH: H, upper: true }), v, W, H);
  assert.ok([0, 11, 12, 13, 14, 15, 16, 23, 24].every(i => pp[i][1] > 0 && pp[i][1] < H));
});
ok("abduzione spalla: vicino alla camera e senza gambe va bene; vestiti larghi = consiglio che non blocca", () => {
  // seduto vicino al portatile: busto grande, anche e gambe fuori o invisibili
  const W = 1280, H = 720, v = vfovFor(W / H), p = preparePoses(refs.shoulder_abduction, { side: "B", yaw: 0 })[0];
  const lm = projectPose(p, { x: 0, y: -0.45, z: -1.2 }, v, W, H).map(([x, y], i) => ({ x: x / W, y: y / H, visibility: i >= 23 ? 0.05 : 0.99 }));
  const a = analyzeSetup({ lm, exercise: "shoulder_abduction", aspect: 16 / 9, light: { mean: 120, center: 120, border: 120 } });
  assert.ok(a.ok, JSON.stringify(a.issues));
  const baggy = standing().map((q, i) => ([23, 24, 25, 26].includes(i) ? { ...q, visibility: 0.55 } : q));
  const b = analyzeSetup({ lm: baggy, exercise: "squat", aspect: 9 / 16, light: { mean: 120, center: 120, border: 120 } });
  assert.ok(b.ok && b.issues.some(i => i.key === "clothing"));
});
console.log(`\ncoach.test.mjs: ${n} test superati`);
