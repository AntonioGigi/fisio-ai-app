// La tua area: messaggio, esercizi, consigli, «Come va?», appuntamenti e documenti preparati dal fisioterapista in PhysioMind.
// Una cosa per schermata, scritte grandi e un solo pulsante bianco: la usano anche persone di 80 anni.
import { chiama, file, Fuori, sblocca } from "./dati.js";

const ROMA = "Europe/Rome", quando = (d, o) => new Intl.DateTimeFormat("it-IT", { timeZone: ROMA, ...o }).format(new Date(d));
const giornoIso = d => new Intl.DateTimeFormat("sv-SE", { timeZone: ROMA }).format(new Date(d)), maiuscola = t => t.charAt(0).toUpperCase() + t.slice(1);
const dataLunga = d => quando(d, { weekday: "long", day: "numeric", month: "long" }), oraBreve = d => quando(d, { hour: "2-digit", minute: "2-digit" }), corta = g => quando(g + "T12:00:00Z", { day: "numeric", month: "short" });
const lista = v => Array.isArray(v) ? v : [], https = u => typeof u === "string" && /^https:\/\/[^\s"<>]+$/.test(u) ? u : null, quanti = (n, uno, tanti) => n === 1 ? "1 " + uno : n + " " + tanti;
/** Crea un elemento. Il testo che arriva da PhysioMind entra sempre come testo, mai come HTML. */
function el(nome, dati = {}, ...dentro) { const x = document.createElement(nome); for (const [k, v] of Object.entries(dati)) if (v !== undefined && v !== null) k in x && k !== "list" ? x[k] = v : x.setAttribute(k, v); x.append(...dentro.flat().filter(v => v !== null && v !== undefined && v !== false)); return x; }
const T = { figura: '<circle cx="12" cy="4.6" r="2.4"/><path d="M12 8.5v6M5.5 10.5 12 9l6.5 1.5M12 14.5 8.5 21M12 14.5l3.5 6.5"/>', cuore: '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>', data: '<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4"/>', libro: '<path d="M12 6.5C10 5 7.5 4.5 4 4.5v13.5c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2V4.5c-3.5 0-6 .5-8 2zM12 6.5V20"/>', foglio: '<path d="M7 3.5h7l4 4V20.5H7zM14 3.5v4h4M10 12.5h5M10 16h5"/>', sale: '<path d="M4 18.5 9.5 12l3.5 3L20 6.5M15 6.5h5v5"/>', casa: '<path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 0 0-13 0c0 5 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.4"/>', indietro: '<path d="M14.5 5 8 12l6.5 7"/>', avanti: '<path d="M9.5 5 16 12l-6.5 7"/>', si: '<path d="M5 12.5l4.5 4.5L19 7.5"/>' };
const segno = n => { const s = el("span", { className: "a-segno" }); s.setAttribute("aria-hidden", "true"); s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${T[n]}</svg>`; return s; };
const bottone = (testo, fai, classe = "") => el("button", { type: "button", className: classe, onclick: fai, textContent: testo });
const titolo = (t, sotto) => [el("h1", { tabIndex: -1, textContent: t }), sotto && el("p", { className: "a-sotto", textContent: sotto })];
const avviso = (t, classe = "") => el("p", { className: "a-avviso " + classe, role: classe.includes("male") ? "alert" : "status", textContent: t });

function telefono(n) {
  if (!/^\+?[0-9 ]{6,20}$/.test(n || "")) return null; const cifre = n.replace(/\D/g, ""), conPrefisso = n.trim().startsWith("+") || cifre.startsWith("00"), puro = cifre.replace(/^00/, ""), tutto = conPrefisso ? puro : "39" + puro;
  return { tel: "tel:+" + tutto, wa: conPrefisso || puro.startsWith("3") ? "https://wa.me/" + tutto : null };
}
function contatti(s) {
  const t = telefono(s?.studio_phone); if (!t) return null;
  return el("div", { className: "a-riga" }, el("a", { className: "a-tasto", href: t.tel, textContent: "Chiama " + s.studio_phone }), t.wa && el("a", { className: "a-tasto", href: t.wa, target: "_blank", rel: "noopener noreferrer", textContent: "Scrivi su WhatsApp" }));
}
/** YouTube e Vimeo si vedono qui dentro, senza cookie; il resto si apre in un'altra pagina. */
function incorpora(u) {
  let x; try { x = new URL(https(u)); } catch { return null; } const h = x.hostname.replace(/^(www|m)\./, ""); let m;
  if (h === "youtu.be") m = x.pathname.slice(1).split("/")[0]; else if (/^youtube(-nocookie)?\.com$/.test(h)) m = x.searchParams.get("v") ?? x.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1];
  if (m) return "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(m); m = /(^|\.)vimeo\.com$/.test(h) && x.pathname.match(/(\d{6,})/)?.[1]; return m ? `https://player.vimeo.com/video/${m}?dnt=1` : null;
}
// ---- un appuntamento da mettere nel calendario del telefono (RFC 5545)
const icsOra = d => d.toISOString().replace(/[-:]|\.\d{3}/g, ""), icsTesto = t => t.replace(/([\\;,])/g, "\\$1").replace(/\r?\n/g, "\\n");
function piega(r) { const e = new TextEncoder(), l = []; let q = "", n = 0; for (const c of r) { const k = e.encode(c).length; if (n + k > (l.length ? 74 : 75)) { l.push(q); q = ""; n = 0; } q += c; n += k; } return [...l, q].join("\r\n "); }
export function calendario(a, studio, dove) {
  const da = new Date(a.starts_at), luogo = a.home ? "" : (dove || "").split(/\r?\n/).map(t => t.trim()).filter(Boolean).join(", ");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Motus Rx//Area pazienti//IT", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT", `UID:${a.id}@motusrx.it`, "DTSTAMP:" + icsOra(new Date()), "DTSTART:" + icsOra(da), "DTEND:" + icsOra(new Date(+da + (a.duration_minutes || 45) * 60000)),
    "SUMMARY:" + icsTesto(`Fisioterapia${a.home ? " a domicilio" : ""} – ${studio}`), luogo && "LOCATION:" + icsTesto(luogo), "END:VEVENT", "END:VCALENDAR"].filter(Boolean).map(piega).join("\r\n") + "\r\n";
}

const SENZA = {
  rete: ["Non riesco a leggere la tua area.", "Controlla internet e riprova. Gli esercizi con la fotocamera funzionano lo stesso."],
  expired: ["Questo link non è più valido.", "Chiedi allo studio di mandartene uno nuovo."],
  not_found: ["Questo link non funziona.", "Aprilo dal messaggio che ti è arrivato, oppure chiedi allo studio un link nuovo."],
  password: ["Serve la password.", "Chiudi e riapri «La tua area» per scriverla."],
  empty: ["Il programma non è ancora pronto.", "Riprova più tardi."], busy: ["Per oggi basta così.", "Ci sono state troppe richieste: riprova domani."],
};

let vestita = false, aperta = null;
const vesti = () => { if (vestita) return; vestita = true; document.head.append(el("link", { rel: "stylesheet", href: new URL("area.css", import.meta.url).href })); };

/** La password che il fisioterapista dà al paziente: una volta sola su ogni telefono. Vero se è entrato, falso se torna all'app senza scriverla. */
export function chiediPassword(studio) {
  vesti(); if (aperta) return Promise.resolve(false);
  return new Promise(fine => {
    const box = el("div", { id: "area", role: "dialog" }), campo = el("input", { type: "text", inputMode: "numeric", autocomplete: "off", autocapitalize: "off", spellcheck: false, maxLength: 80 }), esito = el("div"), entra = el("button", { type: "submit", className: "a-si", textContent: "Entra" });
    campo.id = "aPassword"; box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "Password"); campo.setAttribute("aria-describedby", "aEsito"); esito.id = "aEsito";
    const chiudi = v => { aperta = null; removeEventListener("keydown", tasti, true); box.remove(); fine(v); }, tasti = e => { if (e.key === "Escape") chiudi(false); if (e.key !== "Tab") e.stopPropagation(); };
    const dice = (t, chiama) => { esito.replaceChildren(...[avviso(t, "male"), chiama && contatti(studio)].filter(Boolean)); };
    const modulo = el("form", { onsubmit: async e => {
      e.preventDefault(); if (entra.ariaBusy === "true") return; if (!campo.value.trim()) { dice("Scrivi la password."); campo.focus(); return; }
      entra.ariaBusy = "true"; let r; try { r = await sblocca(campo.value); } catch (x) { console.warn("password", x.message); } entra.ariaBusy = "false"; if (!box.isConnected) return;
      if (["ok", "open"].includes(r?.status)) { chiudi(true); return; }
      if (!r) dice("Non riesco a controllare la password. Guarda se internet funziona e riprova.");
      else if (r.status === "wrong") { dice(`Password sbagliata. Controlla i numeri e riprova: ${r.left === 1 ? "hai ancora 1 tentativo" : `hai ancora ${r.left} tentativi`}.`); campo.focus(); campo.select(); }
      else if (r.status === "wait") dice(`Troppi tentativi. Riprova fra ${quanti(r.minutes, "minuto", "minuti")}, oppure chiama lo studio.`, true);
      else if (r.status === "blocked") dice("Troppi tentativi sbagliati. Chiedi allo studio una password nuova.", true);
      else dice("Questo link non è più valido. Chiedi allo studio di mandartene uno nuovo.", true);
    } }, el("label", { htmlFor: "aPassword", textContent: "Password" }), campo, esito, entra);
    box.append(el("header", {}, el("button", { type: "button", className: "a-indietro", onclick: () => chiudi(false) }, segno("indietro"), "Più tardi")), el("main", {}, titolo("Scrivi la tua password", "Te l'ha data il tuo fisioterapista. Su questo telefono la scrivi solo la prima volta."), modulo));
    document.body.append(box); addEventListener("keydown", tasti, true); aperta = () => chiudi(false); campo.focus();
  });
}
/** Tasto Indietro del telefono: prima torna alla schermata precedente dell'area, poi la chiude. Falso se l'area non è aperta. */
export const indietro = () => aperta ? (aperta(), true) : false;

/** area: vedi dati.js. inizia(): torna all'app e fa partire la seduta con la fotocamera. condividi(nome, testo, tipo): salva un file sul telefono. */
export function apri({ area, inizia, condividi, app }) {
  if (aperta) return;
  vesti();
  const box = el("div", { id: "area", role: "dialog" }), foglio = el("main"), barra = el("header"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "La tua area"); box.append(barra, foglio); document.body.append(box);
  let pagina = "casa", d = area.dati, documenti = null, vecchio = document.activeElement; const locali = { feel: {}, risposte: null, errore: {} };
  const chiudi = () => { aperta = null; removeEventListener("keydown", tasti); area.suCambio = null; box.remove(); vecchio?.focus?.(); };
  const torna = () => pagina === "casa" ? chiudi() : vai(pagina.startsWith("sposta:") ? "appuntamenti" : pagina.startsWith("leggi:") ? "consigli" : "casa");
  const tasti = e => { if (e.key === "Escape") { e.stopPropagation(); torna(); } else if (e.key === "Tab") { const l = [...box.querySelectorAll("button, a, input, textarea, iframe, video, summary")].filter(x => !x.disabled && x.offsetParent), a = l[0], z = l.at(-1); if (e.shiftKey && document.activeElement === a) { z.focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === z) { a.focus(); e.preventDefault(); } } else e.stopPropagation(); };
  addEventListener("keydown", tasti, true); aperta = torna;
  function vai(p) { pagina = p; disegna(); foglio.scrollTop = box.scrollTop = 0; foglio.querySelector("h1")?.focus({ preventScroll: true }); if (p === "casa") area.letto(); }
  /** Un'azione che va salvata da PhysioMind: il pulsante aspetta, e se non riesce lo dice lì sotto. */
  async function fai(b, nome, dati, dopo, chiave) {
    if (b.ariaBusy === "true") return; b.ariaBusy = "true"; delete locali.errore[chiave]; let ok = false; try { ok = await chiama(nome, dati) === true; } catch (e) { console.warn(nome, e.message); }
    if (!aperta) return; if (ok) { dopo(); disegna(); area.aggiorna(); } else { locali.errore[chiave] = true; disegna(); }
  }
  const errore = (chiave, t) => locali.errore[chiave] && avviso(t, "male");

  // ------------------------------------------------------------------ le schermate
  const riga = (icona, nome, sotto, p, nuovo) => el("button", { type: "button", className: "a-voce", onclick: () => vai(p) }, segno(icona), el("span", { className: "a-nome" }, el("b", { textContent: nome }), sotto && el("small", { textContent: sotto })), nuovo && el("i", { className: "a-nuovo", textContent: nuovo }), segno("avanti"));
  const esercizi = () => lista(d.content?.exercises).filter(e => typeof e?.key === "string" && typeof e?.name === "string"), fatto = e => lista(d.done_today).includes(e.key);
  const appuntamenti = () => lista(d.appointments).filter(a => a?.id && !isNaN(Date.parse(a.starts_at))), letture = () => lista(d.content?.reading).filter(r => r?.key && r?.title), letta = r => lista(d.read).includes(r.key);
  const traguardi = () => lista(d.content?.checkin?.activities).filter(a => typeof a === "string").map(nome => ({ nome, punti: lista(d.content?.goals).find(g => g?.name === nome)?.target ?? null }));

  const PAGINE = {
    casa() {
      const es = esercizi(), mancano = es.filter(e => !fatto(e)).length, app0 = appuntamenti()[0], daLeggere = letture().filter(r => !letta(r)).length, dolore = lista(d.pain_history).length > 1 || traguardi().length > 0;
      return [...titolo("La tua area"),
        area.messaggio && el("section", { className: "a-messaggio" }, el("h2", { textContent: "Dal tuo fisioterapista" }), el("p", { textContent: area.messaggio })),
        d.checkin_due === true && el("section", { className: "a-chiede" }, el("h2", { textContent: "Come va?" }), el("p", { textContent: "Due minuti per dirci come stai." }), bottone("Rispondi", () => vai("comeva"), "a-si")),
        el("nav", { "aria-label": "La tua area" },
          es.length > 0 && riga("figura", "I tuoi esercizi", mancano ? `${mancano === 1 ? "Ne resta" : "Ne restano"} ${mancano} su ${es.length} per oggi` : "Per oggi hai finito", "esercizi"),
          (app0 || null) && riga("data", "Appuntamenti", maiuscola(`${dataLunga(app0.starts_at)}, ${oraBreve(app0.starts_at)}`), "appuntamenti"),
          letture().length > 0 && riga("libro", "Consigli", daLeggere ? quanti(daLeggere, "da leggere", "da leggere") : "Li hai letti tutti", "consigli"),
          lista(documenti).length > 0 && riga("foglio", "Documenti", quanti(documenti.length, "documento", "documenti"), "documenti"),
          (dolore || lista(d.week_done).length > 0) && riga("sale", "I tuoi progressi", quanti(lista(d.week_done).length, "giorno di esercizi in una settimana", "giorni di esercizi in una settimana"), "progressi"),
          d.checkin_due !== true && riga("cuore", "Come va?", d.last_checkin_at ? "Ultima risposta: " + quando(d.last_checkin_at, { day: "numeric", month: "long" }) : "Raccontaci come stai", "comeva"),
          riga("casa", d.studio || "Lo studio", "Telefono e indirizzo", "studio")),
        el("p", { className: "a-nota", textContent: "Lo studio vede quando apri quest'area, le sedute che fai (solo i numeri, mai le immagini), i consigli che leggi e le tue risposte: serve a seguirti meglio. Il link è personale: non darlo ad altri." })];
    },
    esercizi() {
      const es = esercizi(), conCamera = es.filter(e => e.app), daSoli = es.filter(e => !e.app);
      return [...titolo("I tuoi esercizi"),
        conCamera.length > 0 && el("section", {}, el("h2", { textContent: "Con la fotocamera" }), el("p", { textContent: "L'app ti guarda, conta e ti corregge. Si segnano da soli." }), el("ul", { className: "a-lista" }, conCamera.map(scheda)), bottone(conCamera.every(fatto) ? "Ripeti la seduta" : "Inizia la seduta", () => { chiudi(); inizia(); }, "a-si")),
        daSoli.length > 0 && el("section", {}, el("h2", { textContent: conCamera.length ? "Gli altri, senza fotocamera" : "Per oggi" }), el("p", { textContent: "Quando hai finito, tocca «Fatto»." }), el("ul", { className: "a-lista" }, daSoli.map(scheda)))];
    },
    consigli: () => [...titolo("Consigli"), el("nav", { "aria-label": "Consigli" }, letture().map(r => riga("libro", r.title, letta(r) ? "Letto" : "Da leggere", "leggi:" + r.key)))],
    leggi(k) {
      const r = letture().find(x => x.key === k); if (!r) return PAGINE.consigli();
      if (!letta(r)) chiama("portal_track", { p_kind: "education_read", p_item: r.key, p_seconds: null }).then(ok => { if (ok) { d.read = [...lista(d.read), r.key]; } }, () => {});
      return [...titolo(r.title, r.summary), ...lista(r.paragraphs).map(t => el("p", { textContent: t })), lista(r.tips).length > 0 && el("section", { className: "a-messaggio" }, el("h2", { textContent: "Da ricordare" }), el("ul", { className: "a-punti" }, r.tips.map(t => el("li", { textContent: t }))))];
    },
    comeva() {
      if (locali.grazie) { locali.grazie = false; return [...titolo("Grazie!", "Abbiamo ricevuto le tue risposte."), bottone("Va bene", () => vai("casa"), "a-si")]; }
      const r = locali.risposte ??= { attivita: {} }, attivita = traguardi().map(t => t.nome);
      const punti = (domanda, sotto, val, metti) => el("fieldset", {}, el("legend", { textContent: domanda }), sotto && el("p", { textContent: sotto }), el("div", { className: "a-punteggio" }, Array.from({ length: 11 }, (_, n) => { const b = bottone(String(n), () => { const via = b.ariaPressed === "true"; metti(via ? undefined : n); for (const x of b.parentElement.children) x.ariaPressed = "false"; b.ariaPressed = String(!via); invia.disabled = vuoto(); }); b.ariaPressed = String(val === n); b.setAttribute("aria-label", n + " su 10"); return b; })));
      const vuoto = () => r.pain_now === undefined && r.pain_week === undefined && !r.trend && !Object.values(r.attivita).some(v => v !== undefined) && !r.note?.trim();
      const invia = bottone("Invia", () => fai(invia, "portal_submit_checkin", { p_answers: { pain_now: r.pain_now, pain_week: r.pain_week, trend: r.trend, note: r.note?.trim() || undefined, activities: attivita.filter(a => r.attivita[a] !== undefined).map(name => ({ name, score: r.attivita[name] })) } }, () => { locali.risposte = null; locali.grazie = true; d.checkin_due = false; }, "comeva"), "a-si"); invia.disabled = vuoto();
      const scelte = el("div", { className: "a-riga" }, [["better", "Meglio"], ["same", "Uguale"], ["worse", "Peggio"]].map(([k, t]) => { const b = bottone(t, () => { r.trend = r.trend === k ? undefined : k; for (const x of scelte.children) x.ariaPressed = String(x === b && !!r.trend); invia.disabled = vuoto(); }); b.ariaPressed = String(r.trend === k); return b; }));
      const nota = el("textarea", { rows: 3, maxLength: 500, value: r.note ?? "", oninput: () => { r.note = nota.value; invia.disabled = vuoto(); } }); nota.id = "aNota";
      return [...titolo("Come va?", "Rispondi a quello che vuoi. 0 è per niente, 10 è il massimo."), punti("Quanto dolore senti adesso?", "", r.pain_now, n => (r.pain_now = n)), punti("Quanto dolore al massimo negli ultimi 7 giorni?", "", r.pain_week, n => (r.pain_week = n)),
        el("fieldset", {}, el("legend", { textContent: "Rispetto all'ultima volta stai…" }), scelte), ...attivita.map(a => punti(`Quanto riesci a fare: «${a}»?`, "0 per niente, 10 come prima.", r.attivita[a], n => (r.attivita[a] = n))),
        el("label", { htmlFor: "aNota", textContent: "Vuoi dirci qualcosa? (facoltativo)" }), nota, errore("comeva", "Non inviato. Se oggi hai già risposto più volte riprova domani, altrimenti fra poco."), invia];
    },
    appuntamenti() {
      const chiesto = a => locali.chiesti?.[a.id] ?? a.request?.kind;
      return [...titolo("Appuntamenti"), el("ul", { className: "a-lista" }, appuntamenti().map(a => el("li", {}, el("h2", { textContent: maiuscola(dataLunga(a.starts_at)) }), el("p", { textContent: `Alle ${oraBreve(a.starts_at)}${a.home ? ", a casa tua" : ""}` }),
        chiesto(a) && avviso(`${chiesto(a) === "move" ? "Hai chiesto di spostarlo" : "Hai chiesto di annullarlo"}: ti ricontattiamo per confermare.`),
        el("div", { className: "a-riga" }, bottone("Metti nel calendario", () => condividi(`appuntamento-${giornoIso(a.starts_at)}.ics`, calendario(a, d.studio || "studio", d.studio_contact), "text/calendar")), !chiesto(a) && bottone("Sposta o annulla", () => vai("sposta:" + a.id))))))];
    },
    sposta(id) {
      const a = appuntamenti().find(x => x.id === id); if (!a) return PAGINE.appuntamenti();
      const nota = el("textarea", { rows: 3, maxLength: 500 }); nota.id = "aNota"; const manda = (b, k) => fai(b, "portal_request_change", { p_appointment_id: id, p_kind: k, p_note: nota.value.trim() || null }, () => { locali.chiesti = { ...locali.chiesti, [id]: k }; pagina = "appuntamenti"; }, "sposta");
      const b1 = bottone("Chiedi di spostarlo", () => manda(b1, "move"), "a-si"), b2 = bottone("Chiedi di annullarlo", () => manda(b2, "cancel"));
      return [...titolo("Che cosa vuoi chiedere?", maiuscola(`${dataLunga(a.starts_at)}, alle ${oraBreve(a.starts_at)}`)), el("label", { htmlFor: "aNota", textContent: "Vuoi aggiungere qualcosa? Per esempio i giorni che ti vanno meglio." }), nota, el("p", { textContent: "È solo una richiesta: l'appuntamento resta com'è finché non ti ricontattiamo." }), errore("sposta", "Richiesta non inviata. Riprova fra poco, oppure chiamaci."), b1, b2];
    },
    documenti: () => [...titolo("Documenti", "Quelli che lo studio ha condiviso con te."), el("ul", { className: "a-lista" }, lista(documenti).map(x => {
      const peso = x.size_bytes > 0 ? x.size_bytes < 1048576 ? Math.max(1, Math.round(x.size_bytes / 1024)) + " KB" : (x.size_bytes / 1048576).toFixed(1).replace(".", ",") + " MB" : "", tipo = x.mime_type === "application/pdf" ? "PDF" : x.mime_type?.startsWith("image/") ? "Immagine" : "Documento";
      const b = bottone("Scarica", async () => { if (b.ariaBusy === "true") return; b.ariaBusy = "true"; delete locali.errore[x.id]; try { location.assign(await file({ fileId: x.id })); b.ariaBusy = "false"; } catch { locali.errore[x.id] = true; if (aperta) disegna(); } }); b.setAttribute("aria-label", "Scarica " + x.title);
      return el("li", {}, el("h2", { textContent: x.title }), el("p", { textContent: [x.created_at && quando(x.created_at, { dateStyle: "medium" }), tipo, peso].filter(Boolean).join(", ") }), b, errore(x.id, "Il documento non si è scaricato. Riprova fra poco."));
    }))],
    progressi() {
      const fatti = lista(d.week_done), oggi = Date.parse(giornoIso(Date.now()) + "T12:00:00Z"), giorni = Array.from({ length: 7 }, (_, i) => new Date(oggi - (6 - i) * 86400000).toISOString().slice(0, 10)), n = giorni.filter(g => fatti.includes(g)).length;
      const dolore = lista(d.pain_history).filter(p => Number.isFinite(p?.pain_now)), storia = lista(d.activity_history);
      return [...titolo("I tuoi progressi"),
        el("section", {}, el("h2", { textContent: "Gli ultimi 7 giorni" }), el("p", { textContent: n === 0 ? "Puoi iniziare oggi: bastano pochi minuti." : n <= 2 ? "Hai iniziato: prova ad aggiungere un giorno." : n <= 4 ? "Stai andando bene: continua così." : "Ottima settimana: è la costanza che fa la differenza." }),
          el("ol", { className: "a-giorni" }, giorni.map(g => { const si = fatti.includes(g), x = el("li", {}, el("span", { textContent: quando(g + "T12:00:00Z", { weekday: "short" }).slice(0, 2) }), el("i", { className: si ? "si" : "" }, si && segno("si"))); x.setAttribute("aria-label", `${dataLunga(g + "T12:00:00Z")}: ${si ? "esercizi fatti" : "nessun esercizio"}`); return x; }))),
        dolore.length > 1 && el("section", {}, el("h2", { textContent: "Il dolore" }), el("p", { textContent: `Dal ${corta(dolore[0].day)} al ${corta(dolore.at(-1).day)} è passato da ${dolore[0].pain_now} a ${dolore.at(-1).pain_now} su 10.` }), grafico(dolore.map(p => p.pain_now))),
        traguardi().length > 0 && el("section", {}, el("h2", { textContent: "I tuoi obiettivi" }), traguardi().map(t => {
          const v = storia.map(p => lista(p?.activities).find(a => a?.name === t.nome)?.score).filter(Number.isFinite), a = v[0], z = v.at(-1), testo = !v.length ? "Lo vedrai dopo la prossima risposta a «Come va?»." : t.punti !== null && z >= t.punti ? `Traguardo raggiunto (${z} su 10): complimenti!` : v.length === 1 ? `Ultima risposta: ${z} su 10.` : z > a ? `Da ${a} a ${z} su 10: stai migliorando.` : z < a ? `Da ${a} a ${z} su 10: ne parliamo alla prossima visita.` : `${z} su 10, come all'inizio: ci vuole tempo.`;
          return el("div", { className: "a-obiettivo" }, el("b", { textContent: t.nome }), v.length > 0 && barra10(z, t.punti), el("p", { textContent: testo + (t.punti !== null && !(z >= t.punti) ? ` Il traguardo è ${t.punti}.` : "") }));
        }))];
    },
    studio: () => [...titolo(d.studio || "Lo studio"), d.studio_contact && el("p", { className: "a-indirizzo", textContent: d.studio_contact }), contatti(d) ?? el("p", { textContent: "Per qualsiasi domanda parlane con il tuo fisioterapista alla prossima visita." })],
  };
  function barra10(v, punti) { const b = el("div", { className: "a-barra" }, el("span")); b.setAttribute("aria-hidden", "true"); b.firstChild.style.width = Math.max(4, v * 10) + "%"; if (punti !== null) { const m = el("i"); m.style.left = punti * 10 + "%"; b.append(m); } return b; }
  function grafico(v) {
    const W = 320, H = 96, x = i => 8 + i * (W - 16) / Math.max(1, v.length - 1), y = n => 8 + (10 - n) * (H - 16) / 10, g = el("div", { className: "a-grafico" }); g.setAttribute("aria-hidden", "true");
    g.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><path d="M8 ${y(0)}H${W - 8}" class="base"/><polyline points="${v.map((n, i) => `${x(i)},${y(n)}`).join(" ")}"/>${v.map((n, i) => `<circle cx="${x(i)}" cy="${y(n)}" r="4.5"/>`).join("")}</svg>`; return g;
  }
  function scheda(e) {
    const si = fatto(e), sente = locali.feel[e.key] ?? d.feel_today?.[e.key] ?? null, livello = e.level?.total > 1 ? e.level : null, passi = lista(e.steps), li = el("li", { className: si ? "fatto" : "" });
    const testa = el("div", { className: "a-testa" }, el("h3", { textContent: e.name }), si && el("span", { className: "a-fatto" }, segno("si"), "Fatto"));
    const tacche = livello && el("p", { className: "a-livello" }, el("span", { "aria-hidden": "true" }, Array.from({ length: Math.min(8, livello.total) }, (_, i) => el("i", { className: i < livello.current ? "si" : "" }))), `Livello ${livello.current} di ${livello.total}`);
    const foto = https(e.image) && el("figure", {}, el("img", { src: e.image, alt: `Foto dell'esercizio «${e.name}»`, loading: "lazy", referrerPolicy: "no-referrer", onerror: ev => ev.target.closest("figure").remove() }), e.credit && el("figcaption", { textContent: e.credit }));
    li.append(...[testa, e.dose && el("p", { className: "a-dose", textContent: e.dose }), tacche, filmato(e), foto, e.notes && el("p", { textContent: e.notes }), passi.length > 0 && el("details", {}, el("summary", { textContent: "Come si fa" }), el("ol", { className: "a-punti" }, passi.map(t => el("li", { textContent: t }))), e.stop && el("p", {}, el("b", { textContent: "Quando fermarti: " }), e.stop))].filter(Boolean));
    if (e.app) return li;
    const b = bottone(si ? "Annulla «Fatto»" : "Fatto", () => fai(b, "portal_track", { p_kind: si ? "exercise_undo" : "exercise_done", p_item: e.key, p_seconds: null }, () => { d.done_today = si ? d.done_today.filter(k => k !== e.key) : [...lista(d.done_today), e.key]; }, e.key), si ? "a-poco" : ""); li.append(b); if (locali.errore[e.key]) li.append(errore(e.key, "Non salvato. Controlla internet e riprova."));
    if (si) {
      li.append(el("fieldset", {}, el("legend", { textContent: "Com'è andato?" }), el("div", { className: "a-quattro" }, [["easy", "Facile"], ["right", "Giusto"], ["hard", "Faticoso"], ["pain", "Mi ha fatto male"]].map(([k, t]) => { const x = bottone(t, () => fai(x, "portal_exercise_feel", { p_item: e.key, p_feel: sente === k ? null : k }, () => { locali.feel[e.key] = sente === k ? null : k; if (d.feel_today) delete d.feel_today[e.key]; }, "f" + e.key)); x.ariaPressed = String(sente === k); return x; }))));
      if (sente === "pain") li.append(el("div", { className: "a-messaggio" }, el("p", { textContent: "Per oggi fermati con questo esercizio e non forzare. Se non passa, chiamaci o scrivici: lo rivediamo insieme." }), contatti(d) ?? "")); if (locali.errore["f" + e.key]) li.append(errore("f" + e.key, "Risposta non salvata. Riprova."));
    }
    return li;
  }
  function filmato(e) {
    const dentro = !e.clip && incorpora(e.video); if (!e.clip && !https(e.video)) return null; if (!e.clip && !dentro) return el("a", { className: "a-tasto", href: e.video, target: "_blank", rel: "noopener noreferrer", textContent: "Guarda il video" });
    const posto = el("div"), nome = `Video dell'esercizio «${e.name}»`, b = bottone("Guarda il video", async () => {
      if (dentro) { posto.replaceChildren(el("iframe", { src: dentro, title: nome, allow: "fullscreen; picture-in-picture", allowFullscreen: true, referrerPolicy: "strict-origin-when-cross-origin" })); return; }
      if (b.ariaBusy === "true") return; b.ariaBusy = "true"; try { const v = el("video", { src: await file({ card: e.card }), controls: true, loop: true, playsInline: true, autoplay: true, muted: true }); v.setAttribute("aria-label", nome); posto.replaceChildren(v); } catch { b.ariaBusy = "false"; if (posto.children.length < 2) posto.append(avviso("Il video non si apre. Controlla internet e riprova.", "male")); }
    }); posto.append(b); return posto;
  }

  function disegna() {
    const inizio = pagina === "casa", fuori = !d || area.stato !== "open";
    barra.replaceChildren(el("button", { type: "button", className: "a-indietro", onclick: torna }, segno("indietro"), inizio ? "Torna all'app" : "Indietro"));
    if (fuori) { const [t, s] = SENZA[area.stato] ?? ["Un attimo…", ""]; foglio.replaceChildren(...[...titolo(t, s), ["expired", "not_found"].includes(area.stato) && contatti(area.studio), ["rete", "busy", "empty"].includes(area.stato) && bottone("Riprova", ricarica, "a-si")].filter(Boolean)); return; }
    const [nome, k] = pagina.split(/:(.*)/s); foglio.replaceChildren(...PAGINE[nome](k).filter(Boolean));
  }
  async function ricarica() { await area.aggiorna(); if (!aperta) return; d = area.dati; disegna(); foglio.querySelector("h1")?.focus({ preventScroll: true }); if (d) prendiDocumenti(); }
  const prendiDocumenti = () => chiama("get_portal_documents").then(r => { documenti = lista(r?.documents).filter(x => typeof x?.id === "string" && typeof x?.title === "string"); if (aperta && pagina === "casa" && documenti.length) disegna(); }, () => {});
  area.suCambio = () => { if (!aperta || area.dati === d) return; d = area.dati; if (["casa", "appuntamenti", "progressi"].includes(pagina) || !d) disegna(); };
  vai("casa"); if (!d || Date.now() - area.quando > 30000) ricarica(); else prendiDocumenti();
}
