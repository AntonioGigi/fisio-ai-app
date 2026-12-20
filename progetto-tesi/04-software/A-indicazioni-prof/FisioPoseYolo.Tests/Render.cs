using FisioPoseYolo.Core;
using SkiaSharp;

/// <summary>Genera le immagini partenza/arrivo di ogni esercizio del catalogo (per la scheda e per i controlli).</summary>
static class Render
{
    public static int Run(string catalogPath, string outDir, string? only = null)
    {
        var cat = ExerciseCatalog.Load(catalogPath);
        Directory.CreateDirectory(outDir);
        int n = 0;
        foreach (var ex in cat.Exercises)
        {
            if (only is not null && !ex.Id.Contains(only)) continue;
            if (ex.Scene is null) { Console.WriteLine("senza figura: " + ex.Id); continue; }
            using var bmp = new Pictogram(ex.Scene).RenderStartEnd(300, 240);
            using var img = SKImage.FromBitmap(bmp);
            using var data = img.Encode(SKEncodedImageFormat.Png, 90);
            File.WriteAllBytes(Path.Combine(outDir, ex.Id + ".png"), data.ToArray());
            n++;
        }
        Console.WriteLine($"{n} immagini in {outDir}");
        return 0;
    }
}
