namespace FisioPoseYolo.Core;

/// <summary>
/// Allenatore vocale: decide cosa dire e quando, per non ripetere la stessa frase ogni due secondi.
/// Stesse regole della versione B (wwwroot/coach.js), prese dalla letteratura sull'apprendimento motorio:
/// una correzione alla volta per priorità, a fine ripetizione (subito solo se l'errore dura a lungo),
/// frasi diverse, spiegazione alla terza ripetizione sbagliata di fila, "meglio così" quando si corregge,
/// complimenti non a ogni ripetizione.
/// </summary>
public sealed class Coach
{
    public sealed record Cue(string[] Say, string Explain, int Priority);

    public static readonly IReadOnlyDictionary<string, Cue> Cues = new Dictionary<string, Cue>
    {
        ["trunk_lean"] = new(["Busto più dritto", "Petto in fuori, guarda avanti", "Tieni la schiena dritta"],
            "Il busto si piega troppo: immagina di avere un bastone lungo la schiena e tienilo dritto", 2),
        ["valgus"] = new(["Ginocchia verso l'esterno", "Spingi le ginocchia in fuori", "Ginocchia in linea con i piedi"],
            "Le ginocchia cadono verso l'interno: tienile sopra le punte dei piedi mentre scendi", 1),
        ["asymmetry"] = new(["Peso su tutte e due le gambe", "Carica in modo uguale le due gambe"],
            "Stai caricando di più una gamba: distribuisci il peso in modo uguale", 3),
        ["heel_lift"] = new(["Talloni a terra", "Spingi con i talloni"],
            "I talloni si alzano: tieni il peso sui talloni, come se dovessi sederti indietro", 2),
        ["shoulder_hike"] = new(["Spalla giù", "Allontana la spalla dall'orecchio", "Rilassa la spalla"],
            "La spalla sale verso l'orecchio: abbassala prima di alzare il braccio", 2),
        ["elbow_flexed"] = new(["Gomito disteso", "Braccio lungo, gomito dritto"],
            "Il gomito si piega: tieni il braccio disteso per tutto il movimento", 3),
        ["trunk_back"] = new(["Schiena dritta, non andare indietro", "Resta seduto dritto"],
            "Ti sbilanci all'indietro: tieni la schiena appoggiata e ferma", 2),
        ["hip_lift"] = new(["Coscia ferma sulla sedia", "Non alzare la coscia"],
            "La coscia si stacca dalla sedia: muovi solo la gamba sotto il ginocchio", 2),
        ["trunk_side"] = new(["Busto dritto, non piegarti di lato", "Resta dritto con il busto", "Non inclinarti di lato"],
            "Ti pieghi di lato per aiutarti: tieni le spalle orizzontali e muovi solo l'arto che lavora", 2),
        ["back_arch"] = new(["Non inarcare la schiena", "Pancia in dentro, schiena ferma"],
            "Inarchi la schiena per alzare di più il braccio: stringi la pancia e alza solo fin dove la schiena resta ferma", 2),
        ["lean_back"] = new(["Busto dritto, sopra il bacino", "Non andare indietro con il busto"],
            "Il busto si sposta quando alzi il ginocchio: tienilo dritto, puoi appoggiare una mano al muro", 2),
        ["shallow"] = new(["Scendi un po' di più", "Ancora un po' più giù", "Più profondo, se non senti dolore"],
            "Non arrivi all'obiettivo: scendi un po' di più, sempre senza dolore", 4),
        ["partial"] = new(["Un po' più in alto", "Arriva fino in fondo", "Completa il movimento"],
            "Il movimento è incompleto: arriva fino in fondo, sempre senza dolore", 4),
        ["no_hold"] = new(["Tieni un secondo in alto", "Fermati un attimo in alto"],
            "Non tieni la posizione: conta uno in alto prima di tornare giù", 5),
        ["too_fast"] = new(["Più lentamente", "Con calma, controlla il movimento", "Rallenta"],
            "Vai troppo veloce: conta due secondi a salire e due a scendere", 5),
    };
    private static readonly string[] Praise = ["Bene", "Ottimo", "Perfetto così", "Molto bene", "Così va bene"];
    private static readonly string[] Fixed = ["Meglio, così!", "Ecco, così va bene", "Bravo, corretto"];

    private readonly Action<string, string> _say;
    private readonly Dictionary<string, int> _times = [], _streak = [];
    private readonly Dictionary<string, double> _since = [], _lastLive = [];
    private readonly HashSet<string> _liveSaid = [], _explained = [];
    private string? _lastCue;
    private int _cleanRun, _fixedN;

    public bool CountReps { get; set; } = true;
    public int PraiseEvery { get; init; } = 3;
    public double LongErrorS { get; init; } = 1.2;
    public double CueCooldownS { get; init; } = 8;
    public List<(double T, string Kind, string Text)> Log { get; } = [];

    public Coach(Action<string, string>? say = null) => _say = say ?? ((_, _) => { });

    private static int Prio(string k) => Cues.TryGetValue(k, out var c) ? c.Priority : 9;
    private void Speak(string text, string kind, double t) { Log.Add((t, kind, text)); _say(text, kind); }

    private string? Phrase(string key)
    {
        if (!Cues.TryGetValue(key, out var c)) return null;
        int n = _times.GetValueOrDefault(key);
        _times[key] = n + 1;
        if (_streak.GetValueOrDefault(key) >= 3 && _explained.Add(key)) return c.Explain;
        return c.Say[n % c.Say.Length];
    }

    /// <summary>A ogni immagine, con gli errori attivi in quel momento.</summary>
    public void Frame(IReadOnlyCollection<string> errors, double t)
    {
        foreach (var k in _since.Keys.ToList()) if (!errors.Contains(k)) _since.Remove(k);
        foreach (var k in errors) _since.TryAdd(k, t);
        var longOnes = errors.Where(k => t - _since[k] >= LongErrorS && t - _lastLive.GetValueOrDefault(k, -1e9) >= CueCooldownS)
            .OrderBy(Prio).ToList();
        if (longOnes.Count == 0) return;
        var key = longOnes[0];
        _lastLive[key] = t; _liveSaid.Add(key);
        Speak(Phrase(key) ?? key, "error", t);
    }

    /// <summary>A fine ripetizione. Restituisce la frase aggiunta dopo il numero.</summary>
    public string Rep(int index, IReadOnlyCollection<string> errors, double t = 0, string extra = "")
    {
        var errs = errors.OrderBy(Prio).ToList();
        foreach (var k in _streak.Keys.ToList()) if (!errs.Contains(k)) _streak[k] = 0;
        foreach (var k in errs) _streak[k] = _streak.GetValueOrDefault(k) + 1;
        string tail = "";
        if (errs.Count > 0)
        {
            _cleanRun = 0;
            var k = errs.FirstOrDefault(e => !_liveSaid.Contains(e)) ?? (_liveSaid.Count > 0 ? null : errs[0]);
            if (k is not null) { tail = Phrase(k) ?? ""; _lastCue = k; }
        }
        else
        {
            _cleanRun++;
            if (_lastCue is not null) { tail = Fixed[++_fixedN % Fixed.Length]; _lastCue = null; }
            else if (_cleanRun % PraiseEvery == 0) tail = Praise[(_cleanRun / PraiseEvery - 1) % Praise.Length];
            else tail = extra;
        }
        _liveSaid.Clear();
        var text = string.Join(". ", new[] { CountReps ? index.ToString() : "", tail }.Where(x => x.Length > 0));
        if (text.Length > 0) Speak(text, errs.Count > 0 ? "rep-error" : "rep", t);
        return tail;
    }
}

/// <summary>Voce del posizionamento: dice il problema più importante solo quando cambia o ogni 5 secondi.</summary>
public sealed class SetupVoice(Action<string, string>? say = null, double repeatS = 5)
{
    private string? _last;
    private double _lastT = -1e9;
    public List<string> Log { get; } = [];

    public void Update(SetupIssue? issue, double t)
    {
        var key = issue?.Key ?? "ok";
        if (key == _last && t - _lastT < repeatS) return;
        if (key == "ok" && _last == "ok") return;
        _last = key; _lastT = t;
        var text = issue?.Message ?? "Perfetto, resta così";
        Log.Add(text);
        say?.Invoke(text, issue is null ? "ok" : "setup");
    }
}
