import * as THREE from 'three';
import { propTexture as texture } from './textures.js';

// The whole prop set shares these; colour lives in vertex colours.
const S = (o) => () => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
const nm = (k, s) => ({ normalMap: texture(k), normalScale: new THREE.Vector2(s, s) });
const DEF = {
  plastic: S({ roughness: 0.42 }),
  gloss:   S({ roughness: 0.14, envMapIntensity: 1.1 }),
  matte:   S({ roughness: 0.82 }),
  steel:   S({ roughness: 0.24, metalness: 1, envMapIntensity: 1.15 }),
  mirror:  S({ roughness: 0.02, metalness: 1 }),
  linen:   () => S({ roughness: 0.92, side: THREE.DoubleSide, ...nm('linenN', 0.55) })(),
  blanket: () => S({ roughness: 1, side: THREE.DoubleSide, map: texture('waffle'), ...nm('waffleN', 0.9) })(),
  curtain: () => S({ roughness: 0.88, side: THREE.DoubleSide, map: texture('curtain'), alphaTest: 0.45 })(),
  vinyl:   () => S({ roughness: 0.46, ...nm('grainN', 0.3) })(),
  wood:    () => S({ roughness: 0.48, map: texture('wood') })(),
  leaf:    S({ roughness: 0.55, side: THREE.DoubleSide }),
  print:   () => S({ roughness: 0.5, map: texture('print') })(),
  board:   () => S({ roughness: 0.22, map: texture('board') })(),
  screen:  () => new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.16, emissive: 0xffffff, emissiveMap: texture('screen') }),
  clear:   S({ roughness: 0.06, transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 1.6 }),
};
const cache = {};
export const MATERIAL_NAMES = Object.keys(DEF);
export function mat(name) {
  if (!cache[name]) { if (!DEF[name]) throw new Error('unknown prop material ' + name); cache[name] = DEF[name](); cache[name].name = name; }
  return cache[name];
}
