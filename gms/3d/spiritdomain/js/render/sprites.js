import * as THREE from 'three';
import { Surface } from './px.js';

// Small flat things drawn as real pixel art, one draw call: pickups, shots, lobbed embers.
// begin(); add(name, x, y, z, { frame, scale, rot, flip }); end();    Cells are 16 px, 1 px = one texel at scale 1.
const PAL = { K: '3c3848', k: '1c1230', w: 'ffffff', W: 'fffbe0', y: 'ffe27a', o: 'ffa83c', O: 'f07028', r: 'd83838', R: '8c1c38', b: '5cc8ff', B: '2c70d0', c: 'b8f4ff', g: '9cf06c', G: '3c9c54', p: 'd8a0ff', P: '7c40d0', m: 'ff6cc8', n: '8c5430', N: '583040', s: 'c8d0e8', S: '7c88b0' };
const ART = {
  mote: [['...k...', '..kWk..', '..kWk..', '.kyWyk.', '.kyWyk.', 'kyWWWyk', 'kyWWWyk', 'koyWyok', '.koyok.', '..kkk..'], ['.......', '...k...', '..kWk..', '.kyWk..', '.kyWyk.', 'kyWWWyk', 'kyWWWyk', 'koyWyok', '.koyok.', '..kkk..'], ['....k..', '...kWk.', '..kWWk.', '..kyWyk', '.kyWWyk', 'kyWWWyk', 'kyWWWyk', 'koyWyok', '.koyok.', '..kkk..']],
  xp: [['..kk..', '.kcbk.', 'kcbbBk', 'kcbbBk', 'kbbBBk', '.kBBk.', '..kk..'], ['..kk..', '.kwck.', 'kwcbbk', 'kcbbBk', 'kbbBBk', '.kBBk.', '..kk..']],
  coin: [['.kkkk.', 'kyWyok', 'kWyyok', 'kyyoOk', 'kyyoOk', 'kyooOk', '.kkkk.'], ['..kk..', '.kyok.', '.kWOk.', '.kyOk.', '.kyOk.', '.koOk.', '..kk..'], ['..kk..', '..yk..', '..yk..', '..yk..', '..yk..', '..ok..', '..kk..'], ['..kk..', '.koyk.', '.kOWk.', '.kOyk.', '.kOyk.', '.kOok.', '..kk..']],
  heart: [['.kk...kk.', 'krrk.krrk', 'krwrkrrrk', 'krrrrrrRk', '.krrrrRk.', '..krrRk..', '...kRk...', '....k....'], ['.........', '.kk...kk.', 'krwk.krrk', 'krrrrrrRk', '.krrrrRk.', '..krrRk..', '...kRk...', '....k....']],
  ember: [['...OO...', '..OooO..', '.OoyyoO.', 'OoyWWyoO', 'OoyWWyoO', '.OoyyoO.', '..OooO..', '...OO...'], ['..O..O..', '.OooO...', 'OoyyyoO.', '.oyWWyoO', 'OoyWWyo.', '.OoyyyoO', '...OooO.', '..O..O..']],
  spark: [['.o.', 'oWo', '.o.'], ['o.o', '.W.', 'o.o']],
  bolt: [['..y..', '.yWy.', '.yWy.', 'yWWWy', 'yWWWy', '.yWy.', '..y..', '..o..']],
  ice: [['..k..', '.kwk.', '.kwk.', 'kwcbk', 'kwcbk', 'kwcbk', 'kcbBk', '.kbk.', '..k..']],
  blade: [['..k..', '.kwk.', '.kwk.', '.kws.', '.kwsk', '.kwsk', '.kwsk', '.kwsk', 'kyyyk', '.koOk', '..kk.']],
  wave: [['.....cccccc.....', '...ccwwwwwwcc...', '..cwwwwwwwwwwc..', '.cwwbb....bbwwc.', 'cwb..........bwc', 'cb............bc', 'b..............b'], ['.....cccccc.....', '...cwwwwwwwwc...', '..cwwwccccwwwc..', '.cwb........bwc.', 'cb............bc', 'b..............b']],
  fwave: [['.....yyyyyy.....', '...yyWWWWWWyy...', '..yWWWWWWWWWWy..', '.yWWoo....ooWWy.', 'yWo..........oWy', 'yo............oy', 'O..............O'], ['.....yyyyyy.....', '...yWWWWWWWWy...', '..oWWWyyyyWWWo..', '.yWo........oWy.', 'yo............oy', 'O..............O']],
  lamp: [['...kk...', '..koOk..', '.kkkkkk.', '.koWWok.', '.kyWWyk.', '.kyWWyk.', '.kyWWyk.', '.koyyok.', '.kkkkkk.', '.knnnnk.', '..kkkk..']],
  note: [['...kk', '...km', '...km', '...km', '.kkkm', 'kmmmk', 'kmWmk', '.kkk.'], ['..kk.', '..kmk', '..km.', '..km.', 'kkkm.', 'mmmk.', 'mWmk.', 'kkk..']],
  paper: [['kkkkkk', 'kWWWwk', 'kWkkWk', 'kWWWWk', 'kWkkWk', 'kWWWWk', 'kkkkkk'], ['.kkkk.', 'kWWWwk', 'kWkkWk', 'kWWWWk', '.kWWk.', '..kk..']],
  needle: [['..W..', '..W..', '..c..', '..c..', '..c..', '..c..', '.kck.', '..k..']],
  anchor: [['...kk...', '..kccK..', '...kk...', '.kkccKk.', '...cK...', 'k..cK..k', 'kc.cK.ck', '.kccccK.', '..kkkk..']],
  seed: [['..kk..', '.kgGk.', 'kggGGk', 'kgGGGk', '.kGGk.', '..kk..'], ['.k..k.', '..kk..', '.kgGk.', 'kggGGk', '.kGGk.', '..kk..']],
  cannon: [['.kkkk.', 'kKKKKk', 'kKwKKk', 'kKKKKk', 'kKKKKk', '.kkkk.']],
  brick: [['.kkkkkk.', 'kOOOROOk', 'kOOOROOk', 'kRRRRRRk', 'kOROOORk', 'kOROOORk', '.kkkkkk.']],
};
const GLOW = { mote: 0.5, xp: 0.35, coin: 0.12, heart: 0.25, ember: 0.7, spark: 0.9, bolt: 0.8, ice: 0.3, blade: 0.35, wave: 0.6, fwave: 0.7, lamp: 0.6, brick: 0.02, note: 0.6, paper: 0.15, needle: 0.5, anchor: 0.05, seed: 0.3, cannon: 0.02 };
const MAX = 512, SZ = 256;

export function createSprites(pipe) {
  const s = new Surface(SZ, SZ), cell = {}; let n = 0;
  for (const name in ART) { cell[name] = []; for (const rows of ART[name]) { const cx = (n % 16) * 16, cy = (n / 16 | 0) * 16, w = rows[0].length, h = rows.length; s.art(cx + ((16 - w) >> 1), cy + ((16 - h) >> 1), rows, PAL); cell[name].push(n++); } }
  const tex = new THREE.DataTexture(s.d, SZ, SZ, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.needsUpdate = true;
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const at = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }, aP = at('aPos'), aS = at('aSpr'); g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uT: { value: tex }, ...pipe.shared },
    vertexShader: /* glsl */`in vec4 aPos, aSpr; out vec2 vUv; out float vE; void main(){ float c = cos(aSpr.z), q = sin(aSpr.z); vec2 p = vec2(position.x*c + position.y*q, -position.x*q + position.y*c)*0.5*aPos.w;
      vec2 cl = vec2(mod(aSpr.x,16.0), floor(aSpr.x/16.0)); vUv = (cl + vec2(position.x*0.5+0.5, 0.5-position.y*0.5))/16.0; vE = aSpr.y;
      vec3 w = aPos.xyz; w.x = floor(w.x*16.0+0.5)/16.0; gl_Position = projectionMatrix*viewMatrix*vec4(w + vec3(1,0,0)*p.x + vec3(0.0,0.6,-0.8)*p.y, 1.0); }`,
    fragmentShader: 'layout(location=0) out vec4 oA; layout(location=1) out vec4 oN; in vec2 vUv; in float vE; uniform sampler2D uT; void main(){ vec4 t = texture(uT, vUv); if (t.a < 0.5) discard; oA = vec4(t.rgb, vE*dot(t.rgb, vec3(0.4,0.4,0.2))); oN = vec4(0.5,1.0,0.5,0.15); }' }));
  m.frustumCulled = false; m.userData.noShadow = true; pipe.scene.add(m);
  let k = 0;
  return {
    begin() { k = 0; },
    add(name, x, y, z, frame = 0, scale = 1, rot = 0) { if (k >= MAX) return; const c = cell[name]; if (!c) return; aP.setXYZW(k, x, y, z, scale); aS.setXYZW(k, c[Math.floor(frame) % c.length], GLOW[name], rot, 0); k++; },
    end() { g.instanceCount = k; if (k) aP.needsUpdate = aS.needsUpdate = true; },
  };
}
