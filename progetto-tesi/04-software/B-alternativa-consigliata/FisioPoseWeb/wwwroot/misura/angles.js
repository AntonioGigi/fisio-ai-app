// Calcolo degli angoli articolari in 3D dai 33 punti di MediaPipe Pose.
// Nessuna dipendenza dal browser: si può testare con node (vedi tests/angles.test.mjs).

export const LM = {
  L_SHOULDER: 11, R_SHOULDER: 12, L_ELBOW: 13, R_ELBOW: 14, L_WRIST: 15, R_WRIST: 16,
  L_HIP: 23, R_HIP: 24, L_KNEE: 25, R_KNEE: 26, L_ANKLE: 27, R_ANKLE: 28,
  L_HEEL: 29, R_HEEL: 30, L_FOOT: 31, R_FOOT: 32,
};

// Segmenti da disegnare (corpo senza il volto).
export const BONES = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [27, 29], [29, 31], [27, 31], [24, 26], [26, 28], [28, 30], [30, 32], [28, 32],
];

// Nome, punto prossimale, articolazione, punto distale.
export const ANGLES = [
  ["Ginocchio sx", LM.L_HIP, LM.L_KNEE, LM.L_ANKLE],
  ["Ginocchio dx", LM.R_HIP, LM.R_KNEE, LM.R_ANKLE],
  ["Anca sx", LM.L_SHOULDER, LM.L_HIP, LM.L_KNEE],
  ["Anca dx", LM.R_SHOULDER, LM.R_HIP, LM.R_KNEE],
  ["Caviglia sx", LM.L_KNEE, LM.L_ANKLE, LM.L_FOOT],
  ["Caviglia dx", LM.R_KNEE, LM.R_ANKLE, LM.R_FOOT],
  ["Gomito sx", LM.L_SHOULDER, LM.L_ELBOW, LM.L_WRIST],
  ["Gomito dx", LM.R_SHOULDER, LM.R_ELBOW, LM.R_WRIST],
  ["Spalla sx", LM.L_HIP, LM.L_SHOULDER, LM.L_ELBOW],
  ["Spalla dx", LM.R_HIP, LM.R_SHOULDER, LM.R_ELBOW],
];

// Angolo interno in gradi tra i vettori articolazione->a e articolazione->c (3D). NaN se degenere.
export function angle3d(a, joint, c) {
  const u = [a.x - joint.x, a.y - joint.y, a.z - joint.z];
  const v = [c.x - joint.x, c.y - joint.y, c.z - joint.z];
  const nu = Math.hypot(...u), nv = Math.hypot(...v);
  if (nu < 1e-9 || nv < 1e-9) return NaN;
  const cos = Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (nu * nv)));
  return Math.acos(cos) * 180 / Math.PI;
}

// world: punti 3D in metri; image: punti normalizzati con visibility. Restituisce [{name, value, joint}].
export function computeAngles(world, image, minVisibility = 0.5) {
  const out = [];
  for (const [name, a, j, c] of ANGLES) {
    const vis = [a, j, c].every(i => (image[i].visibility ?? 1) >= minVisibility);
    if (!vis) continue;
    const value = angle3d(world[a], world[j], world[c]);
    if (!Number.isNaN(value)) out.push({ name, value, joint: j });
  }
  return out;
}
