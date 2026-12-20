// Esercizi aggiunti nella v0.5: il movimento di riferimento dell'avatar, eseguito 3 volte, deve dare
// 3 ripetizioni corrette (nessun errore), e un'esecuzione scorretta deve essere riconosciuta.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EXERCISES, Session } from "../wwwroot/logic.js";
import { CUES } from "../wwwroot/coach.js";

const refs = JSON.parse(readFileSync(new URL("../wwwroot/references.json", import.meta.url)));
let n = 0;
const ok = (c, m) => { assert.ok(c, m); console.log("OK  ", m); n++; };
const mirror = p => p.map((_, i) => { const j = i === 0 ? 0 : i <= 10 ? [0, 4, 5, 6, 1, 2, 3, 8, 7, 10, 9][i] : i % 2 ? i + 1 : i - 1; return [-p[j][0], p[j][1], p[j][2]]; });

function run(name, poses, opts = {}) {
  const s = new Session(name, { fps: 30, reference: refs[name], ...opts });
  const errs = new Set();
  for (const p of poses) { const st = s.process(p); (st.errors || []).forEach(e => errs.add(e)); }
  return { reps: s.reps, errs };
}
const rest = (p, sec) => Array.from({ length: Math.round(30 * sec) }, () => p);

for (const name of ["sit_to_stand", "shoulder_flexion", "hip_abduction", "marching"]) {
  const r = refs[name], ex = EXERCISES[name];
  ok(r && r.poses.length > 30, `${name}: movimento di riferimento presente`);
  const poses = [...rest(r.poses[0], 1.5), ...r.poses, ...r.poses, ...r.poses];
  const { reps, errs } = run(name, poses);
  ok(reps.length === 3, `${name}: 3 ripetizioni contate (${reps.length})`);
  ok(reps.every(x => x.errors.length === 0) && errs.size === 0, `${name}: nessun errore sul movimento corretto (${[...errs, ...reps.flatMap(x => x.errors)].join(", ") || "-"})`);
  for (const rule of [...ex.frameRules, ...ex.repRules]) ok(CUES[rule.key], `${name}: la voce sa correggere "${rule.key}"`);
}

// marcia a gambe alternate: si contano tutte e due le gambe
{
  const r = refs.marching, poses = [...rest(r.poses[0], 1.5), ...r.poses, ...r.poses.map(mirror), ...r.poses, ...r.poses.map(mirror)];
  const { reps } = run("marching", poses);
  ok(reps.length === 4 && new Set(reps.map(x => x.side)).size === 2, `marcia alternata: 4 passi, entrambe le gambe (${reps.map(x => x.side).join("")})`);
}
// alzarsi solo a metà: errore "partial"
{
  const r = refs.sit_to_stand, half = r.poses.filter((_, i) => i < 50 || i > 100);
  const { reps } = run("sit_to_stand", [...rest(r.poses[0], 1.5), ...half]);
  ok(reps.length === 1 && reps[0].errors.includes("partial"), `alzarsi a metà: "alzati del tutto" (${reps[0]?.errors})`);
}
// abduzione d'anca troppo veloce
{
  const r = refs.hip_abduction, fast = r.poses.filter((_, i) => i % 3 === 0);
  const { reps } = run("hip_abduction", [...rest(r.poses[0], 1.5), ...fast]);
  ok(reps.length === 1 && reps[0].errors.includes("too_fast"), `abduzione veloce: "più lentamente" (${reps[0]?.errors})`);
}
console.log(`\nexercises.test.mjs: ${n} test superati`);
