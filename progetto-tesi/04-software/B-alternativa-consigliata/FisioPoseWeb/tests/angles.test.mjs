import assert from "node:assert/strict";
import { angle3d, computeAngles, LM } from "../wwwroot/misura/angles.js";

const p = (x, y, z = 0) => ({ x, y, z, visibility: 1 });
assert.equal(Math.round(angle3d(p(0, 1), p(0, 0), p(1, 0))), 90);
assert.equal(Math.round(angle3d(p(0, 1), p(0, 0), p(0, -1))), 180);
assert.equal(Math.round(angle3d(p(0, 1, 0), p(0, 0, 0), p(0, 0, 1))), 90, "angolo nel piano di profondità");
assert.ok(Number.isNaN(angle3d(p(0, 0), p(0, 0), p(1, 0))));

// Ginocchio sinistro flesso a 90 gradi, punti poco visibili esclusi.
const world = Array.from({ length: 33 }, () => p(0, 0));
world[LM.L_HIP] = p(0, -0.4); world[LM.L_KNEE] = p(0, 0); world[LM.L_ANKLE] = p(0.4, 0);
const image = world.map(() => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.1 }));
[LM.L_HIP, LM.L_KNEE, LM.L_ANKLE].forEach(i => (image[i].visibility = 0.9));
const out = computeAngles(world, image);
assert.equal(out.length, 1);
assert.equal(out[0].name, "Ginocchio sx");
assert.equal(Math.round(out[0].value), 90);
console.log("angles.test.mjs: tutti i test superati");
