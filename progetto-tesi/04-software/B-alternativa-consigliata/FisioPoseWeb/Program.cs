using System.Diagnostics;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.Extensions.FileProviders;

// Avvia un server locale (solo su questo PC, offline) e apre la web app nel browser predefinito.
const string url = "http://localhost:8765";

var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    ContentRootPath = AppContext.BaseDirectory,
    WebRootPath = Path.Combine(AppContext.BaseDirectory, "wwwroot"),
});
builder.WebHost.UseUrls(url);
builder.Logging.SetMinimumLevel(LogLevel.Warning);
var app = builder.Build();

var types = new FileExtensionContentTypeProvider();
types.Mappings[".mjs"] = "text/javascript";
types.Mappings[".wasm"] = "application/wasm";
types.Mappings[".task"] = "application/octet-stream";

app.UseDefaultFiles();
app.UseStaticFiles(new StaticFileOptions
{
    ContentTypeProvider = types,
    FileProvider = new PhysicalFileProvider(app.Environment.WebRootPath),
});

// Salvataggio delle sedute sul PC (usato dal pulsante "Salva sul PC" della web app).
// Le sedute contengono dati del paziente: restano solo su questo PC, cifrate, nell'archivio comune con la versione A
// (cartella dati-pazienti del progetto, esclusa da GitHub; vedi DataStore.cs). Così il report settimanale le vede tutte.
var dataRoot = FisioPoseYolo.Core.DataRoot.Resolve();
FisioPoseYolo.Core.DataRoot.MigrateFrom(Path.Combine(AppContext.BaseDirectory, FisioPoseYolo.Core.DataRoot.FolderName), dataRoot);
var sessionsDir = Path.Combine(dataRoot, "sedute");
var cipher = FisioPoseYolo.Core.DataCipher.Open(dataRoot);
app.MapGet("/api/ping", () => Results.Ok(new { ok = true }));
app.MapPost("/api/session", async (HttpRequest request) =>
{
    using var doc = await System.Text.Json.JsonDocument.ParseAsync(request.Body);
    if (!doc.RootElement.TryGetProperty("name", out var nameEl) || !doc.RootElement.TryGetProperty("data", out var data))
        return Results.BadRequest("Servono 'name' e 'data'.");
    var name = Path.GetFileName(nameEl.GetString() ?? "");
    if (name.Length == 0 || !name.EndsWith(".json", StringComparison.OrdinalIgnoreCase) || name.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0)
        return Results.BadRequest("Nome file non valido.");
    cipher.WriteText(Path.Combine(sessionsDir, name), data.GetRawText());
    return Results.Ok(new { saved = name });
});

app.Lifetime.ApplicationStarted.Register(() =>
{
    Console.WriteLine($"Fisio AI è aperta nel browser: {url}");
    Console.WriteLine("Chiudi questa finestra per spegnerla.");
    try { Process.Start(new ProcessStartInfo(url) { UseShellExecute = true }); }
    catch { Console.WriteLine("Apri a mano questo indirizzo nel browser (Chrome o Edge)."); }
});

app.Run();
