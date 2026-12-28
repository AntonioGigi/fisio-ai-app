// Lato paziente della diretta. Manda al fisioterapista lo schermo dell'app durante l'esercizio e la fotocamera fra un esercizio e l'altro, se il paziente la mostra,
// e riporta le sue indicazioni. Non accende fotocamera né riconoscimento: così può stare anche dentro Fisio.
import { Diretta } from "./collegamento.js";
import { disegnaFigura, disegnaScheletro, disegnaIndicazione, misure, Conteggio, COLORI } from "./corpo.js";

export class SedutaPaziente {
  /** suCambio(stato) viene chiamata quando cambia qualcosa da mostrare; suAudio(traccia) quando arriva la voce del fisioterapista. */
  constructor({ codice, microfono, mostraVideo, durata = 12, dentroFisio = false, archivio = null, versione = "", ospite = false, suAvvia, suCambio, suVideo, suAudio, rete }) {
    this.durata = durata; this.dentroFisio = dentroFisio; this.archivio = archivio; this.versione = versione; this.note = null; this.ospite = ospite; this.suAvvia = suAvvia; this.voci = {};   // durata in secondi: un'indicazione dimenticata si spegne da sola
    this.s = { stato: "attesa", mostraVideo, microfono: !!microfono, esercizio: "squat", ripetizioni: 0, indicazione: null, messaggio: "", bene: false, fisioVideo: false, punto: null, registra: false };
    this.suCambio = suCambio; this.conta = new Conteggio("squat"); this.mic = microfono;
    // al fisioterapista arriva questa tela, non la fotocamera: a video spento le immagini non escono proprio dal dispositivo
    this.tela = document.createElement("canvas"); this.tela.width = 640; this.tela.height = 360; this.g = this.tela.getContext("2d", { alpha: false });
    this.g.fillStyle = COLORI.fondo; this.g.fillRect(0, 0, 640, 360);
    this.video = this.tela.captureStream(24).getVideoTracks()[0]; this.video.contentHint = "motion";
    const tracce = [this.video, microfono].filter(Boolean), quando = {
      suTraccia: t => (t.kind === "video" ? suVideo : suAudio)(t), suMessaggio: m => this.#comando(m),
      suStato: (x, perche) => { if (x === "dati") { this.#info(); if (this.regole) this.rete.manda(this.regole); } else { this.#cambia({ stato: x, perche, ...(x === "collegata" ? {} : { indicazione: null, messaggio: "" }) }); } } };
    if (rete) { this.rete = Object.assign(rete, quando); rete.pronto(tracce); }   // aperta già durante l'ingresso guidato
    else this.rete = new Diretta({ codice, ruolo: "paziente", tracce, ...quando });
  }
  /** note: l'archivio dell'app, { leggi(), salva(json), riepilogo() }. Si usa solo se il paziente ha firmato il consenso: lo dice il fisioterapista, che ce l'ha. */
  #attive(ricevuto) { const n = this.note.leggi(), h = n.messaggio; this.rete.manda({ t: "salva", ricevuto, messaggio: h ? { testo: h.testo, voce: !!h.voce } : null, attive: n.correzioni, obiettivo: n.obiettivo?.testo || "", tiene: !this.ospite }); }
  /** Dentro Fisio: gli errori che l'app sa riconoscere nell'esercizio appena cominciato. */
  errori(r) { this.regole = { t: "errori", r }; this.rete.manda(this.regole); }
  #cambia(d) { Object.assign(this.s, d); this.suCambio(this.s); }
  #info() { this.rete.manda({ t: "info", video: this.s.mostraVideo, microfono: this.s.microfono, fisio: this.dentroFisio, inEsercizio: this.inEsercizio !== false, ospite: this.ospite, chiamata: this.dentroFisio && this.s.mostraVideo, passo: this.a || "", versione: this.versione }); }
  /** A che punto è della guida iniziale: lo sa anche il fisioterapista, che può aiutare a voce. */
  passo(p) { this.a = p; this.#info(); }
  /** Dentro Fisio: il paziente è nell'esercizio, o fra un esercizio e l'altro (fotocamera spenta). */
  dove(inEsercizio) { if (inEsercizio === this.inEsercizio) return; this.inEsercizio = inEsercizio; if (!inEsercizio) this.#tela(null, null); this.#cambia({}); this.#info(); }
  /** Fra un esercizio e l'altro: solo l'immagine della fotocamera, come in una videochiamata, e solo se il paziente mostra il video. */
  chiamata(immagine, w, h) {
    if (this.s.stato !== "collegata" || !this.s.mostraVideo || this.inEsercizio !== false) return; const k = Math.min(1, 640 / Math.max(w, h)), W = Math.round(w * k / 2) * 2, H = Math.round(h * k / 2) * 2;
    if (this.tela.width !== W || this.tela.height !== H) { this.tela.width = W; this.tela.height = H; } this.#tela(immagine, null);
  }
  #comando(m) {
    if (m.t === "avvia") { this.suAvvia?.(String(m.id || "")); return; }
    if (m.t === "seduta") { this.note = m.salva && this.archivio || null; if (!this.note) return; this.#attive(); const r = this.note.riepilogo(); if (r) this.rete.manda({ t: "riepilogo", r }); return; }
    if (m.t === "registra") { if (!this.ospite) this.#cambia({ registra: !!m.si }); return; }
    if (m.t === "punto") { this.#cambia({ punto: { x: m.x, y: m.y } }); return; }
    if (m.t === "fisio") return this.#cambia({ fisioVideo: m.video });
    if (m.t === "voce") { if (this.note && (this.voci[m.id]?.length || 0) < 400000) this.voci[m.id] = (this.voci[m.id] || "") + m.d; return; }
    if (m.t === "correzioni") { if (!this.note) return; for (const c of m.aggiungi) c.audio = this.voci[c.id]; if (m.obiettivo) m.obiettivo.audio = this.voci.obiettivo; if (m.messaggio) m.messaggio.audio = this.voci.messaggio; this.voci = {}; this.note.salva({ aggiungi: m.aggiungi, togli: m.togli, obiettivo: m.obiettivo, messaggio: m.messaggio, ordine: m.ordine }); this.#attive(m.messaggio?.id); return; }
    if (m.t === "prova") { this.rete.manda({ t: "prova", date: m.date, id: m.id, ok: m.ok, fatto: !!this.note?.giudica?.(String(m.date), String(m.id), !!m.ok) }); return; }   // solo per il fisioterapista: al paziente non si mostra niente
    if (m.t === "giudizi") { if (!this.note || this.ospite) return; this.note.salva({ giudizi: m.l.map(x => x.g) }); this.rete.manda({ t: "imparato", id: m.l.map(x => x.id) }); return; }   // sì e no dati rivedendo i video
    if (m.t === "giudizio") { this.note?.salva({ giudizi: [m.g] }); return; }
    clearTimeout(this.fine);
    if (m.t === "indica") { this.#cambia({ indicazione: { parte: m.parte, freccia: m.freccia }, messaggio: m.testo || "", bene: false }); this.fine = setTimeout(() => this.#spegni(), this.durata * 1000); }
    if (m.t === "bene") { this.#cambia({ indicazione: null, messaggio: "Bene così", bene: true }); this.fine = setTimeout(() => this.#cambia({ messaggio: "", bene: false }), 3500); }
    if (m.t === "togli") this.#cambia({ indicazione: null, messaggio: "", bene: false });
    if (m.t === "esercizio" && !this.dentroFisio) { this.conta.cambia(m.id); this.#cambia({ esercizio: m.id, ripetizioni: 0 }); }
  }
  #spegni() { this.#cambia({ indicazione: null, messaggio: "" }); this.rete.manda({ t: "spenta" }); }
  /** Il paziente decide in ogni momento, anche a esercizio in corso. */
  mostra(si) { this.#cambia({ mostraVideo: si }); if (!si) { this.tela.width = Math.round(this.tela.width * 0.475) * 2; this.#tela(null, null); } this.#info(); }
  parla(si) { if (this.mic) this.mic.enabled = si; this.#cambia({ microfono: si && !!this.mic }); this.#info(); }

  /**
   * Lo schermo dell'app, appena disegnato: al fisioterapista arriva la stessa immagine, con la guida e la figura del paziente.
   * A video spento Fisio non ci disegna la fotocamera (Host.Blind), quindi l'immagine del paziente non c'è.
   */
  schermo(tela) {
    const t = performance.now(); if (this.s.stato !== "collegata" || this.inEsercizio === false || t - (this.mandata || 0) < 38) return; this.mandata = t;
    const k = Math.min(1, (this.s.mostraVideo ? 960 : 928) / Math.max(tela.width, tela.height)), W = Math.round(tela.width * k / 2) * 2, H = Math.round(tela.height * k / 2) * 2, g = this.g; if (this.tela.width !== W || this.tela.height !== H) { this.tela.width = W; this.tela.height = H; }
    g.drawImage(tela, 0, 0, W, H); if (this.s.indicazione && this.puntiSchermo) disegnaIndicazione(g, this.puntiSchermo.map(q => [q[0] * W, q[1] * H, q[2]]), this.s.indicazione, t / 1000);
  }
  /** La fotocamera senza niente sopra: esce solo durante gli esercizi, solo se il fisioterapista registra e il paziente mostra il video. */
  fotocamera(traccia) { this.rete.pulita(this.registrata = this.s.registra && this.s.stato === "collegata" && this.s.mostraVideo && this.inEsercizio !== false ? traccia || null : null); }
  /** Misure dell'app. punti: 17 [x, y, sicurezza] in frazioni dello schermo, o null. */
  daFisio(punti, d) {
    this.puntiSchermo = punti; if (this.s.stato !== "collegata") return; const { width: W, height: H } = this.tela;
    this.rete.punti({ t: "p", w: W, h: H, p: punti && punti.flatMap(q => [Math.round(q[0] * W), Math.round(q[1] * H), Math.round(q[2] * 100)]), m: Object.fromEntries(Object.entries(d.misure).filter(e => e[1] !== undefined).map(([a, b]) => [a, Math.round(b)])),
      q: this.registrata ? 1 : undefined, c: this.registrata ? d.camera : undefined, o: this.registrata ? d.ritardo : undefined, y: this.note ? d.dubbi : undefined, r: d.ripetizioni, u: d.picco || undefined, e: d.esercizio, l: d.lato, f: d.fase, k: d.errori, n: d.tentativi, z: d.erroriUltima, g: this.note ? d.angoli : undefined });
  }

  /**
   * Un'immagine analizzata, nella pagina minima senza Fisio. immagine: qualsiasi sorgente disegnabile, non specchiata, larga w e alta h; punti: 17 [x, y, sicurezza] in pixel, o null.
   * spazio: gli stessi in tre dimensioni. dati: se Fisio ha già misure e conteggio { misure, ripetizioni, esercizio, correzione, fase } si usano i suoi.
   */
  fotogramma(immagine, w, h, punti, spazio, dati) {
    if (dati?.esercizio && dati.esercizio !== this.s.esercizio) { this.conta.cambia(dati.esercizio); this.#cambia({ esercizio: dati.esercizio }); }
    const m = dati?.misure || misure(punti, spazio), v = this.conta.e.valore(m), finita = this.conta.aggiungi(v);
    if (dati?.ripetizioni !== undefined) { if (dati.ripetizioni !== this.s.ripetizioni) this.#cambia({ ripetizioni: dati.ripetizioni }); }
    else if (finita) this.#cambia({ ripetizioni: this.conta.fatte });
    if (this.s.stato !== "collegata") return;
    // a video spento la tela è un po' più piccola: il cambio di misura fa ripartire la compressione da zero e non restano tracce dell'immagine di prima
    const k = Math.min(1, (this.s.mostraVideo ? 640 : 608) / Math.max(w, h)), W = Math.round(w * k / 2) * 2, H = Math.round(h * k / 2) * 2;
    if (this.tela.width !== W || this.tela.height !== H) { this.tela.width = W; this.tela.height = H; }
    const p = punti?.map(q => [q[0] * k, q[1] * k, q[2]]) || null;
    this.#tela(this.s.mostraVideo ? immagine : null, p);
    this.rete.punti({ t: "p", w: W, h: H, p: p && p.flatMap(q => [Math.round(q[0]), Math.round(q[1]), Math.round(q[2] * 100)]), m: Object.fromEntries(Object.entries(m).filter(e => e[1] !== undefined).map(([a, b]) => [a, Math.round(b)])),
      r: this.s.ripetizioni, u: this.conta.ultima && Math.round(this.conta.ultima), c: dati?.correzione, e: dati?.esercizio, f: dati?.fase, k: dati?.errori, n: dati?.tentativi, z: dati?.erroriUltima, g: this.note ? dati?.angoli : undefined });
  }
  #tela(img, p) {
    const g = this.g, { width: W, height: H } = this.tela;
    if (img) g.drawImage(img, 0, 0, W, H); else { g.fillStyle = COLORI.fondo; g.fillRect(0, 0, W, H); if (p) disegnaFigura(g, p); }
    if (p) { disegnaScheletro(g, p); disegnaIndicazione(g, p, this.s.indicazione, performance.now() / 1000); }
  }
  chiudi() { clearTimeout(this.fine); this.rete.chiudi(); this.video.stop(); this.mic?.stop(); }
}
