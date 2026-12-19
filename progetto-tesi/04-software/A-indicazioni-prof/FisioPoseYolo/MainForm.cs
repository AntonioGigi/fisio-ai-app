using System.Diagnostics;
using System.Drawing.Drawing2D;
using OpenCvSharp;
using OpenCvSharp.Extensions;
using SkiaSharp;
using YoloDotNet;
using YoloDotNet.ExecutionProvider.DirectML;
using YoloDotNet.Models;
using KeyPoint = YoloDotNet.Models.KeyPoint;
using Size = System.Drawing.Size;
using Point = System.Drawing.Point;

namespace FisioPoseYolo;

/// <summary>
/// Finestra principale: apre la webcam, stima la posa con YOLO26 pose e disegna lo scheletro
/// della persona inquadrata con gli angoli articolari principali.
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
    private readonly Button _startButton = new() { Text = "Avvia", Width = 90 };
    private readonly Label _status = new() { AutoSize = true, Text = "Pronto." };
    private readonly PictureBox _view = new() { Dock = DockStyle.Fill, SizeMode = PictureBoxSizeMode.Zoom, BackColor = Color.Black };
    private readonly ListView _angleList = new()
    {
        Dock = DockStyle.Right, Width = 230, View = View.Details, FullRowSelect = true, HeaderStyle = ColumnHeaderStyle.Nonclickable,
    };

    private CancellationTokenSource? _cts;
    private Task? _loop;

    public MainForm()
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

        var bar = new FlowLayoutPanel { Dock = DockStyle.Top, Height = 40, Padding = new Padding(6), WrapContents = false };
        bar.Controls.AddRange([
            new Label { Text = "Camera:", AutoSize = true, Padding = new Padding(0, 6, 0, 0) }, _cameraBox,
            new Label { Text = "Modello:", AutoSize = true, Padding = new Padding(8, 6, 0, 0) }, _modelBox,
            _mirrorBox, _anglesBox, _startButton, _status,
        ]);
        foreach (Control c in bar.Controls) c.Margin = new Padding(4, 2, 4, 2);

        Controls.Add(_view);
        Controls.Add(_angleList);
        Controls.Add(bar);

        _startButton.Click += async (_, _) => await ToggleAsync();
        FormClosing += async (_, _) => await StopAsync();
    }

    private void LoadModelList()
    {
        var dir = Path.Combine(AppContext.BaseDirectory, "Models");
        var models = Directory.Exists(dir)
            ? Directory.GetFiles(dir, "*.onnx").Select(Path.GetFileName).OrderByDescending(n => n).ToArray()
            : [];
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

    private async Task ToggleAsync()
    {
        if (_loop is null) Start();
        else await StopAsync();
    }

    private void Start()
    {
        var modelPath = Path.Combine(AppContext.BaseDirectory, "Models", (string)_modelBox.SelectedItem!);
        int cameraIndex = _cameraBox.SelectedIndex;

        _cts = new CancellationTokenSource();
        var token = _cts.Token;
        _startButton.Text = "Ferma";
        _cameraBox.Enabled = _modelBox.Enabled = false;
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
                _cameraBox.Enabled = _modelBox.Enabled = true;
            });
        }, TaskScheduler.Default);
    }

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

        using var capture = new VideoCapture(cameraIndex, VideoCaptureAPIs.DSHOW);
        if (!capture.IsOpened())
            throw new InvalidOperationException($"Non riesco ad aprire la webcam {cameraIndex}. Controlla che sia collegata e non usata da un altro programma.");
        capture.Set(VideoCaptureProperties.FrameWidth, 1280);
        capture.Set(VideoCaptureProperties.FrameHeight, 720);

        using var frame = new Mat();
        using var bgra = new Mat();
        var clock = Stopwatch.StartNew();
        double fps = 0;

        while (!token.IsCancellationRequested)
        {
            if (!capture.Read(frame) || frame.Empty()) continue;

            // Inferenza sull'immagine originale (non specchiata), così destra e sinistra restano anatomiche.
            Cv2.CvtColor(frame, bgra, ColorConversionCodes.BGR2BGRA);
            PoseEstimation? person;
            using (var sk = new SKBitmap())
            {
                var info = new SKImageInfo(bgra.Width, bgra.Height, SKColorType.Bgra8888, SKAlphaType.Premul);
                sk.InstallPixels(info, bgra.Data, (int)bgra.Step());
                person = yolo.RunPoseEstimation(sk, PersonConfidence, Iou, null)
                    .OrderByDescending(p => p.BoundingBox.Width * p.BoundingBox.Height)  // il paziente è la persona più grande
                    .FirstOrDefault();
            }

            bool mirror = _mirrorBox.Checked;
            if (mirror) Cv2.Flip(frame, frame, FlipMode.Y);
            var image = frame.ToBitmap();
            var angles = person is null ? [] : ComputeAngles(person.KeyPoints);
            Draw(image, person, mirror, angles);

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

    private void UpdateAngleList(List<(string Name, double Value)> angles)
    {
        _angleList.BeginUpdate();
        _angleList.Items.Clear();
        foreach (var (name, value) in angles)
            _angleList.Items.Add(new ListViewItem([name, $"{value:F0}°"]));
        _angleList.EndUpdate();
    }
}
