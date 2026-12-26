// L'ingresso del paziente nella seduta: una cosa per volta, scritta in grande e detta a voce. Pensato per chi ha 80 anni e non usa il computer.
const SCHERMO = /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "telefono" : "computer";
const linea = 'fill="none" stroke="#f5f5f7" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"';
const omino = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="#8af5cf" stroke-width="13" stroke-linecap="round"><circle cx="0" cy="0" r="13" fill="#8af5cf" stroke="none"/><path d="M0 28v44M0 34l-20 30M0 34l20 30M0 72l-14 44M0 72l14 44"/></g>`;
const DISEGNI = {
  consenti: `<svg viewBox="0 0 320 178" aria-hidden="true"><rect x="30" y="12" width="260" height="126" rx="20" fill="#f5f5f7"/><rect x="54" y="34" width="150" height="10" rx="5" fill="#9a9aa2"/><rect x="54" y="54" width="110" height="10" rx="5" fill="#c4c4ca"/><rect x="52" y="86" width="92" height="36" rx="18" fill="#d9d9de"/><rect x="158" y="82" width="112" height="44" rx="22" fill="#0b57d0"/><text x="214" y="110" text-anchor="middle" font-size="18" font-weight="600" fill="#fff">Consenti</text><circle cx="214" cy="104" r="66" fill="none" stroke="#ff5b38" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round"/></svg>`,
  appoggia: SCHERMO === "telefono"
    ? `<svg viewBox="0 0 320 170" aria-hidden="true"><path d="M20 150H300" ${linea}/><rect x="176" y="30" width="78" height="120" rx="8" fill="#48484e"/><path d="M126 148 L160 34" stroke="#f5f5f7" stroke-width="16" stroke-linecap="round"/><path d="M123 146 L156 36" stroke="#070708" stroke-width="5" stroke-linecap="round"/></svg>`
    : `<svg viewBox="0 0 320 170" aria-hidden="true"><path d="M20 150H300" ${linea}/><rect x="90" y="24" width="140" height="94" rx="10" ${linea}/><path d="M70 146H250L232 122H88Z" fill="#48484e"/><circle cx="160" cy="36" r="4" fill="#8af5cf"/></svg>`,
  passi: `<svg viewBox="0 0 320 170" aria-hidden="true"><path d="M14 154H306" ${linea}/><path d="M36 152V104" stroke="#f5f5f7" stroke-width="12" stroke-linecap="round"/>${omino(262, 34, 1)}<path d="M84 154h26M132 154h26M180 154h26" stroke="#8af5cf" stroke-width="12" stroke-linecap="round"/><path d="M96 118H196m-18-14 18 14-18 14" stroke="#8af5cf" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};
/** Che cosa fare se il permesso è stato negato: il browser non lo richiede più da solo. */
const SBLOCCA = /iPhone|iPad/i.test(navigator.userAgent) ? "In alto o in basso, accanto all'indirizzo, tocca il simbolo della pagina. Poi «Impostazioni sito web» e metti «Consenti» a fotocamera e microfono."
  : SCHERMO === "telefono" ? "In alto, a sinistra dell'indirizzo, tocca il simbolo. Poi «Autorizzazioni» e accendi fotocamera e microfono."
    : "In alto, a sinistra dell'indirizzo, fai clic sul simbolo. Poi accendi fotocamera e microfono.";

const SCHERMATE = {
  ciao: { titolo: "Ciao! Il tuo fisioterapista ti aspetta qui.", testo: "Vi vedete e vi parlate. Ti guida lui.", si: "Comincia" },
  consenti: { n: 1, titolo: "Ora tocca «Consenti».", testo: "Serve per farti vedere e sentire. Non si registra niente.", si: "Va bene", disegno: "consenti" },
  bloccata: { n: 1, titolo: "La fotocamera è bloccata.", testo: SBLOCCA, si: "Riprova" },
  appoggia: { n: 2, titolo: SCHERMO === "telefono" ? "Appoggia il telefono in piedi." : "Gira lo schermo verso di te.", testo: SCHERMO === "telefono" ? "Su un tavolo, contro qualcosa che non scivola." : "Lascia il computer sul tavolo.", si: "Fatto", disegno: "appoggia" },
  passi: { n: 3, titolo: "Fai tre passi indietro.", testo: "Il fisioterapista ti dirà se va bene.", si: "Ho capito", disegno: "passi" },
};
export const FRASI_GUIDA = Object.values(SCHERMATE).map(s => s.titolo);

/** box: dove disegnare. parla(testo): voce. */
export class Guida {
  constructor(box, parla) { this.box = box; this.parla = parla; }
  /** Mostra una schermata e aspetta. Restituisce "si" oppure il nome di una scelta secondaria. */
  mostra(nome, altre = []) {
    const s = SCHERMATE[nome]; this.box.hidden = false;
    this.box.innerHTML = `<div class="d-passo" role="dialog" aria-modal="true" aria-labelledby="dT">${s.n ? `<p class="d-conta">${s.n} di 3</p>` : ""}${s.disegno ? DISEGNI[s.disegno] : ""}<h1 id="dT" tabindex="-1">${s.titolo}</h1><p>${s.testo}</p><button class="d-si">${s.si}</button><div class="d-altre"></div></div>`;
    this.box.querySelector("h1").focus(); this.box.scrollTop = 0; if (nome !== "ciao") this.parla(s.titolo);   // la prima volta il browser non lascia parlare prima di un tocco
    return new Promise(ok => {
      this.box.querySelector(".d-si").onclick = () => ok("si");
      this.box.querySelector(".d-altre").append(...altre.map(([k, t]) => Object.assign(document.createElement("button"), { textContent: t, onclick: () => ok(k) })));
    });
  }
  chiudi() { this.box.hidden = true; this.box.replaceChildren(); }
}
