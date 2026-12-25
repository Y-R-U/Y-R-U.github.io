// Three small repeating textures the magical stone is drawn from, made once.
//   det    rg slope, b height, a cracks: grain for anything rough
//   wall   irregular blocks, 4.6 x 4.2 m      rg which way the nearest edge lies, b distance to it (up to 0.14 m), a a number per stone
//   floor  crazy paving, 4.6 x 4.6 m          the same
import * as THREE from 'three';
import * as pixels from './texture_pixels.js';
import { painted } from '../../engine/paint.js';

const tex = (data, w, h) => Object.assign(new THREE.DataTexture(data, w, h, THREE.RGBAFormat), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
const done = {}, KINDS = ['det', 'wall', 'floor'], get = k => done[k] ||= tex(pixels[k](), ...SIZE[k]), SIZE = { det: [256, 256], wall: [512, 512], floor: [512, 512] }; let all = null;
export const TEX = { get det() { return get('det'); }, get wall() { return get('wall'); }, get floor() { return get('floor'); } };
// painted in the worker ahead of time; whoever asks before that paints on the spot
export const paint = () => all ||= Promise.all(KINDS.map(async k => { if (done[k]) return; const d = await painted('../skins/magic/texture_pixels.js', k); done[k] ||= tex(d, ...SIZE[k]); }));
