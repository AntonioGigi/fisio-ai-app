using System.Text.Json;
using System.Text.Json.Serialization;

namespace FisioPoseYolo.Core;

/// <summary>Risultato di un test clinico o di una scala in una certa data.</summary>
public sealed class TestResult
{
    public DateTime Date { get; set; } = DateTime.Today;
    public string Test { get; set; } = "";
    public double? Value { get; set; }
    public string Unit { get; set; } = "";
    public string Side { get; set; } = "";
    public string Notes { get; set; } = "";
}

/// <summary>Esercizio del catalogo assegnato al paziente, con il dosaggio personalizzato.</summary>
public sealed class Assignment
{
    public string ExerciseId { get; set; } = "";
    public int Sets { get; set; }
    public int Reps { get; set; }
    public int HoldS { get; set; }
    public int TimesPerWeek { get; set; } = 5;
    public string Side { get; set; } = "";
    public string Load { get; set; } = "";
    public string Notes { get; set; } = "";
    public DateTime Start { get; set; } = DateTime.Today;
    public bool Active { get; set; } = true;
}

/// <summary>
/// Scheda del paziente. Il codice è obbligatorio e identifica il paziente nelle sedute del motion capture;
/// nome e cognome sono facoltativi e restano solo su questo PC (cartella dati-pazienti, esclusa da GitHub).
/// </summary>
public sealed class Patient
{
    public string Code { get; set; } = "";
    public string FirstName { get; set; } = "";
    public string LastName { get; set; } = "";
    public DateTime? BirthDate { get; set; }
    public string Sex { get; set; } = "";
    public double? HeightCm { get; set; }
    public double? WeightKg { get; set; }
    public string Dominance { get; set; } = "";
    public string Job { get; set; } = "";
    public string Sport { get; set; } = "";

    public string Diagnosis { get; set; } = "";
    public string Region { get; set; } = "";
    public string AffectedSide { get; set; } = "";
    public DateTime? OnsetDate { get; set; }
    public string Surgery { get; set; } = "";
    public DateTime? SurgeryDate { get; set; }
    public string History { get; set; } = "";
    public string Medications { get; set; } = "";
    public string Comorbidities { get; set; } = "";
    public string Precautions { get; set; } = "";
    public string Goals { get; set; } = "";
    public string Notes { get; set; } = "";
    public bool ConsentSigned { get; set; }
    public DateTime? ConsentDate { get; set; }

    public List<TestResult> Tests { get; set; } = [];
    public List<Assignment> Program { get; set; } = [];
    public DateTime Created { get; set; } = DateTime.Now;
    public DateTime Updated { get; set; } = DateTime.Now;

    [JsonIgnore] public string DisplayName =>
        string.IsNullOrWhiteSpace(FirstName + LastName) ? Code : $"{Code} - {LastName} {FirstName}".Trim();

    [JsonIgnore] public int? Age => BirthDate is null ? null
        : DateTime.Today.Year - BirthDate.Value.Year - (DateTime.Today.DayOfYear < BirthDate.Value.DayOfYear ? 1 : 0);

    [JsonIgnore] public double? Bmi => HeightCm is > 0 && WeightKg is > 0 ? WeightKg / Math.Pow(HeightCm.Value / 100, 2) : null;
}

/// <summary>Archivio locale: un file JSON per paziente in dati-pazienti\pazienti.</summary>
public sealed class PatientStore(string root)
{
    public static readonly JsonSerializerOptions Json = new()
    {
        WriteIndented = true,
        Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
    };

    public string Root { get; } = root;
    public string PatientsDir => Path.Combine(Root, "pazienti");
    public string SessionsDir => Path.Combine(Root, "sedute");

    public static PatientStore Default() => new(Path.Combine(AppContext.BaseDirectory, "dati-pazienti"));

    public static string SafeCode(string code) =>
        string.Concat(code.Trim().Select(ch => char.IsLetterOrDigit(ch) || ch is '-' or '_' ? ch : '_'));

    public List<Patient> LoadAll()
    {
        if (!Directory.Exists(PatientsDir)) return [];
        var list = new List<Patient>();
        foreach (var f in Directory.GetFiles(PatientsDir, "*.json"))
        {
            try { if (JsonSerializer.Deserialize<Patient>(File.ReadAllText(f), Json) is { } p) list.Add(p); }
            catch (JsonException) { /* file rovinato: lo salta, non blocca l'archivio */ }
        }
        return list.OrderBy(p => p.Code, StringComparer.OrdinalIgnoreCase).ToList();
    }

    public bool Exists(string code) => File.Exists(FileOf(code));

    private string FileOf(string code) => Path.Combine(PatientsDir, SafeCode(code) + ".json");

    public void Save(Patient p, string? oldCode = null)
    {
        if (string.IsNullOrWhiteSpace(p.Code)) throw new ArgumentException("Il codice paziente è obbligatorio.");
        Directory.CreateDirectory(PatientsDir);
        p.Updated = DateTime.Now;
        var file = FileOf(p.Code);
        var tmp = file + ".tmp";
        File.WriteAllText(tmp, JsonSerializer.Serialize(p, Json));
        File.Move(tmp, file, true);
        if (oldCode is not null && SafeCode(oldCode) != SafeCode(p.Code) && File.Exists(FileOf(oldCode))) File.Delete(FileOf(oldCode));
    }

    public void Delete(string code)
    {
        if (File.Exists(FileOf(code))) File.Delete(FileOf(code));
    }

    /// <summary>Sedute registrate dal motion capture per questo codice paziente (riepiloghi JSON).</summary>
    public List<SessionSummary> Sessions(string code)
    {
        var list = new List<SessionSummary>();
        if (!Directory.Exists(SessionsDir)) return list;
        foreach (var f in Directory.GetFiles(SessionsDir, "*.json"))
        {
            try
            {
                using var doc = JsonDocument.Parse(File.ReadAllText(f));
                var r = doc.RootElement;
                if (!string.Equals(r.GetProperty("patient").GetString(), code.Trim(), StringComparison.OrdinalIgnoreCase)) continue;
                double? D(string k) => r.TryGetProperty(k, out var v) && v.ValueKind == JsonValueKind.Number ? v.GetDouble() : null;
                list.Add(new SessionSummary(
                    DateTime.TryParse(r.GetProperty("date").GetString(), out var d) ? d : File.GetCreationTime(f),
                    r.TryGetProperty("exercise_label", out var l) ? l.GetString() ?? "" : r.GetProperty("exercise").GetString() ?? "",
                    r.TryGetProperty("side", out var s) ? s.GetString() ?? "" : "",
                    (int)(D("n_reps") ?? 0), (int)(D("n_correct") ?? 0), D("quality_mean"), D("peak_mean"), f));
            }
            catch (Exception e) when (e is JsonException or KeyNotFoundException or InvalidOperationException) { }
        }
        return list.OrderByDescending(s => s.Date).ToList();
    }
}

public sealed record SessionSummary(DateTime Date, string Exercise, string Side, int Reps, int Correct, double? Quality, double? Peak, string File);

/// <summary>Test e scale cliniche proposti nella scheda (si può sempre scrivere un test libero).</summary>
public static class ClinicalTests
{
    public sealed record Def(string Name, string Unit, string Region, string Note);

    public static readonly Def[] All =
    [
        new("NRS dolore (0-10)", "punti", "generale", "0 = nessun dolore, 10 = peggiore immaginabile"),
        new("PSFS - Patient Specific Functional Scale", "punti (0-10)", "generale", "media delle attività scelte dal paziente"),
        new("Tampa Scale of Kinesiophobia (TSK-11)", "punti (11-44)", "generale", "paura del movimento"),
        new("SPADI - Shoulder Pain and Disability Index", "% (0-100)", "spalla", "più alto = peggio"),
        new("QuickDASH", "punti (0-100)", "spalla/arto superiore", "più alto = peggio"),
        new("DASH", "punti (0-100)", "arto superiore", "più alto = peggio"),
        new("Constant-Murley Score", "punti (0-100)", "spalla", "più alto = meglio"),
        new("Oxford Shoulder Score", "punti (0-48)", "spalla", "più alto = meglio"),
        new("ASES", "punti (0-100)", "spalla", "più alto = meglio"),
        new("WORC", "% (0-100)", "spalla", "cuffia dei rotatori"),
        new("ROM flessione spalla", "gradi", "spalla", "goniometro, attivo"),
        new("ROM abduzione spalla", "gradi", "spalla", "goniometro, attivo"),
        new("ROM rotazione esterna spalla", "gradi", "spalla", "a 0° o 90° di abduzione"),
        new("ROM rotazione interna spalla", "gradi", "spalla", "a 90° di abduzione o livello vertebrale"),
        new("Forza rotatori esterni (dinamometro)", "kg", "spalla", "media di 3 prove"),
        new("Forza muscolare MRC", "grado (0-5)", "generale", "specificare il muscolo nelle note"),
        new("Forza di presa (dinamometro)", "kg", "mano", "Jamar, posizione 2"),
        new("PRTEE (gomito laterale)", "punti (0-100)", "gomito", "epicondilalgia"),
        new("NDI - Neck Disability Index", "% (0-100)", "collo", "più alto = peggio"),
        new("ODI - Oswestry Disability Index", "% (0-100)", "lombare", "più alto = peggio"),
        new("Roland-Morris (RMDQ)", "punti (0-24)", "lombare", "più alto = peggio"),
        new("HOOS", "punti (0-100)", "anca", "più alto = meglio"),
        new("KOOS", "punti (0-100)", "ginocchio", "più alto = meglio"),
        new("WOMAC", "punti (0-96)", "anca/ginocchio", "più alto = peggio"),
        new("Lysholm", "punti (0-100)", "ginocchio", "più alto = meglio"),
        new("ROM flessione ginocchio", "gradi", "ginocchio", "goniometro"),
        new("LEFS - Lower Extremity Functional Scale", "punti (0-80)", "arto inferiore", "più alto = meglio"),
        new("FAAM", "% (0-100)", "caviglia", "più alto = meglio"),
        new("Timed Up and Go (TUG)", "secondi", "equilibrio", "oltre 13,5 s rischio di caduta (anziani)"),
        new("30 s Chair Stand", "ripetizioni", "equilibrio/forza", "alzate dalla sedia in 30 s"),
        new("5 Times Sit-to-Stand", "secondi", "equilibrio/forza", ""),
        new("Berg Balance Scale", "punti (0-56)", "equilibrio", "sotto 45 rischio di caduta"),
        new("Stazione monopodalica", "secondi", "equilibrio", "occhi aperti, massimo 30 s"),
        new("Velocità del cammino (10 m)", "m/s", "equilibrio", ""),
    ];
}
