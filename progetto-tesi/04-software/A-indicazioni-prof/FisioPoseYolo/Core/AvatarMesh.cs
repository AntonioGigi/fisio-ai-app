namespace FisioPoseYolo.Core;

/// <summary>
/// Superficie 3D continua dell'avatar (migliaia di triangoli) costruita dallo scheletro di riferimento a 33 punti:
/// arti come tronchi di cono arrotondati, busto, bacino e testa come ellissoidi. Si disegna con MeshRaster,
/// lo stesso motore del corpo 3D del paziente, così avatar e paziente hanno lo stesso aspetto "a vetro".
/// </summary>
public static class AvatarMesh
{
    // [punto A, punto B, raggio in A, raggio in B] in metri (stesse proporzioni del manichino della versione B)
    private static readonly (int A, int B, double Ra, double Rb)[] Limbs =
    [
        (11, 13, 0.055, 0.045), (13, 15, 0.043, 0.032), (12, 14, 0.055, 0.045), (14, 16, 0.043, 0.032),
        (23, 25, 0.088, 0.060), (25, 27, 0.058, 0.040), (24, 26, 0.088, 0.060), (26, 28, 0.058, 0.040),
        (29, 31, 0.042, 0.032), (30, 32, 0.042, 0.032), (15, 19, 0.032, 0.026), (16, 20, 0.032, 0.026),
    ];

    /// <summary>
    /// Vertici (x, y, z in metri nella camera: y verso il basso, z = distanza) e triangoli dell'avatar.
    /// pose: 33 punti (x = sinistra del corpo, y in basso, z avanti); pl: posizione nella stanza (come AvatarMath.Project).
    /// </summary>
    /// <param name="upperOnly">solo la parte superiore (testa, busto, bacino, braccia): per gli esercizi delle braccia,
    /// che il paziente può fare anche seduto e vicino alla camera</param>
    public static (float[] Verts, int[] Faces) Build(double[][] pose, AvatarMath.Placement pl, bool upperOnly = false)
    {
        // nella camera: x a destra, y in basso, z lontano (convenzione di MeshRaster e del corpo 3D)
        var p = pose.Select(q => new V(q[0] + pl.X, q[1] - pl.Y, -(q[2] + pl.Z))).ToArray();
        var b = new Builder();
        foreach (var (a, c, ra, rc) in Limbs) if (!upperOnly || a < 23) b.Capsule(p[a], p[c], ra, rc);

        V sh = (p[11] + p[12]) * 0.5, hip = (p[23] + p[24]) * 0.5, up = (sh - hip).Norm(), side = (p[11] - p[12]);
        double shW = side.Len(), hipW = (p[23] - p[24]).Len(), torso = (sh - hip).Len();
        var right = side.Norm();
        var fwd = V.Cross(right, up).Norm();
        right = V.Cross(up, fwd).Norm();
        // torace, addome, bacino
        b.Ellipsoid(hip + up * (0.66 * torso), right * Math.Max(0.6 * shW, 0.11), up * (0.30 * torso), fwd * 0.11);
        b.Ellipsoid(hip + up * (0.33 * torso), right * Math.Max(0.48 * shW, 0.10), up * (0.24 * torso), fwd * 0.095);
        b.Ellipsoid(hip + up * (0.06 * torso), right * Math.Max(0.85 * hipW, 0.12), up * (0.17 * torso), fwd * 0.10);
        // collo e testa (dalle orecchie)
        V ears = (p[7] + p[8]) * 0.5, head = ears + up * 0.03;
        b.Capsule(sh, sh + (ears - sh) * 0.6, 0.05, 0.045);
        b.Ellipsoid(head, right * 0.08, up * 0.115, fwd * 0.095);
        // articolazioni arrotondate
        foreach (var (i, r) in new[] { (11, 0.058), (12, 0.058), (13, 0.046), (14, 0.046), (25, 0.062), (26, 0.062), (27, 0.042), (28, 0.042) })
            if (!upperOnly || i < 23)
                b.Ellipsoid(p[i], new V(r, 0, 0), new V(0, r, 0), new V(0, 0, r));
        return (b.Verts.ToArray(), b.Faces.ToArray());
    }

    internal readonly record struct V(double X, double Y, double Z)
    {
        public static V operator +(V a, V b) => new(a.X + b.X, a.Y + b.Y, a.Z + b.Z);
        public static V operator -(V a, V b) => new(a.X - b.X, a.Y - b.Y, a.Z - b.Z);
        public static V operator *(V a, double k) => new(a.X * k, a.Y * k, a.Z * k);
        public double Len() => Math.Sqrt(X * X + Y * Y + Z * Z);
        public V Norm() { double l = Len(); return l < 1e-9 ? new(0, 1, 0) : this * (1 / l); }
        public static V Cross(V a, V b) => new(a.Y * b.Z - a.Z * b.Y, a.Z * b.X - a.X * b.Z, a.X * b.Y - a.Y * b.X);
    }

    private sealed class Builder
    {
        public readonly List<float> Verts = [];
        public readonly List<int> Faces = [];
        private const int Ring = 28, Rows = 22;

        private int Add(V v) { Verts.Add((float)v.X); Verts.Add((float)v.Y); Verts.Add((float)v.Z); return Verts.Count / 3 - 1; }

        /// <summary>Griglia (righe x Ring) chiusa intorno, con le righe unite a strisce.</summary>
        private void Grid(int start, int rows)
        {
            for (int r = 0; r + 1 < rows; r++)
                for (int k = 0; k < Ring; k++)
                {
                    int a = start + r * Ring + k, b = start + r * Ring + (k + 1) % Ring, c = a + Ring, d = b + Ring;
                    Faces.AddRange([a, c, b, b, c, d]);
                }
        }

        /// <summary>Tronco di cono da a a b con le estremità a semisfera.</summary>
        public void Capsule(V a, V b, double ra, double rb)
        {
            var axis = b - a;
            double len = axis.Len();
            if (len < 1e-6) return;
            var w = axis * (1 / len);
            var u = V.Cross(w, Math.Abs(w.Y) < 0.9 ? new V(0, 1, 0) : new V(1, 0, 0)).Norm();
            var v = V.Cross(w, u);
            int start = Verts.Count / 3, rows = 0;
            const int capRows = 6;
            int bodyRows = Math.Max(4, (int)Math.Ceiling(len / 0.018));   // un anello ogni ~2 cm: puntini fitti come il corpo 3D
            // semisfera in a (da -90° a 0°), tronco, semisfera in b (da 0° a 90°)
            for (int s = 0; s <= 2 * capRows + bodyRows; s++, rows++)
            {
                double phi, along, r;
                if (s < capRows) { phi = -Math.PI / 2 + s / (double)capRows * Math.PI / 2; along = ra * Math.Sin(phi); r = ra * Math.Cos(phi); }
                else if (s <= capRows + bodyRows) { double k = (s - capRows) / (double)bodyRows; along = k * len; r = ra + (rb - ra) * k; }
                else { phi = (s - capRows - bodyRows) / (double)capRows * Math.PI / 2; along = len + rb * Math.Sin(phi); r = rb * Math.Cos(phi); }
                var c = a + w * along;
                for (int k = 0; k < Ring; k++)
                {
                    double ang = 2 * Math.PI * k / Ring;
                    Add(c + u * (r * Math.Cos(ang)) + v * (r * Math.Sin(ang)));
                }
            }
            Grid(start, rows);
        }

        /// <summary>Ellissoide di centro c e semiassi ex, ey, ez (vettori).</summary>
        public void Ellipsoid(V c, V ex, V ey, V ez)
        {
            int start = Verts.Count / 3;
            for (int s = 0; s <= Rows; s++)
            {
                double phi = -Math.PI / 2 + Math.PI * s / Rows;
                for (int k = 0; k < Ring; k++)
                {
                    double ang = 2 * Math.PI * k / Ring;
                    Add(c + ey * Math.Sin(phi) + ex * (Math.Cos(phi) * Math.Cos(ang)) + ez * (Math.Cos(phi) * Math.Sin(ang)));
                }
            }
            Grid(start, Rows + 1);
        }
    }
}
