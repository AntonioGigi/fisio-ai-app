// Report settimanale dell'app: stessi conti della versione A (FisioPoseYolo.Tests, sezione "report settimanale").
import assert from "node:assert/strict";
import { buildWeek, weekHtml, mondayOf } from "../wwwroot/weekly.js";

const S = (date, exercise, label, n_reps, n_correct, quality_mean, errors = {}) =>
  ({ date, exercise, exercise_label: label, n_reps, n_correct, quality_mean, peak_mean: 85, target: 90, errors, patient: "P002" });
const ss = [
  S("2026-12-08T10:00:00", "squat", "Squat", 10, 5, 60),
  S("2026-12-14T09:00:00", "squat", "Squat", 10, 6, 70, { valgus: 4 }),
  S("2026-12-16T09:00:00", "squat", "Squat", 10, 7, 74, { valgus: 3, too_fast: 1 }),
  S("2026-12-17T18:00:00", "sit_to_stand", "Alzarsi dalla sedia", 8, 8, 90),
  S("2026-12-22T09:00:00", "squat", "Squat", 10, 10, 95),
];
assert.equal(mondayOf(new Date(2026, 11, 20)).getDate(), 14);
const w = buildWeek(ss, new Date(2026, 11, 18));
const sq = w.rows.find(r => r.id === "squat");
assert.equal(w.sessions, 3); assert.equal(sq.reps, 20); assert.equal(sq.correct, 13);
assert.equal(Math.round(sq.trend), 12);
assert.ok(w.improve[0].title.includes("ginocchia") && w.improve[0].text.includes("7 ripetizioni su 20"));
assert.ok(w.good.some(g => g.includes("Alzarsi dalla sedia")) && w.good.some(g => g.includes("migliorata")));
const html = weekHtml(w, "P002");
assert.ok(html.includes("Il tuo report della settimana") && html.includes("Cosa migliorare"));
assert.ok(!weekHtml(w, "<b>x</b>").includes("<b>x</b>"), "testo del paziente sempre protetto");
assert.ok(buildWeek([], new Date()).next.includes("non risultano sedute"));
console.log("weekly.test.mjs: tutti i test superati");
