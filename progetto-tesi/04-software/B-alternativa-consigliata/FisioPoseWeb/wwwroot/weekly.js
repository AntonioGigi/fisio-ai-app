// Report settimanale per il paziente, uguale a quello della versione A (Core/WeeklyReport.cs):
// cosa ha fatto, cosa ha fatto bene, cosa migliorare (una o due cose, con la spiegazione della voce).
// Usa le sedute salvate su questo telefono. Nessuna dipendenza dal browser: si testa con node.
import { CUES } from "./coach.js";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const DAY = 86400000;
export const mondayOf = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return new Date(x - ((x.getDay() + 6) % 7) * DAY); };
const avg = xs => { const l = xs.filter(x => x.quality_mean != null && x.n_reps > 0); const n = l.reduce((a, x) => a + x.n_reps, 0);
  return n ? l.reduce((a, x) => a + x.quality_mean * x.n_reps, 0) / n : null; };
const lower = s => s.charAt(0).toLowerCase() + s.slice(1);

/** sessions: riepiloghi delle sedute (Session.summary()); weekStart: lunedì della settimana */
export function buildWeek(sessions, weekStart) {
  const start = mondayOf(weekStart), end = new Date(+start + 7 * DAY), prevStart = new Date(+start - 7 * DAY);
  const all = sessions.filter(s => s.n_reps > 0 && s.exercise !== "gait").map(s => ({ ...s, d: new Date(s.date) }));
  const week = all.filter(s => s.d >= start && s.d < end), prev = all.filter(s => s.d >= prevStart && s.d < start);
  const groups = {};
  for (const s of week) (groups[s.exercise] ||= []).push(s);
  const rows = Object.entries(groups).map(([id, g]) => {
    const errors = {};
    g.forEach(s => Object.entries(s.errors || {}).forEach(([k, v]) => (errors[k] = (errors[k] || 0) + v)));
    const reps = g.reduce((a, s) => a + s.n_reps, 0), correct = g.reduce((a, s) => a + s.n_correct, 0);
    const quality = avg(g), qualityPrev = avg(prev.filter(s => s.exercise === id)), pk = g.filter(s => s.peak_mean != null);
    return { id, name: g[0].exercise_label, sessions: g.length, reps, correct, correctPct: reps ? 100 * correct / reps : 0, quality, qualityPrev,
      trend: quality != null && qualityPrev != null ? quality - qualityPrev : null,
      peak: pk.length ? pk.reduce((a, s) => a + s.peak_mean, 0) / pk.length : null, target: g[0].target, errors };
  }).sort((a, b) => b.sessions - a.sessions || a.name.localeCompare(b.name));
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(+start + i * DAY), w = week.filter(s => s.d.toDateString() === d.toDateString());
    return { d, sessions: w.length, quality: avg(w) }; });
  const good = [];
  for (const r of rows) {
    if (r.trend >= 5) good.push(`${r.name}: la qualità è migliorata di ${Math.round(r.trend)} punti rispetto alla settimana scorsa.`);
    else if (r.correctPct >= 80) good.push(`${r.name}: ${Math.round(r.correctPct)}% delle ripetizioni eseguite bene.`);
  }
  if (!good.length && week.length) good.push(`Ti sei allenato ${week.length} ${week.length === 1 ? "volta" : "volte"} questa settimana: la costanza è la cosa più importante.`);
  const improve = rows.flatMap(r => Object.entries(r.errors).map(([key, count]) => ({ r, key, count })))
    .filter(x => x.count >= 2 && x.count >= 0.2 * x.r.reps)
    .sort((a, b) => (CUES[a.key]?.priority ?? 9) - (CUES[b.key]?.priority ?? 9) || b.count - a.count).slice(0, 2)
    .map(({ r, key, count }) => ({ title: `${r.name}: ${lower(CUES[key]?.say[0] ?? key)}`,
      text: `È successo in ${count} ripetizioni su ${r.reps}. ${CUES[key]?.explain ?? ""}`.trim(), what: lower(CUES[key]?.say[0] ?? key) }));
  const next = !week.length ? "Questa settimana non risultano sedute registrate. Ricomincia con calma, anche con poche ripetizioni: l'importante è riprendere."
    : improve.length ? `La prossima settimana concentrati su una cosa sola: ${improve[0].what}.`
    : "Continua così. Se gli esercizi ti sembrano facili, chiedi al fisioterapista di farti progredire.";
  return { start, end: new Date(+end - DAY), rows, days, sessions: week.length, good, improve, next };
}

export function weekHtml(w, patient) {
  const f = (d, o) => d.toLocaleDateString("it-IT", o), reps = w.rows.reduce((a, r) => a + r.reps, 0), ok = w.rows.reduce((a, r) => a + r.correct, 0);
  const q = w.rows.filter(r => r.quality != null && r.reps), qn = q.reduce((a, r) => a + r.reps, 0);
  const quality = qn ? q.reduce((a, r) => a + r.quality * r.reps, 0) / qn : null, max = Math.max(1, ...w.days.map(d => d.sessions));
  const bars = w.days.map(d => `<div class="day"><div class="lab">${d.sessions ? `${d.sessions}${d.quality != null ? " · " + Math.round(d.quality) : ""}` : ""}</div>` +
    `<div class="bar${d.sessions ? "" : " empty"}" style="height:${d.sessions ? Math.round(100 * d.sessions / max) : 3}px"></div><div class="dn">${esc(f(d.d, { weekday: "short", day: "numeric" }))}</div></div>`).join("");
  const trend = t => t == null ? "-" : t >= 3 ? `<span class="up">&#9650; +${Math.round(t)}</span>` : t <= -3 ? `<span class="down">&#9660; ${Math.round(t)}</span>` : "stabile";
  return `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Report settimanale</title><style>
body{font-family:system-ui,Segoe UI,Arial,sans-serif;color:#1d2b36;max-width:860px;margin:20px auto;padding:0 14px}h1{font-size:21px;margin:0 0 4px;color:#0b6e6e}
h2{font-size:16px;margin:20px 0 8px;color:#124e5c}.sub{color:#5b6b78}.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-top:14px}
.kpi{background:#e7f4f3;border-radius:10px;padding:10px 12px}.kpi b{display:block;font-size:22px;color:#0b5555}.days{display:flex;gap:8px;align-items:flex-end;height:150px}
.day{flex:1;text-align:center}.bar{background:#0b6e6e;border-radius:5px}.bar.empty{background:#dde3e8}.lab{font-size:12px;height:18px}.dn{font-size:12px;color:#5b6b78;margin-top:4px}
.box{border:1px solid #dde3e8;border-radius:10px;padding:10px 12px;margin-bottom:8px}.box b{color:#9a3b00}.next{background:#fff6e5;border-radius:10px;padding:12px;font-weight:600}
table{border-collapse:collapse;width:100%;font-size:14px}th,td{border-bottom:1px solid #dde3e8;padding:6px;text-align:left}th{color:#5b6b78}.up{color:#1f7a3a}.down{color:#b03a2e}
.foot{font-size:12px;color:#7a8794;margin-top:20px}</style></head><body>
<h1>Il tuo report della settimana</h1><div class="sub">Paziente: <b>${esc(patient || "-")}</b> · dal ${esc(f(w.start, { weekday: "long", day: "numeric", month: "long" }))} al ${esc(f(w.end, { weekday: "long", day: "numeric", month: "long", year: "numeric" }))}</div>
<div class="kpis"><div class="kpi"><b>${w.sessions}</b>sedute</div><div class="kpi"><b>${reps}</b>ripetizioni</div><div class="kpi"><b>${reps ? Math.round(100 * ok / reps) + "%" : "-"}</b>eseguite bene</div><div class="kpi"><b>${quality == null ? "-" : Math.round(quality)}</b>qualità media (0-100)</div></div>
<h2>Giorno per giorno</h2><div class="days">${bars}</div>
${w.good.length ? `<h2>Cosa hai fatto bene</h2><ul>${w.good.map(g => `<li>${esc(g)}</li>`).join("")}</ul>` : ""}
${w.improve.length ? `<h2>Cosa migliorare</h2>${w.improve.map(i => `<div class="box"><b>${esc(i.title)}</b><br>${esc(i.text)}</div>`).join("")}` : ""}
<h2>Per la prossima settimana</h2><div class="next">${esc(w.next)}</div>
${w.rows.length ? `<h2>Dettaglio per esercizio</h2><table><tr><th>Esercizio</th><th>Sedute</th><th>Ripetizioni</th><th>Eseguite bene</th><th>Qualità</th><th>Rispetto alla settimana scorsa</th><th>Ampiezza media</th></tr>${w.rows.map(r =>
  `<tr><td>${esc(r.name)}</td><td>${r.sessions}</td><td>${r.reps}</td><td>${Math.round(r.correctPct)}%</td><td>${r.quality == null ? "-" : Math.round(r.quality)}</td><td>${trend(r.trend)}</td><td>${r.peak == null ? "-" : Math.round(r.peak) + "°" + (r.target ? ` (obiettivo ${Math.round(r.target)}°)` : "")}</td></tr>`).join("")}</table>` : ""}
<div class="foot">Report generato automaticamente da Fisio AI con le sedute registrate dalla camera, da rivedere con il tuo fisioterapista. Le misure della camera sono indicative e non sostituiscono la visita. Fermati e contatta il fisioterapista se il dolore aumenta in modo netto, se compaiono formicolii, vertigini o affanno.</div></body></html>`;
}
