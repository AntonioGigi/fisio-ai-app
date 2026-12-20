namespace FisioPoseYolo.Core;

using F = IReadOnlyDictionary<string, double>;

public sealed record FrameRule(string Key, string Message, Func<F, F, char, bool> Check);
public sealed record RepRule(string Key, string Message, Func<RepMetrics, ExerciseDef, bool> Check);

/// <summary>Definizione di un esercizio: misura principale, soglie del contatore e regole d'errore.</summary>
public sealed record ExerciseDef(
    string Id, string Label, string View, string Intro, bool Unilateral,
    double Target, double Start, double End, double MinDurationS, double HoldS,
    Func<F, char, double> Primary, FrameRule[] FrameRules, RepRule[] RepRules)
{
    public ExerciseDef WithTarget(double target) => this with { Target = target };
}

/// <summary>
/// Gli esercizi della beta di Antonio, con le stesse soglie, adattati agli angoli 2D di YOLO
/// (vedi 03-esercizi/esercizi.json per il database completo).
/// </summary>
public static class Exercises
{
    private static double B(F b, string k, double d) => b.TryGetValue(k, out var v) && !double.IsNaN(v) ? v : d;
    private static readonly RepRule TooFast = new("too_fast", "Più lentamente, controlla il movimento", (r, _) => r.DurationS < 1.4);

    public static readonly ExerciseDef Squat = new(
        "squat", "Squat", "Telefono o webcam di fronte o di tre quarti, a 2-3 metri: devi vederti dalla testa ai piedi.",
        "Piedi alla larghezza delle spalle. Scendi lentamente come per sederti, con il busto dritto, e risali.",
        false, 90, 20, 12, 0.5, 0,
        (f, _) => (f["knee_flex_L"] + f["knee_flex_R"]) / 2,
        [
            new("trunk_lean", "Tieni il busto più dritto", (f, b, s) => f["trunk_flex"] > 45),
            new("valgus", "Spingi le ginocchia verso l'esterno", (f, b, s) => f["knee_valgus"] < 0.75 && (f["knee_flex_L"] + f["knee_flex_R"]) / 2 > 35),
            new("asymmetry", "Distribuisci il peso su entrambe le gambe", (f, b, s) => Math.Abs(f["knee_flex_L"] - f["knee_flex_R"]) > 15),
        ],
        [new("shallow", "Scendi di più", (r, e) => r.Peak < 0.85 * e.Target), TooFast]);

    public static readonly ExerciseDef ShoulderAbduction = new(
        "shoulder_abduction", "Abduzione di spalla", "Webcam di fronte a te, a 2 metri: devono vedersi testa, busto e braccia.",
        "Braccio lungo il fianco, gomito disteso. Alzalo di lato fino all'altezza della spalla e riabbassalo piano.",
        true, 90, 25, 18, 0.5, 0,
        (f, s) => f["shoulder_abd_" + s],
        [
            new("trunk_side", "Non inclinare il busto di lato", (f, b, s) => Math.Abs(f["trunk_lateral"] - B(b, "trunk_lateral", 0)) > 8),
            new("shoulder_hike", "Abbassa la spalla, non portarla verso l'orecchio",
                (f, b, s) => B(b, "shoulder_hike_" + s, f["shoulder_hike_" + s]) - f["shoulder_hike_" + s] > 0.08),
            new("elbow_flexed", "Tieni il gomito disteso", (f, b, s) => f["elbow_flex_" + s] > 30),
        ],
        [new("partial", "Alza di più il braccio", (r, e) => r.Peak < 0.85 * e.Target), TooFast]);

    public static readonly ExerciseDef KneeExtension = new(
        "knee_extension", "Estensione del ginocchio", "Seduto su una sedia, webcam di lato a 2 metri, con la gamba che lavora verso la camera.",
        "Seduto con la schiena appoggiata. Distendi il ginocchio fino a tenere la gamba dritta, tieni un secondo, e torna giù.",
        true, 80, 18, 10, 0.5, 1.0,
        (f, s) => 90 - f["knee_flex_" + s],
        [
            new("trunk_back", "Resta seduto con la schiena dritta", (f, b, s) => f["trunk_flex"] - B(b, "trunk_flex", 0) > 12),
            new("hip_lift", "Non sollevare la coscia dalla sedia", (f, b, s) => f["hip_flex_" + s] - B(b, "hip_flex_" + s, f["hip_flex_" + s]) > 12),
        ],
        [
            new("partial", "Distendi completamente il ginocchio", (r, e) => r.Peak < 0.85 * e.Target),
            new("no_hold", "Mantieni la gamba tesa per un secondo", (r, e) => r.HoldS < 0.8 * e.HoldS),
            TooFast,
        ]);

    // ---------------------------------------------------------------- esercizi aggiunti (v0.5)
    // Soglie iniziali dalla letteratura clinica e dai protocolli di esercizio a casa; da validare nello studio pilota.

    /// <summary>Alzarsi e sedersi dalla sedia (sit-to-stand): misura = estensione delle ginocchia (0 seduto, 90 in piedi).</summary>
    public static readonly ExerciseDef SitToStand = new(
        "sit_to_stand", "Alzarsi dalla sedia", "Sedia senza ruote contro il muro. Telefono di lato a 2-3 metri: devi vederti dalla testa ai piedi anche in piedi.",
        "Seduto sul bordo della sedia, piedi appoggiati un po' indietro. Porta il busto in avanti, alzati fino a stare dritto, poi siediti piano.",
        false, 85, 20, 12, 0.8, 0,
        (f, _) => 90 - (f["knee_flex_L"] + f["knee_flex_R"]) / 2,
        [
            new("trunk_lean", "Non piegarti troppo in avanti", (f, b, s) => f["trunk_flex"] > 65),
        ],
        [
            new("partial", "Alzati del tutto, con ginocchia e anche distese", (r, e) => r.Peak < 0.85 * e.Target),
            new("too_fast", "Siediti piano, non lasciarti cadere", (r, _) => r.DurationS < 1.8),
        ]);

    /// <summary>Flessione anteriore di spalla, braccio teso in avanti e in alto (vista laterale).</summary>
    public static readonly ExerciseDef ShoulderFlexion = new(
        "shoulder_flexion", "Flessione di spalla", "In piedi, telefono di lato a 2 metri, con il braccio che lavora verso il telefono.",
        "Braccio lungo il fianco, pollice in alto. Alzalo in avanti e in alto fin dove riesci senza dolore, poi riabbassalo piano.",
        true, 150, 25, 18, 0.6, 0,
        (f, s) => f["shoulder_abd_" + s],
        [
            new("back_arch", "Non inarcare la schiena", (f, b, s) => Math.Abs(f["trunk_flex"] - B(b, "trunk_flex", 0)) > 10 && f["shoulder_abd_" + s] > 90),
            new("elbow_flexed", "Tieni il gomito disteso", (f, b, s) => f["elbow_flex_" + s] > 30),
        ],
        [new("partial", "Alza di più il braccio", (r, e) => r.Peak < 0.85 * e.Target), TooFast]);

    /// <summary>Abduzione dell'anca in piedi: gamba tesa di lato (vista frontale).</summary>
    public static readonly ExerciseDef HipAbduction = new(
        "hip_abduction", "Abduzione d'anca in piedi", "Di fronte al telefono a 2-3 metri, vicino a una sedia o a un muro per appoggiarti con una mano.",
        "In piedi dritto, appoggiato con una mano. Porta la gamba tesa di lato, con la punta in avanti, e riportala giù piano.",
        true, 35, 12, 7, 0.5, 0,
        (f, s) => f["hip_flex_" + s],
        [
            new("trunk_side", "Non inclinare il busto di lato", (f, b, s) => Math.Abs(f["trunk_lateral"] - B(b, "trunk_lateral", 0)) > 10),
        ],
        [new("partial", "Porta la gamba un po' più in fuori", (r, e) => r.Peak < 0.8 * e.Target), TooFast]);

    /// <summary>Marcia sul posto: ginocchia alternate verso l'alto (vista laterale), conta ogni gamba.</summary>
    public static readonly ExerciseDef Marching = new(
        "marching", "Marcia sul posto", "Telefono di lato a 2-3 metri, vicino a un muro o a una sedia per sicurezza.",
        "In piedi dritto. Alza un ginocchio verso il petto, appoggia il piede e alterna le gambe, con calma.",
        true, 70, 25, 15, 0.3, 0,
        (f, s) => f["hip_flex_" + s],
        [
            new("lean_back", "Non andare indietro con il busto", (f, b, s) => B(b, "trunk_flex", 0) - f["trunk_flex"] > 12 || f["trunk_flex"] - B(b, "trunk_flex", 0) > 20),
        ],
        [
            new("partial", "Alza di più il ginocchio", (r, e) => r.Peak < 0.8 * e.Target),
            new("too_fast", "Più lentamente, controlla il movimento", (r, _) => r.DurationS < 0.8),
        ]);

    public static readonly ExerciseDef[] All = [Squat, ShoulderAbduction, KneeExtension, SitToStand, ShoulderFlexion, HipAbduction, Marching];
}
