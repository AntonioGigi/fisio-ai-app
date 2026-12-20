using System.Diagnostics;
using FisioPoseYolo.Core;

namespace FisioPoseYolo.Ui;

/// <summary>Riquadro con l'omino animato dell'esercizio (partenza in grigio, movimento sopra).</summary>
internal sealed class ExerciseAnimation : PictureBox
{
    private readonly System.Windows.Forms.Timer _timer = new() { Interval = 40 };
    private readonly Stopwatch _clock = new();
    private Pictogram? _pic;

    public ExerciseAnimation()
    {
        SizeMode = PictureBoxSizeMode.Normal;
        BackColor = UiKit.Surface;
        _timer.Tick += (_, _) => Frame();
        Resize += (_, _) => Frame();
    }

    public void SetExercise(CatalogExercise? ex)
    {
        _pic = ex?.Scene is { } s ? new Pictogram(s) : null;
        _clock.Restart();
        _timer.Enabled = _pic is not null && Visible;
        if (_pic is null) { var old = Image; Image = null; old?.Dispose(); }
        Frame();
    }

    protected override void OnVisibleChanged(EventArgs e)
    {
        base.OnVisibleChanged(e);
        _timer.Enabled = _pic is not null && Visible;
    }

    private void Frame()
    {
        if (_pic is null || Width < 20 || Height < 20) { Invalidate(); return; }
        using var sk = _pic.Render(Width, Height, _clock.Elapsed.TotalSeconds);
        var old = Image;
        Image = UiKit.ToBitmap(sk);
        old?.Dispose();
    }

    protected override void OnPaint(PaintEventArgs pe)
    {
        base.OnPaint(pe);
        if (_pic is null)
            TextRenderer.DrawText(pe.Graphics, "Figura non disponibile:\nusa il video o la descrizione", UiKit.Base, ClientRectangle, UiKit.Muted,
                TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.WordBreak);
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing) { _timer.Dispose(); Image?.Dispose(); }
        base.Dispose(disposing);
    }
}
