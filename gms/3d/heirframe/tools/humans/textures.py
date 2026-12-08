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
    n = 256
    y, x = np.mgrid[0:n, 0:n] / n
    # smooth cotton drill: low-contrast diagonal wale, broad mottling, no per-pixel grain (grain read as fur)
    twill = 0.5 + 0.5 * np.sin(2 * np.pi * (x + y) * 16)
    canvas = 0.9 + 0.025 * twill + 0.008 * tile_noise(n, 60)
    save_np(np.clip(canvas, 0, 1), os.path.join(OUT, "fabric_canvas.jpg"))
    herring = np.sin(2 * np.pi * (x + np.where((y * 12) % 1 < 0.5, y, -y)) * 20)
    wool = 0.88 + 0.03 * herring + 0.01 * tile_noise(n, 60)
    save_np(np.clip(wool, 0, 1), os.path.join(OUT, "fabric_wool.jpg"))
    sh = np.ones((64, 64, 3), np.float32) * 0.85
    sh[:, 32:] = (0.06, 0.06, 0.07)
    save_np(sh, os.path.join(OUT, "shades.jpg"), 80)


def hair_atlas():
    """Strand atlas for hairgen.py: 4 columns (straight, wavy, coily, dread) root at top, cap tile at the bottom."""
    import numpy as np
    rng = np.random.default_rng(11)
    n = 512
    lum = np.zeros((n, n), np.float32)
    al = np.zeros((n, n), np.float32)
    rows = np.arange(384)
    for col in range(3):
        x0 = col * 128
        for k in range(420):
            x = rng.uniform(3, 125)
            ln = int(384 * rng.uniform(0.55, 1.0))
            ph = rng.uniform(0, 6.28)
            amp, fr = [(0.6, 0.01), (5.0, 0.03), (4.0, 0.16)][col]
            xs = x + amp * np.sin(rows[:ln] * fr + ph) + rng.normal(0, 0.15, ln).cumsum() * 0.05
            b = rng.uniform(0.55, 1.0)
            w = rng.uniform(0.6, 1.4)
            for dx in (-1, 0, 1):
                xi = np.clip((xs + dx).astype(int), 0, 127) + x0
                cov = np.clip(w - np.abs(xs + dx - np.round(xs + dx)) - abs(dx) * 0.5, 0, 1)
                tip = np.clip((ln - rows[:ln]) / 40.0, 0, 1)
                a = cov * tip
                lum[rows[:ln], xi] = np.maximum(lum[rows[:ln], xi], b * a + lum[rows[:ln], xi] * (1 - a))
                al[rows[:ln], xi] = np.maximum(al[rows[:ln], xi], a)
    y, x = np.mgrid[0:384, 0:128]
    tw = 0.5 + 0.5 * np.sin((x / 128.0) * 6.283 * 3 + y * 0.35)
    lum[:384, 384:] = 0.55 + 0.35 * tw + rng.normal(0, 0.06, (384, 128))
    al[:384, 384:] = 1.0
    cap = 0.62 + 0.22 * np.sin(np.arange(n)[None, :] * 0.9 + rng.normal(0, 1, (118, n)).cumsum(0) * 0.08) + rng.normal(0, 0.05, (118, n))
    lum[394:512] = cap
    al[394:512] = 1.0
    # hairline fade strip (rows 384-393): cap noise with alpha ramping 0 -> 1, broken up per column
    lum[384:394] = cap[:10]
    ramp = np.clip((np.arange(10)[:, None] - 1.0) / 8.0 + rng.normal(0, 0.18, (1, n)), 0, 1)
    al[384:394] = ramp
    al[:384, :384] = np.clip(al[:384, :384] * 1.25, 0, 1)
    rgba = np.ones((n, n, 4), np.float32)
    rgba[..., 0] = rgba[..., 1] = rgba[..., 2] = np.clip(lum, 0, 1)
    rgba[..., 3] = al
    im = bpy.data.images.new("hair_gen", n, n, alpha=True)
    im.pixels = rgba[::-1].ravel()
    tmp = os.path.join(TMP, "hair_gen.png")
    im.filepath_raw = tmp
    im.file_format = 'PNG'
    im.save()
    run("cwebp", "-q", "70", "-alpha_q", "85", tmp, "-o", os.path.join(OUT, "hair_gen.webp"))


def pores():
    """Tileable micro-normal map for skin (pores + fine creases), CC0 procedural."""
    import numpy as np
    rng = np.random.default_rng(5)
    n = 256
    h = np.zeros((n, n), np.float32)
    y, x = np.mgrid[0:n, 0:n]
    for _ in range(900):
        cx, cy, r = rng.uniform(0, n), rng.uniform(0, n), rng.uniform(1.0, 2.2)
        dx = np.minimum(abs(x - cx), n - abs(x - cx))
        dy = np.minimum(abs(y - cy), n - abs(y - cy))
        h -= np.exp(-(dx * dx + dy * dy) / (r * r)) * rng.uniform(0.5, 1.0)
    f = np.fft.fft2(rng.standard_normal((n, n)))
    fy, fx = np.meshgrid(np.fft.fftfreq(n), np.fft.fftfreq(n), indexing="ij")
    h += 0.35 * np.real(np.fft.ifft2(f * np.exp(-(np.sqrt(fx * fx + fy * fy) * 18) ** 2))) / 0.02
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5
    k = 1.0 / max(1e-6, np.percentile(np.abs(np.concatenate([gx.ravel(), gy.ravel()])), 99))
    nx, ny = -gx * k, gy * k
    nz = np.ones_like(nx) * 1.6
    l = np.sqrt(nx * nx + ny * ny + nz * nz)
    rgb = np.stack([nx / l, ny / l, nz / l], -1) * 0.5 + 0.5
    save_np(rgb[::-1].astype(np.float32), os.path.join(OUT, "skin_pores.jpg"), 85)


done = []
pores()
fabrics()
hair_atlas()
for k, rel in SKINS.items():
    jpg(os.path.join(DATA, rel), os.path.join(OUT, k + ".jpg"), 1536, 66)
    done.append(k)
import json
for n in sorted(i["id"] for i in json.load(open(os.path.join(HERE, "..", "..", "assets", "humans", "humans.json")))["items"]):
    kind, _, aid = n.partition("_")
    if kind == "hair" and not os.path.isdir(os.path.join(DATA, "hair", aid)):
        continue
    if kind == "hair":
        grey_webp(mhmat_tex(os.path.join(DATA, "hair", aid)), os.path.join(OUT, n + ".webp"), 512 if aid == "afro01" else 1024, q=60)
    elif kind in ("under", "gown", "outer", "neck", "face") or (kind == "head" and not os.path.isdir(os.path.join(DATA, "clothes", aid))):
        continue
    elif kind in ("outfit", "shoes", "head"):
        jpg(mhmat_tex(os.path.join(DATA, "clothes", aid)), os.path.join(OUT, n + ".jpg"), 512 if kind in ("shoes", "head") else 1024, 66)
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
