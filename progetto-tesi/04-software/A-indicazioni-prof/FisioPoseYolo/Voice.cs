using System.Globalization;
using System.Speech.Synthesis;

namespace FisioPoseYolo;

/// <summary>Assistente vocale offline (sintesi vocale di Windows), con una voce italiana se installata.</summary>
public sealed class Voice : IDisposable
{
    private readonly SpeechSynthesizer? _synth;
    private DateTime _lastError = DateTime.MinValue;
    public bool Enabled { get; set; } = true;
    public string? VoiceName { get; }

    public Voice()
    {
        try
        {
            _synth = new SpeechSynthesizer();
            _synth.SetOutputToDefaultAudioDevice();
            var it = _synth.GetInstalledVoices().FirstOrDefault(v => v.Enabled && v.VoiceInfo.Culture.TwoLetterISOLanguageName == "it");
            if (it is not null) _synth.SelectVoice(it.VoiceInfo.Name);
            else _synth.SelectVoiceByHints(VoiceGender.NotSet, VoiceAge.NotSet, 0, new CultureInfo("it-IT"));
            _synth.Rate = 1;
            VoiceName = _synth.Voice.Name;
        }
        catch { _synth = null; }   // nessuna voce disponibile: il programma funziona lo stesso, solo a schermo
    }

    /// <summary>kind: "error" (al massimo una ogni 3 secondi, senza interrompere), "rep" e "info" (interrompono).</summary>
    public void Say(string text, string kind)
    {
        if (!Enabled || _synth is null || string.IsNullOrWhiteSpace(text)) return;
        if (kind == "error")
        {
            if ((DateTime.Now - _lastError).TotalSeconds < 3 || _synth.State == SynthesizerState.Speaking) return;
            _lastError = DateTime.Now;
        }
        else _synth.SpeakAsyncCancelAll();
        _synth.SpeakAsync(text);
    }

    public void Dispose() => _synth?.Dispose();
}
