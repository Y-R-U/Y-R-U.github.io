// Spell light without three.js lights: up to four soft pools of colour added inside the room's own materials.
// White walls cannot get brighter, so the light mostly tints them; dark rooms get real added light.
import * as THREE from 'three';
import { paletteColor } from './palette.js';
import { isPlain } from '../twin/look.js';
const N = 4;
const pos = Array.from({ length: N }, () => new THREE.Vector4(0, -99, 0, 1)), col = Array.from({ length: N }, () => new THREE.Vector4(0, 0, 0, 0));
const U = { fxLP: { value: pos }, fxLC: { value: col }, fxLN: { value: 0 } };
const PARS = `uniform vec4 fxLP[${N}]; uniform vec4 fxLC[${N}]; uniform int fxLN;\n`;
const BODY = /* glsl */`
#ifdef STANDARD
if (fxLN > 0) {
  vec3 fxP = cameraPosition - vViewPosition * mat3(viewMatrix), fxNr = normalize(nonPerturbedNormal * mat3(viewMatrix)), fxA = vec3(0.0); float fxK = 0.0;
  for (int i = 0; i < ${N}; i++) { if (i >= fxLN) break; vec3 d = fxLP[i].xyz - fxP; float r = length(d) / fxLP[i].w, k = max(1.0 - r, 0.0); k *= k * (0.35 + 0.65 * clamp(dot(fxNr, d / max(length(d), 1e-3)) * 1.3, 0.0, 1.0)) * fxLC[i].w; fxA += fxLC[i].rgb * k; fxK += k; }
  vec3 fxT = fxA / max(fxK, 1e-4); outgoingLight = outgoingLight * mix(vec3(1.0), fxT, min(fxK * 0.55, 0.5)) + diffuseColor.rgb * fxA * 0.55;
}
#endif
`;
const done = new WeakSet(), known = new Set(); let more = null;
// the realistic set adds its own light and surface marks to every room material, but only once it is really used
export function extendMaterials(f) { if (more) return; more = f; for (const r of known) { const m = r.deref(); m ? m.needsUpdate = true : known.delete(r); } }
export function patchMaterial(m) {
  if (!m || done.has(m) || !m.isMeshStandardMaterial) return; done.add(m); known.add(new WeakRef(m));
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => { prev.call(m, s, r); if (isPlain(m)) return; Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <opaque_fragment>', BODY + '#include <opaque_fragment>'); more?.(s); };
  m.customProgramCacheKey = () => key() + (isPlain(m) ? '' : '|fxlight' + (more ? '|real' : '')); if (!isPlain(m)) m.needsUpdate = true;
}
export function createLights() {
  const all = Array.from({ length: N }, () => ({ on: false, x: 0, y: 0, z: 0, r: 1, k: 0, c: new THREE.Vector3(), age: 0, life: 0, held: false, flick: 0, free(s = 0.25) { this.held = false; this.age = 0; this.life = s; this.peak = 0; } }));
  return {
    all,
    // peak: share of the life spent brightening. Held lights stay until free().
    get(pal, x, y, z, radius, k, life = 0.4, peak = 0.12, held = false) {
      let b = all[0], bs = Infinity; for (const l of all) { const s = l.on ? (l.held ? 50 : 1) + l.k * (1 - l.age / l.life) : -1; if (s < bs) { bs = s; b = l; } }
      b.on = true; b.x = x; b.y = y; b.z = z; b.r = radius; b.k = k; b.life = life; b.peak = peak; b.age = 0; b.held = held; b.flick = 0; b.c.copy(paletteColor(pal, 2)).lerp(paletteColor(pal, 1), 0.35); return b;
    },
    update(dt, t, scale) {
      let n = 0; for (const l of all) {
        if (!l.on) continue; l.age += dt; if (!l.held && l.age >= l.life) { l.on = false; continue; }
        const a = l.age / l.life, e = l.held ? Math.min(1, l.age * 4) : a < l.peak ? a / l.peak : ((1 - a) / (1 - l.peak)) ** 1.6;
        pos[n].set(l.x, l.y, l.z, l.r); col[n].set(l.c.x, l.c.y, l.c.z, l.k * e * scale * (1 + l.flick * Math.sin(t * 23 + l.x) * Math.sin(t * 13.7))); n++;
      }
      U.fxLN.value = n;
    },
    patch(root) { root.traverse(o => { if (o.isMesh && !o.name.startsWith('fx:')) for (const m of [].concat(o.material)) patchMaterial(m); }); },
    clear() { for (const l of all) l.on = false; },
  };
}
