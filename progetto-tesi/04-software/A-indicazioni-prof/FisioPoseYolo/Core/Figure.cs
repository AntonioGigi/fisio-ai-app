using System.Text.Json;

namespace FisioPoseYolo.Core;

/// <summary>
/// Omino stilizzato per illustrare gli esercizi del catalogo, descritto con pochi angoli articolari.
/// La figura guarda a destra nella vista laterale e verso chi guarda nella vista frontale.
/// Gli angoli sono in gradi:
///   t = inclinazione del tronco (0 in piedi, 90 prono/piegato in avanti, 270 supino; in vista frontale: flessione laterale),
///   n = flessione del collo, s = flessione (laterale) o abduzione (frontale) di spalla, e = flessione di gomito,
///   h = flessione (laterale) o abduzione (frontale) d'anca, k = flessione di ginocchio, a = flessione plantare di caviglia.
/// I valori di arti possono essere un numero (uguale per i due lati) o [sinistro, destro].
/// sf, ef, hf, kf accorciano braccio, avambraccio, coscia e gamba (0..1) per i segmenti che vanno verso la camera.
/// </summary>
public sealed class FigurePose
{
    public static readonly string[] Keys = ["t", "n", "s", "e", "h", "k", "a", "sf", "ef", "hf", "kf"];
    public readonly Dictionary<string, (double L, double R)> V = [];
    public string? Ground;  // null = quello dell'esercizio; "terra", "sedia", "letto", "gradino"

    public double Get(string k, bool left)
    {
        if (V.TryGetValue(k, out var v)) return left ? v.L : v.R;
        return k.EndsWith('f') ? 1 : 0;
    }

    public static FigurePose Parse(JsonElement el)
    {
        var p = new FigurePose();
        foreach (var prop in el.EnumerateObject())
        {
            if (prop.Name == "g") { p.Ground = prop.Value.GetString(); continue; }
            if (prop.Value.ValueKind == JsonValueKind.Number) { var d = prop.Value.GetDouble(); p.V[prop.Name] = (d, d); }
            else if (prop.Value.ValueKind == JsonValueKind.Array)
                p.V[prop.Name] = (prop.Value[0].GetDouble(), prop.Value[1].GetDouble());
        }
        return p;
    }

    public static FigurePose Lerp(FigurePose a, FigurePose b, double u)
    {
        var p = new FigurePose { Ground = u < 0.5 ? a.Ground : b.Ground };
        foreach (var k in Keys)
        {
            if (!a.V.ContainsKey(k) && !b.V.ContainsKey(k)) continue;
            double l = a.Get(k, true) + (b.Get(k, true) - a.Get(k, true)) * u;
            double r = a.Get(k, false) + (b.Get(k, false) - a.Get(k, false)) * u;
            p.V[k] = (l, r);
        }
        return p;
    }
}

public readonly record struct V2(double X, double Y)
{
    public static V2 operator +(V2 a, V2 b) => new(a.X + b.X, a.Y + b.Y);
    public static V2 operator -(V2 a, V2 b) => new(a.X - b.X, a.Y - b.Y);
    public static V2 operator *(V2 a, double s) => new(a.X * s, a.Y * s);
    /// <summary>Direzione: 0 = in basso, 90 = avanti (destra), 180 = in alto. Coordinate schermo (y verso il basso).</summary>
    public static V2 Dir(double deg) { double r = deg * Math.PI / 180; return new(Math.Sin(r), Math.Cos(r)); }
}

/// <summary>Scena di un esercizio: vista, appoggio, attrezzi, posa iniziale e finale.</summary>
public sealed class FigureScene
{
    // Lunghezze dei segmenti (circa centimetri).
    public const double Trunk = 52, Neck = 9, HeadR = 10, Arm = 29, Fore = 28, Thigh = 44, Shank = 43, Foot = 14, Heel = 4;
    public const double ShoulderHalf = 17, HipHalf = 10, SeatH = 46, BedH = 62, StepH = 18;

    public bool Front;              // true = vista frontale
    public string Base = "terra";   // terra, sedia, letto
    public string Anchor = "pelvi"; // punto che resta fermo in orizzontale: pelvi, piedi, piedeR, mani, testa
    public List<string> Props = [];
    public bool RestOnTrunk;        // "appoggio": "tronco" = appoggia il tronco (prono sul bordo del letto con il braccio che pende)
    public FigurePose A = new(), B = new();
    public double HoldA = 0.6, HoldB = 0.8, Move = 1.4; // secondi

    public static FigureScene? Parse(JsonElement? el)
    {
        if (el is null || el.Value.ValueKind != JsonValueKind.Object) return null;
        var e = el.Value;
        var s = new FigureScene();
        if (e.TryGetProperty("v", out var v)) s.Front = v.GetString() == "fronte";
        if (e.TryGetProperty("base", out var b)) s.Base = b.GetString() ?? "terra";
        if (e.TryGetProperty("anc", out var an)) s.Anchor = an.GetString() ?? "pelvi";
        if (e.TryGetProperty("appoggio", out var ap)) s.RestOnTrunk = ap.GetString() == "tronco";
        if (e.TryGetProperty("props", out var pr)) s.Props = pr.EnumerateArray().Select(x => x.GetString() ?? "").ToList();
        if (e.TryGetProperty("A", out var pa)) s.A = FigurePose.Parse(pa);
        s.B = e.TryGetProperty("B", out var pb) ? FigurePose.Parse(pb) : s.A;
        return s;
    }

    public double Period => HoldA + Move + HoldB + Move;

    /// <summary>Posa al tempo t (secondi): ferma in A, va in B (movimento morbido), resta, torna.</summary>
    public FigurePose PoseAt(double t)
    {
        t %= Period;
        double u;
        if (t < HoldA) u = 0;
        else if (t < HoldA + Move) u = Ease((t - HoldA) / Move);
        else if (t < HoldA + Move + HoldB) u = 1;
        else u = 1 - Ease((t - HoldA - Move - HoldB) / Move);
        return FigurePose.Lerp(A, B, u);
    }

    private static double Ease(double x) => 0.5 - 0.5 * Math.Cos(Math.PI * Math.Clamp(x, 0, 1));

    /// <summary>Punti della figura in coordinate di scena: x in cm, y in cm verso il basso, pavimento a y = 0.</summary>
    public Dictionary<string, V2> Solve(FigurePose p)
    {
        var pts = Forward(p);
        string g = p.Ground ?? Base;
        // Il punto più basso del corpo (con lo spessore del tratto) appoggia sul pavimento, sul letto o sul gradino.
        double floor = g switch { "letto" => -BedH, "gradino" => -StepH, _ => 0 };
        double low = pts.Where(kv => RestOnTrunk ? kv.Key is "pelvi" or "petto" : kv.Key != "testa").Max(kv => kv.Value.Y) + 3.5;
        if (!RestOnTrunk) low = Math.Max(low, pts["testa"].Y + HeadR);
        double dy = floor - low;
        // Seduto: il bacino sta sulla sedia, a meno che le gambe non lo spingano più in alto (mentre ci si alza).
        if (g == "sedia") dy = Math.Min(-SeatH - 3 - pts["pelvi"].Y, -low);
        double dx = AnchorX0() - AnchorX(pts);
        return pts.ToDictionary(kv => kv.Key, kv => kv.Value + new V2(dx, dy));
    }

    private double? _anchor0;
    private double AnchorX0() => _anchor0 ??= AnchorX(Forward(A)) - Forward(A)["pelvi"].X;

    private double AnchorX(Dictionary<string, V2> pts) => Anchor switch
    {
        "piedi" => (pts["caviglia_L"].X + pts["caviglia_R"].X) / 2,
        "piedeR" => pts["caviglia_R"].X,
        "mani" => (pts["polso_L"].X + pts["polso_R"].X) / 2,
        "testa" => pts["testa"].X,
        _ => pts["pelvi"].X,
    };

    private Dictionary<string, V2> Forward(FigurePose p)
    {
        var d = new Dictionary<string, V2>();
        var pelvis = new V2(0, 0);
        double tr = 180 - p.Get("t", false);
        var chest = pelvis + V2.Dir(tr) * Trunk;
        d["pelvi"] = pelvis;
        d["petto"] = chest;
        d["testa"] = chest + V2.Dir(tr - p.Get("n", false)) * (Neck + HeadR);
        var lat = V2.Dir(tr - 90); // verso il lato sinistro del paziente (destra dello schermo) in vista frontale
        foreach (bool left in new[] { true, false })
        {
            string S = left ? "_L" : "_R";
            double sign = Front && !left ? -1 : 1;
            var sh = Front ? chest + lat * (left ? ShoulderHalf : -ShoulderHalf) : chest;
            var hip = Front ? pelvis + lat * (left ? HipHalf : -HipHalf) : pelvis;
            double armT = tr - 180 + p.Get("s", left) * sign;
            var el = sh + V2.Dir(armT) * (Arm * p.Get("sf", left));
            var wr = el + V2.Dir(armT + p.Get("e", left) * sign) * (Fore * p.Get("ef", left));
            double thT = tr - 180 + p.Get("h", left) * sign;
            var kn = hip + V2.Dir(thT) * (Thigh * p.Get("hf", left));
            double shT = thT - p.Get("k", left) * sign;
            var an = kn + V2.Dir(shT) * (Shank * p.Get("kf", left));
            V2 toe, heel;
            if (Front) { toe = an + V2.Dir(shT + 70 * sign) * 7; heel = an; }
            else
            {
                double fT = shT + 90 - p.Get("a", left);
                toe = an + V2.Dir(fT) * Foot;
                heel = an - V2.Dir(fT) * Heel;
            }
            d["spalla" + S] = sh; d["gomito" + S] = el; d["polso" + S] = wr;
            d["anca" + S] = hip; d["ginocchio" + S] = kn; d["caviglia" + S] = an; d["punta" + S] = toe; d["tallone" + S] = heel;
        }
        return d;
    }

    /// <summary>Nome del punto per gli attrezzi: manoR, piedeL, ginocchioR, pelvi...</summary>
    public static V2? Point(Dictionary<string, V2> pts, string name)
    {
        string key = name switch
        {
            "manoL" => "polso_L", "manoR" => "polso_R", "piedeL" => "caviglia_L", "piedeR" => "caviglia_R",
            "ginocchioL" => "ginocchio_L", "ginocchioR" => "ginocchio_R", "gomitoL" => "gomito_L", "gomitoR" => "gomito_R",
            _ => name,
        };
        return pts.TryGetValue(key, out var v) ? v : null;
    }

    public static readonly (string A, string B)[] Bones =
    [
        ("spalla", "gomito"), ("gomito", "polso"), ("anca", "ginocchio"), ("ginocchio", "caviglia"), ("tallone", "punta"),
    ];
}
