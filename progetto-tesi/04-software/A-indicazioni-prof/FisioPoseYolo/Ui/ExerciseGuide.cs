using FisioPoseYolo.Core;
using OpenCvSharp;

namespace FisioPoseYolo.Ui;

public enum GuidePhase { Setup, Countdown, Exercise }

/// <summary>
/// Preparazione guidata e avatar 3D della versione A (come nella versione B):
/// 1) la voce guida il paziente finché è nella posizione giusta, dentro l'avatar fermo al centro;
/// 2) conto alla rovescia di 3 secondi;
/// 3) durante l'esercizio l'avatar si sovrappone al paziente e anticipa il movimento.
/// </summary>
public sealed class ExerciseGuide
{
    private readonly ExerciseDef _ex;
    private readonly SetupVoice _voice;
    private readonly Action<string, string> _say;
    private readonly RefMotion? _ref;
    private readonly GhostTimer? _ghost;
    private readonly char _side;
    private readonly Setup.Requirement _req;
    private double[][][]? _poses;
    private int _facing;
    private double _okSince = -1, _countdownEnd;
    private (double Mean, double Center, double Border)? _light;
    private AvatarMath.Placement? _pl;
    private bool _ready;

    public GuidePhase Phase { get; private set; }
    public string Message { get; private set; } = "Mettiti davanti alla camera";
    public double Progress { get; private set; }
    public int CountdownLeft { get; private set; }

    public ExerciseGuide(ExerciseDef ex, char side, bool guide, IReadOnlyDictionary<string, RefMotion>? refs, Action<string, string> say)
    {
        _ex = ex; _say = say;
        _side = side is 'L' or 'R' ? side : 'L';
        _voice = new SetupVoice(say);
        _req = Setup.Requirements.GetValueOrDefault(ex.Id) ?? Setup.Requirements["default"];
        if (refs is not null && refs.TryGetValue(ex.Id, out var r))
        {
            _ref = r; _ghost = new GhostTimer(r, ex);
            _poses = AvatarMath.Prepare(r, ex.Unilateral ? _side : 'B', _req.View == "side" ? -90 : 0);
        }
        Phase = guide ? GuidePhase.Setup : GuidePhase.Exercise;
    }

    /// <summary>Luminosità dell'immagine (per avvisare se c'è poca luce o controluce).</summary>
    public void MeasureLight(Mat frame)
    {
        using var small = new Mat();
        using var gray = new Mat();
        Cv2.Resize(frame, small, new OpenCvSharp.Size(24, 24), 0, 0, InterpolationFlags.Area);
        Cv2.CvtColor(small, gray, ColorConversionCodes.BGR2GRAY);
        gray.GetArray(out byte[] px);
        _light = Setup.Light(px, 24);
    }

    /// <summary>Aggiorna la fase e disegna l'avatar sull'immagine originale (non specchiata). pts: 17 punti in pixel.</summary>
    public void Update(Graphics g, int w, int h, IReadOnlyList<Point2>? pts, FrameResult? res, double now)
    {
        double aspect = (double)w / h, vfov = AvatarMath.VFov(aspect);
        switch (Phase)
        {
            case GuidePhase.Setup:
            {
                var norm = pts?.Select(p => new Point2(p.X / w, p.Y / h, p.Confidence)).ToArray();
                var a = Setup.Analyze(norm, _ex.Id, aspect, _light?.Mean, _light?.Center, _light?.Border);
                double fit = 1;
                var proj = DrawAvatar(g, w, h, vfov, pts, null, target: true, ready: _ready);   // colore dell'immagine precedente
                if (proj is not null && pts is not null) fit = AvatarMath.Overlap(proj, pts);
                bool ready = _ready = a.Ok && fit > 0.45;
                if (ready && _okSince < 0) _okSince = now; else if (!ready) _okSince = -1;
                var issue = a.Issues.FirstOrDefault() ?? (ready ? null : new SetupIssue("enter", "Mettiti dentro la sagoma"));
                Message = issue?.Message ?? "Perfetto: resta fermo";
                _voice.Update(issue, now);
                Progress = _okSince < 0 ? 0 : Math.Min(1, (now - _okSince) / 1.5);
                if (Progress >= 1) StartCountdown(now);
                break;
            }
            case GuidePhase.Countdown:
                DrawAvatar(g, w, h, vfov, pts, null, target: true, ready: true);
                CountdownLeft = (int)Math.Ceiling(_countdownEnd - now);
                if (CountdownLeft <= 0) { Phase = GuidePhase.Exercise; _say("Via", "info"); }
                break;
            case GuidePhase.Exercise:
                if (res?.Person == true) DrawAvatar(g, w, h, vfov, pts, res, target: false, ready: false);
                break;
        }
    }

    public void StartCountdown(double now)
    {
        if (Phase != GuidePhase.Setup) return;
        Phase = GuidePhase.Countdown; _countdownEnd = now + 3;
        _say("Perfetto. Si parte tra tre secondi. " + _ex.Intro, "info");
        _countdownEnd = now + 3 + Math.Min(6, _ex.Intro.Length / 18.0);   // tempo per ascoltare la spiegazione
    }

    private (double X, double Y, double Depth)[]? DrawAvatar(Graphics g, int w, int h, double vfov, IReadOnlyList<Point2>? pts, FrameResult? res,
        bool target, bool ready)
    {
        if (_poses is null || _ref is null) return null;
        // di profilo: l'avatar guarda dalla stessa parte del paziente (naso davanti alle spalle)
        if (_req.View == "side" && pts is not null && pts[0].Confidence > 0.4 && pts[5].Confidence > 0.4 && pts[6].Confidence > 0.4)
        {
            int s = pts[0].X < (pts[5].X + pts[6].X) / 2 ? -1 : 1;
            if (s != _facing) { _facing = s; _poses = AvatarMath.Prepare(_ref, _ex.Unilateral ? _side : 'B', 90 * s); }
        }
        var pose = _poses[0];
        if (!target && _ghost is not null && res is not null) pose = _poses[Math.Clamp(_ghost.Index(res.Primary), 0, _poses.Length - 1)];

        AvatarMath.Placement pl;
        if (!target && pts is not null && new[] { 5, 6, 11, 12 }.All(i => pts[i].Confidence > 0.4))
        {
            var hip = ((pts[11].X + pts[12].X) / 2, (pts[11].Y + pts[12].Y) / 2);
            var sh = ((pts[5].X + pts[6].X) / 2, (pts[5].Y + pts[6].Y) / 2);
            double torso = Math.Sqrt(Math.Pow(sh.Item1 - hip.Item1, 2) + Math.Pow(sh.Item2 - hip.Item2, 2));
            var t = AvatarMath.Place(pose, vfov, w, h, hipPx: hip, torsoPx: torso);
            // movimento morbido per non far tremare l'avatar
            pl = _pl is { } o ? new(o.X + 0.25 * (t.X - o.X), o.Y + 0.25 * (t.Y - o.Y), o.Z + 0.25 * (t.Z - o.Z)) : t;
        }
        else pl = AvatarMath.Place(pose, vfov, w, h, (_req.HMin + _req.HMax) / 2);
        _pl = pl;
        AvatarRenderer.Draw(g, pose, pl, vfov, w, h, ready ? Color.FromArgb(93, 255, 159) : Color.FromArgb(127, 231, 255));
        return AvatarMath.Project(pose, pl, vfov, w, h);
    }
}
