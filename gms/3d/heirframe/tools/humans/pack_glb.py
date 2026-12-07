"""Shrink Blender GLBs: morph deltas -> int16/int8 normalized (KHR_mesh_quantization), base normals -> int8,
near-zero morph deltas dropped (sparse). Usage: python3 pack_glb.py in.glb [out.glb]"""
import json, struct, sys, array, math

TYPES = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
CT = {5120: ("b", 1), 5121: ("B", 1), 5122: ("h", 2), 5123: ("H", 2), 5125: ("I", 4), 5126: ("f", 4)}
DROP = 0.0003


def load(path):
    d = open(path, "rb").read()
    jl = struct.unpack("<I", d[12:16])[0]
    j = json.loads(d[20:20 + jl])
    off = 20 + jl
    bl = struct.unpack("<I", d[off:off + 4])[0]
    return j, d[off + 8:off + 8 + bl]


def read_view(j, bin_, bv_i, off, ctype, n, ncomp):
    bv = j["bufferViews"][bv_i]
    fmt, size = CT[ctype]
    stride = bv.get("byteStride", size * ncomp)
    base = bv.get("byteOffset", 0) + off
    out = array.array(fmt)
    if stride == size * ncomp:
        out.frombytes(bin_[base:base + n * ncomp * size])
    else:
        for i in range(n):
            s = base + i * stride
            out.frombytes(bin_[s:s + ncomp * size])
    return out


def read_acc(j, bin_, ai):
    a = j["accessors"][ai]
    nc = TYPES[a["type"]]
    n = a["count"]
    if "bufferView" in a:
        vals = read_view(j, bin_, a["bufferView"], a.get("byteOffset", 0), a["componentType"], n, nc)
        vals = array.array(vals.typecode if a["componentType"] != 5126 else "f", vals)
    else:
        vals = array.array("f", [0.0]) * (n * nc)
    if "sparse" in a:
        sp = a["sparse"]
        idx = read_view(j, bin_, sp["indices"]["bufferView"], sp["indices"].get("byteOffset", 0), sp["indices"]["componentType"], sp["count"], 1)
        sv = read_view(j, bin_, sp["values"]["bufferView"], sp["values"].get("byteOffset", 0), a["componentType"], sp["count"], nc)
        for k, i in enumerate(idx):
            for c in range(nc):
                vals[i * nc + c] = sv[k * nc + c]
    return vals


class Out:
    def __init__(self):
        self.buf = bytearray()
        self.views = []

    def view(self, data, target=None, stride=None):
        while len(self.buf) % 4:
            self.buf.append(0)
        v = {"buffer": 0, "byteOffset": len(self.buf), "byteLength": len(data)}
        if target:
            v["target"] = target
        if stride:
            v["byteStride"] = stride
        self.buf += data
        self.views.append(v)
        return len(self.views) - 1


def quant(vals, nc, ctype):
    fmt, size = CT[ctype]
    m = 127 if size == 1 else 32767
    padded = nc
    if (nc * size) % 4:
        padded = nc + (4 - (nc * size) % 4) // size
    out = array.array(fmt, [0]) * (len(vals) // nc * padded)
    for i in range(len(vals) // nc):
        for c in range(nc):
            out[i * padded + c] = max(-m, min(m, int(round(vals[i * nc + c] * m))))
    return out, padded * size


def pack(src, dst, drop=DROP):
    j, bin_ = load(src)
    morph_acc, normal_acc = set(), set()
    for mesh in j["meshes"]:
        for p in mesh["primitives"]:
            normal_acc.add(p["attributes"].get("NORMAL"))
            for t in p.get("targets", []):
                for k, ai in t.items():
                    morph_acc.add((ai, k))
    morph_kind = dict(morph_acc)
    o = Out()
    new_acc = []
    for ai, a in enumerate(j["accessors"]):
        nc = TYPES[a["type"]]
        vals = read_acc(j, bin_, ai)
        na = {k: v for k, v in a.items() if k not in ("bufferView", "byteOffset", "sparse", "min", "max")}
        kind = morph_kind.get(ai)
        if kind in ("POSITION", "NORMAL"):
            ct = 5122 if kind == "POSITION" else 5120
            n = a["count"]
            idx = [i for i in range(n) if max(abs(vals[i * nc + c]) for c in range(nc)) >= (drop if kind == "POSITION" else 0.004)]
            na.update(componentType=ct, normalized=True)
            if len(idx) * 3 < n:
                fmt, size = CT[ct]
                mm = 127 if size == 1 else 32767
                q = array.array(fmt, [max(-mm, min(mm, int(round(vals[i * nc + c] * mm)))) for i in idx for c in range(nc)])
                ib = array.array("H" if n < 65536 else "I", idx)
                if idx:
                    na["sparse"] = {"count": len(idx),
                                    "indices": {"bufferView": o.view(ib.tobytes()), "componentType": 5123 if n < 65536 else 5125},
                                    "values": {"bufferView": o.view(q.tobytes())}}
            else:
                q, stride = quant(vals, nc, ct)
                na["bufferView"] = o.view(q.tobytes(), 34962, stride)
            if kind == "POSITION":
                full = [int(round(max(-1, min(1, vals[i * nc + c])) * 32767)) for i in (idx or [0]) for c in range(nc)]
                na["min"] = [min(full[c::nc]) for c in range(nc)]
                na["max"] = [max(full[c::nc]) for c in range(nc)]
                if not idx:
                    na["min"] = na["max"] = [0, 0, 0]
        elif ai in normal_acc:
            q, stride = quant(vals, nc, 5120)
            na.update(componentType=5120, normalized=True, bufferView=o.view(q.tobytes(), 34962, stride))
        else:
            fmt, size = CT[a["componentType"]]
            raw = array.array(fmt, vals).tobytes()
            is_index = any(p.get("indices") == ai for m in j["meshes"] for p in m["primitives"])
            stride = None
            if not is_index and (nc * size) % 4:
                padded = nc + (4 - (nc * size) % 4) // size
                arr = array.array(fmt, [0]) * (a["count"] * padded)
                for i in range(a["count"]):
                    for c in range(nc):
                        arr[i * padded + c] = vals[i * nc + c]
                raw, stride = arr.tobytes(), padded * size
            na["bufferView"] = o.view(raw, 34963 if is_index else 34962, stride)
            for k in ("min", "max"):
                if k in a:
                    na[k] = a[k]
        new_acc.append(na)
    j["accessors"] = new_acc
    j["bufferViews"] = o.views
    while len(o.buf) % 4:
        o.buf.append(0)
    j["buffers"] = [{"byteLength": len(o.buf)}]
    for k in ("extensionsUsed", "extensionsRequired"):
        j[k] = sorted(set(j.get(k, [])) | {"KHR_mesh_quantization"})
    js = json.dumps(j, separators=(",", ":")).encode()
    js += b" " * ((4 - len(js) % 4) % 4)
    out = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(o.buf))
    out += struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(o.buf), 0x004E4942) + bytes(o.buf)
    open(dst, "wb").write(out)
    return len(out)


if __name__ == "__main__":
    for src in sys.argv[1:]:
        import os
        before = os.path.getsize(src)
        after = pack(src, src)
        print(f"{os.path.basename(src)}: {before} -> {after}")
