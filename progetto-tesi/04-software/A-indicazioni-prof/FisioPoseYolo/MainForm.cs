using System.Diagnostics;
using System.Drawing.Drawing2D;
using OpenCvSharp;
using OpenCvSharp.Extensions;
using SkiaSharp;
using YoloDotNet;
using YoloDotNet.ExecutionProvider.DirectML;
using YoloDotNet.Models;
using FisioPoseYolo.Core;
using FisioPoseYolo.Ui;
using YoloDotNet.Extensions;
using Microsoft.ML.OnnxRuntime;
using KeyPoint = YoloDotNet.Models.KeyPoint;
using Size = System.Drawing.Size;
using Point = System.Drawing.Point;

namespace FisioPoseYolo;

/// <summary>
/// Finestra principale: apre la webcam, stima la posa con YOLO26 pose e disegna lo scheletro
/// della persona inquadrata con gli angoli articolari principali.
/// In modalità esercizio conta le ripetizioni, segnala gli errori (a schermo e a voce)
/// e alla fine salva il riepilogo della seduta in dati-pazienti\sedute accanto al programma.
/// Tutto avviene sul PC, offline: nessuna immagine viene inviata in rete.
/// </summary>
public sealed class MainForm : Form
{
    private const double PersonConfidence = 0.5;   // soglia per accettare una persona
    private const double PointConfidence = 0.5;    // soglia per disegnare un punto del corpo
    private const double Iou = 0.7;                // ignorato da YOLO26 (senza NMS), richiesto dall'API

    private readonly ComboBox _cameraBox = new() { DropDownStyle = ComboBoxStyle.DropDownList, Width = 110 };
    private readonly ComboBox _modelBox = new() { DropDownStyle = ComboBoxStyle.DropDownList, Width = 260 };
    private readonly CheckBox _mirrorBox = new() { Text = "Effetto specchio", Checked = true, AutoSize = true };
    private readonly CheckBox _anglesBox = new() { Text = "Mostra angoli", Checked = true, AutoSize = true };
    private readonly ComboBox _exerciseBox = new() { DropDownStyle = ComboBoxStyle.DropDownList, Width = 190 };
    private readonly ComboBox _sideBox = new() { DropDownStyle = ComboBoxStyle.DropDownList, Width = 90 };
    private readonly TextBox _patientBox = new() { Width = 140, PlaceholderText = "codice paziente" };
    private readonly CheckBox _voiceBox = new() { Text = "Voce", Checked = true, AutoSize = true };
    private readonly CheckBox _avatarBox = new() { Text = "Avatar 3D", Checked = true, AutoSize = true };
    private readonly CheckBox _silhouetteBox = new() { Text = "Sagoma", Checked = true, AutoSize = true };
    private readonly CheckBox _leadBox = new() { Text = "Avatar guida il ritmo", Checked = true, AutoSize = true };
    private readonly CheckBox _meshBox = new() { Text = "Corpo 3D", Checked = true, AutoSize = true };
    private readonly CheckBox _guideBox = new() { Text = "Guida posizione", Checked = true, AutoSize = true };
    private readonly Button _skipButton = new() { Text = "Inizia subito", AutoSize = true, Enabled = false };
    private volatile bool _skipRequested;
    private readonly Label _hint = new() { AutoSize = true, ForeColor = Color.DimGray };
    private readonly Button _startButton = new() { Text = "Avvia", Width = 90 };
    private readonly Label _status = new() { AutoSize = true, Text = "Pronto." };
    private readonly PictureBox _view = new() { Dock = DockStyle.Fill, SizeMode = PictureBoxSizeMode.Zoom, BackColor = Color.Black };
    private readonly ListView _angleList = new()
    {
        Dock = DockStyle.Right, Width = 230, View = View.Details, FullRowSelect = true, HeaderStyle = ColumnHeaderStyle.Nonclickable,
    };

    private CancellationTokenSource? _cts;
    private Task? _loop;
    private readonly Voice _voice = new();
    private ExerciseSession? _session;   // null = misura libera

    /// <param name="patient">codice paziente già compilato (dalla scheda del paziente)</param>
    /// <param name="exerciseId">esercizio già scelto (id di Exercises.All), null = misura libera</param>
    /// <param name="side">'L', 'R' o 'A' (automatico)</param>
    public MainForm(string? patient = null, string? exerciseId = null, char side = 'A')
    {
        Text = "Fisio AI - Motion capture (YOLO26 pose, versione indicazioni prof)";
        Width = 1280;
        Height = 800;
        StartPosition = FormStartPosition.CenterScreen;

        for (int i = 0; i < 4; i++) _cameraBox.Items.Add($"Webcam {i}");
        _cameraBox.SelectedIndex = 0;
        LoadModelList();

        _angleList.Columns.Add("Articolazione", 130);
        _angleList.Columns.Add("Angolo", 80);

        _exerciseBox.Items.Add("Misura libera (solo angoli)");
        foreach (var ex in Exercises.All) _exerciseBox.Items.Add(ex.Label);
        _exerciseBox.SelectedIndex = 0;
        _sideBox.Items.AddRange(["Automatico", "Sinistro", "Destro"]);
        _sideBox.SelectedIndex = 0;
        _exerciseBox.SelectedIndexChanged += (_, _) => UpdateHint();
        _voiceBox.CheckedChanged += (_, _) => _voice.Enabled = _voiceBox.Checked;
        UpdateHint();

        static Label L(string t) => new() { Text = t, AutoSize = true, Padding = new Padding(0, 6, 0, 0) };
        var bar = new FlowLayoutPanel { Dock = DockStyle.Top, Height = 36, Padding = new Padding(6, 4, 6, 0), WrapContents = false };
        bar.Controls.AddRange([L("Camera:"), _cameraBox, L("Modello:"), _modelBox, _mirrorBox, _anglesBox, _startButton, _status]);
        var bar2 = new FlowLayoutPanel { Dock = DockStyle.Top, Height = 34, Padding = new Padding(6, 0, 6, 0), WrapContents = false };
        bar2.Controls.AddRange([L("Esercizio:"), _exerciseBox, L("Lato:"), _sideBox, L("Paziente:"), _patientBox, _voiceBox, _guideBox, _avatarBox, _leadBox, _meshBox, _silhouetteBox, _skipButton, _hint]);
        foreach (Control c in bar.Controls) c.Margin = new Padding(4, 2, 4, 2);
        foreach (Control c in bar2.Controls) c.Margin = new Padding(4, 2, 4, 2);

        Controls.Add(_view);
        Controls.Add(_angleList);
        Controls.Add(bar2);
        Controls.Add(bar);

        if (!string.IsNullOrWhiteSpace(patient)) _patientBox.Text = patient;
        int exIndex = Array.FindIndex(Exercises.All, e => e.Id == exerciseId);
        if (exIndex >= 0) _exerciseBox.SelectedIndex = exIndex + 1;
        _sideBox.SelectedIndex = side switch { 'L' => 1, 'R' => 2, _ => 0 };
        UpdateHint();

        _startButton.Click += async (_, _) => await ToggleAsync();
        _skipButton.Click += (_, _) => _skipRequested = true;
        FormClosing += async (_, _) => { await StopAsync(); _voice.Dispose(); };
    }

    private ExerciseDef? SelectedExercise => _exerciseBox.SelectedIndex <= 0 ? null : Exercises.All[_exerciseBox.SelectedIndex - 1];

    private void UpdateHint()
    {
        var ex = SelectedExercise;
        _hint.Text = ex is null ? "Mostra lo scheletro e gli angoli, senza contare." : ex.View;
        _sideBox.Enabled = ex?.Unilateral ?? false;
    }

    private void LoadModelList()
    {
        var dir = Path.Combine(AppContext.BaseDirectory, "Models");
        var models = Directory.Exists(dir)
            ? Directory.GetFiles(dir, "*-pose*.onnx").Select(Path.GetFileName).OrderByDescending(n => n).ToArray()
            : [];
        _meshBox.Enabled = MeshModelPaths() is not null;
        if (!_meshBox.Enabled) _meshBox.Checked = false;
        _silhouetteBox.Enabled = SegModelPath() is not null;
        // con il corpo 3D la sagoma piatta è superflua: resta disponibile ma spenta
        if (!_silhouetteBox.Enabled || _meshBox.Checked) _silhouetteBox.Checked = false;
        _modelBox.Items.AddRange(models!);
        if (models.Length > 0)
        {
            // Preferisce il modello più preciso (x), poi l e m.
            var preferred = models.FirstOrDefault(m => m!.Contains("26x")) ?? models[0];
            _modelBox.SelectedItem = preferred;
        }
        else
        {
            _status.Text = "Nessun modello in Models\\: vedi README.";
            _startButton.Enabled = false;
        }
    }

    /// <summary>Modello di segmentazione per la sagoma del corpo (yolo26*-seg.onnx in Models), se presente.</summary>
    private static string? SegModelPath()
    {
        var dir = Path.Combine(AppContext.BaseDirectory, "Models");
        return Directory.Exists(dir) ? Directory.GetFiles(dir, "*-seg*.onnx").OrderBy(n => n).FirstOrDefault() : null;
    }

    /// <summary>
    /// Corpo 3D completo (InstantHMR): Models\instanthmr-*-fit1.onnx + Models\mhr-body.onnx, se presenti.
    /// Preferisce il modello medium (più preciso) al nano.
    /// </summary>
    private static (string Model, string Body)? MeshModelPaths()
    {
        var dir = Path.Combine(AppContext.BaseDirectory, "Models");
        if (!Directory.Exists(dir)) return null;
        var body = Path.Combine(dir, "mhr-body.onnx");
        var model = Directory.GetFiles(dir, "instanthmr-*-fit1.onnx").OrderBy(n => n.Contains("nano") ? 1 : 0).FirstOrDefault();
        return model is not null && File.Exists(body) ? (model, body) : null;
    }

    /// <summary>Apre il corpo 3D sulla scheda grafica (DirectML); se non riesce, sul processore.</summary>
    private static BodyMesh OpenBodyMesh((string Model, string Body) paths)
    {
        try
        {
            var options = new SessionOptions();
            options.AppendExecutionProvider_DML(0);
            return new BodyMesh(paths.Model, paths.Body, options);
        }
        catch (Exception e) when (e is OnnxRuntimeException or EntryPointNotFoundException or DllNotFoundException)
        {
            return new BodyMesh(paths.Model, paths.Body);
        }
    }

    private static readonly Lazy<Dictionary<string, RefMotion>> References =
        new(() => AvatarMath.LoadReferences(Path.Combine(AppContext.BaseDirectory, "Data", "references.json")));

    private async Task ToggleAsync()
    {
        if (_loop is null) Start();
        else await StopAsync();
    }

    private void Start()
    {
        var modelPath = Path.Combine(AppContext.BaseDirectory, "Models", (string)_modelBox.SelectedItem!);
        int cameraIndex = _cameraBox.SelectedIndex;

        var ex = SelectedExercise;
        _session = null;
        _lastRep = null;
        if (ex is not null)
        {
            char side = _sideBox.SelectedIndex switch { 1 => 'L', 2 => 'R', _ => 'A' };
            var patient = string.IsNullOrWhiteSpace(_patientBox.Text) ? "paziente" : _patientBox.Text.Trim();
            _session = new ExerciseSession(ex, side, patient) { Say = _voice.Say };
            _voice.Say(_guideBox.Checked ? "Mettiti davanti alla camera, ti guido io a posizionarti." : ex.Intro + " Resta fermo un attimo per la calibrazione.", "info");
        }

        _cts = new CancellationTokenSource();
        var token = _cts.Token;
        _startButton.Text = "Ferma";
        SetSettingsEnabled(false);
        _status.Text = "Carico il modello...";

        _loop = Task.Run(() => RunLoop(modelPath, cameraIndex, token), token);
        _loop.ContinueWith(t =>
        {
            BeginInvoke(() =>
            {
                if (t.IsFaulted)
                {
                    var msg = t.Exception?.GetBaseException().Message ?? "errore sconosciuto";
                    _status.Text = "Errore.";
                    MessageBox.Show(this, msg, "Fisio AI", MessageBoxButtons.OK, MessageBoxIcon.Error);
                }
                _loop = null;
                _startButton.Text = "Avvia";
                SetSettingsEnabled(true);
                FinishSession();
            });
        }, TaskScheduler.Default);
    }

    private void SetSettingsEnabled(bool on)
    {
        _cameraBox.Enabled = _modelBox.Enabled = _exerciseBox.Enabled = _patientBox.Enabled = on;
        _guideBox.Enabled = _avatarBox.Enabled = _leadBox.Enabled = on;
        _meshBox.Enabled = on && MeshModelPaths() is not null;
        _silhouetteBox.Enabled = on && SegModelPath() is not null;
        _skipButton.Enabled = !on && SelectedExercise is not null;
        _skipRequested = false;
        _sideBox.Enabled = on && (SelectedExercise?.Unilateral ?? false);
    }

    /// <summary>Salva il riepilogo della seduta (se ci sono ripetizioni) e lo mostra.</summary>
    private void FinishSession()
    {
        var s = _session;
        _session = null;
        if (s is null || s.Reps.Count == 0) return;
        string saved;
        try
        {
            var dir = Path.Combine(AppContext.BaseDirectory, "dati-pazienti", "sedute");
            Directory.CreateDirectory(dir);
            var safe = string.Concat(s.Patient.Select(ch => char.IsLetterOrDigit(ch) || ch is '-' or '_' ? ch : '_'));
            var file = Path.Combine(dir, $"{DateTime.Now:yyyy-MM-dd_HH-mm-ss}_{safe}_{s.Exercise.Id}.json");
            File.WriteAllText(file, s.SummaryJson());
            saved = "Seduta salvata in:\n" + file;
        }
        catch (Exception e) { saved = "Non sono riuscito a salvare la seduta: " + e.Message; }

        int ok = s.Reps.Count(r => r.Errors.Length == 0);
        var errors = s.Reps.SelectMany(r => r.Errors).GroupBy(e => e).OrderByDescending(g => g.Count())
            .Select(g => $"  - {ErrorText(s.Exercise, g.Key)}: {g.Count()} volte");
        var text = $"{s.Exercise.Label} ({SideText(s.Side)})\n" +
                   $"Ripetizioni: {s.Reps.Count}, corrette: {ok}\n" +
                   $"Qualità media: {s.Reps.Average(r => r.Quality):F0}/100\n" +
                   $"Escursione media: {s.Reps.Average(r => r.Peak):F0}° (obiettivo {s.Exercise.Target:F0}°)\n" +
                   (errors.Any() ? "Errori:\n" + string.Join("\n", errors) + "\n" : "Nessun errore rilevato.\n") +
                   "\n" + saved;
        _voice.Say($"Fine. {s.Reps.Count} ripetizioni, {ok} corrette.", "info");
        MessageBox.Show(this, text, "Riepilogo seduta", MessageBoxButtons.OK, MessageBoxIcon.Information);
    }

    private static string SideText(char side) => side switch { 'L' => "lato sinistro", 'R' => "lato destro", _ => "entrambi i lati" };

    private static string ErrorText(ExerciseDef ex, string key) =>
        ex.FrameRules.FirstOrDefault(r => r.Key == key)?.Message ?? ex.RepRules.FirstOrDefault(r => r.Key == key)?.Message ?? key;

    private async Task StopAsync()
    {
        if (_loop is null) return;
        _cts?.Cancel();
        try { await _loop; } catch { /* l'errore è già mostrato da Start */ }
        _status.Text = "Fermo.";
    }

    private void RunLoop(string modelPath, int cameraIndex, CancellationToken token)
    {
        // GPU 0 tramite DirectML (sulla RTX 3060 Ti di Matteo il modello x gira in tempo reale).
        using var yolo = new Yolo(new YoloOptions { ExecutionProvider = new DirectMLExecutionProvider(modelPath, 0) });
        // Sagoma del corpo: secondo modello YOLO (segmentazione), facoltativo.
        var segPath = _silhouetteBox.Checked ? SegModelPath() : null;
        using var seg = segPath is null ? null : new Yolo(new YoloOptions { ExecutionProvider = new DirectMLExecutionProvider(segPath, 0) });
        // Corpo 3D completo (18.439 punti di superficie), facoltativo.
        var meshPaths = _meshBox.Checked ? MeshModelPaths() : null;
        using var mesh = meshPaths is null ? null : OpenBodyMesh(meshPaths.Value);
        byte[]? pixels = null;
        int[]? meshPixels = null;

        using var capture = new VideoCapture(cameraIndex, VideoCaptureAPIs.DSHOW);
        if (!capture.IsOpened())
            throw new InvalidOperationException($"Non riesco ad aprire la webcam {cameraIndex}. Controlla che sia collegata e non usata da un altro programma.");
        capture.Set(VideoCaptureProperties.FrameWidth, 1280);
        capture.Set(VideoCaptureProperties.FrameHeight, 720);

        using var frame = new Mat();
        using var bgra = new Mat();
        var clock = Stopwatch.StartNew();
        var sessionClock = Stopwatch.StartNew();
        double fps = 0;
        var session = _session;
        var guide = session is not null ? new ExerciseGuide(session.Exercise, session.Side, _guideBox.Checked, _avatarBox.Checked ? References.Value : null,
            (t, k) => _voice.Say(t, k), lead: _leadBox.Checked) : null;
        double lastLight = -1;

        while (!token.IsCancellationRequested)
        {
            if (!capture.Read(frame) || frame.Empty()) continue;

            // Inferenza sull'immagine originale (non specchiata), così destra e sinistra restano anatomiche.
            Cv2.CvtColor(frame, bgra, ColorConversionCodes.BGR2BGRA);
            PoseEstimation? person;
            Segmentation? body = null;
            using (var sk = new SKBitmap())
            {
                var info = new SKImageInfo(bgra.Width, bgra.Height, SKColorType.Bgra8888, SKAlphaType.Premul);
                sk.InstallPixels(info, bgra.Data, (int)bgra.Step());
                person = yolo.RunPoseEstimation(sk, PersonConfidence, Iou, null)
                    .OrderByDescending(p => p.BoundingBox.Width * p.BoundingBox.Height)  // il paziente è la persona più grande
                    .FirstOrDefault();
                if (seg is not null)
                    body = seg.RunSegmentation(sk, PersonConfidence, 0.5, Iou, null)
                        .Where(x => x.Label.Name == "person").OrderByDescending(x => x.BoundingBox.Width * x.BoundingBox.Height).FirstOrDefault();
            }

            bool mirror = _mirrorBox.Checked;
            double now = sessionClock.Elapsed.TotalSeconds;
            if (guide is not null && now - lastLight > 0.5) { lastLight = now; guide.MeasureLight(frame); }
            var image = frame.ToBitmap();
            // sagoma e avatar si disegnano sull'immagine originale, poi la si specchia; scheletro e scritte dopo
            if (body is not null) DrawSilhouette(image, body);
            Dictionary<string, double>? body3D = null;
            if (mesh is not null && person is not null)
            {
                var bb = person.BoundingBox;
                int stride = (int)frame.Step(), size = stride * frame.Height;
                if (pixels is null || pixels.Length != size) pixels = new byte[size];
                System.Runtime.InteropServices.Marshal.Copy(frame.Data, pixels, 0, size);
                var b3 = mesh.Predict(pixels, frame.Width, frame.Height, stride, (bb.Left, bb.Top, bb.Right, bb.Bottom), bgr: true);
                body3D = BodyMesh.Features(b3);
                meshPixels = MeshRaster.Render(b3.Vertices, mesh.Faces, b3.Focal, frame.Width, frame.Height, (60, 200, 255), 0.5, 2, meshPixels);
                DrawMesh(image, meshPixels, 2);
            }
            var pts = person?.KeyPoints.Select(k => new Point2(k.X, k.Y, k.Confidence)).ToArray();
            FrameResult? res = null;
            if (session is not null && guide is not null)
            {
                if (_skipRequested) { _skipRequested = false; guide.StartCountdown(now); }
                if (guide.Phase == GuidePhase.Exercise) res = session.Process(pts, now, body3D);
                using var g = Graphics.FromImage(image);
                guide.Update(g, image.Width, image.Height, pts, res, now);
            }
            if (mirror) image.RotateFlip(RotateFlipType.RotateNoneFlipX);
            var angles = person is null ? [] : ComputeAngles(person.KeyPoints);
            if (body3D is not null) angles.AddRange(Angles3D(body3D));
            Draw(image, person, mirror, angles);
            if (session is not null && guide is not null)
            {
                if (res is not null) DrawHud(image, session, res);
                if (guide.OutOfSync(now)) DrawBanner(image, "Segui la sagoma: muoviti insieme a lei");
                else DrawGuide(image, guide);
            }

            double dt = clock.Elapsed.TotalSeconds;
            clock.Restart();
            fps = fps == 0 ? 1 / dt : 0.9 * fps + 0.1 / dt;

            BeginInvoke(() =>
            {
                var old = _view.Image;
                _view.Image = image;
                old?.Dispose();
                _status.Text = person is null ? $"{fps:F0} fps - nessuna persona" : $"{fps:F0} fps - persona {person.Confidence:P0}";
                UpdateAngleList(angles);
            });
        }
    }

    private static List<(string Name, double Value)> ComputeAngles(KeyPoint[] k)
    {
        var list = new List<(string, double)>();
        foreach (var (name, a, joint, c) in Skeleton.Angles)
        {
            var value = Skeleton.Angle(k, a, joint, c, PointConfidence);
            if (value is not null) list.Add((name, value.Value));
        }
        return list;
    }

    private static readonly (string Key, string Name)[] Names3D =
    [
        ("knee_flex_L", "Ginocchio sx 3D"), ("knee_flex_R", "Ginocchio dx 3D"), ("hip_flex_L", "Anca sx 3D"), ("hip_flex_R", "Anca dx 3D"),
        ("shoulder_abd_L", "Spalla sx 3D"), ("shoulder_abd_R", "Spalla dx 3D"), ("elbow_flex_L", "Gomito sx 3D"), ("elbow_flex_R", "Gomito dx 3D"),
        ("trunk_flex", "Busto 3D"),
    ];

    /// <summary>Angoli dal corpo 3D, con nomi leggibili, da affiancare a quelli 2D.</summary>
    private static IEnumerable<(string Name, double Value)> Angles3D(Dictionary<string, double> f) =>
        Names3D.Where(n => f.TryGetValue(n.Key, out var v) && !double.IsNaN(v)).Select(n => (n.Name, f[n.Key]));

    /// <summary>Sovrappone il corpo 3D (pixel ARGB a risoluzione ridotta di `scale`) all'immagine.</summary>
    private static void DrawMesh(Bitmap image, int[] argb, int scale)
    {
        int w = image.Width / scale, h = image.Height / scale;
        using var overlay = new Bitmap(w, h, System.Drawing.Imaging.PixelFormat.Format32bppArgb);
        var data = overlay.LockBits(new Rectangle(0, 0, w, h), System.Drawing.Imaging.ImageLockMode.WriteOnly, overlay.PixelFormat);
        for (int y = 0; y < h; y++)
            System.Runtime.InteropServices.Marshal.Copy(argb, y * w, data.Scan0 + y * data.Stride, w);
        overlay.UnlockBits(data);
        using var g = Graphics.FromImage(image);
        g.InterpolationMode = InterpolationMode.Bilinear;
        g.DrawImage(overlay, new Rectangle(0, 0, image.Width, image.Height));
    }

    private void Draw(Bitmap image, PoseEstimation? person, bool mirror, List<(string Name, double Value)> angles)
    {
        if (person is null) return;
        var k = person.KeyPoints;
        int w = image.Width;
        PointF P(int i) => new(mirror ? w - 1 - k[i].X : k[i].X, k[i].Y);
        bool Ok(int i) => k[i].Confidence >= PointConfidence;

        using var g = Graphics.FromImage(image);
        g.SmoothingMode = SmoothingMode.AntiAlias;
        float scale = Math.Max(1f, w / 640f);

        using var bone = new Pen(Color.FromArgb(230, 0, 200, 170), 4 * scale) { StartCap = LineCap.Round, EndCap = LineCap.Round };
        foreach (var (a, b) in Skeleton.Bones)
            if (Ok(a) && Ok(b)) g.DrawLine(bone, P(a), P(b));

        using var joint = new SolidBrush(Color.FromArgb(255, 255, 200, 0));
        float r = 5 * scale;
        for (int i = 0; i < k.Length; i++)
            if (Ok(i)) { var p = P(i); g.FillEllipse(joint, p.X - r, p.Y - r, 2 * r, 2 * r); }

        if (!_anglesBox.Checked) return;
        using var font = new Font("Segoe UI", 11 * scale, FontStyle.Bold, GraphicsUnit.Pixel);
        using var shadow = new SolidBrush(Color.FromArgb(180, 0, 0, 0));
        using var text = new SolidBrush(Color.White);
        foreach (var (name, a, j, c) in Skeleton.Angles)
        {
            var match = angles.FirstOrDefault(x => x.Name == name);
            if (match.Name is null) continue;
            var p = P(j);
            var label = $"{match.Value:F0}°";
            var size = g.MeasureString(label, font);
            g.FillRectangle(shadow, p.X + 8, p.Y - size.Height / 2, size.Width, size.Height);
            g.DrawString(label, font, text, p.X + 8, p.Y - size.Height / 2);
        }
    }

    private RepResult? _lastRep;

    /// <summary>Colora la sagoma del paziente (maschera della segmentazione YOLO) sull'immagine.</summary>
    private static void DrawSilhouette(Bitmap image, Segmentation body)
    {
        var bb = body.BoundingBox;
        int w = bb.Width, h = bb.Height;
        if (w < 2 || h < 2) return;
        var mask = body.BitPackedPixelMask.UnpackPixelMaskToByteArray(w, h);
        using var overlay = new Bitmap(w, h, System.Drawing.Imaging.PixelFormat.Format32bppArgb);
        var data = overlay.LockBits(new Rectangle(0, 0, w, h), System.Drawing.Imaging.ImageLockMode.WriteOnly, overlay.PixelFormat);
        var row = new int[w];
        int fill = Color.FromArgb(110, 40, 220, 150).ToArgb();
        for (int y = 0; y < h; y++)
        {
            for (int x = 0; x < w; x++) row[x] = mask[y * w + x] > 0 ? fill : 0;
            System.Runtime.InteropServices.Marshal.Copy(row, 0, data.Scan0 + y * data.Stride, w);
        }
        overlay.UnlockBits(data);
        using var g = Graphics.FromImage(image);
        g.DrawImage(overlay, bb.Left, bb.Top, w, h);
    }

    /// <summary>Avviso in basso al centro dell'immagine.</summary>
    private static void DrawBanner(Bitmap image, string text)
    {
        using var g = Graphics.FromImage(image);
        g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.AntiAlias;
        float scale = Math.Max(1f, image.Width / 640f);
        using var font = new Font("Segoe UI", 15 * scale, FontStyle.Bold, GraphicsUnit.Pixel);
        using var panel = new SolidBrush(Color.FromArgb(170, 0, 0, 0));
        var size = g.MeasureString(text, font);
        float x = (image.Width - size.Width) / 2, y = image.Height * 0.86f;
        g.FillRectangle(panel, x - 10, y - 6, size.Width + 20, size.Height + 12);
        g.DrawString(text, font, Brushes.White, x, y);
    }

    /// <summary>Riquadro della fase di preparazione: cosa sistemare e barra di avanzamento.</summary>
    private static void DrawGuide(Bitmap image, ExerciseGuide guide)
    {
        using var g = Graphics.FromImage(image);
        g.SmoothingMode = SmoothingMode.AntiAlias;
        float scale = Math.Max(1f, image.Width / 640f);
        using var font = new Font("Segoe UI", 16 * scale, FontStyle.Bold, GraphicsUnit.Pixel);
        using var big = new Font("Segoe UI", 70 * scale, FontStyle.Bold, GraphicsUnit.Pixel);
        using var panel = new SolidBrush(Color.FromArgb(170, 0, 0, 0));
        using var white = new SolidBrush(Color.White);
        var text = guide.Phase == GuidePhase.Countdown ? "Si parte..." : guide.Message;
        var size = g.MeasureString(text, font, (int)(image.Width * 0.8));
        float x = (image.Width - size.Width) / 2, y = image.Height * 0.08f;
        g.FillRectangle(panel, x - 10, y - 6, size.Width + 20, size.Height + 12);
        g.DrawString(text, font, white, new RectangleF(x, y, size.Width + 2, size.Height + 2));
        if (guide.Phase == GuidePhase.Setup && guide.Progress > 0)
        {
            float bw = image.Width * 0.4f, bx = (image.Width - bw) / 2, by = y + size.Height + 16;
            g.FillRectangle(panel, bx, by, bw, 8 * scale);
            using var green = new SolidBrush(Color.FromArgb(255, 93, 255, 159));
            g.FillRectangle(green, bx, by, (float)(bw * guide.Progress), 8 * scale);
        }
        if (guide.Phase == GuidePhase.Countdown)
        {
            var n = guide.CountdownLeft.ToString();
            var s = g.MeasureString(n, big);
            g.DrawString(n, big, white, (image.Width - s.Width) / 2, (image.Height - s.Height) / 2);
        }
    }

    /// <summary>Riquadro con esercizio, ripetizioni, stato e messaggi di correzione.</summary>
    private void DrawHud(Bitmap image, ExerciseSession s, FrameResult r)
    {
        if (r.NewRep is not null) _lastRep = r.NewRep;
        using var g = Graphics.FromImage(image);
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.AntiAlias;
        float scale = Math.Max(1f, image.Width / 640f);
        using var big = new Font("Segoe UI", 30 * scale, FontStyle.Bold, GraphicsUnit.Pixel);
        using var mid = new Font("Segoe UI", 13 * scale, FontStyle.Bold, GraphicsUnit.Pixel);
        using var small = new Font("Segoe UI", 11 * scale, GraphicsUnit.Pixel);
        using var panel = new SolidBrush(Color.FromArgb(170, 0, 0, 0));
        using var white = new SolidBrush(Color.White);
        using var red = new SolidBrush(Color.FromArgb(255, 255, 90, 90));
        using var green = new SolidBrush(Color.FromArgb(255, 80, 220, 140));

        float pad = 8 * scale, w = 210 * scale;
        var lines = new List<(string Text, Font Font, Brush Brush)>
        {
            ($"{s.Exercise.Label}  ·  {SideText(r.Side)}", small, white),
            ($"{r.Reps}", big, white),
        };
        if (!r.Person) lines.Add(("Non ti vedo: entra nell'inquadratura", mid, red));
        else if (!r.Calibrated) lines.Add(("Resta fermo un attimo...", mid, white));
        else lines.Add(($"{(double.IsNaN(r.Primary) ? "--" : r.Primary.ToString("F0"))}° / {s.Exercise.Target:F0}°", mid, white));
        foreach (var e in r.Errors) lines.Add(("• " + ErrorText(s.Exercise, e), mid, red));
        if (_lastRep is not null)
            lines.Add(($"Ultima: qualità {_lastRep.Quality:F0}/100" + (_lastRep.Errors.Length == 0 ? " ✓" : ""), small,
                _lastRep.Errors.Length == 0 ? green : white));

        float h = pad;
        foreach (var l in lines) h += g.MeasureString(l.Text, l.Font, (int)(w - 2 * pad)).Height;
        h += pad;
        g.FillRectangle(panel, pad, pad, w, h);
        float y = 2 * pad;
        foreach (var l in lines)
        {
            var rect = new RectangleF(2 * pad, y, w - 2 * pad, 1000);
            g.DrawString(l.Text, l.Font, l.Brush, rect);
            y += g.MeasureString(l.Text, l.Font, (int)(w - 2 * pad)).Height;
        }
    }

    private void UpdateAngleList(List<(string Name, double Value)> angles)
    {
        _angleList.BeginUpdate();
        _angleList.Items.Clear();
        foreach (var (name, value) in angles)
            _angleList.Items.Add(new ListViewItem([name, $"{value:F0}°"]));
        _angleList.EndUpdate();
    }
}
