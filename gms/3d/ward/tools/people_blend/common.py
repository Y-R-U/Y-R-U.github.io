import bpy, os, sys, math, tempfile, subprocess
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(os.path.join(HERE, "..", "..", "assets", "people"))
WORK = os.environ.get("PEOPLE_WORK") or os.path.join(tempfile.gettempdir(), "ward_people")
EXT = os.path.expanduser("~/Library/Application Support/Blender/5.3/extensions")
DATA = EXT + "/.user/blender_org/mpfb/data"
SYS = EXT + "/blender_org/mpfb/data"
os.makedirs(WORK, exist_ok=True); os.makedirs(OUT, exist_ok=True)
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []

def sst(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def load_img(path):
    im = bpy.data.images.load(path); w, h = im.size
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    return a.reshape(h, w, 4)              # row 0 = bottom, sRGB values

def save_img(a, path, q=80, aq=90):
    """a: h,w,3|4 with row 0 = bottom (v up); written as webp or png."""
    h, w = a.shape[:2]; f = np.ones((h, w, 4), np.float32); f[..., :a.shape[2]] = np.clip(a, 0, 1)
    im = bpy.data.images.new("t", w, h, alpha=a.shape[2] == 4); im.alpha_mode = 'STRAIGHT'; im.pixels.foreach_set(f.ravel())
    p = path if path.endswith(".png") else os.path.join(WORK, os.path.basename(path) + ".png")
    im.filepath_raw = p; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)
    if p != path: subprocess.run(["cwebp", "-quiet", "-m", "6", "-exact", "-q", str(q), "-alpha_q", str(aq), p, "-o", path], check=True)

def sample(img, uv):
    h, w = img.shape[:2]; x = np.clip(uv[:, 0] * w - .5, 0, w - 1.001); y = np.clip(uv[:, 1] * h - .5, 0, h - 1.001)
    i, j = x.astype(int), y.astype(int); fx, fy = (x - i)[:, None], (y - j)[:, None]
    return (img[j, i] * (1 - fx) + img[j, i + 1] * fx) * (1 - fy) + (img[j + 1, i] * (1 - fx) + img[j + 1, i + 1] * fx) * fy

def blur(a, s):
    if s <= 0: return a
    r = int(s * 3) + 1; k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum()
    for ax in (0, 1):
        p = np.pad(a, [(r, r) if i == ax else (0, 0) for i in range(a.ndim)], mode='edge'); o = np.zeros_like(a)
        for i, w in enumerate(k): o += w * np.take(p, np.arange(i, i + a.shape[ax]), axis=ax)
        a = o
    return a

def mesh_normals(V, T):
    fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); N = np.zeros_like(V)
    for k in range(3): np.add.at(N, T[:, k], fn)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)

def tri(faces):
    o = []
    for f in faces:
        for k in range(1, len(f) - 1): o.append((f[0], f[k], f[k + 1]))
    return np.array(o, int)
