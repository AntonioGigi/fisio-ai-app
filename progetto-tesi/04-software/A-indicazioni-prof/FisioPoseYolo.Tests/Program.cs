using FisioPoseYolo.Core;

if (args.Length >= 3 && args[0] == "--render") return Render.Run(args[1], args[2], args.Length > 3 ? args[3] : null);

int failed = 0;
void Check(bool ok, string what) { Console.WriteLine((ok ? "OK   " : "FAIL ") + what); if (!ok) failed++; }

// Scheletro sintetico in pixel: persona di fronte, ginocchia flesse di `flex` gradi, tronco inclinato di `trunk` gradi.
Point2[] Body(double flex, double trunk = 0, double armAbd = 0)
{
    var p = new Point2[17];
    double a = flex / 2 * Math.PI / 180;
    for (int s = 0; s < 2; s++)
    {
        double hx = s == 0 ? 320 : 280, hy = 300;                     // L a destra dell'immagine (persona di fronte)
        double kx = hx + Math.Sin(a) * 100 * 0.2, ky = hy + Math.Cos(a) * 100;
        double ax = kx - Math.Sin(a) * 100 * 0.2, ay = ky + Math.Cos(a) * 100;
        // nel piano dell'immagine la flessione si vede come accorciamento: usiamo una vista laterale semplificata
        kx = hx + Math.Sin(a) * 100; ax = kx - Math.Sin(a) * 100;
        int hip = s == 0 ? 11 : 12, knee = s == 0 ? 13 : 14, ank = s == 0 ? 15 : 16;
        p[hip] = new(hx, hy, 0.9); p[knee] = new(kx, ky, 0.9); p[ank] = new(ax, ay, 0.9);
    }
    double t = trunk * Math.PI / 180;
    for (int s = 0; s < 2; s++)
    {
        double sx = (s == 0 ? 320 : 280) + Math.Sin(t) * 150, sy = 300 - Math.Cos(t) * 150;
        int sh = s == 0 ? 5 : 6, el = s == 0 ? 7 : 8, wr = s == 0 ? 9 : 10, ear = s == 0 ? 3 : 4;
        double b = armAbd * Math.PI / 180, dir = s == 0 ? 1 : -1;
        p[sh] = new(sx, sy, 0.9);
        p[el] = new(sx + dir * Math.Sin(b) * 70, sy + Math.Cos(b) * 70, 0.9);
        p[wr] = new(sx + dir * Math.Sin(b) * 140, sy + Math.Cos(b) * 140, 0.9);
        p[ear] = new(sx - dir * 15, sy - 40, 0.9);
    }
    p[0] = new(300, 90, 0.9); p[1] = new(305, 85, 0.9); p[2] = new(295, 85, 0.9);
    return p;
}

// 1. Angoli
var f0 = Features2D.Compute(Body(0));
Check(Math.Abs(f0["knee_flex_L"]) < 1, $"ginocchio teso ~0° (letto {f0["knee_flex_L"]:F1})");
var f90 = Features2D.Compute(Body(90));
Check(Math.Abs(f90["knee_flex_L"] - 90) < 1, $"ginocchio flesso 90° (letto {f90["knee_flex_L"]:F1})");
Check(Math.Abs(Features2D.Compute(Body(0, 30))["trunk_flex"] - 30) < 1, "tronco inclinato 30°");
Check(Math.Abs(Features2D.Compute(Body(0, 0, 90))["shoulder_abd_L"] - 90) < 1, "spalla abdotta 90°");
var low = Body(90); low[13] = low[13] with { Confidence = 0.1 };
Check(double.IsNaN(Features2D.Compute(low)["knee_flex_L"]), "punto poco affidabile: angolo non calcolato");

// 1b. Con il corpo 3D gli angoli articolari vengono dal 3D (lo scheletro 2D di lato inganna)
{
    var s3 = new ExerciseSession(Exercises.Squat);
    var r2 = s3.Process(Body(40), 0);
    var r3 = s3.Process(Body(40), 0.03, new Dictionary<string, double> { ["knee_flex_L"] = 80, ["knee_flex_R"] = 80, ["hip_flex_L"] = double.NaN });
    Check(Math.Abs(r2.Primary - 40) < 2 && r3.Primary > 60, $"angolo 3D usato al posto del 2D (2D {r2.Primary:F0}°, con 3D {r3.Primary:F0}°)");
}

// 2. Seduta di squat simulata a 30 fps
var said = new List<string>();
var sess = new ExerciseSession(Exercises.Squat) { Say = (m, k) => said.Add($"{k}:{m}") };
double t = 0; const double dt = 1.0 / 30;
void Hold(double flex, double sec, double trunk = 0) { for (double x = 0; x < sec; x += dt) { sess.Process(Body(flex, trunk), t); t += dt; } }
void Rep(double peak, double sec, double trunk = 0)
{
    int n = (int)(sec / dt);
    for (int i = 0; i <= n; i++) { double v = peak * Math.Sin(Math.PI * i / n); sess.Process(Body(v, v > 30 ? trunk : 0), t); t += dt; }
    Hold(0, 0.6);
}
Hold(0, 1.5);                 // calibrazione
Rep(95, 2.4);                 // buona
Rep(95, 2.4);                 // buona
Rep(50, 2.4);                 // poco profonda
Rep(95, 0.9);                 // troppo veloce
Rep(95, 2.4, trunk: 60);      // busto troppo inclinato
Check(sess.Reps.Count == 5, $"5 ripetizioni contate (contate {sess.Reps.Count})");
Check(sess.Reps[0].Errors.Length == 0 && sess.Reps[0].Quality > 85, $"rip. 1 corretta, qualità {sess.Reps[0].Quality:F0}");
Check(sess.Reps[2].Errors.Contains("shallow"), "rip. 3 segnalata poco profonda");
Check(sess.Reps[3].Errors.Contains("too_fast"), "rip. 4 segnalata troppo veloce");
Check(sess.Reps[4].Errors.Contains("trunk_lean"), "rip. 5 segnalata per il busto");
Check(said.Count(s => Coach.Cues["trunk_lean"].Say.Any(c => s.EndsWith(c))) == 1, "correzione del busto detta una volta sola");
Check(said.Count(s => s.StartsWith("rep")) == 5, "numero della ripetizione detto a voce ogni volta");
Check(said.Take(4).All(s => s.StartsWith("rep")), "errori brevi: nessuna correzione a metà ripetizione");

// ---------------------------------------------------------------- allenatore vocale
{
    var c = new Coach();
    for (double tt = 0; tt < 7; tt += 0.033) c.Frame(["trunk_lean"], tt);
    Check(c.Log.Count(x => x.Kind == "error") == 1, "errore lungo detto una volta sola in 7 s");
    var c2 = new Coach(); var tails = Enumerable.Range(1, 5).Select(i => c2.Rep(i, ["trunk_lean"])).ToList();
    Check(tails[0] != tails[1] && tails[2] == Coach.Cues["trunk_lean"].Explain && tails.Count(x => x == Coach.Cues["trunk_lean"].Explain) == 1,
        "stesso errore: frasi diverse, spiegazione alla terza");
    var c3 = new Coach(); c3.Rep(1, ["shallow"]);
    Check(c3.Rep(2, []).Length > 0, "errore corretto: lo dice");
    var c4 = new Coach(); var pr = Enumerable.Range(1, 6).Select(i => c4.Rep(i, []).Length > 0).ToArray();
    Check(pr.SequenceEqual([false, false, true, false, false, true]), "complimenti a sfumare (uno ogni 3)");
    Check(new Coach().Rep(1, ["too_fast", "valgus"]) == Coach.Cues["valgus"].Say[0], "prima la correzione più importante");
}

// ---------------------------------------------------------------- guida al posizionamento (COCO)
{
    // persona in piedi al centro, alta `hh` (frazione dell'immagine), immagine 16:9
    Point2[] Stand(double cx, double hh) {
        double[] ys = [0.08, 0.05, 0.05, 0.06, 0.06, 0.2, 0.2, 0.35, 0.35, 0.48, 0.48, 0.52, 0.52, 0.74, 0.74, 0.97, 0.97];
        double[] xs = [0, -0.01, 0.01, -0.02, 0.02, -0.13, 0.13, -0.12, 0.12, -0.12, 0.12, -0.06, 0.06, -0.06, 0.06, -0.06, 0.06];
        return ys.Select((y, i) => new Point2(cx + xs[i] * hh / (16.0 / 9), 0.5 + (y - 0.52) * hh, 0.95)).ToArray();
    }
    Check(Setup.Analyze(Stand(0.5, 0.7), "squat", 16.0 / 9, 120, 120, 120).Ok, "posizionamento corretto");
    Check(Setup.Analyze(Stand(0.5, 0.35), "squat", 16.0 / 9).Issues[0].Key == "too_far", "troppo lontano");
    Check(Setup.Analyze(Stand(0.5, 1.05), "squat", 16.0 / 9).Issues[0].Key == "too_close", "troppo vicino");
    var off = Setup.Analyze(Stand(0.25, 0.7), "squat", 16.0 / 9);
    Check(off.Issues[0].Key == "off_center" && off.Issues[0].Message.Contains("sinistra"), "spostato: direzione del paziente");
    Check(Setup.Analyze(null, "squat", 16.0 / 9).Issues[0].Key == "nobody", "nessuno davanti alla camera");
    Check(Setup.Analyze(Stand(0.5, 0.7), "squat", 16.0 / 9, 20, 20, 20).Issues[0].Key == "dark", "poca luce");
    // braccia: basta la parte superiore del corpo, vicino alla camera, anche senza anche e gambe
    // seduto vicino al portatile: naso a 0.2 dell'altezza, gomiti a 0.75, anche e gambe fuori dall'immagine
    var upperOnly = Stand(0.5, 1).Select((q, i) => q with { Y = 0.2 + (q.Y - 0.06) * 2.04, Confidence = i >= 11 ? 0.05 : 0.95 }).ToArray();
    var ua = Setup.Analyze(upperOnly, "shoulder_abduction", 16.0 / 9, 120, 120, 120);
    Check(ua.Ok, "abduzione spalla: vicino alla camera e senza gambe va bene" + (ua.Ok ? "" : " (" + ua.Issues[0].Key + ")"));
    var tooNear = Stand(0.5, 3.2).Select((q, i) => i >= 11 ? q with { Confidence = 0.05 } : q).ToArray();
    Check(!Setup.Analyze(tooNear, "shoulder_abduction", 16.0 / 9).Ok, "abduzione spalla: viso attaccato alla camera non va bene");
    var baggy = Stand(0.5, 0.7).Select((q, i) => i is 13 or 14 or 11 or 12 ? q with { Confidence = 0.55 } : q).ToArray();
    var ba = Setup.Analyze(baggy, "squat", 16.0 / 9, 120, 120, 120);
    Check(ba.Ok && ba.Issues.Any(i => i.Key == "clothing"), "vestiti larghi: consiglio (pantaloncini) che non blocca la partenza");
    var sv = new SetupVoice(); for (double tt = 0; tt < 4.9; tt += 0.1) sv.Update(new("too_far", "avanti"), tt);
    Check(sv.Log.Count == 1, "voce del posizionamento: non ripete prima di 5 s");
}

// ---------------------------------------------------------------- avatar
{
    var refPath = Path.Combine(AppContext.BaseDirectory, "Data", "references.json");
    var refs = AvatarMath.LoadReferences(refPath);
    Check(Exercises.All.All(e => refs.ContainsKey(e.Id)) && refs["squat"].Poses[0].Length == 33, "pose di riferimento caricate");
    var p0 = refs["squat"].Poses[0]; double W = 1280, H = 720, v = AvatarMath.VFov(W / H);
    var pr = AvatarMath.Project(p0, AvatarMath.Place(p0, v, W, H, 0.7), v, W, H);
    double frac = (pr.Max(q => q.Y) - pr.Min(q => q.Y)) / H;
    Check(frac > 0.55 && frac < 0.75, $"avatar al centro alla distanza giusta ({frac:F2})");
    var pf = AvatarMath.Project(p0, AvatarMath.Place(p0, v, W, H, hipPx: (500, 400), torsoPx: 150), v, W, H);
    Check(Math.Abs((pf[23].X + pf[24].X) / 2 - 500) < 3 && Math.Abs((pf[23].Y + pf[24].Y) / 2 - 400) < 3, "avatar sopra il bacino del paziente");
    var m = AvatarMath.Mirror(p0);
    Check(Math.Abs(m[23][0] + p0[24][0]) < 1e-9, "specchio destra/sinistra");
    var gt = new GhostTimer(refs["squat"], Exercises.Squat);
    int i0 = gt.Index(5), i1 = gt.Index(40);
    Check(i1 > i0, "sagoma fantasma: avanza con il paziente");

    // ---- avatar sopra il paziente, alla sua scala, anche vicino alla camera (portatile)
    int[] cocoFromMp = [0, 2, 5, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
    Point2[] Patient(double[][] pose, AvatarMath.Placement pl, bool upperOnly = false) =>
        AvatarMath.Project(pose, pl, v, W, H).Let(pp => cocoFromMp.Select((mi, ci) =>
            new Point2(pp[mi].X, pp[mi].Y, upperOnly && ci >= 11 ? 0.05 : 0.95)).ToArray());
    var abd = AvatarMath.Prepare(refs["shoulder_abduction"], 'B', 0)[0];
    var truth = new AvatarMath.Placement(0.12, -0.42, -0.9);                       // seduto a 90 cm dal portatile
    var near = Patient(abd, truth, upperOnly: true);                              // anche e gambe fuori dall'immagine
    var est = AvatarMath.PlaceOnPatient(abd, near, v, W, H, front: true, upper: true);
    Check(est is { } e1 && Math.Abs(e1.Z - truth.Z) < 0.05 && Math.Abs(e1.X - truth.X) < 0.03 && Math.Abs(e1.Y - truth.Y) < 0.03,
        $"avatar alla distanza del paziente vicino alla camera (stimata {(-est?.Z ?? 0):F2} m, vera 0.90 m)");
    var sqp = AvatarMath.Prepare(refs["squat"], 'B', 0)[0];
    var truth2 = new AvatarMath.Placement(-0.3, 0.1, -2.6);
    var est2 = AvatarMath.PlaceOnPatient(sqp, Patient(sqp, truth2), v, W, H, front: true);
    Check(est2 is { } e2 && Math.Abs(e2.Z - truth2.Z) < 0.08 && Math.Abs(e2.X - truth2.X) < 0.05, $"avatar sul paziente in piedi (stimata {(-est2?.Z ?? 0):F2} m, vera 2.60 m)");
    var side = AvatarMath.Prepare(refs["shoulder_flexion"], 'L', -90)[0];
    var est3 = AvatarMath.PlaceOnPatient(side, Patient(side, truth, upperOnly: true), v, W, H, front: false, upper: true);
    Check(est3 is { } e3 && Math.Abs(e3.Z - truth.Z) < 0.15, $"avatar di profilo dalla distanza naso-spalle (stimata {(-est3?.Z ?? 0):F2} m)");
    Check(AvatarMath.PlaceOnPatient(abd, null, v, W, H, true) is null, "senza paziente nessun ancoraggio");
    // senza paziente, esercizio delle braccia: testa, busto e braccia alzate tutti dentro l'immagine
    var dpl = AvatarMath.PlaceDefault(abd, v, W, H, upper: true);
    var peak = AvatarMath.Prepare(refs["shoulder_abduction"], 'B', 0).MaxBy(q => -Math.Min(q[15][1], q[16][1]))!;
    var pp2 = AvatarMath.Project(peak, dpl, v, W, H);
    Check(new[] { 0, 11, 12, 13, 14, 15, 16, 23, 24 }.All(i => pp2[i].Y > 0 && pp2[i].Y < H), "braccia alzate dentro l'immagine (posizione senza paziente)");
    // avatar a superficie densa, come il corpo 3D
    var (av, af) = AvatarMesh.Build(abd, truth, upperOnly: true);
    var (fv, ff) = AvatarMesh.Build(sqp, truth2);
    Check(af.Length / 3 > 4000 && ff.Length > af.Length, $"avatar a superficie densa ({ff.Length / 3} triangoli; {af.Length / 3} solo busto e braccia)");
    double fpx = H / 2 / Math.Tan(v * Math.PI / 360);
    var apx = MeshRaster.Render(av, af, fpx, (int)W, (int)H, (255, 196, 92), 0.4, 2, dots: true);
    int lit = apx.Count(q => q != 0);
    Check(lit > 0.08 * apx.Length, $"avatar vicino alla camera: grande nell'immagine ({100.0 * lit / apx.Length:F0}% dei pixel)");
    // la superficie copre i punti del paziente (bacino e spalle) nell'immagine
    Console.WriteLine($"     paziente: naso {near[0].X:F0},{near[0].Y:F0} spalle {near[5].Y:F0} gomiti {near[7].Y:F0}");
    int Hit(double x, double y) => x < 0 || y < 0 || x >= W || y >= H ? 0 : apx[(int)(y / 2) * ((int)W / 2) + (int)(x / 2)];
    Check(Hit(near[5].X, near[5].Y) != 0 && Hit(near[6].X, near[6].Y) != 0 && Hit(near[0].X, near[0].Y) != 0, "la sagoma copre spalle e testa del paziente");
    // immagine di controllo
    using (var bmp2 = new SkiaSharp.SKBitmap((int)W, (int)H))
    {
        using var cv = new SkiaSharp.SKCanvas(bmp2);
        cv.Clear(new SkiaSharp.SKColor(40, 44, 52));
        using var ov = new SkiaSharp.SKBitmap((int)W / 2, (int)H / 2, SkiaSharp.SKColorType.Bgra8888, SkiaSharp.SKAlphaType.Unpremul);
        System.Runtime.InteropServices.Marshal.Copy(apx, 0, ov.GetPixels(), apx.Length);
        cv.DrawBitmap(ov, new SkiaSharp.SKRect(0, 0, (float)W, (float)H));
        using var dot = new SkiaSharp.SKPaint { Color = SkiaSharp.SKColors.Red, IsAntialias = true };
        foreach (var q in near.Where(q => q.Confidence > 0.5)) cv.DrawCircle((float)q.X, (float)q.Y, 6, dot);
        using var fs2 = File.Create(Path.Combine(Path.GetTempPath(), "fisio-avatar-vicino.png"));
        bmp2.Encode(fs2, SkiaSharp.SKEncodedImageFormat.Png, 90);
    }
}
var json = sess.SummaryJson();
Check(json.Contains("\"n_reps\": 5"), "riepilogo JSON con 5 ripetizioni");

// 3. Catalogo degli esercizi a casa
var catPath = ExerciseCatalog.DefaultPath() ?? Path.Combine(AppContext.BaseDirectory, "../../../../../../03-esercizi/catalogo-esercizi-casa.json");
var cat = ExerciseCatalog.Load(catPath);
Check(cat.Exercises.Count >= 100, $"catalogo con almeno 100 esercizi (trovati {cat.Exercises.Count})");
Check(cat.Exercises.Count(e => e.Region == "spalla") >= 30, "almeno 30 esercizi di spalla");
Check(cat.Exercises.Select(e => e.Id).Distinct().Count() == cat.Exercises.Count, "id degli esercizi tutti diversi");
Check(cat.Exercises.All(e => e.References.All(r => cat.References.ContainsKey(r))), "ogni riferimento citato esiste nella bibliografia");
Check(cat.Exercises.All(e => e.Steps.Count > 0 && e.Dosage.Sets > 0), "ogni esercizio ha esecuzione e dosaggio");
var trackIds = Exercises.All.Select(e => e.Id).ToHashSet();
Check(cat.Exercises.Where(e => e.Tracking is not null).All(e => trackIds.Contains(e.Tracking!)), "gli esercizi con webcam puntano a esercizi riconosciuti");
Check(Exercises.All.All(d => cat.Exercises.Any(e => e.Tracking == d.Id)), "ogni esercizio riconosciuto dalla webcam è nel catalogo");
foreach (var key in new[] { "Hopewell2021", "Reinold2004", "Cools2007" }) Check(cat.References[key].Link.Contains("pubmed"), $"riferimento {key} con link PubMed");

// 4. Figure: nessun punto sotto il pavimento, gli esercizi in piedi toccano terra
bool allAbove = true, standOk = true;
foreach (var e in cat.Exercises.Where(e => e.Scene is not null))
{
    var sc = e.Scene!;
    for (double tt = 0; tt < sc.Period; tt += 0.25)
    {
        var pts = sc.Solve(sc.PoseAt(tt));
        if (pts.Values.Any(p => p.Y > 0.5)) { allAbove = false; Console.WriteLine("  sotto il pavimento: " + e.Id); break; }
    }
    if (e.Position == "in piedi" && sc.Base == "terra" && Math.Abs(sc.Solve(sc.A).Values.Max(p => p.Y) + 3.5) > 0.5) { standOk = false; Console.WriteLine("  non appoggia: " + e.Id); }
}
Check(allAbove, "nessuna figura scende sotto il pavimento");
Check(standOk, "le figure in piedi appoggiano a terra");
using (var bmp = new Pictogram(cat.Find("full_can")!.Scene!).Render(320, 240, 1.0))
    Check(bmp.Width == 320 && bmp.GetPixel(160, 120) != default, "disegno della figura animata");

// 5. Archivio pazienti
var root = Path.Combine(Path.GetTempPath(), "fisio-test-" + Guid.NewGuid().ToString("N"));
var store = new PatientStore(root);
var pat = new Patient { Code = "P001", FirstName = "Mario", Diagnosis = "dolore di spalla", BirthDate = new DateTime(1970, 5, 1) };
pat.Tests.Add(new TestResult { Test = "SPADI - Shoulder Pain and Disability Index", Value = 54, Unit = "%" });
pat.Program.Add(new Assignment { ExerciseId = "extrarotazione_elastico", Sets = 3, Reps = 12, TimesPerWeek = 3, Load = "elastico giallo" });
pat.Program.Add(new Assignment { ExerciseId = "abduzione_laterale", Sets = 3, Reps = 10 });
store.Save(pat);
var back = store.LoadAll().Single();
Check(back.Code == "P001" && back.Tests[0].Value == 54 && back.Program.Count == 2 && back.Program[0].Load == "elastico giallo", "paziente salvato e riletto");
pat.Code = "P002";
store.Save(pat, "P001");
Check(store.Exists("P002") && !store.Exists("P001"), "cambio di codice: il vecchio file viene rimosso");
Directory.CreateDirectory(store.SessionsDir);
File.WriteAllText(Path.Combine(store.SessionsDir, "s.json"), new ExerciseSession(Exercises.ShoulderAbduction, 'R', "P002").SummaryJson());
Check(store.Sessions("P002").Count == 1 && store.Sessions("P001").Count == 0, "sedute della webcam collegate al codice paziente");
// archivio cifrato
{
    var pf = Directory.GetFiles(store.PatientsDir, "*.json").Single();
    var raw = File.ReadAllBytes(pf);
    Check(DataCipher.IsEncrypted(raw) && !System.Text.Encoding.UTF8.GetString(raw).Contains("Mario"), "scheda del paziente cifrata sul disco (il nome non si legge)");
    Check(DataCipher.IsEncrypted(File.ReadAllBytes(Path.Combine(store.SessionsDir, "s.json"))) == false, "seduta vecchia ancora in chiaro prima della conversione");
    Check(store.EncryptPlainFiles() == 1 && DataCipher.IsEncrypted(File.ReadAllBytes(Path.Combine(store.SessionsDir, "s.json"))) && store.Sessions("P002").Count == 1,
        "le sedute in chiaro vengono cifrate e restano leggibili");
    var other = DataCipher.Open(Path.Combine(root, "altro"));
    bool refused = false;
    try { other.Decrypt(raw); } catch (System.Security.Cryptography.CryptographicException) { refused = true; }
    Check(refused, "con un'altra chiave i dati non si aprono");
    var saved = store.SaveSession("P002", "squat", new ExerciseSession(Exercises.Squat, 'B', "P002").SummaryJson());
    Check(DataCipher.IsEncrypted(File.ReadAllBytes(saved)) && store.Sessions("P002").Count == 2, "nuova seduta salvata cifrata");
}
// archivio comune: la cartella dati-pazienti del progetto, trovata salendo dalla cartella del programma
{
    var proj = Path.Combine(root, "Progetto");
    var prog = Path.Combine(proj, "04-software", "A-indicazioni-prof", "Programma pronto");
    Directory.CreateDirectory(prog);
    Check(DataRoot.Resolve(prog) == Path.Combine(proj, "dati-pazienti"), "A e B usano la stessa cartella dati-pazienti del progetto");
    var old = Path.Combine(prog, "dati-pazienti", "sedute");
    Directory.CreateDirectory(old);
    File.WriteAllText(Path.Combine(old, "vecchia.json"), "{}");
    Check(DataRoot.MigrateFrom(Path.Combine(prog, "dati-pazienti"), Path.Combine(proj, "dati-pazienti")) == 1 &&
          File.Exists(Path.Combine(proj, "dati-pazienti", "sedute", "vecchia.json")) && !File.Exists(Path.Combine(old, "vecchia.json")),
          "i dati delle versioni precedenti passano nell'archivio comune");
}
// report settimanale
{
    var monday = new DateTime(2026, 12, 14);
    Check(WeeklyReport.MondayOf(new DateTime(2026, 12, 20)) == monday && WeeklyReport.MondayOf(monday) == monday, "lunedì della settimana");
    SessionSummary S(DateTime d, string id, string name, int reps, int ok, double q, Dictionary<string, int>? e = null) =>
        new(d, name, "B", reps, ok, q, 85, "") { ExerciseId = id, Errors = e ?? [], Target = 90 };
    var ss = new List<SessionSummary>
    {
        S(monday.AddDays(-6), "squat", "Squat", 10, 5, 60),                                                  // settimana prima
        S(monday.AddHours(9), "squat", "Squat", 10, 6, 70, new() { ["valgus"] = 4 }),
        S(monday.AddDays(2).AddHours(9), "squat", "Squat", 10, 7, 74, new() { ["valgus"] = 3, ["too_fast"] = 1 }),
        S(monday.AddDays(3).AddHours(18), "sit_to_stand", "Alzarsi dalla sedia", 8, 8, 90),
        S(monday.AddDays(8), "squat", "Squat", 10, 10, 95),                                                  // settimana dopo
    };
    var prog = new List<Assignment> { new() { ExerciseId = "squat_sedia", TimesPerWeek = 3 }, new() { ExerciseId = "marcia_sul_posto", TimesPerWeek = 2 } };
    var map = new Dictionary<string, string> { ["squat_sedia"] = "squat", ["marcia_sul_posto"] = "marching" };
    var d = WeeklyReport.Build(ss, monday, prog, id => map.GetValueOrDefault(id));
    var sq = d.Rows.Single(r => r.ExerciseId == "squat");
    Check(d.Sessions == 3 && d.Planned == 5 && sq.Sessions == 2 && sq.Planned == 3 && sq.Reps == 20 && sq.Correct == 13,
        $"report: sedute e ripetizioni della settimana ({d.Sessions} sedute, {sq.Reps} ripetizioni di squat)");
    Check(sq.Trend is > 11 and < 13, $"report: miglioramento rispetto alla settimana prima (+{sq.Trend:0})");
    Check(d.Rows.Any(r => r.ExerciseId == "marching" && r.Sessions == 0 && r.Planned == 2), "report: esercizio previsto ma non fatto");
    Check(d.Improve.Count > 0 && d.Improve[0].Title.Contains("ginocchia") && d.Improve[0].Text.Contains("7 ripetizioni su 20"),
        $"report: da migliorare l'errore più importante ({d.Improve.FirstOrDefault().Title})");
    Check(d.Good.Any(g => g.Contains("Alzarsi dalla sedia")) && d.Good.Any(g => g.Contains("migliorata")), "report: cosa è andato bene");
    var rh = WeeklyReport.Html(pat, d);
    Check(rh.Contains("Il tuo report della settimana") && rh.Contains("Cosa migliorare") && rh.Contains("<svg") && rh.Contains("lunedì 14 dicembre"),
        "report HTML stampabile con grafico dei giorni");
    var empty = WeeklyReport.Build([], monday);
    Check(empty.Sessions == 0 && empty.NextWeek.Contains("non risultano sedute"), "report di una settimana senza sedute");
    File.WriteAllText(Path.Combine(Path.GetTempPath(), "fisio-report-prova.html"), rh);
}
var html = ProgramSheet.Html(pat, cat);
Check(html.Contains("Rotazione esterna con elastico") && html.Contains("3 serie x 12 ripetizioni") && html.Contains("data:image/png;base64"), "scheda HTML stampabile con figure");
Directory.Delete(root, true);

// ---------------------------------------------------------------- corpo 3D completo (InstantHMR), solo se i modelli ci sono
{
    var dir = Environment.GetEnvironmentVariable("FISIO_HMR_DIR") ?? "/tmp/hmr";
    var img = Environment.GetEnvironmentVariable("FISIO_TEST_IMAGE") ?? "/tmp/yexp/venv/lib/python3.13/site-packages/ultralytics/assets/bus.jpg";
    var model = Path.Combine(dir, "instanthmr-nano-fit1.onnx");
    if (File.Exists(model) && File.Exists(img))
    {
        using var bmp = SkiaSharp.SKBitmap.Decode(img);
        int W = bmp.Width, H = bmp.Height;
        var rgb = new byte[W * H * 3];
        for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { var c = bmp.GetPixel(x, y); int o = (y * W + x) * 3; rgb[o] = c.Red; rgb[o + 1] = c.Green; rgb[o + 2] = c.Blue; }
        using var hmr = new BodyMesh(model, Path.Combine(dir, "mhr-body.onnx"));
        var sw = System.Diagnostics.Stopwatch.StartNew();
        var b = hmr.Predict(rgb, W, H, W * 3, (48, 401, 246, 902));
        Console.WriteLine($"     corpo 3D in {sw.ElapsedMilliseconds} ms (processore)");
        var refj = System.Text.Json.JsonDocument.Parse(File.ReadAllText(Path.Combine(dir, "ref.json"))).RootElement;
        double[] R(string k) => refj.GetProperty(k).EnumerateArray().Select(v => v.GetDouble()).ToArray();
        var tr = R("cam_trans"); var v0 = R("v0"); var k2 = R("j2d_knee_l");
        Check(b.Vertices.Length == 18439 * 3 && hmr.Faces.Length == 36874 * 3, "corpo 3D: 18.439 vertici e 36.874 triangoli");
        Check(Math.Abs(b.Vertices[0] - (v0[0] + tr[0])) < 0.02 && Math.Abs(b.Vertices[2] - (v0[2] + tr[2])) < 0.05, "corpo 3D uguale al codice originale (vertice)");
        Check(Math.Abs(b.Joints2D[22] - k2[0]) < 3 && Math.Abs(b.Joints2D[23] - k2[1]) < 3, "ginocchio sinistro nell'immagine uguale al codice originale");
        var f3 = BodyMesh.Features(b);
        Check(f3["knee_flex_L"] is > 0 and < 60 && f3["trunk_flex"] < 30, $"angoli 3D plausibili (ginocchio {f3["knee_flex_L"]:F0}°, busto {f3["trunk_flex"]:F0}°)");
        sw.Restart();
        var px = MeshRaster.Render(b.Vertices, hmr.Faces, b.Focal, W, H, (127, 231, 255), 0.6, 2);
        Console.WriteLine($"     disegno della sagoma in {sw.ElapsedMilliseconds} ms");
        Check(px.Count(p => p != 0) > 5000, "sagoma 3D disegnata");
        // immagine di controllo
        using var outBmp = bmp.Copy();
        using (var canvas = new SkiaSharp.SKCanvas(outBmp))
        using (var ov = new SkiaSharp.SKBitmap(W / 2, H / 2, SkiaSharp.SKColorType.Bgra8888, SkiaSharp.SKAlphaType.Unpremul))
        {
            System.Runtime.InteropServices.Marshal.Copy(px, 0, ov.GetPixels(), px.Length);
            canvas.DrawBitmap(ov, new SkiaSharp.SKRect(0, 0, W, H));
        }
        using var fs = File.Create(Path.Combine(Path.GetTempPath(), "fisio-corpo3d.png"));
        outBmp.Encode(fs, SkiaSharp.SKEncodedImageFormat.Png, 90);
    }
    else Console.WriteLine("     (modelli InstantHMR non trovati: test del corpo 3D saltati)");
}

Console.WriteLine(failed == 0 ? "\nTutti i test superati." : $"\n{failed} test falliti.");
return failed == 0 ? 0 : 1;

static class Ext
{
    public static TOut Let<TIn, TOut>(this TIn x, Func<TIn, TOut> f) => f(x);
}
