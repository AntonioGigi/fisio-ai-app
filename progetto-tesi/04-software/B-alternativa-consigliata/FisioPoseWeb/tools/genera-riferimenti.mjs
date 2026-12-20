// Genera i movimenti di riferimento (avatar) degli esercizi aggiunti nella v0.5, a partire da uno scheletro
// in piedi neutro, ruotando i segmenti del corpo (cinematica diretta). Scrive in wwwroot/references.json.
// Uso: node tools/genera-riferimenti.mjs
// Convenzione dei punti (33 di MediaPipe, metri): x = sinistra del corpo, y = verso il basso, z = davanti.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { EXERCISES, features } from "../wwwroot/logic.js";

const file = fileURLToPath(new URL("../wwwroot/references.json", import.meta.url));
const refs = JSON.parse(readFileSync(file, "utf8"));
const FPS = 30, DEG = Math.PI / 180;
const r3 = v => v.map(x => Math.round(x * 1000) / 1000);

// scheletro di partenza: in piedi, braccia lungo i fianchi (braccio destro registrato, sinistro speculare)
const base = refs.shoulder_abduction.poses[0].map(p => [...p]);
for (const [l, r] of [[13, 14], [15, 16], [17, 18], [19, 20], [21, 22]]) base[l] = [-base[r][0], base[r][1], base[r][2]];

// rotazione di un gruppo di punti attorno a un perno e a un asse (formula di Rodrigues)
function rotate(pose, idx, pivot, axis, deg) {
  const [kx, ky, kz] = axis, c = Math.cos(deg * DEG), s = Math.sin(deg * DEG), o = [...pivot];
  for (const i of idx) {
    const v = [pose[i][0] - o[0], pose[i][1] - o[1], pose[i][2] - o[2]];
    const kv = kx * v[0] + ky * v[1] + kz * v[2];
    const cr = [ky * v[2] - kz * v[1], kz * v[0] - kx * v[2], kx * v[1] - ky * v[0]];
    pose[i] = [0, 1, 2].map(j => o[j] + v[j] * c + cr[j] * s + axis[j] * kv * (1 - c));
  }
}
const X = [1, 0, 0], Z = [0, 0, 1];
const ARM_L = [13, 15, 17, 19, 21], ARM_R = [14, 16, 18, 20, 22];
const LEG_L = [25, 27, 29, 31], LEG_R = [26, 28, 30, 32], SHANK_L = [27, 29, 31], SHANK_R = [28, 30, 32];
const UPPER = Array.from({ length: 23 }, (_, i) => i);   // testa, busto e braccia
const ease = t => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t)));

// profilo di una ripetizione: riposo, salita, tenuta, discesa, riposo (valori 0-1)
function profile(up, hold, down, rest = 0.4) {
  const out = [];
  const push = (n, f) => { for (let i = 0; i < Math.round(n * FPS); i++) out.push(f(i / Math.round(n * FPS))); };
  push(rest, () => 0); push(up, ease); push(hold, () => 1); push(down, t => 1 - ease(t)); push(rest, () => 0);
  return out;
}

const motions = {
  shoulder_flexion: { side: "L", frames: profile(1.6, 0.3, 1.6).map(k => {
    const p = base.map(v => [...v]); rotate(p, ARM_L, p[11], X, 155 * k); return p; }) },
  hip_abduction: { side: "L", frames: profile(1.2, 0.3, 1.2).map(k => {
    const p = base.map(v => [...v]); rotate(p, LEG_L, p[23], Z, -40 * k); rotate(p, UPPER, p[23], Z, 4 * k); return p; }) },
  marching: { side: "L", frames: profile(0.7, 0.2, 0.7, 0.3).map(k => {
    const p = base.map(v => [...v]); rotate(p, LEG_L, p[23], X, 80 * k); rotate(p, SHANK_L, p[25], X, -85 * k);
    rotate(p, ARM_R, p[12], X, 30 * k); rotate(p, ARM_L, p[11], X, -20 * k); return p; }) },
  sit_to_stand: { side: "L", frames: (() => {
    // s = 0 seduto, 1 in piedi; i piedi restano fermi a terra
    const seat = s => {
      const p = base.map(v => [...v]);
      const hip = 90 * (1 - s), knee = 90 * (1 - s), lean = 38 * Math.sin(Math.PI * Math.min(1, s / 0.75)) + 8 * (1 - s);
      const mid = [(p[23][0] + p[24][0]) / 2, (p[23][1] + p[24][1]) / 2, (p[23][2] + p[24][2]) / 2];
      for (const [leg, shank, h, k] of [[LEG_L, SHANK_L, 23, 25], [LEG_R, SHANK_R, 24, 26]]) {
        rotate(p, leg, p[h], X, hip); rotate(p, shank, p[k], X, -knee);
      }
      rotate(p, UPPER, mid, X, -lean);
      rotate(p, [...ARM_L], p[11], X, 35 * (1 - s)); rotate(p, [...ARM_R], p[12], X, 35 * (1 - s));
      return p;
    };
    const anchor = (() => { const p = seat(0); return [(p[27][0] + p[28][0]) / 2, (p[27][1] + p[28][1]) / 2, (p[27][2] + p[28][2]) / 2]; })();
    return profile(1.5, 0.5, 1.8, 0.6).map(k => {
      const p = seat(k), a = [(p[27][0] + p[28][0]) / 2, (p[27][1] + p[28][1]) / 2, (p[27][2] + p[28][2]) / 2];
      return p.map(v => [v[0] - a[0] + anchor[0], v[1] - a[1] + anchor[1], v[2] - a[2] + anchor[2]]);
    });
  })() },
};

for (const [name, m] of Object.entries(motions)) {
  const ex = EXERCISES[name], channels = ex.channels(m.side);
  const poses = m.frames.map(p => p.map(r3));
  const template = poses.map(p => { const f = features(p); return channels.map(c => Math.round(f[c] * 100) / 100); });
  refs[name] = { channels, side: m.side, fps: FPS, template, poses, sintetico: true };
  const prim = poses.map(p => ex.primary(features(p), m.side));
  console.log(`${name}: ${poses.length} pose, misura principale da ${Math.min(...prim).toFixed(0)} a ${Math.max(...prim).toFixed(0)} (obiettivo ${ex.target})`);
}
writeFileSync(file, JSON.stringify(refs));
