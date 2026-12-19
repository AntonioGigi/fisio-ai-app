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

app.Lifetime.ApplicationStarted.Register(() =>
{
    Console.WriteLine($"Fisio AI è aperta nel browser: {url}");
    Console.WriteLine("Chiudi questa finestra per spegnerla.");
    try { Process.Start(new ProcessStartInfo(url) { UseShellExecute = true }); }
    catch { Console.WriteLine("Apri a mano questo indirizzo nel browser (Chrome o Edge)."); }
});

app.Run();
