using YoloDotNet.Models;

namespace FisioPoseYolo;

/// <summary>
/// I 17 punti del corpo del formato COCO usato da YOLO pose, i segmenti da disegnare
/// e il calcolo degli angoli articolari sul piano dell'immagine (2D).
/// </summary>
public static class Skeleton
{
    public const int Nose = 0, LEye = 1, REye = 2, LEar = 3, REar = 4,
        LShoulder = 5, RShoulder = 6, LElbow = 7, RElbow = 8, LWrist = 9, RWrist = 10,
        LHip = 11, RHip = 12, LKnee = 13, RKnee = 14, LAnkle = 15, RAnkle = 16;

    public static readonly (int A, int B)[] Bones =
    [
        (LShoulder, RShoulder), (LShoulder, LElbow), (LElbow, LWrist), (RShoulder, RElbow), (RElbow, RWrist),
        (LShoulder, LHip), (RShoulder, RHip), (LHip, RHip),
        (LHip, LKnee), (LKnee, LAnkle), (RHip, RKnee), (RKnee, RAnkle),
        (Nose, LEye), (Nose, REye), (LEye, LEar), (REye, REar),
    ];

    /// <summary>Angoli mostrati a schermo: nome, punto prossimale, articolazione, punto distale.</summary>
    public static readonly (string Name, int A, int Joint, int C)[] Angles =
    [
        ("Ginocchio sx", LHip, LKnee, LAnkle),
        ("Ginocchio dx", RHip, RKnee, RAnkle),
        ("Anca sx", LShoulder, LHip, LKnee),
        ("Anca dx", RShoulder, RHip, RKnee),
        ("Gomito sx", LShoulder, LElbow, LWrist),
        ("Gomito dx", RShoulder, RElbow, RWrist),
        ("Spalla sx", LHip, LShoulder, LElbow),
        ("Spalla dx", RHip, RShoulder, RElbow),
    ];

    /// <summary>
    /// Angolo interno in gradi tra i segmenti articolazione-A e articolazione-C.
    /// Restituisce null se uno dei tre punti è poco affidabile.
    /// </summary>
    public static double? Angle(KeyPoint[] k, int a, int joint, int c, double minConfidence)
    {
        if (k[a].Confidence < minConfidence || k[joint].Confidence < minConfidence || k[c].Confidence < minConfidence)
            return null;

        double ux = k[a].X - k[joint].X, uy = k[a].Y - k[joint].Y;
        double vx = k[c].X - k[joint].X, vy = k[c].Y - k[joint].Y;
        double nu = Math.Sqrt(ux * ux + uy * uy), nv = Math.Sqrt(vx * vx + vy * vy);
        if (nu < 1e-6 || nv < 1e-6) return null;

        double cos = Math.Clamp((ux * vx + uy * vy) / (nu * nv), -1.0, 1.0);
        return Math.Acos(cos) * 180.0 / Math.PI;
    }
}
