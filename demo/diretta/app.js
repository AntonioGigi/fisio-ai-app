// La diretta dentro Fisio. main.js la carica solo se l'indirizzo porta il codice di una seduta; altrimenti l'app è quella di sempre.
import { SedutaPaziente } from "./paziente.js";
import { completa, PARTI } from "./corpo.js";

const DURATA = 5;   // secondi: quanto Fisio tiene accesa una parte (MarkS in AppLive.cs)
const STATI = { attesa: "Aspetto il fisioterapista", collegata: "In diretta", incerta: "Collegamento debole", chiuso: "Senza rete, riprovo", uscito: "Il fisioterapista è uscito" };
// nomi degli angoli in Fisio (Posed.Features)
const ANGOLI = { ginocchio: "knee_flex", anca: "hip_flex", spalla: "shoulder_abd" };

function misureDaFisio(v) {
  const m = {}; if (!v?.tracked) return m;
  for (const [k, n] of Object.entries(ANGOLI)) { m[k + "_s"] = v.angles[n + "_L"]; m[k + "_d"] = v.angles[n + "_R"]; }
  m.busto = v.angles.trunk_flex; m.principale = v.angle;
  if (v.exercise === "shoulder_abduction") m.spalla = m[v.side === "R" ? "spalla_d" : "spalla_s"];   // conta il braccio dell'esercizio, non il più alto
  return completa(m);
}

/**
 * codice: quello dell'invito. H: funzioni di Fisio. specchiato(): vero se il paziente si vede come allo specchio.
 * ospite: chi prova senza un programma. Gli esercizi li fa partire il fisioterapista e fra l'uno e l'altro resta la videochiamata a tutto schermo.
 * camera(acceso): la fotocamera di Fisio, per vedersi anche fuori dagli esercizi.
 */
export async function apri(codice, H, specchiato, ospite = false, camera = async () => null) {
  const stile = Object.assign(document.createElement("link"), { rel: "stylesheet", href: new URL("app.css", import.meta.url).href }); document.head.append(stile);
  const el = Object.assign(document.createElement("div"), { id: "diretta" });
  el.innerHTML = `<div class="d-invito" role="dialog" aria-modal="true" aria-labelledby="dT"><div>
      <h1 id="dT">${ospite ? "Prova la seduta in diretta" : "Oggi il fisioterapista è con te"}</h1><p>${ospite ? "Il fisioterapista ti vede, ti parla e fa partire gli esercizi. Tu devi solo entrare. Non serve registrarsi e su questo dispositivo non resta niente." : "Fai gli esercizi come sempre: ti vede, ti parla e ti accende sullo schermo la parte da correggere."}</p>
      <h2>Che cosa vuoi far vedere?</h2>
      <div class="d-scelte"><button data-modo="video">Il video e la figura<small>Ti vede come in una videochiamata.</small></button>
        <button data-modo="figura">Solo la figura<small>Vede una sagoma che si muove come te. Il tuo video non esce da questo dispositivo.</small></button></div>
      <label class="d-riepilogo" hidden><input type="checkbox" checked><span>Fagli vedere anche com'è andata nelle ultime due sedute<small>Esercizi, ripetizioni, errori, dolore e fatica.</small></span></label>
      <label class="d-riepilogo d-note" hidden><input type="checkbox"><span>Salva le correzioni che mi dà<small>Quando fai gli esercizi da solo, l'app te le ripete con la voce del fisioterapista. Restano le sue parole, su questo dispositivo, e il movimento della figura, sul suo computer. Il tuo video e la tua voce no.</small></span></label>
      <p class="d-tenue">Puoi cambiare idea in ogni momento. Il video e la tua voce non vengono registrati.</p>
      <button class="d-dopo" data-modo="">${ospite ? "Non adesso" : "Oggi faccio da solo"}</button></div></div>
    <div class="d-sala" hidden><p></p></div><video class="d-mio" playsinline autoplay muted hidden></video>
    <div class="d-barra" hidden><video class="d-faccia" playsinline autoplay muted hidden></video><button class="d-stato" aria-expanded="false"></button><button class="d-video"></button><button class="d-voce"></button><button class="d-esci">Chiudi la diretta</button></div><audio autoplay></audio>`;
  document.body.append(el);
  const $ = s => el.querySelector(s);
  // un'app più vecchia può non avere il riepilogo
  const riepilogo = JSON.parse(H.Recap?.() || "null"); $(".d-riepilogo").hidden = !riepilogo || ospite; $(".d-note").hidden = !H.KeepNotes || ospite;
  const modo = await new Promise(r => el.querySelectorAll("[data-modo]").forEach(b => (b.onclick = () => r(b.dataset.modo))));
  if (!modo) { if (ospite) location.reload(); el.remove(); stile.remove(); return null; }
  const manda = !ospite && $(".d-riepilogo input").checked, tieni = !ospite && $(".d-note input").checked; el.classList.toggle("d-ospite", ospite); $(".d-invito").remove(); H.Deaf?.(true);
  try { if (navigator.audioSession) navigator.audioSession.type = "play-and-record"; } catch {}   // su iPhone "playback" spegne il microfono
  const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(s => s.getAudioTracks()[0], () => null);

  let accesa = null, seduta, giro, regole = "";
  const cambia = s => {
    if (s.stato === "rifiutato") { chiudi(); H.Notice(s.perche || "Questo invito non è più valido. Chiedine uno nuovo al fisioterapista."); return; }
    H.Quiet(s.stato === "collegata");
    $(".d-stato").textContent = STATI[s.stato] || ""; $(".d-stato").dataset.viva = s.stato === "collegata";
    $(".d-video").textContent = s.mostraVideo ? "Nascondi il video" : "Mostra il video";
    $(".d-voce").textContent = s.microfono ? "Spegni il microfono" : "Accendi il microfono"; $(".d-voce").hidden = !mic;
    $(".d-faccia").hidden = s.stato !== "collegata" || !s.fisioVideo;
    $(".d-sala p").textContent = s.stato === "collegata" ? (s.fisioVideo ? "" : "Il fisioterapista ti sente. Il suo video è spento.") : s.stato === "attesa" ? "Aspetto il fisioterapista. Appena entra lo vedi qui." : STATI[s.stato] || "";
    const ind = s.indicazione, chiave = ind || s.messaggio ? JSON.stringify([ind, s.messaggio]) : null;
    if (chiave === accesa) return; accesa = chiave;
    if (!ind) { H.Mark(-1, ""); if (s.bene) H.Notice("Bene così"); return; }
    // la freccia diventa un segno accanto alla frase, girato se il paziente si vede allo specchio
    let f = ""; if (ind.freccia) { const [dx, dy] = [specchiato() ? -ind.freccia[0] : ind.freccia[0], ind.freccia[1]]; f = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "→" : "←") : dy > 0 ? "↓" : "↑"; }
    H.Mark(PARTI[ind.parte].segmento, [f, s.messaggio || (f && PARTI[ind.parte].nome)].filter(Boolean).join(" "));
  };
  seduta = new SedutaPaziente({ codice, microfono: mic, mostraVideo: modo === "video", durata: DURATA, dentroFisio: true, ospite, suAvvia: id => H.Launch(id), riepilogo: manda ? riepilogo : null, note: tieni ? { leggi: () => JSON.parse(H.KeepNotes()), salva: m => { const n = H.TakeNotes(JSON.stringify(m)); if (n) H.Notice(n === 1 ? "Il fisioterapista ti ha lasciato una correzione" : `Il fisioterapista ti ha lasciato ${n} correzioni`); } } : null, suCambio: cambia,
    suVideo: t => ($(".d-faccia").srcObject = new MediaStream([t])), suAudio: t => { const a = $("audio"); a.srcObject = new MediaStream([t]); a.play().catch(() => {}); } });
  // se il browser non fa partire la voce da sola (capita su iPhone), parte al primo tocco
  addEventListener("pointerdown", sblocca); function sblocca() { const a = el.querySelector("audio"); if (a?.srcObject && a.paused) a.play().catch(() => {}); }
  $(".d-barra").hidden = false; cambia(seduta.s);
  $(".d-video").onclick = () => seduta.mostra(!seduta.s.mostraVideo);
  $(".d-voce").onclick = () => seduta.parla(!seduta.s.microfono);
  $(".d-esci").onclick = chiudi;
  // sugli schermi stretti i comandi stanno chiusi sotto lo stato, per lasciare libera la persona
  $(".d-stato").onclick = () => { const a = el.classList.toggle("d-aperta"); $(".d-stato").setAttribute("aria-expanded", a); };
  let live = true, vuole = null, cam = null;
  giro = setInterval(() => {
    if (H.Where() === "Live" !== live) { live = !live; el.classList.toggle("d-fuori", !live); $(".d-sala").hidden = !ospite || live; seduta.dove(live); }
    // la fotocamera della chiamata: l'ospite si vede già mentre aspetta, il paziente solo quando il fisioterapista è entrato
    const v = seduta.s.mostraVideo && (ospite || seduta.s.stato === "collegata"); if (v !== vuole) { vuole = v; camera(v).then(c => { if (vuole === v) { cam = c; $(".d-mio").srcObject = ospite && c ? c.srcObject : null; } }, e => { console.warn("fotocamera", e); if (ospite) H.Notice("Senza il permesso per la fotocamera il fisioterapista ti sente soltanto."); }); }
    if (cam && ospite && $(".d-mio").srcObject !== cam.srcObject) $(".d-mio").srcObject = cam.srcObject;
    $(".d-mio").hidden = !ospite || !cam || live;
  }, 250);
  const immagini = setInterval(() => { if (cam && !live && cam.readyState >= 2) seduta?.chiamata(cam, cam.videoWidth, cam.videoHeight); }, 50);
  addEventListener("pagehide", chiudi);
  function chiudi() {
    if (!seduta) return; const s = seduta; seduta = null; clearInterval(giro); clearInterval(immagini); camera(false); removeEventListener("pointerdown", sblocca); s.chiudi(); H.Quiet(false); H.Deaf?.(false); H.Mark(-1, ""); el.remove(); stile.remove();
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {}
    if (ospite) setTimeout(() => location.reload(), 300);   // si torna all'app normale, senza tracce della prova
  }
  /** Chiamata da main.js dopo ogni immagine analizzata. punti: 17 x (x, y, sicurezza) in fila, vuoto se non si vede nessuno. */
  return (immagine, w, h, punti) => {
    if (!seduta) return; const t = H.Live(), v = t ? JSON.parse(t) : null;
    if (tieni && v && v.exercise + v.side !== regole) { regole = v.exercise + v.side; seduta.errori(JSON.parse(H.Rules())); }
    seduta.fotogramma(immagine, w, h, punti.length ? Array.from({ length: 17 }, (_, i) => punti.slice(3 * i, 3 * i + 3)) : null, null, { misure: misureDaFisio(v), ripetizioni: v?.reps ?? seduta.s.ripetizioni, esercizio: v?.exercise, correzione: v?.fix || undefined, fase: v?.stage, errori: v?.errors, tentativi: v?.tries, erroriUltima: v?.repErrors, angoli: v?.angles });
  };
}
