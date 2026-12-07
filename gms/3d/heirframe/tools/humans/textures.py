# blender -b --python tools/humans/textures.py   (after build_humans.py; needs sips + cwebp)
import bpy, os, glob, subprocess, statistics

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "assets", "humans", "tex")
DATA = os.path.expanduser("~/Library/Application Support/Blender/5.3/extensions/.user/blender_org/mpfb/data")
TMP = os.path.join(OUT, "_tmp")
os.makedirs(TMP, exist_ok=True)

SKINS = {"skin_light": "skins/young_caucasian_female/young_lightskinned_female_diffuse.png",
         "skin_medium": "skins/young_asian_female/young_lightskinned_female_diffuse3.png",
         "skin_dark": "skins/young_african_female/young_darkskinned_female_diffuse.png"}


def mhmat_tex(folder, key="diffuseTexture"):
    for f in glob.glob(os.path.join(folder, "*.mhmat")):
        for line in open(f):
            if line.startswith(key):
                return os.path.join(folder, line.split(None, 1)[1].strip())


def run(*a):
    subprocess.run(a, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def jpg(src, dst, size, q=72):
    run("sips", "-Z", str(size), "-s", "format", "jpeg", "-s", "formatOptions", str(q), src, "--out", dst)


def grey_webp(src, dst, size, target=0.72, q=82):
    im = bpy.data.images.load(src)
    im.scale(size, size)
    p = list(im.pixels)
    lum = [0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2] for i in range(0, len(p), 4)]
    opaque = [l for l, a in zip(lum, p[3::4]) if a > 0.5] or [0.5]
    k = target / max(0.02, statistics.median(opaque))
    for j, l in enumerate(lum):
        v = min(1.0, l * k)
        p[j * 4] = p[j * 4 + 1] = p[j * 4 + 2] = v
    im.pixels = p
    tmp = os.path.join(TMP, os.path.basename(dst) + ".png")
    im.filepath_raw = tmp
    im.file_format = 'PNG'
    im.save()
    run("cwebp", "-q", str(q), "-alpha_q", "90", tmp, "-o", dst)


def save_np(arr, dst, q=70):
    import numpy as np
    h, w = arr.shape[:2]
    im = bpy.data.images.new("t", w, h, alpha=False)
    rgba = np.ones((h, w, 4), np.float32)
    rgba[..., :3] = arr if arr.ndim == 3 else arr[..., None]
    im.pixels = rgba.ravel()
    tmp = os.path.join(TMP, os.path.basename(dst) + ".png")
    im.filepath_raw = tmp
    im.file_format = 'PNG'
    im.save()
    jpg(tmp, dst, w, q)


def fabrics():
    """Tileable greyscale fabrics (tinted in the page). CC0, procedural."""
    import numpy as np
    rng = np.random.default_rng(7)

    def tile_noise(n, k):
        f = np.fft.fft2(rng.standard_normal((n, n)))
        fy, fx = np.meshgrid(np.fft.fftfreq(n), np.fft.fftfreq(n), indexing="ij")
        r = np.sqrt(fx * fx + fy * fy) + 1e-6
        a = np.real(np.fft.ifft2(f * np.exp(-(r * k) ** 2)))
        return (a - a.mean()) / (a.std() + 1e-9)

    n = 256
    y, x = np.mgrid[0:n, 0:n] / n
    rib = 0.5 + 0.5 * np.cos(2 * np.pi * x * 32)
    knit = 0.86 + 0.07 * rib + 0.02 * tile_noise(n, 30) + 0.012 * rng.standard_normal((n, n))
    save_np(np.clip(knit, 0, 1), os.path.join(OUT, "fabric_knit.jpg"))
    weave = 0.9 + 0.025 * (np.cos(2 * np.pi * x * 48) * np.cos(2 * np.pi * y * 48)) + 0.02 * tile_noise(n, 20) + 0.01 * rng.standard_normal((n, n))
    save_np(np.clip(weave, 0, 1), os.path.join(OUT, "gown_shift.jpg"))
    n = 512
    y, x = np.mgrid[0:n, 0:n] / n
    base = 0.92 + 0.02 * (np.cos(2 * np.pi * x * 64) * np.cos(2 * np.pi * y * 64)) + 0.015 * tile_noise(n, 30)
    motif = np.zeros((n, n))
    for cy, cx, s in [(0.25, 0.25, 1), (0.75, 0.75, 1), (0.25, 0.75, 0.6), (0.75, 0.25, 0.6)]:
        dx = np.minimum(abs(x - cx), 1 - abs(x - cx))
        dy = np.minimum(abs(y - cy), 1 - abs(y - cy))
        d = dx + dy
        motif = np.maximum(motif, np.clip((0.05 * s - d) * 120, 0, 1) * (1 - np.clip((0.028 * s - d) * 120, 0, 1)))
    save_np(np.clip(base - 0.42 * motif, 0, 1), os.path.join(OUT, "gown_ward.jpg"), 72)


done = []
fabrics()
for k, rel in SKINS.items():
    jpg(os.path.join(DATA, rel), os.path.join(OUT, k + ".jpg"), 1536, 66)
    done.append(k)
for g in sorted(glob.glob(os.path.join(HERE, "..", "..", "assets", "humans", "*.glb"))):
    n = os.path.basename(g)[:-4]
    kind, _, aid = n.partition("_")
    if kind == "hair":
        grey_webp(mhmat_tex(os.path.join(DATA, "hair", aid)), os.path.join(OUT, n + ".webp"), 512 if aid == "afro01" else 1024, q=60)
    elif kind in ("under", "gown"):
        continue
    elif kind in ("outfit", "shoes"):
        jpg(mhmat_tex(os.path.join(DATA, "clothes", aid)), os.path.join(OUT, n + ".jpg"), 512 if kind == "shoes" else 1024, 66)
    else:
        continue
    done.append(n)
grey_webp(os.path.join(DATA, "eyebrows/eyebrow001/eyebrow001.png"), os.path.join(OUT, "brows.webp"), 512, 0.8)
grey_webp(os.path.join(DATA, "eyelashes/eyelashes01/eyelashes01.png"), os.path.join(OUT, "lashes.webp"), 256, 0.5)
grey_webp(os.path.join(DATA, "eyes/materials/ice_eye.png"), os.path.join(OUT, "eye.webp"), 256, 0.75)
for f in glob.glob(os.path.join(TMP, "*")):
    os.remove(f)
os.rmdir(TMP)
print("[textures]", done)
