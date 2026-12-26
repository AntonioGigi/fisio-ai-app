// L'ingresso del paziente nella seduta: una cosa per volta, scritta in grande e detta a voce. Pensato per chi ha 80 anni e non usa il computer.
/** Il dispositivo di chi sta entrando: cambia che cosa dirgli. */
export const DISPOSITIVO = /iPhone|iPad/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "iPhone" : /Android/i.test(navigator.userAgent) ? "Android" : "computer";
const linea = 'fill="none" stroke="#f4fbf8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"';
const omino = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="#9bf3d6" stroke-width="13" stroke-linecap="round"><circle cx="0" cy="0" r="13" fill="#9bf3d6" stroke="none"/><path d="M0 28v44M0 34l-20 30M0 34l20 30M0 72l-14 44M0 72l14 44"/></g>`;
const DISEGNI = {
  consenti: `<svg viewBox="0 0 320 178" aria-hidden="true"><rect x="30" y="12" width="260" height="126" rx="20" fill="#f4fbf8"/><rect x="54" y="34" width="150" height="10" rx="5" fill="#9a9aa2"/><rect x="54" y="54" width="110" height="10" rx="5" fill="#c4c4ca"/><rect x="52" y="86" width="92" height="36" rx="18" fill="#d9d9de"/><rect x="158" y="82" width="112" height="44" rx="22" fill="#0b57d0"/><text x="214" y="110" text-anchor="middle" font-size="18" font-weight="600" fill="#fff">Consenti</text><circle cx="214" cy="104" r="66" fill="none" stroke="#ff4a45" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round"/></svg>`,
  telefono: `<svg viewBox="0 0 320 170" aria-hidden="true"><path d="M20 150H300" ${linea}/><rect x="176" y="30" width="78" height="120" rx="8" fill="#35594f"/><path d="M126 148 L160 34" stroke="#f4fbf8" stroke-width="16" stroke-linecap="round"/><path d="M123 146 L156 36" stroke="#030d0b" stroke-width="5" stroke-linecap="round"/></svg>`,
  computer: `<svg viewBox="0 0 320 170" aria-hidden="true"><path d="M20 150H300" ${linea}/><rect x="90" y="24" width="140" height="94" rx="10" ${linea}/><path d="M70 146H250L232 122H88Z" fill="#35594f"/><circle cx="160" cy="36" r="4" fill="#9bf3d6"/></svg>`,
  passi: `<svg viewBox="0 0 320 170" aria-hidden="true"><path d="M14 154H306" ${linea}/><path d="M36 152V104" stroke="#f4fbf8" stroke-width="12" stroke-linecap="round"/>${omino(262, 34, 1)}<path d="M84 154h26M132 154h26M180 154h26" stroke="#9bf3d6" stroke-width="12" stroke-linecap="round"/><path d="M96 118H196m-18-14 18 14-18 14" stroke="#9bf3d6" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};
/** Che cosa fare se il permesso è stato negato: il browser non lo richiede più da solo. */
const SBLOCCA = {
  iPhone: "In alto o in basso, accanto all'indirizzo, tocca il simbolo della pagina. Poi «Impostazioni sito web» e metti «Consenti» a fotocamera e microfono.",
  Android: "In alto, a sinistra dell'indirizzo, tocca il simbolo. Poi «Autorizzazioni» e accendi fotocamera e microfono.",
  computer: "In alto, a sinistra dell'indirizzo, fai clic sul simbolo. Poi accendi fotocamera e microfono.",
};
/** Le schermate, uguali per il paziente e per il fisioterapista che lo aiuta. d: il dispositivo del paziente. */
const schermate = d => ({
  casa: { titolo: "Ciao! Che cosa facciamo?", testo: "", si: "Seduta con il fisioterapista" },
  codice: { titolo: "Incolla qui il tuo link.", testo: "È quello che ti ha mandato il fisioterapista.", si: "Continua" },
  ciao: { titolo: "Ciao! Il tuo fisioterapista ti aspetta qui.", testo: "Vi vedete e vi parlate. Ti guida lui.", si: "Comincia" },
  consenti: { n: 1, titolo: "Ora tocca «Consenti».", testo: "Serve per farti vedere e sentire. Non si registra niente.", si: "Va bene", disegno: "consenti" },
  bloccata: { n: 1, titolo: "La fotocamera è bloccata.", testo: SBLOCCA[d], si: "Riprova" },
  appoggia: { n: 2, titolo: d === "computer" ? "Gira lo schermo verso di te." : "Appoggia il telefono in piedi.", testo: d === "computer" ? "Lascia il computer sul tavolo." : "Su un tavolo, contro qualcosa che non scivola.", si: "Fatto", disegno: d === "computer" ? "computer" : "telefono" },
  passi: { n: 3, titolo: "Fai tre passi indietro.", testo: "Il fisioterapista ti dirà se va bene.", si: "Ho capito", disegno: "passi" },
});
const disegna = s => `${s.n ? `<p class="d-conta">${s.n} di 3</p>` : ""}${s.disegno ? DISEGNI[s.disegno] : ""}<h1 id="dT" tabindex="-1">${s.titolo}</h1>${s.testo ? `<p>${s.testo}</p>` : ""}`;

/** Per il fisioterapista al telefono con il paziente: dove è fermo, la schermata che ha davanti e che cosa dirgli. */
const AIUTO = {
  ciao: ["Ha aperto il link", "Tocca il pulsante bianco grande, «Comincia»."],
  consenti: ["Sta per dare il permesso", "Tocca il pulsante bianco, «Va bene». Poi si apre una finestrella: tocca «Consenti»."],
  permesso: ["Ha davanti la finestrella del permesso", { iPhone: "C'è una finestrella che chiede fotocamera e microfono. Tocca «Consenti».", Android: "C'è una finestrella che chiede fotocamera e microfono. Tocca «Quando usi l'app», oppure «Consenti». Può chiederlo due volte.", computer: "In alto a sinistra c'è una finestrella. Fai clic su «Consenti»." }],
  bloccata: ["Ha rifiutato il permesso", { iPhone: "Accanto all'indirizzo c'è un simbolo piccolo: toccalo. Poi «Impostazioni sito web», e su Fotocamera e Microfono scegli «Consenti». Alla fine tocca «Riprova».", Android: "In alto, a sinistra dell'indirizzo, c'è un simbolo: toccalo. Poi «Autorizzazioni», accendi fotocamera e microfono, torna indietro e tocca «Riprova».", computer: "In alto, a sinistra dell'indirizzo, fai clic sul simbolo e accendi fotocamera e microfono. Poi «Riprova»." }],
};
export function aiuto(passo, d) {
  const a = AIUTO[passo]; if (!a) return null; if (!SBLOCCA[d]) d = "Android"; const s = schermate(d)[passo === "permesso" ? "consenti" : passo];
  return { dove: a[0], digli: typeof a[1] === "string" ? a[1] : a[1][d], schermata: disegna({ ...s, n: 0 }).replace(/ id="dT" tabindex="-1"/, "") + `<span class="d-si">${s.si}</span>` };
}
export const FRASI_GUIDA = ["ciao", "consenti", "bloccata", "appoggia", "passi"].map(k => schermate(DISPOSITIVO)[k].titolo);

/** Il codice del paziente dentro un link, o scritto da solo; null se non c'è. */
export const codiceDa = t => t.match(/#(?:paziente|diretta)=([A-HJ-NP-Z2-9]{10})\b/)?.[1] || t.trim().toUpperCase().replace(/[\s-]/g, "").match(/^[A-HJ-NP-Z2-9]{10}$/)?.[0] || null;

/** Tasto Indietro dell'app Android (window.fisioBack): vero se c'era una schermata nostra da chiudere. */
export function indietro() {
  const no = [...document.querySelectorAll(".d-altre button")].at(-1); if (no?.textContent === "Non adesso") { no.click(); return true; }
  const casa = document.querySelector(".d-guida .d-si + .d-si"); if (casa) { casa.click(); return true; }
  const altro = document.querySelector("#diretta .d-altro"); if (altro) { if (!document.querySelector("#diretta.d-aperta")) altro.click(); return true; }   // in chiamata non si esce per sbaglio: si apre il menu con "Esci dalla seduta"
  return !!document.getElementById("diretta");
}

/** box: dove disegnare. parla(testo): voce. */
export class Guida {
  constructor(box, parla) { this.box = box; this.parla = parla; }
  /** Mostra una schermata e aspetta. Restituisce "si" oppure il nome di una scelta secondaria. */
  mostra(nome, altre = []) {
    const s = schermate(DISPOSITIVO)[nome]; this.box.hidden = false;
    this.box.innerHTML = `<div class="d-passo" role="dialog" aria-modal="true" aria-labelledby="dT">${disegna(s)}<button class="d-si">${s.si}</button><div class="d-altre"></div></div>`;
    this.box.querySelector("h1").focus(); this.box.scrollTop = 0; if (!["ciao", "casa", "codice"].includes(nome)) this.parla(s.titolo);   // la prima volta il browser non lascia parlare prima di un tocco
    return new Promise(ok => {
      this.box.querySelector(".d-si").onclick = () => ok("si");
      this.box.querySelector(".d-altre").append(...altre.map(([k, t]) => Object.assign(document.createElement("button"), { textContent: t, onclick: () => ok(k) })));
    });
  }
  /** La prima schermata del link del paziente: la diretta o i suoi esercizi. Restituisce "si", "figura" (senza farsi vedere) o "solo". */
  scegli() {
    const p = this.mostra("casa", [["figura", "Entra nella seduta senza farti vedere"]]), solo = Object.assign(document.createElement("button"), { className: "d-si", textContent: "I miei esercizi" });
    this.box.querySelector(".d-si").after(solo); return Promise.race([p, new Promise(ok => (solo.onclick = () => ok("solo")))]);
  }
  /** Il link incollato a mano, per chi ha installato l'app. Restituisce il codice, o null. */
  async chiedi() {
    const p = this.mostra("codice", [["no", "Non adesso"]]), campo = Object.assign(document.createElement("input"), { autocomplete: "off", autocapitalize: "characters", spellcheck: false }), avviso = document.createElement("p"); campo.setAttribute("aria-labelledby", "dT"); avviso.setAttribute("role", "alert"); this.box.querySelector(".d-si").before(campo, avviso); campo.focus();
    return new Promise(ok => {
      p.then(r => r === "no" && ok(null));
      this.box.querySelector(".d-si").onclick = () => { const c = codiceDa(campo.value); if (c) ok(c); else { avviso.textContent = "Questo link non è completo. Copialo tutto e riprova."; campo.focus(); } };
    });
  }
  chiudi() { this.box.hidden = true; this.box.replaceChildren(); }
}
