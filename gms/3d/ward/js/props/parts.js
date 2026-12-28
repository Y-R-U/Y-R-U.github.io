import { compact, shade, rbox, box, lathe, cyl, tube, plate, roundPoly, rect, bends, xf } from './geo.js';
export const C = { frame: '#E9ECEC', dark: '#3A4247', steel: '#C4CACC', linen: '#F6F7F5', blanket: '#8FB6C9', teal: '#2F8F8B', wood: '#C8A47A', blue: '#2D6FA8', yellow: '#E8B93B', orange: '#E07A2F', grey: '#B7C0C3', black: '#1d2225', red: '#c8402f', green: '#4aa866' };

// Twin-wheel castor; top of the stem is at y = r*2 + 0.03.
export function castor(k, x, z, { r = 0.05, w = 0.02, yaw = 0, seg = 14, hood = C.grey, brake = null } = {}) {
  k.at([x, 0, z], [0, yaw, 0], () => {
    if (compact()) {
      const width = w * 2.4;
      // Light hub painted into the same end caps. No hub meshes.
      const wheel=lathe([[0,0],[r,0],[r,width],[0,width]], r<.04 ? 6 : 8, {fixed:true});
      shade(wheel,(x,y,z)=>Math.hypot(x,z)<r*.5 ? 1 : .065);
      k.add('matte', wheel, '#d3dadb', [width/2,r,r*.35], [0,0,Math.PI/2]);
      // Both stem ends are hidden inside the wheel and the mount.
      const stem = box(w,r+.03,r*.72);
      stem.setIndex([...stem.index.array.slice(0,12),...stem.index.array.slice(24)]);
      k.add('plastic',stem,hood,[0,1.5*r+.015,0]);
      if (brake) k.add('plastic', box(w*2,.01,r*.8),brake,[0,r*1.25,r*1.5]);
      return;
    }
    const o = r * 0.35, wheel = lathe(seg > 12 ? [[r * 0.6, 0], [r * 0.68, w * 0.12], [r * 0.92, w * 0.08], [r, w * 0.5], [r * 0.92, w * 0.92], [r * 0.5, w]] : [[r * 0.6, w * 0.06], [r * 0.9, w * 0.04], [r, w * 0.5], [r * 0.9, w * 0.96], [r * 0.4, w]], seg);
    const hub = lathe([[r * 0.68, 0], [0, w * 0.18]], seg, { crease: 20 });
    for (const s of r < 0.04 ? [0] : [-1, 1]) {
      if (!s) { k.add('matte', wheel, '#33383b', [w * 1.2, r, o], [0, 0, Math.PI / 2], [1, 2.4, 1]); for (const q of [-1, 1]) k.add('plastic', hub, '#d5dadb', [q * w * 1.05, r, o], [0, 0, -q * Math.PI / 2]); continue; }
      k.add('matte', wheel, '#33383b', [s * (w * 0.68), r, o], [0, 0, s < 0 ? Math.PI / 2 : -Math.PI / 2]);
      k.add('plastic', hub, '#d5dadb', [s * (w * 1.68), r, o], [0, 0, s < 0 ? Math.PI / 2 : -Math.PI / 2]);
    }
    const cover = [[-r * 1.02, r * 0.9]]; const cs = seg > 12 ? 5 : 4; for (let i = 0; i <= cs; i++) { const a = Math.PI * (1 - i / cs) * 0.92 + 0.12; cover.push([Math.cos(a) * r * 1.1, r + Math.sin(a) * r * 1.1]); }
    cover.push([r * 0.7, r * 1.02], [-r * 0.6, r * 0.75]);
    k.add('plastic', plate(cover, r < 0.04 ? w * 2.9 : w * 0.62, 0.002, { s: 1 }), hood, [0, 0, o], [0, -Math.PI / 2, 0]);
    k.add('steel', lathe([[r * 0.22, 0], [r * 0.22, r * 0.9 + 0.03]], 8), C.steel, [0, r * 1.1, 0]);
    if (brake) k.add('plastic', rbox(w * 2.2, 0.01, r * 0.8, 0.004), brake, [0, r * 1.25, o + r * 1.25], [0.35, 0, 0]);
  });
}
export const handleBar = (len, out = 0.03, r = 0.005) => tube(bends([[-len / 2, 0, 0], [-len / 2, 0, out], [len / 2, 0, out], [len / 2, 0, 0]], out * 0.6, 3), r, { radial: 6, cap: false });
export const panel = (w, h, d, r = 0.02, e = 0.004) => compact() && r < .025 ? box(w,h,d) : plate(rect(w, h, r, 3), d, e);
export { rbox, xf, roundPoly };
