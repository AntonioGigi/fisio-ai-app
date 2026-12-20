using System.Drawing.Drawing2D;
using FisioPoseYolo.Core;

namespace FisioPoseYolo.Ui;

/// <summary>
/// Disegna il manichino 3D trasparente (stesse forme della versione B) proiettando le sue parti in prospettiva
/// e dipingendole dalla più lontana alla più vicina. Ogni parte ha il bordo più luminoso (effetto vetro).
/// </summary>
public static class AvatarRenderer
{
    // [punto A, punto B, raggio in A, raggio in B] in metri
    private static readonly (int A, int B, double Ra, double Rb)[] Limbs =
    [
        (11, 13, 0.052, 0.042), (13, 15, 0.040, 0.030), (12, 14, 0.052, 0.042), (14, 16, 0.040, 0.030),
        (23, 25, 0.085, 0.058), (25, 27, 0.056, 0.040), (24, 26, 0.085, 0.058), (26, 28, 0.056, 0.040),
        (29, 31, 0.040, 0.030), (30, 32, 0.040, 0.030),
    ];
    private static readonly (int I, double R)[] Joints =
        [(11, 0.056), (12, 0.056), (13, 0.043), (14, 0.043), (15, 0.034), (16, 0.034), (25, 0.06), (26, 0.06), (27, 0.042), (28, 0.042)];

    public static void Draw(Graphics g, double[][] pose, AvatarMath.Placement pl, double vfov, int w, int h, Color color)
    {
        var p = AvatarMath.Project(pose, pl, vfov, w, h);
        double f = h / 2.0 / Math.Tan(vfov * Math.PI / 360);
        double R(double r, double depth) => f * r / Math.Max(depth, 0.1);
        var parts = new List<(double Depth, Action Paint)>();

        foreach (var (a, b, ra, rb) in Limbs)
            parts.Add(((p[a].Depth + p[b].Depth) / 2, () => Capsule(g, p[a], p[b], R(ra, p[a].Depth), R(rb, p[b].Depth), color)));
        foreach (var (i, r) in Joints)
            parts.Add((p[i].Depth, () => Ellipse(g, p[i].X, p[i].Y, R(r, p[i].Depth), R(r, p[i].Depth), 0, color)));

        // busto: torace e bacino come ellissi orientate lungo il busto; testa
        var sh = Mid(p[11], p[12]); var hip = Mid(p[23], p[24]);
        double shW = Dist(p[11], p[12]), hipW = Dist(p[23], p[24]);
        double ang = Math.Atan2(sh.Y - hip.Y, sh.X - hip.X) * 180 / Math.PI + 90, torso = Dist(sh, hip);
        var chest = Lerp(hip, sh, 0.66); var pelvis = Lerp(hip, sh, 0.08);
        parts.Add((chest.Depth + 0.02, () => Ellipse(g, chest.X, chest.Y, Math.Max(shW * 0.62, R(0.1, chest.Depth)), torso * 0.46, ang, color)));
        parts.Add((Lerp(hip, sh, 0.33).Depth + 0.03, () => { var c = Lerp(hip, sh, 0.33); Ellipse(g, c.X, c.Y, Math.Max(shW * 0.5, R(0.09, c.Depth)), torso * 0.32, ang, color); }));
        parts.Add((pelvis.Depth + 0.02, () => Ellipse(g, pelvis.X, pelvis.Y, Math.Max(hipW * 0.95, R(0.1, pelvis.Depth)), torso * 0.2, ang, color)));
        var ears = Mid(p[7], p[8]);
        var head = (X: ears.X + (ears.X - sh.X) * 0.12, Y: ears.Y + (ears.Y - sh.Y) * 0.12, Depth: ears.Depth);
        parts.Add((head.Depth, () => Ellipse(g, head.X, head.Y, R(0.085, head.Depth), R(0.115, head.Depth), ang, color)));
        parts.Add(((sh.Depth + ears.Depth) / 2, () => Capsule(g, sh, Lerp(sh, ears, 0.55), R(0.05, sh.Depth), R(0.045, ears.Depth), color)));

        var oldSmooth = g.SmoothingMode;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        foreach (var part in parts.OrderByDescending(x => x.Depth)) part.Paint();
        g.SmoothingMode = oldSmooth;
    }

    private static (double X, double Y, double Depth) Mid((double X, double Y, double Depth) a, (double X, double Y, double Depth) b) => Lerp(a, b, 0.5);
    private static (double X, double Y, double Depth) Lerp((double X, double Y, double Depth) a, (double X, double Y, double Depth) b, double t) =>
        (a.X + (b.X - a.X) * t, a.Y + (b.Y - a.Y) * t, a.Depth + (b.Depth - a.Depth) * t);
    private static double Dist((double X, double Y, double Depth) a, (double X, double Y, double Depth) b) => Math.Sqrt(Math.Pow(a.X - b.X, 2) + Math.Pow(a.Y - b.Y, 2));

    private static void Fill(Graphics g, GraphicsPath path, Color c)
    {
        using var brush = new PathGradientBrush(path)
        {
            CenterColor = Color.FromArgb(60, c),
            SurroundColors = [Color.FromArgb(170, Blend(c, Color.White, 0.45))],
            FocusScales = new PointF(0.55f, 0.55f),
        };
        g.FillPath(brush, path);
        using var pen = new Pen(Color.FromArgb(150, Blend(c, Color.White, 0.6)), 1.2f);
        g.DrawPath(pen, path);
    }
    private static Color Blend(Color a, Color b, double t) =>
        Color.FromArgb((int)(a.R + (b.R - a.R) * t), (int)(a.G + (b.G - a.G) * t), (int)(a.B + (b.B - a.B) * t));

    private static void Ellipse(Graphics g, double cx, double cy, double rx, double ry, double angleDeg, Color c)
    {
        if (rx < 1 || ry < 1 || double.IsNaN(cx) || double.IsNaN(cy)) return;
        using var path = new GraphicsPath();
        path.AddEllipse((float)-rx, (float)-ry, (float)(2 * rx), (float)(2 * ry));
        using var m = new Matrix();
        m.Translate((float)cx, (float)cy); m.Rotate((float)angleDeg);
        path.Transform(m);
        Fill(g, path, c);
    }

    private static void Capsule(Graphics g, (double X, double Y, double Depth) a, (double X, double Y, double Depth) b, double ra, double rb, Color c)
    {
        double dx = b.X - a.X, dy = b.Y - a.Y, len = Math.Sqrt(dx * dx + dy * dy);
        if (len < 1 || double.IsNaN(len)) return;
        double nx = -dy / len, ny = dx / len;
        using var path = new GraphicsPath();
        path.AddPolygon([
            new PointF((float)(a.X + nx * ra), (float)(a.Y + ny * ra)), new PointF((float)(b.X + nx * rb), (float)(b.Y + ny * rb)),
            new PointF((float)(b.X - nx * rb), (float)(b.Y - ny * rb)), new PointF((float)(a.X - nx * ra), (float)(a.Y - ny * ra)),
        ]);
        Fill(g, path, c);
    }
}
