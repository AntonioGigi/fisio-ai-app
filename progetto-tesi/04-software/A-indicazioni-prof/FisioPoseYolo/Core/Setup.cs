namespace FisioPoseYolo.Core;

public sealed record SetupIssue(string Key, string Message);

/// <summary>Risultato della guida al posizionamento: problemi in ordine di importanza (il primo è quello da dire).</summary>
public sealed record SetupResult(bool Ok, IReadOnlyList<SetupIssue> Issues, double Height, double CenterX, double? Yaw);

/// <summary>
/// Guida al posizionamento della versione A (17 punti COCO di YOLO, coordinate normalizzate 0-1).
/// Stesse regole di wwwroot/setup.js della versione B: luce, distanza, inquadratura, centro, di fronte o di profilo.
/// </summary>
public static class Setup
{
    /// <param name="Upper">esercizio delle braccia: basta la parte superiore del corpo, anche da seduti e vicino alla camera
    /// (l'altezza HMin-HMax si misura dalla testa ai gomiti)</param>
    public sealed record Requirement(string View, int[] Need, double HMin, double HMax, bool Landscape, bool Upper = false);

    // COCO: 0 naso, 5-6 spalle, 7-8 gomiti, 9-10 polsi, 11-12 anche, 13-14 ginocchia, 15-16 caviglie
    private static readonly int[] Full = [0, 5, 6, 11, 12, 13, 14, 15, 16];
    public static readonly IReadOnlyDictionary<string, Requirement> Requirements = new Dictionary<string, Requirement>
    {
        ["squat"] = new("front", Full, 0.55, 0.85, false),
        // braccia: servono testa, spalle e gomiti; il paziente può stare vicino (portatile, telefono sul tavolo).
        // Altezza dalla testa ai gomiti: 0.22-0.72 dell'immagine lascia lo spazio per alzare le braccia sopra la testa.
        ["shoulder_abduction"] = new("front", [0, 5, 6, 7, 8], 0.22, 0.72, true, Upper: true),
        ["knee_extension"] = new("side", [5, 6, 11, 12, 13, 14, 15, 16], 0.45, 0.8, true),
        ["sit_to_stand"] = new("side", [0, 5, 6, 11, 12, 13, 14, 15, 16], 0.45, 0.85, false),
        ["shoulder_flexion"] = new("side", [0, 5, 6, 7, 8], 0.22, 0.72, false, Upper: true),
        ["hip_abduction"] = new("front", Full, 0.55, 0.85, false),
        ["marching"] = new("side", Full, 0.5, 0.85, false),
        ["default"] = new("front", Full, 0.55, 0.85, false),
    };
    private static readonly Dictionary<int, string> Names = new()
    {
        [0] = "la testa", [5] = "le spalle", [6] = "le spalle", [7] = "i gomiti", [8] = "i gomiti", [9] = "le mani", [10] = "le mani",
        [11] = "il bacino", [12] = "il bacino", [13] = "le ginocchia", [14] = "le ginocchia", [15] = "i piedi", [16] = "i piedi",
    };
    private static readonly string[] Order = ["dark", "backlight", "landscape", "nobody", "too_close", "cut_bottom", "cut_top", "cut_side",
        "too_far", "head_room", "off_center", "turn_front", "turn_side", "clothing"];

    /// <summary>Consigli che non bloccano la partenza (il paziente può iniziare lo stesso).</summary>
    public static bool Blocking(SetupIssue i) => i.Key != "clothing";

    /// <param name="pts">17 punti normalizzati (X, Y in 0-1) con confidenza, null se nessuno</param>
    /// <param name="aspect">larghezza / altezza dell'immagine</param>
    /// <param name="lightMean">luminosità media 0-255 (null = non misurata)</param>
    /// <param name="lightCenter">luminosità al centro, per riconoscere il controluce</param>
    /// <param name="lightBorder">luminosità ai bordi</param>
    public static SetupResult Analyze(IReadOnlyList<Point2>? pts, string exercise, double aspect,
        double? lightMean = null, double? lightCenter = null, double? lightBorder = null)
    {
        var req = Requirements.GetValueOrDefault(exercise) ?? Requirements["default"];
        var issues = new List<SetupIssue>();
        void Add(string k, string m) => issues.Add(new(k, m));

        if (lightMean < 45) Add("dark", "C'è poca luce: accendi una luce o mettiti di fronte a una finestra");
        else if (lightCenter < 0.55 * lightBorder && lightBorder > 150) Add("backlight", "Hai una luce forte alle spalle: mettiti con la finestra davanti, non dietro");
        if (req.Landscape && aspect < 1) Add("landscape", "Gira la camera in orizzontale: il movimento è largo");
        if (pts is null) { Add("nobody", "Non ti vedo: mettiti davanti alla camera"); return Done(double.NaN, double.NaN, null); }

        bool Vis(int i) => pts[i].Confidence >= 0.5;
        bool Inside(int i) => pts[i].X > 0.01 && pts[i].X < 0.99 && pts[i].Y > 0.01 && pts[i].Y < 0.99;
        var missing = req.Need.Where(i => !Vis(i) || !Inside(i)).ToList();
        var seen = req.Need.Where(Vis).Select(i => pts[i]).ToList();
        if (seen.Count == 0) { Add("nobody", "Non ti vedo: mettiti davanti alla camera"); return Done(double.NaN, double.NaN, null); }
        double yMin = seen.Min(p => p.Y), yMax = seen.Max(p => p.Y);
        double top = Vis(0) ? Math.Min(yMin, pts[0].Y - 0.12 * (yMax - yMin)) : yMin, h = yMax - top;
        double cx = (seen.Min(p => p.X) + seen.Max(p => p.X)) / 2;

        if (missing.Count > 0)
        {
            bool cutTop = missing.Any(i => i <= 6) || top < 0.01, cutBottom = missing.Any(i => i >= 13) || yMax > 0.99;
            var what = string.Join(" e ", missing.Select(i => Names.GetValueOrDefault(i)).Where(n => n is not null).Distinct());
            if (h > req.HMax * 0.9 || (cutTop && cutBottom)) Add("too_close", "Sei troppo vicino: fai un passo indietro");
            else if (cutBottom && !cutTop) Add("cut_bottom", $"Non vedo {what}: allontanati di un passo o abbassa la camera");
            else if (cutTop && !cutBottom) Add("cut_top", $"Non vedo {what}: allontanati di un passo o alza la camera");
            else Add("cut_side", $"Non vedo {what}: spostati verso il centro");
        }
        else if (h > req.HMax) Add("too_close", "Sei un po' troppo vicino: fai un passo indietro");
        else if (h < req.HMin) Add("too_far", "Sei troppo lontano: avvicinati un po'");
        // braccia sopra la testa: deve restare un po' di spazio sopra la testa
        if (req.Upper && missing.Count == 0 && h <= req.HMax && top < 0.06)
            Add("head_room", "Lascia spazio sopra la testa per le braccia: abbassa un po' la camera o allontanati appena");
        bool framing = !issues.Any(i => i.Key is "too_close" or "too_far" or "cut_bottom" or "cut_top" or "cut_side");

        // l'immagine analizzata non è specchiata: se sei a sinistra nell'immagine, sei spostato alla tua destra
        if (framing && Math.Abs(cx - 0.5) > 0.15)
            Add("off_center", req.View == "front" ? (cx < 0.5 ? "Fai un passo alla tua sinistra" : "Fai un passo alla tua destra")
                                                  : "Fai un passo di lato per metterti al centro");
        double? yaw = BodyYaw(pts, aspect);
        if (yaw is not null && framing)
        {
            if (req.View == "front" && yaw > 35) Add("turn_front", "Girati verso la camera");
            if (req.View == "side" && yaw < 50) Add("turn_side", "Girati di lato rispetto alla camera");
        }
        // vestiti larghi: le articolazioni che servono si vedono, ma il modello è incerto su dove siano
        if (framing)
        {
            int[] joints = req.Need.Where(i => i is 7 or 8 or 13 or 14 or 11 or 12).ToArray();
            if (joints.Length > 0 && joints.Average(i => pts[i].Confidence) < 0.72)
            {
                bool legs = joints.Any(i => i >= 11);
                Add("clothing", legs ? "Vedo male le ginocchia e il bacino: se puoi metti pantaloncini o leggings aderenti"
                                     : "Vedo male le braccia: se puoi metti una maglietta a maniche corte");
            }
        }
        return Done(h, cx, yaw);

        SetupResult Done(double hh, double c, double? y)
        {
            issues.Sort((a, b) => Array.IndexOf(Order, a.Key).CompareTo(Array.IndexOf(Order, b.Key)));
            return new(issues.All(i => !Blocking(i)), issues, hh, c, y);
        }
    }

    /// <summary>Rotazione del busto rispetto alla camera (0 = di fronte, 90 = di profilo), dal rapporto spalle / busto.</summary>
    public static double? BodyYaw(IReadOnlyList<Point2> p, double aspect)
    {
        if (new[] { 5, 6, 11, 12 }.Any(i => p[i].Confidence < 0.4)) return null;
        double X(int i) => p[i].X * aspect;
        double sw = Math.Sqrt(Math.Pow(X(5) - X(6), 2) + Math.Pow(p[5].Y - p[6].Y, 2));
        double th = Math.Sqrt(Math.Pow((X(5) + X(6) - X(11) - X(12)) / 2, 2) + Math.Pow((p[5].Y + p[6].Y - p[11].Y - p[12].Y) / 2, 2));
        if (th < 1e-3) return null;
        return Math.Acos(Math.Min(1, sw / th / 0.8)) * 180 / Math.PI;
    }

    /// <summary>Luminosità media, al centro e ai bordi da un'immagine in scala di grigi n x n.</summary>
    public static (double Mean, double Center, double Border) Light(byte[] gray, int n)
    {
        double all = 0, c = 0, b = 0; int nc = 0, nb = 0;
        for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                double v = gray[y * n + x]; all += v;
                if (x > n / 4 && x < 3 * n / 4 && y > n / 4 && y < 3 * n / 4) { c += v; nc++; } else { b += v; nb++; }
            }
        return (all / (n * n), c / nc, b / nb);
    }
}
