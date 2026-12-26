// Prototipo con due dispositivi: abbinamento con il codice QR, taratura e misure. È separato dall'app e non salva niente da solo.
import { FilesetResolver, PoseLandmarker } from "../vendor/vision_bundle.mjs";
import { Coppia, disegnaCodice, leggiCodice } from "./abbina.js";
import { Orologio, calibra, altra, unisci, angoli } from "./fusione.js";
import { DA_MEDIAPIPE, COLORI, disegnaFigura, disegnaScheletro } from "../diretta/corpo.js";

const $ = id => document.getElementById(id), cam = $("cam"), TARATURA = 12000, SOGLIA = 0.5, CORPO = [5, 6, 11, 12, 13, 14, 15, 16];
let primo = false, stream = null, modello = null, mie = [], sue = [], ultimaSua = null, tarata = null, inizio = 0, orologio = null, ping = 0, fine = false;
const errore = t => { $("avviso").textContent = t; $("avviso").hidden = !t; };

async function accendi(davanti) {
  stream?.getTracks().forEach(t => t.stop());
  stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: davanti ? "user" : { ideal: "environment" }, width: { ideal: 960 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } });
  cam.srcObject = stream; $("mira").srcObject = stream; await cam.play(); sveglio();
}
/** Lo schermo non deve spegnersi mentre la persona è lontana dal telefono. */
const sveglio = () => navigator.wakeLock?.request("screen").catch(() => {});
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && stream) sveglio(); });
async function prepara() {
  const f = await FilesetResolver.forVisionTasks("../vendor/wasm"), o = d => ({ baseOptions: { modelAssetPath: "../models/pose_landmarker_full.task", delegate: d }, runningMode: "VIDEO", numPoses: 1 });
  modello = await PoseLandmarker.createFromOptions(f, o("GPU")).catch(() => PoseLandmarker.createFromOptions(f, o("CPU")));
}
const guasto = e => { console.warn("doppio", e); errore(e.name === "NotAllowedError" ? "Serve il permesso per la fotocamera: concedilo nelle impostazioni del browser e ricarica la pagina." : e.message === "codice non valido" ? "Questo codice non è di Fisio, oppure è scaduto. Ricomincia da capo." : "Qualcosa non ha funzionato. Ricarica la pagina su tutti e due i dispositivi."); };

const coppia = new Coppia(ricevi, s => {
  if (s === "collegati") { errore(""); $("abbina").hidden = true; $("lavoro").hidden = false; $("stato").textContent = "Collegati"; $("stato").className = "spia viva"; if (primo) { orologio = new Orologio(); clearInterval(ping); ping = setInterval(() => coppia.vista({ t: "ping", o: performance.now() }), 250); } else { $("fLa").hidden = true; $("quiT").textContent = "Quello che vede questo dispositivo"; } }
  else { clearInterval(ping); $("stato").textContent = "Collegamento perso"; $("stato").className = "spia male"; $("dire").textContent = "I due dispositivi non si trovano più. Controlla il Wi-Fi e ricarica la pagina su tutti e due."; fine = true; }
});

// ------------------------------------------------------------------ abbinamento
$("primo").onclick = async () => {
  primo = true; $("scelta").hidden = true; errore("");
  try {
    await accendi(true); const inizioPagina = location.href.split("#")[0]; prepara().then(guarda).catch(guasto);
    $("abT").textContent = "Collega l'altro dispositivo"; $("mioTesto").textContent = "1. Inquadra questo codice con la fotocamera dell'altro dispositivo e apri il collegamento."; $("suoTesto").textContent = "2. Sull'altro comparirà un codice: mostralo qui, davanti a questo schermo.";
    $("abbina").hidden = false; disegnaCodice($("codice"), inizioPagina + "#secondo=" + await coppia.invita()); cerca(/^FISIO2:(.+)$/, t => coppia.accetta(t));
  } catch (e) { guasto(e); }
};
$("secondo").onclick = async () => {
  $("scelta").hidden = true; errore(""); try { await accendi(false); $("abT").textContent = "Inquadra il codice sul primo dispositivo"; $("mio").hidden = true; $("suoTesto").textContent = "Tieni il codice intero dentro l'immagine."; $("abbina").hidden = false; cerca(/#secondo=(.+)$/, rispondi); } catch (e) { guasto(e); }
};
async function rispondi(testo) {
  $("mio").hidden = false; $("suo").hidden = true; $("abT").textContent = "Mostra questo codice al primo dispositivo"; $("mioTesto").textContent = "Avvicinalo alla sua fotocamera, a circa 20 centimetri, finché le due pagine cambiano da sole.";
  prepara().then(guarda).catch(guasto); await coppia.rispondi(testo, c => disegnaCodice($("codice"), "FISIO2:" + c)); $("abbina").hidden = false;
}
const invito = location.hash.match(/^#secondo=(.+)$/)?.[1];
if (invito) { $("scelta").hidden = true; history.replaceState(null, "", location.pathname); accendi(false).then(() => rispondi(invito)).catch(guasto); }

function cerca(forma, trovato) {
  const tela = document.createElement("canvas"); (async function giro() {
    if (coppia.uniti) return; const t = await leggiCodice(cam, tela).catch(() => null), m = t?.match(forma);
    if (m) { try { await trovato(m[1]); if (primo) { $("suoTesto").textContent = "Codice letto, li collego."; /* di solito è la rete che non lascia parlare i dispositivi fra loro */ setTimeout(() => { if (!coppia.uniti) errore("Il codice è giusto ma i due dispositivi non si trovano. Mettili sulla stessa rete Wi-Fi (non quella per gli ospiti), oppure usa l'hotspot di uno dei due, poi ricarica."); }, 12000); } return; } catch (e) { guasto(e); return; } }
    setTimeout(giro, 200);
  })();
}

// ------------------------------------------------------------------ immagini
const lavoro = document.createElement("canvas"), lg = lavoro.getContext("2d");
let ultimoT = -1;
function guarda() {
  const dopo = () => (cam.requestVideoFrameCallback ? cam.requestVideoFrameCallback(immagine) : setTimeout(() => immagine(performance.now(), {}), 33)); dopo();
  function immagine(ora, dati) {
    if (fine) return; try { if (cam.readyState >= 2 && coppia.uniti) analizza(dati?.captureTime ?? performance.now()); } catch (e) { console.error(e); } dopo();
  }
}
function analizza(t) {
  if (t <= ultimoT) t = ultimoT + 1; ultimoT = t; const k = Math.min(1, 640 / Math.max(cam.videoWidth, cam.videoHeight)), w = Math.round(cam.videoWidth * k), h = Math.round(cam.videoHeight * k); if (lavoro.width !== w || lavoro.height !== h) { lavoro.width = w; lavoro.height = h; }
  lg.drawImage(cam, 0, 0, w, h); const r = modello.detectForVideo(lavoro, t), l = r.landmarks?.[0], m = r.worldLandmarks?.[0];
  const v = { t, w, h, p: l ? DA_MEDIAPIPE.map(i => [l[i].x * w, l[i].y * h, l[i].visibility ?? 0.9]) : null, s: m ? DA_MEDIAPIPE.map(i => [m[i].x, m[i].y, m[i].z]) : null };
  disegna($("qui"), v, lavoro);
  if (!primo) { coppia.vista({ t: "v", v: { ...v, t: Math.round(t * 10) / 10, p: v.p?.map(q => [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10, Math.round(q[2] * 100) / 100]), s: v.s?.map(q => q.map(x => Math.round(x * 1000) / 1000)) } }); return; }
  mie.push(v); while (mie[0].t < t - TARATURA - 5000) mie.shift(); passo(t);
}
function disegna(tela, v, img) {
  const g = tela.getContext("2d"), k = Math.min(tela.width / v.w, tela.height / v.h); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = COLORI.fondo; g.fillRect(0, 0, tela.width, tela.height); g.setTransform(k, 0, 0, k, (tela.width - v.w * k) / 2, (tela.height - v.h * k) / 2);
  if (img) g.drawImage(img, 0, 0, v.w, v.h); else if (v.p) disegnaFigura(g, v.p); if (v.p) disegnaScheletro(g, v.p);
}
function ricevi(m) {
  if (m.t === "ping") coppia.vista({ t: "pong", o: m.o, a: performance.now() });
  if (m.t === "pong") orologio?.aggiungi(m.o, m.a, performance.now());
  if (m.t === "v" && orologio?.pronto) { const v = { ...m.v, t: m.v.t - orologio.scarto }; if (sue.length && v.t <= sue.at(-1).t) return; sue.push(v); while (sue[0].t < v.t - TARATURA - 5000) sue.shift(); ultimaSua = v; disegna($("la"), v); }
  if (m.t === "dire") $("dire").textContent = m.x;
}

// ------------------------------------------------------------------ taratura
const intera = v => v?.p && CORPO.every(i => v.p[i][2] >= SOGLIA && v.p[i][0] > 0 && v.p[i][0] < v.w && v.p[i][1] > 0 && v.p[i][1] < v.h);
let detto = ""; function di(t) { if (t === detto) return; detto = t; $("dire").textContent = t; coppia.manda({ t: "dire", x: t }); }
function passo(t) {
  if (tarata) { misura(t); return; }
  if (inizio) {
    const s = (performance.now() - inizio) / TARATURA; $("quanto").value = s; di(s < 0.55 ? "Fai due squat lenti" : s < 1 ? "Alza piano le braccia di lato e riabbassale" : "Un attimo, faccio i conti"); if (s < 1) return;
    const c = calibra(mie.filter(v => v.t > t - TARATURA), sue, Number($("altezza").value) || 0); inizio = 0; $("quanto").hidden = true;
    if (!c) { di("Non ho visto abbastanza bene il corpo intero da tutti e due. Sistemali e riprova."); $("tara").hidden = false; return; } tarata = c; esito(c); return;
  }
  const io = intera(mie.at(-1)), altro = intera(ultimaSua) && t - ultimaSua.t < 1500; di(!io ? "Allontanati finché il primo dispositivo ti vede dalla testa ai piedi" : !altro ? "Sistema il secondo: deve vederti dalla testa ai piedi" : "Pronti. Stai dritto e fermo, poi inizia la taratura"); $("tara").hidden = !(io && altro);
}
$("tara").onclick = () => { inizio = performance.now(); mie = []; sue = []; $("tara").hidden = true; $("quanto").hidden = false; };
$("ancora").onclick = () => { tarata = null; $("esito").hidden = $("ancora").hidden = $("salva").hidden = $("fSpazio").hidden = true; };
const NOMI = { ginocchio: "Ginocchio", anca: "Anca", spalla: "Spalla", gomito: "Gomito" }, OSSA = { coscia: "Coscia", gamba: "Gamba", braccio: "Braccio", avambraccio: "Avambraccio" };
const righe = l => l.map(r => { const tr = document.createElement("tr"); tr.append(...r.map(x => Object.assign(document.createElement("td"), { textContent: x }))); return tr; });
function esito(c) {
  const bene = c.scarto < 4 && c.angolo > 50 && c.angolo < 130;
  di(bene ? "Taratura riuscita. Muoviti: qui sotto vedi le misure" : c.angolo <= 50 ? "I due dispositivi guardano quasi dallo stesso punto. Allontanali fra loro e rifai" : c.angolo >= 130 ? "I due dispositivi sono troppo lontani fra loro. Avvicinali e rifai" : "Le due viste non coincidono bene. Più luce, vestiti aderenti, poi rifai");
  $("esito").hidden = $("ancora").hidden = $("salva").hidden = $("fSpazio").hidden = false;
  $("numeri").replaceChildren(...righe([["Angolo fra i due dispositivi", Math.round(c.angolo) + "°"], ["Differenza fra le due viste", c.scarto.toFixed(1).replace(".", ",") + " cm"], ["Sfasamento corretto", Math.abs(Math.round(c.ritardo)) + " ms"]]));
  const cm = v => (Number.isFinite(v) ? String(v).replace(".", ",") : "–"); $("misure").replaceChildren(...righe(Object.entries(OSSA).map(([k, n]) => [n, cm(c.misure[k + "_s"]), cm(c.misure[k + "_d"])])));
  $("nota").textContent = $("altezza").value ? "Calcolate dall'altezza che hai inserito." : "Senza l'altezza della persona sono solo indicative.";
}
let fatto = 0;
function misura(t) {
  // l'altra immagine arriva poco dopo: si misura l'istante più recente visto da tutti e due
  const pronte = mie.filter(v => v.t <= (sue.at(-1)?.t ?? 0) - tarata.ritardo), v = pronte.at(-1); if (!v?.p || t - v.t > 1000 || v.t === fatto) return; fatto = v.t; const q = unisci(tarata, v, altra(tarata, sue, v.t)); if (!q) return;
  const due = angoli(q), una = v.s ? angoli(v.s) : {}, g = x => (x === undefined ? "–" : Math.round(x) + "°"), l = []; for (const [k, n] of Object.entries(NOMI)) for (const [s, lato] of [["_s", "sinistro"], ["_d", "destro"]]) l.push([`${n} ${k === "anca" || k === "spalla" ? lato.replace(/o$/, "a") : lato}`, tarata.dubbi.includes(k + s) ? "non sicuro" : g(due[k + s]), g(una[k + s])]); l.push(["Busto inclinato", g(due.busto), g(una.busto)]);
  $("angoli").replaceChildren(...righe(l)); spazio(q);
}
/** Il corpo nello spazio, che gira piano: si capisce subito se la profondità è giusta. */
function spazio(q) {
  const tela = $("spazio"), a = Math.sin(performance.now() / 2500) * 1.2, visti = q.filter(Boolean), c = [0, 1, 2].map(i => visti.reduce((s, p) => s + p[i], 0) / visti.length), k = tela.height / 2.3;
  disegna(tela, { w: tela.width, h: tela.height, p: q.map(p => (p ? [tela.width / 2 + k * ((p[0] - c[0]) * Math.cos(a) + (p[2] - c[2]) * Math.sin(a)), tela.height / 2 + k * (p[1] - c[1]), 1] : [0, 0, 0])) });
}
$("salva").onclick = () => {
  const c = tarata, a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ formato: "fisio-taratura-due-dispositivi", versione: 1, altezza_cm: Number($("altezza").value) || null, angolo_gradi: Math.round(c.angolo), differenza_cm: Math.round(c.scarto * 10) / 10, angoli_non_sicuri: c.dubbi, lunghezze_cm: c.misure }, null, 1)], { type: "application/json" })); a.download = "fisio-taratura.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
addEventListener("pagehide", () => coppia.chiudi());
