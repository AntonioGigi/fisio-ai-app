// Collega due dispositivi sulla stessa rete Wi-Fi senza nessun servizio in mezzo: i dati per trovarsi stanno in due codici QR.
// Il primo mostra il suo, il secondo lo inquadra e ne mostra un altro, che il primo legge con la sua fotocamera.
// Servono i permessi della fotocamera prima di creare il codice: senza, il browser nasconde l'indirizzo sulla rete di casa.
import qrcode from "./librerie/qrcode.mjs";

const A64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), da64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
/** La descrizione del collegamento ridotta a ciò che cambia: circa 120 caratteri invece di un migliaio, così il codice si legge bene. */
function stringi(sdp) {
  const una = r => sdp.match(r)?.[1].trim(), dove = [...sdp.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gim)].map(m => [m[1], m[2]]);
  // prima gli indirizzi della rete di casa (IPv4), poi gli altri; ne bastano pochi
  dove.sort((a, b) => a[0].includes(":") - b[0].includes(":")); const imp = una(/^a=fingerprint:sha-256 (.+)$/im);
  return [una(/^a=ice-ufrag:(.+)$/im), una(/^a=ice-pwd:(.+)$/im), A64(Uint8Array.from(imp.split(":"), x => parseInt(x, 16))), ...dove.slice(0, 3).map(d => d.join("_"))].map(encodeURIComponent).join("~");
}
function allarga(testo, tipo) {
  const [ufrag, pwd, imp, ...dove] = testo.split("~").map(decodeURIComponent), i = [...da64(imp || "")]; if (!ufrag || !pwd || i.length !== 32) throw new Error("codice non valido");
  if (![ufrag, pwd].every(x => /^[A-Za-z0-9+/_-]+$/.test(x)) || !dove.every(d => /^[A-Za-z0-9.:-]+_\d+$/.test(d))) throw new Error("codice non valido");
  return ["v=0", "o=- 1 1 IN IP4 127.0.0.1", "s=-", "t=0 0", "a=group:BUNDLE 0", "m=application 9 UDP/DTLS/SCTP webrtc-datachannel", "c=IN IP4 0.0.0.0", "a=mid:0", `a=ice-ufrag:${ufrag}`, `a=ice-pwd:${pwd}`, `a=fingerprint:sha-256 ${i.map(b => b.toString(16).padStart(2, "0").toUpperCase()).join(":")}`,
    `a=setup:${tipo === "offer" ? "actpass" : "active"}`, "a=sctp-port:5000", "a=max-message-size:262144", ...dove.map((d, n) => { const [ip, porta] = d.split("_"); return `a=candidate:${n + 1} 1 udp ${2122260223 - n} ${ip} ${porta} typ host`; }), "a=end-of-candidates", ""].join("\r\n");
}
const raccolti = pc => (pc.iceGatheringState === "complete" ? Promise.resolve() : new Promise(ok => { pc.addEventListener("icegatheringstatechange", () => pc.iceGatheringState === "complete" && ok()); setTimeout(ok, 2500); }));

/** Un capo del collegamento. suMessaggio(m), suStato("collegati" | "persi"). */
export class Coppia {
  constructor(suMessaggio, suStato) { Object.assign(this, { suMessaggio, suStato }); }
  #nuovo() {
    this.pc?.close(); const pc = this.pc = new RTCPeerConnection();
    // canali già concordati: così i due codici non devono descriverli
    this.sicuro = pc.createDataChannel("ordini", { negotiated: true, id: 1 }); this.veloce = pc.createDataChannel("vista", { negotiated: true, id: 2, ordered: false, maxRetransmits: 0 });
    for (const c of [this.sicuro, this.veloce]) c.onmessage = e => { if (pc === this.pc) this.suMessaggio(JSON.parse(e.data)); };
    this.sicuro.onopen = () => { if (pc === this.pc) { this.uniti = true; this.suStato("collegati"); } };
    pc.onconnectionstatechange = () => { if (pc !== this.pc || !["failed", "closed"].includes(pc.connectionState)) return; const era = this.uniti; this.uniti = false; if (era) this.suStato("persi"); else this.riprova?.(); };
    this.sicuro.onclose = () => { if (pc === this.pc && this.uniti) { this.uniti = false; this.suStato("persi"); } }; return pc;
  }
  /** Primo dispositivo: il testo del suo codice. */
  async invita() { const pc = this.#nuovo(); this.riprova = null; await pc.setLocalDescription(await pc.createOffer()); await raccolti(pc); return stringi(pc.localDescription.sdp); }
  /** Primo dispositivo: ha letto il codice del secondo. */
  async accetta(testo) { await this.pc.setRemoteDescription({ type: "answer", sdp: allarga(testo, "answer") }); }
  /** Secondo dispositivo: dal codice del primo ricava il suo. suCodice viene richiamata se bisogna mostrarne uno nuovo. */
  async rispondi(testo, suCodice) {
    const fai = async () => { const pc = this.#nuovo(); await pc.setRemoteDescription({ type: "offer", sdp: allarga(testo, "offer") }); await pc.setLocalDescription(await pc.createAnswer()); await raccolti(pc); suCodice(stringi(pc.localDescription.sdp)); };
    this.riprova = () => fai().catch(e => console.warn("abbinamento", e)); await fai();
  }
  manda(m) { if (this.sicuro?.readyState === "open") this.sicuro.send(JSON.stringify(m)); }
  /** Una vista: se la rete è lenta si perde, vale solo l'ultima. */
  vista(m) { if (this.veloce?.readyState === "open" && this.veloce.bufferedAmount < 8000) this.veloce.send(JSON.stringify(m)); }
  chiudi() { const pc = this.pc; this.pc = null; this.uniti = false; pc?.close(); }
}

/** Disegna un codice QR, nero su bianco con il suo margine: su sfondo scuro non si leggerebbe. */
export function disegnaCodice(tela, testo) {
  const q = qrcode(0, "L"); q.addData(testo, "Byte"); q.make(); const n = q.getModuleCount(), k = Math.max(4, Math.floor(720 / (n + 8))); tela.width = tela.height = k * (n + 8);
  const g = tela.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, tela.width, tela.height); g.fillStyle = "#000"; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + 4) * k, (y + 4) * k, k, k);
}
let lettore = null;
/** Cerca un codice nell'immagine della fotocamera. Restituisce il testo o null. */
export async function leggiCodice(video, tela) {
  lettore ??= new Promise((ok, no) => { const s = document.createElement("script"); s.src = new URL("librerie/jsQR.js", import.meta.url); s.onload = () => ok(window.jsQR); s.onerror = no; document.head.append(s); });
  const leggi = await lettore; if (video.readyState < 2) return null; const k = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight)), w = Math.round(video.videoWidth * k), h = Math.round(video.videoHeight * k); tela.width = w; tela.height = h;
  const g = tela.getContext("2d", { willReadFrequently: true }); g.drawImage(video, 0, 0, w, h); return leggi(g.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" })?.data || null;
}
