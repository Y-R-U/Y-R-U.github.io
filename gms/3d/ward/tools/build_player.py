#!/usr/bin/env python3
"""Pack one rigged PolyPerfect character into assets/player.dat (gzip + XOR, never the raw GLB).
Source GLB is commercial and stays outside the repo.  python3 tools/build_player.py [name.glb]"""
import gzip, json, os, struct, sys
SRC = os.environ.get("PP_CHARS", "/Users/aaronair/cc/assets/3d/public/assets/chars_rigged")
NAME = sys.argv[1] if len(sys.argv) > 1 else "man_casual.glb"
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "player.dat")
SEED = "lpup-chars-3Dz!aron-2026:player"   # must match js/engine/character.js

def slim(raw):
    """Drop tangents (no normal maps) and rebuild a compact GLB."""
    n = struct.unpack("<I", raw[12:16])[0]
    j = json.loads(raw[20:20 + n]); blob = raw[28 + n:]
    for m in j["meshes"]:
        for p in m["primitives"]: p["attributes"].pop("TANGENT", None)
    size = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}
    comps = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
    used = [i for m in j["meshes"] for p in m["primitives"] for i in list(p["attributes"].values()) + [p["indices"]]]
    used += [s["inverseBindMatrices"] for s in j["skins"]]
    order = sorted(set(used)); remap = {o: i for i, o in enumerate(order)}
    out, views, accs = bytearray(), [], []
    def add(data):
        while len(out) % 4: out.append(0)
        views.append({"buffer": 0, "byteOffset": len(out), "byteLength": len(data)}); out.extend(data)
        return len(views) - 1
    for o in order:
        a = dict(j["accessors"][o]); v = j["bufferViews"][a["bufferView"]]
        el = size[a["componentType"]] * comps[a["type"]]; st = v.get("byteStride", el)
        base = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        a["bufferView"] = add(b"".join(blob[base + i * st: base + i * st + el] for i in range(a["count"])))
        a.pop("byteOffset", None); accs.append(a)
    for im in j["images"]:
        v = j["bufferViews"][im["bufferView"]]; b = v.get("byteOffset", 0)
        im["bufferView"] = add(blob[b:b + v["byteLength"]])
    for m in j["meshes"]:
        for p in m["primitives"]:
            p["attributes"] = {k: remap[i] for k, i in p["attributes"].items()}; p["indices"] = remap[p["indices"]]
    for s in j["skins"]: s["inverseBindMatrices"] = remap[s["inverseBindMatrices"]]
    while len(out) % 4: out.append(0)
    j["accessors"], j["bufferViews"], j["buffers"] = accs, views, [{"byteLength": len(out)}]
    js = json.dumps(j, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4)
    return struct.pack("<4sII", b"glTF", 2, 28 + len(js) + len(out)) + struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(out), b"BIN\0") + bytes(out)

def crypt(data):
    x = 2166136261
    for b in SEED.encode(): x = ((x ^ b) * 16777619) & 0xFFFFFFFF
    out = bytearray(len(data))
    for i, b in enumerate(data):
        x ^= (x << 13) & 0xFFFFFFFF; x ^= x >> 17; x ^= (x << 5) & 0xFFFFFFFF
        out[i] = b ^ (x & 0xFF)
    return bytes(out)

raw = open(os.path.join(SRC, NAME), "rb").read()
glb = slim(raw); enc = crypt(gzip.compress(glb, 9, mtime=0))
assert gzip.decompress(crypt(enc)) == glb
open(OUT, "wb").write(enc)
print(f"{NAME}: raw {len(raw)} -> slim {len(glb)} -> packed {len(enc)}")
