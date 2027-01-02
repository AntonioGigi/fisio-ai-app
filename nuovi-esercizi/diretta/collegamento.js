// Collega i due dispositivi. Il servizio (o, in prova, il browser stesso) serve solo a farli incontrare;
// video, voce e dati viaggiano poi cifrati con WebRTC, di solito direttamente fra i due.
import { SERVIZIO } from "./config.js";

export const locale = !SERVIZIO;
const LETTERE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function nuovoCodice() { return Array.from(crypto.getRandomValues(new Uint32Array(10)), n => LETTERE[n % LETTERE.length]).join(""); }
export const pulisciCodice = t => (t || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);

/** Messaggi fra i due prima che siano collegati. */
function incontro(codice, ruolo, chiave, biglietto, ricevi, stato) {
  if (locale) {
    const c = new BroadcastChannel("fisio-diretta-" + codice); c.onmessage = e => { if (e.data.da !== ruolo) ricevi(e.data.m); };
    queueMicrotask(() => stato("aperto")); return { manda: m => c.postMessage({ da: ruolo, m }), chiudi: () => c.close() };
  }
  const chi = nuovoCodice();   // riconosce questo dispositivo se la rete cade e rientra
  let ws, vivo = true, dentro = false, attesa = 1000, coda = [];
  const apri = () => {
    ws = new WebSocket(`${SERVIZIO.replace(/^http/, "ws")}/stanza/${codice}?ruolo=${ruolo}`); let ping;
    // la chiave del fisioterapista (o il biglietto di PhysioMind) viaggia nel primo messaggio, mai nell'indirizzo
    ws.onopen = () => { ws.send(JSON.stringify({ t: "entra", chi, chiave, biglietto })); ping = setInterval(() => ws.send("ping"), 30000); };
    ws.onmessage = e => { if (e.data === "pong") return; const m = JSON.parse(e.data); if (m.t === "entrato") { dentro = true; attesa = 1000; stato("aperto"); coda.splice(0).forEach(x => ws.send(x)); } else ricevi(m); };
    ws.onclose = e => { clearInterval(ping); if (!vivo) return; if (e.code >= 4000 && !(dentro && e.code === 4004)) {   // 4004: PhysioMind non risponde. Chi era già entrato riprova, come quando cade la rete
      vivo = false; stato("rifiutato", e.reason); return; } stato("chiuso"); setTimeout(apri, attesa); attesa = Math.min(15000, attesa * 2); };
  };
  apri();
  return { manda: m => { const s = JSON.stringify(m); if (ws.readyState === 1) ws.send(s); else coda.push(s); }, chiudi: () => { vivo = false; ws.close(); } };
}

/**
 * Un capo della diretta. ruolo: "fisio" o "paziente". tracce: MediaStreamTrack da mandare.
 * Il paziente dichiara di essere pronto (dopo aver scelto che cosa mostrare) e il fisioterapista apre il collegamento;
 * se la rete cade il paziente si dichiara pronto di nuovo e si riparte da capo.
 * passo: il paziente è ancora nell'ingresso guidato. Il fisioterapista sa solo a che punto è, per aiutarlo al telefono; si collega con pronto().
 */
export class Diretta {
  constructor({ codice, ruolo, chiave, biglietto, tracce, suTraccia, suMessaggio, suStato, passo = null }) {
    Object.assign(this, { ruolo, tracce, fermo: passo, suTraccia, suMessaggio, suStato }); this.n = 0; this.ice = locale ? [] : [{ urls: "stun:stun.cloudflare.com:3478" }]; this.chiusa = false;
    this.inc = incontro(codice, ruolo, chiave, biglietto, m => this.lavori = (this.lavori || Promise.resolve()).then(() => this.#ricevi(m)).catch(e => console.warn("diretta", e)), (s, perche) => {
      if (s === "aperto") { if (this.collegata) return; if (this.fermo) { this.#presente(); return; } this.suStato("attesa"); this.inc.manda({ t: ruolo === "fisio" ? "eccomi" : "pronto" }); }
      else if (!this.collegata) this.suStato(s, perche);
    });
  }
  #presente() { this.inc.manda({ t: "passo", ...this.fermo }); }
  /** A che punto è dell'ingresso guidato. */
  passo(p) { if (this.chiusa) return; this.fermo = p; this.#presente(); }
  /** Ingresso finito: ora ci si può collegare. */
  pronto(tracce) { this.fermo = null; this.tracce = tracce; this.suStato("attesa"); this.inc.manda({ t: "pronto" }); }
  async #ricevi(m) {
    if (this.chiusa) return;
    if (m.t === "ice") { this.ice = m.server; return; }
    if (m.t === "uscito") { this.#cade(); this.suStato("uscito"); return; }
    if (this.ruolo === "paziente") {
      if (m.t === "eccomi") this.fermo ? this.#presente() : this.inc.manda({ t: "pronto" });
      if (m.t === "offerta") {
        this.#nuovo(m.n); await this.pc.setRemoteDescription(m.sdp);
        for (const t of this.tracce) this.pc.addTrack(t, this.flusso);
        this.secondo = this.pc.getTransceivers().filter(x => x.receiver.track.kind === "video")[1] || null; if (this.secondo) { this.secondo.direction = "sendonly"; this.mandata = undefined; this.#pulita(); }
        await this.pc.setLocalDescription(); this.inc.manda({ t: "risposta", n: m.n, sdp: this.pc.localDescription.toJSON() }); await this.#candidati();
      }
    } else {
      if (m.t === "passo") { this.#cade(); this.suStato("passo", m); return; }
      if (m.t === "pronto") {
        this.#nuovo(++this.n);
        this.#canale(this.pc.createDataChannel("comandi")); this.#canale(this.pc.createDataChannel("punti", { ordered: false, maxRetransmits: 0 }));
        this.pc.addTransceiver("video", { direction: "recvonly" });
        for (const t of this.tracce) this.pc.addTrack(t, this.flusso);
        this.secondo = this.pc.addTransceiver("video", { direction: "recvonly" });   // la fotocamera pulita del paziente: resta vuota finché non si registra
        await this.pc.setLocalDescription(); this.inc.manda({ t: "offerta", n: this.n, sdp: this.pc.localDescription.toJSON() });
      }
      if (m.t === "risposta" && m.n === this.n) { await this.pc.setRemoteDescription(m.sdp); await this.#candidati(); }
    }
    if (m.t === "candidato" && m.n === this.n && this.pc) { if (this.pc.remoteDescription) await this.pc.addIceCandidate(m.c); else this.attesi.push(m.c); }
  }
  async #candidati() { for (const c of this.attesi.splice(0)) await this.pc.addIceCandidate(c); }
  #nuovo(n) {
    this.#cade(); this.n = n; this.attesi = []; this.canali = {}; this.flusso = new MediaStream();
    const pc = this.pc = new RTCPeerConnection({ iceServers: this.ice });
    pc.onicecandidate = e => { if (e.candidate) this.inc.manda({ t: "candidato", n, c: e.candidate.toJSON() }); };
    pc.ontrack = e => { if (e.transceiver === this.secondo) this.suPulita?.(e.track); else if (this.ruolo === "fisio" || e.track.kind === "audio" || e.transceiver.mid === pc.getTransceivers().find(x => x.receiver.track.kind === "video")?.mid) this.suTraccia(e.track); };
    pc.ondatachannel = e => this.#canale(e.channel);
    pc.onconnectionstatechange = () => {
      if (pc !== this.pc) return; clearTimeout(this.timer);
      if (pc.connectionState === "connected") { this.collegata = true; this.suStato("collegata"); }
      if (pc.connectionState === "disconnected") { this.suStato("incerta"); this.timer = setTimeout(() => this.#riprova(), 6000); }
      if (pc.connectionState === "failed") this.#riprova();
    };
  }
  #riprova() { this.#cade(); if (this.chiusa) return; this.suStato("attesa"); this.inc.manda({ t: this.ruolo === "fisio" ? "eccomi" : "pronto" }); }
  #cade() { clearTimeout(this.timer); this.collegata = false; const p = this.pc; this.pc = null; p?.close(); }
  #canale(c) { this.canali[c.label] = c; c.onmessage = e => this.suMessaggio(JSON.parse(e.data)); c.onopen = () => { if (c.label === "comandi") this.suStato("dati"); }; }
  /** Paziente: la fotocamera da registrare, null per non mandarla più. */
  pulita(traccia) { if (this.extra === traccia) return; this.extra = traccia; this.#pulita(); }
  #pulita() {
    const s = this.secondo?.sender, t = this.extra || null; if (!s || this.mandata === t) return; this.mandata = t;
    s.replaceTrack(t).then(() => { if (!t) return; const p = s.getParameters(), lato = Math.max(t.getSettings().width || 640, t.getSettings().height || 480); if (!p.encodings?.length) return; Object.assign(p.encodings[0], { maxBitrate: 900000, maxFramerate: 20, scaleResolutionDownBy: Math.max(1, lato / 640) }); return s.setParameters(p); }).catch(e => console.warn("fotocamera da registrare", e));
  }
  /** Messaggio che deve arrivare di sicuro. Restituisce false se non si è collegati. */
  manda(m) { const c = this.canali?.comandi; if (c?.readyState !== "open") return false; c.send(JSON.stringify(m)); return true; }
  /** Dati di un'immagine: se la rete è lenta si perdono, vale solo l'ultima. */
  punti(m) { const c = this.canali?.punti; if (c?.readyState === "open" && c.bufferedAmount < 4000) c.send(JSON.stringify(m)); }
  chiudi() { if (this.chiusa) return; this.chiusa = true; this.inc.manda({ t: "uscito" }); this.#cade(); setTimeout(() => this.inc.chiudi(), 200); }
}
