using System.Net;
using System.Text;
using SkiaSharp;

namespace FisioPoseYolo.Core;

/// <summary>
/// Scheda degli esercizi per il paziente, in HTML stampabile (dal browser: Stampa o Salva come PDF).
/// Le figure sono incluse nel file, così la scheda si può inviare o stampare anche senza il programma.
/// </summary>
public static class ProgramSheet
{
    public static string Html(Patient p, ExerciseCatalog cat, bool includeName = true)
    {
        static string E(string? s) => WebUtility.HtmlEncode(s ?? "");
        var sb = new StringBuilder();
        sb.Append("""
            <!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>Programma di esercizi</title>
            <style>
            body{font-family:Segoe UI,Arial,sans-serif;color:#1d2b36;max-width:900px;margin:24px auto;padding:0 16px}
            h1{font-size:22px;margin:0 0 4px;color:#0b6e6e} .sub{color:#5b6b78;margin-bottom:18px}
            .ex{border:1px solid #dde3e8;border-radius:10px;padding:14px;margin:0 0 14px;page-break-inside:avoid;display:flex;gap:16px}
            .ex img{width:300px;height:auto;border-radius:6px;flex:none} .ex h2{font-size:17px;margin:0 0 6px}
            .dose{background:#e7f4f3;color:#0b5555;border-radius:6px;padding:4px 8px;display:inline-block;font-weight:600;margin-bottom:6px}
            ol{margin:6px 0 6px 18px;padding:0} li{margin:2px 0} .warn{color:#9a3b00;font-size:13px} .note{font-size:13px;color:#5b6b78}
            .foot{font-size:12px;color:#7a8794;margin-top:20px}
            @media print{body{margin:0}.ex{border-color:#bbb}}
            </style></head><body>
            """);
        var who = includeName && !string.IsNullOrWhiteSpace(p.FirstName + p.LastName) ? $"{p.FirstName} {p.LastName} ({p.Code})" : p.Code;
        sb.Append($"<h1>Il tuo programma di esercizi</h1><div class=\"sub\">Paziente: <b>{E(who)}</b> &middot; Data: {DateTime.Today:dd/MM/yyyy}");
        if (!string.IsNullOrWhiteSpace(p.Diagnosis)) sb.Append($" &middot; {E(p.Diagnosis)}");
        sb.Append("</div>");
        foreach (var a in p.Program.Where(a => a.Active))
        {
            var ex = cat.Find(a.ExerciseId);
            if (ex is null) continue;
            sb.Append("<div class=\"ex\">");
            if (ex.Scene is not null)
            {
                using var bmp = new Pictogram(ex.Scene).RenderStartEnd(300, 230);
                using var img = SKImage.FromBitmap(bmp);
                using var data = img.Encode(SKEncodedImageFormat.Png, 90);
                sb.Append($"<img alt=\"\" src=\"data:image/png;base64,{Convert.ToBase64String(data.ToArray())}\">");
            }
            sb.Append($"<div><h2>{E(ex.Name)}{(string.IsNullOrEmpty(a.Side) ? "" : " - " + E(a.Side))}</h2>");
            sb.Append($"<div class=\"dose\">{E(DoseText(a))}</div>");
            sb.Append("<ol>");
            foreach (var s in ex.Steps) sb.Append($"<li>{E(s)}</li>");
            sb.Append("</ol>");
            if (!string.IsNullOrWhiteSpace(a.Load)) sb.Append($"<div class=\"note\">Resistenza/carico: {E(a.Load)}</div>");
            if (!string.IsNullOrWhiteSpace(a.Notes)) sb.Append($"<div class=\"note\">Note del fisioterapista: {E(a.Notes)}</div>");
            if (ex.CommonErrors.Count > 0) sb.Append($"<div class=\"note\">Attenzione a: {E(string.Join("; ", ex.CommonErrors))}</div>");
            if (!string.IsNullOrWhiteSpace(ex.Precautions)) sb.Append($"<div class=\"warn\">{E(ex.Precautions)}</div>");
            sb.Append("</div></div>");
        }
        sb.Append("<div class=\"foot\">Fermati e contatta il fisioterapista se il dolore aumenta in modo netto, se compaiono formicolii, " +
                  "vertigini o affanno. Scheda generata con Fisio AI.</div></body></html>");
        return sb.ToString();
    }

    public static string DoseText(Assignment a)
    {
        var parts = new List<string>();
        if (a.Sets > 0 && a.Reps > 0) parts.Add($"{a.Sets} serie x {a.Reps} ripetizioni");
        else if (a.Sets > 0) parts.Add($"{a.Sets} serie");
        if (a.HoldS > 0) parts.Add($"tieni {a.HoldS} s");
        if (a.TimesPerWeek > 0) parts.Add(a.TimesPerWeek >= 7 ? "tutti i giorni" : $"{a.TimesPerWeek} volte a settimana");
        return string.Join(" · ", parts);
    }
}
