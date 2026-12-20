using System.Security.Cryptography;
using System.Text;

namespace FisioPoseYolo.Core;

/// <summary>
/// Dove stanno i dati dei pazienti, uguale per la versione A e la versione B, così le sedute fatte con
/// l'una e con l'altra finiscono nello stesso archivio (pazienti, sedute, report).
/// Ordine: variabile d'ambiente FISIO_DATI; altrimenti la cartella "dati-pazienti" nella cartella del progetto
/// (la prima cartella sopra il programma che contiene "04-software"); altrimenti accanto al programma.
/// La cartella è esclusa da GitHub (.gitignore).
/// </summary>
public static class DataRoot
{
    public const string FolderName = "dati-pazienti";

    public static string Resolve(string? baseDir = null)
    {
        var env = Environment.GetEnvironmentVariable("FISIO_DATI");
        if (!string.IsNullOrWhiteSpace(env)) return Path.GetFullPath(env);
        baseDir ??= AppContext.BaseDirectory;
        for (var d = new DirectoryInfo(baseDir); d is not null; d = d.Parent)
            if (Directory.Exists(Path.Combine(d.FullName, "04-software"))) return Path.Combine(d.FullName, FolderName);
        return Path.Combine(baseDir, FolderName);
    }

    /// <summary>
    /// Porta nell'archivio comune i file rimasti nella vecchia cartella accanto al programma (versioni fino alla 0.4):
    /// sposta i file che nell'archivio comune mancano; quelli già presenti restano dove sono. Restituisce quanti ne ha spostati.
    /// </summary>
    public static int MigrateFrom(string oldRoot, string newRoot)
    {
        if (!Directory.Exists(oldRoot) || Path.GetFullPath(oldRoot).TrimEnd('\\', '/') == Path.GetFullPath(newRoot).TrimEnd('\\', '/')) return 0;
        int n = 0;
        foreach (var f in Directory.GetFiles(oldRoot, "*", SearchOption.AllDirectories))
        {
            var dest = Path.Combine(newRoot, Path.GetRelativePath(oldRoot, f));
            if (File.Exists(dest)) continue;
            Directory.CreateDirectory(Path.GetDirectoryName(dest)!);
            File.Copy(f, dest);
            File.Delete(f);   // niente copie in chiaro sparse sul disco
            n++;
        }
        return n;
    }
}

/// <summary>
/// Cifratura dei dati dei pazienti sul disco (GDPR art. 32: dati sanitari cifrati "a riposo").
/// Schema a busta, come nei prodotti sanitari: i file sono cifrati con AES-256-GCM con una chiave dei dati casuale;
/// la chiave dei dati è salvata in "chiave.dat" nella cartella dell'archivio, protetta con DPAPI di Windows
/// (legata all'utente di Windows: un altro utente o un altro PC non la può aprire).
/// I file vecchi in chiaro si leggono ancora e vengono cifrati al prossimo salvataggio.
/// </summary>
public sealed class DataCipher
{
    private static readonly byte[] Magic = "FISIOENC1"u8.ToArray();
    private readonly byte[] _key;

    private DataCipher(byte[] key) => _key = key;

    /// <summary>Apre (o crea al primo uso) la chiave dell'archivio in `root`.</summary>
    public static DataCipher Open(string root)
    {
        Directory.CreateDirectory(root);
        var file = Path.Combine(root, "chiave.dat");
        if (File.Exists(file)) return new DataCipher(Unwrap(File.ReadAllBytes(file)));
        var key = RandomNumberGenerator.GetBytes(32);
        var tmp = file + ".tmp";
        File.WriteAllBytes(tmp, Wrap(key));
        File.Move(tmp, file);
        return new DataCipher(key);
    }

    // Su Windows la chiave è protetta da DPAPI; altrove (solo per i test automatici su Linux) resta in chiaro con un'intestazione.
    private static byte[] Wrap(byte[] key) => OperatingSystem.IsWindows()
        ? [(byte)'W', .. ProtectedData.Protect(key, Magic, DataProtectionScope.CurrentUser)]
        : [(byte)'T', .. key];

    private static byte[] Unwrap(byte[] data) => data[0] switch
    {
        (byte)'W' when OperatingSystem.IsWindows() => ProtectedData.Unprotect(data[1..], Magic, DataProtectionScope.CurrentUser),
        (byte)'T' => data[1..],
        _ => throw new CryptographicException("La chiave dell'archivio non si può aprire da questo utente o da questo PC."),
    };

    public static bool IsEncrypted(ReadOnlySpan<byte> data) => data.StartsWith(Magic);

    public byte[] Encrypt(string text)
    {
        var plain = Encoding.UTF8.GetBytes(text);
        var nonce = RandomNumberGenerator.GetBytes(12);
        var cipher = new byte[plain.Length];
        var tag = new byte[16];
        using (var aes = new AesGcm(_key, 16)) aes.Encrypt(nonce, plain, cipher, tag, Magic);
        return [.. Magic, .. nonce, .. tag, .. cipher];
    }

    public string Decrypt(byte[] data)
    {
        if (!IsEncrypted(data)) return Encoding.UTF8.GetString(data);   // file vecchio, in chiaro
        int m = Magic.Length;
        var nonce = data.AsSpan(m, 12);
        var tag = data.AsSpan(m + 12, 16);
        var cipher = data.AsSpan(m + 28);
        var plain = new byte[cipher.Length];
        using (var aes = new AesGcm(_key, 16)) aes.Decrypt(nonce, cipher, tag, plain, Magic);
        return Encoding.UTF8.GetString(plain);
    }

    public string ReadText(string path) => Decrypt(File.ReadAllBytes(path));

    /// <summary>Scrive cifrato, passando da un file temporaneo per non lasciare file a metà.</summary>
    public void WriteText(string path, string text)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        var tmp = path + ".tmp";
        File.WriteAllBytes(tmp, Encrypt(text));
        File.Move(tmp, path, true);
    }
}
