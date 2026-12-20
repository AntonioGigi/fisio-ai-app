namespace FisioPoseYolo.Core;

/// <summary>
/// Piccolo motore di disegno 3D in software: proietta la superficie del corpo (triangoli) sull'immagine,
/// con profondità (z-buffer) e luce, e restituisce i pixel ARGB semi-trasparenti da sovrapporre al video.
/// Niente dipendenze grafiche: funziona uguale su Windows e nei test.
/// </summary>
public static class MeshRaster
{
    /// <param name="verts">vertici x,y,z in metri nella camera (y in basso, z avanti)</param>
    /// <param name="faces">triangoli (3 indici ciascuno)</param>
    /// <param name="f">lunghezza focale in pixel; centro dell'immagine = (w/2, h/2)</param>
    /// <param name="color">colore RGB della sagoma</param>
    /// <param name="alpha">opacità 0-1 della parte piena; i bordi sono più luminosi (effetto vetro)</param>
    /// <param name="scale">disegna a una risoluzione ridotta di questo fattore (2 = metà) per andare più veloce</param>
    /// <param name="dots">disegna anche i vertici visibili come puntini luminosi (aspetto "a nuvola di punti" sulla superficie)</param>
    public static int[] Render(float[] verts, int[] faces, double f, int w, int h, (byte R, byte G, byte B) color, double alpha = 0.55, int scale = 2,
        int[]? into = null, bool dots = false)
    {
        int W = w / scale, H = h / scale;
        double fs = f / scale, cx = W / 2.0, cy = H / 2.0;
        int n = verts.Length / 3;
        var px = new float[n]; var py = new float[n];
        for (int i = 0; i < n; i++)
        {
            double z = Math.Max(verts[3 * i + 2], 0.05);
            px[i] = (float)(fs * verts[3 * i] / z + cx);
            py[i] = (float)(fs * verts[3 * i + 1] / z + cy);
        }
        var zbuf = new float[W * H]; Array.Fill(zbuf, float.MaxValue);
        var shade = new float[W * H];
        // luce dall'alto-davanti, in coordinate della camera
        const double lx = 0.25, ly = -0.6, lz = -0.76;
        for (int t = 0; t + 2 < faces.Length; t += 3)
        {
            int a = faces[t], b = faces[t + 1], c = faces[t + 2];
            // normale del triangolo
            double ux = verts[3 * b] - verts[3 * a], uy = verts[3 * b + 1] - verts[3 * a + 1], uz = verts[3 * b + 2] - verts[3 * a + 2];
            double vx = verts[3 * c] - verts[3 * a], vy = verts[3 * c + 1] - verts[3 * a + 1], vz = verts[3 * c + 2] - verts[3 * a + 2];
            double nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.Sqrt(nx * nx + ny * ny + nz * nz);
            if (nl < 1e-12) continue;
            nx /= nl; ny /= nl; nz /= nl;
            // direzione verso la camera dal centro del triangolo
            double mx = (verts[3 * a] + verts[3 * b] + verts[3 * c]) / 3, my = (verts[3 * a + 1] + verts[3 * b + 1] + verts[3 * c + 1]) / 3,
                   mz = (verts[3 * a + 2] + verts[3 * b + 2] + verts[3 * c + 2]) / 3, ml = Math.Sqrt(mx * mx + my * my + mz * mz);
            double facing = Math.Abs(-(nx * mx + ny * my + nz * mz) / ml);      // 1 = di fronte, 0 = di taglio
            double diffuse = Math.Abs(nx * lx + ny * ly + nz * lz);
            float s = (float)(0.35 * diffuse + 0.65 * (1 - facing));            // 0..1: bordo (rim) più luminoso
            Triangle(px[a], py[a], (float)mz, px[b], py[b], px[c], py[c], s, W, H, zbuf, shade);
        }
        // puntini: i vertici non nascosti da altre parti del corpo
        bool[]? dot = null;
        if (dots)
        {
            dot = new bool[W * H];
            for (int i = 0; i < n; i++)
            {
                int x = (int)px[i], y = (int)py[i];
                if (x < 0 || y < 0 || x >= W || y >= H) continue;
                int k = y * W + x;
                if (zbuf[k] != float.MaxValue && verts[3 * i + 2] <= zbuf[k] + 0.04f) dot[k] = true;
            }
        }
        var outp = into ?? new int[W * H];
        for (int i = 0; i < W * H; i++)
        {
            if (zbuf[i] == float.MaxValue) { outp[i] = 0; continue; }
            double s = shade[i];
            double k = 0.55 + 0.45 * s, white = s * s * 0.5;
            int r = (int)Math.Min(255, color.R * k + 255 * white), g = (int)Math.Min(255, color.G * k + 255 * white), bl = (int)Math.Min(255, color.B * k + 255 * white);
            int al = (int)(255 * Math.Clamp(alpha * (0.6 + 0.6 * s), 0, 1));
            if (dot is not null && dot[i])
            {
                r = Math.Min(255, (r + 255 * 2) / 3); g = Math.Min(255, (g + 255 * 2) / 3); bl = Math.Min(255, (bl + 255 * 2) / 3);
                al = Math.Max(al, 230);
            }
            outp[i] = (al << 24) | (r << 16) | (g << 8) | bl;
        }
        return outp;
    }

    private static void Triangle(float x0, float y0, float z, float x1, float y1, float x2, float y2, float s, int W, int H, float[] zbuf, float[] shade)
    {
        int minX = Math.Max(0, (int)Math.Floor(Math.Min(x0, Math.Min(x1, x2)))), maxX = Math.Min(W - 1, (int)Math.Ceiling(Math.Max(x0, Math.Max(x1, x2))));
        int minY = Math.Max(0, (int)Math.Floor(Math.Min(y0, Math.Min(y1, y2)))), maxY = Math.Min(H - 1, (int)Math.Ceiling(Math.Max(y0, Math.Max(y1, y2))));
        if (minX > maxX || minY > maxY) return;
        float area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
        if (Math.Abs(area) < 1e-6f) return;
        for (int y = minY; y <= maxY; y++)
        {
            float pyc = y + 0.5f;
            for (int x = minX; x <= maxX; x++)
            {
                float pxc = x + 0.5f;
                float w0 = (x1 - pxc) * (y2 - pyc) - (x2 - pxc) * (y1 - pyc);
                float w1 = (x2 - pxc) * (y0 - pyc) - (x0 - pxc) * (y2 - pyc);
                float w2 = (x0 - pxc) * (y1 - pyc) - (x1 - pxc) * (y0 - pyc);
                bool inside = area > 0 ? w0 >= 0 && w1 >= 0 && w2 >= 0 : w0 <= 0 && w1 <= 0 && w2 <= 0;
                if (!inside) continue;
                int i = y * W + x;
                if (z < zbuf[i]) { zbuf[i] = z; shade[i] = s; }
            }
        }
    }
}
