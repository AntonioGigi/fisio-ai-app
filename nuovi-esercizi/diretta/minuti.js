// Quanto tempo il fisioterapista dedica a ogni paziente: la diretta e il lavoro sulla sua scheda. Si conta da solo e resta su questo computer.
// Serve a lui e alla parte manageriale della tesi: il risparmio va misurato, non stimato.
import * as archivio from "./archivio.js";

const FERMA = 120000, OGNI = 15000;   // dopo due minuti senza toccare niente la scheda non conta più
const oggi = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
let toccata = Date.now(), ultimo = Date.now(), visibile = !document.hidden, ora = null, coda = Promise.resolve();
for (const e of ["pointerdown", "pointermove", "keydown", "wheel", "scroll"]) addEventListener(e, () => (toccata = Date.now()), { passive: true, capture: true });

/** che(): che cosa si sta facendo adesso, { paziente, tipo: "diretta" | "scheda", seduta }, oppure null. La diretta conta anche a mani ferme, perché il paziente è lì. */
export function conta(che) {
  setInterval(() => {
    const t = Date.now(), passati = t - ultimo, c = che(), prima = visibile; ultimo = t; visibile = !document.hidden;
    const id = c && [c.paziente, oggi(), c.tipo, c.seduta || ""].join("|"); if (ora && ora.id !== id) { salva(ora); ora = null; } if (!c) return;
    if (c.tipo === "scheda" && !(prima && visibile && t - toccata < FERMA)) return;
    ora ??= { id, paziente: c.paziente, tipo: c.tipo, giorno: oggi(), ms: 0, salvato: t };
    ora.ms += Math.min(passati, 60000);   // se il computer ha dormito, quel tempo non è lavoro
    if (t - ora.salvato >= OGNI) { ora.salvato = t; salva(ora); }
  }, 1000);
}
function salva(o) {
  const ms = o.ms; o.ms = 0; if (!ms) return coda;
  return coda = coda.then(async () => { const c = (await archivio.tutte("minuti")).find(x => x.id === o.id) || { v: 1, id: o.id, paziente: o.paziente, tipo: o.tipo, giorno: o.giorno, quando: new Date().toISOString(), secondi: 0 }; c.secondi = Math.round((c.secondi + ms / 1000) * 10) / 10; await archivio.metti("minuti", c); }).catch(e => console.warn("minuti", e));
}
document.addEventListener("visibilitychange", () => { if (document.hidden && ora) salva(ora); });   // la pagina potrebbe chiudersi
/** Il paziente viene rimosso: il tempo che si stava contando si butta. */
export async function scorda() { ora = null; await coda; }
/** Tutti i tempi salvati, compreso quello che si sta contando. */
export async function tutti() { if (ora) salva(ora); await coda; return archivio.tutte("minuti"); }

/** Settimana (da lunedì) e mese in corso, in secondi, divisi per tipo. */
export function somma(l, adesso = new Date()) {
  const g = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, lunedi = g(new Date(adesso.getFullYear(), adesso.getMonth(), adesso.getDate() - (adesso.getDay() + 6) % 7)), mese = g(adesso).slice(0, 7), fino = g(adesso);
  const di = f => { const r = { diretta: 0, scheda: 0 }; for (const x of l) if (x.giorno <= fino && f(x)) r[x.tipo] += x.secondi; return { ...r, tutto: r.diretta + r.scheda }; }; return { settimana: di(x => x.giorno >= lunedi), mese: di(x => x.giorno.startsWith(mese)) };
}
export const inMinuti = s => s > 0 && s < 60 ? "meno di 1 minuto" : `${Math.round(s / 60)} minut${Math.round(s / 60) === 1 ? "o" : "i"}`;

/** La tabella per il foglio di calcolo, con il punto e virgola e la virgola decimale come vuole Excel in italiano. nomi: codice del paziente per ogni nome interno. */
export function tabella(l, nomi) {
  const campo = t => { t = String(t); if (/^[=+\-@\t]/.test(t)) t = "'" + t; return /[;"\n\r]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t; };
  return "\uFEFFcodice paziente;data;tipo;minuti\r\n" + [...l].sort((a, b) => a.giorno.localeCompare(b.giorno) || a.quando.localeCompare(b.quando)).map(x => [campo(nomi[x.paziente] ?? ""), x.giorno, x.tipo, (x.secondi / 60).toFixed(1).replace(".", ",")].join(";")).join("\r\n") + "\r\n";
}
