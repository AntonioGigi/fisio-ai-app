using FisioPoseYolo.Core;

namespace FisioPoseYolo.Ui;

/// <summary>
/// Catalogo degli esercizi da fare a casa: filtri (distretto, tipo, posizione, attrezzo, problematica, livello),
/// schede con l'omino, dettaglio con figura animata, esecuzione, dosaggio, precauzioni e studi di riferimento.
/// In modalità scelta (picker) restituisce gli esercizi selezionati da assegnare al paziente.
/// </summary>
internal sealed class CatalogForm : Form
{
    private const string All = "(tutti)";
    private readonly ExerciseCatalog _cat;
    private readonly bool _picker;
    private readonly TextBox _search = new() { PlaceholderText = "Cerca: nome, problema, muscolo...", Width = 230, Font = UiKit.Base };
    private readonly ComboBox _region = Combo(), _kind = Combo(), _position = Combo(), _equipment = Combo(), _indication = Combo(), _level = Combo();
    private readonly Label _count = UiKit.Label("", UiKit.Base, UiKit.Muted);
    private readonly ListView _list = new() { Dock = DockStyle.Fill, View = View.LargeIcon, BorderStyle = BorderStyle.None, BackColor = Color.White, MultiSelect = true, HideSelection = false };
    private readonly ImageList _thumbs = new() { ImageSize = new Size(168, 128), ColorDepth = ColorDepth.Depth32Bit };
    private readonly ExerciseAnimation _anim = new() { Dock = DockStyle.Top, Height = 260 };
    private readonly RichTextBox _detail = new() { Dock = DockStyle.Fill, ReadOnly = true, BorderStyle = BorderStyle.None, BackColor = Color.White, DetectUrls = true, Font = UiKit.Base };
    private readonly Button _video = UiKit.Button("▶ Guarda video");
    private readonly Button _camera = UiKit.Button("Prova con la webcam");
    private readonly Button _add = UiKit.Button("Aggiungi al paziente", primary: true);

    /// <summary>Esercizi scelti (solo in modalità scelta).</summary>
    [System.ComponentModel.DesignerSerializationVisibility(System.ComponentModel.DesignerSerializationVisibility.Hidden)]
    public List<CatalogExercise> Picked { get; } = [];
    [System.ComponentModel.DesignerSerializationVisibility(System.ComponentModel.DesignerSerializationVisibility.Hidden)]
    public Action<CatalogExercise>? StartCamera { get; set; }

    public CatalogForm(ExerciseCatalog cat, bool picker = false, string? patientLabel = null, string? preferRegion = null)
    {
        AutoScaleDimensions = new SizeF(96F, 96F);
        AutoScaleMode = AutoScaleMode.Dpi;
        _cat = cat;
        _picker = picker;
        Text = picker ? "Scegli gli esercizi da assegnare" : "Catalogo esercizi";
        Width = 1360; Height = 860;
        StartPosition = FormStartPosition.CenterParent;
        Font = UiKit.Base;
        BackColor = Color.White;
        MinimumSize = new Size(1000, 640);

        var header = UiKit.Header(picker ? "Scegli gli esercizi" : "Catalogo esercizi",
            $"{cat.Exercises.Count} esercizi da fare a casa, con figure, dosaggio e studi di riferimento" +
            (patientLabel is null ? "" : $"  ·  paziente {patientLabel}"), out _);

        // Filtri
        Fill(_region, cat.Distinct(e => [e.Region]));
        Fill(_kind, cat.Distinct(e => [e.Kind]));
        Fill(_position, cat.Distinct(e => [e.Position]));
        Fill(_equipment, cat.Distinct(e => e.Equipment));
        Fill(_indication, cat.Distinct(e => e.Indications));
        Fill(_level, ["1 - facile", "2 - intermedio", "3 - avanzato"]);
        if (preferRegion is not null && _region.Items.Contains(preferRegion)) _region.SelectedItem = preferRegion;

        var filters = new FlowLayoutPanel { Dock = DockStyle.Top, AutoSize = true, Padding = new Padding(12, 8, 12, 4), BackColor = UiKit.Surface };
        void AddF(string label, Control c) { var p = new FlowLayoutPanel { AutoSize = true, FlowDirection = FlowDirection.TopDown, Margin = new Padding(0, 0, 8, 0) }; p.Controls.Add(UiKit.Label(label, UiKit.Bold, UiKit.Muted)); p.Controls.Add(c); filters.Controls.Add(p); }
        AddF("Cerca", _search);
        AddF("Distretto", _region);
        AddF("Tipo", _kind);
        AddF("Posizione", _position);
        AddF("Attrezzo", _equipment);
        _indication.Width = 260;
        AddF("Problematica", _indication);
        _level.Width = 130;
        AddF("Livello", _level);
        var reset = UiKit.Button("Azzera filtri");
        reset.Margin = new Padding(4, 30, 4, 4);
        reset.Click += (_, _) => { _search.Text = ""; foreach (var c in new[] { _region, _kind, _position, _equipment, _indication, _level }) c.SelectedIndex = 0; };
        filters.Controls.Add(reset);
        _count.Margin = new Padding(8, 36, 4, 4);
        filters.Controls.Add(_count);

        foreach (var c in new[] { _region, _kind, _position, _equipment, _indication, _level }) c.SelectedIndexChanged += (_, _) => Apply();
        _search.TextChanged += (_, _) => Apply();

        // Schede
        _list.LargeImageList = _thumbs;
        BuildThumbnails();
        _list.SelectedIndexChanged += (_, _) => ShowDetail(_list.SelectedItems.Count > 0 ? (CatalogExercise)_list.SelectedItems[0].Tag! : null);
        _list.ItemActivate += (_, _) => { if (_picker) AddSelected(); };

        // Dettaglio
        var right = new Panel { Dock = DockStyle.Right, Width = 470, Padding = new Padding(12), BackColor = Color.White };
        var buttons = new FlowLayoutPanel { Dock = DockStyle.Bottom, AutoSize = true, Padding = new Padding(0, 6, 0, 0) };
        buttons.Controls.Add(_video);
        buttons.Controls.Add(_camera);
        if (picker) buttons.Controls.Add(_add);
        right.Controls.Add(_detail);
        right.Controls.Add(new Panel { Dock = DockStyle.Top, Height = 8 });
        right.Controls.Add(_anim);
        right.Controls.Add(buttons);
        var sep = new Panel { Dock = DockStyle.Right, Width = 1, BackColor = UiKit.Border };

        _video.Click += (_, _) => { if (Current is { } ex) UiKit.Open(ex.VideoUrl); };
        _camera.Click += (_, _) => { if (Current is { } ex) StartCamera?.Invoke(ex); };
        _add.Click += (_, _) => AddSelected();
        _detail.LinkClicked += (_, e) => { if (e.LinkText is { } l) UiKit.Open(l); };

        var listPanel = new Panel { Dock = DockStyle.Fill, Padding = new Padding(8) };
        listPanel.Controls.Add(_list);
        Controls.Add(listPanel);
        Controls.Add(sep);
        Controls.Add(right);
        Controls.Add(filters);
        Controls.Add(header);

        Apply();
        ShowDetail(null);
    }

    private CatalogExercise? Current => _list.SelectedItems.Count > 0 ? (CatalogExercise)_list.SelectedItems[0].Tag! : null;

    private static ComboBox Combo() => new() { DropDownStyle = ComboBoxStyle.DropDownList, Width = 150, Font = UiKit.Base };

    private static void Fill(ComboBox c, IEnumerable<string> items)
    {
        c.Items.Add(All);
        foreach (var i in items) c.Items.Add(i);
        c.SelectedIndex = 0;
    }

    private void BuildThumbnails()
    {
        var size = _thumbs.ImageSize;
        foreach (var ex in _cat.Exercises)
        {
            if (ex.Scene is null) continue;
            using var sk = new Pictogram(ex.Scene).Render(size.Width, size.Height, ex.Scene.HoldA + ex.Scene.Move + 0.1);
            _thumbs.Images.Add(ex.Id, UiKit.ToBitmap(sk));
        }
    }

    private static string? Sel(ComboBox c) => c.SelectedIndex <= 0 ? null : (string)c.SelectedItem!;

    private void Apply()
    {
        string q = _search.Text.Trim().ToLowerInvariant();
        string? region = Sel(_region), kind = Sel(_kind), pos = Sel(_position), eq = Sel(_equipment), ind = Sel(_indication);
        int level = _level.SelectedIndex;
        var items = _cat.Exercises.Where(e =>
            (q.Length == 0 || q.Split(' ', StringSplitOptions.RemoveEmptyEntries).All(w => e.SearchText.Contains(w))) &&
            (region is null || e.Region == region) && (kind is null || e.Kind == kind) && (pos is null || e.Position == pos) &&
            (eq is null || e.Equipment.Contains(eq)) && (ind is null || e.Indications.Contains(ind)) && (level <= 0 || e.Level == level)).ToList();

        _list.BeginUpdate();
        _list.Items.Clear();
        foreach (var e in items)
            _list.Items.Add(new ListViewItem(e.Name) { Tag = e, ImageKey = e.Id, ToolTipText = $"{e.Region} · {e.Kind} · {e.Position}" });
        _list.EndUpdate();
        _count.Text = $"{items.Count} esercizi";
    }

    private void ShowDetail(CatalogExercise? ex)
    {
        _anim.SetExercise(ex);
        _video.Enabled = _add.Enabled = ex is not null;
        _camera.Visible = ex?.Tracking is not null && StartCamera is not null;
        _detail.Clear();
        if (ex is null)
        {
            Append("Seleziona un esercizio", UiKit.Section);
            Append("\nIl catalogo raccoglie esercizi di mobilità, rinforzo, equilibrio e allungamento per tutti i distretti, " +
                   "da fare a casa a corpo libero o con oggetti comuni (sedia, letto, elastico, asciugamano, bottiglia, bastone, gradino).\n\n" +
                   (_picker ? "Seleziona uno o più esercizi (Ctrl+clic) e premi \"Aggiungi al paziente\", oppure fai doppio clic.\n\n" : "") +
                   _cat.Note, UiKit.Base, UiKit.Muted);
            return;
        }
        Append(ex.Name + "\n", UiKit.Section);
        Append($"{ex.Region} · {ex.Kind} · {ex.Position} · livello {ex.Level}" + (ex.Tracking is null ? "" : " · riconosciuto dalla webcam") + "\n", UiKit.Base, UiKit.Accent);
        Append("Attrezzi: " + string.Join(", ", ex.Equipment) + "\n\n", UiKit.Base, UiKit.Muted);
        Append(ex.Goal + "\n\n", UiKit.Base);
        Section("Come si fa");
        for (int i = 0; i < ex.Steps.Count; i++) Append($"{i + 1}. {ex.Steps[i]}\n", UiKit.Base);
        Section("Dosaggio indicativo");
        Append(ex.Dosage + "\n", UiKit.Base);
        if (ex.CommonErrors.Count > 0) { Section("Errori comuni"); foreach (var e in ex.CommonErrors) Append("• " + e + "\n", UiKit.Base); }
        if (!string.IsNullOrWhiteSpace(ex.Progression)) { Section("Per renderlo più difficile"); Append(ex.Progression + "\n", UiKit.Base); }
        if (!string.IsNullOrWhiteSpace(ex.Regression)) { Section("Per renderlo più facile"); Append(ex.Regression + "\n", UiKit.Base); }
        if (!string.IsNullOrWhiteSpace(ex.Precautions)) { Section("Precauzioni"); Append(ex.Precautions + "\n", UiKit.Base, UiKit.Danger); }
        Section("Indicato per");
        Append(string.Join("; ", ex.Indications) + "\n", UiKit.Base);
        Section("Studi di riferimento");
        foreach (var key in ex.References)
            if (_cat.References.TryGetValue(key, out var r)) Append($"• {r.Citation}\n  {r.Link}\n", new Font("Segoe UI", 9f), UiKit.Muted);
        _detail.SelectionStart = 0;
        _detail.ScrollToCaret();
    }

    private void Section(string title) => Append("\n" + title + "\n", UiKit.Bold, UiKit.AccentDark);

    private void Append(string text, Font font, Color? color = null)
    {
        _detail.SelectionStart = _detail.TextLength;
        _detail.SelectionLength = 0;
        _detail.SelectionFont = font;
        _detail.SelectionColor = color ?? Color.FromArgb(29, 43, 54);
        _detail.AppendText(text);
    }

    private void AddSelected()
    {
        if (_list.SelectedItems.Count == 0) return;
        Picked.Clear();
        foreach (ListViewItem i in _list.SelectedItems) Picked.Add((CatalogExercise)i.Tag!);
        DialogResult = DialogResult.OK;
        Close();
    }
}
