using System.Diagnostics;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
using SkiaSharp;

namespace FisioPoseYolo.Ui;

/// <summary>Colori, caratteri e piccoli aiuti condivisi dalle finestre.</summary>
internal static class UiKit
{
    public static readonly Color Accent = Color.FromArgb(11, 110, 110);
    public static readonly Color AccentDark = Color.FromArgb(18, 78, 92);
    public static readonly Color AccentLight = Color.FromArgb(231, 244, 243);
    public static readonly Color Surface = Color.FromArgb(246, 248, 250);
    public static readonly Color Border = Color.FromArgb(221, 227, 232);
    public static readonly Color Muted = Color.FromArgb(91, 107, 120);
    public static readonly Color Danger = Color.FromArgb(180, 50, 50);

    public static readonly Font Base = new("Segoe UI", 10f);
    public static readonly Font Bold = new("Segoe UI Semibold", 10f);
    public static readonly Font Title = new("Segoe UI Semibold", 16f);
    public static readonly Font Subtitle = new("Segoe UI", 10.5f);
    public static readonly Font Section = new("Segoe UI Semibold", 11.5f);

    public static Button Button(string text, bool primary = false, int width = 0)
    {
        var b = new Button
        {
            Text = text, AutoSize = width == 0, Width = width == 0 ? 80 : width, Height = 34, FlatStyle = FlatStyle.Flat,
            Font = primary ? Bold : Base, Cursor = Cursors.Hand, Padding = new Padding(10, 0, 10, 0), Margin = new Padding(4),
            BackColor = primary ? Accent : Color.White, ForeColor = primary ? Color.White : AccentDark,
        };
        b.FlatAppearance.BorderColor = primary ? Accent : Border;
        b.FlatAppearance.MouseOverBackColor = primary ? AccentDark : AccentLight;
        return b;
    }

    public static Label Label(string text, Font? font = null, Color? color = null) =>
        new() { Text = text, AutoSize = true, Font = font ?? Base, ForeColor = color ?? Color.FromArgb(29, 43, 54), Margin = new Padding(4, 8, 4, 2) };

    public static void StyleList(ListView lv)
    {
        lv.View = View.Details;
        lv.FullRowSelect = true;
        lv.HideSelection = false;
        lv.BorderStyle = BorderStyle.FixedSingle;
        lv.Font = Base;
        lv.HeaderStyle = ColumnHeaderStyle.Nonclickable;
    }

    /// <summary>Copia un'immagine SkiaSharp in una Bitmap di Windows Forms.</summary>
    public static Bitmap ToBitmap(SKBitmap sk)
    {
        var bmp = new Bitmap(sk.Width, sk.Height, PixelFormat.Format32bppPArgb);
        var data = bmp.LockBits(new Rectangle(0, 0, sk.Width, sk.Height), ImageLockMode.WriteOnly, PixelFormat.Format32bppPArgb);
        try
        {
            var src = sk.GetPixels();
            int rowBytes = sk.RowBytes, copy = Math.Min(rowBytes, data.Stride);
            var row = new byte[copy];
            for (int y = 0; y < sk.Height; y++)
            {
                Marshal.Copy(src + y * rowBytes, row, 0, copy);
                Marshal.Copy(row, 0, data.Scan0 + y * data.Stride, copy);
            }
        }
        finally { bmp.UnlockBits(data); }
        return bmp;
    }

    public static void Open(string urlOrPath)
    {
        try { Process.Start(new ProcessStartInfo(urlOrPath) { UseShellExecute = true }); }
        catch (Exception e) { MessageBox.Show("Non riesco ad aprire " + urlOrPath + "\n" + e.Message, "Fisio AI"); }
    }

    /// <summary>Barra in alto con titolo e sottotitolo, colore principale.</summary>
    public static Panel Header(string title, string subtitle, out FlowLayoutPanel actions)
    {
        var header = new Panel { Dock = DockStyle.Top, Height = 72, BackColor = Accent, Padding = new Padding(20, 10, 16, 10) };
        var t = new Label { Text = title, Font = Title, ForeColor = Color.White, AutoSize = true, Location = new Point(20, 10) };
        var s = new Label { Text = subtitle, Font = Subtitle, ForeColor = Color.FromArgb(205, 235, 232), AutoSize = true, Location = new Point(22, 42) };
        actions = new FlowLayoutPanel { Dock = DockStyle.Right, AutoSize = true, WrapContents = false, BackColor = Accent, Padding = new Padding(0, 8, 0, 0) };
        header.Controls.Add(actions);
        header.Controls.Add(t);
        header.Controls.Add(s);
        return header;
    }

    public static Button HeaderButton(string text)
    {
        var b = new Button
        {
            Text = text, AutoSize = true, Height = 36, FlatStyle = FlatStyle.Flat, Font = Bold, Cursor = Cursors.Hand,
            BackColor = AccentDark, ForeColor = Color.White, Padding = new Padding(12, 0, 12, 0), Margin = new Padding(6, 4, 0, 4),
        };
        b.FlatAppearance.BorderColor = Color.FromArgb(120, 190, 186);
        b.FlatAppearance.MouseOverBackColor = Color.FromArgb(10, 90, 92);
        return b;
    }
}
