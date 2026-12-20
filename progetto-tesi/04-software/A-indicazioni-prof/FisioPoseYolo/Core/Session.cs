using System.Text.Json;
using System.Text.Json.Serialization;

namespace FisioPoseYolo.Core;

public sealed record RepMetrics(double Peak, double Rom, double DurationS, double TimeToPeakS, double HoldS);

public sealed record RepResult(int Index, char Side, double Peak, double Rom, double DurationS, double HoldS, double Quality, string[] Errors);

/// <summary>Risultato dell'elaborazione di un'immagine.</summary>
public sealed record FrameResult(bool Person, bool Calibrated, double Primary, int Reps, bool Active, char Side,
    IReadOnlyList<string> Errors, RepResult? NewRep);

/// <summary>
/// Conta le ripetizioni con due soglie (isteresi): la ripetizione inizia quando la misura supera Start
/// e finisce quando torna sotto End. Usa i tempi reali, quindi funziona anche se gli fps variano.
/// </summary>
public sealed class RepCounter(double start, double end, double minPeak, double minDurationS)
{
    private bool _active;
    private double _peak, _startT, _lastRestT;
    public int Count { get; private set; }
    public bool Active => _active;

    /// <returns>(inizio, fine, picco) quando una ripetizione valida si chiude, altrimenti null.</returns>
    public (double Start, double End, double Peak)? Update(double v, double t)
    {
        if (double.IsNaN(v)) return null;
        if (!_active)
        {
            if (v < end) _lastRestT = t;
            if (v > start) { _active = true; _startT = _lastRestT; _peak = v; }
            return null;
        }
        _peak = Math.Max(_peak, v);
        if (v >= end) return null;
        _active = false;
        _lastRestT = t;
        if (_peak < minPeak || t - _startT < minDurationS) return null;
        Count++;
        return (_startT, t, _peak);
    }
}

/// <summary>Una seduta di esercizio: calibrazione, regole d'errore in tempo reale, ripetizioni e punteggio.</summary>
public sealed class ExerciseSession
{
    private readonly ExerciseDef _ex;
    private readonly RepCounter _counter;
    private readonly OneEuroFilter _filter = new();
    private readonly List<(double T, double Primary, string[] Hits)> _trace = [];
    private readonly List<Dictionary<string, double>> _rest = [];
    private readonly Dictionary<string, double> _persistSince = [];
    private readonly bool _autoSide;
    private Dictionary<string, double>? _baseline;
    private readonly DateTime _started = DateTime.Now;

    public string Patient { get; }
    public char Side { get; private set; }
    public List<RepResult> Reps { get; } = [];
    /// <summary>Funzione che parla (testo, tipo). Cosa dire e quando lo decide l'allenatore vocale (Coach).</summary>
    public Action<string, string> Say { get; set; } = (_, _) => { };
    public Coach Coach { get; }
    public ExerciseDef Exercise => _ex;

    public ExerciseSession(ExerciseDef ex, char side = 'A', string patient = "paziente")
    {
        _ex = ex;
        Patient = patient;
        Coach = new Coach((text, kind) => Say(text, kind));
        _autoSide = ex.Unilateral && side == 'A';
        Side = ex.Unilateral ? (side == 'A' ? 'L' : side) : 'B';
        _counter = new RepCounter(ex.Start, ex.End, 0.35 * ex.Target, ex.MinDurationS);
    }

    private char S => Side == 'B' ? 'L' : Side;

    /// <summary>Angoli che, se c'è il corpo 3D (InstantHMR), si prendono dal 3D: non dipendono da come il paziente è girato.</summary>
    public static readonly string[] Angles3D =
        ["knee_flex_L", "knee_flex_R", "hip_flex_L", "hip_flex_R", "shoulder_abd_L", "shoulder_abd_R", "elbow_flex_L", "elbow_flex_R", "trunk_flex"];
    private readonly Dictionary<string, double> _smooth3D = new();

    /// <param name="body3D">angoli dal corpo 3D completo (BodyMesh.Features), facoltativi</param>
    public FrameResult Process(IReadOnlyList<Point2>? points, double t, IReadOnlyDictionary<string, double>? body3D = null)
    {
        if (points is null)
        {
            _counter.Update(double.NaN, t);
            return new(false, _baseline is not null, double.NaN, _counter.Count, _counter.Active, Side, [], null);
        }
        // filtro sulle coordinate, confidenze invariate
        var flat = _filter.Filter(points.SelectMany(p => new[] { p.X, p.Y }).ToArray());
        var pts = points.Select((p, i) => new Point2(flat[2 * i], flat[2 * i + 1], p.Confidence)).ToArray();
        var f = Features2D.Compute(pts);
        if (body3D is not null)
        {
            foreach (var k in Angles3D)
            {
                if (!body3D.TryGetValue(k, out var v) || double.IsNaN(v)) continue;
                // media mobile leggera: il corpo 3D è stimato fotogramma per fotogramma
                _smooth3D[k] = _smooth3D.TryGetValue(k, out var old) ? 0.6 * old + 0.4 * v : v;
                f[k] = _smooth3D[k];
            }
        }
        else _smooth3D.Clear();

        if (_autoSide && !_counter.Active)
        {
            double vL = _ex.Primary(f, 'L'), vR = _ex.Primary(f, 'R');
            if (!double.IsNaN(vL) || !double.IsNaN(vR))
            {
                char best = double.IsNaN(vR) || vL >= vR ? 'L' : 'R';
                double vb = Math.Max(Nz(vL), Nz(vR)), vc = Nz(_ex.Primary(f, Side));
                if (vb > _ex.End && vb - vc > 5) Side = best;
            }
        }

        double prim = _ex.Primary(f, S);
        if (_baseline is null && !double.IsNaN(prim) && prim < _ex.End)
        {
            _rest.Add(f);
            if (_rest.Count >= 20)   // circa un secondo di immobilità iniziale
                _baseline = f.Keys.ToDictionary(k => k, k => Median(_rest.Select(r => r[k]).Where(v => !double.IsNaN(v))));
        }

        var hits = new List<string>();
        if (_baseline is not null && (_counter.Active || prim > _ex.Start))
        {
            foreach (var r in _ex.FrameRules)
            {
                if (r.Check(f, _baseline, S))
                {
                    _persistSince.TryAdd(r.Key, t);
                    if (t - _persistSince[r.Key] >= 0.25) hits.Add(r.Key);
                }
                else _persistSince.Remove(r.Key);
            }
        }
        _trace.Add((t, prim, hits.ToArray()));
        if (_baseline is not null) Coach.Frame(hits, t);

        RepResult? rep = null;
        var w = _counter.Update(prim, t);
        if (w is not null) rep = FinishRep(w.Value.Start, w.Value.End);
        return new(true, _baseline is not null, prim, _counter.Count, _counter.Active, Side, hits, rep);
    }

    private RepResult FinishRep(double t0, double t1)
    {
        var seg = _trace.Where(x => x.T >= t0 && x.T <= t1 && !double.IsNaN(x.Primary)).ToList();
        var m = Metrics(seg.Select(x => (x.T, x.Primary)).ToList());
        var frameErr = seg.SelectMany(x => x.Hits).ToHashSet();
        var repErr = _ex.RepRules.Where(r => r.Check(m, _ex)).Select(r => r.Key).ToList();
        var errors = frameErr.Union(repErr).OrderBy(e => e).ToArray();

        double romS = Math.Min(1, m.Peak / _ex.Target);
        double formS = Math.Max(0, 1 - 0.3 * errors.Count(e => e is not ("shallow" or "partial")));
        double tempoS = Math.Min(1, m.DurationS / 1.4);
        if (_ex.HoldS > 0) tempoS *= Math.Min(1, 0.5 + 0.5 * m.HoldS / _ex.HoldS);
        double quality = 100 * (0.4 * romS + 0.35 * formS + 0.25 * tempoS);

        var rep = new RepResult(Reps.Count + 1, S, m.Peak, m.Rom, m.DurationS, m.HoldS, quality, errors);
        Reps.Add(rep);

        Coach.Rep(rep.Index, errors, t1);
        return rep;
    }

    public static RepMetrics Metrics(IReadOnlyList<(double T, double V)> s)
    {
        if (s.Count == 0) return new(double.NaN, double.NaN, 0, 0, 0);
        var (tPeak, peak) = s.MaxBy(x => x.V);
        double min = s.Min(x => x.V), tol = Math.Max(0.07 * peak, 2);
        double hold = 0;
        for (int i = 1; i < s.Count; i++)
            if (s[i].V >= peak - tol && s[i - 1].V >= peak - tol) hold += s[i].T - s[i - 1].T;
        return new(peak, peak - min, s[^1].T - s[0].T, tPeak - s[0].T, hold);
    }

    public object Summary() => new
    {
        patient = Patient,
        exercise = _ex.Id,
        exercise_label = _ex.Label,
        side = Side.ToString(),
        date = _started.ToString("yyyy-MM-ddTHH:mm:ss"),
        target = _ex.Target,
        n_reps = Reps.Count,
        n_correct = Reps.Count(r => r.Errors.Length == 0),
        peak_mean = Reps.Count > 0 ? Reps.Average(r => r.Peak) : (double?)null,
        rom_mean = Reps.Count > 0 ? Reps.Average(r => r.Rom) : (double?)null,
        duration_mean = Reps.Count > 0 ? Reps.Average(r => r.DurationS) : (double?)null,
        quality_mean = Reps.Count > 0 ? Reps.Average(r => r.Quality) : (double?)null,
        errors = Reps.SelectMany(r => r.Errors).GroupBy(e => e).ToDictionary(g => g.Key, g => g.Count()),
        source = "FisioPoseYolo (C# + YOLO26 pose, angoli 2D)",
        reps = Reps,
    };

    public string SummaryJson() => JsonSerializer.Serialize(Summary(), new JsonSerializerOptions
    {
        WriteIndented = true,
        NumberHandling = JsonNumberHandling.AllowNamedFloatingPointLiterals,
        Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
    });

    private static double Nz(double v) => double.IsNaN(v) ? double.NegativeInfinity : v;
    private static double Median(IEnumerable<double> xs)
    {
        var a = xs.Order().ToArray();
        return a.Length == 0 ? double.NaN : a.Length % 2 == 1 ? a[a.Length / 2] : (a[a.Length / 2 - 1] + a[a.Length / 2]) / 2;
    }
}
