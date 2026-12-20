// Avatar 3D trasparente da seguire: un manichino costruito sui 33 punti di una posa di riferimento
// (registrazione del terapista in references.json), disegnato in 3D sopra il video con three.js.
//  - in preparazione sta fermo nella posizione di partenza, nel punto giusto della stanza: il paziente ci "entra";
//  - durante l'esercizio si sovrappone al paziente e anticipa il movimento (sagoma fantasma).
// La parte geometrica (posizionamento, specchio, rotazione) è pura e testabile con node.
import { SIDE } from "./logic.js";

// Convenzione delle pose di riferimento: x verso la sinistra del corpo, y verso il basso, z davanti al corpo (metri, origine al bacino).
// Segmenti del manichino: [punto A, punto B, raggio in A, raggio in B] (metri). Arti affusolati come un corpo vero.
export const SEGMENTS = [
  [11, 13, 0.052, 0.042], [13, 15, 0.040, 0.030], [12, 14, 0.052, 0.042], [14, 16, 0.040, 0.030],   // braccia
  [23, 25, 0.085, 0.058], [25, 27, 0.056, 0.040], [24, 26, 0.085, 0.058], [26, 28, 0.056, 0.040],   // gambe
];
/** Scambia destra e sinistra (per far vedere al paziente il lato che lavora). */
export function mirrorPose(p) {
  const swap = new Map([[1, 4], [2, 5], [3, 6], [7, 8], [9, 10], [11, 12], [13, 14], [15, 16], [17, 18], [19, 20], [21, 22], [23, 24], [25, 26], [27, 28], [29, 30], [31, 32]]);
  for (const [a, b] of [...swap]) swap.set(b, a);
  return p.map((_, i) => { const q = p[swap.get(i) ?? i]; return [-q[0], q[1], q[2]]; });
}

/** Ruota la posa attorno all'asse verticale (gradi; 0 = di fronte alla fotocamera, 90 = di profilo). */
export function yawPose(p, deg) {
  const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return p.map(([x, y, z]) => [c * x + s * z, y, -s * x + c * z]);
}

/** Altezza della posa (dalla testa ai talloni) e lunghezza del busto, in metri. */
export function poseSize(p) {
  const ys = p.map(q => q[1]);
  const mid = (a, b) => [0, 1, 2].map(k => (p[a][k] + p[b][k]) / 2);
  const s = mid(11, 12), h = mid(23, 24);
  return { height: Math.max(...ys) - Math.min(...ys) + 0.12, torso: Math.hypot(s[0] - h[0], s[1] - h[1], s[2] - h[2]) };
}

/**
 * Dove mettere l'avatar (coordinate della fotocamera di three.js: x a destra, y in alto, z verso chi guarda; metri).
 * mode "target": al centro, alla distanza giusta perché occupi la frazione `fill` dell'altezza dell'immagine.
 * mode "follow": sopra il paziente, usando il centro del bacino e la lunghezza del busto in pixel.
 */
export function placement({ mode, pose, vfovDeg, imgH, imgW, fill = 0.7, hipPx = null, torsoPx = null }) {
  const t = Math.tan(vfovDeg * Math.PI / 360), size = poseSize(pose);
  if (mode === "target" || !hipPx || !torsoPx) {
    const d = size.height / fill / (2 * t);
    const ys = pose.map(q => q[1]), midY = (Math.max(...ys) + Math.min(...ys) - 0.12) / 2;   // centro verticale rispetto al bacino
    return { x: 0, y: midY, z: -d, depth: d };     // bacino spostato in modo che il corpo sia centrato
  }
  const f = imgH / 2 / t;                           // lunghezza focale in pixel
  const d = size.torso * f / torsoPx;
  return { x: (hipPx[0] - imgW / 2) / f * d, y: -(hipPx[1] - imgH / 2) / f * d, z: -d, depth: d };
}

const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const mid3 = (a, b) => [0, 1, 2].map(k => (a[k] + b[k]) / 2);

/**
 * Posizione "al centro" senza paziente. upper: solo testa, busto e braccia (con lo spazio per le braccia alzate),
 * per gli esercizi delle braccia che si fanno anche seduti vicino al telefono o al portatile.
 */
export function placeDefault({ pose, vfovDeg, imgW, imgH, fill = 0.7, upper = false }) {
  if (!upper) return placement({ mode: "target", pose, vfovDeg, imgW, imgH, fill });
  const t = Math.tan(vfovDeg * Math.PI / 360), ys = pose.slice(0, 23).map(q => q[1]);
  const reach = Math.max(0.35, dist3(pose[11], pose[15]));
  const top = Math.min(Math.min(...ys) - 0.12, (pose[11][1] + pose[12][1]) / 2 - reach);
  const bottom = Math.max(pose[23][1], pose[24][1]) + 0.05, d = (bottom - top) / 0.9 / (2 * t);
  return { x: 0, y: (top + bottom) / 2, z: -d, depth: d };
}

/**
 * Mette l'avatar sopra il paziente, alla sua scala: dalla lunghezza del busto in pixel (o, senza anche, dalla larghezza delle spalle
 * di fronte o dalla distanza naso-spalle di profilo) stima la distanza del paziente e fa coincidere bacino (o spalle).
 * img: 33 punti in pixel; vis(i): il punto i si vede bene. null se il paziente non si vede abbastanza.
 */
export function placeOnPatient({ pose, img, vis, vfovDeg, imgW, imgH, front, upper = false }) {
  if (!img || !vis(11) || !vis(12)) return null;
  const f = imgH / 2 / Math.tan(vfovDeg * Math.PI / 360);
  const midPx = (a, b) => [(img[a][0] + img[b][0]) / 2, (img[a][1] + img[b][1]) / 2];
  const shPx = midPx(11, 12), shM = mid3(pose[11], pose[12]), hipM = mid3(pose[23], pose[24]);
  let anchor, anchorPx, size3, sizePx;
  if (!upper && vis(23) && vis(24)) {
    const hipPx = midPx(23, 24);
    anchor = hipM; anchorPx = hipPx; size3 = dist3(shM, hipM); sizePx = Math.hypot(shPx[0] - hipPx[0], shPx[1] - hipPx[1]);
  } else if (front && Math.hypot(img[11][0] - img[12][0], img[11][1] - img[12][1]) > 0.04 * imgW) {
    anchor = shM; anchorPx = shPx;
    size3 = Math.hypot(pose[11][0] - pose[12][0], pose[11][1] - pose[12][1]); sizePx = Math.hypot(img[11][0] - img[12][0], img[11][1] - img[12][1]);
  } else if (vis(0)) {
    anchor = shM; anchorPx = shPx; size3 = Math.abs(pose[0][1] - shM[1]); sizePx = Math.abs(img[0][1] - shPx[1]);
  } else return null;
  if (size3 < 0.05 || sizePx < 4) return null;
  const d = Math.min(6, Math.max(0.3, size3 * f / sizePx));
  return { x: (anchorPx[0] - imgW / 2) * d / f - anchor[0], y: -(anchorPx[1] - imgH / 2) * d / f + anchor[1], z: -d - anchor[2], depth: d };
}

/** Proietta i punti dell'avatar sull'immagine (pixel), per confrontarli con quelli del paziente. */
export function projectPose(pose, pl, vfovDeg, imgW, imgH) {
  const f = imgH / 2 / Math.tan(vfovDeg * Math.PI / 360);
  return pose.map(([x, y, z]) => {
    const X = x + pl.x, Y = -y + pl.y, Z = z + pl.z;
    return [imgW / 2 + f * X / -Z, imgH / 2 - f * Y / -Z];
  });
}

/** Campo visivo verticale stimato: fotocamere dei telefoni circa 65-70 gradi sul lato lungo. */
export const vfovFor = (aspect, longFovDeg = 66) =>
  aspect < 1 ? longFovDeg : 2 * Math.atan(Math.tan(longFovDeg * Math.PI / 360) / aspect) * 180 / Math.PI;

/** Quanto la posa del paziente coincide con quella dell'avatar: 1 = perfetta, 0 = lontana. */
export const UPPER_IDX = [11, 12, 13, 14, 15, 16];
export function overlap(avatarPx, patientPx, idx = [11, 12, 23, 24, 25, 26, 27, 28, 13, 14, 15, 16]) {
  const h = Math.hypot(avatarPx[11][0] - avatarPx[27][0], avatarPx[11][1] - avatarPx[27][1]) || 1;
  const d = idx.reduce((s, i) => s + Math.hypot(avatarPx[i][0] - patientPx[i][0], avatarPx[i][1] - patientPx[i][1]), 0) / idx.length;
  return Math.max(0, 1 - d / (0.25 * h));
}

// ------------------------------------------------------------------ disegno con three.js (solo nel browser)
export class Avatar3D {
  constructor(canvas, THREE) {
    this.T = THREE; this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.05, 50);
    this.group = new THREE.Group(); this.scene.add(this.group);
    const vert = `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`;
    const frag = `uniform vec3 color; uniform float opacity; varying vec3 vN; varying vec3 vV;
      void main(){ vec3 n = normalize(vN); float r = 1.0 - abs(dot(n, normalize(vV)));
        float light = 0.55 + 0.45*max(dot(n, normalize(vec3(0.3,0.8,0.6))), 0.0);
        float a = opacity*(0.32 + 0.68*pow(r, 2.0));
        gl_FragColor = vec4(mix(color*light, vec3(1.0), pow(r, 4.0)*0.6)*a, a); }`;
    this.material = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, premultipliedAlpha: true,
      uniforms: { color: { value: new THREE.Color("#7fe7ff") }, opacity: { value: 0.85 } } });
    // puntini sui vertici visibili, come il corpo 3D del paziente (nuvola di punti sopra la superficie "a vetro")
    this.dotMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.6, depthWrite: false });
    const sph = new THREE.SphereGeometry(1, 32, 22), M = g => {
      const m = new THREE.Mesh(g, this.material); m.add(new THREE.Points(g, this.dotMat)); this.group.add(m); return m;
    };
    // arti: cilindri affusolati (raggio in alto e in basso diversi) con sfere alle articolazioni
    this.limbs = SEGMENTS.map(([a, b, ra, rb]) => {
      const m = M(new THREE.CylinderGeometry(rb / ra, 1, 1, 28, 16, true)); m.userData = { a, b, r: ra }; return m;
    });
    this.joints = [[11, 0.056], [12, 0.056], [13, 0.043], [14, 0.043], [15, 0.032], [16, 0.032], [25, 0.06], [26, 0.06], [27, 0.042], [28, 0.042]]
      .map(([i, r]) => { const m = M(sph); m.userData = { i, r }; return m; });
    this.hands = [[15, 17, 19], [16, 18, 20]].map(ix => { const m = M(sph); m.userData = { ix }; return m; });
    this.feet = [[29, 31], [30, 32]].map(ix => { const m = M(sph); m.userData = { ix }; return m; });
    this.head = M(sph); this.neck = M(new THREE.CylinderGeometry(0.85, 1, 1, 24, 4, true));
    this.chest = M(sph); this.belly = M(sph); this.pelvis = M(sph);
    this.up = new THREE.Vector3(0, 1, 0); this.tmp = new THREE.Vector3(); this.q = new THREE.Quaternion();
    this.visible = true;
    this.upperOnly = false;   // esercizi delle braccia: niente gambe (il paziente può stare seduto e vicino)
  }
  setColor(hex) { this.material.uniforms.color.value.set(hex); }
  setUpperOnly(on) {
    this.upperOnly = !!on;
    for (const m of this.limbs) m.visible = !on || m.userData.a < 23;
    for (const m of this.joints) m.visible = !on || m.userData.i < 23;
    for (const m of this.feet) m.visible = !on;
  }
  resize(w, h, vfov) {
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.fov = vfov; this.camera.updateProjectionMatrix();
  }
  /** Mette un'ellissoide (sfera scalata) tra due punti, orientata lungo il segmento e con la larghezza lungo `across`. */
  ellipsoid(m, a, b, rx, rz, across = null) {
    const T = this.T, axis = this.tmp.copy(b).sub(a), len = axis.length(); axis.normalize();
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(this.up, axis);
    if (across) {   // ruota attorno all'asse perché la larghezza segua la linea spalle o anche
      const xl = new T.Vector3(1, 0, 0).applyQuaternion(m.quaternion);
      const pr = across.clone().sub(axis.clone().multiplyScalar(across.dot(axis))).normalize();
      m.quaternion.premultiply(this.q.setFromAxisAngle(axis, Math.atan2(xl.clone().cross(pr).dot(axis), xl.dot(pr))));
    }
    m.scale.set(rx, len / 2, rz);
  }
  /** pose: 33 punti (convenzione delle pose di riferimento), pl: risultato di placement(). */
  draw(pose, pl) {
    const T = this.T, P = i => new T.Vector3(pose[i][0] + pl.x, -pose[i][1] + pl.y, pose[i][2] + pl.z);
    const mid = (a, b, t = 0.5) => P(a).lerp(P(b), t);
    for (const m of this.limbs) {
      const a = P(m.userData.a), b = P(m.userData.b), len = a.distanceTo(b);
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(this.up, this.tmp.copy(a).sub(b).normalize());   // raggio "1" in basso = punto A
      m.scale.set(m.userData.r, len, m.userData.r);
    }
    for (const m of this.joints) { m.position.copy(P(m.userData.i)); m.scale.setScalar(m.userData.r); }
    for (const m of this.hands) {
      const [w, p, i] = m.userData.ix, tip = mid(p, i);
      this.ellipsoid(m, P(w), tip.add(tip.clone().sub(P(w)).multiplyScalar(0.3)), 0.042, 0.02);
    }
    for (const m of this.feet) { const [h, t] = m.userData.ix; this.ellipsoid(m, P(h), P(t), 0.045, 0.035); }
    const shL = P(11), shR = P(12), hipL = P(23), hipR = P(24);
    const sh = shL.clone().add(shR).multiplyScalar(0.5), hip = hipL.clone().add(hipR).multiplyScalar(0.5);
    const across = shR.clone().sub(shL).normalize(), acrossHip = hipR.clone().sub(hipL).normalize();
    const shW = shL.distanceTo(shR), hipW = hipL.distanceTo(hipR), up = sh.clone().sub(hip);
    // busto: torace, addome e bacino, tre ellissoidi che si fondono
    this.ellipsoid(this.chest, hip.clone().add(up.clone().multiplyScalar(0.42)), sh.clone().add(up.clone().multiplyScalar(0.06)), shW * 0.62, 0.11, across);
    this.ellipsoid(this.belly, hip.clone().add(up.clone().multiplyScalar(0.05)), hip.clone().add(up.clone().multiplyScalar(0.62)), shW * 0.5, 0.1, across);
    this.ellipsoid(this.pelvis, hip.clone().sub(up.clone().multiplyScalar(0.12)), hip.clone().add(up.clone().multiplyScalar(0.22)), hipW * 0.95, 0.1, acrossHip);
    // collo e testa
    const ears = P(7).add(P(8)).multiplyScalar(0.5), neckTop = ears.clone().lerp(sh, 0.45);
    const n = this.neck; n.position.copy(sh).add(neckTop).multiplyScalar(0.5);
    n.quaternion.setFromUnitVectors(this.up, this.tmp.copy(neckTop).sub(sh).normalize()); n.scale.set(0.05, sh.distanceTo(neckTop), 0.05);
    const headC = ears.clone().add(ears.clone().sub(sh).normalize().multiplyScalar(0.03));
    this.ellipsoid(this.head, headC.clone().sub(this.tmp.copy(ears).sub(sh).normalize().multiplyScalar(0.11)),
      headC.clone().add(this.tmp.copy(ears).sub(sh).normalize().multiplyScalar(0.12)), 0.085, 0.095, across);
    this.group.visible = this.visible;
    this.renderer.render(this.scene, this.camera);
  }
  clear() { this.renderer.clear(); }
}

/** Sceglie la posa di riferimento per il lato e la vista richiesti. */
export function preparePoses(ref, { side = "L", yaw = 0 } = {}) {
  let poses = ref.poses;
  if (ref.side && side !== "B" && side !== ref.side) poses = poses.map(mirrorPose);
  return poses.map(p => yawPose(p, yaw));
}
export { SIDE };
