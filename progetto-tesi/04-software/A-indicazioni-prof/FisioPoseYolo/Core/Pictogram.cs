using SkiaSharp;

namespace FisioPoseYolo.Core;

/// <summary>
/// Disegna l'omino di un esercizio con SkiaSharp: posa iniziale in grigio chiaro (fantasma) e figura animata sopra,
/// con pavimento e attrezzi (sedia, letto, muro, elastico, peso, bastone, gradino, tavolo, asciugamano, palla, cuscino).
/// Funziona anche fuori da Windows, così le immagini della scheda si possono generare dai test.
/// </summary>
public sealed class Pictogram
{
    private readonly FigureScene _s;
    private readonly SKRect _box; // area della scena in cm

    private static readonly SKColor Bg = new(0xF6, 0xF8, 0xFA), Floor = new(0xC9, 0xD1, 0xD9), Ghost = new(0xD5, 0xDB, 0xE1);
    private static readonly SKColor Near = new(0x0B, 0x6E, 0x6E), Far = new(0x7F, 0xBF, 0xBB), Body = new(0x12, 0x4E, 0x5C);
    private static readonly SKColor Wood = new(0xB0, 0x8D, 0x6B), Band = new(0xE5, 0x48, 0x4D), Prop = new(0x8A, 0x96, 0xA3);

    public Pictogram(FigureScene scene)
    {
        _s = scene;
        float minX = float.MaxValue, maxX = float.MinValue, minY = float.MaxValue, maxY = 0;
        for (int i = 0; i <= 8; i++)
        {
            var pts = _s.Solve(FigurePose.Lerp(_s.A, _s.B, i / 8.0));
            foreach (var p in pts.Values)
            {
                minX = Math.Min(minX, (float)p.X); maxX = Math.Max(maxX, (float)p.X);
                minY = Math.Min(minY, (float)p.Y); maxY = Math.Max(maxY, (float)p.Y);
            }
        }
        minY -= (float)FigureScene.HeadR + 4;
        if (Has("sedia")) { minX = Math.Min(minX, -30); maxY = Math.Max(maxY, 0); minY = Math.Min(minY, -100); }
        if (Has("letto") || _s.Base == "letto") { minX -= 6; maxX += 6; }
        if (_s.Props.Any(p => p.StartsWith("muro"))) { minX -= 12; maxX += 12; minY = Math.Min(minY, -150); }
        if (Has("tavolo")) minY = Math.Min(minY, -80);
        foreach (var p in _s.Props.Where(p => p.Contains('@')))
        {
            var a = ParseAnchor(p);
            if (a is null) continue;
            minX = Math.Min(minX, (float)a.Value.X - 4); maxX = Math.Max(maxX, (float)a.Value.X + 4);
            minY = Math.Min(minY, (float)a.Value.Y - 4);
        }
        maxY = Math.Max(maxY, 0);
        _box = new SKRect(minX - 14, minY - 8, maxX + 14, maxY + 8);
    }

    private bool Has(string prop) => _s.Props.Contains(prop);

    /// <summary>Disegna il fotogramma al tempo t (secondi) su un'immagine w x h.</summary>
    public SKBitmap Render(int w, int h, double t, bool ghost = true)
    {
        var bmp = new SKBitmap(w, h, SKColorType.Bgra8888, SKAlphaType.Premul);
        using var c = new SKCanvas(bmp);
        Draw(c, w, h, _s.PoseAt(t), ghost);
        return bmp;
    }

    /// <summary>Due pannelli affiancati: posizione di partenza e posizione finale (per la scheda stampabile).</summary>
    public SKBitmap RenderStartEnd(int w, int h)
    {
        var bmp = new SKBitmap(w * 2 + 10, h, SKColorType.Bgra8888, SKAlphaType.Premul);
        using var c = new SKCanvas(bmp);
        c.Clear(SKColors.White);
        c.Save(); Draw(c, w, h, _s.A, false); c.Restore();
        c.Save(); c.Translate(w + 10, 0); Draw(c, w, h, _s.B, true); c.Restore();
        return bmp;
    }

    private void Draw(SKCanvas c, int w, int h, FigurePose pose, bool ghost)
    {
        using (var bg = new SKPaint { Color = Bg }) c.DrawRect(0, 0, w, h, bg);
        float scale = Math.Min(w / _box.Width, h / _box.Height);
        c.Translate(w / 2f, h / 2f);
        c.Scale(scale);
        c.Translate(-_box.MidX, -_box.MidY);
        float lw = 1f / scale; // 1 pixel in cm

        using var floor = new SKPaint { Color = Floor, StrokeWidth = 3 * lw, IsAntialias = true };
        c.DrawLine(_box.Left, 0, _box.Right, 0, floor);

        var a = _s.Solve(_s.A);
        var cur = _s.Solve(pose);
        DrawFurniture(c, a, lw);
        if (ghost) DrawFigure(c, a, lw, true);
        DrawHeld(c, cur, lw);
        DrawFigure(c, cur, lw, false);
    }

    private void DrawFurniture(SKCanvas c, Dictionary<string, V2> a, float lw)
    {
        using var wood = new SKPaint { Color = Wood, IsAntialias = true, StrokeWidth = 4, StrokeCap = SKStrokeCap.Round, Style = SKPaintStyle.Stroke };
        using var fill = new SKPaint { Color = new SKColor(0xE3, 0xE8, 0xEE), IsAntialias = true };
        using var edge = new SKPaint { Color = Prop, IsAntialias = true, Style = SKPaintStyle.Stroke, StrokeWidth = 2 };
        float px = (float)a["pelvi"].X;
        if (Has("tappetino"))
            c.DrawRoundRect(new SKRect(_box.Left + 6, -2.5f, _box.Right - 6, 0), 1, 1, new SKPaint { Color = new SKColor(0x9F, 0xD8, 0xCF) });
        if (_s.Base == "letto" || Has("letto"))
        {
            // Prono sul bordo: il letto finisce alla spalla, così il braccio pende fuori.
            float right = _s.RestOnTrunk ? (float)a["petto"].X - 2 : _box.Right - 4;
            var r = new SKRect(_box.Left + 4, (float)-FigureScene.BedH, right, (float)-FigureScene.BedH + 14);
            c.DrawRoundRect(r, 3, 3, fill); c.DrawRoundRect(r, 3, 3, edge);
            c.DrawLine(r.Left + 4, r.Bottom, r.Left + 4, 0, wood); c.DrawLine(r.Right - 4, r.Bottom, r.Right - 4, 0, wood);
        }
        if (Has("sedia"))
        {
            float seat = (float)-FigureScene.SeatH, back = _s.Front ? px : px - 16;
            if (_s.Front)
            {
                c.DrawLine(px - 22, seat, px + 22, seat, wood);
                c.DrawLine(px - 20, seat, px - 20, 0, wood); c.DrawLine(px + 20, seat, px + 20, 0, wood);
            }
            else
            {
                c.DrawLine(back, seat, back + 40, seat, wood);
                c.DrawLine(back, seat, back, 0, wood); c.DrawLine(back + 38, seat, back + 38, 0, wood);
                c.DrawLine(back, seat, back - 3, seat - 42, wood);
            }
        }
        if (Has("tavolo"))
        {
            // Il tavolo sta sotto la mano sinistra (lontana) della posa iniziale.
            float tx = (float)a["polso_L"].X, ty = (float)Math.Max(a["polso_L"].Y, -95);
            c.DrawLine(tx - 30, ty, tx + 25, ty, wood);
            c.DrawLine(tx + 20, ty, tx + 20, 0, wood); c.DrawLine(tx - 25, ty, tx - 25, 0, wood);
        }
        if (Has("gradino"))
        {
            var foot = a["caviglia_R"];
            var r = new SKRect((float)foot.X - 12, (float)-FigureScene.StepH, (float)foot.X + 26, 0);
            c.DrawRect(r, fill); c.DrawRect(r, edge);
        }
        foreach (var m in _s.Props.Where(p => p.StartsWith("muro")))
        {
            var xs = a.Values.Select(v => v.X).ToArray();
            float x = m == "muro_dietro" ? (float)xs.Min() - 3 : (float)xs.Max() + 3;
            bool left = m == "muro_dietro";
            if (m == "muro_davanti" && _s.Front) { x = (float)a["polso_R"].X - 4; left = true; } // vista frontale: muro dal lato della mano destra
            else if (m == "muro_davanti") x = (float)Math.Max(a["polso_R"].X, a["polso_L"].X) + 2;
            c.DrawRect(new SKRect(left ? x - 8 : x, -150, left ? x : x + 8, 0), fill);
            c.DrawLine(x, -150, x, 0, edge);
        }
        if (Has("cuscino_piedi"))
        {
            float fx = (float)((a["caviglia_L"].X + a["caviglia_R"].X) / 2);
            c.DrawOval(fx, -2, 20, 4, fill); c.DrawOval(fx, -2, 20, 4, edge);
        }
        if (Has("cuscino"))
        {
            var head = a["testa"];
            float gy = _s.Base == "letto" ? (float)-FigureScene.BedH : 0;
            c.DrawOval((float)head.X, gy - 4, 13, 4, fill); c.DrawOval((float)head.X, gy - 4, 13, 4, edge);
        }
        if (Has("rullo_ginocchia"))
        {
            var k = a["ginocchio_R"];
            float gy = _s.Base == "letto" ? (float)-FigureScene.BedH : 0;
            c.DrawCircle((float)k.X, gy - 6, 6, fill); c.DrawCircle((float)k.X, gy - 6, 6, edge);
        }
    }

    /// <summary>Attrezzi che si muovono con il corpo: elastico, peso, bastone, asciugamano, palla.</summary>
    private void DrawHeld(SKCanvas c, Dictionary<string, V2> p, float lw)
    {
        using var band = new SKPaint { Color = Band, IsAntialias = true, StrokeWidth = 2.2f, Style = SKPaintStyle.Stroke, StrokeCap = SKStrokeCap.Round };
        using var stick = new SKPaint { Color = Wood, IsAntialias = true, StrokeWidth = 3, StrokeCap = SKStrokeCap.Round, Style = SKPaintStyle.Stroke };
        using var prop = new SKPaint { Color = Prop, IsAntialias = true };
        using var towel = new SKPaint { Color = new SKColor(0x5B, 0x8D, 0xEF), IsAntialias = true, StrokeWidth = 3, Style = SKPaintStyle.Stroke, StrokeCap = SKStrokeCap.Round };
        foreach (var pr in _s.Props)
        {
            if (pr.StartsWith("elastico:") || pr.StartsWith("cinghia:"))
            {
                var parts = pr[(pr.IndexOf(':') + 1)..].Split('>');
                var from = FigureScene.Point(p, parts[0]);
                var to = parts[1].StartsWith('@') ? ParseAnchor(pr) : FigureScene.Point(p, parts[1]);
                if (from is null || to is null) continue;
                c.DrawLine(P(from.Value), P(to.Value), pr.StartsWith("cinghia") ? towel : band);
                if (parts[1].StartsWith('@')) c.DrawCircle(P(to.Value), 2.5f, prop);
            }
            else if (pr.StartsWith("peso"))
            {
                foreach (var side in pr == "peso" ? new[] { "L", "R" } : [pr[^1..]])
                {
                    var hnd = p["polso_" + side];
                    c.DrawRoundRect(new SKRect((float)hnd.X - 3, (float)hnd.Y - 5, (float)hnd.X + 3, (float)hnd.Y + 7), 2, 2, prop);
                }
            }
            else if (pr == "bastone")
            {
                var l = p["polso_L"]; var r = p["polso_R"];
                if (_s.Front) { var d = (r - l) * 0.25; c.DrawLine(P(l - d), P(r + d), stick); }
                else
                {
                    // Vista laterale: il bastone esce dalla mano verso l'altra (si vede corto) e prosegue un poco.
                    var dir = V2.Dir(Angle(p["gomito_R"], r));
                    c.DrawLine(P(r - dir * 6), P(r + dir * 6), stick);
                }
            }
            else if (pr == "asciugamano")
            {
                var l = p["polso_L"]; var r = p["polso_R"];
                using var path = new SKPath();
                path.MoveTo(P(l));
                var mid = (l + r) * 0.5 + new V2(4, 0);
                path.QuadTo(P(mid), P(r));
                c.DrawPath(path, towel);
            }
            else if (pr == "palla_ginocchia")
            {
                var k = (p["ginocchio_L"] + p["ginocchio_R"]) * 0.5;
                c.DrawCircle(P(k), 6, prop);
            }
            else if (pr == "palla_mano")
                c.DrawCircle(P(p["polso_R"]), 4.5f, prop);
        }
    }

    private static double Angle(V2 from, V2 to)
    {
        var d = to - from;
        return Math.Atan2(d.X, d.Y) * 180 / Math.PI;
    }

    private V2? ParseAnchor(string prop)
    {
        int i = prop.IndexOf('@');
        if (i < 0) return null;
        var xy = prop[(i + 1)..].Split(',');
        double px = _s.Solve(_s.A)["pelvi"].X;
        return new V2(px + double.Parse(xy[0], System.Globalization.CultureInfo.InvariantCulture),
            -double.Parse(xy[1], System.Globalization.CultureInfo.InvariantCulture));
    }

    private static SKPoint P(V2 v) => new((float)v.X, (float)v.Y);

    private void DrawFigure(SKCanvas c, Dictionary<string, V2> p, float lw, bool ghost)
    {
        float wLimb = 6.5f, wTrunk = 9f;
        using var near = new SKPaint { Color = ghost ? Ghost : Near, StrokeWidth = wLimb, StrokeCap = SKStrokeCap.Round, IsAntialias = true, Style = SKPaintStyle.Stroke };
        using var far = new SKPaint { Color = ghost ? Ghost : Far, StrokeWidth = wLimb, StrokeCap = SKStrokeCap.Round, IsAntialias = true, Style = SKPaintStyle.Stroke };
        using var body = new SKPaint { Color = ghost ? Ghost : Body, StrokeWidth = wTrunk, StrokeCap = SKStrokeCap.Round, IsAntialias = true, Style = SKPaintStyle.Stroke };
        using var head = new SKPaint { Color = ghost ? Ghost : Body, IsAntialias = true };

        void Limbs(string side, SKPaint paint)
        {
            foreach (var (a, b) in FigureScene.Bones) c.DrawLine(P(p[a + side]), P(p[b + side]), paint);
        }

        // Vista laterale: prima il lato lontano (sinistro), poi tronco, poi il lato vicino (destro).
        Limbs("_L", _s.Front ? near : far);
        if (_s.Front)
        {
            c.DrawLine(P(p["spalla_L"]), P(p["spalla_R"]), body);
            c.DrawLine(P(p["anca_L"]), P(p["anca_R"]), body);
        }
        c.DrawLine(P(p["pelvi"]), P(p["petto"]), body);
        var neckEnd = p["petto"] + (p["testa"] - p["petto"]) * 0.45;
        c.DrawLine(P(p["petto"]), P(neckEnd), body);
        c.DrawCircle(P(p["testa"]), (float)FigureScene.HeadR, head);
        Limbs("_R", near);
    }
}
