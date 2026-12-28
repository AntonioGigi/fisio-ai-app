// Archivio del fisioterapista su questo computer: pazienti, sedute e correzioni. Ogni voce è cifrata con una chiave che il browser non fa uscire.
// Le voci hanno già la forma con cui passeranno all'area pazienti di PhysioMind (vedi LEGGIMI): per spostarle basta il file di "Esporta".
const fatto = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const TAVOLE = ["voci", "pazienti", "sedute", "altro", "minuti", "filmati", "pezzi"];   // "altro" (la chiave del fisioterapista) non si esporta
let base;
async function apri() {
  return base ??= (async () => {
    const r = indexedDB.open("fisio-correzioni", 4); r.onupgradeneeded = () => { for (const t of ["chiave", ...TAVOLE]) if (!r.result.objectStoreNames.contains(t)) r.result.createObjectStore(t); };
    const db = await fatto(r); db.onversionchange = () => { db.close(); base = null; }; let k = await fatto(db.transaction("chiave").objectStore("chiave").get(1));
    if (!k) { k = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); await fatto(db.transaction("chiave", "readwrite").objectStore("chiave").put(k, 1)); navigator.storage?.persist?.(); }
    return { db, k };
  })();
}
export async function metti(tavola, c) {
  const { db, k } = await apri(), iv = crypto.getRandomValues(new Uint8Array(12)), dati = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, new TextEncoder().encode(JSON.stringify(c)));
  await fatto(db.transaction(tavola, "readwrite").objectStore(tavola).put({ iv, dati }, c.id));
}
export async function togli(tavola, id) { const { db } = await apri(); await fatto(db.transaction(tavola, "readwrite").objectStore(tavola).delete(id)); }
export async function tutte(tavola) {
  const { db, k } = await apri(), l = [];
  for (const v of await fatto(db.transaction(tavola).objectStore(tavola).getAll())) try { l.push(JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: v.iv }, k, v.dati)))); } catch (e) { console.warn("voce illeggibile", e); }
  return l.sort((a, b) => String(a.quando).localeCompare(String(b.quando)));
}
// i video stanno a pezzi, sempre cifrati: niente resta in chiaro sul disco
const chiavePezzo = (id, n) => `${id}|${typeof n === "number" ? String(n).padStart(6, "0") : n}`, tuttiDi = id => IDBKeyRange.bound(id + "|", id + "|\uffff");
export async function mettiPezzo(id, n, byte) { const { db, k } = await apri(), iv = crypto.getRandomValues(new Uint8Array(12)), dati = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, byte); await fatto(db.transaction("pezzi", "readwrite").objectStore("pezzi").put({ iv, dati }, chiavePezzo(id, n))); }
export async function pezzo(id, n) { const { db, k } = await apri(), v = await fatto(db.transaction("pezzi").objectStore("pezzi").get(chiavePezzo(id, n))); return v ? crypto.subtle.decrypt({ name: "AES-GCM", iv: v.iv }, k, v.dati) : null; }
/** I pezzi del video in ordine, senza i punti del corpo. */
export async function pezzi(id) { const { db } = await apri(), l = []; for (const c of await fatto(db.transaction("pezzi").objectStore("pezzi").getAllKeys(tuttiDi(id)))) if (/\|\d{6}$/.test(c)) l.push(await pezzo(id, +c.split("|")[1])); return l; }
export async function togliPezzi(id) { const { db } = await apri(); await fatto(db.transaction("pezzi", "readwrite").objectStore("pezzi").delete(tuttiDi(id))); }
export async function togliFilmato(id) { await togliPezzi(id); await togli("filmati", id); }
/** Il paziente se ne va: spariscono anche le sue sedute e le sue correzioni. */
export async function dimentica(id) { for (const f of await tutte("filmati")) if (f.paziente === id) await togliFilmato(f.id); for (const t of ["voci", "sedute", "minuti"]) for (const c of await tutte(t)) if (c.paziente === id) await togli(t, c.id); await togli("pazienti", id); }
export async function esporta() { return JSON.stringify({ formato: "fisio-archivio", versione: 1, creato: new Date().toISOString(), pazienti: await tutte("pazienti"), sedute: await tutte("sedute"), correzioni: await tutte("voci"), minuti: await tutte("minuti") }); }
/** Riporta un file esportato, per esempio su un computer nuovo. Quello che c'è già con lo stesso nome interno viene sostituito. */
export async function importa(testo) {
  const f = JSON.parse(testo); if (f.formato !== "fisio-archivio") throw new Error("formato"); let n = 0;
  for (const [t, l] of [["pazienti", f.pazienti], ["sedute", f.sedute], ["voci", f.correzioni], ["minuti", f.minuti]]) for (const c of l || []) if (typeof c?.id === "string") { await metti(t, c); if (t === "pazienti") n++; }
  return n;
}
export const nuovoId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, "0")).join("");
