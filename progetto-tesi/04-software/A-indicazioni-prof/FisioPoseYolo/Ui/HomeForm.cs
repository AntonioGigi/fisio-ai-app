using FisioPoseYolo.Core;

namespace FisioPoseYolo.Ui;

/// <summary>
/// Pagina iniziale: elenco dei pazienti, scheda del paziente (anagrafica e clinica, test e scale,
/// programma di esercizi dal catalogo, sedute registrate con la webcam). La webcam si apre solo da qui,
/// per un esercizio del programma o in misura libera.
/// </summary>
internal sealed class HomeForm : Form
{
    private readonly PatientStore _store = PatientStore.Default();
    private readonly ExerciseCatalog _cat;
    private List<Patient> _patients = [];
    private Patient? _current;
    private string? _currentOldCode;
    private bool _dirty, _loading;

    // Elenco
    private readonly TextBox _search = new() { Dock = DockStyle.Top, PlaceholderText = "Cerca paziente (codice, nome, diagnosi)", Font = UiKit.Base };
    private readonly ListView _list = new() { Dock = DockStyle.Fill };

    // Pannelli a destra
    private readonly Panel _welcome = new() { Dock = DockStyle.Fill, BackColor = Color.White };
    private readonly Panel _editor = new() { Dock = DockStyle.Fill, BackColor = Color.White, Visible = false };
    private readonly Label _patientTitle = new() { AutoSize = true, Font = UiKit.Title, ForeColor = UiKit.AccentDark, Location = new Point(16, 10) };
    private readonly Label _patientInfo = new() { AutoSize = true, Font = UiKit.Base, ForeColor = UiKit.Muted, Location = new Point(18, 44) };
    private readonly Button _save = UiKit.Button("Salva", primary: true, width: 110);
    private readonly TabControl _tabs = new() { Dock = DockStyle.Fill, Font = UiKit.Base, Padding = new Point(14, 6) };

    // Dati
    private readonly TextBox _code = T(), _first = T(), _last = T(), _job = T(), _sport = T(), _surgery = T();
    private readonly DateTimePicker _birth = Date(), _onset = Date(), _surgeryDate = Date(), _consentDate = Date();
    private readonly ComboBox _sex = Choice("", "F", "M", "Altro"), _dominance = Choice("", "Destra", "Sinistra", "Ambidestro"),
        _side = Choice("", "Destro", "Sinistro", "Bilaterale"), _region = new() { Width = 260 }, _diagnosis = new() { Width = 260 };
    private readonly NumericUpDown _height = new() { Maximum = 230, DecimalPlaces = 0, Width = 90 }, _weight = new() { Maximum = 250, DecimalPlaces = 1, Width = 90 };
    private readonly TextBox _history = M(), _meds = M(2), _comorb = M(2), _precautions = M(2), _goals = M(2), _notes = M(2);
    private readonly CheckBox _consent = new() { Text = "Consenso informato firmato", AutoSize = true };

    // Test
    private readonly DateTimePicker _tDate = new() { Format = DateTimePickerFormat.Short, Width = 120 };
    private readonly ComboBox _tName = new() { Width = 330, DropDownStyle = ComboBoxStyle.DropDown, AutoCompleteMode = AutoCompleteMode.SuggestAppend, AutoCompleteSource = AutoCompleteSource.ListItems };
    private readonly TextBox _tValue = new() { Width = 80 }, _tUnit = new() { Width = 110 }, _tNotes = new() { Width = 220 };
    private readonly ComboBox _tSide = Choice("", "Destro", "Sinistro");
    private readonly ListView _tests = new() { Dock = DockStyle.Fill };
    private readonly Panel _chart = new() { Dock = DockStyle.Bottom, Height = 220, BackColor = UiKit.Surface };

    // Programma
    private readonly ListView _program = new() { Dock = DockStyle.Fill };
    private readonly ExerciseAnimation _progAnim = new() { Dock = DockStyle.Top, Height = 240 };
    private readonly Label _progInfo = new() { Dock = DockStyle.Fill, Font = UiKit.Base, ForeColor = UiKit.Muted, Padding = new Padding(4, 8, 4, 4) };
    private readonly Button _camera = UiKit.Button("▶ Esegui con la webcam", primary: true);

    // Sedute
    private readonly ListView _sessions = new() { Dock = DockStyle.Fill };

    public HomeForm()
    {
        AutoScaleDimensions = new SizeF(96F, 96F);
        AutoScaleMode = AutoScaleMode.Dpi;
        Text = "Fisio AI - Pazienti ed esercizi";
        Width = 1440; Height = 900;
        MinimumSize = new Size(1100, 700);
        StartPosition = FormStartPosition.CenterScreen;
        Font = UiKit.Base;
        BackColor = Color.White;

        var catPath = ExerciseCatalog.DefaultPath();
        _cat = catPath is null ? new ExerciseCatalog() : ExerciseCatalog.Load(catPath);

        var header = UiKit.Header("Fisio AI", "Pazienti, test clinici e programmi di esercizi a casa con correzione dalla webcam", out var actions);
        var catBtn = UiKit.HeaderButton("Catalogo esercizi");
        var camBtn = UiKit.HeaderButton("Motion capture libero");
        catBtn.Click += (_, _) => OpenCatalog();
        camBtn.Click += (_, _) => OpenCamera(null, null, 'A');
        actions.Controls.AddRange([catBtn, camBtn]);

        // Colonna dei pazienti
        var left = new Panel { Dock = DockStyle.Left, Width = 330, BackColor = UiKit.Surface, Padding = new Padding(12) };
        var newBtn = UiKit.Button("+ Nuovo paziente", primary: true);
        newBtn.Dock = DockStyle.Top;
        newBtn.Height = 40;
        newBtn.Click += (_, _) => NewPatient();
        UiKit.StyleList(_list);
        _list.Columns.Add("Codice", 90);
        _list.Columns.Add("Paziente / diagnosi", 210);
        _list.SelectedIndexChanged += (_, _) => { if (_list.SelectedItems.Count == 1) SelectPatient((Patient)_list.SelectedItems[0].Tag!); };
        _search.TextChanged += (_, _) => FillList();
        left.Controls.Add(_list);
        left.Controls.Add(new Panel { Dock = DockStyle.Top, Height = 8 });
        left.Controls.Add(_search);
        left.Controls.Add(new Panel { Dock = DockStyle.Top, Height = 10 });
        left.Controls.Add(newBtn);
        left.Controls.Add(new Label { Text = "Pazienti", Dock = DockStyle.Top, Font = UiKit.Section, ForeColor = UiKit.AccentDark, Height = 30 });

        BuildWelcome();
        BuildEditor();

        Controls.Add(_editor);
        Controls.Add(_welcome);
        Controls.Add(new Panel { Dock = DockStyle.Left, Width = 1, BackColor = UiKit.Border });
        Controls.Add(left);
        Controls.Add(header);

        FormClosing += (_, e) => { if (!ConfirmLeave()) e.Cancel = true; };
        KeyPreview = true;
        KeyDown += (_, e) => { if (e.Control && e.KeyCode == Keys.S) { SaveCurrent(); e.SuppressKeyPress = true; } };
        ReloadPatients();
        if (catPath is null)
            MessageBox.Show("Non trovo il catalogo degli esercizi (Data\\catalogo-esercizi-casa.json).", "Fisio AI", MessageBoxButtons.OK, MessageBoxIcon.Warning);
    }

    // ---------------- Costruzione ----------------

    private void BuildWelcome()
    {
        var box = new FlowLayoutPanel { FlowDirection = FlowDirection.TopDown, AutoSize = true, Location = new Point(60, 50), WrapContents = false };
        box.Controls.Add(UiKit.Label("Benvenuto", UiKit.Title, UiKit.AccentDark));
        var intro = UiKit.Label("Crea la scheda di un paziente con anamnesi e test clinici, assegnagli gli esercizi dal catalogo " +
            "e stampagli il programma da fare a casa. Gli esercizi riconosciuti dal programma si possono eseguire davanti alla webcam " +
            "con conteggio delle ripetizioni e correzione a voce.", UiKit.Subtitle, UiKit.Muted);
        intro.MaximumSize = new Size(720, 0);
        box.Controls.Add(intro);
        var row = new FlowLayoutPanel { AutoSize = true, Margin = new Padding(0, 24, 0, 0) };
        row.Controls.Add(Card("Nuovo paziente", "Anagrafica, anamnesi, test e scale", NewPatient));
        row.Controls.Add(Card("Catalogo esercizi", $"{_cat.Exercises.Count} esercizi da fare a casa, con figure animate", OpenCatalog));
        row.Controls.Add(Card("Motion capture", "Webcam e angoli, senza paziente", () => OpenCamera(null, null, 'A')));
        box.Controls.Add(row);
        var privacy = UiKit.Label($"I dati restano su questo PC, cifrati, nella cartella {_store.Root} (comune alla versione A e all'app B, esclusa da GitHub). " +
            "Per lo studio usa il codice paziente: nome e cognome sono facoltativi.", null, UiKit.Muted);
        privacy.MaximumSize = new Size(720, 0);
        privacy.Margin = new Padding(4, 24, 4, 4);
        box.Controls.Add(privacy);
        _welcome.Controls.Add(box);
    }

    private static Control Card(string title, string text, Action click)
    {
        var p = new Panel { Width = 230, Height = 120, BackColor = UiKit.AccentLight, Margin = new Padding(0, 0, 16, 0), Cursor = Cursors.Hand, Padding = new Padding(14) };
        var t = new Label { Text = title, Font = UiKit.Section, ForeColor = UiKit.AccentDark, AutoSize = true, Location = new Point(14, 14) };
        var s = new Label { Text = text, Font = UiKit.Base, ForeColor = UiKit.Muted, Location = new Point(14, 46), Size = new Size(200, 60) };
        p.Controls.Add(t); p.Controls.Add(s);
        foreach (Control c in new Control[] { p, t, s }) c.Click += (_, _) => click();
        return p;
    }

    private void BuildEditor()
    {
        var top = new Panel { Dock = DockStyle.Top, Height = 76, BackColor = Color.White };
        var del = UiKit.Button("Elimina", width: 100);
        del.ForeColor = UiKit.Danger;
        var buttons = new FlowLayoutPanel { Dock = DockStyle.Right, AutoSize = true, Padding = new Padding(0, 18, 12, 0), WrapContents = false };
        buttons.Controls.AddRange([del, _save]);
        top.Controls.Add(buttons);
        top.Controls.Add(_patientTitle);
        top.Controls.Add(_patientInfo);
        _save.Click += (_, _) => SaveCurrent();
        del.Click += (_, _) => DeleteCurrent();

        _tabs.TabPages.Add(DataTab());
        _tabs.TabPages.Add(TestsTab());
        _tabs.TabPages.Add(ProgramTab());
        _tabs.TabPages.Add(SessionsTab());
        _tabs.SelectedIndexChanged += (_, _) => { if (_tabs.SelectedIndex == 3) FillSessions(); };

        _editor.Controls.Add(_tabs);
        _editor.Controls.Add(new Panel { Dock = DockStyle.Top, Height = 1, BackColor = UiKit.Border });
        _editor.Controls.Add(top);
    }

    private TabPage DataTab()
    {
        var page = new TabPage("Dati e anamnesi") { BackColor = Color.White, AutoScroll = true, Padding = new Padding(16) };
        var g = new TableLayoutPanel { ColumnCount = 4, AutoSize = true, Location = new Point(16, 8), Padding = new Padding(0, 0, 24, 24) };
        g.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 170));
        g.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 300));
        g.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 170));
        g.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 300));
        void Head(string text) { var l = UiKit.Label(text, UiKit.Section, UiKit.Accent); l.Margin = new Padding(4, 16, 4, 4); g.Controls.Add(l); g.SetColumnSpan(l, 4); }
        void F(string label, Control c, int span = 1) { g.Controls.Add(UiKit.Label(label, UiKit.Bold)); g.Controls.Add(c); if (span > 1) g.SetColumnSpan(c, span); }

        foreach (var r in _cat.Distinct(e => [e.Region])) _region.Items.Add(r);
        foreach (var d in _cat.Distinct(e => e.Indications)) _diagnosis.Items.Add(d);
        _diagnosis.AutoCompleteMode = AutoCompleteMode.SuggestAppend;
        _diagnosis.AutoCompleteSource = AutoCompleteSource.ListItems;
        _diagnosis.Width = 760;
        _code.PlaceholderText = "obbligatorio, es. P001";

        Head("Anagrafica");
        F("Codice paziente *", _code); F("Data di nascita", _birth);
        F("Nome", _first); F("Cognome", _last);
        F("Sesso", _sex); F("Dominanza", _dominance);
        F("Altezza (cm)", _height); F("Peso (kg)", _weight);
        F("Professione", _job); F("Sport / attività", _sport);
        Head("Quadro clinico");
        F("Problematica / diagnosi", _diagnosis, 3);
        F("Distretto", _region); F("Lato interessato", _side);
        F("Data di esordio", _onset); F("Intervento chirurgico", _surgery);
        F("Data intervento", _surgeryDate); g.Controls.Add(new Label()); g.Controls.Add(new Label());
        F("Anamnesi", _history, 3);
        F("Farmaci", _meds, 3);
        F("Comorbidità", _comorb, 3);
        F("Precauzioni / controindicazioni", _precautions, 3);
        F("Obiettivi", _goals, 3);
        F("Note", _notes, 3);
        Head("Consenso");
        g.Controls.Add(_consent); g.SetColumnSpan(_consent, 2);
        F("Data consenso", _consentDate);

        foreach (Control c in g.Controls)
        {
            if (c is TextBox t) t.TextChanged += (_, _) => MarkDirty();
            else if (c is ComboBox cb) { cb.TextChanged += (_, _) => MarkDirty(); cb.SelectedIndexChanged += (_, _) => MarkDirty(); }
            else if (c is DateTimePicker dp) dp.ValueChanged += (_, _) => MarkDirty();
            else if (c is NumericUpDown n) n.ValueChanged += (_, _) => MarkDirty();
            else if (c is CheckBox ck) ck.CheckedChanged += (_, _) => MarkDirty();
        }
        page.Controls.Add(g);
        return page;
    }

    private TabPage TestsTab()
    {
        var page = new TabPage("Test e scale") { BackColor = Color.White, Padding = new Padding(12) };
        foreach (var t in ClinicalTests.All) _tName.Items.Add(t.Name);
        _tName.SelectedIndexChanged += (_, _) =>
        {
            var def = ClinicalTests.All.FirstOrDefault(d => d.Name == _tName.Text);
            if (def is not null) _tUnit.Text = def.Unit;
        };
        var add = UiKit.Button("Aggiungi", primary: true);
        add.Click += (_, _) => AddTest();
        var remove = UiKit.Button("Elimina selezionato");
        remove.Click += (_, _) => RemoveTest();

        var input = new FlowLayoutPanel { Dock = DockStyle.Top, AutoSize = true, WrapContents = true, Padding = new Padding(0, 0, 0, 8) };
        void Cell(string label, Control c) { var p = new FlowLayoutPanel { FlowDirection = FlowDirection.TopDown, AutoSize = true }; p.Controls.Add(UiKit.Label(label, UiKit.Bold, UiKit.Muted)); p.Controls.Add(c); input.Controls.Add(p); }
        Cell("Data", _tDate); Cell("Test o scala", _tName); Cell("Valore", _tValue); Cell("Unità", _tUnit); Cell("Lato", _tSide); Cell("Note", _tNotes);
        add.Margin = new Padding(4, 28, 4, 4);
        remove.Margin = new Padding(4, 28, 4, 4);
        input.Controls.Add(add);
        input.Controls.Add(remove);

        UiKit.StyleList(_tests);
        _tests.Columns.Add("Data", 100); _tests.Columns.Add("Test", 330); _tests.Columns.Add("Valore", 80);
        _tests.Columns.Add("Unità", 110); _tests.Columns.Add("Lato", 80); _tests.Columns.Add("Note", 300);
        _tests.SelectedIndexChanged += (_, _) => _chart.Invalidate();
        _chart.Paint += PaintChart;

        page.Controls.Add(_tests);
        page.Controls.Add(_chart);
        page.Controls.Add(input);
        return page;
    }

    private TabPage ProgramTab()
    {
        var page = new TabPage("Programma esercizi") { BackColor = Color.White, Padding = new Padding(12) };
        var bar = new FlowLayoutPanel { Dock = DockStyle.Top, AutoSize = true, Padding = new Padding(0, 0, 0, 8) };
        var add = UiKit.Button("+ Aggiungi dal catalogo", primary: true);
        var edit = UiKit.Button("Modifica dosaggio");
        var remove = UiKit.Button("Rimuovi");
        var up = UiKit.Button("Su"); var down = UiKit.Button("Giù");
        var sheet = UiKit.Button("Scheda da stampare per il paziente");
        add.Click += (_, _) => AddFromCatalog();
        edit.Click += (_, _) => EditAssignment();
        remove.Click += (_, _) => RemoveAssignment();
        up.Click += (_, _) => MoveAssignment(-1);
        down.Click += (_, _) => MoveAssignment(1);
        sheet.Click += (_, _) => ExportSheet();
        bar.Controls.AddRange([add, edit, remove, up, down, sheet]);

        UiKit.StyleList(_program);
        _program.Columns.Add("Esercizio", 300); _program.Columns.Add("Distretto", 100); _program.Columns.Add("Dosaggio", 260);
        _program.Columns.Add("Lato", 80); _program.Columns.Add("Carico", 140); _program.Columns.Add("Webcam", 70); _program.Columns.Add("Note", 200);
        _program.SelectedIndexChanged += (_, _) => ShowAssignment();
        _program.DoubleClick += (_, _) => EditAssignment();

        var right = new Panel { Dock = DockStyle.Right, Width = 340, Padding = new Padding(12, 0, 0, 0) };
        var camBar = new FlowLayoutPanel { Dock = DockStyle.Bottom, AutoSize = true };
        camBar.Controls.Add(_camera);
        _camera.Click += (_, _) => RunSelectedWithCamera();
        right.Controls.Add(_progInfo);
        right.Controls.Add(_progAnim);
        right.Controls.Add(camBar);

        page.Controls.Add(_program);
        page.Controls.Add(right);
        page.Controls.Add(bar);
        return page;
    }

    private TabPage SessionsTab()
    {
        var page = new TabPage("Sedute con webcam") { BackColor = Color.White, Padding = new Padding(12) };
        UiKit.StyleList(_sessions);
        _sessions.Columns.Add("Data", 150); _sessions.Columns.Add("Esercizio", 240); _sessions.Columns.Add("Lato", 60);
        _sessions.Columns.Add("Ripetizioni", 100); _sessions.Columns.Add("Corrette", 90); _sessions.Columns.Add("Qualità", 90); _sessions.Columns.Add("Escursione", 100);
        _sessions.DoubleClick += (_, _) => { if (_sessions.SelectedItems.Count > 0) ShowSession((SessionSummary)_sessions.SelectedItems[0].Tag!); };
        var bar = new FlowLayoutPanel { Dock = DockStyle.Top, AutoSize = true, Padding = new Padding(0, 0, 0, 8) };
        var refresh = UiKit.Button("Aggiorna");
        var report = UiKit.Button("Report settimanale", primary: true);
        report.Click += (_, _) => ExportWeeklyReport();
        var folder = UiKit.Button("Apri cartella delle sedute");
        refresh.Click += (_, _) => FillSessions();
        folder.Click += (_, _) => { Directory.CreateDirectory(_store.SessionsDir); UiKit.Open(_store.SessionsDir); };
        bar.Controls.AddRange([report, refresh, folder, UiKit.Label("Doppio clic su una seduta per vederne il dettaglio. Sono comprese le sedute fatte con l'app del telefono.", null, UiKit.Muted)]);
        page.Controls.Add(_sessions);
        page.Controls.Add(bar);
        return page;
    }

    private static TextBox T() => new() { Width = 280 };
    private static TextBox M(int lines = 4) => new() { Width = 760, Height = lines * 22 + 6, Multiline = true, ScrollBars = ScrollBars.Vertical };
    private static DateTimePicker Date() => new() { Format = DateTimePickerFormat.Short, Width = 150, ShowCheckBox = true, Checked = false };
    private static ComboBox Choice(params string[] items) { var c = new ComboBox { DropDownStyle = ComboBoxStyle.DropDownList, Width = 160 }; c.Items.AddRange(items); c.SelectedIndex = 0; return c; }
    private static DateTime? Get(DateTimePicker d) => d.Checked ? d.Value.Date : null;
    private static void Set(DateTimePicker d, DateTime? v) { d.Value = v ?? DateTime.Today; d.Checked = v is not null; }
    private static void Set(ComboBox c, string v) { if (c.DropDownStyle == ComboBoxStyle.DropDownList) c.SelectedItem = c.Items.Contains(v) ? v : c.Items[0]; else c.Text = v; }

    // ---------------- Pazienti ----------------

    private void ReloadPatients(string? select = null)
    {
        _patients = _store.LoadAll();
        FillList(select);
    }

    private void FillList(string? select = null)
    {
        var q = _search.Text.Trim().ToLowerInvariant();
        _list.BeginUpdate();
        _list.Items.Clear();
        foreach (var p in _patients.Where(p => q.Length == 0 || $"{p.Code} {p.FirstName} {p.LastName} {p.Diagnosis}".ToLowerInvariant().Contains(q)))
        {
            var name = string.IsNullOrWhiteSpace(p.FirstName + p.LastName) ? p.Diagnosis : $"{p.LastName} {p.FirstName}".Trim();
            var item = new ListViewItem([p.Code, name]) { Tag = p };
            _list.Items.Add(item);
            if (select is not null && p.Code == select) item.Selected = true;
        }
        _list.EndUpdate();
    }

    private bool ConfirmLeave()
    {
        if (!_dirty || _current is null) return true;
        var r = MessageBox.Show(this, "Ci sono modifiche non salvate. Vuoi salvarle?", "Fisio AI", MessageBoxButtons.YesNoCancel, MessageBoxIcon.Question);
        if (r == DialogResult.Cancel) return false;
        if (r == DialogResult.Yes) return SaveCurrent();
        _dirty = false;
        return true;
    }

    private void NewPatient()
    {
        if (!ConfirmLeave()) return;
        int n = _patients.Count + 1;
        string code;
        do code = $"P{n++:000}"; while (_store.Exists(code));
        _list.SelectedItems.Clear();
        ShowPatient(new Patient { Code = code }, isNew: true);
        _tabs.SelectedIndex = 0;
        _code.Focus();
        _code.SelectAll();
    }

    private void SelectPatient(Patient p)
    {
        if (ReferenceEquals(p, _current)) return;
        if (!ConfirmLeave()) { FillList(_current?.Code); return; }
        ShowPatient(p, isNew: false);
    }

    private void ShowPatient(Patient p, bool isNew)
    {
        _current = p;
        _currentOldCode = isNew ? null : p.Code;
        _loading = true;
        _code.Text = p.Code; _first.Text = p.FirstName; _last.Text = p.LastName; Set(_birth, p.BirthDate);
        Set(_sex, p.Sex); Set(_dominance, p.Dominance);
        _height.Value = (decimal)Math.Clamp(p.HeightCm ?? 0, 0, 230); _weight.Value = (decimal)Math.Clamp(p.WeightKg ?? 0, 0, 250);
        _job.Text = p.Job; _sport.Text = p.Sport;
        _diagnosis.Text = p.Diagnosis; _region.Text = p.Region; Set(_side, p.AffectedSide);
        Set(_onset, p.OnsetDate); _surgery.Text = p.Surgery; Set(_surgeryDate, p.SurgeryDate);
        _history.Text = p.History; _meds.Text = p.Medications; _comorb.Text = p.Comorbidities; _precautions.Text = p.Precautions;
        _goals.Text = p.Goals; _notes.Text = p.Notes; _consent.Checked = p.ConsentSigned; Set(_consentDate, p.ConsentDate);
        _loading = false;
        _dirty = isNew;
        FillTests();
        FillProgram();
        FillSessions();
        UpdateTitle();
        _welcome.Visible = false;
        _editor.Visible = true;
    }

    private void Collect(Patient p)
    {
        p.Code = _code.Text.Trim(); p.FirstName = _first.Text.Trim(); p.LastName = _last.Text.Trim(); p.BirthDate = Get(_birth);
        p.Sex = _sex.Text; p.Dominance = _dominance.Text;
        p.HeightCm = _height.Value > 0 ? (double)_height.Value : null; p.WeightKg = _weight.Value > 0 ? (double)_weight.Value : null;
        p.Job = _job.Text.Trim(); p.Sport = _sport.Text.Trim();
        p.Diagnosis = _diagnosis.Text.Trim(); p.Region = _region.Text.Trim(); p.AffectedSide = _side.Text;
        p.OnsetDate = Get(_onset); p.Surgery = _surgery.Text.Trim(); p.SurgeryDate = Get(_surgeryDate);
        p.History = _history.Text.Trim(); p.Medications = _meds.Text.Trim(); p.Comorbidities = _comorb.Text.Trim();
        p.Precautions = _precautions.Text.Trim(); p.Goals = _goals.Text.Trim(); p.Notes = _notes.Text.Trim();
        p.ConsentSigned = _consent.Checked; p.ConsentDate = Get(_consentDate);
    }

    private void MarkDirty()
    {
        if (_loading || _current is null) return;
        _dirty = true;
        UpdateTitle();
    }

    private void UpdateTitle()
    {
        if (_current is null) return;
        var name = string.IsNullOrWhiteSpace(_first.Text + _last.Text) ? "" : $"  {_first.Text} {_last.Text}";
        _patientTitle.Text = (string.IsNullOrWhiteSpace(_code.Text) ? "Nuovo paziente" : _code.Text.Trim()) + name + (_dirty ? "  •" : "");
        var parts = new List<string>();
        var age = Get(_birth) is { } b ? DateTime.Today.Year - b.Year - (DateTime.Today.DayOfYear < b.DayOfYear ? 1 : 0) : (int?)null;
        if (age is not null) parts.Add($"{age} anni");
        if (!string.IsNullOrWhiteSpace(_diagnosis.Text)) parts.Add(_diagnosis.Text.Trim());
        if (!string.IsNullOrWhiteSpace(_side.Text)) parts.Add("lato " + _side.Text.ToLowerInvariant());
        parts.Add($"{_current.Program.Count(a => a.Active)} esercizi nel programma");
        parts.Add($"{_current.Tests.Count} test registrati");
        _patientInfo.Text = string.Join("  ·  ", parts);
        _save.Text = _dirty ? "Salva *" : "Salvato";
    }

    private bool SaveCurrent()
    {
        if (_current is null) return true;
        var code = _code.Text.Trim();
        if (code.Length == 0)
        {
            MessageBox.Show(this, "Inserisci il codice paziente.", "Fisio AI", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            _tabs.SelectedIndex = 0; _code.Focus();
            return false;
        }
        if (PatientStore.SafeCode(code) != PatientStore.SafeCode(_currentOldCode ?? "") && _store.Exists(code))
        {
            MessageBox.Show(this, $"Esiste già un paziente con codice {code}.", "Fisio AI", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return false;
        }
        Collect(_current);
        try { _store.Save(_current, _currentOldCode); }
        catch (Exception e)
        {
            MessageBox.Show(this, "Non sono riuscito a salvare: " + e.Message, "Fisio AI", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return false;
        }
        _currentOldCode = _current.Code;
        _dirty = false;
        UpdateTitle();
        var keep = _current;
        _patients = _store.LoadAll();
        // Mantiene in uso lo stesso oggetto per non perdere il riferimento corrente.
        var idx = _patients.FindIndex(p => p.Code == keep.Code);
        if (idx >= 0) _patients[idx] = keep;
        _loading = true;
        FillList(keep.Code);
        _loading = false;
        return true;
    }

    private void DeleteCurrent()
    {
        if (_current is null) return;
        if (MessageBox.Show(this, $"Eliminare la scheda del paziente {_current.Code}? Le sedute registrate restano nella cartella sedute.",
                "Fisio AI", MessageBoxButtons.YesNo, MessageBoxIcon.Warning) != DialogResult.Yes) return;
        if (_currentOldCode is not null) _store.Delete(_currentOldCode);
        _current = null;
        _dirty = false;
        _editor.Visible = false;
        _welcome.Visible = true;
        ReloadPatients();
    }

    // ---------------- Test ----------------

    private void AddTest()
    {
        if (_current is null || string.IsNullOrWhiteSpace(_tName.Text)) return;
        double? value = double.TryParse(_tValue.Text.Replace('.', ','), System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.GetCultureInfo("it-IT"), out var v) ? v : null;
        if (value is null && _tValue.Text.Trim().Length > 0)
        {
            MessageBox.Show(this, "Il valore deve essere un numero (usa le note per il testo).", "Fisio AI");
            return;
        }
        _current.Tests.Add(new TestResult { Date = _tDate.Value.Date, Test = _tName.Text.Trim(), Value = value, Unit = _tUnit.Text.Trim(), Side = _tSide.Text, Notes = _tNotes.Text.Trim() });
        _tValue.Text = _tNotes.Text = "";
        FillTests(_tName.Text.Trim());
        MarkDirty();
    }

    private void RemoveTest()
    {
        if (_current is null || _tests.SelectedItems.Count == 0) return;
        foreach (ListViewItem i in _tests.SelectedItems) _current.Tests.Remove((TestResult)i.Tag!);
        FillTests();
        MarkDirty();
    }

    private void FillTests(string? select = null)
    {
        _tests.BeginUpdate();
        _tests.Items.Clear();
        if (_current is not null)
            foreach (var t in _current.Tests.OrderBy(t => t.Test).ThenByDescending(t => t.Date))
            {
                var it = new ListViewItem([t.Date.ToString("dd/MM/yyyy"), t.Test, t.Value?.ToString("0.#") ?? "", t.Unit, t.Side, t.Notes]) { Tag = t };
                _tests.Items.Add(it);
                if (select == t.Test && it.Index >= 0 && _tests.SelectedItems.Count == 0) it.Selected = true;
            }
        _tests.EndUpdate();
        _chart.Invalidate();
    }

    /// <summary>Andamento nel tempo del test selezionato (stesso test e stesso lato).</summary>
    private void PaintChart(object? sender, PaintEventArgs e)
    {
        var g = e.Graphics;
        g.SmoothingMode = System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
        var sel = _tests.SelectedItems.Count > 0 ? (TestResult)_tests.SelectedItems[0].Tag! : null;
        var rect = new Rectangle(60, 34, _chart.Width - 90, _chart.Height - 70);
        if (_current is null || sel is null)
        {
            TextRenderer.DrawText(g, "Seleziona un test per vedere l'andamento nel tempo", UiKit.Base, _chart.ClientRectangle, UiKit.Muted,
                TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter);
            return;
        }
        var pts = _current.Tests.Where(t => t.Test == sel.Test && t.Side == sel.Side && t.Value is not null).OrderBy(t => t.Date).ToList();
        TextRenderer.DrawText(g, $"{sel.Test}{(sel.Side.Length > 0 ? " - " + sel.Side : "")} ({sel.Unit})", UiKit.Bold, new Point(12, 8), UiKit.AccentDark);
        if (pts.Count == 0) return;
        double min = pts.Min(p => p.Value!.Value), max = pts.Max(p => p.Value!.Value);
        if (max - min < 1e-6) { min -= 1; max += 1; }
        double pad = (max - min) * 0.15; min -= pad; max += pad;
        DateTime d0 = pts[0].Date, d1 = pts[^1].Date;
        double span = Math.Max(1, (d1 - d0).TotalDays);
        PointF P(TestResult t) => new(
            pts.Count == 1 ? rect.Left + rect.Width / 2f : rect.Left + (float)((t.Date - d0).TotalDays / span) * rect.Width,
            rect.Bottom - (float)((t.Value!.Value - min) / (max - min)) * rect.Height);
        using var grid = new Pen(UiKit.Border);
        for (int i = 0; i <= 4; i++)
        {
            float y = rect.Top + rect.Height * i / 4f;
            g.DrawLine(grid, rect.Left, y, rect.Right, y);
            TextRenderer.DrawText(g, (max - (max - min) * i / 4).ToString("0.#"), UiKit.Base, new Point(8, (int)y - 9), UiKit.Muted);
        }
        using var line = new Pen(UiKit.Accent, 2.5f);
        if (pts.Count > 1) g.DrawLines(line, pts.Select(P).ToArray());
        using var dot = new SolidBrush(UiKit.AccentDark);
        foreach (var t in pts)
        {
            var p = P(t);
            g.FillEllipse(dot, p.X - 5, p.Y - 5, 10, 10);
            TextRenderer.DrawText(g, t.Value!.Value.ToString("0.#"), UiKit.Bold, new Point((int)p.X + 6, (int)p.Y - 22), UiKit.AccentDark);
            TextRenderer.DrawText(g, t.Date.ToString("dd/MM/yy"), UiKit.Base, new Point((int)p.X - 28, rect.Bottom + 6), UiKit.Muted);
        }
    }

    // ---------------- Programma ----------------

    private void FillProgram(int select = -1)
    {
        _program.BeginUpdate();
        _program.Items.Clear();
        if (_current is not null)
            foreach (var a in _current.Program)
            {
                var ex = _cat.Find(a.ExerciseId);
                var it = new ListViewItem([ex?.Name ?? a.ExerciseId + " (non più nel catalogo)", ex?.Region ?? "", ProgramSheet.DoseText(a), a.Side, a.Load,
                    ex?.Tracking is null ? "" : "sì", a.Notes]) { Tag = a, ForeColor = a.Active ? Color.Black : UiKit.Muted };
                _program.Items.Add(it);
            }
        if (select >= 0 && select < _program.Items.Count) _program.Items[select].Selected = true;
        _program.EndUpdate();
        ShowAssignment();
    }

    private Assignment? SelectedAssignment => _program.SelectedItems.Count > 0 ? (Assignment)_program.SelectedItems[0].Tag! : null;

    private void ShowAssignment()
    {
        var a = SelectedAssignment;
        var ex = a is null ? null : _cat.Find(a.ExerciseId);
        _progAnim.SetExercise(ex);
        _camera.Enabled = ex?.Tracking is not null;
        _progInfo.Text = ex is null
            ? "Aggiungi esercizi dal catalogo e selezionane uno per vederlo.\n\nGli esercizi con \"Webcam: sì\" si possono eseguire davanti alla webcam: il programma conta le ripetizioni e corregge a voce."
            : $"{ex.Name}\n\n{ex.Goal}\n\n{(ex.Tracking is null ? "Questo esercizio non è ancora riconosciuto dalla webcam." : "Riconosciuto dalla webcam: premi il pulsante qui sotto.")}";
    }

    private void AddFromCatalog()
    {
        if (_current is null) return;
        var region = _region.Text.Trim();
        using var f = new CatalogForm(_cat, picker: true, patientLabel: _code.Text.Trim(), preferRegion: region.Length > 0 ? region : null);
        if (f.ShowDialog(this) != DialogResult.OK) return;
        foreach (var ex in f.Picked)
        {
            if (_current.Program.Any(a => a.ExerciseId == ex.Id && a.Active)) continue;
            var a = AssignDialog.FromCatalog(ex);
            a.Side = _side.Text is "Destro" or "Sinistro" ? _side.Text : "";
            _current.Program.Add(a);
        }
        FillProgram(_current.Program.Count - 1);
        MarkDirty();
    }

    private void EditAssignment()
    {
        var a = SelectedAssignment;
        if (a is null || _current is null) return;
        var ex = _cat.Find(a.ExerciseId);
        if (ex is null) return;
        using var d = new AssignDialog(ex, a);
        if (d.ShowDialog(this) != DialogResult.OK) return;
        FillProgram(_current.Program.IndexOf(a));
        MarkDirty();
    }

    private void RemoveAssignment()
    {
        var a = SelectedAssignment;
        if (a is null || _current is null) return;
        _current.Program.Remove(a);
        FillProgram();
        MarkDirty();
    }

    private void MoveAssignment(int delta)
    {
        var a = SelectedAssignment;
        if (a is null || _current is null) return;
        int i = _current.Program.IndexOf(a), j = i + delta;
        if (j < 0 || j >= _current.Program.Count) return;
        _current.Program.RemoveAt(i);
        _current.Program.Insert(j, a);
        FillProgram(j);
        MarkDirty();
    }

    private void ExportSheet()
    {
        if (_current is null) return;
        Collect(_current);
        if (!_current.Program.Any(a => a.Active)) { MessageBox.Show(this, "Il programma non ha esercizi attivi.", "Fisio AI"); return; }
        var dir = Path.Combine(_store.Root, "schede");
        Directory.CreateDirectory(dir);
        var file = Path.Combine(dir, $"{PatientStore.SafeCode(_current.Code)}_{DateTime.Now:yyyy-MM-dd}.html");
        File.WriteAllText(file, ProgramSheet.Html(_current, _cat));
        UiKit.Open(file);
    }

    private void RunSelectedWithCamera()
    {
        var a = SelectedAssignment;
        var ex = a is null ? null : _cat.Find(a.ExerciseId);
        if (ex?.Tracking is null) return;
        char side = (a!.Side.Length > 0 ? a.Side : _side.Text) switch { "Sinistro" => 'L', "Destro" => 'R', _ => 'A' };
        OpenCamera(_code.Text.Trim(), ex.Tracking, side);
    }

    // ---------------- Sedute ----------------

    /// <summary>Dettaglio di una seduta (il file è cifrato: lo si legge solo da qui).</summary>
    private void ShowSession(SessionSummary s)
    {
        var errors = s.Errors.Count == 0 ? "nessuno" : string.Join("\n", s.Errors.OrderByDescending(e => e.Value)
            .Select(e => $"  - {(Coach.Cues.TryGetValue(e.Key, out var c) ? c.Say[0] : e.Key)}: {e.Value} ripetizioni"));
        MessageBox.Show(this, $"{s.Exercise} ({s.Side}) - {s.Date:dd/MM/yyyy HH:mm}\n" +
            $"Ripetizioni: {s.Reps}, corrette: {s.Correct}\nQualità media: {s.Quality?.ToString("0") ?? "-"}/100\n" +
            $"Escursione media: {(s.Peak is null ? "-" : s.Peak.Value.ToString("0") + "°")}{(s.Target is { } t ? $" (obiettivo {t:0}°)" : "")}\n" +
            $"Errori:\n{errors}\n\nRegistrata con: {s.Source}", "Seduta", MessageBoxButtons.OK, MessageBoxIcon.Information);
    }

    /// <summary>Report della settimana per il paziente: della settimana in corso, o della precedente se questa è ancora vuota.</summary>
    private void ExportWeeklyReport()
    {
        if (_current is null || _code.Text.Trim().Length == 0) return;
        Collect(_current);
        var sessions = _store.Sessions(_code.Text.Trim());
        var week = WeeklyReport.MondayOf(DateTime.Today);
        if (!sessions.Any(x => x.Date >= week) && sessions.Any(x => x.Date >= week.AddDays(-7))) week = week.AddDays(-7);
        var data = WeeklyReport.Build(sessions, week, _current.Program, id => _cat.Find(id)?.Tracking);
        Directory.CreateDirectory(_store.ReportsDir);
        var file = Path.Combine(_store.ReportsDir, $"{PatientStore.SafeCode(_current.Code)}_settimana_{week:yyyy-MM-dd}.html");
        File.WriteAllText(file, WeeklyReport.Html(_current, data));
        UiKit.Open(file);
    }

    private void FillSessions()
    {
        _sessions.BeginUpdate();
        _sessions.Items.Clear();
        if (_current is not null && _code.Text.Trim().Length > 0)
            foreach (var s in _store.Sessions(_code.Text.Trim()))
                _sessions.Items.Add(new ListViewItem([s.Date.ToString("dd/MM/yyyy HH:mm"), s.Exercise, s.Side, s.Reps.ToString(), s.Correct.ToString(),
                    s.Quality?.ToString("0") ?? "", s.Peak is null ? "" : s.Peak.Value.ToString("0") + "°"]) { Tag = s });
        _sessions.EndUpdate();
    }

    // ---------------- Finestre ----------------

    private void OpenCatalog()
    {
        var f = new CatalogForm(_cat) { StartCamera = ex => OpenCamera(_current is null ? null : _code.Text.Trim(), ex.Tracking, 'A') };
        f.FormClosed += (_, _) => f.Dispose();
        f.Show(this);
    }

    private void OpenCamera(string? patient, string? exerciseId, char side)
    {
        var f = new MainForm(patient, exerciseId, side);
        f.FormClosed += (_, _) => { FillSessions(); f.Dispose(); };
        f.Show(this);
    }
}
