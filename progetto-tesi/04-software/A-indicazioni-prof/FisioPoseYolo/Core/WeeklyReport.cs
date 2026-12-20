using System.Globalization;
using System.Net;
using System.Text;

namespace FisioPoseYolo.Core;

/// <summary>
/// Report settimanale per il paziente (richiesto dal prof): cosa ha fatto, cosa ha fatto bene, cosa migliorare,
/// a partire dalle sedute registrate con la webcam (versione A e app del telefono, archivio comune).
/// Linguaggio semplice, una o due cose da migliorare alla volta (come la voce durante l'esercizio).
/// Il report è una bozza che il fisioterapista rivede prima di consegnarla.
/// </summary>
public static class WeeklyReport
{
    /// <summary>Riga del report: un esercizio nella settimana.</summary>
    public sealed record Row(string ExerciseId, string Name, int Sessions, int? Planned, int Reps, int Correct, double? Quality,
        double? QualityPrev, double? Peak, double? Target, IReadOnlyDictionary<string, int> Errors)
    {
        public double CorrectPct => Reps == 0 ? 0 : 100.0 * Correct / Reps;
        public double? Trend => Quality is { } q && QualityPrev is { } p ? q - p : null;
    }

    public sealed record Data(DateTime WeekStart, DateTime WeekEnd, IReadOnlyList<Row> Rows, IReadOnlyList<(DateTime Day, int Sessions, double? Quality)> Days,
        int Sessions, int? Planned, IReadOnlyList<string> Good, IReadOnlyList<(string Title, string Text)> Improve, string NextWeek);

    /// <summary>Lunedì della settimana che contiene `day`.</summary>
    public static DateTime MondayOf(DateTime day) => day.Date.AddDays(-(((int)day.DayOfWeek + 6) % 7));

    /// <param name="sessions">tutte le sedute del paziente</param>
    /// <param name="program">programma assegnato (per sapere quante sedute erano previste), può essere vuoto</param>
    /// <param name="trackingOf">da id del catalogo a id dell'esercizio riconosciuto dalla webcam (null se non lo è)</param>
    public static Data Build(IEnumerable<SessionSummary> sessions, DateTime weekStart, IEnumerable<Assignment>? program = null,
        Func<string, string?>? trackingOf = null)
    {
        weekStart = weekStart.Date;
        var weekEnd = weekStart.AddDays(7);
        var all = sessions.Where(s => s.Reps > 0).ToList();
        var week = all.Where(s => s.Date >= weekStart && s.Date < weekEnd).ToList();
        var prev = all.Where(s => s.Date >= weekStart.AddDays(-7) && s.Date < weekStart).ToList();

        // sedute previste per esercizio riconosciuto: volte a settimana del programma attivo
        var planned = new Dictionary<string, int>();
        foreach (var a in program ?? [])
        {
            if (!a.Active || a.Start.Date >= weekEnd) continue;
            var id = trackingOf?.Invoke(a.ExerciseId);
            if (id is not null) planned[id] = planned.GetValueOrDefault(id) + Math.Max(1, a.TimesPerWeek);
        }

        static string Key(SessionSummary s) => s.ExerciseId.Length > 0 ? s.ExerciseId : s.Exercise;
        static double? Avg(IEnumerable<SessionSummary> xs)
        {
            // media pesata sulle ripetizioni: una seduta da 2 ripetizioni conta meno di una da 15
            var l = xs.Where(x => x.Quality is not null && x.Reps > 0).ToList();
            return l.Count == 0 ? null : l.Sum(x => x.Quality!.Value * x.Reps) / l.Sum(x => x.Reps);
        }

        var rows = new List<Row>();
        foreach (var g in week.GroupBy(Key))
        {
            var errs = new Dictionary<string, int>();
            foreach (var s in g) foreach (var (k, v) in s.Errors) errs[k] = errs.GetValueOrDefault(k) + v;
            var pk = g.Where(x => x.Peak is not null).ToList();
            rows.Add(new Row(g.Key, g.First().Exercise, g.Count(), planned.TryGetValue(g.Key, out var pl) ? pl : null,
                g.Sum(x => x.Reps), g.Sum(x => x.Correct), Avg(g), Avg(prev.Where(x => Key(x) == g.Key)),
                pk.Count == 0 ? null : pk.Average(x => x.Peak!.Value), g.First().Target, errs));
        }
        // esercizi previsti ma mai fatti
        foreach (var (id, n) in planned.Where(p => rows.All(r => r.ExerciseId != p.Key)))
            rows.Add(new Row(id, Exercises.All.FirstOrDefault(e => e.Id == id)?.Label ?? id, 0, n, 0, 0, null, null, null, null, new Dictionary<string, int>()));
        rows = rows.OrderByDescending(r => r.Sessions).ThenBy(r => r.Name).ToList();

        var days = Enumerable.Range(0, 7).Select(i => weekStart.AddDays(i))
            .Select(d => (d, week.Count(s => s.Date.Date == d), Avg(week.Where(s => s.Date.Date == d)))).ToList();

        // cosa è andato bene
        var good = new List<string>();
        foreach (var r in rows.Where(r => r.Reps > 0))
        {
            if (r.Trend is >= 5) good.Add($"{r.Name}: la qualità è migliorata di {r.Trend:0} punti rispetto alla settimana scorsa.");
            else if (r.CorrectPct >= 80) good.Add($"{r.Name}: {r.CorrectPct:0}% delle ripetizioni eseguite bene.");
            if (r.Planned is { } p && r.Sessions >= p) good.Add($"{r.Name}: hai fatto tutte le sedute previste ({r.Sessions} su {p}).");
        }
        int totalPlanned = planned.Values.Sum(), done = week.Count;
        if (good.Count == 0 && done > 0) good.Add($"Ti sei allenato {done} {(done == 1 ? "volta" : "volte")} questa settimana: la costanza è la cosa più importante.");

        // cosa migliorare: i due errori più frequenti (per numero di ripetizioni), con la spiegazione della voce
        var improve = new List<(string, string)>();
        var topErrors = rows.SelectMany(r => r.Errors.Select(e => (Row: r, Key: e.Key, Count: e.Value)))
            .Where(x => x.Count >= 2 && x.Row.Reps > 0 && x.Count >= 0.2 * x.Row.Reps)
            .OrderBy(x => Coach.Cues.TryGetValue(x.Key, out var c) ? c.Priority : 9).ThenByDescending(x => x.Count).Take(2);
        foreach (var e in topErrors)
        {
            var cue = Coach.Cues.GetValueOrDefault(e.Key);
            var what = cue?.Say[0] ?? e.Key;
            improve.Add(($"{e.Row.Name}: {what.ToLower(CultureInfo.GetCultureInfo("it-IT"))}",
                $"È successo in {e.Count} ripetizioni su {e.Row.Reps}. {cue?.Explain ?? ""}".Trim()));
        }
        var missed = rows.Where(r => r.Planned is { } p && r.Sessions < p).ToList();
        if (missed.Count > 0 && improve.Count < 2)
            improve.Add(("Costanza", "Questa settimana mancano alcune sedute: " +
                string.Join(", ", missed.Select(r => $"{r.Name} {r.Sessions} su {r.Planned}")) +
                ". Prova a fissare un orario fisso nella giornata, per esempio dopo colazione."));

        string next = done == 0
            ? "Questa settimana non risultano sedute registrate. Ricomincia con calma, anche con poche ripetizioni: l'importante è riprendere."
            : improve.Count > 0
                ? $"La prossima settimana concentrati su una cosa sola: {improve[0].Item1.Split(": ").Last()}."
                : "Continua così. Se gli esercizi ti sembrano facili, chiedi al fisioterapista di farti progredire.";

        return new Data(weekStart, weekEnd.AddDays(-1), rows, days, done, totalPlanned > 0 ? totalPlanned : null, good, improve, next);
    }

    /// <summary>Report in HTML stampabile (dal browser: Stampa o Salva come PDF).</summary>
    public static string Html(Patient p, Data d, bool includeName = true)
    {
        static string E(string? s) => WebUtility.HtmlEncode(s ?? "");
        var it = CultureInfo.GetCultureInfo("it-IT");
        var sb = new StringBuilder();
        sb.Append("""
            <!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>Report settimanale</title>
            <style>
            body{font-family:Segoe UI,Arial,sans-serif;color:#1d2b36;max-width:860px;margin:24px auto;padding:0 16px}
            h1{font-size:22px;margin:0 0 4px;color:#0b6e6e} h2{font-size:17px;margin:22px 0 8px;color:#124e5c}
            .sub{color:#5b6b78;margin-bottom:16px} .kpis{display:flex;gap:12px;flex-wrap:wrap}
            .kpi{flex:1;min-width:150px;background:#e7f4f3;border-radius:10px;padding:10px 14px} .kpi b{display:block;font-size:24px;color:#0b5555}
            table{border-collapse:collapse;width:100%;font-size:14px} th,td{border-bottom:1px solid #dde3e8;padding:6px 8px;text-align:left}
            th{color:#5b6b78;font-weight:600} .up{color:#1f7a3a} .down{color:#b03a2e}
            ul{margin:4px 0 4px 18px;padding:0} li{margin:3px 0} .box{border:1px solid #dde3e8;border-radius:10px;padding:10px 14px;margin-bottom:8px}
            .box b{color:#9a3b00} .next{background:#fff6e5;border-radius:10px;padding:12px 14px;font-weight:600}
            .foot{font-size:12px;color:#7a8794;margin-top:22px} svg text{font-family:Segoe UI,Arial,sans-serif}
            @media print{body{margin:0}}
            </style></head><body>
            """);
        var who = includeName && !string.IsNullOrWhiteSpace(p.FirstName + p.LastName) ? $"{p.FirstName} {p.LastName} ({p.Code})" : p.Code;
        sb.Append($"<h1>Il tuo report della settimana</h1><div class=\"sub\">Paziente: <b>{E(who)}</b> &middot; " +
                  $"dal {d.WeekStart.ToString("dddd d MMMM", it)} al {d.WeekEnd.ToString("dddd d MMMM yyyy", it)}</div>");

        int reps = d.Rows.Sum(r => r.Reps), ok = d.Rows.Sum(r => r.Correct);
        var q = d.Rows.Where(r => r.Quality is not null && r.Reps > 0).ToList();
        double? quality = q.Count == 0 ? null : q.Sum(r => r.Quality!.Value * r.Reps) / q.Sum(r => r.Reps);
        sb.Append("<div class=\"kpis\">");
        sb.Append($"<div class=\"kpi\"><b>{d.Sessions}{(d.Planned is { } pl ? " / " + pl : "")}</b>sedute{(d.Planned is null ? "" : " fatte / previste")}</div>");
        sb.Append($"<div class=\"kpi\"><b>{reps}</b>ripetizioni</div>");
        sb.Append($"<div class=\"kpi\"><b>{(reps == 0 ? "-" : (100.0 * ok / reps).ToString("0") + "%")}</b>eseguite bene</div>");
        sb.Append($"<div class=\"kpi\"><b>{(quality is null ? "-" : quality.Value.ToString("0"))}</b>qualità media (0-100)</div>");
        sb.Append("</div>");

        sb.Append("<h2>Giorno per giorno</h2>").Append(DaysChart(d.Days, it));

        if (d.Good.Count > 0)
        {
            sb.Append("<h2>Cosa hai fatto bene</h2><ul>");
            foreach (var g in d.Good) sb.Append($"<li>{E(g)}</li>");
            sb.Append("</ul>");
        }
        if (d.Improve.Count > 0)
        {
            sb.Append("<h2>Cosa migliorare</h2>");
            foreach (var (t, x) in d.Improve) sb.Append($"<div class=\"box\"><b>{E(t)}</b><br>{E(x)}</div>");
        }
        sb.Append($"<h2>Per la prossima settimana</h2><div class=\"next\">{E(d.NextWeek)}</div>");

        if (d.Rows.Count > 0)
        {
            sb.Append("<h2>Dettaglio per esercizio</h2><table><tr><th>Esercizio</th><th>Sedute</th><th>Ripetizioni</th><th>Eseguite bene</th>" +
                      "<th>Qualità</th><th>Rispetto alla settimana scorsa</th><th>Ampiezza media</th></tr>");
            foreach (var r in d.Rows)
            {
                string trend = r.Trend switch
                {
                    null => "-",
                    >= 3 => $"<span class=\"up\">&#9650; +{r.Trend:0}</span>",
                    <= -3 => $"<span class=\"down\">&#9660; {r.Trend:0}</span>",
                    _ => "stabile",
                };
                sb.Append($"<tr><td>{E(r.Name)}</td><td>{r.Sessions}{(r.Planned is { } p2 ? " / " + p2 : "")}</td><td>{r.Reps}</td>" +
                          $"<td>{(r.Reps == 0 ? "-" : r.CorrectPct.ToString("0") + "%")}</td><td>{(r.Quality is null ? "-" : r.Quality.Value.ToString("0"))}</td>" +
                          $"<td>{trend}</td><td>{(r.Peak is null ? "-" : r.Peak.Value.ToString("0") + "°" + (r.Target is { } t ? $" (obiettivo {t:0}°)" : ""))}</td></tr>");
            }
            sb.Append("</table>");
        }
        sb.Append("<div class=\"foot\">Report generato automaticamente da Fisio AI con le sedute registrate dalla camera, " +
                  "rivisto dal tuo fisioterapista. Le misure della camera sono indicative e non sostituiscono la visita. " +
                  "Fermati e contatta il fisioterapista se il dolore aumenta in modo netto, se compaiono formicolii, vertigini o affanno.</div>");
        sb.Append("</body></html>");
        return sb.ToString();
    }

    private static string Inv(FormattableString f) => f.ToString(CultureInfo.InvariantCulture);

    /// <summary>Barre delle sedute per giorno, con la qualità media sopra.</summary>
    private static string DaysChart(IReadOnlyList<(DateTime Day, int Sessions, double? Quality)> days, CultureInfo it)
    {
        int max = Math.Max(1, days.Max(x => x.Sessions));
        const int W = 820, H = 150, top = 22, bottom = 26, gap = 14;
        double bw = (W - gap * 8) / 7.0;
        var sb = new StringBuilder($"<svg viewBox=\"0 0 {W} {H}\" width=\"100%\" role=\"img\" aria-label=\"Sedute per giorno\">");
        for (int i = 0; i < days.Count; i++)
        {
            var (day, n, q) = days[i];
            double x = gap + i * (bw + gap), h = n == 0 ? 3 : (H - top - bottom) * n / (double)max, y = H - bottom - h;
            sb.Append(Inv($"<rect x=\"{x:0.#}\" y=\"{y:0.#}\" width=\"{bw:0.#}\" height=\"{h:0.#}\" rx=\"5\" fill=\"{(n == 0 ? "#dde3e8" : "#0b6e6e")}\"/>"));
            if (n > 0)
                sb.Append(Inv($"<text x=\"{x + bw / 2:0.#}\" y=\"{y - 6:0.#}\" text-anchor=\"middle\" font-size=\"12\" fill=\"#1d2b36\">") +
                          $"{n} {(n == 1 ? "seduta" : "sedute")}{(q is null ? "" : $" · {q:0}")}</text>");
            sb.Append(Inv($"<text x=\"{x + bw / 2:0.#}\" y=\"{H - 8}\" text-anchor=\"middle\" font-size=\"12\" fill=\"#5b6b78\">") +
                      $"{WebUtility.HtmlEncode(day.ToString("ddd d", it))}</text>");
        }
        return sb.Append("</svg>").ToString();
    }
}
