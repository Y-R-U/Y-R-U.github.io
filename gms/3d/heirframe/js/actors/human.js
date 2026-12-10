// Human bodies (H1 pipeline → assets/humans): one shared runtime for tools/character_creator.html and the game.
// createHuman() loads body + items lazily (fetched bytes are cached per URL), applies a character JSON (morphs, skin,
// eyes, hair, clothes, tints), re-seats the joints for the morphs, hides covered body triangles, and plays clips.json.
import * as THREE from 'three';
import { GLTFLoader } from '../lib/GLTFLoader.js';

export const HUMAN_BASE = new URL('../../assets/humans/', import.meta.url).href;

export const SKIN_TONES = ['#ffffff', '#f3ddd0', '#e7c2a6', '#c99a78', '#9c6c4d', '#6e4a35'];
export const EYES = ['#6b4a2b', '#3d2a1a', '#4f7a3a', '#3f6f9c', '#7aa6c8', '#7c7f86', '#8a6a2a'];
export const HAIR = ['#141110', '#2e2119', '#5a3b24', '#8a5a33', '#b98a56', '#d9bd86', '#a3401f', '#8d8d8d', '#e9e4dc'];
export const NEON = ['#39ff14', '#ff2bd6', '#00e5ff', '#ff7a00', '#b388ff', '#ffe600', '#ff3355', '#2b6bff', '#00ffa8', '#ff9ad5'];
export const TINTS = ['#ffffff', '#30343c', '#8c2f2f', '#2f5e8c', '#3f7a4a', '#c9a26b', '#e7e2d8', '#d8452b', '#6a3fa0', '#e8b400', '#1b8f8a', '#ff5fa2'];
export const UNDER_TINTS = ['#f4f1ea', '#e9e4dc', '#bdbdbd', '#8a8c90', '#e3c7b0', '#c9a084', '#8f6a52', '#5a4236'];
export const VIVID = ['#ff2d55', '#ff8a00', '#ffd400', '#28e07a', '#00c2ff', '#3d5afe', '#b000ff', '#ff4fd8', '#00e5c0', '#e8ff3a', '#ff5a36', '#7c4dff'];
export const SOCKS = ['#e9e4dc', '#f6f6f2', '#9a9ca2', '#2a2b30', '#c9c2b4', '#ff2d55', '#ffd400', '#00c2ff'];
export const GOWN_TINTS = ['#cfe3f2', '#e9eef2', '#d5e8dd', '#d9d6ea', '#f1f0ea', '#bfc6cc'];

// item kind -> state key ('face' kind is glasses; state.face holds the face sliders)
export const SK = (k) => k === 'face' ? 'glasses' : k;
export const SLOTS = ['hair', 'under', 'outfit', 'shoes', 'top', 'lower', 'outer', 'neck', 'head', 'face'];
export const SEPARATES = ['top', 'lower'];
export const LAYERS = [['top', 'Top'], ['lower', 'Skirt / shorts'], ['outer', 'Jacket / coat'], ['neck', 'Scarf'], ['head', 'Hat'], ['face', 'Glasses']];
export const HAIR_MODES = ['solid', 'tips', 'roots', 'split'];
const BIG_HAIR = /afro|mohawk|curly|messy|dreads|wavy|bun|long|ponytail|braid|bob01/;
// sock tile per shoe GLB (UV rect u0,v0,u1,v1): kept out of the shoe tint, coloured by shoes.sock
const SOCK_UV = { 'shoes_shoes01.glb': [0.86, 0, 1, 0.26], 'shoes_shoes06.glb': [0.8, 0.86, 1, 1], 'shoes_shoes03.glb': [0.1, 0, 0.45, 0.22] };
export const STYLE = { lockin: { speed: 0.72, energy: 0.65 }, liver: { speed: 1.12, energy: 1.25 } };
const MAT_H = 0.05;
const RANK = { under: 1, lower: 2, top: 3, outer: 4 };

// ---------- caches (bytes per URL, manifest, decoded clips, textures) ----------
const bytes = new Map(), json = new Map(), texCache = new Map();
const fetchBytes = (url) => {
  if (!bytes.has(url)) bytes.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.arrayBuffer(); }).catch((e) => { bytes.delete(url); throw e; }));
  return bytes.get(url);
};
const fetchJSON = (url, decode = (j) => j) => {
  if (!json.has(url)) json.set(url, fetch(url).then((r) => r.json()).then(decode).catch((e) => { json.delete(url); throw e; }));
  return json.get(url);
};
export const loadManifest = (base = HUMAN_BASE) => fetchJSON(base + 'humans.json');
export const loadClips = (base = HUMAN_BASE) => fetchJSON(base + 'clips.json', decodeClips);
const loader = new GLTFLoader();
async function loadGLB(base, name) {
  const buf = await fetchBytes(base + name);
  return new Promise((res, rej) => loader.parse(buf.slice(0), base, res, rej));
}
const texLoader = new THREE.TextureLoader();
function tex(base, path, srgb = true) {
  const key = base + path + (srgb ? '' : '#lin');
  let t = texCache.get(key);
  if (!t) {
    t = texLoader.load(base + path);
    t.flipY = false;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 4;
    if (/fabric_|gown_/.test(path)) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    texCache.set(key, t);
  }
  return t;
}
// drop GPU textures (and optionally the fetched bytes) once nothing shows a human any more
export function releaseHumanCache({ bytes: alsoBytes = false } = {}) {
  for (const t of texCache.values()) t.dispose();
  texCache.clear();
  if (alsoBytes) bytes.clear();
}

function decodeClips(j) {
  for (const c of Object.values(j.clips)) {
    c.tr = {};
    for (const [b, s64] of Object.entries(c.tracks)) {
      const bin = atob(s64), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const a = new Int16Array(u8.buffer), n = a[0];
      c.tr[b] = { f: a.subarray(1, 1 + n), q: Float32Array.from(a.subarray(1 + n), (v) => v / 32767) };
    }
  }
  return j;
}

// Rough download (bytes) for a look: body + the item GLBs + textures it needs. Excludes clips.json and humans.json.
export function lookBytes(manifest, state, texSizes = null) {
  const covers = manifest.items.find((i) => i.id === state.outfit?.id)?.covers;
  let n = manifest.bytes[manifest.body] || 0;
  for (const slot of SLOTS) {
    const st = state[SK(slot)];
    if (!st?.id || hiddenBy(slot, covers)) continue;
    const it = manifest.items.find((i) => i.id === st.id);
    if (it) n += (manifest.bytes[it.glb] || 0) + (texSizes?.[it.tex] || 0);
  }
  return n;
}

// ---------- materials ----------
function skinMaterial(base, fx) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.58, specularIntensity: 0.42, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xff9b85) });
  if (fx.pores) {
    const n = tex(base, 'tex/skin_pores.jpg', false);
    n.wrapS = n.wrapT = THREE.RepeatWrapping;
    n.repeat.set(70, 70);
    m.normalMap = n;
    m.normalScale.set(0.3, 0.3);
    m.roughness = 0.52;
  }
  m.userData.pallor = { value: 0 };
  m.userData.shadows = { value: 0 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPallor = m.userData.pallor;
    sh.uniforms.uShadows = m.userData.shadows;
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      #ifdef USE_MAP
        float lum = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( lum ) * vec3( 1.03, 0.97, 0.98 ) * 1.1, uPallor * 0.6 );
        vec2 e1 = ( vMapUv - vec2( 0.854, 0.476 ) ) / vec2( 0.015, 0.024 );
        vec2 e2 = ( vMapUv - vec2( 0.854, 0.558 ) ) / vec2( 0.015, 0.024 );
        float ring = clamp( exp( -dot( e1, e1 ) ) + exp( -dot( e2, e2 ) ), 0.0, 1.0 );
        diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.52, 0.4, 0.46 ), ring * uShadows );
      #endif`);
    sh.fragmentShader = 'uniform float uPallor, uShadows;\n#define SKIN_SSS\n' + sh.fragmentShader.replace('#include <lights_physical_pars_fragment>',
      THREE.ShaderChunk.lights_physical_pars_fragment.replace(
        'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n}',
        `#ifdef SKIN_SSS
          float nl = dot( geometryNormal, directLight.direction );
          vec3 w = clamp( ( vec3( nl ) + vec3( 0.5, 0.28, 0.18 ) ) / vec3( 1.5, 1.28, 1.18 ), 0.0, 1.0 );
          reflectedLight.directDiffuse += w * w * directLight.color * BRDF_Lambert( material.diffuseColor );
        #else
          reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
        #endif
        }`));
  };
  m.customProgramCacheKey = () => 'hskin';
  return m;
}
function eyeMaterial(base, fx) {
  const m = new THREE.MeshPhysicalMaterial({ map: tex(base, 'tex/eye.webp'), roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05 });
  m.userData.iris = { value: new THREE.Color(0x6b4a2b) };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uIris = m.userData.iris;
    sh.fragmentShader = 'uniform vec3 uIris;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float dI = min( distance( vMapUv, vec2( 0.703, 0.293 ) ), distance( vMapUv, vec2( 0.293, 0.703 ) ) );
      float iris = smoothstep( 0.125, 0.105, dI );
      float pupil = smoothstep( 0.038, 0.03, dI );
      diffuseColor.rgb = mix( diffuseColor.rgb * 1.22, diffuseColor.rgb * uIris * 1.6, iris * ( 1.0 - pupil ) );
      #ifdef EYE_FX
        float limbal = smoothstep( 0.085, 0.112, dI ) * smoothstep( 0.135, 0.112, dI );
        diffuseColor.rgb *= 1.0 - 0.55 * limbal;
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.93, 0.88, 0.86 ), ( 1.0 - iris ) * smoothstep( 0.16, 0.3, dI ) );
      #endif`);
    if (fx.eyes) sh.fragmentShader = '#define EYE_FX\n' + sh.fragmentShader;
  };
  m.customProgramCacheKey = () => 'heye' + (fx.eyes ? 1 : 0);
  if (fx.eyes) { m.envMapIntensity = 3.0; m.specularIntensity = 1; m.ior = 1.38; m.roughness = 0.12; }
  return m;
}
const hairMat = (map, a2c = true) => {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0, side: THREE.DoubleSide, alphaTest: a2c ? 0.0 : 0.4, alphaToCoverage: a2c, transparent: false });
  if (a2c) m.userData.cutout = 0.4;   // the game's governor drops MSAA → world.degrade switches these to a cut-out
  return m;
};
function toneHairMat(map, geo, fx, keyView, a2c) {
  const m = hairMat(map, a2c);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  m.userData.u = { c2: { value: new THREE.Color() }, mode: { value: 0 }, range: { value: new THREE.Vector2(bb.max.y - 0.03, Math.max(bb.min.y, bb.max.y - 0.45)) } };
  m.onBeforeCompile = (sh) => {
    const u = m.userData.u;
    Object.assign(sh.uniforms, { uC2: u.c2, uMode: u.mode, uRange: u.range, uKey: keyView });
    if (fx.sheen) sh.fragmentShader = '#define HAIR_SHEEN\nuniform vec3 uKey;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 Vd = normalize( vViewPosition );
      vec3 down = normalize( ( viewMatrix * vec4( 0.0, -1.0, 0.0, 0.0 ) ).xyz );
      vec3 T = normalize( down - normal * dot( down, normal ) );
      vec3 Hh = normalize( uKey + Vd );
      float th = dot( T, Hh );
      float s1 = pow( sqrt( max( 0.0, 1.0 - th * th ) ), 90.0 );
      float th2 = dot( T, normalize( Hh + T * 0.12 ) );
      float s2 = pow( sqrt( max( 0.0, 1.0 - th2 * th2 ) ), 24.0 );
      outgoingLight += ( vec3( 0.16 ) * s1 + diffuseColor.rgb * 0.35 * s2 ) * max( 0.0, dot( normal, uKey ) * 0.6 + 0.4 );
      #include <opaque_fragment>`);
    sh.vertexShader = 'varying vec3 vHairP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHairP = position;');
    sh.fragmentShader = 'uniform vec3 uC2; uniform float uMode; uniform vec2 uRange; varying vec3 vHairP;\nfloat ls( float a, float b, float x ) { float t = clamp( ( x - a ) / ( b - a ), 0.0, 1.0 ); return t * t * ( 3.0 - 2.0 * t ); }\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      if ( uMode > 0.5 ) {
        float t = ls( uRange.x, uRange.y, vHairP.y );
        if ( uMode > 1.5 && uMode < 2.5 ) t = 1.0 - ls( uRange.x + 0.01, uRange.x - 0.06, vHairP.y );
        if ( uMode > 2.5 ) t = ls( -0.004, 0.004, vHairP.x );
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb / max( diffuse, vec3( 0.02 ) ) * uC2, t );
      }`);
  };
  m.customProgramCacheKey = () => 'hhair' + (fx.sheen ? 1 : 0);
  return m;
}
function sheerMat(map) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.86, side: THREE.DoubleSide, transparent: true, depthWrite: false });
  m.userData.sheer = { value: 0.35 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSheer = m.userData.sheer;
    sh.fragmentShader = 'uniform float uSheer;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      float ndv = abs( dot( normalize( normal ), normalize( vViewPosition ) ) );
      diffuseColor.a = mix( 1.0 - uSheer, 1.0, pow( 1.0 - ndv, 2.5 ) );
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'hsheer';
  return m;
}
function sockPatch(m, r0) {
  const r = r0.map((v) => v.toFixed(3));
  m.userData.sock = { value: new THREE.Color(0xe9e4dc) };
  m.customProgramCacheKey = () => 'sock' + r.join();
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSock = m.userData.sock;
    sh.fragmentShader = 'uniform vec3 uSock;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      if ( vMapUv.x > ${r[0]} && vMapUv.y > ${r[1]} && vMapUv.x < ${r[2]} && vMapUv.y < ${r[3]} )
        diffuseColor.rgb = diffuseColor.rgb / max( diffuse, vec3( 0.02 ) ) * uSock;`);
  };
}

// ---------- character JSON ----------
const hiddenBy = (slot, covers) => (slot === 'under' || SEPARATES.includes(slot)) && covers;
export function blankState(manifest) {
  const s = {
    v: 2, type: 'any', body: {}, face: {}, posture: 0, skin: { tex: 'skin_medium', tone: '#ffffff', pallor: 0, shadows: 0 }, eyes: '#6b4a2b',
    hair: { id: 'hair_short02', color: '#3b2a1e', color2: '#3b2a1e', mode: 'solid' },
    under: { id: 'under_singlet_briefs', tint: '#e9e4dc' },
    outfit: { id: 'outfit_male_casualsuit02', tint: '#ffffff', sheer: 0.35 }, shoes: { id: 'shoes_shoes01', tint: '#ffffff' },
    top: { id: '', tint: '#ffffff' }, lower: { id: '', tint: '#30343c' },
    outer: { id: '', tint: '#ffffff' }, neck: { id: '', tint: '#ffffff' }, head: { id: '', tint: '#ffffff' }, glasses: { id: '', tint: '#30343c' },
  };
  for (const [n] of manifest.body_sliders) s.body[n] = 0;
  for (const [n] of manifest.face_sliders) s.face[n] = 0;
  return s;
}
// fill gaps in a saved look (older saves, hand-edited JSON) and never allow less than underwear
export function normaliseState(manifest, st) {
  const s = blankState(manifest);
  if (!st || typeof st !== 'object') return s;
  for (const k of Object.keys(s)) {
    if (st[k] == null) continue;
    if (typeof s[k] === 'object') Object.assign(s[k], st[k]); else s[k] = st[k];
  }
  if (st.kind) s.kind = st.kind;
  const has = (id, kind) => manifest.items.some((i) => i.id === id && i.kind === kind);
  for (const slot of SLOTS) { const o = s[SK(slot)]; if (o.id && !has(o.id, slot)) o.id = ''; }
  if (!s.under.id) s.under.id = manifest.items.find((i) => i.kind === 'under')?.id || '';
  if (!manifest.skins.some((k) => k.id === s.skin.tex)) s.skin.tex = 'skin_medium';
  return s;
}

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => ((s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0, ((s ^ (s >>> 13)) >>> 0) / 4294967296));
}
const clamp = (v, a = -1, b = 1) => Math.round(Math.max(a, Math.min(b, v)) * 100) / 100;

// The creator's archetype randomiser (Any / Lock-in / Liver). Mutates and returns `state`.
export function randomState(manifest, state, seed, type = state.type) {
  const r = seed != null ? rng(seed * 7919 + 13 + (type === 'liver' ? 101 : type === 'lockin' ? 211 : 0)) : Math.random;
  const pick = (a) => a[Math.floor(r() * a.length)];
  const g = (s = 1) => (r() + r() + r() - 1.5) / 1.5 * s;
  const kind = type === 'any' ? (r() < 0.65 ? 'lockin' : 'liver') : type;
  state.type = type; state.kind = kind;
  const B = state.body, F = state.face;
  for (const k in B) B[k] = 0;
  const female = r() < 0.5;
  B.gender = (female ? -1 : 1) * (0.65 + r() * 0.35);
  B.height = g(0.8);
  B.proportions = r() * 0.8;
  for (const [n] of manifest.face_sliders) F[n] = clamp(g(0.6));
  const hairs = manifest.items.filter((i) => i.kind === 'hair').map((i) => i.id);
  const femHair = hairs.filter((h) => /bob|ponytail|long|afro|braid|wavy|curly|bun|pixie|messy|dread/.test(h));
  const maleHair = hairs.filter((h) => /short|afro|buzz|mohawk|messy|dread|curly|undercut/.test(h));
  const unders = manifest.items.filter((i) => i.kind === 'under').map((i) => i.id);
  const skinTex = () => { const t = r(); return t < 0.38 ? 'skin_light' : t < 0.7 ? 'skin_medium' : 'skin_dark'; };
  if (kind === 'lockin') {
    B.age = clamp(Math.abs(g(0.6)), 0, 1);
    B.weight = clamp(-(0.7 + r() * 0.3)); B.muscle = clamp(-(0.65 + r() * 0.35));
    B.firmness = clamp(-(0.3 + r() * 0.7)); B.bust = female ? clamp(g(0.5) - 0.25) : 0;
    B.belly = r() < 0.3 ? clamp(0.15 + r() * 0.35) : clamp(-0.4 * r());
    B.butt = clamp(-0.3 - r() * 0.6); B.breast_lift = female ? clamp(-r() * 0.8) : 0;
    B.pecs = clamp(-0.3 - r() * 0.5); B.vshape = clamp(-0.2 - r() * 0.5); B.hips = clamp(-0.3 * r());
    F.cheeks = clamp(-0.4 - r() * 0.6); F.cheek_hollow = clamp(-0.3 - r() * 0.7); F.eye_bags = clamp(0.3 + r() * 0.7);
    state.posture = clamp(-(0.35 + r() * 0.65));
    state.skin.tex = skinTex(); state.skin.tone = pick(['#ffffff', '#f3ddd0', '#ecdcd6', '#e6e0dc']);
    state.skin.pallor = clamp(0.4 + r() * 0.55, 0, 1); state.skin.shadows = clamp(0.3 + r() * 0.65, 0, 1);
    state.eyes = pick(EYES);
    const plain = hairs.filter((h) => /short|buzz|bob|long|ponytail|messy|pixie/.test(h));
    state.hair.id = r() < 0.08 ? '' : pick(plain.filter((h) => (female ? femHair : maleHair).includes(h)).concat(plain.filter((h) => /messy|long/.test(h))));
    state.hair.color = B.age > 0.5 && r() < 0.6 ? pick(HAIR.slice(7, 9)) : pick(HAIR.slice(0, 6));
    state.hair.mode = r() < 0.12 ? 'roots' : 'solid'; state.hair.color2 = pick(HAIR.slice(0, 3));
    state.under.id = pick(unders.filter((u) => female ? /bra|bikini|singlet_briefs/.test(u) : /boxers|briefs|singlet/.test(u) && !/bra|bikini/.test(u)));
    state.under.tint = pick(UNDER_TINTS);
    const gowns = manifest.items.filter((i) => i.sheer).map((i) => i.id);
    state.outfit.id = r() < 0.65 && gowns.length ? pick(gowns) : '';
    state.outfit.tint = pick(GOWN_TINTS); state.outfit.sheer = clamp(0.12 + r() * 0.38, 0, 1);
    state.shoes.id = r() < 0.8 ? '' : pick(manifest.items.filter((i) => i.kind === 'shoes').map((i) => i.id));
    state.shoes.tint = pick(UNDER_TINTS.slice(0, 4));
    for (const [slot] of LAYERS) state[SK(slot)].id = '';
    state.shoes.sock = pick(['#e9e4dc', '#f6f6f2', '#9a9ca2', '#c9c2b4']);
  } else {
    B.age = clamp(Math.abs(g(0.5)), 0, 1);
    const build = r();
    if (build < 0.32) { B.weight = clamp(0.6 + r() * 0.4); B.muscle = clamp(r() * 0.6); B.belly = clamp(0.3 + r() * 0.7); B.double_chin = clamp(r() * 0.8); }
    else if (build < 0.62) { B.weight = clamp(0.1 + r() * 0.4); B.muscle = clamp(0.8 + r() * 0.2); B.pecs = clamp(0.5 + r() * 0.5); B.vshape = female ? clamp(r() * 0.4) : clamp(0.6 + r() * 0.4); }
    else if (build < 0.85 && female) { B.weight = clamp(0.3 + r() * 0.5); B.muscle = clamp(r() * 0.4); B.bust = 1; B.hips = clamp(0.6 + r() * 0.4); B.butt = clamp(0.6 + r() * 0.4); B.waist = clamp(-0.3 - r() * 0.5); }
    else { B.weight = clamp(g(0.4)); B.muscle = clamp(0.2 + r() * 0.5); }
    B.firmness = clamp(0.3 + r() * 0.7); if (female && !B.bust) B.bust = clamp(0.2 + r() * 0.8);
    if (!B.butt) B.butt = clamp(r() * 0.9);
    B.breast_lift = female ? clamp(0.2 + r() * 0.6) : 0;
    if (!B.hips && female) B.hips = clamp(r() * 0.7);
    F.cheeks = clamp(0.1 + r() * 0.5); F.eye_bags = clamp(-0.3 * r()); F.cheek_hollow = clamp(0.3 * r());
    state.posture = clamp(0.2 + r() * 0.6);
    state.skin.tex = skinTex(); state.skin.tone = pick(SKIN_TONES.slice(0, 4)); state.skin.pallor = 0; state.skin.shadows = 0;
    state.eyes = state.skin.tex === 'skin_light' ? pick(EYES) : pick(EYES.slice(0, 3));
    const any = (k) => manifest.items.filter((i) => i.kind === k).map((i) => i.id);
    const vivid = () => r() < 0.7 ? pick(VIVID) : pick(TINTS);
    state.head.id = r() < 0.3 ? pick(any('head')) : '';
    const wild = hairs.filter((h) => BIG_HAIR.test(h));
    state.hair.id = state.head.id ? pick(hairs.filter((h) => !BIG_HAIR.test(h)))
      : r() < 0.7 ? pick(wild) : pick(female ? femHair : maleHair);
    const neon = r() < 0.6;
    state.hair.color = neon ? pick(NEON) : pick(HAIR.slice(0, 7));
    state.hair.mode = r() < 0.5 ? pick(['tips', 'roots', 'split', 'tips']) : 'solid';
    state.hair.color2 = pick(r() < 0.7 ? NEON : HAIR);
    state.under.id = pick(unders);
    state.under.tint = r() < 0.5 ? pick(UNDER_TINTS) : pick(VIVID);
    // ~half wear separates (tee/underwear top + skirt/shorts), the rest a suit; jeans suits are down-weighted
    const outs = manifest.items.filter((i) => i.kind === 'outfit' && !i.sheer && (manifest.bytes[i.glb] || 0) < 900000).map((i) => i.id);
    const jeans = (id) => /jeans/i.test(manifest.items.find((i) => i.id === id).label);
    state.top.id = state.lower.id = state.outfit.id = '';
    if (r() < 0.5) {
      state.lower.id = pick(any('lower'));
      state.top.id = r() < 0.6 ? pick(any('top')) : '';
      if (!state.top.id) state.under.id = pick(unders.filter((u) => /bra|bikini|singlet/.test(u)));
    } else {
      const pool = outs.filter((o) => !jeans(o) || r() < 0.3);
      state.outfit.id = pick(pool.filter((o) => female ? /female/.test(o) || r() < 0.3 : !/female/.test(o) || r() < 0.15).concat(pool.length ? [] : outs));
    }
    state.outfit.tint = r() < 0.25 ? '#ffffff' : vivid();
    state.shoes.id = pick(any('shoes'));
    state.shoes.tint = vivid(); state.shoes.sock = pick(SOCKS);
    state.outer.id = r() < 0.5 ? pick(any('outer')) : '';
    state.neck.id = r() < 0.4 ? pick(any('neck')) : '';
    state.glasses.id = r() < 0.45 ? pick(any('face')) : '';
    for (const [slot] of LAYERS) state[SK(slot)].tint = vivid();
    state.glasses.tint = pick(['#30343c', '#c9a26b', '#ffffff', '#ff3355', '#00c2ff', '#ffd400']);
  }
  for (const k of ['body', 'face']) for (const n in state[k]) state[k][n] = clamp(state[k][n]);
  return state;
}

// Linkday default: a fresh school leaver, healthy (between Lock-in and Liver), casual clothes, modest download.
// pronouns 'she' / 'he' lean the body; 'they' picks from the seed.
export function schoolLeaver(manifest, seed = 1, pronouns = 'they') {
  const s = blankState(manifest), r = rng(seed * 4241 + 7), pick = (a) => a[Math.floor(r() * a.length)];
  const g = (k = 1) => clamp((r() + r() - 1) * k);
  const female = pronouns === 'she' ? true : pronouns === 'he' ? false : r() < 0.5;
  s.type = 'any'; s.kind = 'school';
  const B = s.body, F = s.face;
  B.gender = (female ? -1 : 1) * (0.7 + r() * 0.3);
  B.age = 0; B.height = g(0.5); B.proportions = clamp(0.35 + r() * 0.3, 0, 1);
  B.weight = g(0.25); B.muscle = clamp(0.1 + r() * 0.25); B.firmness = clamp(0.4 + r() * 0.4);
  if (female) { B.bust = g(0.4); B.hips = clamp(r() * 0.4); B.breast_lift = clamp(0.2 + r() * 0.3); }
  for (const [n] of manifest.face_sliders) F[n] = g(0.45);
  F.eye_bags = clamp(-0.2 * r()); F.cheek_hollow = 0; F.cheeks = clamp(r() * 0.3);
  s.posture = clamp(0.1 + r() * 0.3);
  const t = r(); s.skin.tex = t < 0.38 ? 'skin_light' : t < 0.7 ? 'skin_medium' : 'skin_dark';
  s.skin.tone = pick(SKIN_TONES.slice(0, 4)); s.skin.pallor = 0; s.skin.shadows = 0;
  s.eyes = s.skin.tex === 'skin_light' ? pick(EYES) : pick(EYES.slice(0, 3));
  const hairs = manifest.items.filter((i) => i.kind === 'hair').map((i) => i.id);
  const fem = hairs.filter((h) => /bob02|ponytail|long|pixie|wavy|bun/.test(h)), masc = hairs.filter((h) => /short0[234]|undercut|messy|curly/.test(h));
  s.hair.id = pick((female ? fem : masc).length ? (female ? fem : masc) : hairs);
  s.hair.color = pick(HAIR.slice(0, 6)); s.hair.color2 = s.hair.color; s.hair.mode = 'solid';
  const has = (id) => manifest.items.some((i) => i.id === id);
  s.under.id = female ? 'under_bra_briefs' : 'under_boxers';
  if (!has(s.under.id)) s.under.id = manifest.items.find((i) => i.kind === 'under')?.id || '';
  s.under.tint = pick(UNDER_TINTS.slice(0, 4));
  s.outfit.id = ''; s.top.id = has('top_tee') ? 'top_tee' : ''; s.top.tint = pick(['#2f5e8c', '#e7e2d8', '#30343c', '#3f7a4a', '#8c2f2f', '#c9a26b']);
  s.lower.id = female && r() < 0.4 ? 'lower_skirt_midi' : 'lower_shorts';
  if (!has(s.lower.id)) s.lower.id = '';
  s.lower.tint = pick(['#30343c', '#2f5e8c', '#5a4236', '#8a8c90']);
  s.shoes.id = has('shoes_shoes01') ? 'shoes_shoes01' : ''; s.shoes.tint = pick(['#ffffff', '#30343c', '#e7e2d8']); s.shoes.sock = '#f6f6f2';
  return s;
}

// ---------- the instance ----------
const ID = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _cp = new THREE.Vector3();
const _qz = new THREE.Quaternion(), _qx = new THREE.Quaternion(), Xax = new THREE.Vector3(1, 0, 0), Yax = new THREE.Vector3(0, 1, 0), Zax = new THREE.Vector3(0, 0, 1);
const _pq = new THREE.Quaternion(), _rq = new THREE.Quaternion(), _bq = new THREE.Quaternion();
const smoothK = (x) => x * x * (3 - 2 * x);
const depthOf = (b) => { let n = 0; while (b.parent && b.parent.isBone) { n++; b = b.parent; } return n; };

// opts: base, fx {pores, eyes, sheen}, keyView (uniform {value: Vector3}: key light dir in view space, hair sheen),
// props (show the creator's chair/mat), shadows, a2c (hair alpha-to-coverage; needs MSAA), breathe (0..1 chest rise)
export async function createHuman(opts = {}) {
  const base = opts.base || HUMAN_BASE;
  const fx = { pores: 1, eyes: 1, sheen: 1, ...(opts.fx || {}) };
  const keyView = opts.keyView || { value: new THREE.Vector3(0.3, 0.8, 0.5).normalize() };
  const shadows = opts.shadows !== false, a2c = opts.a2c !== false;
  const [manifest, clips] = await Promise.all([loadManifest(base), loadClips(base)]);
  const g = await loadGLB(base, manifest.body);
  const object = new THREE.Group(); object.name = 'human';
  const root = new THREE.Group(); object.add(root);
  const charScene = g.scene; root.add(charScene);
  const bones = {}, rest = {}, skeletons = [], morphMeshes = [], items = {}, poseQ = {}, lowVerts = [];
  const own = new Set();   // textures this instance made (not cached)
  let bodyMesh = null;
  const mats = { skin: skinMaterial(base, fx), eye: null, brows: null, lashes: null };
  charScene.traverse((o) => {
    if (o.isBone) bones[o.name] = o;
    if (o.isSkinnedMesh) {
      o.castShadow = shadows; o.receiveShadow = true; o.frustumCulled = false;
      if (!skeletons.includes(o.skeleton)) skeletons.push(o.skeleton);
      morphMeshes.push(o);
      if (/^body/.test(o.name)) bodyMesh = o;
    }
  });
  for (const o of morphMeshes) {
    const old = o.material;
    if (o === bodyMesh) o.material = mats.skin;
    else if (/eye/i.test(o.name)) o.material = mats.eye = eyeMaterial(base, fx);
    else if (/brow/i.test(o.name)) { o.material = mats.brows = hairMat(tex(base, 'tex/brows.webp'), a2c); o.castShadow = false; }
    else if (/lash/i.test(o.name)) { o.material = mats.lashes = hairMat(tex(base, 'tex/lashes.webp'), a2c); mats.lashes.color.set(0x1a1410); o.castShadow = false; }
    else if (/teeth/i.test(o.name)) { o.material = new THREE.MeshStandardMaterial({ color: 0xc9bea9, roughness: 0.45, envMapIntensity: 0.5 }); o.castShadow = false; }
    else if (/tongue/i.test(o.name)) { o.material = new THREE.MeshStandardMaterial({ color: 0xa84a52, roughness: 0.45 }); o.castShadow = false; }
    if (old !== o.material) for (const m of [].concat(old)) { for (const k in m) if (m[k]?.isTexture) own.add(m[k]); m.dispose?.(); }
  }
  const baseIndex = bodyMesh.geometry.index.array.slice();
  const hideAttr = bodyMesh.geometry.attributes._hide;

  const h = {
    object, root, bones, manifest, clips, items, mats, keyView, state: blankState(manifest),
    props: opts.props !== false, frozen: false, frozenVis: null, breathe: opts.breathe ?? 0, disposed: false,
    anim: { clips, cur: 'idle', t: 0, postW: 1, prev: null, fade: 1, fadeDur: 0.35, speed: 1, energy: 1, loop: true, pinW: 0,
      neutral: {}, A: {}, B: {}, Q: {}, seat: null, talk: false, text: '', breathT: 0 },
    face: { cur: {}, tl: [], tt: 0, blink: 0, nextBlink: 2, open: 1 },
  };
  const anim = h.anim, face = h.face;

  // run fn with the inner root detached at the origin (rest capture, re-seating joints, seat measuring)
  function atOrigin(fn) {
    const par = root.parent, py = root.position.y;
    if (par) par.remove(root);
    root.position.y = 0; root.updateMatrixWorld(true);
    try { return fn(); } finally { root.position.y = py; if (par) par.add(root); }
  }
  h.atOrigin = atOrigin;

  atOrigin(() => { for (const [n, b] of Object.entries(bones)) rest[n] = { q: b.quaternion.clone(), p: b.position.clone(), head: b.getWorldPosition(new THREE.Vector3()) }; });
  { const p = bodyMesh.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.06) lowVerts.push(i); }
  atOrigin(armPose);
  setupNeutral();
  const contactIdx = pickContacts();
  mouthCavity();

  // props (creator only, but cheap)
  const propMat = new THREE.MeshStandardMaterial({ color: 0x5b4a3c, roughness: 0.75 });
  const chair = new THREE.Group();
  {
    const seatM = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), propMat); seatM.name = 'seat';
    const legs = [0, 1, 2, 3].map(() => new THREE.Mesh(new THREE.BoxGeometry(0.035, 1, 0.035), propMat));
    const back = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.03), propMat); back.name = 'back';
    chair.add(seatM, back, ...legs);
    chair.userData = { seatM, legs, back };
    chair.traverse((o) => { o.castShadow = o.receiveShadow = shadows; });
    chair.visible = false;
    root.add(chair);
  }
  const mat = new THREE.Mesh(new THREE.BoxGeometry(0.95, MAT_H, 2.05), new THREE.MeshStandardMaterial({ color: 0x6d7f8f, roughness: 0.95 }));
  mat.position.set(0, MAT_H / 2, -0.25); mat.receiveShadow = true; mat.visible = false; root.add(mat);
  h.chair = chair; h.mat = mat;

  function armPose() {
    const aim = (bn, en, target) => {
      const b = bones[bn], e = bones[en];
      if (!b || !e) return;
      b.parent.updateMatrixWorld(true);
      const dir = e.getWorldPosition(new THREE.Vector3()).sub(b.getWorldPosition(new THREE.Vector3())).normalize();
      target.x = Math.abs(target.x) * Math.sign(dir.x);
      const qW = new THREE.Quaternion().setFromUnitVectors(dir, target.normalize());
      const parentQ = b.parent.getWorldQuaternion(new THREE.Quaternion());
      poseQ[bn] = parentQ.clone().invert().multiply(qW).multiply(b.getWorldQuaternion(new THREE.Quaternion()));
      b.quaternion.copy(poseQ[bn]);
      b.updateMatrixWorld(true);
    };
    for (const sd of ['l', 'r']) {
      aim('upperarm_' + sd, 'lowerarm_' + sd, new THREE.Vector3(0.12, -1, 0.02));
      aim('lowerarm_' + sd, 'hand_' + sd, new THREE.Vector3(0.1, -1, 0.22));
    }
    for (const n in poseQ) bones[n].quaternion.copy(rest[n].q);
  }
  function setupNeutral() {
    // neutral = rest + arm-down poseQ; Wn = its world orientation (root frame). local = n.q * Wn^-1 * Q * Wn
    atOrigin(() => {
      for (const [n, b] of Object.entries(bones)) b.quaternion.copy(poseQ[n] || rest[n].q);
      root.updateMatrixWorld(true);
      for (const [n, b] of Object.entries(bones)) {
        const wn = b.getWorldQuaternion(new THREE.Quaternion());
        anim.neutral[n] = b.quaternion.clone();
        anim.A[n] = b.quaternion.clone().multiply(wn.clone().invert());
        anim.B[n] = wn;
      }
    });
  }
  function pickContacts() {
    const p = bodyMesh.geometry.attributes.position, n = p.count, H = (nm) => rest[nm].head;
    const best = (filter, score) => { let bi = -1, bs = -Infinity; for (let i = 0; i < n; i++) { const v = _v.fromBufferAttribute(p, i); if (filter(v)) { const s = score(v); if (s > bs) { bs = s; bi = i; } } } return bi; };
    const C = { feet: [], all: [], butt: [], knee: [] };
    for (const [sd, sg] of [['l', 1], ['r', -1]]) {
      const side = (v) => Math.sign(v.x) === sg;
      const ank = H('foot_' + sd), kn = H('calf_' + sd), th = H('thigh_' + sd), el = H('lowerarm_' + sd), hd = H('hand_' + sd);
      const feet = [best((v) => side(v) && v.y < 0.05, (v) => -v.z), best((v) => side(v) && v.y < 0.05, (v) => v.z), best(side, (v) => -v.y),
        best((v) => side(v) && v.y < 0.04 && Math.abs(v.z - ank.z) < 0.04, (v) => -v.y)];
      C.feet.push(...feet);
      const knee = best((v) => side(v) && v.distanceTo(kn) < 0.1, (v) => v.z);
      const butt = best((v) => side(v) && Math.abs(v.y - (th.y - 0.1)) < 0.025 && Math.abs(v.x - th.x) < 0.06, (v) => -v.z);
      const thighB = best((v) => side(v) && Math.abs(v.y - (th.y + kn.y) / 2) < 0.02, (v) => -v.z);
      const blade = best((v) => side(v) && Math.abs(v.y - (H('spine_03').y + 0.08)) < 0.02 && Math.abs(v.x) > 0.05 && Math.abs(v.x) < 0.12, (v) => -v.z);
      const elbow = best((v) => side(v) && v.distanceTo(el) < 0.07, (v) => -v.z);
      const tip = best((v) => side(v) && v.distanceTo(hd) < 0.24, (v) => v.distanceTo(el));
      C.knee.push(knee); C.butt.push(butt, thighB);
      C.all.push(...feet, knee, butt, thighB, blade, elbow, tip);
    }
    const sp = H('spine_02'), hdC = H('head');
    C.all.push(best((v) => Math.abs(v.x) < 0.04 && Math.abs(v.y - sp.y) < 0.02, (v) => -v.z),
      best((v) => Math.abs(v.x) < 0.04 && Math.abs(v.y - (hdC.y + 0.08)) < 0.02, (v) => -v.z),
      best((v) => Math.abs(v.x) < 0.04 && Math.abs(v.y - (H('pelvis').y + 0.02)) < 0.03, (v) => -v.z));
    for (const k in C) C[k] = C[k].filter((i) => i >= 0);
    return C;
  }
  // mouth interior: a dark shell behind the lips so an open mouth doesn't show the inside of the head
  function mouthCavity() {
    const d = bodyMesh.morphTargetDictionary.v_aa, mp = bodyMesh.geometry.morphAttributes.position?.[d];
    if (d == null || !mp) return;
    const p = bodyMesh.geometry.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
    let mx = 0, n = 0, zf = -Infinity;
    for (let i = 0; i < mp.count; i++) mx = Math.max(mx, v.fromBufferAttribute(mp, i).length());
    for (let i = 0; i < mp.count; i++) if (v.fromBufferAttribute(mp, i).length() > mx * 0.5) { c.add(v.fromBufferAttribute(p, i)); zf = Math.max(zf, p.getZ(i)); n++; }
    c.multiplyScalar(1 / n);
    const mouthBox = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0x1a0c0c }));
    mouthBox.scale.set(0.024, 0.02, 0.022);
    mouthBox.position.set(0, c.y + 0.012, zf - 0.045);
    atOrigin(() => { root.updateMatrixWorld(true); root.add(mouthBox); mouthBox.updateMatrixWorld(true); bones.head.attach(mouthBox); });
  }

  function weights(state) {
    const w = {};
    for (const [n, neg, pos] of manifest.body_sliders) {
      let v = state.body[n] || 0;
      if (n === 'height') v *= 0.4;
      if (n === 'weight' || n === 'muscle') v *= 1.35;
      if (neg && v < 0) w[neg] = -v;
      if (pos && v > 0) w[pos] = v;
    }
    for (const [n, neg, pos] of manifest.face_sliders) {
      const v = state.face[n] || 0;
      if (v < 0) w[neg] = -v; else if (v > 0) w[pos] = v;
    }
    return w;
  }
  function setMorphs(mesh, w) {
    const d = mesh.morphTargetDictionary;
    if (!d) return;
    mesh.morphTargetInfluences.fill(0);
    for (const [k, v] of Object.entries(w)) if (k in d) mesh.morphTargetInfluences[d[k]] = v;
  }
  function rebind(w) {
    const heads = {};
    for (const [n, r] of Object.entries(rest)) {
      const hd = r.head.clone();
      for (const [k, v] of Object.entries(w)) {
        const d = manifest.boneDeltas[k]?.[n];
        if (d) hd.x += d[0] * v, hd.y += d[1] * v, hd.z += d[2] * v;
      }
      heads[n] = hd;
    }
    for (const [n, b] of Object.entries(bones)) b.quaternion.copy(rest[n].q);
    const order = Object.values(bones).sort((a, b) => depthOf(a) - depthOf(b));
    for (const b of order) {
      b.parent.updateMatrixWorld(true);
      b.position.copy(b.parent.worldToLocal(heads[b.name].clone()));
      b.updateMatrixWorld(true);
    }
    for (const s of skeletons) s.calculateInverses();
    const p = bodyMesh.geometry.attributes.position, mp = bodyMesh.geometry.morphAttributes.position, d = bodyMesh.morphTargetDictionary;
    let minY = Infinity;
    for (const i of lowVerts) {
      let y = p.getY(i);
      for (const [k, v] of Object.entries(w)) if (k in d) y += mp[d[k]].getY(i) * v;
      if (y < minY) minY = y;
    }
    return -minY;
  }
  function applyHide() {
    let mask = 0;
    const vis = Object.entries(items).filter(([, o]) => o.mesh.visible);
    for (const [, o] of vis) mask |= o.it.hide;
    // separates and jackets have no baked mask: hide what sits under them (skin, and lower layers that poke through)
    const over = (r) => vis.filter(([, o]) => (RANK[o.it.kind] || 0) > r && RANK[o.it.kind] >= 2);
    const merged = (target, tid, r) => {
      let m = null;
      for (const [cid, o] of over(r)) {
        const c = coverMask(cid, o.mesh, tid, target);
        if (!m) m = c.slice(); else for (let i = 0; i < m.length; i++) m[i] |= c[i];
      }
      return m;
    };
    const dyn = merged(bodyMesh, 'body', 0);
    const hd = hideAttr.array, out = [];
    for (let i = 0; i < baseIndex.length; i += 3) {
      const a = baseIndex[i], b = baseIndex[i + 1], c = baseIndex[i + 2];
      if ((hd[a] & mask) && (hd[b] & mask) && (hd[c] & mask)) continue;
      if (dyn && dyn[a] && dyn[b] && dyn[c]) continue;
      out.push(a, b, c);
    }
    bodyMesh.geometry.setIndex(out);
    for (const [id, o] of vis) {
      if (!o.base || !RANK[o.it.kind]) continue;
      const m = merged(o.mesh, id, RANK[o.it.kind]);
      if (!m && !o.cut) continue;
      const idx = [];
      for (let i = 0; i < o.base.length; i += 3) { const a = o.base[i], b = o.base[i + 1], c = o.base[i + 2]; if (!(m && m[a] && m[b] && m[c])) idx.push(a, b, c); }
      o.mesh.geometry.setIndex(idx);
      o.cut = !!m;
    }
  }
  // bind-pose vertex positions (root frame), boundary-aware cover test: a target vertex is covered when the nearest
  // coverer vertex is within 4 cm and well inside its hems; then eroded one ring so nothing opens at a hem
  const posCache = new Map(), coverCache = new Map();
  function bindPos(key, mesh) {
    if (posCache.has(key)) return posCache.get(key);
    const p = mesh.geometry.attributes.position, out = new Float32Array(p.count * 3);
    atOrigin(() => { charScene.position.set(0, 0, 0); root.updateMatrixWorld(true); for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld); out[i * 3] = _v.x; out[i * 3 + 1] = _v.y; out[i * 3 + 2] = _v.z; } });
    posCache.set(key, out);
    return out;
  }
  const tris = (mesh, o) => o?.base || (mesh === bodyMesh ? baseIndex : mesh.geometry.index?.array);
  function grid(P, idxs, cell) {
    const g = new Map();
    for (const i of idxs) { const k = `${Math.floor(P[i * 3] / cell)},${Math.floor(P[i * 3 + 1] / cell)},${Math.floor(P[i * 3 + 2] / cell)}`; (g.get(k) || g.set(k, []).get(k)).push(i); }
    return (x, y, z, r, fn) => { const cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const i of g.get(`${cx + a},${cy + b},${cz + c}`) || []) fn(i); };
  }
  function coverMask(cid, cmesh, tid, tmesh) {
    const key = cid + '>' + tid;
    if (coverCache.has(key)) return coverCache.get(key);
    const C = bindPos(cid, cmesh), T = bindPos(tid, tmesh), nc = C.length / 3, nt = T.length / 3;
    // coverer hems: edges used by one triangle once vertices are welded by position
    const weld = new Int32Array(nc), wk = new Map();
    for (let i = 0; i < nc; i++) { const k = `${Math.round(C[i * 3] * 1000)},${Math.round(C[i * 3 + 1] * 1000)},${Math.round(C[i * 3 + 2] * 1000)}`; if (!wk.has(k)) wk.set(k, i); weld[i] = wk.get(k); }
    const ci = tris(cmesh, items[cid]), ec = new Map();
    for (let i = 0; i < ci.length; i += 3) for (let e = 0; e < 3; e++) { const a = weld[ci[i + e]], b = weld[ci[i + (e + 1) % 3]], k = a < b ? a + ',' + b : b + ',' + a; ec.set(k, (ec.get(k) || 0) + 1); }
    const hem = new Set();
    for (const [k, n] of ec) if (n === 1) for (const v of k.split(',')) hem.add(+v);
    const all = Array.from({ length: nc }, (_, i) => i), near = grid(C, all, 0.04), hemQ = grid(C, [...hem], 0.02);
    const inner = new Uint8Array(nc);
    for (let i = 0; i < nc; i++) { let ok = 1; hemQ(C[i * 3], C[i * 3 + 1], C[i * 3 + 2], 0, (j) => { if (ok && (C[j * 3] - C[i * 3]) ** 2 + (C[j * 3 + 1] - C[i * 3 + 1]) ** 2 + (C[j * 3 + 2] - C[i * 3 + 2]) ** 2 < 0.0002) ok = 0; }); inner[i] = ok; }
    const cov = new Uint8Array(nt);
    for (let t = 0; t < nt; t++) {
      let best = 0.0025, bi = -1;
      near(T[t * 3], T[t * 3 + 1], T[t * 3 + 2], 0, (j) => { const d = (C[j * 3] - T[t * 3]) ** 2 + (C[j * 3 + 1] - T[t * 3 + 1]) ** 2 + (C[j * 3 + 2] - T[t * 3 + 2]) ** 2; if (d < best) { best = d; bi = j; } });
      cov[t] = bi >= 0 && inner[bi] ? 1 : 0;
    }
    const ti = tris(tmesh, items[tid]), out = cov.slice();
    for (let i = 0; i < ti.length; i += 3) { const a = ti[i], b = ti[i + 1], c = ti[i + 2]; if (!(cov[a] && cov[b] && cov[c])) out[a] = out[b] = out[c] = 0; }
    coverCache.set(key, out);
    return out;
  }
  async function ensureItem(id) {
    if (items[id]) return items[id];
    const it = manifest.items.find((i) => i.id === id);
    if (!it) return null;
    const gi = await loadGLB(base, it.glb);
    if (h.disposed) return null;
    if (items[id]) return items[id];
    let mesh;
    gi.scene.traverse((o) => { if (o.isSkinnedMesh) mesh = o; });
    const sk = new THREE.Skeleton(mesh.skeleton.bones.map((b) => bones[b.name]));
    for (const m of [].concat(mesh.material)) { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); m.dispose?.(); }
    mesh.removeFromParent();
    charScene.add(mesh);
    atOrigin(() => { mesh.updateMatrixWorld(true); mesh.bind(sk, mesh.matrixWorld); });
    skeletons.push(sk);
    mesh.castShadow = shadows; mesh.receiveShadow = true; mesh.frustumCulled = false;
    const map = tex(base, it.tex);
    mesh.material = it.kind === 'hair' ? toneHairMat(map, mesh.geometry, fx, keyView, a2c) : it.sheer ? sheerMat(map)
      : new THREE.MeshStandardMaterial({ map, roughness: it.kind === 'face' ? 0.25 : it.kind === 'under' ? 0.9 : 0.82, metalness: it.kind === 'face' ? 0.3 : 0, side: THREE.DoubleSide });
    if (SOCK_UV[it.glb]) sockPatch(mesh.material, SOCK_UV[it.glb]);
    // layered cloth sits only mm apart; bias outer layers forward in depth so skinning wobble doesn't flicker through
    const LAYER = { top: 1, outer: 2, neck: 3 }[it.kind] || (it.sheer ? 1 : 0);
    if (LAYER) Object.assign(mesh.material, { polygonOffset: true, polygonOffsetFactor: -LAYER, polygonOffsetUnits: -2 * LAYER });
    // tops and jackets ride a few mm proud of whatever is under them (a skirt waist would otherwise poke through)
    const puff = { top: 0.004, outer: 0.007 }[it.kind];
    if (puff && !mesh.material.onBeforeCompile.toString().includes('uSock')) {
      mesh.material.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>\n  transformed += normalize( objectNormal ) * ${puff};`); };
      mesh.material.customProgramCacheKey = () => 'puff' + puff;
    }
    if (it.sheer) { mesh.renderOrder = 2; mesh.castShadow = false; }
    items[id] = { mesh, it, base: mesh.geometry.index ? mesh.geometry.index.array.slice() : null };
    morphMeshes.push(mesh);
    faceMeshes = null;
    return items[id];
  }

  let chain = Promise.resolve();
  // Apply a character JSON (normalised copy kept in h.state). Serialised: overlapping calls run in order.
  h.apply = (st = h.state) => (chain = chain.then(() => applyNow(st)).catch((e) => { console.warn('human apply failed', e); }));
  async function applyNow(st) {
    if (h.disposed) return;
    if (st !== h.state) h.state = normaliseState(manifest, st);
    const state = h.state;
    const covers = manifest.items.find((i) => i.id === state.outfit.id)?.covers;
    await Promise.all(SLOTS.filter((slot) => state[SK(slot)]?.id && !hiddenBy(slot, covers)).map((slot) => ensureItem(state[SK(slot)].id)));
    if (h.disposed) return;
    for (const [id, o] of Object.entries(items)) {
      const slot = o.it.kind;
      o.mesh.visible = state[SK(slot)]?.id === id && !hiddenBy(slot, covers);
    }
    const w = weights(state);
    for (const m of morphMeshes) setMorphs(m, w);
    root.position.y = atOrigin(() => rebind(w));
    applyHide();
    if (chair.visible) measureSeat();
    mats.skin.map = tex(base, manifest.skins.find((s) => s.id === state.skin.tex).tex);
    mats.skin.color.set(state.skin.tone);
    if (opts.skinGrade) mats.skin.color.multiply(opts.skinGrade);
    mats.skin.userData.pallor.value = state.skin.pallor || 0;
    mats.skin.userData.shadows.value = state.skin.shadows || 0;
    mats.skin.needsUpdate = true;
    mats.eye.userData.iris.value.set(state.eyes);
    const hc = new THREE.Color(state.hair.color);
    const hm = items[state.hair.id]?.mesh.material;
    if (hm) { hm.color.copy(hc); hm.userData.u.c2.value.set(state.hair.color2 || state.hair.color); hm.userData.u.mode.value = Math.max(0, HAIR_MODES.indexOf(state.hair.mode)); }
    mats.brows.color.copy(hc).multiplyScalar(0.8);
    if (state.hair.mode === 'roots') mats.brows.color.set(state.hair.color2).multiplyScalar(0.8);
    for (const slot of SLOTS.slice(1)) { const s = state[SK(slot)]; if (items[s.id]) items[s.id].mesh.material.color.set(s.tint); }
    const sm = items[state.shoes.id]?.mesh.material;
    if (sm?.userData.sock) sm.userData.sock.value.set(state.shoes.sock || '#e9e4dc');
    const om = items[state.outfit.id]?.mesh.material;
    if (om?.userData.sheer) om.userData.sheer.value = state.outfit.sheer ?? 0.35;
    h.onApplied?.(h);
  }
  h.headY = () => (bones.head ? atOrigin(() => bones.head.getWorldPosition(new THREE.Vector3()).y) + root.position.y + 0.1 : 1.6);

  // ---------- animation (H1c): clips.json char-frame deltas, contact grounding, props, visemes ----------
  function sampleClip(c, t, out) {
    const fr = t * clips.fps;
    for (const [b, tr] of Object.entries(c.tr)) {
      const f = tr.f, n = f.length;
      let i = 0;
      while (i < n - 1 && f[i + 1] <= fr) i++;
      const o = out[b] || (out[b] = new THREE.Quaternion());
      o.fromArray(tr.q, i * 4);
      if (i < n - 1) {
        const k = (fr - f[i]) / (f[i + 1] - f[i]);
        if (k > 0) o.slerp(_q1.fromArray(tr.q, (i + 1) * 4), Math.min(1, k));
      }
    }
    return out;
  }
  h.play = (name, now = false) => {
    const c = clips.clips[name];
    if (!c) return;
    anim.prev = {};
    for (const [b, q] of Object.entries(anim.Q)) anim.prev[b] = q.clone();
    anim.cur = name; anim.t = 0; anim.fade = now ? 1 : 0;
    props();
    h.onClip?.(name);
  };
  function contactPos(i, out) {
    bodyMesh.getVertexPosition(i, out);
    return root.worldToLocal(bodyMesh.localToWorld(out));
  }
  const minY = (list) => { let m = Infinity; for (const i of list) m = Math.min(m, contactPos(i, _cp).y); return m; };
  function footMid(out) {
    out.set(0, 0, 0);
    for (const i of contactIdx.feet) out.add(contactPos(i, _cp));
    return out.multiplyScalar(1 / contactIdx.feet.length);
  }
  const MORPH_ARM = () => { const B = h.state.body; return 7 * Math.max(0, B.weight || 0) + 4 * Math.max(0, B.muscle || 0) + 3 * Math.max(0, B.belly || 0) + 2 * Math.max(0, B.hips || 0); };
  function applyPose(Q) {
    const armOut = MORPH_ARM() * Math.PI / 180;
    for (const [n, b] of Object.entries(bones)) {
      if (!anim.A[n]) continue;
      let q = Q[n] || ID;
      if (n === 'upperarm_l' || n === 'upperarm_r') {
        const sd = n.endsWith('l') ? 1 : -1, ad = h.armAdd;
        q = _qz.setFromAxisAngle(Zax, sd * (armOut - (ad ? ad.z : 0))).multiply(q);
        if (ad?.x) q = _qx.setFromAxisAngle(Xax, ad.x).multiply(q);
      }
      b.quaternion.copy(anim.A[n]).multiply(q).multiply(anim.B[n]);
    }
  }
  function ground(c, pinW) {
    charScene.position.set(0, 0, 0);
    root.updateMatrixWorld(true);
    const F = (c.prop === 'mat' && h.props ? MAT_H : 0) - root.position.y;
    const m = minY(c.ground === 'all' ? contactIdx.all : contactIdx.feet);
    let dx = 0, dz = 0;
    if (pinW > 0 && anim.footRef) { const fm = footMid(_v); dx = (anim.footRef.x - fm.x) * pinW; dz = (anim.footRef.z - fm.z) * pinW; }
    charScene.position.set(dx, F - m + (c.lift ? liftAt(c) : 0), dz);
    root.updateMatrixWorld(true);
  }
  // run flight phase: per-frame root lift in mm (clips.json), scaled by hip height
  function liftAt(c) {
    const fr = (anim.tc ?? 0) * clips.fps, i = Math.floor(fr), k = fr - i, L = c.lift, n = L.length - 1;
    const a = L[Math.min(i, n)], b = L[Math.min(i + 1, n)];
    return (a + (b - a) * k) / 1000 * (rest.thigh_l.head.y / 0.92);
  }
  function bendWorld(n, ang, axis = Xax) {
    const b = bones[n];
    if (!b || !ang) return;
    b.parent.updateWorldMatrix(true, false);
    b.parent.getWorldQuaternion(_pq).premultiply(root.getWorldQuaternion(_rq).invert());
    _bq.setFromAxisAngle(axis, ang);
    b.quaternion.premultiply(_pq.clone().invert().multiply(_bq).multiply(_pq));
  }
  function postureLayer(w = 1) {
    const p = (h.state.posture || 0) * w, sl = Math.max(0, -p), up = Math.max(0, p);
    bendWorld('spine_01', 0.08 * sl - 0.02 * up);
    bendWorld('spine_02', 0.14 * sl - 0.04 * up);
    bendWorld('spine_03', 0.18 * sl - 0.04 * up);
    bendWorld('clavicle_l', 0.3 * sl - 0.1 * up, Yax);
    bendWorld('clavicle_r', -0.3 * sl + 0.1 * up, Yax);
    bendWorld('neck_01', 0.3 * sl - 0.03 * up);
    bendWorld('head', -0.2 * sl + 0.04 * up);
  }
  // slow chest rise on top of any clip (lying in the rig: ~12 breaths/min)
  function breathLayer(dt) {
    if (!h.breathe) return;
    anim.breathT += dt;
    const s = Math.pow(0.5 - 0.5 * Math.cos(anim.breathT * 2 * Math.PI / 5), 1.6) * h.breathe;
    bendWorld('spine_02', -0.035 * s);
    bendWorld('spine_03', -0.05 * s);
    bendWorld('clavicle_l', 0.05 * s, Zax);
    bendWorld('clavicle_r', -0.05 * s, Zax);
    bendWorld('neck_01', 0.03 * s);
  }
  h.kindOf = () => h.state.kind || (h.state.type === 'any' ? '' : h.state.type);
  const Qtmp = {};
  h.update = (dt) => {
    if (h.disposed) return;
    const c = clips.clips[anim.cur];
    const st = STYLE[h.kindOf()] || { speed: 1, energy: 1 };
    if (!h.frozen) anim.t += dt * anim.speed * st.speed;
    let t = anim.t;
    if (t >= c.dur) {
      if (c.next && !h.frozen) { h.play(c.next); return h.update(0); }
      t = c.loop && anim.loop ? t % c.dur : c.dur - 1e-4;
    }
    for (const k in Qtmp) Qtmp[k].copy(ID);
    anim.tc = t;
    sampleClip(c, t, Qtmp);
    const amp = c.amp ? anim.energy * st.energy : 1;
    anim.fade = Math.min(1, anim.fade + dt / anim.fadeDur);
    const k = h.frozen ? 1 : smoothK(anim.fade);
    for (const [b, q] of Object.entries(Qtmp)) {
      if (amp !== 1) q.slerpQuaternions(ID, _q2.copy(q), amp);
      const o = anim.Q[b] || (anim.Q[b] = new THREE.Quaternion());
      if (k < 1 && anim.prev) o.slerpQuaternions(anim.prev[b] || ID, q, k); else o.copy(q);
    }
    applyPose(anim.Q);
    anim.postW += ((c.posture ?? 1) - anim.postW) * (h.frozen ? 1 : Math.min(1, dt * 4));
    postureLayer(anim.postW);
    breathLayer(dt);
    anim.pinW += ((c.pin ? 1 : 0) - anim.pinW) * (h.frozen ? 1 : Math.min(1, dt * 6));
    ground(c, anim.pinW);
    if (c.prop === 'chair' && chair.visible && anim.seat) placeChair();
    faceAnim(dt);
  };

  function placeChair() {
    const lift = root.position.y, y = anim.seat.y - lift, { zb, zf } = anim.seat, d = Math.max(0.3, zf - zb), w = 0.46;
    const { seatM, legs, back } = chair.userData;
    seatM.scale.set(w, 0.04, d); seatM.position.set(0, y - 0.02, (zb + zf) / 2);
    legs.forEach((l, i) => { l.scale.y = y - 0.04 + lift; l.position.set((i & 1 ? 1 : -1) * (w / 2 - 0.03), (y - 0.04 - lift) / 2, (i & 2 ? zb + 0.03 : zf - 0.03)); });
    back.scale.set(w, 0.44, 1); back.position.set(0, y + 0.2, zb - 0.02);
  }
  function measureSeat() {
    // pose the seated clip once to find where the thighs rest -> chair height/depth follow the body
    const c = clips.clips.sit_idle, Q = sampleClip(c, 0, {});
    atOrigin(() => {
      applyPose({}); charScene.position.set(0, 0, 0); root.updateMatrixWorld(true);
      anim.footRef = footMid(new THREE.Vector3());
      applyPose(Q); postureLayer(c.posture ?? 1);
      ground(c, 1);
      let y = Infinity, zb = Infinity, zf = -Infinity;
      for (const i of contactIdx.butt) { const p = contactPos(i, _cp); y = Math.min(y, p.y); zb = Math.min(zb, p.z); }
      for (const i of contactIdx.knee) zf = Math.max(zf, contactPos(i, _cp).z - 0.06);
      anim.seat = { y: y - 0.004, zb: zb - 0.02, zf };
    });
  }
  function props() {
    const c = clips.clips[anim.cur];
    chair.visible = h.props && c?.prop === 'chair';
    mat.visible = h.props && c?.prop === 'mat';
    if (c?.prop === 'chair' || c?.pin) { measureSeat(); if (chair.visible) placeChair(); }
  }

  // ---------- face: visemes from text + blinks; face.open < 1 holds the eyes shut (sleep) ----------
  const VIS = ['v_aa', 'v_oo', 'v_ee', 'v_mbp', 'v_fv'];
  let faceMeshes = null;
  function faceAnim(dt) {
    if (!faceMeshes) faceMeshes = morphMeshes.filter((m) => m.morphTargetDictionary && ('blink' in m.morphTargetDictionary || 'v_aa' in m.morphTargetDictionary));
    const tgt = {};
    if (anim.talk) {
      if (!face.tl.tl) face.tl = textToVisemes(anim.text || ' ');
      face.tt = (face.tt + dt) % face.tl.dur;
      const tl = face.tl.tl;
      let i = 0; while (i < tl.length - 1 && tl[i + 1].t <= face.tt) i++;
      Object.assign(tgt, tl[i].v);
    }
    const k = Math.min(1, dt * 22);
    for (const v of VIS) face.cur[v] = (face.cur[v] || 0) + ((tgt[v] || 0) - (face.cur[v] || 0)) * (h.frozen ? 1 : k);
    if (h.frozen && h.frozenVis) Object.assign(face.cur, h.frozenVis);
    face.nextBlink -= dt;
    if (face.nextBlink < 0) { face.blink = 0.16; face.nextBlink = 1.8 + Math.random() * 3.5; }
    face.blink = Math.max(0, face.blink - dt);
    const bl = Math.max(face.blink > 0 ? Math.sin(Math.PI * face.blink / 0.16) : 0, 1 - face.open);
    for (const m of faceMeshes) {
      const d = m.morphTargetDictionary;
      for (const v of VIS) if (v in d) m.morphTargetInfluences[d[v]] = face.cur[v];
      if ('blink' in d) m.morphTargetInfluences[d.blink] = h.frozenVis?.blink ?? bl;
    }
  }
  h.resetTalk = () => { face.tl = []; face.tt = 0; };

  h.dispose = ({ textures = true } = {}) => {
    if (h.disposed) return;
    h.disposed = true;
    object.removeFromParent();
    const seen = new Set();
    object.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      for (const m of [].concat(o.material || [])) if (!seen.has(m)) { seen.add(m); m.dispose(); }
    });
    for (const t of own) t.dispose();
    for (const s of skeletons) s.dispose?.();
    if (textures) releaseHumanCache();
  };
  h._dbg = { bodyMesh, contactIdx, rest, poseQ, skeletons, morphMeshes, contactPos, measureSeat, charScene };
  return h;
}

export function textToVisemes(text) {
  const tl = [];
  let t = 0;
  const push = (v, d) => { tl.push({ t, v }); t += d; };
  const s = text.toLowerCase();
  for (let i = 0; i < s.length; i++) {
    const ch = s[i], two = s.slice(i, i + 2);
    if (two === 'th' || two === 'sh' || two === 'ch') { push({ v_ee: 0.35, v_aa: 0.15 }, 0.08); i++; continue; }
    if (two === 'oo' || two === 'ou' || two === 'ow') { push({ v_oo: 1, v_aa: 0.25 }, 0.14); i++; continue; }
    if ('aá'.includes(ch)) push({ v_aa: 0.75 }, 0.12);
    else if ('ei'.includes(ch)) push({ v_ee: 0.9, v_aa: 0.25 }, 0.1);
    else if (ch === 'y') push({ v_ee: 0.7 }, 0.07);
    else if ('ou'.includes(ch)) push({ v_oo: 0.85, v_aa: 0.3 }, 0.12);
    else if (ch === 'w' || ch === 'q') push({ v_oo: 0.9 }, 0.08);
    else if ('mbp'.includes(ch)) push({ v_mbp: 1 }, 0.08);
    else if ('fv'.includes(ch)) push({ v_fv: 1 }, 0.08);
    else if ('lntdszckgjxrh'.includes(ch)) push({ v_aa: 0.22, v_ee: 0.2 }, 0.06);
    else if (/[.!?]/.test(ch)) push({}, 0.4);
    else if (/[,;:]/.test(ch)) push({}, 0.22);
    else if (ch === ' ') push({ v_aa: 0.05 }, 0.04);
  }
  push({}, 0.7);
  return { tl, dur: t };
}
