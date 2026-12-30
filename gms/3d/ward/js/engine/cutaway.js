// Third-person dollhouse view: walls fade and the ceiling dissolves when the camera is behind them,
// and tall objects between the camera and the player get a soft see-through cone.
import * as THREE from 'three';

const BAND = 0.55, TIME = 0.3;
const NOISE = 'fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))';
const VERT = `
  vec4 cutP = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    cutP = instanceMatrix * cutP;
  #endif
  vCutW = (modelMatrix * cutP).xyz;`;
const SYNC = ['opacity', 'emissiveIntensity', 'envMapIntensity', 'lightMapIntensity', 'aoMapIntensity', 'roughness', 'metalness', 'map', 'lightMap', 'aoMap', 'emissiveMap', 'envMap', 'visible'];

function variant(src, uniforms, body, decl, key) {
  const m = src.clone(), prevCompile = src.onBeforeCompile, prevKey = src.customProgramCacheKey;
  if (src.isShaderMaterial) m.uniforms = src.uniforms;     // keep live uniforms shared
  m.defines = { ...src.defines };
  m.onBeforeCompile = (sh, r) => {
    prevCompile.call(m, sh, r);
    if (!sh.vertexShader.includes('#include <project_vertex>')) return;
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = 'varying vec3 vCutW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>' + VERT);
    sh.fragmentShader = `varying vec3 vCutW;\n${decl}\n` + sh.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/, s => s + body);
  };
  m.customProgramCacheKey = () => prevKey.call(src) + key;
  return m;
}
// Keep a separate transparent material so shared surfaces outside the cut stay solid.
function wallVariant(src) {
  const m = src.clone(); m.defines = { ...src.defines };
  m.onBeforeCompile = src.onBeforeCompile;
  m.customProgramCacheKey = () => src.customProgramCacheKey();
  m.transparent = true; m.depthWrite = false; m.forceSinglePass = true;
  m.alphaTest = 0;
  return m;
}
function sync(from, to) {
  for (const k of SYNC) if (k in from && to[k] !== from[k]) { const flip = !!to[k] !== !!from[k] && typeof from[k] !== 'number'; to[k] = from[k]; if (flip) to.needsUpdate = true; }
  if (from.color) to.color.copy(from.color);
  if (from.emissive) to.emissive.copy(from.emissive);
}

export function createCutaway({ room, dims }) {
  const W = dims.w / 2, D = dims.d / 2, H = dims.h, TOP = H + 0.7;
  const parts = [], hole = { uHoleA: { value: new THREE.Vector3() }, uHoleB: { value: new THREE.Vector3() }, uHole: { value: 0 } };

  function part(group, floor, test, band = BAND) {
    const uCutY = { value: TOP };
    const p = { group, floor, test, f: 1, hidden: false, mode: '', uCutY, meshes: [], cache: new Map(),
      make: m => p.floor < 0 ? wallVariant(m) : variant(m, { uCutY }, `if (clamp((uCutY - vCutW.y) / ${band.toFixed(2)}, 0.0, 1.0) <= ${NOISE}) discard;`, 'uniform float uCutY;', '|cut' + band) };
    parts.push(p); return p;
  }
  const beyond = { n: c => -D - c.z, s: c => c.z - D, w: c => -W - c.x, e: c => c.x - W };
  for (const k of 'nsew') part(room.walls[k], -0.02, (c, m) => beyond[k](c) + m);
  part(room.ceiling, H - 0.35, (c, m) => c.y - H + m * 1.5);

  // The cone narrows toward the camera, so on screen it is a fixed window around the player.
  const HOLE = `
    { vec3 d = uHoleB - uHoleA; float L = length(d), t = dot(vCutW - uHoleA, d) / (L * L);
      float r = length(vCutW - uHoleA - d * t) / max(0.12 + 0.95 * t, 0.12);
      float k = (1.0 - smoothstep(0.62, 1.0, r)) * smoothstep(0.25, 0.6, (1.0 - t) * L) * smoothstep(0.95, 1.2, vCutW.y) * uHole;
      // whatever hangs right before the camera, wherever in the picture it is: washing, a branch
      k = max(k, (1.0 - smoothstep(0.42, 0.62, length(vCutW - uHoleA) / L)) * smoothstep(0.45, 0.65, vCutW.y - uHoleB.y + 1.0) * uHole);
      if (k > ${NOISE}) discard; }`;
  const see = { meshes: [], cache: new Map(), mode: '', group: null, make: m => variant(m, hole, HOLE, 'uniform vec3 uHoleA, uHoleB; uniform float uHole;', '|hole') };

  function setMode(p, mode) {
    if (p.mode === mode) return;
    p.mode = mode;
    for (const x of p.meshes) x.mesh.material = mode === 'cut' ? x.cut : x.plain;
  }
  function collect(p) {
    setMode(p, 'plain');
    p.meshes = [];
    p.group.traverse(mesh => {
      if (!mesh.material || !mesh.isMesh) return;
      const get = m => { if (!p.cache.has(m)) p.cache.set(m, p.make(m)); return p.cache.get(m); };
      p.meshes.push({ mesh, plain: mesh.material, cut: Array.isArray(mesh.material) ? mesh.material.map(get) : get(mesh.material) });
    });
    p.mode = 'plain';
  }

  return {
    parts, see,
    addTrack(group) { return part(group, 2.2, (c, m) => c.y - H + m * 1.5, 0.1); },
    setFree(group) { see.group = group; },
    // call after meshes or materials change
    // everything a dissolving wall or a see-through cone is drawn with
    variants: () => [...parts, see].flatMap(p => p.meshes.flatMap(x => [].concat(x.cut).map(m => ({ o: x.mesh, m })))),
    // materials were wrapped again: copies of the old ones are of no use
    forget() { for (const p of [...parts, see]) { setMode(p, 'plain'); p.cache.forEach(c => c.dispose()); p.cache.clear(); } this.refresh(); },
    refresh() { for (const p of [...parts, see]) { collect(p); p.cache.forEach((c, m) => sync(m, c)); } },
    // run fn with the room whole (bakes, shadow map, shader warm-up)
    whole(fn) {
      const was = parts.map(p => p.group.visible); parts.forEach(p => { p.group.visible = true; });
      try { return fn(); } finally { parts.forEach((p, i) => { p.group.visible = was[i]; }); }
    },
    allVariants(on) { for (const p of [...parts, see]) setMode(p, on ? 'cut' : 'plain'); },
    update(cam, focus, blend, dist, dt, snap, wallOpacity = 0.1) {
      const margin = Math.min(0.45, dist * 0.3);
      for (const p of parts) {
        const s = blend > 0 ? p.test(cam, margin) : -1;
        p.hidden = s > (p.hidden ? -0.12 : 0) && blend > 0;
        const to = p.hidden ? 0 : 1;
        p.f = snap || to === p.f ? to : to > p.f ? Math.min(1, p.f + dt / TIME) : Math.max(0, p.f - dt / TIME);
        const e = p.f * p.f * (3 - 2 * p.f);
        p.uCutY.value = p.floor + (TOP - p.floor) * e;
        const wall = p.floor < 0, visible = p.f > 0 || wall && wallOpacity > 0;
        const mode = p.f === 1 || !visible ? 'plain' : 'cut';
        if (mode === 'cut' && p.mode !== 'cut') p.cache.forEach((c, m) => sync(m, c));
        if (wall && mode === 'cut') {
          const alpha = wallOpacity + (1 - wallOpacity) * e;
          p.cache.forEach((c, m) => {
            c.opacity = m.opacity * alpha;
            // Custom shaders can ignore material opacity entirely.
            c.visible = m.visible && !m.isShaderMaterial;
          });
        }
        setMode(p, mode);
        p.group.visible = visible;
      }
      if (blend > 0 && see.mode !== 'cut') see.cache.forEach((c, m) => sync(m, c));
      setMode(see, blend > 0 ? 'cut' : 'plain');
      hole.uHole.value = Math.min(1, blend * 1.5); hole.uHoleA.value.copy(cam); hole.uHoleB.value.copy(focus);
    },
    state: () => Object.fromEntries(parts.map((p, i) => [['n', 's', 'e', 'w', 'ceiling', 'track'][i], +p.f.toFixed(2)])),
  };
}
