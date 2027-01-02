// Il filo fra l'app e PhysioMind: legge il programma del paziente e manda i numeri delle sedute. Mai immagini, video o audio.
// Il codice del link (64 cifre) sta dopo il # dell'indirizzo, quindi nessun server lo riceve con la pagina, e resta solo su questo dispositivo.
import { PHYSIOMIND } from "./config.js";

const POSTO = "fisio_prova_area", FILES = "fisio_prova_files";
const GIORNO = 86400000, due = n => String(n).padStart(2, "0");
/** Ora del dispositivo, senza fuso: la stessa forma con cui l'app segna le sedute. */
export const oraLocale = (d = new Date()) => `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}T${due(d.getHours())}:${due(d.getMinutes())}:${due(d.getSeconds())}`;
export const leggiCodice = (h = location.hash) => h.match(/^#area=([0-9a-f]{64})$/)?.[1] ?? null;
const impronta = t => { let a = 0x811c9dc5, b = 0; for (let i = 0; i < t.length; i++) { a = Math.imul(a ^ t.charCodeAt(i), 0x01000193) >>> 0; b = (Math.imul(b, 31) + t.charCodeAt(i)) >>> 0; } return a.toString(36) + b.toString(36); };

// ------------------------------------------------------------------ che cosa si ricorda su questo dispositivo
// { link: codice del link di PhysioMind, codice: quello che apre l'area (lo stesso, o quello ricevuto scrivendo la password), ref: di chi è il programma, da: da quando si mandano le sedute, inviate: { seduta: impronta }, visto: impronta del messaggio già letto }
export function ricordo() { try { return JSON.parse(localStorage.getItem(POSTO) || "null") ?? {}; } catch { return {}; } }
export function salva(r) { try { localStorage.setItem(POSTO, JSON.stringify(r)); } catch (e) { console.warn("area", e); } }

/**
 * Il programma è di una certa persona (ref). Se su questo dispositivo c'erano i dati di un'altra, si mettono da parte e si riprendono i suoi:
 * le sedute di uno non finiscono mai nella scheda dell'altro. Vero se i dati sono cambiati.
 */
export function persona(ref) {
  const r = ricordo(); if (!ref || r.ref === ref) return false;
  if (!r.ref) { salva({ ...r, ref, da: oraLocale() }); return false; }   // primo link su questo dispositivo: ciò che c'era resta, ma non si manda
  try {
    const ora = localStorage.getItem(FILES), suoi = localStorage.getItem(`${FILES}:${ref}`), { codice, link, ...mio } = r;
    if (ora) localStorage.setItem(`${FILES}:${r.ref}`, ora); localStorage.setItem(`${POSTO}:${r.ref}`, JSON.stringify(mio));
    if (suoi) localStorage.setItem(FILES, suoi); else localStorage.removeItem(FILES); localStorage.removeItem(`${FILES}:${ref}`);
    const suo = JSON.parse(localStorage.getItem(`${POSTO}:${ref}`) || "null") ?? { ref, da: oraLocale() }; localStorage.removeItem(`${POSTO}:${ref}`); salva({ ...suo, codice, link }); return true;
  } catch (e) { console.warn("cambio di persona", e); return false; }
}

// ------------------------------------------------------------------ PhysioMind
export class Fuori extends Error {}   // rete assente o servizio che non risponde
async function posta(via, corpo, limite = 12000) {
  if (!PHYSIOMIND.chiave) throw new Fuori("area spenta");
  const c = new AbortController(), t = setTimeout(() => c.abort(), limite);
  try {
    const r = await fetch(PHYSIOMIND.url + via, { method: "POST", headers: { apikey: PHYSIOMIND.chiave, "Content-Type": "application/json" }, body: JSON.stringify(corpo), signal: c.signal, referrerPolicy: "no-referrer", keepalive: via.includes("portal_app_session") });
    if (!r.ok) throw new Fuori("risposta " + r.status); return await r.json();
  } catch (e) { throw e instanceof Fuori ? e : new Fuori(e.name); } finally { clearTimeout(t); }
}
export const chiama = (nome, dati) => posta("/rest/v1/rpc/" + nome, { p_token: ricordo().codice, ...dati });
/** Tiene il codice del link appena aperto. Se è quello di prima, chi ha già scritto la password non la riscrive. */
export function prendiLink(c) { const r = ricordo(); if (c && c !== r.link && c !== r.codice) salva({ ...r, codice: c, link: c }); }
/** Il programma. Se la password è cambiata il codice di questo telefono non vale più: si torna al link, che la chiede. */
export async function leggiProgramma() {
  const p = await chiama("get_patient_app"), r = ricordo();
  if (p?.status !== "not_found" || !r.link || r.link === r.codice) return p;
  salva({ ...r, codice: r.link }); return chiama("get_patient_app");
}
/** Manda la password. { status: ok, wrong (left), wait (minutes), blocked, expired, not_found }. La password non si salva: resta il codice di questo telefono. */
export async function sblocca(password) {
  const r = ricordo(), link = r.link ?? r.codice, x = await posta("/rest/v1/rpc/portal_unlock", { p_token: link, p_password: password });
  if (x?.status === "ok" && /^[0-9a-f]{64}$/.test(x.key)) salva({ ...ricordo(), link, codice: x.key }); return x;
}
/** Un collegamento temporaneo a un documento o al video di un esercizio. */
export async function file(dati) {
  const { url } = await posta("/functions/v1/portal-file", { token: ricordo().codice, ...dati });
  if (typeof url !== "string" || !/^https:\/\//.test(url)) throw new Fuori("file"); return url;
}

// ------------------------------------------------------------------ dal programma di PhysioMind a quello dell'app
const testo = (v, n = 600) => typeof v === "string" ? v.trim().slice(0, n) : "", lista = v => Array.isArray(v) ? v : [], num = (v, d) => Number.isFinite(v) ? v : d;
/** Il programma nel formato di Plan (PatientData.cs). L'app ricontrolla i limiti da sé. */
export function programma(p) {
  const c = p.content ?? {}, a = c.app ?? {}, visti = new Set();
  return {
    formato: "fisio-programma", versione: 1, gestito: true, creato: p.published_at, giorni_settimana: num(a.days_per_week, 3), condizione: testo(a.condition) || "nessuna", soglia_dolore: num(a.pain_limit, 5),
    appoggio_vicino: a.support === true, precisione: testo(a.precision), eta: num(p.age, 0), traguardo: testo(lista(c.goals)[0]?.name, 80),
    // lo stesso movimento due volte nel programma si fa una volta sola: l'app conta i risultati per movimento
    esercizi: lista(c.exercises).map(e => e?.app).filter(e => typeof e?.id === "string" && !visti.has(e.id) && visti.add(e.id)).map(e => ({ id: e.id, serie: num(e.sets, 2), ripetizioni: num(e.reps, 8), lato: e.side ?? "B", obiettivo_gradi: num(e.target, 90), riposo_s: num(e.rest, 45) })),
  };
}

/** Tiene il programma aggiornato e manda le sedute. H: funzioni dell'app. suCambio(): è arrivato qualcosa di nuovo. */
export class Area {
  constructor({ H, ricorda, suPersona, suCambio }) { Object.assign(this, { H, ricorda, suPersona, suCambio, dati: null, stato: "vuoto", quando: 0 }); }
  get attiva() { return !!ricordo().codice; }
  /** Legge il programma. Restituisce lo stato: open, password, expired, not_found, empty, busy, rete. */
  async aggiorna(risposta) {
    let p; const chi = () => ricordo().link ?? ricordo().codice, prima = chi(); if (!prima) return this.stato = "vuoto";
    try { p = await (risposta ?? leggiProgramma()); } catch (e) { console.warn("area", e.message); this.segna(); return this.dati ? this.stato : (this.stato = "rete"); }
    if (prima !== chi()) return this.stato;   // intanto si è aperto un altro link
    this.stato = p?.status ?? "not_found"; this.quando = Date.now();
    if (this.stato !== "open") { if (this.stato !== "busy") this.dati = null; this.studio = p; this.segna(); return this.stato; }
    if (persona(p.ref)) { this.suPersona(); return this.stato; }
    this.dati = this.studio = p; if (p.live_room) this.ricorda(p.live_room);
    this.metti(); this.segna(); if (!this.aperto) { this.aperto = true; chiama("portal_track", { p_kind: "open", p_item: null, p_seconds: null }).catch(() => {}); } return this.stato;
  }
  /** Mette il programma nell'app; durante una seduta aspetta che finisca. */
  metti() { clearTimeout(this.poi); if (!this.dati) return; const r = this.H.AreaPlan(JSON.stringify(programma(this.dati))); if (r === "dopo") this.poi = setTimeout(() => this.metti(), 5000); if (r === "errore") console.warn("programma non letto"); }
  get messaggio() { return testo(this.dati?.content?.message, 1000); }
  get novita() { return this.stato === "open" && (!!this.messaggio && ricordo().visto !== impronta(this.messaggio) || this.dati?.checkin_due === true) || ["expired", "not_found", "password"].includes(this.stato); }
  segna() { this.H.AreaReady(this.attiva, this.novita); this.suCambio?.(); }
  letto() { if (this.messaggio) salva({ ...ricordo(), visto: impronta(this.messaggio) }); this.H.AreaReady(this.attiva, this.novita); }
  /** Manda le sedute nuove o cambiate. Quello che non parte resta qui e si riprova: la stessa seduta mandata due volte aggiorna la riga. */
  async invia() {
    const r = ricordo(); if (!r.codice || !r.ref || this.stato === "password" || this.invio || navigator.onLine === false || ["Prep", "Place", "Live", "Rest", "Commands"].includes(this.H.Where())) return;
    const limite = oraLocale(new Date(Date.now() - 80 * GIORNO)); let sedute = []; try { sedute = JSON.parse(this.H.Results(r.da > limite ? r.da : limite)); } catch (e) { console.warn("sedute", e); }
    this.invio = true; const fatte = {}; let mandate = 0;
    try {
      for (const s of sedute) {
        const i = impronta(JSON.stringify(s.data)), no = "no" + oraLocale().slice(0, 10) + i, prima = r.inviate?.[s.key]; fatte[s.key] = prima ?? "";
        if (prima === i || prima === no) continue;   // già mandata, o rifiutata oggi: si riprova domani
        const ok = await chiama("portal_app_session", { p_key: s.key, p_data: s.data }); fatte[s.key] = ok === true ? i : no; mandate++;
        const ora = ricordo(); if (ora.ref === r.ref) salva({ ...ora, inviate: { ...ora.inviate, [s.key]: fatte[s.key] } });
      }
      const ora = ricordo(); if (mandate && ora.ref === r.ref) { salva({ ...ora, inviate: fatte }); this.aggiorna(); }
    } catch (e) { console.warn("sedute da mandare", e.message); } finally { this.invio = false; }
  }
}
