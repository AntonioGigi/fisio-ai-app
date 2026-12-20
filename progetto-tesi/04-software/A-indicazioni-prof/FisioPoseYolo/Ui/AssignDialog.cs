using FisioPoseYolo.Core;

namespace FisioPoseYolo.Ui;

/// <summary>Dosaggio personalizzato di un esercizio assegnato: serie, ripetizioni, tenuta, frequenza, lato, carico, note.</summary>
internal sealed class AssignDialog : Form
{
    private readonly NumericUpDown _sets = Num(0, 10), _reps = Num(0, 100), _hold = Num(0, 300), _week = Num(0, 14);
    private readonly ComboBox _side = new() { DropDownStyle = ComboBoxStyle.DropDown, Width = 200 };
    private readonly TextBox _load = new() { Width = 300, PlaceholderText = "es. elastico giallo, bottiglia 0,5 kg" };
    private readonly TextBox _notes = new() { Width = 300, Height = 70, Multiline = true };
    private readonly DateTimePicker _start = new() { Format = DateTimePickerFormat.Short, Width = 140 };
    private readonly CheckBox _active = new() { Text = "Attivo nel programma", AutoSize = true, Checked = true };

    public AssignDialog(CatalogExercise ex, Assignment a)
    {
        AutoScaleDimensions = new SizeF(96F, 96F);
        AutoScaleMode = AutoScaleMode.Dpi;
        Text = "Dosaggio: " + ex.Name;
        Font = UiKit.Base;
        FormBorderStyle = FormBorderStyle.FixedDialog;
        MaximizeBox = MinimizeBox = false;
        StartPosition = FormStartPosition.CenterParent;
        AutoSize = true;
        AutoSizeMode = AutoSizeMode.GrowAndShrink;
        Padding = new Padding(16);
        BackColor = Color.White;

        _side.Items.AddRange(["", "Destro", "Sinistro", "Entrambi"]);
        _sets.Value = a.Sets; _reps.Value = a.Reps; _hold.Value = a.HoldS; _week.Value = a.TimesPerWeek;
        _side.Text = a.Side; _load.Text = a.Load; _notes.Text = a.Notes; _start.Value = a.Start; _active.Checked = a.Active;

        var grid = new TableLayoutPanel { ColumnCount = 2, AutoSize = true, Dock = DockStyle.Top };
        void Row(string label, Control c) { grid.Controls.Add(UiKit.Label(label, UiKit.Bold)); grid.Controls.Add(c); }
        Row("Serie", _sets);
        Row("Ripetizioni", _reps);
        Row("Tenuta (secondi)", _hold);
        Row("Volte a settimana", _week);
        Row("Lato", _side);
        Row("Resistenza / carico", _load);
        Row("Dal giorno", _start);
        Row("Note per il paziente", _notes);
        grid.Controls.Add(new Label());
        grid.Controls.Add(_active);

        var hint = UiKit.Label("Indicazione del catalogo: " + ex.Dosage, null, UiKit.Muted);
        hint.MaximumSize = new Size(480, 0);
        var ok = UiKit.Button("Salva", primary: true, width: 110);
        var cancel = UiKit.Button("Annulla", width: 110);
        ok.Click += (_, _) =>
        {
            a.Sets = (int)_sets.Value; a.Reps = (int)_reps.Value; a.HoldS = (int)_hold.Value; a.TimesPerWeek = (int)_week.Value;
            a.Side = _side.Text.Trim(); a.Load = _load.Text.Trim(); a.Notes = _notes.Text.Trim(); a.Start = _start.Value.Date; a.Active = _active.Checked;
            DialogResult = DialogResult.OK;
        };
        cancel.DialogResult = DialogResult.Cancel;
        AcceptButton = ok;
        CancelButton = cancel;
        var buttons = new FlowLayoutPanel { AutoSize = true, Dock = DockStyle.Top, FlowDirection = FlowDirection.RightToLeft };
        buttons.Controls.Add(cancel);
        buttons.Controls.Add(ok);
        var stack = new FlowLayoutPanel { FlowDirection = FlowDirection.TopDown, AutoSize = true, WrapContents = false };
        stack.Controls.Add(hint);
        stack.Controls.Add(grid);
        stack.Controls.Add(buttons);
        Controls.Add(stack);
    }

    private static NumericUpDown Num(int min, int max) => new() { Minimum = min, Maximum = max, Width = 80 };

    /// <summary>Nuova assegnazione con il dosaggio standard del catalogo.</summary>
    public static Assignment FromCatalog(CatalogExercise ex) => new()
    {
        ExerciseId = ex.Id, Sets = ex.Dosage.Sets, Reps = ex.Dosage.Reps, HoldS = ex.Dosage.HoldS,
        TimesPerWeek = ex.Dosage.Frequency.Contains("giorno") ? 7 : ex.Dosage.Frequency.Contains("3 volte") ? 3 : 5,
    };
}
