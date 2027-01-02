// Come corregge il fisioterapista: che cosa dice per primo quando gli errori sono più d'uno, e che cosa lascia passare.
// Si impara dalle sedute in archivio, tutto su questo computer. Vale solo dopo che lui l'ha confermato, e non tocca mai le correzioni di sicurezza (importanza 1).
const PROVE = 3;        // correzioni prima di fidarsi di un posto nell'ordine
const SUE = 2;          // le sedute di questo paziente contano il doppio delle altre

/**
 * sedute: tutte quelle in archivio, più quella in corso. regole: { esercizio: [{ key, text, priority }] }.
 * Restituisce { esercizio: { primi: [errori dal primo all'ultimo], lascia: [errori], prove: numero di correzioni } } per gli esercizi in cui c'è qualcosa da dire.
 */
export function impara(sedute, paziente, regole) {
  const tutto = {};
  for (const [id, r] of Object.entries(regole)) {
    const v = Object.fromEntries(r.map(x => [x.key, { priorita: x.priority ?? 9, corrette: 0, prima: 0, dopo: 0, lasciate: 0 }])); let prove = 0;
    for (const s of sedute) {
      if (s.tipo !== "diretta") continue; const peso = s.paziente === paziente ? SUE : 1, corretti = new Set();
      for (const c of s.correzioni) if (c.esercizio === id && v[c.errore]) {
        v[c.errore].corrette++; prove++; corretti.add(c.errore);
        for (const o of c.visti || []) if (o !== c.errore && v[o]) { v[c.errore].prima += peso; v[o].dopo += peso; }   // c'erano tutti e due: ha scelto questo
      }
      for (const l of s.lasciati || []) if (l.esercizio === id && v[l.errore] && !corretti.has(l.errore)) v[l.errore].lasciate++;
    }
    const e = Object.entries(v), posto = x => (x.prima + 1) / (x.prima + x.dopo + 2);
    const primi = e.filter(([, x]) => x.priorita > 1 && x.priorita < 9 && x.corrette >= PROVE).sort((a, b) => posto(b[1]) - posto(a[1]) || b[1].corrette - a[1].corrette).map(([k]) => k);
    const lascia = e.filter(([, x]) => x.priorita > 1 && x.priorita < 9 && !x.corrette && x.lasciate >= 2).map(([k]) => k);
    if (primi.length > 1 || lascia.length) tutto[id] = { primi: primi.length > 1 ? primi : [], lascia, prove };
  }
  return tutto;
}
/** Che cosa avrebbe detto per primo l'app, fra gli errori visti insieme: con l'ordine già confermato, se c'è. */
export function primoDellApp(visti, regole, abitudine) {
  const p = k => regole.find(r => r.key === k)?.priority ?? 9, primi = (abitudine?.primi || []).filter(k => p(k) > 1), ranghi = primi.map(p).sort((a, b) => a - b);
  const posto = k => { const i = primi.indexOf(k), n = i < 0 ? p(k) : ranghi[i]; return (abitudine?.lascia?.includes(k) && n > 1 ? Math.max(4, n) : n) * 100 + (i < 0 ? 99 : i); };
  return [...visti].sort((a, b) => posto(a) - posto(b))[0];
}
