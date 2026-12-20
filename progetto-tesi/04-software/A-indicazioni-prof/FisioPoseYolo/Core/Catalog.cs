using System.Text.Json;
using System.Text.Json.Serialization;

namespace FisioPoseYolo.Core;

public sealed class Dosage
{
    [JsonPropertyName("serie")] public int Sets { get; set; }
    [JsonPropertyName("ripetizioni")] public int Reps { get; set; }
    [JsonPropertyName("tenuta_s")] public int HoldS { get; set; }
    [JsonPropertyName("frequenza")] public string Frequency { get; set; } = "";

    public override string ToString()
    {
        var s = Sets > 0 ? $"{Sets} x " : "";
        s += Reps > 0 ? $"{Reps} ripetizioni" : "";
        if (HoldS > 0) s += (Reps > 0 ? ", " : "") + $"tenuta {HoldS} s";
        if (!string.IsNullOrEmpty(Frequency)) s += $" ({Frequency})";
        return s;
    }
}

/// <summary>Un esercizio del catalogo per il lavoro a casa (03-esercizi/catalogo-esercizi-casa.json).</summary>
public sealed class CatalogExercise
{
    [JsonPropertyName("id")] public string Id { get; set; } = "";
    [JsonPropertyName("nome")] public string Name { get; set; } = "";
    [JsonPropertyName("nome_en")] public string NameEn { get; set; } = "";
    [JsonPropertyName("distretto")] public string Region { get; set; } = "";
    [JsonPropertyName("tipo")] public string Kind { get; set; } = "";
    [JsonPropertyName("posizione")] public string Position { get; set; } = "";
    [JsonPropertyName("attrezzi")] public List<string> Equipment { get; set; } = [];
    [JsonPropertyName("livello")] public int Level { get; set; } = 1;
    [JsonPropertyName("indicazioni")] public List<string> Indications { get; set; } = [];
    [JsonPropertyName("obiettivo")] public string Goal { get; set; } = "";
    [JsonPropertyName("esecuzione")] public List<string> Steps { get; set; } = [];
    [JsonPropertyName("dosaggio")] public Dosage Dosage { get; set; } = new();
    [JsonPropertyName("errori_comuni")] public List<string> CommonErrors { get; set; } = [];
    [JsonPropertyName("progressione")] public string Progression { get; set; } = "";
    [JsonPropertyName("regressione")] public string Regression { get; set; } = "";
    [JsonPropertyName("precauzioni")] public string Precautions { get; set; } = "";
    [JsonPropertyName("riferimenti")] public List<string> References { get; set; } = [];
    /// <summary>Id dell'esercizio che il motion capture sa già contare e correggere (Exercises.All), se c'è.</summary>
    [JsonPropertyName("tracciamento")] public string? Tracking { get; set; }
    [JsonPropertyName("figura")] public JsonElement? Figure { get; set; }

    private FigureScene? _scene;
    private bool _sceneParsed;
    public FigureScene? Scene
    {
        get
        {
            if (!_sceneParsed) { _scene = FigureScene.Parse(Figure); _sceneParsed = true; }
            return _scene;
        }
    }

    /// <summary>Ricerca su YouTube del nome inglese (più video) per vedere l'esecuzione.</summary>
    public string VideoUrl => "https://www.youtube.com/results?search_query=" +
        Uri.EscapeDataString((string.IsNullOrWhiteSpace(NameEn) ? Name : NameEn) + " exercise physiotherapy");

    public string SearchText => string.Join(" ", [Name, NameEn, Region, Kind, Position, Goal, .. Equipment, .. Indications]).ToLowerInvariant();
}

public sealed class Reference
{
    [JsonPropertyName("citazione")] public string Citation { get; set; } = "";
    [JsonPropertyName("pmid")] public string? Pmid { get; set; }
    [JsonPropertyName("url")] public string? Url { get; set; }
    [JsonPropertyName("tema")] public string Topic { get; set; } = "";

    public string Link => !string.IsNullOrEmpty(Url) ? Url!
        : !string.IsNullOrEmpty(Pmid) ? $"https://pubmed.ncbi.nlm.nih.gov/{Pmid}/"
        : "https://pubmed.ncbi.nlm.nih.gov/?term=" + Uri.EscapeDataString(Citation);
}

public sealed class ExerciseCatalog
{
    [JsonPropertyName("versione")] public string Version { get; set; } = "";
    [JsonPropertyName("nota")] public string Note { get; set; } = "";
    [JsonPropertyName("riferimenti")] public Dictionary<string, Reference> References { get; set; } = [];
    [JsonPropertyName("esercizi")] public List<CatalogExercise> Exercises { get; set; } = [];

    public CatalogExercise? Find(string id) => Exercises.FirstOrDefault(e => e.Id == id);

    public static ExerciseCatalog Load(string path)
    {
        using var f = File.OpenRead(path);
        return JsonSerializer.Deserialize<ExerciseCatalog>(f, new JsonSerializerOptions { ReadCommentHandling = JsonCommentHandling.Skip })
            ?? new ExerciseCatalog();
    }

    /// <summary>Cerca il catalogo accanto al programma (Data\) o nella cartella 03-esercizi del repository.</summary>
    public static string? DefaultPath()
    {
        var name = "catalogo-esercizi-casa.json";
        var local = Path.Combine(AppContext.BaseDirectory, "Data", name);
        if (File.Exists(local)) return local;
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir is not null)
        {
            var p = Path.Combine(dir.FullName, "03-esercizi", name);
            if (File.Exists(p)) return p;
            dir = dir.Parent;
        }
        return null;
    }

    public IEnumerable<string> Distinct(Func<CatalogExercise, IEnumerable<string>> f) =>
        Exercises.SelectMany(f).Where(s => !string.IsNullOrWhiteSpace(s)).Distinct().OrderBy(s => s);
}
