using Microsoft.ML.OnnxRuntime;
using Microsoft.ML.OnnxRuntime.Tensors;

namespace FisioPoseYolo.Core;

/// <summary>Corpo 3D completo di una persona: 18.439 vertici della superficie e 70 punti, in metri, nella camera (x destra, y giù, z avanti).</summary>
public sealed class BodyResult
{
    public required float[] Vertices { get; init; }     // 18439 x 3, già nella camera
    public required float[] Joints3D { get; init; }     // 70 x 3, nella camera
    public required float[] Joints2D { get; init; }     // 70 x 2, pixel dell'immagine
    public required double Focal { get; init; }
    public double[] Joint(int i) => [Joints3D[3 * i], Joints3D[3 * i + 1], Joints3D[3 * i + 2]];
}

/// <summary>
/// InstantHMR (Adjel et al., 2026, https://github.com/Naturalpad-studio/InstantHMR): dal riquadro della persona
/// ricostruisce tutto il corpo in 3D (modello MHR di Meta). Stessa procedura del codice originale (inference.py):
/// ritaglio quadrato 1,2x del riquadro allargato, rete con "kinematic fit" (fit1), poi il modello del corpo.
/// Codice Apache-2.0; i pesi dei modelli nano/medium sono solo per ricerca (non commerciale).
/// </summary>
public sealed class BodyMesh : IDisposable
{
    private const double CropExpand = 1.2, DetectorToGtBox = 1 / 0.866, FocalFallbackDiag = 1.05;
    private readonly InferenceSession _net, _body;
    private readonly int _size;
    private readonly double _scale;
    public int[] Faces { get; }

    /// <param name="modelPath">instanthmr-*-fit1.onnx</param>
    /// <param name="bodyPath">mhr-body.onnx</param>
    /// <param name="options">opzioni di onnxruntime (per esempio DirectML sulla scheda grafica); null = processore</param>
    public BodyMesh(string modelPath, string bodyPath, SessionOptions? options = null)
    {
        _net = options is null ? new InferenceSession(modelPath) : new InferenceSession(modelPath, options);
        _body = options is null ? new InferenceSession(bodyPath) : new InferenceSession(bodyPath, options);
        var meta = _net.ModelMetadata.CustomMetadataMap;
        _size = meta.TryGetValue("image_size", out var s) ? int.Parse(s) : 288;
        _scale = meta.TryGetValue("crop_scales", out var cs) ? double.Parse(cs.Split(',')[0], System.Globalization.CultureInfo.InvariantCulture) : 0.9;
        if (!meta.TryGetValue("crops", out var c) || c != "1") throw new InvalidOperationException("Serve un modello InstantHMR con fit1 (instanthmr-*-fit1.onnx).");
        var faces = Convert.FromBase64String(_body.ModelMetadata.CustomMetadataMap["mesh_faces"]);
        Faces = new int[faces.Length / 4];
        Buffer.BlockCopy(faces, 0, Faces, 0, faces.Length);
    }

    public static double DefaultFocal(int w, int h) => FocalFallbackDiag * Math.Sqrt((double)w * w + (double)h * h);

    /// <summary>
    /// rgb: pixel dell'immagine (3 byte per pixel, ordine R G B, righe consecutive di `stride` byte).
    /// box: riquadro della persona (x1, y1, x2, y2) dato da YOLO.
    /// </summary>
    public BodyResult Predict(ReadOnlySpan<byte> rgb, int w, int h, int stride, (double X1, double Y1, double X2, double Y2) box, double? focal = null,
        bool bgr = false)
    {
        double f = focal ?? DefaultFocal(w, h);
        // riquadro allargato come nel codice originale, poi ritaglio quadrato scalato
        double cx = (box.X1 + box.X2) / 2, cy = (box.Y1 + box.Y2) / 2;
        double hw = (box.X2 - box.X1) * DetectorToGtBox / 2, hh = (box.Y2 - box.Y1) * DetectorToGtBox / 2;
        double size = Math.Max(2 * hw, 2 * hh) * _scale;
        var cliff = new[] { (float)Math.Atan((cx - w / 2.0) / f), (float)Math.Atan((cy - h / 2.0) / f), (float)(size / f) };
        double side = size * CropExpand;
        int ix1 = (int)Math.Floor(cx - side / 2), iy1 = (int)Math.Floor(cy - side / 2);
        int ix2 = (int)Math.Ceiling(cx - side / 2 + side), iy2 = (int)Math.Ceiling(cy - side / 2 + side);
        double sx = (double)(ix2 - ix1) / _size, sy = (double)(iy2 - iy1) / _size;

        var image = new DenseTensor<byte>([1, _size, _size, 3]);
        var buf = image.Buffer.Span;
        int r0 = bgr ? 2 : 0, b0 = bgr ? 0 : 2;
        for (int v = 0; v < _size; v++)
        {
            double py = iy1 + (v + 0.5) * sy - 0.5;          // stessa trasformazione di cv2.warpAffine (inversa)
            int y0 = (int)Math.Floor(py); double fy = py - y0;
            for (int u = 0; u < _size; u++)
            {
                double px = ix1 + (u + 0.5) * sx - 0.5;
                int x0 = (int)Math.Floor(px); double fx = px - x0;
                int o = (v * _size + u) * 3;
                for (int ch = 0; ch < 3; ch++)
                {
                    int src = ch == 0 ? r0 : ch == 2 ? b0 : 1;
                    double a = Px(rgb, w, h, stride, x0, y0, src), b = Px(rgb, w, h, stride, x0 + 1, y0, src);
                    double c = Px(rgb, w, h, stride, x0, y0 + 1, src), d = Px(rgb, w, h, stride, x0 + 1, y0 + 1, src);
                    double val = (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
                    buf[o + ch] = (byte)Math.Clamp(Math.Round(val), 0, 255);
                }
            }
        }
        var inputs = new List<NamedOnnxValue>
        {
            NamedOnnxValue.CreateFromTensor("image", image),
            NamedOnnxValue.CreateFromTensor("cliff_cond", new DenseTensor<float>(cliff, [1, 3])),
            NamedOnnxValue.CreateFromTensor("crop_box", new DenseTensor<float>(new[] { (float)ix1, iy1, ix2 - ix1, iy2 - iy1 }, [1, 4])),
            NamedOnnxValue.CreateFromTensor("cam", new DenseTensor<float>(new[] { (float)f, w / 2f, h / 2f }, [1, 3])),
        };
        using var outs = _net.Run(inputs);
        Tensor<float> Get(IEnumerable<DisposableNamedOnnxValue> o, string n) => o.First(x => x.Name == n).AsTensor<float>();
        var mhr = Get(outs, "mhr_params").ToArray();
        var shape = Get(outs, "shape_params").ToArray();
        var trans = Get(outs, "cam_trans").ToArray();
        var j2d = Get(outs, "joints_2d").ToArray();

        using var body = _body.Run([
            NamedOnnxValue.CreateFromTensor("mhr_params", new DenseTensor<float>(mhr, [1, mhr.Length])),
            NamedOnnxValue.CreateFromTensor("shape_params", new DenseTensor<float>(shape, [1, shape.Length])),
        ]);
        var verts = Get(body, "vertices").ToArray();
        var joints = Get(body, "joints_3d").ToArray();
        for (int i = 0; i < verts.Length; i += 3) { verts[i] += trans[0]; verts[i + 1] += trans[1]; verts[i + 2] += trans[2]; }
        for (int i = 0; i < joints.Length; i += 3) { joints[i] += trans[0]; joints[i + 1] += trans[1]; joints[i + 2] += trans[2]; }
        return new BodyResult { Vertices = verts, Joints3D = joints, Joints2D = j2d, Focal = f };
    }

    private static byte Px(ReadOnlySpan<byte> img, int w, int h, int stride, int x, int y, int ch) =>
        x < 0 || y < 0 || x >= w || y >= h ? (byte)0 : img[y * stride + x * 3 + ch];

    public void Dispose() { _net.Dispose(); _body.Dispose(); }

    // ---------------------------------------------------------------- angoli 3D dal corpo completo
    // indici MHR70: 5-6 spalle, 7-8 gomiti, 62/41 polsi, 9-10 anche, 11-12 ginocchia, 13-14 caviglie, 17/20 talloni, 15/18 alluci, 3-4 orecchie, 69 collo
    private static double[] Sub(double[] a, double[] b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    private static double Angle(double[] u, double[] v)
    {
        double nu = Math.Sqrt(u[0] * u[0] + u[1] * u[1] + u[2] * u[2]), nv = Math.Sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
        if (nu < 1e-9 || nv < 1e-9) return double.NaN;
        return Math.Acos(Math.Clamp((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (nu * nv), -1, 1)) * 180 / Math.PI;
    }

    /// <summary>
    /// Le stesse grandezze di Features2D (knee_flex_L, trunk_flex, ...) ma calcolate in 3D sul corpo completo:
    /// non dipendono da come il paziente è girato rispetto alla camera.
    /// </summary>
    public static Dictionary<string, double> Features(BodyResult b)
    {
        var f = new Dictionary<string, double>();
        foreach (var (s, sh, el, wr, hip, kn, an, ear, heel, toe) in new[] { ("L", 5, 7, 62, 9, 11, 13, 3, 17, 15), ("R", 6, 8, 41, 10, 12, 14, 4, 20, 18) })
        {
            double[] Sh = b.Joint(sh), El = b.Joint(el), Wr = b.Joint(wr), Hp = b.Joint(hip), Kn = b.Joint(kn), An = b.Joint(an);
            f["knee_flex_" + s] = 180 - Angle(Sub(Hp, Kn), Sub(An, Kn));
            f["hip_flex_" + s] = 180 - Angle(Sub(Sh, Hp), Sub(Kn, Hp));
            f["shoulder_abd_" + s] = Angle(Sub(El, Sh), Sub(Hp, Sh));
            f["elbow_flex_" + s] = 180 - Angle(Sub(Sh, El), Sub(Wr, El));
            f["ankle_dorsi_" + s] = 90 - Angle(Sub(Kn, An), Sub(b.Joint(toe), b.Joint(heel)));
            double shW = Math.Max(Math.Sqrt(Sub(b.Joint(5), b.Joint(6)).Sum(x => x * x)), 1e-3);
            f["shoulder_hike_" + s] = Math.Sqrt(Sub(b.Joint(ear), Sh).Sum(x => x * x)) / shW;
        }
        double[] Mid(int a, int c) { var p = b.Joint(a); var q = b.Joint(c); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]; }
        var trunk = Sub(Mid(5, 6), Mid(9, 10));                       // dal bacino alle spalle
        f["trunk_flex"] = Angle(trunk, [0, -1, 0]);                   // y verso il basso: verticale = (0, -1, 0)
        f["trunk_lateral"] = Math.Atan2(trunk[0], -trunk[1]) * 180 / Math.PI;
        double kneeW = Math.Abs(b.Joint(11)[0] - b.Joint(12)[0]), ankW = Math.Abs(b.Joint(13)[0] - b.Joint(14)[0]);
        f["knee_valgus"] = ankW > 0.03 ? kneeW / ankW : 1;
        return f;
    }
}
