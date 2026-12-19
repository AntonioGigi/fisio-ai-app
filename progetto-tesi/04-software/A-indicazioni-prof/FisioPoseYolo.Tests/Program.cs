using FisioPoseYolo.Core;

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
Check(said.Any(s => s == "error:Tieni il busto più dritto"), "correzione vocale del busto pronunciata");
Check(said.Count(s => s.StartsWith("rep:")) == 5, "numero della ripetizione detto a voce ogni volta");
var json = sess.SummaryJson();
Check(json.Contains("\"n_reps\": 5"), "riepilogo JSON con 5 ripetizioni");

Console.WriteLine(failed == 0 ? "\nTutti i test superati." : $"\n{failed} test falliti.");
return failed == 0 ? 0 : 1;
