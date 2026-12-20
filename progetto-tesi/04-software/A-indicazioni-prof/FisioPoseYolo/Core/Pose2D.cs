namespace FisioPoseYolo.Core;

/// <summary>Un punto del corpo in pixel con la sua affidabilità (0-1).</summary>
public readonly record struct Point2(double X, double Y, double Confidence);

/// <summary>
/// Grandezze articolari 2D calcolate dai 17 punti COCO di YOLO pose.
/// Stessi nomi e convenzioni della beta di Antonio (logic.js), ma sul piano dell'immagine.
/// Le y dell'immagine crescono verso il basso.
/// </summary>
public static class Features2D
{
    public const int Nose = 0, LEar = 3, REar = 4, LShoulder = 5, RShoulder = 6, LElbow = 7, RElbow = 8,
        LWrist = 9, RWrist = 10, LHip = 11, RHip = 12, LKnee = 13, RKnee = 14, LAnkle = 15, RAnkle = 16;

    public static (int Shoulder, int Elbow, int Wrist, int Hip, int Knee, int Ankle, int Ear) Side(char s) => s == 'L'
        ? (LShoulder, LElbow, LWrist, LHip, LKnee, LAnkle, LEar)
        : (RShoulder, RElbow, RWrist, RHip, RKnee, RAnkle, REar);

    public static double AngleBetween(double ux, double uy, double vx, double vy)
    {
        double nu = Math.Sqrt(ux * ux + uy * uy), nv = Math.Sqrt(vx * vx + vy * vy);
        if (nu < 1e-9 || nv < 1e-9) return double.NaN;
        return Math.Acos(Math.Clamp((ux * vx + uy * vy) / (nu * nv), -1, 1)) * 180 / Math.PI;
    }

    public static double JointAngle(Point2 a, Point2 b, Point2 c) => AngleBetween(a.X - b.X, a.Y - b.Y, c.X - b.X, c.Y - b.Y);

    /// <summary>Calcola tutte le grandezze; NaN dove i punti hanno affidabilità sotto la soglia.</summary>
    public static Dictionary<string, double> Compute(IReadOnlyList<Point2> p, double minConfidence = 0.4)
    {
        bool Ok(params int[] idx) => idx.All(i => p[i].Confidence >= minConfidence);
        var f = new Dictionary<string, double>();
        foreach (var s in new[] { 'L', 'R' })
        {
            var j = Side(s);
            f["knee_flex_" + s] = Ok(j.Hip, j.Knee, j.Ankle) ? 180 - JointAngle(p[j.Hip], p[j.Knee], p[j.Ankle]) : double.NaN;
            f["hip_flex_" + s] = Ok(j.Shoulder, j.Hip, j.Knee) ? 180 - JointAngle(p[j.Shoulder], p[j.Hip], p[j.Knee]) : double.NaN;
            f["shoulder_abd_" + s] = Ok(j.Shoulder, j.Elbow, j.Hip)
                ? AngleBetween(p[j.Elbow].X - p[j.Shoulder].X, p[j.Elbow].Y - p[j.Shoulder].Y, p[j.Hip].X - p[j.Shoulder].X, p[j.Hip].Y - p[j.Shoulder].Y)
                : double.NaN;
            f["elbow_flex_" + s] = Ok(j.Shoulder, j.Elbow, j.Wrist) ? 180 - JointAngle(p[j.Shoulder], p[j.Elbow], p[j.Wrist]) : double.NaN;
        }
        if (Ok(LShoulder, RShoulder, LHip, RHip))
        {
            double hx = (p[LHip].X + p[RHip].X) / 2, hy = (p[LHip].Y + p[RHip].Y) / 2;
            double sx = (p[LShoulder].X + p[RShoulder].X) / 2, sy = (p[LShoulder].Y + p[RShoulder].Y) / 2;
            double tx = sx - hx, ty = sy - hy;                         // tronco, verso l'alto = y negativa
            f["trunk_flex"] = AngleBetween(tx, ty, 0, -1);
            f["trunk_lateral"] = Math.Atan2(tx, -ty) * 180 / Math.PI;
            double shW = Math.Max(Math.Sqrt(Math.Pow(p[LShoulder].X - p[RShoulder].X, 2) + Math.Pow(p[LShoulder].Y - p[RShoulder].Y, 2)), 1e-3);
            foreach (var s in new[] { 'L', 'R' })
            {
                var j = Side(s);
                f["shoulder_hike_" + s] = p[j.Ear].Confidence >= minConfidence
                    ? Math.Sqrt(Math.Pow(p[j.Ear].X - p[j.Shoulder].X, 2) + Math.Pow(p[j.Ear].Y - p[j.Shoulder].Y, 2)) / shW
                    : double.NaN;
            }
        }
        else
        {
            f["trunk_flex"] = f["trunk_lateral"] = f["shoulder_hike_L"] = f["shoulder_hike_R"] = double.NaN;
        }
        if (Ok(LKnee, RKnee, LAnkle, RAnkle))
        {
            double kneeW = Math.Abs(p[LKnee].X - p[RKnee].X), ankW = Math.Abs(p[LAnkle].X - p[RAnkle].X);
            double scale = Math.Max(1, Math.Abs(p[LHip].X - p[RHip].X));   // larghezza del bacino in pixel
            f["knee_valgus"] = ankW > 0.3 * scale ? kneeW / ankW : 1;
        }
        else f["knee_valgus"] = double.NaN;
        return f;
    }
}

/// <summary>Filtro One Euro (Casiez et al., 2012) per togliere il tremolio dei punti senza ritardo eccessivo.</summary>
public sealed class OneEuroFilter(double freq = 30, double minCutoff = 1.5, double beta = 0.3, double dCutoff = 1)
{
    private double[]? _x, _dx;
    private static double Alpha(double cutoff, double freq) => 1 / (1 + 1 / (2 * Math.PI * cutoff) * freq);

    public double[] Filter(double[] v)
    {
        if (_x is null || _x.Length != v.Length) { _x = (double[])v.Clone(); _dx = new double[v.Length]; return (double[])v.Clone(); }
        var outv = new double[v.Length];
        double ad = Alpha(dCutoff, freq);
        for (int i = 0; i < v.Length; i++)
        {
            double dx = (v[i] - _x[i]) * freq, dxh = ad * dx + (1 - ad) * _dx![i];
            double a = Alpha(minCutoff + beta * Math.Abs(dxh), freq);
            outv[i] = a * v[i] + (1 - a) * _x[i];
            _dx[i] = dxh;
        }
        _x = outv;
        return (double[])outv.Clone();
    }

    public void Reset() { _x = null; _dx = null; }
}
