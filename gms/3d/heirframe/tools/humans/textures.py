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


done = []
for k, rel in SKINS.items():
    jpg(os.path.join(DATA, rel), os.path.join(OUT, k + ".jpg"), 1536, 66)
    done.append(k)
for g in sorted(glob.glob(os.path.join(HERE, "..", "..", "assets", "humans", "*.glb"))):
    n = os.path.basename(g)[:-4]
    kind, _, aid = n.partition("_")
    if kind == "hair":
        grey_webp(mhmat_tex(os.path.join(DATA, "hair", aid)), os.path.join(OUT, n + ".webp"), 512 if aid == "afro01" else 1024, q=60)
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
