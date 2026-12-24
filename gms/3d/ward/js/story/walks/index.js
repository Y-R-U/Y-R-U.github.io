// The third chapter: the bush, somebody who has seen everything, Thursday, the park, a morning. When each scene begins and what its steps do; the words are in lines.json.
// Fetched once the chapter before is over. K: what ../index.js lends, the same as for ../home/index.js, and home(), stage(), wild()
import * as THREE from 'three';
import { SCENES, ORDER, BUSH, ROAD } from './scenes.js';
import { createLife } from '../home/life.js';
import { turned } from '../../people/limits.js';
import { land } from '../../engine/land.js';
import { KINDS } from '../../twin/kinds.js';
const PESTER = ['p_0', 'p_1', 'p_2'], PI = Math.PI, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), far = (a, x, z) => Math.hypot(a.x - x, a.z - z), RING = { x: -14, z: -12 }, LAWN = { x: 0, z: -1.5 }, WINDOW = [0.45, -3.55];
// thoughts on the way to the bridge: where, how near, once
const THOUGHTS = [['t_smell', 4], ['t_branch', 12.5], ['t_left', 20]];
// where Marjorie is found on other days: x, z, what she faces, and which lines go with it
const HAUNTS = [[-6.4, -8.9, -14, -12, 'any'], [-9.4, 12.2, 0, 4, 'any'], [-2.2, 9.4, 0.3, 3, 'creek'], [25.2, -20.6, 30, -24, 'lookout'], [23.4, 13.6, 26, 15, 'any']];

export async function createWalks(K) {
  const { rec, D, game, player, rig, ops, sound } = K, F = new THREE.Vector3(), V = new THREE.Vector3(), L = await fetch(new URL('./lines.json', import.meta.url)).then(r => r.json()); K.learn(L, 'walks');
  const done = rec.done, life = createLife(Object.entries(L.scenes.marjorie).map(([id, l]) => ({ id, ...l })), rec.said ||= {}); for (const k of ['mumdaily', 'daddaily']) K.home().lines.push(...Object.entries(L.scenes[k]).map(([id, l]) => ({ id, ...l })));
  let stage = null, cast = null, offs = [], t = 0, tick = 0, ready = false, making = null, trial = null, soon = 0, mute = null, sitting = false, props = {}, hand = null, busyTill = 0;
  const at = () => stage?.place.id, hero = () => player.pos, clock = () => D.clock, beat = () => rec.how === 'won' && !!done.old, next = () => at() === 'bush' ? BUSH.find(s => !done[s] && (s !== 'stranger' || beat())) : ROAD.find(s => !done[s]), bear = () => K.wild()?.bear, folk = () => stage?.folk, merv = () => folk()?.gardener, M = () => merv()?.of('gardener'), marj = () => cast?.of('stranger'), keeper = () => game.fight.keeper;
  const family = () => K.home().family, watch = () => K.eye(), feel = (n, mood) => { if (n) { n.mood = mood; n.person.face?.feel(mood); } }, toward = n => Math.atan2(hero().x - n.def.x, hero().z - n.def.z);
  const RINGED = { how: () => at() === 'park' ? rec.how2 : rec.how, told: () => rec.tone.thursday, merv: () => rec.tone.merv, did: null };
  const holds = name => { if (name === 'ready') return game.challenger; const [a, b] = name.split(':'); if (!b) return undefined; if (a === 'works') return !!D.places.park && !!D.places.road === (b === 'seen'); if (a === 'did') return b === 'headlock' ? !!done.bin && rec.how2 !== 'passed' : !!done[b === 'track' ? 'bridge' : b]; return a in RINGED ? RINGED[a]() === b : undefined; };
  const cough = async o => { const f = K.stageFor(stage); f.adopt(o); o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = false; }); o.userData.dynamic = true; await f.prepare?.(o); return o; };
  const mesh = (g, color, roughness = 0.8, more = {}) => new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness, ...more })), lathe = (p, n = 18) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n);

  // ---- things people hold: k 0..1 how far the arm is up, whose hand
  const X = new THREE.Vector3(1, 0, 0), Yy = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), a = new THREE.Quaternion();
  function carry(p, dt) {
    const n = p.of(); p.k += ((p.on ? 1 : 0) - p.k) * (1 - Math.exp(-dt * 5)); p.object.visible = !!n?.here && p.k > 0.3; if (!n || p.k < 0.01) return; const B = n.person.rig.B, o = n.o;
    B.upperarm_r.quaternion.slerp(a.setFromAxisAngle(X, p.up).multiply(q.setFromAxisAngle(Yy, p.inn)), p.k); B.lowerarm_r.quaternion.slerp(a.setFromAxisAngle(X, p.low).multiply(q.setFromAxisAngle(Yy, 0.35)), p.k); for (const f of ['index', 'middle', 'ring', 'pinky']) B[f + '_01_r'].quaternion.slerp(a.setFromAxisAngle(Z, 0.7), p.k);
    B.middle_01_r.updateWorldMatrix(true, false); V.setFromMatrixPosition(B.middle_01_r.matrixWorld); o.worldToLocal(V); p.object.position.set(V.x + p.off[0], V.y + p.off[1], V.z + p.off[2]);
  }
  async function give(name, of, build, { up = -0.45, low = -1.2, inn = 0.06, off = [0.02, 0.03, 0.03] } = {}) { if (props[name]) { props[name].on = true; return; } const s = stage, object = build(), p = props[name] = { object, of, up, low, inn, off, k: 0, on: true }; object.visible = false; await cough(object); if (stage !== s) return; of().o.add(object); }
  const sandwich = () => { const g = new THREE.Group(), half = new THREE.Shape([[-0.055, -0.03], [0.055, -0.03], [0, 0.04]].map(p => new THREE.Vector2(...p))), slab = (y, h, color, k = 1) => { const m = mesh(new THREE.ExtrudeGeometry(half, { depth: h, bevelEnabled: false }).rotateX(-PI / 2).scale(k, 1, k), color, 0.95); m.position.y = y; return m; }; for (const s of [-1, 1]) { const h = new THREE.Group(); h.add(slab(0, 0.013, '#e6c48e'), slab(0.013, 0.012, '#f1d95c', 0.95), slab(0.022, 0.004, '#7fa14a', 1.05), slab(0.026, 0.013, '#e6c48e')); h.position.set(s * 0.03, 0, 0); h.rotation.y = s < 0 ? 0 : PI; h.name = s < 0 ? 'good' : 'other'; g.add(h); } return g; };
  const toast = () => { const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(-0.05, -0.05); s.lineTo(0.05, -0.05); s.lineTo(0.05, 0.03); s.quadraticCurveTo(0.055, 0.055, 0.025, 0.055); s.lineTo(-0.025, 0.055); s.quadraticCurveTo(-0.055, 0.055, -0.05, 0.03); g.add(mesh(lathe([[0, 0], [0.06, 0], [0.098, 0.012], [0.099, 0.015], [0.06, 0.005], [0, 0.005]], 26), '#eef1f0', 0.3)); for (const [y, r, c] of [[0.008, 0.2, '#b9772f'], [0.022, -0.5, '#8a4f1e']]) { const m = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }).rotateX(-PI / 2), '#d9a765', 0.95), k = mesh(new THREE.ShapeGeometry(s).rotateX(-PI / 2).scale(0.92, 1, 0.92).translate(0, 0.0125, 0), y > 0.01 ? '#1d120c' : c, 0.95); m.add(k); m.position.set(y * 0.6, y, 0); m.rotation.y = r; g.add(m); } return g; };
  const acorn = () => { const g = new THREE.Group(); g.add(mesh(lathe([[0, -0.021], [0.003, -0.020], [0.0088, -0.013], [0.0112, -0.002], [0.0106, 0.006]], 20), '#a5682c', 0.32), mesh(lathe([[0.0106, 0.004], [0.0138, 0.005], [0.0142, 0.010], [0.010, 0.0165], [0.0028, 0.0185], [0.0022, 0.026], [0, 0.027]], 20), '#5d3d22', 0.95)); g.rotation.set(0.35, 0, 1.25); const w = new THREE.Group(); w.add(g); return w; };
  // a leaf of a colour no tree here has
  const leaf = () => { const n = 10, p = [], idx = [], c = []; for (let i = 0; i <= n; i++) { const k = i / n, w = 0.017 * Math.sin(PI * k ** 0.8) * (1 + 0.14 * Math.sin(k * 40)); for (const s of [-1, 0, 1]) { p.push(s * w, 0.006 * Math.sin(k * 3) + Math.abs(s) * 0.004, (k - 0.5) * 0.085); const e = s ? 1 : 1.7; c.push(0.24 * e, 0.09 * e, 0.42 * e); } if (i) { const b = i * 3; idx.push(b - 3, b, b - 2, b - 2, b, b + 1, b - 2, b + 1, b - 1, b - 1, b + 1, b + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); const w = new THREE.Group(); w.add(mesh(g, '#ffffff', 0.55, { vertexColors: true, side: THREE.DoubleSide })); return w; };

  // ---- the hero's own hand, for one morning
  const S = new THREE.Vector3(), E = new THREE.Vector3(), W = new THREE.Vector3(), N = new THREE.Vector3(), G = new THREE.Vector3(), pq = new THREE.Quaternion();
  const swing = (b, from, to) => { q.setFromUnitVectors(from.normalize(), to.normalize()); b.parent.getWorldQuaternion(pq); b.getWorldQuaternion(a); a.premultiply(q).premultiply(pq.invert()); b.quaternion.copy(a); b.updateWorldMatrix(false, true); };
  function showHand(dt, camera) {
    const p = player.character; if (!p?.rig?.B) return; hand.k += ((hand.on ? 1 : 0) - hand.k) * (1 - Math.exp(-dt * (hand.on ? 2.2 : 4))); hand.t += dt; const k = hand.k, B = p.rig.B, o = p.object; if (!hand.on && k < 0.03) { hand.object.removeFromParent(); p.meshes[1].visible = true; hand = null; return; }
    p.setOpacity(1); p.meshes[1].visible = false; const s = Math.sin(rig.yaw), c = Math.cos(rig.yaw); o.position.set(hero().x + s * 0.13, o.position.y, hero().z + c * 0.13); o.rotation.set(0, rig.yaw + PI, 0); o.updateMatrixWorld(true);
    // from the pocket up into the light
    (hand.sleeve ? G.set(camera.aspect > 1 ? 0.02 : -0.01, camera.aspect > 1 ? -0.055 : -0.10, -0.40) : G.set(0.055, camera.aspect > 1 ? -0.15 : -0.225, camera.aspect > 1 ? -0.42 : -0.40)).applyQuaternion(camera.quaternion).add(camera.position); N.set(hero().x + c * 0.2 - s * 0.05, camera.position.y - 0.78, hero().z - s * 0.2 - c * 0.05); G.lerpVectors(N, G, k * k * (3 - 2 * k));
    const up = B.upperarm_r, lo = B.lowerarm_r, end = B.hand_r; S.setFromMatrixPosition(up.matrixWorld); E.setFromMatrixPosition(lo.matrixWorld); W.setFromMatrixPosition(end.matrixWorld); const l1 = S.distanceTo(E), l2 = E.distanceTo(W); N.copy(G).sub(S); const d = Math.min(N.length(), (l1 + l2) * 0.99), h = (l1 * l1 - l2 * l2 + d * d) / (2 * d), r = Math.sqrt(Math.max(0, l1 * l1 - h * h)); N.normalize(); const pole = new THREE.Vector3(c * 0.8, -1, -s * 0.8); pole.addScaledVector(N, -pole.dot(N)).normalize(); const el = S.clone().addScaledVector(N, h).addScaledVector(pole, r);
    swing(up, E.clone().sub(S), el.clone().sub(S)); E.setFromMatrixPosition(lo.matrixWorld); W.setFromMatrixPosition(end.matrixWorld); swing(lo, W.sub(E), G.clone().sub(E));
    // palm up, fingers away from the eye and a little closed
    const f = (hand.sleeve ? new THREE.Vector3(-0.75, 0.55, -0.6) : new THREE.Vector3(-0.35, 0.12, -1)).applyQuaternion(camera.quaternion).normalize(), n = new THREE.Vector3(0.05, 1, 0.42).applyQuaternion(camera.quaternion); n.addScaledVector(f, -n.dot(f)).normalize(); const rest = hand.rest ||= (() => { const l = b => b.position.clone(), F0 = l(B.middle_01_r).normalize(), side = l(B.index_01_r).sub(l(B.pinky_01_r)).normalize(), N0 = new THREE.Vector3().crossVectors(side, F0).normalize(); return new THREE.Matrix4().makeBasis(F0, N0, new THREE.Vector3().crossVectors(F0, N0)); })();
    const want = new THREE.Matrix4().makeBasis(f, n, new THREE.Vector3().crossVectors(f, n)).multiply(rest.clone().transpose()); a.setFromRotationMatrix(want); end.parent.getWorldQuaternion(pq); end.quaternion.slerp(pq.invert().multiply(a), Math.min(1, k * 1.3)); const curl = 0.32 + 0.9 * (1 - k); for (const g of ['index', 'middle', 'ring', 'pinky']) B[g + '_01_r'].quaternion.setFromAxisAngle(Z, curl * (g === 'index' ? 0.8 : 1)); end.updateWorldMatrix(true, true);
    W.setFromMatrixPosition(B.middle_01_r.matrixWorld); E.setFromMatrixPosition(end.matrixWorld); hand.object.position.lerpVectors(E, W, 0.72).addScaledVector(n, 0.029); hand.object.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(n, f).negate(), n, f)); hand.object.visible = k > 0.25; hand.object.updateMatrixWorld(true);
  }

  // ---- what the steps do
  const free = (x, z, r = 0.24) => (family() || cast || merv())?.free(x, z, r) || { x, z };
  // whether something leafy or tall stands between two points, or somebody would stand in it
  const tall = e => e.step < 2 && (KINDS[e.kind]?.h || 0) > 0.85, hidden = (ax, az, bx, bz, r = 0.95) => stage.twin.sim.list().some(e => { if (Math.abs(e.x - ax) > 14 || Math.abs(e.z - az) > 14 || !tall(e)) return false; const dx = bx - ax, dz = bz - az, k = Math.max(0, Math.min(1, ((e.x - ax) * dx + (e.z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * k - e.x, az + dz * k - e.z) < r; });
  // a place to come from: some metres off, to one side of what the hero looks at, with a way from there
  function aside() { const p = hero(); let best = null; for (let i = 0; i < 28; i++) { const y = rig.yaw + i / 28 * 2 * PI, d = 8.2, x = p.x - Math.sin(y) * d, z = p.z - Math.cos(y) * d; if (!stage.world.free(x, z)) continue; const w = cast.way(p.x, p.z, x, z), off = Math.abs(wrap(y - rig.yaw)); if (!w.reached || w.path.length > 9) continue; const s = Math.abs(off - 1.35) + (hidden(p.x + (x - p.x) * 0.7, p.z + (z - p.z) * 0.7, p.x, p.z) ? 1.5 : 0) + (bear() ? Math.max(0, 1 - Math.abs(wrap(Math.atan2(x - p.x, z - p.z) - Math.atan2(bear().pos.x - p.x, bear().pos.z - p.z)))) : 0); if (!best || s < best[0]) best = [s, x, z]; } return best ? { x: best[1], z: best[2] } : free(p.x + 6, p.z + 2); }
  function front(d = 1.6) { const p = hero(); for (const [k, r] of [[0, d], [0.5, d], [-0.5, d], [0.9, d], [-0.9, d], [0, d + 0.5], [1.5, d], [-1.5, d], [2.2, d], [-2.2, d]]) { const x = p.x - Math.sin(rig.yaw + k) * r, z = p.z - Math.cos(rig.yaw + k) * r; if (stage.world.free(x, z) && !(at() === 'bush' && hidden(p.x, p.z, x, z))) return { x, z }; } return free(p.x - Math.sin(rig.yaw) * d, p.z - Math.cos(rig.yaw) * d); }
  let facing = null; // Merv only knows numbers for a direction, so he is turned from update()
  const come = (crew, n, d, pace) => { const own = n === M(); if (own) facing = n; n.gaze = watch; n.def.yaw = own ? toward(n) : () => toward(n); if (far(hero(), n.def.x, n.def.z) < d + 0.8 && far(hero(), n.def.x, n.def.z) > 0.9) { n.path = []; return; } const s = front(d); crew.walk(n, s.x, s.z, { yaw: own ? toward(n) : () => toward(n), pace }); };
  const DO = {
    // out of the trees, over the track and gone
    bearThere() { const b = bear(); if (!b) return; b.put(-1.5, -4.4, PI / 2); b.flee(); }, bearRuns() { const b = bear(); if (!b) return; sound.play('step', K.pan(b.pos)); },
    oldWakes() { const k = keeper(); if (!k) return; k.talk(true); const p = hero(), x = p.x - k.mob.x, z = p.z - k.mob.z, d = Math.hypot(x, z) || 1, back = Math.max(0, 5.6 - d); player.push(x / d * back, z / d * back); }, oldSleeps() { keeper()?.talk(false); }, breathes() { const k = keeper(); if (k) sound.play('breath', K.pan(k.mob)); }, turnsAway() { DO.breathes(); keeper()?.talk('away'); },
    bearOff() { const b = bear(); if (!b) return; sitting = false; if (b.state !== 'flee') { if (far(b.pos, RING.x, RING.z) > 9 && far(b.pos, hero().x, hero().z) > 12) b.put(RING.x + 2.2, RING.z + 0.6, 0.6); b.flee(); } sound.play('step', K.pan(b.pos)); },
    alone() { game.fight.mobs?.clear(); for (const m of K.cast()) stage.twin.veil(m.twin, false); },
    rustle() { sound.play('scratch', K.pan(marj().def)); }, marjRuns() { const n = marj(); n.come = 1; n.person.setOpacity(1); n.o.visible = true; n.label = 'A stranger'; feel(n, 'wild'); come(cast, n, 1.75, 1.9); }, named() { rec.named = 1; const n = marj(); n.label = n.tag.textContent = 'Marjorie'; },
    marjHere() { const n = marj(); DO.named(); feel(n, 'wild'); if (!n.here || far(hero(), n.def.x, n.def.z) > 3) { const s = front(1.75); cast.place(n, s.x, s.z, Math.atan2(hero().x - s.x, hero().z - s.z)); } n.gaze = watch; n.def.yaw = () => toward(n); },
    marjGoes() { const n = marj(), p = hero(); let s = null; for (const h of HAUNTS) { const d = far(p, h[0], h[1]); if (d > 6 && (!s || d < far(p, s[0], s[1]))) s = h; } n.haunt = s; n.gaze = null; cast.walk(n, s[0], s[1], { yaw: () => toward(n), pace: 1.5 }); },
    pour() { sound.play('pour', K.pan(marj().def)); }, takeCup() { if (!player.character?.rig?.B) return; const o = new THREE.Group(), c = new THREE.Group(); c.add(mesh(lathe([[0, 0], [0.026, 0], [0.034, 0.055], [0.031, 0.055], [0.027, 0.046], [0, 0.046]]), '#d9d2c0', 0.45, { side: THREE.DoubleSide }), mesh(new THREE.CircleGeometry(0.029, 18).rotateX(-PI / 2).translate(0, 0.047, 0), '#8a5226', 0.2)); c.position.y = -0.012; o.add(c); cough(o); stage.scene.add(o); hand = { object: o, k: 0, t: 0, on: true }; rig.pitch = Math.max(rig.pitch, -0.3); }, cupBack() { if (hand) hand.on = false; },
    ninaNear() { const n = K.who('nurse'); const c = K.crew(), p = hero(); c.pose(n, 'stand'); const s = front(1.7); c.place(n, s.x, s.z, Math.atan2(p.x - s.x, p.z - s.z)); n.gaze = K.eye; K.faces([n]); }, async ninaGoes() { const n = K.who('nurse'), nav = await K.nav(), r = nav.path(n.def.x, n.def.z, 1.9, 3.15, 0.2).path; n.gaze = null; if (r?.length) K.crew().go(n, r.slice(1), { pace: 1.2, yaw: 2.6 }); },
    atWindow() { const n = K.who('doctor'); n.gaze = K.eye; n.def.yaw = Math.atan2(hero().x - n.def.x, hero().z - n.def.z); if (far(hero(), n.def.x, n.def.z) > 2.6) { player.teleport(-0.95, -2.9); rig.yaw = Math.atan2(-0.95 - n.def.x, -2.9 - n.def.z); } },
    async toast() { const n = K.who('nurse'), c = K.crew(); await give('toast', () => K.who('nurse'), toast, { up: -0.62, low: -0.95, inn: 0.42, off: [0.05, 0.02, 0.05] }); const d = K.who('doctor'), p = hero(); let s = null; for (const k of [0.75, -0.75, 1.05, -1.05, 1.5, -1.5]) { const y = Math.atan2(p.x - d.def.x, p.z - d.def.z) + k, x = p.x - Math.sin(y) * 1.5, z = p.z - Math.cos(y) * 1.5; if (stage.world.free(x, z)) { s = { x, z }; break; } } s ||= front(1.6); const nav = await K.nav(), from = nav.nearestFree?.(s.x + 1.2, s.z + 2.6, 0.2) || { x: s.x, z: s.z + 2.6 }; c.place(n, from.x, from.z, Math.atan2(p.x - from.x, p.z - from.z)); n.gaze = K.eye; const r = nav.path(from.x, from.z, s.x, s.z, 0.2).path; c.go(n, r?.length ? r.slice(1) : [[s.x, s.z]], { pace: 1.2, yaw: Math.atan2(p.x - s.x, p.z - s.z) }); feel(n, 'smile'); },
    ninaDone() { for (const id of ['nurse', 'doctor']) K.who(id).gaze = null; const p = props.toast; setTimeout(() => { if (p) p.on = false; }, 9000); },
    dadBeside() { const d = family().of('dad'), m = family().of('mum'); d.gaze = watch; d.def.yaw = () => toward(d); const p = hero(), y = Math.atan2(m.def.x - p.x, m.def.z - p.z); const side = Math.sin(Math.atan2(d.def.x - p.x, d.def.z - p.z) - y) < 0 ? -1 : 1; /* the side he is on, or he walks between her and the hero */ for (const j of [0.6, 0.9, 1.3, -0.6, -0.9, -1.3]) { const k = j * side, x = p.x + Math.sin(y + k) * 2.1, z = p.z + Math.cos(y + k) * 2.1; if (stage.world.free(x, z) && stage.place.roomAt(x, z) === stage.place.roomAt(p.x, p.z)) { family().walk(d, x, z, { yaw: () => toward(d), pace: 1.2 }); return; } } },
    mervStops() { const n = M(); hush(true); merv().skip(); come(merv(), n, 1.9, 1.2); K.faces([n]).then(() => feel(n, n.mood || 'dry')); }, mervComes() { const n = M(); hush(true); merv().skip(); if (far(hero(), n.def.x, n.def.z) > 9) { const p = hero(); let s = null; for (const k of [1.2, -1.2, 1.7, -1.7, 0.7]) { const x = p.x - Math.sin(rig.yaw + k) * 6.5, z = p.z - Math.cos(rig.yaw + k) * 6.5; if (stage.world.free(x, z)) { s = { x, z }; break; } } if (s) merv().place(n, s.x, s.z, Math.atan2(p.x - s.x, p.z - s.z)); } come(merv(), n, 1.9, 1.35); K.faces([n]).then(() => feel(n, 'dry')); return give('lunch', M, sandwich).then(() => { props.lunch.object.getObjectByName('good').visible = false; }); },
    async lunch() { await give('lunch', M, sandwich); }, robbed() { const n = M(), p = n.def, y = Math.atan2(hero().x - p.x, hero().z - p.z); n.gaze = () => F.copy(thief()); folk().thief({ x: p.x + Math.sin(y + 1.1) * 1.0 + Math.sin(rig.yaw) * 3.2, z: p.z + Math.cos(y + 1.1) * 1.0 + Math.cos(rig.yaw) * 3.2 }, rig.yaw); },
    half() { props.lunch.object.getObjectByName('good').visible = false; sound.play('scratch', 0); M().gaze = () => F.copy(thief()); }, half2() { M().gaze = watch; props.lunch.on = false; },
    mervGoes() { const n = M(); facing = null; n.gaze = null; n.def.yaw = n.o.rotation.y; if (props.lunch) props.lunch.on = false; hush(false); merv().quiet = false; merv().skip(); },
    overnight() { ops.lids([0, 0]); const b = stage.place.spawns.bed; player.teleport(b.x, b.z); player.face(b.yaw); rig.yaw = b.yaw; rig.pitch = -0.05; if (game.view && rig.view !== 'first') game.view('first'); game.fight.fill?.(); for (const n of family().list) { n.job = null; n.bend = 0; } }, croaks() { sound.play('croak', -0.55); }, mumWakes() { const m = family().of('mum'); family().place(m, -0.9, -7.6, -PI / 2); feel(m, 'soft'); come(family(), m, 1.6, 1.15); },
    async sleeps() { const s = stage.place.spawns.bed; player.teleport(s.x, s.z); player.face(s.yaw); rig.yaw = s.yaw; rig.pitch = -0.1; if (game.view && rig.view !== 'first') game.view('first'); const o = game.record.kept?.acorn ? acorn() : leaf(); o.visible = false; await cough(o); props.found = { object: o, plain: true }; },
    pocket() { const o = props.found?.object; if (!o || !player.character?.rig?.B) return; stage.scene.add(o); hand = { object: o, k: 0, t: 0, on: true }; sound.play('sheets'); rig.pitch = Math.max(rig.pitch, -0.5); }, back() { if (hand) hand.on = false; },
  };
  // he stands where one can see him, not under the hero's nose, takes one look and is off (bearOff)
  function clearOf(yes) { const b = bear(); if (!b || !yes && b.state !== 'flee') return; const l = [[-9.6, -9.9], [-7.2, -8.6], [-4.4, -6.1]], c = l.find(q => far(hero(), q[0], q[1]) > 3.4) || l[2]; b.put(c[0], c[1], Math.atan2(hero().x - c[0], hero().z - c[1])); b.setMood('watch'); }
  const hush = on => { const g = merv(); if (!g) return; if (on && !mute) { mute = g.onLine; g.onLine = () => {}; } else if (!on && mute) { g.onLine = mute; mute = null; } };
  const thief = () => { const o = folk()?.group.getObjectByName('ibis-thief'); if (!o) return hero(); return V.setFromMatrixPosition(o.parent.matrixWorld).setY(V.y + 0.35); };
  const ENTER = {
    open() { ops.lids([1, 0.6]); }, oldThere() { const k = keeper()?.mob, p = hero(); if (!k || far(p, k.x, k.z) < 6.5) return; const c = free(-13.4, -9.6); player.teleport(c.x, c.z); rig.yaw = Math.atan2(c.x - k.x, c.z - k.z); },
    async marjorie() { await make(stage); const n = marj(); if (!n) return; const b = bear(), p = hero(), C = [-13.4, -10.2];
      // not in the middle of a bush: eyes shut, eyes open, and the hero stands in the clearing
      if (far(p, C[0], C[1]) > 3.2) { await ops.lids([0, 0.35]); const c = free(...C); player.teleport(c.x, c.z); if (b && rec.how === 'passed') b.put(RING.x + 2.6, RING.z - 2.4, 0.4); else clearOf(true); if (b) rig.yaw = Math.atan2(p.x - b.pos.x, p.z - b.pos.z); rig.pitch = -0.1; ops.lids([1, 0.7]); }
      if (rec.mark === 'after') return; const s = aside(); cast.place(n, s.x, s.z, 0); n.def.yaw = n.o.rotation.y = toward(n); feel(n, 'wild'); },
    window() { const n = K.who('doctor'), c = K.crew(); c.pose(n, 'stand'); c.place(n, WINDOW[0], WINDOW[1], PI); n.gaze = null; K.faces([n]); },
    binDown() { if (rec.how2 === 'passed') { folk()?.thief(hero(), rig.yaw); return; } const p = hero(), e = stage.twin.sim.list().filter(b => b.kind === 'litterbin').sort((x, y) => far(p, x.x, x.z) - far(p, y.x, y.z))[0]; if (e && !e.step) stage.twin.hit(e.id, 999, { x: 0.6, z: 0.8 }, 'story'); if (!folk()?.stealing) folk()?.thief(p, rig.yaw); },
  };
  const CHECK = { nearDoctor: () => { const n = K.who('doctor'); return n && far(hero(), n.def.x, n.def.z) < 2.1; } }, TARGET = { nearDoctor: 'doctor' };
  const PLACES = { flask: () => { const n = marj(); return n && F.set(n.def.x, land.at(n.def.x, n.def.z) + 1.12, n.def.z); }, realbear: () => { const b = bear(); if (!b) return null; const lead = b.state === 'flee' && rec.scene === 'bridge' ? 2.4 : 0; return F.set(b.pos.x + Math.sin(b.pos.yaw) * lead, land.at(b.pos.x, b.pos.z) + (b.state === 'stand' ? 1.45 : 0.75), b.pos.z + Math.cos(b.pos.yaw) * lead); }, bear: () => { const k = keeper(); return k && F.set(k.mob.x, land.at(k.mob.x, k.mob.z) + (k.asleep ? 0.95 : 1.6), k.mob.z); }, emperor: () => { const m = keeper()?.mob; return m && F.set(m.x, land.at(m.x, m.z) + 1.7, m.z); }, thief, pigeon: () => F.set(WINDOW[0] - 0.4, 1.7, -7) };
  // Old Grumblewood's mouth follows his words: the jaw is opened after his own movement and drifts back by itself
  const beasts = { bear: { mouth: null, get at() { const k = keeper(); if (!k?.guardian) return null; k.guardian.view.mark('mouth', V); return F.copy(V).setY(V.y + 0.25); } }, realbear: { mouth: null, get at() { return PLACES.realbear(); } }, emperor: { mouth: null, get at() { return PLACES.emperor(); } } };

  // ---- the free part between two scenes: the hero is over there and does as he or she likes
  // in the bush: the first meeting is only talk (e.type 'talk', from the game); a trial of strength when he may be woken
  const late = () => !!done.old && !done.stranger && game.challenger;
  function look() { const b = at() === 'bush'; if (stage.twin.world !== 'magic' || trial || (b ? !done.ring || done.old && !late() : at() !== 'park' || !done.lawn || done.bin)) return; trial = { bear: b, t: 0, how: null, at: 0, home: 0, woke: false }; if (b) game.episode.auto = false; }
  const level = () => Math.max(...['striking', 'embercraft', 'frostcraft'].map(game.skills.level));
  // five bands, none of his lines twice before all of a band were said (kept in the save); who comes back again and again in one visit gets less and less
  let nag = 0;
  const BANDS = Object.keys(L.scenes.mock).reduce((o, id) => { const [, n] = id.match(/^b(\d)_/) || []; if (n) (o[n] ||= []).push(id); return o; }, {});
  function mock() { const l = level(), n = game.challenger ? 5 : l < 5 ? 1 : l < 12 ? 2 : l < 21 ? 3 : 4, all = BANDS[n], m = rec.mocked ||= {}, last = m.last; let left = all.filter(id => !m[id]); if (!left.length) { for (const id of all) delete m[id]; left = all.filter(id => id !== last); } const id = l < 5 && !Object.keys(m).length ? 'b1_1' : left[Math.random() * left.length | 0]; m[id] = 1; m.last = id; return id; }
  const spoken = (steps, id = mock()) => steps.map(x => x.say === '$band' ? { ...x, say: id } : x);
  function pester() {
    const c = SCENES.mock, i = nag++ - 2; if (i < 0 || game.challenger) return spoken(c.steps); const say = PESTER[i]; if (say) return spoken(c.steps, say);
    const [a, b] = [c.steps.findIndex(x => x.say), c.steps.findIndex(x => x.do === 'oldSleeps')]; return [...c.steps.slice(0, a), { do: i === PESTER.length ? 'breathes' : 'turnsAway' }, { wait: i === PESTER.length ? 2.2 : 3.2 }, ...c.steps.slice(b)];
  }
  function met(e) {
    if (e.type === 'talk' && at() === 'bush' && !K.running() && !stage.twin.switching) { if (!done.old) { if (done.ring) begin('old'); } else if (nag < PESTER.length + 4) begin('mock'); return; }
    if (!trial || K.running() && e.type !== 'pass') return; const T = trial; if (e.type === 'wake') { T.woke = true; T.at = T.home = 0; }
    if (T.bear) { if (e.type === 'respect') T.how = 'won'; if (e.type === 'pass') T.at = t + 3.3; if (e.type === 'out' && !T.how) T.how = 'lost'; if (e.type === 'sleep') { T.at = t + 0.9; T.how ||= 'passed'; } } else { if (e.type === 'flee') { T.how = 'won'; T.home = t + 5.5; } if (e.type === 'sleep' && !T.how) T.home = t + 4; }
  }
  const leaveNow = async () => { if (!trial || trial.gone) return; trial.gone = true; await game.episode.call('real', { warn: 2, reason: 'story' }); };
  function free0(dt) {
    const T = trial, k = keeper(), p = hero(); T.t += dt; if (!k || T.gone || K.running() || stage.twin.switching) return; if (T.home && t > T.home && !k.awake) { leaveNow(); return; }
    if (T.at && t > T.at) { T.at = 0; if (T.bear && T.how === 'lost') { begin('longer').then(() => { if (trial === T) T.home = t + 16; }); } else leaveNow(); return; }
    if (T.woke || !k.asleep || game.offer?.k > 0) return; const away = far(p, k.mob.x, k.mob.z); if (T.bear && !done.old && away < 4.6) { begin('old'); return; } if (T.t > (T.bear ? 70 : 95) || T.t > 16 && away > (T.bear ? 14 : 17)) leaveNow();
  }

  // ---- Marjorie on other days
  const calm = () => stage && !K.running() && !K.talking() && stage.twin.world === 'real' && !stage.twin.switching && !game.episode.sensing && !game.busy && !game.paused;
  async function speak(n, tapped = false) { const b = bear(), near = b && b.state !== 'home' && far(b.pos, n.def.x, n.def.z) < 24, tags = [n.haunt?.[4] || 'any', ...(near ? ['bear'] : [])], id = life.pick({ who: 'stranger', clock: clock(), tags, holds: x => !!holds(x), tapped }); if (!id) return; soon = t + 17; n.gaze = watch; n.def.yaw = () => toward(n); n.act = null; cast.stare(n); await K.fetch([id]); if (calm()) { feel(n, 'soft'); n.act = id === 'sf_e_draw' ? 'write' : id === 'sf_soup' ? 'cup' : id === 'sf_there' && b ? (n.target = { x: b.pos.x, z: b.pos.z }, n.def.yaw = () => turned(toward(n), Math.atan2(b.pos.x - n.def.x, b.pos.z - n.def.z)), 'point') : null; await ops.say(id, { view: false }); } n.act = null; n.gaze = null; busyTill = t + 5; }
  function day() { const n = marj(); if (!n?.here || n.path.length) return; const d = far(hero(), n.def.x, n.def.z); if (d < 3.6 && t > soon && calm() && player.speed < 1.4) { soon = t + 6; speak(n); } else if (d > 4.5 && t > busyTill && n.haunt && !n.act && !K.running()) { n.def.yaw = Math.atan2(n.haunt[2] - n.def.x, n.haunt[3] - n.def.z); n.act = 'look'; } else if (d < 4.2 && n.act === 'look') { n.act = null; n.gaze = watch; n.def.yaw = () => toward(n); } }

  // ---- which scene, and when
  // the first afternoon at home is the hero's own: Thursday comes after a walk in the bush, some visits to the other garden, or a good while
  const evening = here => { if (clock() - (D.story?.nights?.used?.clothes ?? -99) < 45) return false; const free = clock() - (K.home().rec.at || 0); return done.bridge ? here > 25 : free > 420 || free > 200 && (rec.trips || 0) >= 3; };
  function due() {
    const s = next(); if (!s || SCENES[s].at !== at() || !calm() || player.hold || !ready) return null; const p = hero(), since = clock() - (rec.at || 0), here = t - rec0;
    if (s === 'bridge') { if (p.z < 1.5) { done.bridge = 1; return null; } return far(p, -0.1, 8.2) < 2.3 && bear() ? s : null; }
    if (s === 'ring') return far(p, RING.x, RING.z) < 9.4 && stage.twin.open ? s : null;
    if (s === 'old') return null; if (s === 'stranger') return cast ? s : null;
    const f = family(); if (s === 'call' && !evening(here)) return null; if (s === 'call' || s === 'air') return f && here > 9 && since > 6 && K.home().quietNow !== false && K.home().comes('mum') ? s : null; if (s === 'thursday') return K.who('nurse') && K.who('doctor') && here > 0.8 ? s : null;
    if (s === 'merv') return M() && (far(p, M().def.x, M().def.z) < 5.6 || here > 40 && far(p, M().def.x, M().def.z) < 14) ? s : null; if (s === 'lawn') return since > 5 && stage.twin.open && !stage.twin.never && Math.hypot((p.x - LAWN.x) / 14, (p.z - LAWN.z) / 9.4) < 0.92 ? s : null;
    if (s === 'bin') { rec.how2 ||= 'passed'; return M() ? s : null; } if (s === 'morning') return f && here > 32 && since > 30 && player.speed < 0.6 && K.home().comes('mum') ? s : null; return null;
  }
  let rec0 = 0, walked = 0;
  async function begin(s) {
    const c = SCENES[s], f = family(); if (rec.scene !== s) rec.mark = null; rec.scene = s; rec.mark ||= 'start'; if (f) { for (const n of f.list) { n.job = null; n.bend = 0; n.stare = 0; } f.quiet = true; } game.episode.auto = false; const old = next();
    const ok = await K.play([{ id: s, ...c, ...(s === 'old' ? { steps: spoken(c.steps) } : s === 'mock' ? { steps: pester() } : {}) }], rec); if (!ok) return; done[s] = 1; rec.at = clock(); delete rec.scene; delete rec.mark; if (f) { f.quiet = false; for (const n of f.list) { n.gaze = null; if (typeof n.def.yaw === 'function') n.def.yaw = n.o.rotation.y; n.next = t + 8; } } soon = t + 12; void old;
    if (s === 'ring' || s === 'lawn') look(); if (s === 'old') { trial = null; look(); if (stage?.twin.world === 'real') DO.bearOff(); } settle(); K.gate(); K.save();
  }
  // the first time over there belongs to the story, afterwards it comes when it likes
  const settle = () => { if (at() === 'bush') game.episode.auto = !!done.ring && !trial; else if (at() === 'park') game.episode.auto = !!done.bin; else if (at() === 'ward') game.episode.auto = done.thursday || !done.call; };
  // somebody who has lost the track in the bush and stands still: the eyes go back to it, and along it towards the clearing
  const lost = { t: 0, still: 0, yaw: 0, to: null, line: null };
  function wayOn(dt) {
    if (done.ring || stage.twin.world !== 'real') { lost.t = 0; lost.to = null; return; } if (calm()) lost.t += dt; const p = hero(), mine = Math.abs(wrap(rig.yaw - lost.yaw)) < 1e-4;
    lost.still = calm() && mine && player.speed < 0.1 && !player.autorun ? lost.still + dt : 0; if (!lost.still) lost.to = null;
    if (!lost.line) { lost.line = []; import('../../places/bush/plan.js').then(m => { lost.line = m.PATHS.find(q => q.id === 'track').line; }); }
    if (!lost.to && lost.t > 75 && lost.still > 3 && lost.line.length) { const l = lost.line, end = l.reduce((b, q, i) => far(RING, q[0], q[1]) < far(RING, l[b][0], l[b][1]) ? i : b, 0), i = l.reduce((b, q, i) => far(p, q[0], q[1]) < far(p, l[b][0], l[b][1]) ? i : b, 0), q = l[far(p, l[i][0], l[i][1]) > 4 ? i : i + Math.sign(end - i) * Math.min(Math.abs(end - i), 8)]; lost.to = q; lost.t = 40; lost.k = 0; }
    if (lost.to && (lost.k += dt) < 2.5) rig.yaw += wrap(Math.atan2(p.x - lost.to[0], p.z - lost.to[1]) - rig.yaw) * (1 - Math.exp(-dt * 2.2)); lost.yaw = rig.yaw;
  }
  async function make(s) { return making ||= (async () => { const [{ createFamily }, { STRANGER }] = await Promise.all([import('../../people/family.js'), import('../../people/stranger.js')]), f = await createFamily({ ...K.stageFor(s), cast: [STRANGER] }); if (stage !== s) { f.dispose(); return; } cast = f; f.busy = game.tapUsed; f.onTap = n => { if (done.stranger && calm()) speak(n, true); }; const n = marj(); feel(n, 'wild'); if (rec.named) n.label = n.tag.textContent = 'Marjorie'; if (!done.stranger) f.show(n, false); else haunt(n); })(); }
  function haunt(n) { const p = hero(), l = HAUNTS.filter(h => far(p, h[0], h[1]) > 9), h = l[(rec.visits = (rec.visits || 0) + 1) % l.length], s = cast.free(h[0], h[1]); cast.place(n, s.x, s.z, Math.atan2(h[2] - s.x, h[3] - s.z)); n.haunt = h; n.act = 'look'; }

  game.on('keeper', met); game.on('down', () => { if (trial && !trial.bear && !trial.how) trial.how = 'lost'; });
  const api = {
    SCENES, ORDER, rec, DO, CHECK, TARGET, PLACES, ENTER, holds, life, lines: Object.keys(L.scenes.marjorie), get next() { return next(); }, get trial() { return trial; }, get nag() { return nag; }, set nag(n) { nag = n; }, get hand() { return hand; }, get props() { return props; }, beast: id => beasts[id] || null, get crew() { return at() === 'park' ? merv() : cast; }, bodies: () => cast?.bodies() || [],
    // a scene in which the hero walks about leaves room for other work
    get easy() { return ['ring', 'lawn', 'thursday'].includes(rec.scene); },
    // the hero's own arm in front of the eyes, to look at a sleeve
    sleeve(on) { if (on) { if (!player.character?.rig?.B) return; const o = new THREE.Group(); stage.scene.add(o); hand = { object: o, k: 0, t: 0, on: true, sleeve: true }; } else if (hand) hand.on = false; },
    open: d => d.to !== 'park' || !!(done.air || D.places.park),
    act([id, what]) { const n = K.who(id); if (!n) return; const [w, to] = (what || '').split(':'), b = bear(), q0 = to === 'bush' ? { x: n.def.x - Math.sin(rig.yaw + 1.5) * 6, z: n.def.z - Math.cos(rig.yaw + 1.5) * 6 } : b && { x: b.pos.x, z: b.pos.z }; n.act = w || null; if (w === 'point' && q0) { n.target = { ...q0, y: n.o.position.y + 1.3 }; n.def.yaw = () => turned(toward(n), Math.atan2(q0.x - n.def.x, q0.z - n.def.z)); } else if (n.target) { n.target = null; n.def.yaw = () => toward(n); } },
    enter(s) {
      stage = s; ready = false; trial = null; nag = 0; t += 0.01; rec0 = t; props = {}; offs.forEach(f => f()); offs = [s.twin.on(ev => { if (ev.type === 'switch' && ev.phase === 'end') { nag = 0; if (ev.to === 'magic' && ready && !K.running()) look(); }
        if (ev.type !== 'switch' || ev.phase !== 'end' || ev.to !== 'real') return; if (at() === 'home') { rec.trips = (rec.trips || 0) + 1; rec.at = Math.max(rec.at || 0, clock() + 14); } const T = trial; trial = null; if (T && !K.running()) { if (T.bear) { if (T.how) rec.how = T.how; settle(); if (T.how === 'won' && far(hero(), -13.4, -10.2) < 3.2) clearOf(); setTimeout(() => { if (stage === s && !K.running() && cast && next() === 'stranger') begin('stranger'); }); } else { rec.how2 = T.how || 'passed'; setTimeout(() => { if (stage === s && !K.running() && next() === 'bin') begin('bin'); }); } } else if (at() === 'bush' && done.stranger) { life.happened('episode', clock()); soon = t + 2; const n = marj(); if (n && far(hero(), n.def.x, n.def.z) > 5) { const q0 = aside(); cast.place(n, q0.x, q0.z, 0); n.haunt = [q0.x, q0.z, hero().x, hero().z, 'any']; n.act = null; come(cast, n, 2.1, 1.9); } }
      })]; settle(); if (at() === 'bush' && SCENES[next()]?.at === 'bush') K.fetch(THOUGHTS.map(x => x[0]));
    },
    begin() { if (ready || at() === 'home' && !family()) return; ready = true; rec0 = t; const s = stage; settle(); if (at() === 'home' && holds('works:new') && clock() - (rec.street ?? -1e9) > 600) { rec.street = clock(); K.home().life.happened('street', clock()); } if (at() === 'bush' && !cast) make(s); if (at() === 'park' && next() === 'merv' && M()) { const q0 = merv().free(2.9, 20.9); merv().place(M(), q0.x, q0.z, 0); hush(true); merv().quiet = true; } if (rec.scene && SCENES[rec.scene].at === at()) { if (at() === 'park' && !M()) return; if (rec.scene === 'stranger' && !beat() || rec.scene === 'mock' || rec.scene === 'longer') { delete rec.scene; delete rec.mark; look(); } else if (rec.scene === 'ring' && s.twin.world === 'magic') { done.ring = 1; delete rec.scene; look(); } else begin(rec.scene); } else { if (rec.scene) { delete rec.scene; delete rec.mark; } look(); } },
    leave() { facing = null; offs.forEach(f => f()); offs = []; cast?.dispose(); for (const k in props) props[k].object.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); }); props = {}; hand = null; cast = making = stage = trial = mute = null; ready = false; },
    update(dt, camera) {
      t += dt; if (!stage) return; if (facing) facing.def.yaw = toward(facing); if (cast) cast.update(dt); for (const k in props) if (!props[k].plain) carry(props[k], dt); if (hand) showHand(dt, camera); if (!ready) return;
      const jaw = beasts.bear.mouth?.(); if (jaw !== undefined && jaw !== null && keeper()?.guardian) { const c = keeper().guardian.view.quad.c; c.jaw = Math.max(c.jaw || 0, jaw * 0.75); }
      const b = bear(); if (sitting && b && far(b.pos, -12, -11) < 1.2) { b.setMood('sit'); sitting = false; }
      if (trial) free0(dt); if (at() === 'bush' && done.stranger && stage.twin.world === 'real') day();
      if (at() === 'bush' && !done.bridge) walked += player.speed * dt; if (at() === 'bush' && !done.bridge && calm()) for (const [id, m] of THOUGHTS) if (!rec.said[id] && walked > m) { rec.said[id] = clock() + 1; ops.say(id, { view: false }); break; }
      if (at() === 'bush') wayOn(dt);
      if ((tick += dt) > 0.3) { tick = 0; const s = due(); if (s) begin(s); }
    },
  };
  return api;
}
