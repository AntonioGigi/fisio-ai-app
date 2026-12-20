using System.Text.Json;

namespace FisioPoseYolo.Core;

/// <summary>Una posa di riferimento: 33 punti 3D (convenzione MediaPipe della versione B: x verso la sinistra del corpo, y in basso, z davanti; metri).</summary>
public sealed record RefMotion(string Exercise, char Side, double Fps, double[][][] Poses);

/// <summary>
/// Geometria dell'avatar 3D da seguire, uguale a wwwroot/avatar.js della versione B:
/// specchio destra/sinistra, rotazione, posizione nella stanza, proiezione sull'immagine, sovrapposizione.
/// </summary>
public static class AvatarMath
{
    public static Dictionary<string, RefMotion> LoadReferences(string path)
    {
        var result = new Dictionary<string, RefMotion>();
        if (!File.Exists(path)) return result;
        using var doc = JsonDocument.Parse(File.ReadAllText(path));
        foreach (var ex in doc.RootElement.EnumerateObject())
        {
            if (!ex.Value.TryGetProperty("poses", out var poses)) continue;
            var arr = poses.EnumerateArray().Select(p => p.EnumerateArray().Select(q => q.EnumerateArray().Select(v => v.GetDouble()).ToArray()).ToArray()).ToArray();
            char side = ex.Value.TryGetProperty("side", out var s) && s.GetString() is { Length: > 0 } ss ? ss[0] : 'L';
            double fps = ex.Value.TryGetProperty("fps", out var f) ? f.GetDouble() : 30;
            result[ex.Name] = new(ex.Name, side, fps, arr);
        }
        return result;
    }

    private static readonly int[] Swap = BuildSwap();
    private static int[] BuildSwap()
    {
        var s = Enumerable.Range(0, 33).ToArray();
        foreach (var (a, b) in new[] { (1, 4), (2, 5), (3, 6), (7, 8), (9, 10), (11, 12), (13, 14), (15, 16), (17, 18), (19, 20), (21, 22), (23, 24), (25, 26), (27, 28), (29, 30), (31, 32) })
        { s[a] = b; s[b] = a; }
        return s;
    }

    public static double[][] Mirror(double[][] p) => p.Select((_, i) => new[] { -p[Swap[i]][0], p[Swap[i]][1], p[Swap[i]][2] }).ToArray();

    public static double[][] Yaw(double[][] p, double deg)
    {
        double a = deg * Math.PI / 180, c = Math.Cos(a), s = Math.Sin(a);
        return p.Select(q => new[] { c * q[0] + s * q[2], q[1], -s * q[0] + c * q[2] }).ToArray();
    }

    public static double[][][] Prepare(RefMotion r, char side, double yawDeg)
    {
        var poses = side is 'L' or 'R' && side != r.Side ? r.Poses.Select(Mirror).ToArray() : r.Poses;
        return poses.Select(p => Yaw(p, yawDeg)).ToArray();
    }

    public static (double Height, double Torso) Size(double[][] p)
    {
        double yMin = p.Min(q => q[1]), yMax = p.Max(q => q[1]);
        double[] Mid(int a, int b) => [(p[a][0] + p[b][0]) / 2, (p[a][1] + p[b][1]) / 2, (p[a][2] + p[b][2]) / 2];
        var s = Mid(11, 12); var h = Mid(23, 24);
        return (yMax - yMin + 0.12, Math.Sqrt(Math.Pow(s[0] - h[0], 2) + Math.Pow(s[1] - h[1], 2) + Math.Pow(s[2] - h[2], 2)));
    }

    /// <summary>Campo visivo verticale stimato: le webcam hanno circa 60-70 gradi sul lato lungo.</summary>
    public static double VFov(double aspect, double longFov = 66) =>
        aspect < 1 ? longFov : 2 * Math.Atan(Math.Tan(longFov * Math.PI / 360) / aspect) * 180 / Math.PI;

    public readonly record struct Placement(double X, double Y, double Z);

    /// <summary>"target": al centro e alla distanza giusta (fill = frazione dell'altezza); con hipPx/torsoPx: sopra il paziente.</summary>
    public static Placement Place(double[][] pose, double vfov, double imgW, double imgH, double fill = 0.7,
        (double X, double Y)? hipPx = null, double? torsoPx = null)
    {
        double t = Math.Tan(vfov * Math.PI / 360);
        var size = Size(pose);
        if (hipPx is null || torsoPx is null || torsoPx < 1)
        {
            double d = size.Height / fill / (2 * t);
            double midY = (pose.Max(q => q[1]) + pose.Min(q => q[1]) - 0.12) / 2;
            return new(0, midY, -d);
        }
        double f = imgH / 2 / t, dd = size.Torso * f / torsoPx.Value;
        return new((hipPx.Value.X - imgW / 2) / f * dd, -(hipPx.Value.Y - imgH / 2) / f * dd, -dd);
    }

    /// <summary>
    /// Posizione "al centro" senza paziente: tutto il corpo alto `fill` dell'immagine, oppure (upper) solo testa, busto e braccia,
    /// con lo spazio per alzare le braccia sopra la testa.
    /// </summary>
    public static Placement PlaceDefault(double[][] pose, double vfov, double imgW, double imgH, double fill = 0.7, bool upper = false)
    {
        if (!upper) return Place(pose, vfov, imgW, imgH, fill);
        double t = Math.Tan(vfov * Math.PI / 360);
        var up = pose.Take(23).ToArray();
        double top = up.Min(q => q[1]) - 0.12, bottom = Math.Max(pose[23][1], pose[24][1]) + 0.05;
        double armReach = Math.Max(0.35, Dist(pose[11], pose[15]));   // braccio alzato sopra la spalla
        top = Math.Min(top, (pose[11][1] + pose[12][1]) / 2 - armReach);
        double height = bottom - top, d = height / 0.9 / (2 * t);
        return new(0, (top + bottom) / 2, -d);
    }

    private static double Dist(double[] a, double[] b) => Math.Sqrt(Math.Pow(a[0] - b[0], 2) + Math.Pow(a[1] - b[1], 2) + Math.Pow(a[2] - b[2], 2));
    private static double[] Mid(double[] a, double[] b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

    /// <summary>
    /// Mette l'avatar sopra il paziente, alla sua scala: dalla lunghezza del busto in pixel (o, se le anche non si vedono,
    /// dalla larghezza delle spalle di fronte o dalla distanza naso-spalle di profilo) stima a che distanza è il paziente,
    /// poi fa coincidere il bacino (o le spalle) dell'avatar con quelli del paziente. null se il paziente non si vede abbastanza.
    /// </summary>
    /// <param name="pts">17 punti COCO in pixel</param>
    public static Placement? PlaceOnPatient(double[][] pose, IReadOnlyList<Point2>? pts, double vfov, double imgW, double imgH,
        bool front, bool upper = false, double minConf = 0.5)
    {
        if (pts is null || pts.Count < 17) return null;
        bool V(int i) => pts[i].Confidence >= minConf;
        double f = imgH / 2 / Math.Tan(vfov * Math.PI / 360);
        double Px(int a, int b) => Math.Sqrt(Math.Pow(pts[a].X - pts[b].X, 2) + Math.Pow(pts[a].Y - pts[b].Y, 2));
        (double X, double Y) MidPx(int a, int b) => ((pts[a].X + pts[b].X) / 2, (pts[a].Y + pts[b].Y) / 2);
        double[] shM = Mid(pose[11], pose[12]), hipM = Mid(pose[23], pose[24]);
        if (!V(5) || !V(6)) return null;
        var shPx = MidPx(5, 6);

        double[] anchor; (double X, double Y) anchorPx; double size3, sizePx;
        if (!upper && V(11) && V(12))
        {
            var hipPx = MidPx(11, 12);
            anchor = hipM; anchorPx = hipPx;
            size3 = Dist(shM, hipM); sizePx = Math.Sqrt(Math.Pow(shPx.X - hipPx.X, 2) + Math.Pow(shPx.Y - hipPx.Y, 2));
        }
        else if (front && Px(5, 6) > 0.04 * imgW)
        {
            anchor = shM; anchorPx = shPx;
            size3 = Math.Sqrt(Math.Pow(pose[11][0] - pose[12][0], 2) + Math.Pow(pose[11][1] - pose[12][1], 2)); sizePx = Px(5, 6);
        }
        else if (V(0))
        {
            anchor = shM; anchorPx = shPx;
            size3 = Math.Abs(pose[0][1] - shM[1]); sizePx = Math.Abs(pts[0].Y - shPx.Y);
        }
        else return null;
        if (size3 < 0.05 || sizePx < 4) return null;
        double dd = Math.Clamp(size3 * f / sizePx, 0.3, 6);
        return new((anchorPx.X - imgW / 2) * dd / f - anchor[0], -(anchorPx.Y - imgH / 2) * dd / f + anchor[1], -dd - anchor[2]);
    }

    /// <summary>Proietta i punti 3D sull'immagine: (x, y) in pixel e profondità (metri) per l'ordine di disegno.</summary>
    public static (double X, double Y, double Depth)[] Project(double[][] pose, Placement pl, double vfov, double imgW, double imgH)
    {
        double f = imgH / 2 / Math.Tan(vfov * Math.PI / 360);
        return pose.Select(q =>
        {
            double x = q[0] + pl.X, y = -q[1] + pl.Y, z = q[2] + pl.Z;
            return (imgW / 2 + f * x / -z, imgH / 2 - f * y / -z, -z);
        }).ToArray();
    }

    /// <summary>Quanto il paziente (17 punti COCO, pixel) coincide con l'avatar (33 punti MediaPipe proiettati): 1 = perfetto.</summary>
    /// <param name="upperOnly">confronta solo spalle, gomiti e polsi (esercizi delle braccia, anche da seduti)</param>
    public static double Overlap((double X, double Y, double Depth)[] avatar, IReadOnlyList<Point2> coco, bool upperOnly = false)
    {
        // corrispondenze COCO -> MediaPipe
        (int C, int M)[] pairs = upperOnly ? [(5, 11), (6, 12), (7, 13), (8, 14), (9, 15), (10, 16)]
            : [(5, 11), (6, 12), (11, 23), (12, 24), (13, 25), (14, 26), (15, 27), (16, 28), (7, 13), (8, 14), (9, 15), (10, 16)];
        double h = Math.Sqrt(Math.Pow(avatar[11].X - avatar[27].X, 2) + Math.Pow(avatar[11].Y - avatar[27].Y, 2));
        if (h < 1) h = 1;
        var used = pairs.Where(p => coco[p.C].Confidence >= 0.4).ToList();
        if (used.Count < (upperOnly ? 4 : 6)) return 0;
        double d = used.Average(p => Math.Sqrt(Math.Pow(avatar[p.M].X - coco[p.C].X, 2) + Math.Pow(avatar[p.M].Y - coco[p.C].Y, 2)));
        return Math.Max(0, 1 - d / (0.25 * h));
    }

    // ---------------------------------------------------------------- misura principale delle pose di riferimento (3D)
    private static double Angle3(double[] u, double[] v)
    {
        double nu = Math.Sqrt(u.Sum(x => x * x)), nv = Math.Sqrt(v.Sum(x => x * x));
        if (nu < 1e-9 || nv < 1e-9) return double.NaN;
        return Math.Acos(Math.Clamp((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (nu * nv), -1, 1)) * 180 / Math.PI;
    }
    private static double[] Sub(double[] a, double[] b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

    /// <summary>Le grandezze usate dalle misure principali degli esercizi, calcolate sulla posa 3D di riferimento.</summary>
    public static Dictionary<string, double> Features3D(double[][] p)
    {
        var f = new Dictionary<string, double>();
        foreach (var (s, sh, el, wr, hip, kn, an) in new[] { ("L", 11, 13, 15, 23, 25, 27), ("R", 12, 14, 16, 24, 26, 28) })
        {
            f["knee_flex_" + s] = 180 - Angle3(Sub(p[hip], p[kn]), Sub(p[an], p[kn]));
            f["hip_flex_" + s] = 180 - Angle3(Sub(p[sh], p[hip]), Sub(p[kn], p[hip]));
            f["shoulder_abd_" + s] = Angle3(Sub(p[el], p[sh]), Sub(p[hip], p[sh]));
            f["elbow_flex_" + s] = 180 - Angle3(Sub(p[sh], p[el]), Sub(p[wr], p[el]));
        }
        return f;
    }
}

/// <summary>
/// Sagoma fantasma: sceglie la posa di riferimento un po' più avanti di dove si trova il paziente,
/// così l'avatar "tira" il movimento (stessa logica di Ghost in logic.js della versione B).
/// </summary>
public sealed class GhostTimer
{
    private readonly ExerciseDef _ex;
    private readonly double[] _prim;
    private readonly int _iPeak;
    private readonly double _lead;
    private string _phase = "riposo";
    private double _max;

    public GhostTimer(RefMotion r, ExerciseDef ex, double lead = 12)
    {
        _ex = ex; _lead = lead;
        _prim = r.Poses.Select(p => ex.Primary(AvatarMath.Features3D(p), r.Side)).ToArray();
        _iPeak = Array.IndexOf(_prim, _prim.Max());
    }

    /// <summary>Indice della posa di riferimento da mostrare, dato il valore attuale della misura principale del paziente.</summary>
    public int Index(double v)
    {
        if (double.IsNaN(v)) return 0;
        if (_phase == "riposo" && v > _ex.Start) { _phase = "su"; _max = v; }
        else if (_phase == "su") { _max = Math.Max(_max, v); if (v < _max - 6) _phase = "giu"; }
        else if (_phase == "giu" && v < _ex.End) _phase = "riposo";
        if (_phase == "giu")
        {
            for (int k = _iPeak; k < _prim.Length; k++) if (_prim[k] <= v - _lead) return k;
            return _prim.Length - 1;
        }
        for (int k = 0; k <= _iPeak; k++) if (_prim[k] >= v + _lead) return k;
        return _iPeak;
    }
}
