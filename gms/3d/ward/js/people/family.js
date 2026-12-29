// Mum and Dad, and the small layer that lets them live in the house: walking round the furniture, looking, being tapped. The same calls as js/engine/npcs.js.
import * as THREE from 'three';
import { limitArms } from './limits.js';
import { makePerson } from './index.js';
import { attach } from './move/index.js';
import { measure } from './move/touch.js';
import { clothOf } from './cling.js';
import { createBlobShadow } from '../engine/blob.js';
import { createSparing } from '../engine/sparing.js';
import { land } from '../engine/land.js';
import { wornAsMade } from './lite.js';
import { pool } from '../engine/pool.js';
import { createNav, boundsOf } from '../mobs/nav.js';
const S = Math.PI / 2, R = 0.21, HALF = 0.17, STARE = 6, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// Helen and Graham, both in their fifties
export const FAMILY = [
  { id: 'mum', label: 'Mum', x: -0.62, z: -8.7, yaw: Math.PI, young: 0.3, who: { sex: 'woman', outfit: 'visitor', seed: 17, skin: 'light', hair: 'braid01', hairColor: '#9a8570', age: 'old', top: '#5d8a86', build: 0.25 } },
  { id: 'dad', label: 'Dad', x: 0.42, z: -8.15, yaw: Math.PI, young: 0.25, who: { sex: 'man', outfit: 'visitor', seed: 11, skin: 'light', hair: 'short01', hairColor: 'grey', age: 'old', top: '#6b7a58', build: 0.35 } },
];

// what they always have on them: Dad a roll of tape, worn like a bracelet; Mum a tea towel over her shoulder, and a mug when she carries one
export function belongings(id, person) {
  const B = person.rig.B, made = [], mesh = (g, color, rough, more) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: rough, ...more })); m.castShadow = m.receiveShadow = false; made.push(m); return m; };
  if (id === 'dad') { const d = B.hand_l.position.clone().normalize(), l = B.hand_l.position.length(), roll = mesh(new THREE.LatheGeometry([[0.040, -0.020], [0.053, -0.021], [0.054, 0], [0.053, 0.021], [0.040, 0.020]].map(p => new THREE.Vector2(...p)), 28), '#8f969b', 0.42, { metalness: 0.2 }), core = mesh(new THREE.CylinderGeometry(0.0405, 0.0405, 0.040, 28, 1, true), '#b08d5e', 0.95, { side: THREE.DoubleSide }); roll.add(core); roll.quaternion.setFromUnitVectors(Y, d); roll.position.copy(d).multiplyScalar(l - 0.03); B.lowerarm_l.add(roll); }
  // the broken half of a big pot, for sitting in: jagged rim, earth, a squashed geranium
  let tub = null; if (id === 'dad') { const P = [], C = [], I = [], N = 36, rim = i => 0.185 + 0.035 * Math.sin(i * 1.9) + 0.025 * Math.sin(i * 4.7 + 1), ring = (r, y) => { for (let i = 0; i <= N; i++) { const a = i / N * 2 * Math.PI, j = i % N; P.push(Math.cos(a) * r, y ?? rim(j), Math.sin(a) * r); } }; void C; ring(0.215, 0.002); ring(0.265, 0.09); ring(0.315); ring(0.288); ring(0.240, 0.07);
    for (let k = 0; k < 4; k++) for (let i = 0; i < N; i++) { const a = k * (N + 1) + i, b = a + N + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); tub = new THREE.Group(); tub.add(mesh(g, '#b9653f', 0.8, { side: THREE.DoubleSide }), mesh(new THREE.CircleGeometry(0.275, 28).rotateX(-S).translate(0, 0.12, 0), '#33251a', 1));
    const leaf = [], red = []; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.24 + 0.07 * ((i * 7) % 5) / 5, y = 0.17 + 0.03 * (i % 3), t = (i % 6 ? leaf : red), w = 0.035, c = Math.cos(a), s = Math.sin(a); t.push(c * r - s * w, y, s * r + c * w, c * r + s * w, y + 0.012, s * r - c * w, c * (r + 0.075), y - 0.02 + 0.03 * (i % 4), s * (r + 0.075)); } for (const [l, c] of [[leaf, '#4d7a3a'], [red, '#c8433a']]) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); q.computeVertexNormals(); tub.add(mesh(q, c, 0.8, { side: THREE.DoubleSide })); } tub.position.set(0, 0, -0.36); tub.visible = false; person.object.add(tub); }
  let mug = null; const roll = id === 'dad' ? B.lowerarm_l.children.at(-1) : null;
  if (id === 'mum') {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#f0ebdf'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#b8483c'; for (const x of [8, 14, 48, 54]) g.fillRect(x, 0, 3, 128); for (const y of [10, 16, 112, 118]) g.fillRect(0, y, 64, 2); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    mug = new THREE.Group(); mug.add(mesh(new THREE.LatheGeometry([[0, 0], [0.034, 0], [0.038, 0.01], [0.039, 0.09], [0.035, 0.09], [0.034, 0.075]].map(p => new THREE.Vector2(...p)), 20), '#e8e2d2', 0.3), mesh(new THREE.TorusGeometry(0.024, 0.0055, 6, 14).translate(0.047, 0.047, 0), '#e8e2d2', 0.3), mesh(new THREE.CircleGeometry(0.034, 18).rotateX(-S).translate(0, 0.076, 0), '#6f4426', 0.25)); mug.visible = false; person.object.add(mug); cloth(person, map, made);
  }
  return { mug, roll, tub, dispose() { for (const m of made) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } } };
}
// a towel that lies on the shoulder: front and back follow the jumper it is measured on
function cloth(person, map, made) {
  const body = person.meshes[0], pos = body.geometry.attributes.position, sk = body.skeleton, B = person.rig.B, on = clothOf(person), o = new THREE.Vector3(), arm = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(sk.boneInverses[sk.bones.indexOf(B.upperarm_l)]).invert());
  const cx = arm.x * 0.66, W = 0.085, skin = (x, y, dir) => { let z = -9; for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i) - x) < 0.026 && Math.abs(pos.getY(i) - y) < 0.026) z = Math.max(z, pos.getZ(i) * dir); return z < -8 ? null : z * dir; }, top = x => { let y = -9, z = 0; for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i) - x) < 0.02 && pos.getY(i) < arm.y + 0.105 && pos.getY(i) > y && Math.abs(pos.getZ(i) - arm.z) < 0.07) { y = pos.getY(i); z = pos.getZ(i); } return [y, z]; };
  const nx = 5, P = [], U = [], I = []; let rows = 0; const col = Array.from({ length: nx }, (_, i) => { const x = cx + (i / (nx - 1) - 0.5) * W * 1.25, [ty, tz] = top(x), l = []; for (const d of [0.23, 0.155, 0.095, 0.052, 0.022]) l.push([x + 0.004 * Math.sin(i * 2.1), ty - d, (skin(x, ty - d, 1) ?? tz + 0.07) + 0.013 + 0.003 * Math.sin(i * 1.9)]); l.push([x, ty + 0.012, tz + 0.028], [x, ty + 0.014, tz - 0.012]); for (const d of [0.03, 0.08, 0.14, 0.2]) l.push([x, ty - d, (skin(x, ty - d, -1) ?? tz - 0.07) - 0.013]); rows = l.length; return l; });
  for (let j = 0; j < rows; j++) for (let i = 0; i < nx; i++) { const q = on.put(on.put(o.set(...col[i][j]), 0.013), (j > 0 && j < 7 ? 0.019 : 0.014) + 0.003 * Math.sin(i * 1.9 + j * 0.8)); P.push(q.x, q.y, q.z); U.push(i / (nx - 1), j / (rows - 1)); if (i && j) { const a = j * nx + i; I.push(a - nx - 1, a - nx, a, a - nx - 1, a, a - 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: 0.95, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = false; made.push(on.cling(m));
}

// young: how much of the old shape to take off again; whoever is not old has little to give, more makes a caricature
// cast: who; wear(person) in a cast entry makes what that person carries, { update(n, dt), dispose() }; wearing(person, turn): the same in pieces
export async function createFamily({ cast = FAMILY, scene, camera, surface, world, player, adopt, quality, labels, turn, prepare }) {
  const list = [], v = new THREE.Vector3(), q = new THREE.Quaternion(), a = new THREE.Quaternion(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), box = new THREE.Box3(), hit = new THREE.Vector3(), off = new AbortController(), taps = new Map(), sparing = createSparing(camera); let nav = null, near = null;
  for (const d of cast) {
    const key = pool.key('family', d.id, d.who, d.young, quality), had = pool.take(key), { person } = had || await makePerson('blend', { ...d.who, quality, turn }, false); if (had) pool.fresh(person); else { await turn?.(true); await (await person.faced()).age(...(d.who.age === 'old' ? [-d.young] : [-0.22 * d.young, 0.042])); await turn?.(true); await measure(person, turn); await turn?.(true); attach(person, { ground: land.at, age: d.who.age }); await turn?.(true); } const def = { ...d }, o = person.object, shadow = had?.shadow || createBlobShadow(), own = had?.own || (d.wearing && turn ? await d.wearing(person, turn) : d.wear ? d.wear(person) : belongings(d.id, person)); if (!had) { wornAsMade(person); await turn?.(true); } if (own.mug) own.mug.visible = false; if (own.tub) own.tub.visible = false;
    o.position.set(def.x, land.at(def.x, def.z), def.z); o.rotation.y = def.yaw; o.userData.dynamic = true; o.name = 'family'; o.userData.who = d.id; adopt(o); if (had) { person.move.snap(); shadow.visible = true; } else if (prepare) { o.visible = false; await prepare(o); await prepare(shadow); o.visible = true; } scene.add(o, shadow);
    const tag = document.createElement('div'); tag.className = 'npc-tag'; tag.textContent = d.label; tag.hidden = true; labels.append(tag);
    list.push({ kin: key, id: d.id, def, person, o, shadow, own, tag, label: d.label, stare: 0, solid: false, rect: null, path: [], pace: 1, speed: 0, here: true, gaze: null, mouth: null, lids: null, still: false, bend: 0, bent: 0, carry: false, held: 0, floor: false, low: 0, come: prepare ? 0 : 1 });
  }
  const clear = n => { n.solid = false; if (n.rect) n.rect.x = n.rect.z = 999; }, settle = n => { if (n.still || !n.here) return; if (Math.hypot(player.pos.x - n.def.x, player.pos.z - n.def.z) > HALF * 1.5 + world.radius) { n.rect ||= world.add({ x: 999, z: 999, hw: HALF, hd: HALF, s: 0, c: 1, tag: 'npc' }); n.rect.x = n.def.x; n.rect.z = n.def.z; n.solid = true; } };
  function pick(x, y) { const r = surface.getBoundingClientRect(); ndc.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2); ray.setFromCamera(ndc, camera); let best = null, d0 = 9; for (const n of list) { if (!n.here) continue; const y0 = n.o.position.y; box.min.set(n.def.x - 0.34, y0, n.def.z - 0.34); box.max.set(n.def.x + 0.34, y0 + (n.still ? 1.2 : 1.85), n.def.z + 0.34); const d = ray.ray.intersectBox(box, hit) ? hit.distanceTo(ray.ray.origin) : Infinity; if (d < d0) { d0 = d; best = n; } } return best; }
  surface.addEventListener('pointerdown', e => taps.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() }), { signal: off.signal }); surface.addEventListener('pointercancel', e => taps.delete(e.pointerId), { signal: off.signal });
  surface.addEventListener('pointerup', e => { const t = taps.get(e.pointerId); taps.delete(e.pointerId); if (!t || performance.now() - t.t > 350 || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 12) return; const n = pick(e.clientX, e.clientY); if (n && !api.quiet && !api.busy?.(e)) { api.stare(n); api.onTap?.(n); } }, { signal: off.signal });

  // the way round walls and furniture, without counting themselves as furniture
  const maps = () => { const was = list.map(n => n.rect && [n.rect.x, n.rect.z]); for (const n of list) if (n.rect) n.rect.x = n.rect.z = 999; if (!nav) { const b = boundsOf(world); nav = createNav({ world, ...b }); } nav.ready(); list.forEach((n, i) => { if (was[i]) [n.rect.x, n.rect.z] = was[i]; }); return nav; };
  const api = {
    list, pick, quiet: false, onTap: null, busy: null, of: id => list.find(n => n.id === id),
    stare(n) { if (near && near !== n) near.stare = 0; near = n; n.stare = STARE; },
    // to a point, or as near as there is room; answers how it went. yaw: to face at the end
    walk(n, x, z, { yaw = null, pace = 1 } = {}) { const m = maps(), s = m.path(n.def.x, n.def.z, x, z, R); if (!s.path?.length) return null; api.go(n, s.path.slice(1), { yaw, pace }); const e = n.path.at(-1) || [n.def.x, n.def.z]; return { x: e[0], z: e[1], reached: !!s.reached, metres: n.path.reduce((l, p, i) => l + Math.hypot(p[0] - (i ? n.path[i - 1][0] : n.def.x), p[1] - (i ? n.path[i - 1][1] : n.def.z)), 0) }; },
    free(x, z, r = R) { return maps().nearestFree(x, z, r) || { x, z }; }, sees(x0, z0, x1, z1, skip) { return maps().sees(x0, z0, x1, z1, skip); }, way(x0, z0, x1, z1) { return maps().path(x0, z0, x1, z1, 0.25); },
    go(n, path, { pace = 1, yaw = null } = {}) { n.path = path.map(p => [...p]); n.pace = pace; if (yaw !== null) n.def.yaw = yaw; if (n.still) api.pose(n, 'stand'); clear(n); },
    place(n, x, z, yaw) { n.path = []; n.speed = 0; n.def.x = x; n.def.z = z; if (yaw !== undefined && yaw !== null) n.def.yaw = n.o.rotation.y = yaw; clear(n); api.show(n, true); n.o.position.set(x, land.at(x, z), z); n.person.move.snap(); },
    show(n, on) { if (on && !n.here) n.person.move.snap(); n.here = on; n.o.visible = on; n.shadow.visible = on && !n.still; n.come = on ? 1 : 0; n.person.setOpacity(on ? 1 : 0); if (!on) n.tag.hidden = true; clear(n); },
    pose(n, name, opts, now) { n.still = name === 'sit' || name === 'lie'; n.floor = !!opts?.floor; if (n.own.tub && !n.still) n.own.tub.visible = false; if (opts) { opts = { ...opts }; delete opts.floor; } n.person.setPose(name, opts, now); n.shadow.visible = n.here && !n.still; clear(n); },
    bodies: () => list.filter(n => n.here).map(n => ({ x: n.def.x, z: n.def.z, r: 0.3 })),
    dispose() { off.abort(); for (const n of list) { n.tag.remove(); n.o.removeFromParent(); n.shadow.removeFromParent(); if (n.rect) world.remove(n.rect); pool.put(n.kin, { person: n.person, shadow: n.shadow, own: n.own }, () => { n.own.dispose(); n.shadow.material.map?.dispose(); n.shadow.material.dispose(); n.shadow.geometry.dispose(); n.person.dispose(); }); } list.length = 0; },
    update(dt) {
      sparing.begin(); for (const n of list) {
        if (!n.here) continue; if (n.come < 1) { n.come = Math.min(1, n.come + dt * 1.8); n.person.setOpacity(n.come); }
        const m = n.person.move; let left = dt * n.pace * m.pull; n.speed = 0;
        // nobody walks through the hero: they wait, or go round after a moment
        if (n.path.length) { const [px, pz] = n.path[0], dx = player.pos.x - n.def.x, dz = player.pos.z - n.def.z, d = Math.hypot(dx, dz), l = Math.hypot(px - n.def.x, pz - n.def.z) || 1; if (d < 0.62 && (dx * (px - n.def.x) + dz * (pz - n.def.z)) / (d * l || 1) > 0.35) { left = 0; n.wait = (n.wait || 0) + dt; if (n.wait > 1.6) { n.wait = 0; const s = Math.sign(dx * (pz - n.def.z) - dz * (px - n.def.x)) || 1, p = api.free(n.def.x + s * -(pz - n.def.z) / l * -0.75, n.def.z + s * (px - n.def.x) / l * -0.75); n.path.unshift([p.x, p.z]); n.pass = 1.2; } } else n.wait = 0; if (n.pass > 0) { n.pass -= dt; left = dt * n.pace; } }
        while (n.path.length && left > 0) { const [px, pz] = n.path[0], dx = px - n.def.x, dz = pz - n.def.z, d = Math.hypot(dx, dz), k = Math.min(1, left / (d || 1)); if (d > 0.01) n.heading = Math.atan2(dx, dz); n.def.x += dx * k; n.def.z += dz * k; n.speed = n.pace; left -= d; if (k === 1) n.path.shift(); }
        const walking = n.speed > 0 || n.path.length > 0 && !n.wait; n.o.position.set(n.def.x, land.at(n.def.x, n.def.z), n.def.z); n.shadow.position.set(n.def.x, n.o.position.y + 0.014, n.def.z); if (!n.solid && !walking) settle(n); n.stare = Math.max(0, n.stare - dt);
        const want = m.rising ? n.o.rotation.y : walking ? n.heading ?? n.o.rotation.y : n.still ? n.def.yaw : n.stare > 0 && !n.bend ? Math.atan2(player.pos.x - n.def.x, player.pos.z - n.def.z) : typeof n.def.yaw === 'function' ? n.def.yaw() : n.def.yaw, d = wrap(want - n.o.rotation.y); n.o.rotation.y += Math.sign(d) * Math.min(Math.abs(d) * (1 - Math.exp(-dt * 5)), dt * 3);
        const step = sparing.due(n, dt, !walking && Math.abs(d) < 0.02 && !m.busy && !n.gaze && !n.mouth, api.quiet); if (step) {
        const gaze = n.gaze?.(); n.person.look(gaze || (n.stare > 0 ? v.copy(camera.position).setY(Math.min(camera.position.y, n.o.position.y + 1.75)) : null)); n.person.update(step, n.speed); const lids = n.lids?.(); n.person.mouth(n.mouth?.() || 0); if (lids) n.person.lids?.(lids);
        // stooping over something, and an arm that holds a mug
        const B = n.person.rig.B; n.bent += (n.bend - n.bent) * (1 - Math.exp(-step * 4)); n.held += ((n.carry ? 1 : 0) - n.held) * (1 - Math.exp(-step * 5));
        if (n.bent > 0.01) { const w = Math.sin(performance.now() * 0.006); B.spine_01.quaternion.multiply(q.setFromAxisAngle(X, n.bent * 0.45)); B.spine_03.quaternion.multiply(q.setFromAxisAngle(X, n.bent * 0.4)); for (const [s, g] of [['l', 1], ['r', -1]]) { B['upperarm_' + s].quaternion.slerp(a.setFromAxisAngle(X, -0.95 + w * 0.14 * g), n.bent); B['lowerarm_' + s].quaternion.slerp(a.setFromAxisAngle(X, -0.35 + w * 0.12), n.bent); } }
        // on the ground: forearms on the knees, hands hanging
        n.low += ((n.floor && !m.busy ? 1 : 0) - n.low) * (1 - Math.exp(-step * 3)); if (n.low > 0.01) for (const [s, g] of [['l', 1], ['r', -1]]) { B['upperarm_' + s].quaternion.slerp(a.setFromAxisAngle(X, -0.92).premultiply(q.setFromAxisAngle(Z, g * -0.02)), n.low); B['lowerarm_' + s].quaternion.slerp(a.setFromAxisAngle(X, -0.42).multiply(q.setFromAxisAngle(Y, -g * 0.5)), n.low); B['hand_' + s].quaternion.slerp(a.setFromAxisAngle(X, 0.35), n.low); }
        const mug = n.own.mug; if (mug) { mug.visible = n.held > 0.3; if (n.held > 0.01) { B.upperarm_r.quaternion.slerp(a.setFromAxisAngle(X, -0.38).multiply(q.setFromAxisAngle(Z, -0.06)), n.held); B.lowerarm_r.quaternion.slerp(a.setFromAxisAngle(X, -1.12).multiply(q.setFromAxisAngle(Y, 0.35)), n.held); for (const f of ['index', 'middle', 'ring', 'pinky']) B[f + '_01_r'].quaternion.slerp(a.setFromAxisAngle(Z, 0.95), n.held); B.hand_r.updateWorldMatrix(true, false); B.middle_01_r.updateWorldMatrix(true, false); v.setFromMatrixPosition(B.middle_01_r.matrixWorld); n.o.worldToLocal(v); mug.position.set(v.x + 0.045, v.y - 0.04, v.z + 0.02); } }
        n.own.update?.(n, step); limitArms(B); }
        n.shadow.position.set(m.x, land.at(m.x, m.z) + 0.014, m.z); n.tag.hidden = !(n.stare > 0) || api.quiet; if (!n.tag.hidden) { v.set(n.def.x, n.o.position.y + (n.still ? 1.35 : 1.92), n.def.z).project(camera); n.tag.hidden = v.z > 1 || Math.abs(v.x) > 1.1; n.tag.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2 * surface.clientWidth).toFixed(1)}px,${Math.max(30, (1 - v.y) / 2 * surface.clientHeight).toFixed(1)}px)`; }
      }
    },
  };
  return api;
}
